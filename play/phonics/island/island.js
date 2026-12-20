/* Sunny's Sound Island - prototype with lesson p (20 Dec 2026).
   Voice: sample browser voice for now; her recorded clips replace it later (audio/<name>.mp3 is used first if it exists).
   Progress: reads the old lessons' "vp_phonics_v1" (done stars) and writes p there too, so one progress for all lessons. */
(function () {
  "use strict";
  var app = document.getElementById("app");
  var KEY = "vp_phonics_v1", prog = { done: {} };
  try { prog = JSON.parse(localStorage.getItem(KEY)) || prog; } catch (e) {}
  if (!prog.done) prog.done = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {} }

  /* ---------------- sound ---------------- */
  var AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === "suspended") AC.resume(); return AC; }
  var CLIPS = { s: "../audio/sss.mp3", a: "../a/audio/a_sound.mp3", t: "../t/audio/t_sound.mp3", i: "../i/audio/i_sound.mp3",
                great: "../audio/great.mp3", hooray: "../audio/hooray.mp3" };
  var cache = {};
  function clip(src) { if (!cache[src]) { cache[src] = new Audio(src); cache[src].preload = "auto"; } var a = cache[src]; try { a.currentTime = 0; } catch (e) {} return a; }
  function pSynth() {            // stand-in for her recorded "p": a short puff of air
    var c = ac(); if (!c) return;
    var n = c.sampleRate * 0.09, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5);
    var s = c.createBufferSource(); s.buffer = b;
    var f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 0.7;
    var g = c.createGain(); g.gain.value = 1.6;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start();
  }
  var pHave = null;
  function sound(ch) {
    ch = ch.toLowerCase();
    if (ch === "p") {
      if (pHave === null) { var t = new Audio("audio/p_sound.mp3"); t.oncanplaythrough = function () { pHave = t; }; t.onerror = function () { pHave = false; }; t.load(); }
      if (pHave) { pHave.currentTime = 0; pHave.play(); } else pSynth();
      return;
    }
    if (CLIPS[ch]) clip(CLIPS[ch]).play().catch(function () {});
  }
  var VOICE = null;
  function pickVoice() {
    if (!window.speechSynthesis) return;
    var vs = speechSynthesis.getVoices(); if (!vs.length) return;
    var pref = ["en-IN", "en-GB", "en-US", "en"];
    for (var k = 0; k < pref.length && !VOICE; k++)
      for (var j = 0; j < vs.length; j++) if (vs[j].lang && vs[j].lang.replace("_", "-").indexOf(pref[k]) === 0) { VOICE = vs[j]; break; }
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text, done) {
    if (!window.speechSynthesis) { if (done) setTimeout(done, 300); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ""));
    if (VOICE) u.voice = VOICE; u.rate = 0.88; u.pitch = 1.1;
    if (done) { var fired = false; u.onend = function () { if (!fired) { fired = true; done(); } }; setTimeout(function () { if (!fired) { fired = true; done(); } }, 7000); }
    speechSynthesis.speak(u);
  }
  function cheer() { clip(CLIPS[Math.random() < 0.5 ? "great" : "hooray"]).play().catch(function () {}); }

  /* ---------------- pictures (drawn here, flat outline style) ---------------- */
  var S = 'stroke="#13234A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  var ART = {
    pip: '<svg viewBox="0 0 200 240"><ellipse cx="100" cy="226" rx="60" ry="10" fill="#000" opacity=".08"/>' +
      '<path d="M60 222 q-6 10 12 10 l20 -6z M140 222 q6 10 -12 10 l-20 -6z" fill="#F39A1E" ' + S + '/>' +
      '<ellipse cx="100" cy="140" rx="70" ry="88" fill="#1F2C4D" ' + S + '/>' +
      '<ellipse cx="100" cy="158" rx="48" ry="64" fill="#fff" ' + S + '/>' +
      '<path d="M32 130 q-24 40 6 62" fill="#1F2C4D" ' + S + '/><path d="M168 130 q24 40 -6 62" fill="#1F2C4D" ' + S + '/>' +
      '<circle cx="78" cy="86" r="14" fill="#fff" ' + S + '/><circle cx="122" cy="86" r="14" fill="#fff" ' + S + '/>' +
      '<circle cx="81" cy="88" r="6" fill="#13234A"/><circle cx="119" cy="88" r="6" fill="#13234A"/>' +
      '<path d="M88 104 l12 16 l12 -16z" fill="#F39A1E" ' + S + '/>' +
      '<circle cx="64" cy="112" r="8" fill="#F7A1B5"/><circle cx="136" cy="112" r="8" fill="#F7A1B5"/>' +
      '<path d="M44 52 q56 -40 112 0 q-56 -12 -112 0z" fill="#E8456B" ' + S + '/><circle cx="100" cy="22" r="12" fill="#FFC93C" ' + S + '/></svg>',
    pan: '<svg viewBox="0 0 220 140"><path d="M30 60 h130 q0 60 -65 60 q-65 0 -65 -60z" fill="#9AA6B8" ' + S + '/>' +
      '<path d="M160 70 h52" ' + S + ' stroke-width="12"/><ellipse cx="95" cy="60" rx="65" ry="12" fill="#6B778A" ' + S + '/>' +
      '<g fill="#FFF3C4" ' + S + ' stroke-width="3"><circle cx="70" cy="52" r="10"/><circle cx="92" cy="48" r="11"/><circle cx="115" cy="53" r="10"/><circle cx="102" cy="40" r="9"/></g></svg>',
    corn: '<svg viewBox="0 0 40 40"><g fill="#FFF3C4" stroke="#13234A" stroke-width="2.5"><circle cx="14" cy="22" r="9"/><circle cx="26" cy="20" r="10"/><circle cx="20" cy="12" r="8"/></g><circle cx="22" cy="28" r="4" fill="#F7C548"/></svg>',
    pig: '<svg viewBox="0 0 200 160"><ellipse cx="100" cy="95" rx="78" ry="52" fill="#F7A1B5" ' + S + '/>' +
      '<path d="M48 50 l-6 -28 l26 16z M152 50 l6 -28 l-26 16z" fill="#F7A1B5" ' + S + '/>' +
      '<ellipse cx="100" cy="104" rx="28" ry="20" fill="#F48BA4" ' + S + '/><circle cx="91" cy="104" r="4" fill="#13234A"/><circle cx="109" cy="104" r="4" fill="#13234A"/>' +
      '<circle cx="72" cy="78" r="6" fill="#13234A"/><circle cx="128" cy="78" r="6" fill="#13234A"/>' +
      '<path d="M178 92 q18 -6 8 -18 q-8 -6 -6 6" fill="none" ' + S + '/></svg>',
    pen: '<svg viewBox="0 0 200 200"><g transform="rotate(-40 100 100)"><rect x="86" y="20" width="28" height="130" rx="8" fill="#1E5BB8" ' + S + '/>' +
      '<path d="M86 150 l14 34 l14 -34z" fill="#FFE2A8" ' + S + '/><path d="M96 174 l4 10 l4 -10z" fill="#13234A"/>' +
      '<rect x="80" y="20" width="40" height="22" rx="6" fill="#2E9E4F" ' + S + '/><path d="M114 30 v52" ' + S + '/></g></svg>',
    pot: '<svg viewBox="0 0 200 170"><path d="M40 60 h120 v60 q0 36 -36 36 h-48 q-36 0 -36 -36z" fill="#E8456B" ' + S + '/>' +
      '<rect x="30" y="48" width="140" height="18" rx="9" fill="#C93558" ' + S + '/><path d="M30 80 h-14 M170 80 h14" ' + S + ' stroke-width="10"/>' +
      '<rect x="88" y="32" width="24" height="16" rx="6" fill="#C93558" ' + S + '/><path d="M70 22 q6 -12 0 -20 M100 20 q6 -12 0 -18 M130 22 q6 -12 0 -20" fill="none" stroke="#9AA6B8" stroke-width="4" stroke-linecap="round"/></svg>',
    panda: '<svg viewBox="0 0 200 190"><circle cx="48" cy="44" r="24" fill="#13234A"/><circle cx="152" cy="44" r="24" fill="#13234A"/>' +
      '<ellipse cx="100" cy="98" rx="78" ry="70" fill="#fff" ' + S + '/>' +
      '<ellipse cx="68" cy="90" rx="18" ry="24" fill="#13234A" transform="rotate(25 68 90)"/><ellipse cx="132" cy="90" rx="18" ry="24" fill="#13234A" transform="rotate(-25 132 90)"/>' +
      '<circle cx="70" cy="90" r="6" fill="#fff"/><circle cx="130" cy="90" r="6" fill="#fff"/>' +
      '<ellipse cx="100" cy="120" rx="12" ry="8" fill="#13234A"/><path d="M88 138 q12 10 24 0" fill="none" ' + S + '/></svg>',
    parrot: '<svg viewBox="0 0 200 220"><path d="M100 200 l-14 -50 h28z" fill="#1E5BB8" ' + S + '/>' +
      '<ellipse cx="100" cy="120" rx="50" ry="62" fill="#2E9E4F" ' + S + '/><circle cx="100" cy="62" r="40" fill="#2E9E4F" ' + S + '/>' +
      '<path d="M120 60 q30 4 22 34 q-10 -14 -24 -12z" fill="#F39A1E" ' + S + '/><circle cx="104" cy="52" r="10" fill="#fff" ' + S + '/><circle cx="106" cy="53" r="4" fill="#13234A"/>' +
      '<path d="M66 110 q-20 30 4 56 q24 -10 20 -46z" fill="#FFC93C" ' + S + '/><path d="M80 30 q-10 -20 6 -26 q6 14 4 26" fill="#E8456B" ' + S + '/></svg>',
    tap: '<svg viewBox="0 0 200 200"><rect x="20" y="30" width="26" height="80" rx="8" fill="#9AA6B8" ' + S + '/>' +
      '<path d="M46 56 h90 q24 0 24 24 v22 h-30 v-16 h-84z" fill="#C3CCD8" ' + S + '/><rect x="70" y="30" width="40" height="14" rx="6" fill="#1E5BB8" ' + S + '/><path d="M90 44 v12" ' + S + '/>' +
      '<path d="M145 118 q-10 16 0 22 q10 -6 0 -22z M145 150 q-10 16 0 22 q10 -6 0 -22z" fill="#7FD3E8" ' + S + ' stroke-width="3"/></svg>',
    sip: '<svg viewBox="0 0 200 200"><path d="M60 70 h80 l-10 110 h-60z" fill="#FFC93C" ' + S + '/><path d="M62 92 h76" ' + S + '/>' +
      '<path d="M108 70 l20 -58 h26" fill="none" stroke="#E8456B" stroke-width="9" stroke-linecap="round"/><path d="M66 110 h68 l-6 64 h-56z" fill="#F39A1E" opacity=".55"/></svg>'
  };
  function art(name, cls) { return '<div class="' + (cls || "") + '">' + ART[name] + "</div>"; }
  function img(src) { return '<img src="' + src + '" alt="">'; }

  /* ---------------- the lesson ---------------- */
  var STEPS = ["story", "mouth", "hunt", "trace", "balloons", "review", "read", "reward"];
  var step = 0, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; if (window.speechSynthesis) speechSynthesis.cancel(); }

  function frame(title, sayText, body) {
    var dots = STEPS.map(function (s, i) { return '<i class="' + (i < step ? "done" : i === step ? "on" : "") + '"></i>'; }).join("");
    app.innerHTML = '<div class="top"><button class="btn-round" id="home" aria-label="Map">🏝️</button><div class="dots">' + dots +
      '</div><button class="btn-round" id="again" aria-label="Hear again">🔊</button><button class="btn-round" id="par" aria-label="For parents">👪</button></div>' +
      "<h2>" + title + '</h2><p class="say">' + sayText + '</p><div class="stage" id="stage">' + body + '</div><button class="next" id="next">Next ➜</button>';
    document.getElementById("home").onclick = map;
    document.getElementById("again").onclick = function () { speak(sayText); };
    document.getElementById("par").onclick = parents;
    document.getElementById("next").onclick = function () { step++; run(); };
    speak(sayText);
  }
  function showNext() { var n = document.getElementById("next"); if (n) n.classList.add("show"); }
  function run() { clear(); window.scrollTo(0, 0); ({ story: story, mouth: mouth, hunt: hunt, trace: trace, balloons: balloons, review: review, read: read, reward: reward })[STEPS[step]](); }

  // 1. story: Pip pops popcorn, p p p
  function story() {
    frame("Pip's Popcorn", "This is Pip the Penguin. Pip loves popcorn! Pop, pop, pop! Tap the pan to pop the popcorn. Say p, p, p!",
      '<div class="popfield">' + art("pip", "pip waddle") + art("pan", "pan") + '</div><p class="count" id="cnt">Tap the pan! 0 / 6</p>');
    var n = 0, field = document.querySelector(".popfield");
    document.querySelector(".pan").onclick = function () {
      ac(); sound("p"); n++;
      var k = document.createElement("div"); k.className = "corn"; k.innerHTML = ART.corn;
      k.style.setProperty("--dx", (Math.random() * 160 - 120) + "px"); k.style.setProperty("--dy", (-90 - Math.random() * 130) + "px"); k.style.setProperty("--r", (Math.random() * 360) + "deg");
      field.appendChild(k);
      var w = document.createElement("div"); w.className = "pword"; w.textContent = "p!";
      w.style.setProperty("--dx", (Math.random() * 60 - 30) + "px"); w.style.setProperty("--dy", "-120px"); w.style.setProperty("--r", "0deg");
      field.appendChild(w); later(function () { w.remove(); }, 800);
      document.getElementById("cnt").textContent = n < 6 ? "Pop! " + n + " / 6" : "Yummy! Pip says: p, p, p!";
      if (n === 6) { cheer(); showNext(); }
    };
  }

  // 2. mouth moment
  function mouth() {
    var lips = '<svg viewBox="0 0 230 190"><circle cx="100" cy="95" r="88" fill="#F9D2B0" stroke="#13234A" stroke-width="5"/>' +
      '<circle cx="70" cy="52" r="9" fill="#13234A"/><circle cx="130" cy="52" r="9" fill="#13234A"/><path d="M100 62 q-8 14 0 18" fill="none" stroke="#13234A" stroke-width="4" stroke-linecap="round"/><circle cx="52" cy="82" r="10" fill="#F7A1B5"/><circle cx="148" cy="82" r="10" fill="#F7A1B5"/>' +
      '<g id="closed"><path d="M50 112 q50 -18 100 0 q-50 22 -100 0z" fill="#E8456B" stroke="#13234A" stroke-width="5"/><path d="M50 112 h100" stroke="#13234A" stroke-width="4"/></g>' +
      '<g id="open" style="display:none"><path d="M54 108 q46 -26 92 0 q-46 40 -92 0z" fill="#E8456B" stroke="#13234A" stroke-width="5"/><ellipse cx="100" cy="114" rx="26" ry="12" fill="#7A1730"/></g>' +
      '<g class="air" id="air" stroke="#1E5BB8" stroke-width="5" stroke-linecap="round" fill="none"><path d="M160 98 h30"/><path d="M164 112 h44"/><path d="M160 126 h30"/></g></svg>';
    frame("How do we say p?", "Press your lips together. Then pop them open! p! Put your hand in front of your mouth and say p. Can you feel a little puff of air?",
      '<div class="mouthbox">' + lips + '</div><button class="big-btn orange" id="hear">🔊 Say p with me</button>' +
      '<p class="tip"><b>For parents:</b> say a short <b>p</b>, just a puff of air, no voice. Not "puh" and not "pee". Hold a tissue in front of the mouth: it moves when p is right!</p>');
    var times = 0;
    function show() {
      var c = document.getElementById("closed"), o = document.getElementById("open"), a = document.getElementById("air"); if (!c) return;
      c.style.display = ""; o.style.display = "none";
      later(function () { if (!o.isConnected) return; c.style.display = "none"; o.style.display = ""; sound("p"); a.classList.remove("go"); void a.getBoundingClientRect(); a.classList.add("go"); }, 600);
      later(function () { if (!c.isConnected) return; c.style.display = ""; o.style.display = "none"; }, 1500);
    }
    document.getElementById("hear").onclick = function () { ac(); show(); times++; if (times >= 2) showNext(); };
    later(show, 2600);
  }

  // 3. sound hunt in Pip's park
  function hunt() {
    var items = [
      { k: "pig", p: 1, x: 6, y: 58 }, { k: "pen", p: 1, x: 40, y: 72 }, { k: "pot", p: 1, x: 72, y: 60 },
      { k: "panda", p: 1, x: 70, y: 22 }, { k: "parrot", p: 1, x: 8, y: 14 },
      { k: "sock", img: "../sock.webp", w: "s", x: 40, y: 38 }, { k: "apple", img: "../a/apple.webp", w: "a", x: 72, y: 84, sm: 1 }, { k: "tent", img: "../t/tent.webp", w: "t", x: 8, y: 82, sm: 1 }];
    var html = '<div class="scene"><svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%"><circle cx="88" cy="10" r="7" fill="#FFC93C"/><path d="M0 58 q25 -8 50 0 t50 0 v42 h-100z" fill="#8CCB60"/></svg>';
    items.forEach(function (t, i) {
      html += '<div class="thing" data-i="' + i + '" style="left:' + t.x + "%;top:" + (t.y - 14) + "%;" + (t.sm ? "width:18%" : "") + '">' + (t.img ? img(t.img) : ART[t.k]) + "</div>";
    });
    frame("Find the p things!", "Pip is at the park. Find five things that start with p. Tap them!", html + '</div><p class="count" id="cnt">⭐ 0 / 5</p>');
    var found = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".thing"), function (el) {
      el.onclick = function () {
        var t = items[+el.dataset.i]; ac();
        if (t.p) {
          if (el.classList.contains("found")) return;
          el.classList.add("found"); found++; sound("p"); later(function () { speak(t.k + "! p, " + t.k + "!"); }, 250);
          document.getElementById("cnt").textContent = "⭐ " + found + " / 5";
          if (found === 5) later(function () { cheer(); showNext(); }, 1600);
        } else {
          el.classList.remove("wobble"); void el.offsetWidth; el.classList.add("wobble");
          speak(t.k + " starts with " + t.w + ". Pip wants p!");
        }
      };
    });
  }

  // 4. trace P and p in the school book shapes, then write in the air
  var SHAPES = {"P": {"w": 0.56, "s": [[[0.0, 1.0], [0.0, 0.917], [0.0, 0.833], [0.0, 0.75], [0.0, 0.667], [0.0, 0.583], [0.0, 0.5], [0.0, 0.417], [0.0, 0.333], [0.0, 0.25], [0.0, 0.167], [0.0, 0.083], [0.0, 0.0], [0.0, 0.0]], [[0.0, 1.0], [0.025, 1.0], [0.05, 1.0], [0.075, 1.0], [0.1, 1.0], [0.125, 1.0], [0.15, 1.0], [0.175, 1.0], [0.2, 1.0], [0.225, 1.0], [0.25, 1.0], [0.275, 1.0], [0.3, 1.0], [0.326, 0.999], [0.377, 0.988], [0.425, 0.967], [0.467, 0.936], [0.502, 0.897], [0.528, 0.852], [0.545, 0.802], [0.55, 0.75], [0.545, 0.698], [0.528, 0.648], [0.502, 0.603], [0.467, 0.564], [0.425, 0.533], [0.377, 0.512], [0.326, 0.501], [0.3, 0.5], [0.275, 0.5], [0.25, 0.5], [0.225, 0.5], [0.2, 0.5], [0.175, 0.5], [0.15, 0.5], [0.125, 0.5], [0.1, 0.5], [0.075, 0.5], [0.05, 0.5], [0.025, 0.5], [0.0, 0.5], [0.0, 0.5]]]}, "p": {"w": 0.48, "s": [[[0.0, 0.5], [0.0, 0.417], [0.0, 0.333], [0.0, 0.25], [0.0, 0.167], [0.0, 0.083], [0.0, 0.0], [0.0, -0.083], [0.0, -0.167], [0.0, -0.25], [0.0, -0.333], [0.0, -0.417], [0.0, -0.5], [0.0, -0.5]], [[0.014, 0.336], [0.036, 0.382], [0.067, 0.424], [0.106, 0.457], [0.15, 0.482], [0.198, 0.496], [0.248, 0.5], [0.298, 0.493], [0.345, 0.475], [0.388, 0.447], [0.424, 0.411], [0.452, 0.367], [0.471, 0.319], [0.479, 0.267], [0.478, 0.215], [0.466, 0.164], [0.444, 0.118], [0.413, 0.076], [0.374, 0.043], [0.33, 0.018], [0.282, 0.004], [0.232, 0.0], [0.182, 0.007], [0.135, 0.025], [0.092, 0.053], [0.056, 0.089], [0.028, 0.133], [0.009, 0.181], [0.001, 0.233], [0.002, 0.285], [0.014, 0.336], [0.014, 0.336]]]}};
  function trace() {
    frame("Draw P and p", "Put your finger on the green dot. Follow the dots to draw big P.",
      '<div class="tracewrap"><canvas id="cv" width="600" height="600"></canvas></div>');
    var cv = document.getElementById("cv"), g = cv.getContext("2d"), order = ["P", "p"], li = 0;
    var strokes, si, pi, U = 330, ox, base, drawing = false;
    function setup() {
      var sh = SHAPES[order[li]]; U = order[li] === "P" ? 380 : 360;
      ox = 300 - sh.w * U / 2; base = order[li] === "P" ? 490 : 400;
      strokes = sh.s.map(function (st) { return st.map(function (p) { return [ox + p[0] * U, base - p[1] * U]; }); });
      si = 0; pi = 0; draw();
    }
    function draw() {
      g.clearRect(0, 0, 600, 600);
      g.strokeStyle = "#E3D9C6"; g.lineWidth = 2; [base - U, base - U / 2, base, base + U / 2].forEach(function (y, k) { if (y > 10 && y < 590) { g.setLineDash(k === 1 ? [8, 8] : []); g.beginPath(); g.moveTo(20, y); g.lineTo(580, y); g.stroke(); } });
      g.setLineDash([]); g.lineCap = "round"; g.lineJoin = "round";
      strokes.forEach(function (st, k) {
        g.strokeStyle = "#D7E6F7"; g.lineWidth = 46; g.beginPath(); st.forEach(function (p, j) { j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();
        var upto = k < si ? st.length : k === si ? pi + 1 : 0;
        if (upto > 0) { g.strokeStyle = ["#E8456B", "#F39A1E", "#7B4CC9"][k % 3]; g.lineWidth = 34; g.beginPath(); st.slice(0, upto).forEach(function (p, j) { j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
        if (k >= si) { g.fillStyle = "#13234A"; for (var j = (k === si ? pi + 1 : 0); j < st.length; j += 2) { g.beginPath(); g.arc(st[j][0], st[j][1], 4, 0, 7); g.fill(); } }
      });
      if (si < strokes.length) { var s0 = strokes[si][pi]; g.fillStyle = "#2E9E4F"; g.beginPath(); g.arc(s0[0], s0[1], 20, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "800 22px Baloo 2"; g.textAlign = "center"; g.fillText(si + 1, s0[0], s0[1] + 8); }
    }
    function pos(e) { var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * 600 / r.width, (t.clientY - r.top) * 600 / r.height]; }
    function move(e) {
      if (!drawing || si >= strokes.length) return; e.preventDefault();
      var p = pos(e), st = strokes[si];
      while (pi < st.length - 1) { var q = st[pi + 1]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 48) pi++; else break; }
      if (pi >= st.length - 1) { si++; pi = 0; drawing = false; if (si >= strokes.length) { draw(); finish(); return; } }
      draw();
    }
    function startT(e) { ac(); if (si >= strokes.length) return; var p = pos(e), s0 = strokes[si][pi]; if (Math.hypot(s0[0] - p[0], s0[1] - p[1]) < 60) { drawing = true; e.preventDefault(); } }
    function finish() {
      sound("p"); cheer();
      if (li === 0) { li = 1; later(function () { document.querySelector(".say").textContent = "Super! Now small p. Start at the green dot."; speak("Super! Now draw small p. Start at the green dot."); setup(); }, 1300); }
      else later(air, 1200);
    }
    function air() {   // the dot draws p in the air, the child copies with a finger
      document.querySelector(".say").textContent = "Now write p in the air with your finger! Follow the star.";
      speak("Now write p in the air with your finger! Follow the star.");
      var pts = [].concat.apply([], strokes), k = 0, rounds = 0;
      (function tick() {
        if (!cv.isConnected) return;
        draw(); var p = pts[k]; g.font = "60px serif"; g.textAlign = "center"; g.fillText("⭐", p[0], p[1] + 20);
        k++; if (k >= pts.length) { k = 0; rounds++; sound("p"); }
        if (rounds < 3) later(tick, 45); else showNext();
      })();
    }
    cv.addEventListener("pointerdown", startT); cv.addEventListener("pointermove", move);
    window.addEventListener("pointerup", function () { drawing = false; });
    setup();
  }

  // 5. pop the p balloons
  function balloons() {
    frame("Pop the p balloons!", "Balloons are flying! Pop only the balloons with p. Pop, pop!", '<div class="sky" id="sky"></div><p class="count" id="cnt">🎈 0 / 8</p>');
    var sky = document.getElementById("sky"), got = 0, cols = ["#E8456B", "#F39A1E", "#2E9E4F", "#1E5BB8", "#7B4CC9"];
    var pool = ["p", "p", "p", "P", "s", "a", "t", "i"];
    function one() {
      if (!sky.isConnected || got >= 8) return;
      var ch = pool[Math.floor(Math.random() * pool.length)], b = document.createElement("div");
      b.className = "balloon"; b.style.left = (5 + Math.random() * 75) + "%";
      var dur = 6 + Math.random() * 2; b.style.animationDuration = dur + "s"; b.style.setProperty("--h", "580px");
      b.innerHTML = '<svg viewBox="0 0 80 120"><path d="M40 92 q4 12 -2 26" stroke="#13234A" stroke-width="2" fill="none"/><ellipse cx="40" cy="46" rx="34" ry="42" fill="' + cols[Math.floor(Math.random() * 5)] +
        '" stroke="#13234A" stroke-width="3"/><path d="M34 88 h12 l-6 6z" fill="#13234A"/><text x="40" y="62" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="44" fill="#fff">' + ch + "</text></svg>";
      b.onpointerdown = function () {
        ac();
        if (ch.toLowerCase() === "p") {
          sound("p"); got++; var r = b.getBoundingClientRect(), sr = sky.getBoundingClientRect(), o = document.createElement("div");
          o.className = "boom"; o.style.left = (r.left - sr.left) + "px"; o.style.top = (r.top - sr.top + 10) + "px"; sky.appendChild(o);
          later(function () { o.remove(); }, 450); b.remove();
          document.getElementById("cnt").textContent = "🎈 " + got + " / 8";
          if (got === 8) { cheer(); showNext(); }
        } else { sound(ch); b.classList.remove("wobble"); void b.offsetWidth; b.classList.add("wobble"); }
      };
      sky.appendChild(b); later(function () { b.remove(); }, dur * 1000);
      later(one, 900 + Math.random() * 500);
    }
    one();
  }

  // 6. quick review of earlier sounds
  function review() {
    var rounds = [{ k: "sock", img: "../sock.webp", a: "s", opts: ["s", "t", "p"] }, { k: "apple", img: "../a/apple.webp", a: "a", opts: ["i", "a", "s"] },
                  { k: "tent", img: "../t/tent.webp", a: "t", opts: ["p", "a", "t"] }, { k: "igloo", img: "../i/igloo.webp", a: "i", opts: ["i", "s", "t"] },
                  { k: "pig", art: "pig", a: "p", opts: ["t", "p", "a"] }];
    var r = 0;
    frame("Remember these?", "Look at the picture. What sound does it start with? Tap the letter.", '<div class="pic" id="pic"></div><div class="choices" id="ch"></div><p class="count" id="cnt"></p>');
    function show() {
      var R = rounds[r]; document.getElementById("pic").innerHTML = R.art ? ART[R.art] : img(R.img);
      document.getElementById("cnt").textContent = "Picture " + (r + 1) + " of " + rounds.length;
      document.getElementById("ch").innerHTML = R.opts.map(function (o) { return '<button class="choice" data-o="' + o + '">' + o + "</button>"; }).join("");
      later(function () { speak(R.k); }, 400);
      Array.prototype.forEach.call(document.querySelectorAll(".choice"), function (b) {
        b.onclick = function () {
          ac(); sound(b.dataset.o);
          if (b.dataset.o === R.a) { b.classList.add("ok"); later(function () { speak("Yes! " + R.k + "!"); }, 500); r++; later(function () { if (r < rounds.length) show(); else { cheer(); showNext(); } }, 1700); }
          else { b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); }
        };
      });
    }
    show();
  }

  // 7. first reading: blend sounds into words
  function read() {
    var words = [{ w: "tap", art: "tap" }, { w: "sip", art: "sip" }, { w: "pat", art: "pip" }, { w: "sat", art: "pip" }];
    var cols = { p: "#E8456B", a: "#F39A1E", t: "#2E9E4F", s: "#1E5BB8", i: "#7B4CC9" }, n = 0;
    frame("You can read!", "Now you know s, a, t, i and p. You can read words! Tap each letter and say its sound. Then slide the star to read the word.",
      '<div class="tiles" id="tiles"></div><div class="slide" id="slide"><div class="lbl">slide to read ➜</div><div class="knob">⭐</div></div><div class="word" id="word"></div><div class="pic" id="pic" style="height:140px"></div><p class="count" id="cnt"></p>');
    function show() {
      var W = words[n]; document.getElementById("word").textContent = ""; document.getElementById("pic").innerHTML = "";
      document.getElementById("cnt").textContent = "Word " + (n + 1) + " of " + words.length;
      document.getElementById("tiles").innerHTML = W.w.split("").map(function (c) { return '<button class="tile" style="background:' + cols[c] + '">' + c + "</button>"; }).join("");
      var tiles = document.querySelectorAll(".tile"), tapped = 0;
      Array.prototype.forEach.call(tiles, function (b) { b.onclick = function () { ac(); sound(b.textContent); b.classList.add("lit"); tapped++; }; });
      var sl = document.getElementById("slide"), kn = sl.querySelector(".knob"), dragging = false, done = false, lastLit = -1;
      kn.style.left = "4px";
      sl.onpointerdown = function (e) { ac(); dragging = true; sl.setPointerCapture(e.pointerId); };
      sl.onpointermove = function (e) {
        if (!dragging || done) return;
        var r = sl.getBoundingClientRect(), x = Math.max(4, Math.min(r.width - 50, e.clientX - r.left - 23)); kn.style.left = x + "px";
        var frac = x / (r.width - 54), idx = Math.min(tiles.length - 1, Math.floor(frac * tiles.length));
        if (idx > lastLit) { lastLit = idx; tiles[idx].classList.add("lit"); sound(W.w[idx]); }
        if (frac > 0.96) {
          done = true; dragging = false;
          later(function () { speak(W.w); document.getElementById("word").textContent = W.w; document.getElementById("pic").innerHTML = ART[W.art]; }, 350);
          n++; later(function () { if (n < words.length) show(); else { cheer(); showNext(); } }, 2600);
        }
      };
      sl.onpointerup = function () { dragging = false; if (!done) { kn.style.left = "4px"; lastLit = -1; } };
    }
    show();
  }

  // 8. reward
  function reward() {
    prog.done.p = 3; prog.history = prog.history || {}; save();
    frame("Hooray! You did p!", "Well done! You found p things, drew P and p, popped p balloons, and read your first words! Pip's sticker is on your island map.",
      art("pip", "sticker") + '<div class="stars">⭐⭐⭐</div><div class="links">' +
      '<a href="../../../lkg/english/letter-p/">🖨️ Letter P worksheets</a><a href="../">📚 All phonics lessons</a><a href="#" id="tomap">🏝️ Back to the island map</a></div>');
    cheer(); later(showNext, 100);
    document.getElementById("next").textContent = "Play again ↻";
    document.getElementById("next").onclick = function () { step = 0; run(); };
    document.getElementById("tomap").onclick = function (e) { e.preventDefault(); map(); };
  }

  /* ---------------- parents panel ---------------- */
  function parents() {
    var p = document.createElement("div"); p.className = "panel show";
    p.innerHTML = '<div class="inner"><h3>👪 For parents: the p sound</h3>' +
      "<p><b>How to say it:</b> close your lips, then let a small puff of air out: <b>p</b>. No voice. Not \"puh\", not \"pee\" (that is the letter name).</p>" +
      "<p><b>Tissue test:</b> hold a tissue in front of the mouth. It moves when p is right.</p>" +
      "<p><b>At home (10 minutes):</b> find p things (pen, pot, plate, pillow), pop popcorn together and say p, p, p, play \"I spy something that starts with p\".</p>" +
      "<p><b>First reading:</b> with s, a, t, i, p your child can read sat, pat, tap, tip, pit, sip. Say the sounds slowly, then faster until it becomes the word.</p>" +
      '<p class="note">Progress is saved only on this phone. No sign-up. Sample voice: Vidya Teacher\'s recorded voice is coming soon.</p>' +
      '<button class="big-btn" id="cl">Close</button></div>';
    document.body.appendChild(p);
    p.onclick = function (e) { if (e.target === p || e.target.id === "cl") p.remove(); };
  }

  /* ---------------- island map ---------------- */
  function map() {
    clear();
    var isl = [{ c: "s", x: 70, y: 330, col: "#1E5BB8" }, { c: "a", x: 190, y: 250, col: "#F39A1E" }, { c: "t", x: 90, y: 160, col: "#2E9E4F" },
               { c: "i", x: 220, y: 90, col: "#7B4CC9" }, { c: "p", x: 330, y: 190, col: "#E8456B", isNew: 1 }, { c: "n", x: 320, y: 320, col: "#9AA6B8", soon: 1 }];
    var svg = '<svg viewBox="0 0 400 400"><rect width="400" height="400" rx="26" fill="#7FD3E8"/>' +
      '<path d="M20 60 q20 -8 40 0 M300 40 q20 -8 40 0 M40 240 q20 -8 40 0 M250 360 q20 -8 40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>' +
      '<path d="M70 330 Q130 300 190 250 Q140 200 90 160 Q150 110 220 90 Q300 120 330 190 Q340 260 320 320" stroke="#FFF3C4" stroke-width="9" stroke-dasharray="2 16" stroke-linecap="round" fill="none"/>';
    isl.forEach(function (I) {
      var st = prog.done[I.c] || 0;
      svg += '<g class="isle" data-c="' + I.c + '"><ellipse cx="' + I.x + '" cy="' + (I.y + 18) + '" rx="48" ry="20" fill="#F7D98B"/><ellipse cx="' + I.x + '" cy="' + (I.y + 8) + '" rx="40" ry="22" fill="#8CCB60"/>' +
        '<circle cx="' + I.x + '" cy="' + (I.y - 10) + '" r="28" fill="' + I.col + '" stroke="#13234A" stroke-width="4"/>' +
        '<text x="' + I.x + '" y="' + (I.y + 3) + '" text-anchor="middle" font-size="36" fill="#fff">' + I.c + "</text>" +
        '<text x="' + I.x + '" y="' + (I.y + 52) + '" text-anchor="middle" font-size="17" fill="#13234A">' + (I.soon ? "soon" : st ? "⭐".repeat(Math.min(3, st)) : I.isNew ? "NEW!" : "") + "</text></g>";
    });
    svg += '<g class="bob"><text x="345" y="140" font-size="34">🐧</text></g></svg>';
    app.innerHTML = '<div class="top"><a class="btn-round" href="../" aria-label="Back" style="display:flex;align-items:center;justify-content:center;text-decoration:none">⬅</a><div class="dots"></div><button class="btn-round" id="par" aria-label="For parents">👪</button></div>' +
      "<h1>Sunny's Sound Island</h1><p class=\"say\">Tap an island to play. Pip the Penguin is waiting on island <b>p</b>!</p>" +
      '<div class="map">' + svg + '</div><p class="legend">Each island = one sound. Finish it to win ⭐⭐⭐</p>' +
      '<p class="note">Sample version for VidyaPlay review. Sample voice.</p>';
    document.getElementById("par").onclick = parents;
    Array.prototype.forEach.call(document.querySelectorAll(".isle"), function (g) {
      g.onclick = function () {
        ac(); var c = g.dataset.c;
        if (c === "p") { step = 0; run(); }
        else if (c === "n") speak("Island n is coming soon!");
        else location.href = "../#" + c;
      };
    });
  }

  map();
})();
