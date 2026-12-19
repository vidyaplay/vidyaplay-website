/* VidyaPlay phonics lesson engine (Phase 1, 14 Nov 2026). Plain JavaScript, no libraries.
   A lesson is data (lessons/<id>.js calls VP.lesson({...})); this file turns the data into screens.
   (23 Nov: intro and done steps may set img/alt; intro may set anim "tap"/"puff"; basket game may set bin (emoji). Lessons without them are unchanged.)
   Step types: intro, listen, pictures (games: tap, basket, oddOneOut), letters, trace, done.
   Progress: localStorage "vp_phonics_v1" (old format {done:{s:2}} is read and upgraded, never deleted).
   ?legacy=1 turns off the Phase 1 improvements (used by the parity test to prove nothing changed). */
(function () {
  var VP = window.VP = window.VP || {};
  var registry = {}, order = [];
  VP.lessons = function (list) { order = list; };            // lessons/index.js: [{id:"s"}, {id:"a"}, ...]
  VP.lesson = function (def) { registry[def.id] = def; };     // lessons/<id>.js

  var params = new URLSearchParams(location.search);
  var LEGACY = params.get("legacy") === "1";
  var FEAT = { wand: !LEGACY, shuffle: !LEGACY, repeat: !LEGACY, hints: !LEGACY, gentleTrace: !LEGACY, preload: !LEGACY, unlock: !LEGACY, skip: !LEGACY };

  // ---------- progress ----------
  var KEY = "vp_phonics_v1", prog = { done: {} };
  try { var raw = localStorage.getItem(KEY); if (raw) prog = JSON.parse(raw) || prog; } catch (e) {}
  if (!prog || typeof prog !== "object") prog = { done: {} };
  if (!prog.done || typeof prog.done !== "object") prog.done = {};
  if (!prog.history || typeof prog.history !== "object") prog.history = {};
  prog.v = 2;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function isOpen(i) { if (i === 0) return true; return !!FEAT.unlock; }   // 1 Dec (her call): no locks, any built lesson opens; a tick shows the ones done

  // ---------- small helpers ----------
  var card, L, base, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(label, fn, cls) { var b = el("button", "ph-btn" + (cls ? " " + cls : "")); b.type = "button"; b.textContent = label; b.onclick = fn; return b; }
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function fill(t, map) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; }); }
  function shuffled(a) { a = a.slice(); if (!FEAT.shuffle) return a; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- audio ----------
  var ctx = null, cache = {}, current = null, haveVoice = {};
  function hiss(dur, vol) {                                 // browser-made "sss" (filtered noise, no vowel): fallback + magic-wand pulses
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      var d = dur || 0.9, V = vol || 0.35, n = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = buf;
      var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3800;
      var bp = ctx.createBiquadFilter(); bp.type = "peaking"; bp.frequency.value = 6500; bp.Q.value = 1.2; bp.gain.value = 8;
      var g = ctx.createGain(), t0 = ctx.currentTime;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(V, t0 + Math.min(0.08, d / 3));
      g.gain.setValueAtTime(V, t0 + d - Math.min(0.15, d / 3)); g.gain.linearRampToValueAtTime(0, t0 + d);
      src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start();
    } catch (e) {}
  }
  function chime() {                                        // short happy notes (no voice needed)
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume();
      [523, 659, 784, 1047].forEach(function (f, i) { var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.12;
        o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.55); });
    } catch (e) {}
  }
  function clipUrl(name) { return base + "audio/" + name + ".mp3" + (L && L.audioV ? "?v=" + L.audioV : ""); }   // audioV: new recordings bypass old cached clips
  function audioFor(name) { return cache[name] || (cache[name] = new Audio(clipUrl(name))); }
  function preload(names) { if (!FEAT.preload) return; (names || []).forEach(function (n) { if (n && !cache[n]) { var a = audioFor(n); a.preload = "auto"; try { a.load(); } catch (e) {} } }); }
  var screenId = 0;                                        // increases on every screen change; old sound callbacks are ignored
  function stopVoice() { if (current) { current.onended = null; current.onerror = null; try { current.pause(); } catch (e) {} current = null; } }
  function say(name, then) {                                // plays a recorded clip; if missing or blocked, carries on silently
    if (Array.isArray(name)) { var list = name.slice(), scr = screenId; var nx = function () { if (scr !== screenId) return; if (!list.length) { if (then) then(); return; } say(list.shift(), nx); }; return nx(); }
    stopVoice();
    if (!name) { if (then) then(); return; }
    var a = audioFor(name), myScreen = screenId;
    var done = false; function fin() { if (!done) { done = true; if (myScreen !== screenId) return; if (then) then(); } }
    a.onerror = function () { haveVoice[name] = false; fin(); };
    a.onended = fin; current = a;
    try { a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () { fin(); }); } catch (e) { fin(); }
  }
  function replay(name) {                                  // "Again" button: always starts the clip from the beginning
    stopVoice(); if (!name) return;
    var a = new Audio(clipUrl(name)); current = a;
    try { var p = a.play(); if (p && p.catch) p.catch(function () { say(name); }); } catch (e) { say(name); }
  }
  function sound() {                                        // the lesson's pure sound, e.g. "sss"
    var n = L.soundClip;
    if (L.synth !== "hiss") { say(n); return; }
    if (haveVoice[n] === false) { hiss(); } else { say(n, null); setTimeout(function () { if (haveVoice[n] === false) hiss(); }, 250); }
  }

  // ---------- page parts ----------
  var firstScreen = true;
  function steps(k) {
    if (!firstScreen) { try { window.scrollTo(0, Math.max(0, card.getBoundingClientRect().top + window.pageYOffset - 70)); } catch (e) {} }
    firstScreen = false;
    [].forEach.call(document.querySelectorAll("#steps span"), function (s, i) { s.className = i < k ? "on" : ""; });
  }
  // 1 Dec (her call): capital I drawn like her worksheets (standing line + bar on top + bar at the bottom), not the font's plain stick
  var SERIF_I = '<svg class="ph-capI" viewBox="0 0 64 100" aria-hidden="true"><path d="M12 9 H52 M32 9 V91 M12 91 H52" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round"/></svg>';
  function glyph(t) { return String(t).replace(/I/g, SERIF_I); }
  function drawMap() {
    var m = document.getElementById("map"); m.innerHTML = "";
    order.forEach(function (o, i) {
      var open = isOpen(i) && (!FEAT.unlock || registry[o.id] || o.id === L.id), cur = o.id === L.id;
      var built = !!registry[o.id];
      var t = el(FEAT.unlock && open && !cur && built ? "a" : "div", "ph-tile" + (open ? " open" : (FEAT.unlock && built ? " locked" : "")) + (prog.done[o.id] ? " done" : ""));
      t.textContent = o.id;
      t.title = open ? "Lesson " + (i + 1) : (built ? "Locked: finish the lesson before" : "Coming soon");
      if (t.tagName === "A") t.href = "?l=" + o.id;
      if (cur) t.setAttribute("aria-current", "page");
      m.appendChild(t);
    });
  }
  function confetti() {
    var C = ["#E8456B", "#F39A1E", "#F5C518", "#2E9E4F", "#1E5BB8", "#7B4CC9"];
    for (var i = 0; i < 40; i++) {
      var d = el("div", "ph-confetti");
      d.style.left = Math.random() * 100 + "vw"; d.style.background = C[i % C.length];
      d.style.animationDuration = (1.8 + Math.random() * 1.6) + "s"; d.style.animationDelay = (Math.random() * .5) + "s";
      document.body.appendChild(d); (function (x) { setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 4200); })(d);
    }
  }
  function repeatButton(clip) {                             // 🔁 hear the instruction again
    if (!FEAT.repeat || !clip) return;
    var b = el("button", "ph-repeat"); b.type = "button"; b.innerHTML = '<span aria-hidden="true">🔊</span> Again'; b.setAttribute("aria-label", "Hear the instruction again");
    b.onclick = function () { replay(clip); }; card.appendChild(b); card.classList.add("has-repeat");
  }
  var stepIdx = 0, missedAny = 0, missedWords = [];
  function go(i) {
    if (!L.steps[i]) return;
    screenId++; clearTimers(); stopVoice();
    if (!LEGACY) { card.style.pointerEvents = "none"; setTimeout(function () { card.style.pointerEvents = ""; }, 400); }   // a quick double tap cannot press the next screen's button
    [].forEach.call(document.querySelectorAll(".ph-confetti,.ph-fly,.ph-drag"), function (c) { c.parentNode.removeChild(c); });
    stepIdx = i; var s = L.steps[i]; card.classList.remove("has-repeat");
    steps(i + 1);
    if (i === 0) { missedAny = 0; missedWords = []; }
    if (i === 1) track("phonics_lesson_start");
    TYPES[s.type](s);
    var nx = L.steps[i + 1]; if (nx) preload(clipsOf(nx));
  }
  var sent = {};                                            // 19 Dec (her OK): Google Analytics events, once per lesson visit; nothing personal
  function track(name, extra) {
    var k = name + ":" + L.id; if (sent[k]) return; sent[k] = 1;
    try { if (window.gtag) { var p = { lesson: L.id }; for (var x in extra || {}) p[x] = extra[x]; window.gtag("event", name, p); } } catch (e) {}
  }
  function next() { go(stepIdx + 1); }
  function clipsOf(s) {
    var c = [].concat(s.audio || []);
    if (s.type === "pictures") { (s.rounds || []).concat(s.oddRounds || []).forEach(function (r) { (r.items || r).forEach(function (n) { var v = L.vocab[n]; if (v) c.push(v.yes || v.no); }); }); if (s.finish) c.push(s.finish.audio); }
    if (s.type === "shadow") (s.rounds || []).forEach(function (r) { var v = L.vocab[r.word]; if (v) c.push(v.yes); c.push(s.wrongAudio); });
    if (s.type === "scene") (s.spots || []).forEach(function (sp) { var v = L.vocab[sp.word]; if (v) c.push(v.yes || v.no); });
    if (s.yes) c.push(s.yes.audio); if (s.no) c.push(s.no.audio); if (s.great) c.push(s.great.audio);
    return c;
  }

  // ---------- step types ----------
  var TYPES = {};
  TYPES.intro = function (s) {
    card.innerHTML = '<h1>' + s.title + '</h1><img class="ph-sunny" src="' + base + (s.img || L.character.img) + '" alt="' + (s.alt || L.character.alt) + '">' +
      (s.anim ? '<div class="ph-anim" aria-hidden="true">' + (s.anim.indexOf("tap") >= 0 ? '<span class="ph-tapfinger">👇</span>' : '') + (s.anim.indexOf("puff") >= 0 ? '<span class="ph-puff">💨</span>' : '') + '</div>' : '') +
      '<p>' + s.text + '</p><div class="ph-big">' + glyph(L.bigLetter || L.letter) + '</div>';
    var hear = btn(s.hearLabel, function () { sound(); nextB.disabled = false; }, "alt");
    var nextB = btn("Next", next); nextB.disabled = true;
    var start = btn("▶ Start", function () {
      start.style.display = "none"; hear.style.display = ""; nextB.style.display = "";
      try { window.scrollTo(0, Math.max(0, card.getBoundingClientRect().top + window.pageYOffset - 70)); } catch (e) {}
      if (FEAT.repeat && rep) { rep.style.display = ""; card.classList.add("has-repeat"); }
      say(s.audio, function () { nextB.disabled = false; });
    });
    hear.style.display = "none"; nextB.style.display = "none";
    card.appendChild(start); card.appendChild(hear);
    card.appendChild(document.createElement("br")); card.appendChild(nextB);
    repeatButton(s.audio); var rep = card.querySelector(".ph-repeat"); if (rep) { rep.style.display = "none"; card.classList.remove("has-repeat"); }
  };
  TYPES.listen = function (s) {
    card.innerHTML = '<h1>' + s.title + '</h1><div class="ph-slide" aria-hidden="true">' + (s.icon || "✋") + '</div><p>' + s.text + '</p>';
    card.appendChild(btn(s.soundLabel, sound, "alt"));
    card.appendChild(document.createElement("br"));
    card.appendChild(btn(s.doneLabel || "I did it!", next));
    repeatButton(s.audio);
    later(function () { say(s.audio); }, 300);
  };
  TYPES.pictures = function (s) { (GAMES[s.game] || GAMES.tap)(s); };
  TYPES.letters = function (s) {
    card.innerHTML = '<h1>' + s.title + '</h1><p>' + s.text + '</p>';
    card.appendChild(btn(s.hearLabel || "🔊 Hear it", sound, "alt"));
    var row = el("div", "ph-letters"), msg = el("div", "ph-msg");
    shuffled(s.choices).forEach(function (ch) {
      var b = el("button", "ph-letter" + (ch.length > 1 ? " two" : "")); b.type = "button"; b.innerHTML = glyph(ch); b.setAttribute("aria-label", "letter " + ch);
      b.onclick = function () {
        if (ch === s.answer) {
          b.className = "ph-letter right"; msg.className = "ph-msg good"; msg.textContent = s.yes.text;
          [].forEach.call(row.children, function (x) { x.onclick = null; });
          var moved = false; var on = function () { if (!moved) { moved = true; next(); } };
          say(s.yes.audio, function () { later(on, 700); }); later(on, 6000);
        } else {
          b.className = "ph-letter wrong"; msg.className = "ph-msg bad"; msg.textContent = s.no.text;
          say(s.no.audio);
        }
      };
      row.appendChild(b);
    });
    card.appendChild(row); card.appendChild(msg);
    repeatButton(s.audio);
    later(function () { say(s.audio); }, 300);
  };
  TYPES.trace = function (s) {                              // s.path = one stroke; s.strokes = several strokes in worksheet order (lift the finger between them)
    card.innerHTML = '<h1>' + s.title + '</h1><p>' + s.text + '</p>';
    var cv = el("canvas"); cv.id = "trace"; card.appendChild(cv);
    if (!LEGACY) { cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Tracing box: trace the letter " + (s.letter || L.letter) + " with your finger"); }
    var msg = el("div", "ph-msg"); card.appendChild(msg);
    var dpr = window.devicePixelRatio || 1, W = 280, H = 300; cv.width = W * dpr; cv.height = H * dpr;
    var g = cv.getContext("2d"); g.scale(dpr, dpr);
    var multi = !!s.strokes, SP = (s.strokes || [s.path]).map(function (d) {
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.setAttribute("d", d);
      var len = path.getTotalLength(), n = multi ? Math.max(8, Math.round(len / 9)) : 40, out = [];
      for (var i = 0; i <= n; i++) { var p = path.getPointAtLength(len * i / n); out.push([p.x, p.y]); } return out; });
    var si = 0, pts = SP[0];
    var NEAR = FEAT.gentleTrace ? 38 : 30, START = FEAT.gentleTrace ? 44 : 34;
    var hit = 0, drawing = false, finished = false, demo = -1, demoS = 0, sparks = [], raf = 0, lastPulse = 0;
    function star(x, y, r, a) { g.save(); g.globalAlpha = a; g.fillStyle = "#F5C518"; g.strokeStyle = "#E8456B"; g.lineWidth = 1; g.beginPath();
      for (var k = 0; k < 10; k++) { var ang = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + rr * Math.cos(ang), y + rr * Math.sin(ang)); }
      g.closePath(); g.fill(); g.stroke(); g.restore(); }
    function animate() { raf = 0; var now = Date.now(); sparks = sparks.filter(function (k) { return now - k.t < 900; }); paint(); if (sparks.length) raf = requestAnimationFrame(animate); }
    function line(P, upto, color, width) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); P.slice(0, upto + 1).forEach(function (q, j) { j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); }
    function paint() {
      g.clearRect(0, 0, W, H); g.lineCap = "round"; g.lineJoin = "round";
      SP.forEach(function (P) { line(P, P.length - 1, "#E6DDF6", 38); g.stroke(); });
      SP.forEach(function (P) { line(P, P.length - 1, "#9C7BD9", 3); g.setLineDash([8, 8]); g.stroke(); g.setLineDash([]); });
      SP.forEach(function (P, k) { var up = k < si ? P.length - 1 : (k === si ? hit : -1); if (up > 0) { line(P, up, "#7B4CC9", 16); g.stroke(); } });
      if (multi) SP.forEach(function (P, k) {                // stroke numbers beside each start, like the worksheet
        var a = P[0], b = P[Math.min(3, P.length - 1)], dx = a[0] - b[0], dy = a[1] - b[1], m = Math.hypot(dx, dy) || 1;
        var x = a[0] + dx / m * 26 + (-dy / m) * 14, y = a[1] + dy / m * 26 + (dx / m) * 14; if (s.labels && s.labels[k]) { x = s.labels[k][0]; y = s.labels[k][1]; }
        g.fillStyle = k === si && !finished ? "#E8456B" : "#B9A9DA"; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
        g.fillStyle = "#fff"; g.font = "800 14px 'Baloo 2', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(k + 1), x, y + 1); });
      if (!finished || !multi) { var q = pts[hit < pts.length - 1 ? hit : pts.length - 1];
        g.fillStyle = "#2E9E4F"; g.beginPath(); g.arc(q[0], q[1], 12, 0, 7); g.fill(); }
      var now = Date.now(); sparks.forEach(function (k) { var age = (now - k.t) / 900; star(k.x, k.y - age * 14, 7 + 5 * (1 - age), 1 - age); });
      if (demo >= 0) { var d = SP[demoS][demo]; g.fillStyle = "rgba(245,197,24,.95)"; g.beginPath(); g.arc(d[0], d[1], 10, 0, 7); g.fill(); }
    }
    function pos(e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; }
    function finish() {
      if (finished) return; finished = true; drawing = false; demo = -1; hit = pts.length - 1; paint();
      msg.className = "ph-msg good"; msg.textContent = s.great.text;
      var moved = false; var on = function () { if (!moved) { moved = true; next(); } };
      say(s.great.audio, function () { later(on, 500); }); later(on, 4000);
    }
    function move(e) {
      if (!drawing) return; e.preventDefault();
      var q = pos(e);
      var before = hit;
      while (hit < pts.length - 1) { var n = pts[hit + 1]; if (Math.hypot(n[0] - q[0], n[1] - q[1]) < NEAR) hit++; else break; }
      if (FEAT.wand && hit > before) {                    // magic wand: stars follow the finger, short sound pulses
        for (var j = before + 1; j <= hit; j++) sparks.push({ x: pts[j][0] + (Math.random() - .5) * 14, y: pts[j][1] + (Math.random() - .5) * 14, t: Date.now() });
        if (L.synth === "hiss" && Date.now() - lastPulse > 380) { lastPulse = Date.now(); hiss(0.28, 0.22); }
        if (!raf) raf = requestAnimationFrame(animate);
      }
      if (hit >= pts.length - 1) {
        if (si < SP.length - 1) { si++; pts = SP[si]; hit = 0; drawing = false; msg.className = "ph-msg tip"; msg.textContent = "Now line " + (si + 1) + ": start at the green dot."; }
        else { paint(); finish(); return; }
      }
      paint();
    }
    cv.addEventListener("pointerdown", function (e) {
      var q = pos(e), st = pts[hit]; demo = -1;
      if (Math.hypot(st[0] - q[0], st[1] - q[1]) < START) { drawing = true; if (FEAT.gentleTrace && !finished) { msg.className = "ph-msg"; msg.textContent = ""; } try { cv.setPointerCapture(e.pointerId); } catch (x) {} 
        var xs = pts.map(function (k) { return k[0]; }), ys = pts.map(function (k) { return k[1]; });   // 1 Dec: a tiny stroke (the dot on i) counts with a plain tap
        if (Math.max.apply(null, xs) - Math.min.apply(null, xs) < 40 && Math.max.apply(null, ys) - Math.min.apply(null, ys) < 40) { hit = pts.length - 1; move(e); } }
      else if (FEAT.gentleTrace) { msg.className = "ph-msg tip"; msg.textContent = "Start from the green dot."; }
    });
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", function () { drawing = false; if (multi && !finished && hit > 0 && hit < pts.length - 1) { hit = 0; paint(); } });
    cv.addEventListener("pointercancel", function () { drawing = false; if (multi && !finished && hit < pts.length - 1) { hit = 0; paint(); } });
    paint();
    if (FEAT.gentleTrace) {                               // show the strokes once: a yellow dot runs along the letter, stroke by stroke
      var k = 0; demoS = 0; (function run() { if (finished || drawing || (multi && (hit > 0 || si > 0))) { demo = -1; paint(); return; }
        demo = k; paint(); k++;
        if (k < SP[demoS].length) later(run, multi ? 30 : 45);
        else if (demoS < SP.length - 1) { demoS++; k = 0; later(run, 250); }
        else { demo = -1; demoS = 0; paint(); } })();
    }
    if (FEAT.skip) {                                      // keyboard / motor-difficulty way through
      var sk = el("button", "ph-skip"); sk.type = "button"; sk.textContent = "Skip writing"; sk.onclick = function () { next(); }; card.appendChild(sk);
    }
    repeatButton(s.audio && s.audio[0]);
    later(function () { say(s.audio); }, 300);
  };
  // Hidden Sound Safari: one big picture; tap the things that start with the sound
  TYPES.scene = function (s) {
    card.innerHTML = '<h1>' + s.title + '</h1>';
    var targets = s.spots.filter(function (sp) { return L.vocab[sp.word].first === L.letter && !sp.bonus; }), found = 0, wrongHere = 0, closed = false;
    var count = el("div", "ph-count"); card.appendChild(count);
    function showCount() { var t = ""; for (var i = 0; i < targets.length; i++) t += '<span class="' + (i < found ? "on" : "off") + '">★</span>'; count.innerHTML = t; count.setAttribute("aria-label", "Found " + found + " of " + targets.length); }
    var wrap = el("div", "ph-scene"), img = el("img"); img.src = base + s.img; img.alt = s.alt || ""; wrap.appendChild(img);
    var msg = el("div", "ph-msg");
    s.spots.forEach(function (sp) {
      var v = L.vocab[sp.word], b = el("button", "ph-spot"); b.type = "button"; b.setAttribute("aria-label", sp.word);
      b.style.left = sp.box[0] + "%"; b.style.top = sp.box[1] + "%"; b.style.width = sp.box[2] + "%"; b.style.height = sp.box[3] + "%";
      b.onclick = function () {
        if (closed || b.__used) return; b.__used = true;
        if (v.first === L.letter) {
          b.classList.add("found");
          if (sp.bonus) { msg.className = "ph-msg good"; msg.textContent = v.yesText; say(v.yes || L.soundClip); return; }   // bonus find: praised, not counted
          found++; showCount();
          msg.className = "ph-msg good"; msg.textContent = v.yesText;
          if (found === targets.length) closed = true;
          var fa = s.foundAudio && s.foundAudio[found - 1];
          say(fa ? [v.yes || L.soundClip, fa] : (v.yes || L.soundClip), function () { if (closed) later(finishAll, 900); });
          if (closed) later(finishAll, fa ? 9000 : 4500);
        } else {
          missedAny++; wrongHere++; if (missedWords.indexOf(sp.word) < 0) missedWords.push(sp.word);
          b.classList.add("nope"); msg.className = "ph-msg bad";
          msg.textContent = fill(s.wrongText, { Word: cap(sp.word), first: v.first }); say(v.no);
          if (FEAT.hints) { var r = [].filter.call(wrap.querySelectorAll(".ph-spot"), function (x) { return !x.__used && L.vocab[x.getAttribute("aria-label")].first === L.letter; })[0];
            if (r) { r.classList.add("hint"); setTimeout(function () { r.classList.remove("hint"); }, 2600); } }
        }
      };
      wrap.appendChild(b);
    });
    card.appendChild(wrap); card.appendChild(msg); showCount();
    var done = false;
    function finishAll() { if (done) return; done = true; clearTimers();
      msg.className = "ph-msg good"; msg.textContent = s.finish.text; chime(); confetti();
      var me = stepIdx;
      var row = el("div", "ph-actions"); card.appendChild(row);
      row.appendChild(btn("🔄 Play again", function () { go(me); }, "alt"));   // the child can play the garden again
      row.appendChild(btn("Next", next)); }
    repeatButton(s.audio);
    later(function () { say(s.audio); }, 300);
  };
  TYPES.discover = function (s) {                           // the character walks across and leaves a dotted letter trail (Lesson A)
    card.innerHTML = '<h1>' + s.title + '</h1><p>' + s.text + '</p>';
    var stage = el("div", "ph-stage"), NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 280 300"); svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(NS, "path"); path.setAttribute("d", s.path); path.setAttribute("fill", "none"); path.setAttribute("stroke", "none"); svg.appendChild(path);
    stage.appendChild(svg);
    var walker = el("img", "ph-walker"); walker.src = base + (s.walker || L.character.img); walker.alt = ""; stage.appendChild(walker);
    card.appendChild(stage);
    var hear = btn(s.hearLabel, function () { sound(); }, "alt"), nextB = btn("Next", next); nextB.disabled = true;
    card.appendChild(hear); card.appendChild(document.createElement("br")); card.appendChild(nextB);
    repeatButton(s.audio);
    var len = path.getTotalLength(), t0 = null, dots = 0, scr = screenId, fin = false, step = 15, W = 64;
    function place(x, y) { walker.style.left = (x / 280 * 100) + "%"; walker.style.top = (y / 300 * 100) + "%"; }
    function done() { if (fin) return; fin = true; nextB.disabled = false; }
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function frame(ts) {
      if (scr !== screenId) return;
      if (t0 === null) t0 = ts;
      var el_ = (ts - t0) / 1000, walkIn = 1.0, dur = s.seconds || 4.5;
      var p0 = path.getPointAtLength(0);
      if (el_ < walkIn) { var k = el_ / walkIn; place(-40 + (p0.x + 40) * k, p0.y); requestAnimationFrame(frame); return; }
      var L2 = Math.min(1, (el_ - walkIn) / dur) * len, pt = path.getPointAtLength(L2);
      place(pt.x, pt.y);
      while (dots * step <= L2) { var q = path.getPointAtLength(dots * step), c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", q.x); c.setAttribute("cy", q.y); c.setAttribute("r", 5); c.setAttribute("fill", "#7B4CC9"); svg.appendChild(c); dots++; }
      if (L2 < len) requestAnimationFrame(frame); else { walkOff(pt.x, pt.y); }
    }
    function walkOff(x0, y0) {                             // Andy walks away so the letters are clear to see
      var t1 = null; (function off(ts) { if (scr !== screenId) return; if (t1 === null) t1 = ts; var k = Math.min(1, (ts - t1) / 1200);
        place(x0 + (340 - x0) * k, y0 + (250 - y0) * k); if (k < 1) requestAnimationFrame(off); else { walker.style.display = "none"; done(); } })(performance.now());
    }
    walker.style.setProperty("--w", W + "px");
    if (reduce) { for (var d = 0; d * step <= len; d++) { var q = path.getPointAtLength(d * step), c = document.createElementNS(NS, "circle"); c.setAttribute("cx", q.x); c.setAttribute("cy", q.y); c.setAttribute("r", 5); c.setAttribute("fill", "#7B4CC9"); svg.appendChild(c); }
      walker.style.display = "none"; done(); } else { later(function () { requestAnimationFrame(frame); }, 300); }
    later(function () { say(s.audio); }, 300);
    later(done, 12000);
  };
  TYPES.speak = function (s) {                              // say the word slowly: picture, listen, "I said it!" (no microphone, nothing is recorded)
    var i = 0;
    function show() {
      var it = s.items[i];
      card.innerHTML = '<h1>' + s.title + '</h1><div class="ph-word"><img src="' + base + it.img + '" alt="' + it.word + '"></div><p class="ph-say">' + it.text + '</p>';
      var listen = btn("🔊 Listen", function () { replay(it.audio); }, "alt"), said = btn("I said it!", function () {
        i++; if (i < s.items.length) { show(); } else { fin(); } });
      card.appendChild(listen); card.appendChild(document.createElement("br")); card.appendChild(said);
      later(function () { say(it.audio); }, 300);
    }
    function fin() {
      card.innerHTML = '<h1>' + s.finish.title + '</h1><p>' + s.finish.text + '</p>';
      var nb = btn("Next", next); nb.disabled = true; card.appendChild(nb);
      var open = function () { nb.disabled = false; }; say(s.finish.audio, open); later(open, 8000); confetti();
    }
    show();
  };
  TYPES.shadow = function (s) {                             // Mystery shadows: a dark shadow, pick the matching picture; it lights up and says the word (Lesson A)
    var r = 0;
    function round() {
      var word = s.rounds[r].word, choices = s.rounds[r].choices, v = L.vocab[word], closed = false, wrongHere = 0;
      card.innerHTML = '<h1>' + s.title + '</h1><p>' + s.text + '</p>';
      var sh = el("div", "ph-shadow"), im = el("img"); im.src = base + v.img; im.alt = "A dark shadow"; sh.appendChild(im);
      var grid = el("div", "ph-grid" + (L.center ? " n" + choices.length : "")), msg = el("div", "ph-msg");
      shuffled(choices).forEach(function (name) {
        var b = choiceButton(name);
        b.onclick = function () {
          if (closed || b.__used) return;
          if (name === word) {
            closed = true; b.className = "ph-choice right used"; sh.classList.add("lit");
            msg.className = "ph-msg good"; msg.textContent = v.yesText;
            var moved = false, go = function () { if (moved) return; moved = true; clearTimers(); r++; if (r < s.rounds.length) round(); else finishAll(); };
            var extra = s.foundAudio && s.foundAudio[r]; if (extra && s.foundText) msg.textContent = v.yesText + " " + s.foundText[r];
            say(extra ? [v.yes, extra] : v.yes, function () { later(go, 900); }); later(go, extra ? 9000 : 5000);
          } else {
            missedAny++; wrongHere++; b.className = "ph-choice wrong used"; b.__used = true;
            msg.className = "ph-msg bad"; msg.textContent = s.wrongText; say(s.wrongAudio);
          }
        };
        grid.appendChild(b);
      });
      card.appendChild(sh); card.appendChild(grid); card.appendChild(msg);
      repeatButton(s.audio);
      if (r === 0 && s.audio) later(function () { say(s.audio); }, 300);
    }
    function finishAll() {
      clearTimers(); stopVoice();
      card.innerHTML = '<img class="ph-sunny" src="' + base + L.character.img + '" alt="' + L.character.alt + '"><h1>' + s.finish.title + '</h1><p>' + s.finish.text + '</p>';
      card.appendChild(btn("Next", next)); say(s.finish.audio); confetti();
    }
    round();
  };
  TYPES.done = function (s) {
    var stars = missedAny === 0 ? 3 : missedAny <= 2 ? 2 : 1;
    prog.done[L.id] = Math.max(prog.done[L.id] || 0, stars);
    track("phonics_lesson_complete", { stars: stars });
    var h = prog.history[L.id] || { best: 0, plays: 0, missed: [] };
    h.best = Math.max(h.best || 0, stars); h.plays = (h.plays || 0) + 1; h.last = today(); h.missed = missedWords.slice(0, 12);
    prog.history[L.id] = h; save(); drawMap();
    var idx = -1; order.forEach(function (o, i) { if (o.id === L.id) idx = i; });
    var nxt = order[idx + 1], nxtReady = FEAT.unlock && nxt && registry[nxt.id];
    card.innerHTML = '<img class="ph-sunny" src="' + base + (s.img || L.character.img) + '" alt="' + (s.alt || L.character.alt) + '"><h1>' + s.title + '</h1><div class="ph-stars">' + "★".repeat(stars) + '</div>' +
      '<p>' + s.text + '</p>' + (nxt ? '<p class="ph-cap">Next lesson: <b>' + nxt.id + '</b>' + (nxtReady ? '' : ' (coming soon)') + '.</p>' : '') +
      (s.link ? '<a class="ph-link" href="' + s.link.href + '">' + s.link.text + '</a><br>' : '');
    if (nxtReady) { var a = btn("Next lesson ▶", function () { location.search = "?l=" + nxt.id; }); card.appendChild(a); }
    card.appendChild(btn("Play again", function () { go(0); }, "alt"));
    say(s.audio); confetti();
  };

  // ---------- picture games ----------
  var GAMES = {};
  function choiceButton(name) {
    var v = L.vocab[name], b = el("button", "ph-choice"); b.type = "button"; b.setAttribute("aria-label", name);
    b.innerHTML = '<img src="' + base + v.img + '" alt="' + (v.alt || name) + '">'; return b;
  }
  function flyTo(target, b) {
    try {
      var s = target.getBoundingClientRect(), q = b.getBoundingClientRect();
      var im = b.querySelector("img").cloneNode(); im.className = "ph-fly";
      im.style.left = q.left + q.width / 2 - 30 + "px"; im.style.top = q.top + q.height / 2 - 30 + "px"; im.style.width = "60px"; im.style.height = "60px";
      document.body.appendChild(im);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        im.style.transform = "translate(" + (s.left + s.width / 2 - q.left - q.width / 2) + "px," + (s.top + s.height / 2 - q.top - q.height / 2) + "px) scale(.3)"; im.style.opacity = "0"; }); });
      setTimeout(function () { if (im.parentNode) im.parentNode.removeChild(im); }, 800);
    } catch (e) {}
  }
  function enableDrag(b, target, onDrop) {                 // optional drag: drop the picture on the target = same as tapping
    if (LEGACY) return;
    var ghost = null, sx = 0, sy = 0, moved = false;
    b.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; moved = false; ghost = null; });
    b.addEventListener("pointermove", function (e) {
      if (e.buttons === 0 && e.pointerType === "mouse") return;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) {
        moved = true; ghost = b.querySelector("img").cloneNode(); ghost.className = "ph-drag"; document.body.appendChild(ghost);
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
      }
      if (ghost) { ghost.style.left = e.clientX - 42 + "px"; ghost.style.top = e.clientY - 42 + "px"; }
    });
    function drop() { if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost); ghost = null; }
    b.addEventListener("pointercancel", drop); b.addEventListener("lostpointercapture", function () { setTimeout(drop, 0); });
    b.addEventListener("pointerup", function (e) {
      if (!ghost) return;
      var r = target.getBoundingClientRect(); if (ghost.parentNode) ghost.parentNode.removeChild(ghost); ghost = null;
      b.__justDragged = true; setTimeout(function () { b.__justDragged = false; }, 60);
      if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 30) onDrop();
    });
  }
  // "tap" (Sunny glows) and "basket" (pictures go into a basket): tap or drag the pictures that start with the sound
  function sortGame(s, basket) {
    var rounds = s.rounds.map(function (r) { return r.items || r; });
    var total = 0; rounds.forEach(function (r) { r.forEach(function (n) { if (L.vocab[n].first === L.letter) total++; }); });
    var r = 0, fed = 0;
    function shine() {
      var t = document.getElementById("target"); if (!t || basket) return;
      var k = fed / total; t.style.transform = "scale(" + (1 + 0.18 * k) + ")";
      t.style.filter = "drop-shadow(0 0 " + Math.round(34 * k) + "px rgba(255,193,7," + (0.3 + 0.7 * k) + "))";
    }
    function round() {
      var list = rounds[r], left = list.filter(function (n) { return L.vocab[n].first === L.letter; }).length, wrongHere = 0;
      [].forEach.call(document.querySelectorAll(".ph-drag,.ph-fly"), function (c) { c.parentNode.removeChild(c); });
      card.innerHTML = (basket ? '<div class="ph-basket" id="target" aria-hidden="true">' + (s.bin || "🧺") + '</div>'
        : '<img class="ph-sunny" id="target" src="' + base + L.character.img + '" alt="' + L.character.alt + '">') + '<h1>' + s.title + '</h1>' + (s.text ? '<p>' + s.text + '</p>' : '');
      var target = document.getElementById("target");
      var grid = el("div", "ph-grid" + (L.center ? " n" + list.length : "")), msg = el("div", "ph-msg");
      var done = false;
      function nextRound() { if (done) return; done = true; clearTimers(); r++; r < rounds.length ? round() : finishAll(); }
      shuffled(list).forEach(function (name) {
        var v = L.vocab[name], b = choiceButton(name);
        function choose() {
          if (b.__used || grid.__closed) return;
          if (v.first === L.letter) {
            b.className = "ph-choice right used"; b.__used = true; fed++; left--; shine();
            msg.className = "ph-msg good"; msg.textContent = v.yesText;
            flyTo(target, b); if (basket) { target.classList.add("got"); setTimeout(function () { target.classList.remove("got"); }, 350); }
            if (left === 0) grid.__closed = true;
            say(v.yes, function () { if (left === 0) later(nextRound, 1400); });
            if (left === 0) later(nextRound, 3500);
          } else {
            missedAny++; wrongHere++; if (missedWords.indexOf(name) < 0) missedWords.push(name);
            b.className = "ph-choice wrong used"; b.__used = true; msg.className = "ph-msg bad";
            msg.textContent = fill(s.wrongText, { Word: cap(name), first: v.first });
            say(v.no);
            if (FEAT.hints && wrongHere >= 1) {           // after a wrong tap: gently show one right picture
              var right = [].filter.call(grid.children, function (x) { return x.className.indexOf("used") < 0 && L.vocab[x.getAttribute("aria-label")].first === L.letter; })[0];
              if (right) { right.classList.add("hint"); setTimeout(function () { right.classList.remove("hint"); }, 2600); }
            }
          }
        }
        b.onclick = function () { if (b.__justDragged) return; choose(); };
        enableDrag(b, target, choose);
        grid.appendChild(b);
      });
      card.appendChild(grid); card.appendChild(msg);
      shine();
      repeatButton(s.audio);
      if (r === 0) later(function () { say(s.audio); }, 300);
    }
    function finishAll() {
      clearTimers(); stopVoice();
      card.innerHTML = (basket ? '<div class="ph-basket" id="target" aria-hidden="true">' + (s.bin || "🧺") + '</div>'
        : '<img class="ph-sunny" id="target" src="' + base + L.character.img + '" alt="' + (s.finish.alt || L.character.alt) + '" style="margin:10px 0 14px">') +
        '<h1>' + s.finish.title + '</h1><p>' + s.finish.text + '</p>';
      fed = total; shine();
      card.appendChild(btn("Next", next));
      say(s.finish.audio); confetti();
    }
    round();
  }
  GAMES.tap = function (s) { sortGame(s, false); };
  GAMES.basket = function (s) { sortGame(s, true); };
  // "oddOneOut": each round shows a row; tap the ONE picture that does NOT start with the sound
  GAMES.oddOneOut = function (s) {
    var r = 0, rounds = s.oddRounds || [];
    function round() {
      var list = rounds[r];
      card.innerHTML = '<h1>' + (s.oddTitle || "Which one does not start with " + L.soundText + "?") + '</h1>';
      var row = el("div", "ph-row"), msg = el("div", "ph-msg"), done = false;
      shuffled(list).forEach(function (name) {
        var v = L.vocab[name], b = choiceButton(name);
        b.onclick = function () {
          if (done) return;
          if (v.first !== L.letter) {
            done = true; b.className = "ph-choice right"; msg.className = "ph-msg good";
            msg.textContent = fill(s.oddYesText || "Yes! {Word} starts with {first}.", { Word: cap(name), first: v.first });
            say(v.odd || null); later(function () { r++; r < rounds.length ? round() : next(); }, 2600);
          } else {
            missedAny++; b.className = "ph-choice wrong used"; msg.className = "ph-msg bad";
            msg.textContent = fill(s.oddNoText || "{Word} starts with {first}. Find the one that does not.", { Word: cap(name), first: L.soundText });
          }
        };
        row.appendChild(b);
      });
      card.appendChild(row); card.appendChild(msg);
    }
    round();
  };

  // ---------- start ----------
  function start() {
    card = document.getElementById("card"); if (!LEGACY) document.body.classList.add("ph-new");
    var want = params.get("l"), first = order[0] && order[0].id, id = want && registry[want] ? want : first;
    var wi = -1; order.forEach(function (o, i) { if (o.id === id) wi = i; });
    if (want && registry[want] && FEAT.unlock && !isOpen(wi)) id = first;    // a locked lesson opens lesson 1 instead
    L = registry[id]; base = L.base || ""; if (L.center) card.classList.add("ph-center");
    if (LEGACY) L.steps = L.steps.filter(function (st) { return st.type !== "scene"; });   // legacy = the page before Phase 1
    if (!LEGACY && params.get("dev") === "1" && params.get("game")) L.steps.forEach(function (st) { if (st.type === "pictures") st.game = params.get("game"); });
    var bar = document.getElementById("steps"); bar.innerHTML = ""; L.steps.forEach(function () { bar.appendChild(el("span")); });
    if (L.parentNote) document.getElementById("note").innerHTML = L.parentNote;
    drawMap(); go(0);
  }
  VP.start = start;
})();
