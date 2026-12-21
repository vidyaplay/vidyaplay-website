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
  var cache = {}, snd = null, quietUntil = 0;
  function clip(src) { if (!cache[src]) { cache[src] = new Audio(src); cache[src].preload = "auto"; } var a = cache[src]; try { a.currentTime = 0; } catch (e) {} return a; }
  function hush(a) { if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} } }
  // ONE sound at a time (her test 21 Dec): any new voice or letter sound stops the one before
  function stopAll() { if (window.speechSynthesis) speechSynthesis.cancel(); if (cur) { hush(cur); cur.onended = null; cur = null; } hush(snd); snd = null; }
  function playing(a) { return a && !a.paused && !a.ended; }
  function busy() { return playing(cur) || playing(snd) || Date.now() < quietUntil; }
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
    ch = ch.toLowerCase(); stopAll();
    if (ch === "p") {
      if (pHave === null) { var t = new Audio("audio/p_sound.mp3"); t.oncanplaythrough = function () { pHave = t; }; t.onerror = function () { pHave = false; }; t.load(); }
      if (pHave) { snd = pHave; pHave.currentTime = 0; pHave.play().catch(function () {}); } else { pSynth(); quietUntil = Date.now() + 400; }
      return;
    }
    if (CLIPS[ch]) { snd = clip(CLIPS[ch]); snd.play().catch(function () {}); }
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
  var VO = ["a1", "b1", "b_full", "b_no", "b_pear", "b_peas", "b_pizza", "b_popcorn", "bl_pa", "bl_pi", "bl_sa", "bl_ta", "c1", "c_done", "c_more", "c_nomic", "m1", "m_pen", "m_pillow", "m_pot", "pp1", "pp_done", "r1", "r_done", "r_no", "s1", "s2", "s3", "w1", "w2"], cur = null;
  function say(id, text, done) {
    stopAll();
    if (VO.indexOf(id) < 0) { speak(text, done); return; }
    var a = new Audio("audio/" + id + ".mp3"); cur = a;
    var fired = false; function fin() { if (!fired) { fired = true; if (done) done(); } }
    a.onended = function () { if (cur === a) cur = null; fin(); }; a.onerror = function () { speak(text, done); };
    a.play().catch(function () { speak(text, done); });
  }
  function cheer() {             // soft chime (no old recorded voice, her test 21 Dec)
    var c = ac(); if (!c) return; var t0 = c.currentTime;
    [784, 988, 1319].forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + i * 0.09); g.gain.linearRampToValueAtTime(0.18, t0 + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.09 + 0.5);
      o.connect(g); g.connect(c.destination); o.start(t0 + i * 0.09); o.stop(t0 + i * 0.09 + 0.55);
    });
  }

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
  var PICS = { pip: "pip_wave", pipcorn: "pip_popcorn", pig: "pig", pen: "pen", pot: "pot", panda: "panda", parrot: "parrot", tap: "tap", sip: "pip_sip", pat: "pip_pat", sat: "pip_sit", jump: "pip_jump" };
  function pic(name) { return PICS[name] ? '<img src="img/' + PICS[name] + '.webp" alt="' + name + '" draggable="false">' : ART[name]; }
  function art(name, cls) { return '<div class="' + (cls || "") + '">' + pic(name) + "</div>"; }
  function img(src) { return '<img src="' + src + '" alt="">'; }

  var SHAPES = {"P": {"w": 0.56, "s": [[[0.0, 1.0], [0.0, 0.917], [0.0, 0.833], [0.0, 0.75], [0.0, 0.667], [0.0, 0.583], [0.0, 0.5], [0.0, 0.417], [0.0, 0.333], [0.0, 0.25], [0.0, 0.167], [0.0, 0.083], [0.0, 0.0], [0.0, 0.0]], [[0.0, 1.0], [0.025, 1.0], [0.05, 1.0], [0.075, 1.0], [0.1, 1.0], [0.125, 1.0], [0.15, 1.0], [0.175, 1.0], [0.2, 1.0], [0.225, 1.0], [0.25, 1.0], [0.275, 1.0], [0.3, 1.0], [0.326, 0.999], [0.377, 0.988], [0.425, 0.967], [0.467, 0.936], [0.502, 0.897], [0.528, 0.852], [0.545, 0.802], [0.55, 0.75], [0.545, 0.698], [0.528, 0.648], [0.502, 0.603], [0.467, 0.564], [0.425, 0.533], [0.377, 0.512], [0.326, 0.501], [0.3, 0.5], [0.275, 0.5], [0.25, 0.5], [0.225, 0.5], [0.2, 0.5], [0.175, 0.5], [0.15, 0.5], [0.125, 0.5], [0.1, 0.5], [0.075, 0.5], [0.05, 0.5], [0.025, 0.5], [0.0, 0.5], [0.0, 0.5]]]}, "p": {"w": 0.48, "s": [[[0.0, 0.5], [0.0, 0.417], [0.0, 0.333], [0.0, 0.25], [0.0, 0.167], [0.0, 0.083], [0.0, 0.0], [0.0, -0.083], [0.0, -0.167], [0.0, -0.25], [0.0, -0.333], [0.0, -0.417], [0.0, -0.5], [0.0, -0.5]], [[0.014, 0.336], [0.036, 0.382], [0.067, 0.424], [0.106, 0.457], [0.15, 0.482], [0.198, 0.496], [0.248, 0.5], [0.298, 0.493], [0.345, 0.475], [0.388, 0.447], [0.424, 0.411], [0.452, 0.367], [0.471, 0.319], [0.479, 0.267], [0.478, 0.215], [0.466, 0.164], [0.444, 0.118], [0.413, 0.076], [0.374, 0.043], [0.33, 0.018], [0.282, 0.004], [0.232, 0.0], [0.182, 0.007], [0.135, 0.025], [0.092, 0.053], [0.056, 0.089], [0.028, 0.133], [0.009, 0.181], [0.001, 0.233], [0.002, 0.285], [0.014, 0.336], [0.014, 0.336]]]}};

  /* ---------------- lesson p: Pip's Picnic Day (one story, the child helps Pip) ---------------- */
  var STEPS = ["wake", "basket", "river", "candles", "sign", "pairs", "mission", "album"];   // 3-letter reading (read) moves to Level 2
  var step = 0, timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; stopMic(); stopAll(); }
  function I(n) { return '<img src="img/' + n + '.webp" alt="" draggable="false">'; }

  function frame(title, sayText, body, vid) {
    var dots = STEPS.map(function (s, i) { return '<i class="' + (i < step ? "done" : i === step ? "on" : "") + '"></i>'; }).join("");
    app.innerHTML = '<div class="top"><button class="btn-round" id="home" aria-label="Map">🏝️</button><div class="dots">' + dots +
      '</div><button class="btn-round" id="again" aria-label="Hear again">🔊</button><button class="btn-round" id="par" aria-label="For parents">👪</button></div>' +
      "<h2>" + title + '</h2><p class="say">' + sayText + '</p><div class="stage" id="stage">' + body + '</div><button class="next" id="next">Next ➜</button>';
    document.getElementById("home").onclick = map;
    document.getElementById("again").onclick = function () { say(vid, sayText); };
    document.getElementById("par").onclick = parents;
    document.getElementById("next").onclick = function () { step++; run(); };
    say(vid, sayText);
  }
  function showNext(label) { var n = document.getElementById("next"); if (n) { if (label) n.textContent = label; n.classList.add("show"); } }
  function run() { clear(); window.scrollTo(0, 0); ({ wake: wake, basket: basket, river: river, candles: candles, sign: sign, pairs: pairs, read: read, mission: mission, album: album })[STEPS[step]](); }
  function shake(el) { el.classList.remove("wobble"); void el.offsetWidth; el.classList.add("wobble"); }

  // 1. Pip wakes up hungry
  function wake() {
    frame("Pip's Picnic Day", "Good morning! This is Pip the Penguin. Pip starts with p. p, p, Pip! Pip is hungry. Let's go on a picnic! But Pip only eats food that starts with p. Will you help Pip?",
      '<div class="bubble">I\'m hungry!<br>Picnic time! 🧺</div><div class="hero bob">' + I("pip_wave") + '</div><button class="big-btn orange" id="hi">🔊 Say p with Pip</button>', "w1");
    document.getElementById("hi").onclick = function () { ac(); say("w2", "p, p, Pip!"); showNext("Yes! Let's go ➜"); };
    later(function () { showNext("Yes! Let's go ➜"); }, 9000);
  }

  // 2. pack the picnic basket: only p food goes in
  function basket() {
    var food = [{ k: "popcorn", p: 1 }, { k: "apple", src: "../a/apple.webp", w: "a" }, { k: "pizza", p: 1 }, { k: "tomato", src: "../t/tomato.webp", w: "t" },
                { k: "peas", p: 1 }, { k: "sock", src: "../sock.webp", w: "s" }, { k: "pear", p: 1 }, { k: "spoon", src: "../spoon.webp", w: "s" }];
    var basketSvg = '<svg viewBox="0 0 220 150"><path d="M30 60 q80 -70 160 0" fill="none" stroke="#8B5A2B" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M18 62 h184 l-20 80 h-144z" fill="#D9A15B" stroke="#13234A" stroke-width="5" stroke-linejoin="round"/>' +
      '<g stroke="#B57A35" stroke-width="4"><path d="M30 82 h160 M36 104 h148 M42 126 h136"/><path d="M60 64 l8 76 M100 64 l2 76 M140 64 l-4 76 M176 64 l-10 76"/></g>' +
      '<path d="M14 54 h192 v14 h-192z" fill="#E8456B" stroke="#13234A" stroke-width="5"/><g fill="#fff"><rect x="30" y="56" width="14" height="10"/><rect x="72" y="56" width="14" height="10"/><rect x="114" y="56" width="14" height="10"/><rect x="156" y="56" width="14" height="10"/></g></svg>';
    var html = '<div class="foodgrid">' + food.map(function (f, i) { return '<div class="food" data-i="' + i + '">' + (f.src ? '<img src="' + f.src + '" alt="">' : I(f.k)) + "</div>"; }).join("") +
      '</div><div class="basket" id="bk">' + basketSvg + '<div class="inbk" id="inbk"></div></div><p class="count" id="cnt">🧺 0 / 4</p>';
    frame("Pack Pip's basket", "Tap the food that starts with p. It will jump into Pip's basket!", html, "b1");
    var got = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".food"), function (el) {
      el.onclick = function () {
        ac(); var f = food[+el.dataset.i]; if (el.classList.contains("gone")) return;
        if (f.p) {
          var a = el.getBoundingClientRect(), b = document.getElementById("bk").getBoundingClientRect();
          el.style.transition = "transform .7s cubic-bezier(.5,-0.4,.6,1), opacity .7s"; el.style.zIndex = 5;
          el.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + 20 - a.top - a.height / 2) + "px) scale(.5)";
          el.classList.add("gone"); got++;
          say("b_" + f.k, f.k + "! p, " + f.k + "!", got === 4 ? function () { later(function () { say("b_full", "The basket is full. Yummy!"); showNext(); }, 300); } : null);
          later(function () { el.style.opacity = 0; var m = document.createElement("span"); m.innerHTML = I(f.k); document.getElementById("inbk").appendChild(m); }, 700);
          document.getElementById("cnt").textContent = "🧺 " + got + " / 4";
        } else { shake(el); say("b_no", "Oh no! That doesn't start with p. Try again!"); }
      };
    });
  }

  // 3. stepping-stone river: hop only on p stones
  function river() {
    var rows = [["p", "s"], ["a", "p"], ["p", "t"], ["i", "P"], ["p", "s"]], r = 0;
    frame("Cross the river", "Oh no, a river! Pip can only hop on the p stones. Tap the p stone to help Pip hop across!",
      '<div class="river" id="rv"><div class="bank top">🌳 Picnic park 🌼</div><div id="rows"></div><div class="bank">start</div><div class="hopper" id="hp">' + I("pip_jump") + "</div></div>", "r1");
    var box = document.getElementById("rows");
    box.innerHTML = rows.map(function (row, i) {
      return '<div class="srow" data-r="' + i + '">' + row.map(function (c, j) { return '<button class="stone" data-r="' + i + '" data-c="' + c + '">' + c + "</button>"; }).join("") + "</div>";
    }).reverse().join("");
    var hp = document.getElementById("hp"), rv = document.getElementById("rv");
    function place(el) {
      var a = el ? el.getBoundingClientRect() : null, R = rv.getBoundingClientRect();
      if (!a) { hp.style.left = (R.width / 2 - 40) + "px"; hp.style.top = (R.height - 90) + "px"; return; }
      hp.style.left = (a.left - R.left + a.width / 2 - 40) + "px"; hp.style.top = (a.top - R.top - 50) + "px";
    }
    place(null);
    Array.prototype.forEach.call(document.querySelectorAll(".stone"), function (b) {
      b.onclick = function () {
        ac(); if (+b.dataset.r !== r) return;
        if (b.dataset.c.toLowerCase() === "p") {
          sound("p"); b.classList.add("ok"); place(b); r++;
          if (r === rows.length) later(function () { hp.style.top = "4px"; say("r_done", "Hooray! Pip crossed the river!"); showNext(); }, 700);
        } else { sound(b.dataset.c); shake(b); later(function () { say("r_no", "Not that one. Find p!"); }, 400); }
      };
    });
  }

  // 4. WOW: blow out the candles with a p puff (microphone), tap as a fallback
  var mic = null;
  function stopMic() { if (mic) { try { mic.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} mic.on = false; mic = null; } }
  function candles() {
    var cake = '<svg viewBox="0 0 240 230" id="cake"><ellipse cx="120" cy="212" rx="100" ry="12" fill="#000" opacity=".08"/>' +
      '<path d="M30 130 h180 v60 q0 20 -20 20 h-140 q-20 0 -20 -20z" fill="#FFB3C7" stroke="#13234A" stroke-width="5"/>' +
      '<path d="M30 130 q15 22 30 0 q15 22 30 0 q15 22 30 0 q15 22 30 0 q15 22 30 0 q15 22 30 0" fill="#fff" stroke="#13234A" stroke-width="4"/>' +
      '<rect x="22" y="118" width="196" height="16" rx="8" fill="#FF8FB0" stroke="#13234A" stroke-width="5"/>' +
      '<g fill="#E8456B"><circle cx="60" cy="170" r="6"/><circle cx="120" cy="178" r="6"/><circle cx="180" cy="170" r="6"/></g>' +
      [70, 120, 170].map(function (x, i) {
        return '<rect x="' + (x - 7) + '" y="62" width="14" height="56" rx="4" fill="' + ["#1E5BB8", "#2E9E4F", "#F39A1E"][i] + '" stroke="#13234A" stroke-width="4"/>' +
          '<g class="flame" id="fl' + i + '"><path d="M' + x + ' 26 q16 18 0 34 q-16 -16 0 -34z" fill="#FFC93C" stroke="#E8456B" stroke-width="3"/><path d="M' + x + ' 40 q6 8 0 16 q-6 -8 0 -16z" fill="#fff"/></g>' +
          '<g class="smoke" id="sm' + i + '" opacity="0"><path d="M' + x + ' 56 q-8 -10 0 -18 q8 -8 0 -18" stroke="#9AA6B8" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
      }).join("") + "</svg>";
    frame("Blow out the candles!", "It's Pip's birthday picnic! Say p, p, p into the phone. Your p puff will blow out the candles!",
      '<div class="cakebox">' + cake + '</div><button class="big-btn orange" id="micbtn">🎤 Start: say p!</button><button class="big-btn" id="tapbtn" style="display:none">💨 Tap to puff</button><p class="count" id="cnt">🕯️ 3 candles</p>' +
      '<p class="tip"><b>For parents:</b> the phone listens only on this screen, nothing is recorded or sent. No microphone? Use the puff button.</p>', "c1");
    var out = 0;
    function blow() {
      if (out >= 3) return;
      var f = document.getElementById("fl" + out), sm = document.getElementById("sm" + out);
      if (!f) return; f.style.opacity = 0; sm.style.opacity = 1; sound("p"); out++;
      document.getElementById("cnt").textContent = out < 3 ? "🕯️ " + (3 - out) + " left. Say p again!" : "🎉 All out! Happy birthday, Pip!";
      if (out < 3) later(function () { say("c_more", "Say p again!"); }, 600);
      if (out === 3) { stopMic(); cheer(); confetti(); later(function () { say("c_done", "Happy birthday, Pip! What a strong p puff!"); }, 400); showNext(); }
    }
    var tapb = document.getElementById("tapbtn");
    tapb.onclick = function () { ac(); blow(); };
    later(function () { tapb.style.display = ""; }, 8000);
    document.getElementById("micbtn").onclick = function () {
      ac(); stopAll(); var btn = this;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { btn.style.display = "none"; tapb.style.display = ""; return; }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false } }).then(function (stream) {
        btn.textContent = "👂 Listening... say p!"; btn.disabled = true;
        var c = ac(), src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 1024; src.connect(an);
        var buf = new Float32Array(an.fftSize), noise = 0.01, n = 0, last = 0;
        mic = { stream: stream, on: true };
        (function listen() {
          if (!mic || !mic.on) return;
          an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          var rms = Math.sqrt(sum / buf.length), now = Date.now();
          if (busy()) { if (playing(cur) || playing(snd)) quietUntil = now + 700; requestAnimationFrame(listen); return; }   // phone is talking: do not listen to itself
          if (n < 30) { noise = Math.max(noise, rms); n++; }                       // first half second = room noise
          else if (rms > Math.max(0.06, noise * 4) && now - last > 700) { last = now; blow(); }
          else noise = noise * 0.995 + rms * 0.005;
          requestAnimationFrame(listen);
        })();
      }).catch(function () { btn.style.display = "none"; tapb.style.display = ""; say("c_nomic", "That's OK! Tap the puff button and say p with me."); });
    };
  }

  // 5. trace Pip's picnic sign in the sand (school-book shapes)
  var SHAPES_LINE;
  function sign() {
    frame("Write Pip's sign", "Let's make a sign for Pip's picnic. Put your finger on the green dot and follow the dots. First big P!",
      '<div class="signpost"><div class="tracewrap sand"><canvas id="cv" width="600" height="600"></canvas></div><div class="post"></div></div>', "s1");
    var cv = document.getElementById("cv"), g = cv.getContext("2d"), order = ["P", "p"], li = 0, strokes, si, pi, U, ox, base, drawing = false;
    function setup() {
      var sh = SHAPES[order[li]]; U = order[li] === "P" ? 380 : 360; ox = 300 - sh.w * U / 2; base = order[li] === "P" ? 490 : 400;
      strokes = sh.s.map(function (st) { return st.map(function (p) { return [ox + p[0] * U, base - p[1] * U]; }); }); si = 0; pi = 0; draw();
    }
    function draw() {
      g.clearRect(0, 0, 600, 600); g.lineCap = "round"; g.lineJoin = "round";
      strokes.forEach(function (st, k) {
        g.strokeStyle = "rgba(160,110,50,.22)"; g.lineWidth = 50; g.beginPath(); st.forEach(function (p, j) { j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();
        var upto = k < si ? st.length : k === si ? pi + 1 : 0;
        if (upto > 0) { g.strokeStyle = "#8B5A2B"; g.lineWidth = 30; g.beginPath(); st.slice(0, upto).forEach(function (p, j) { j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
        if (k >= si) { g.fillStyle = "#fff"; for (var j = (k === si ? pi + 1 : 0); j < st.length; j += 2) { g.beginPath(); g.arc(st[j][0], st[j][1], 5, 0, 7); g.fill(); } }
      });
      if (si < strokes.length) { var s0 = strokes[si][pi]; g.fillStyle = "#2E9E4F"; g.beginPath(); g.arc(s0[0], s0[1], 22, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "800 24px Baloo 2"; g.textAlign = "center"; g.fillText(si + 1, s0[0], s0[1] + 8); }
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 600 / r.height]; }
    cv.addEventListener("pointerdown", function (e) { ac(); if (si >= strokes.length) return; var p = pos(e), s0 = strokes[si][pi]; if (Math.hypot(s0[0] - p[0], s0[1] - p[1]) < 60) { drawing = true; e.preventDefault(); } });
    cv.addEventListener("pointermove", function (e) {
      if (!drawing || si >= strokes.length) return; e.preventDefault(); var p = pos(e), st = strokes[si];
      while (pi < st.length - 1) { var q = st[pi + 1]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 48) pi++; else break; }
      if (pi >= st.length - 1) { si++; pi = 0; drawing = false; if (si >= strokes.length) { draw(); done(); return; } }
      draw();
    });
    window.addEventListener("pointerup", function () { drawing = false; });
    function done() {
      sound("p"); cheer();
      if (li === 0) { li = 1; later(function () { document.querySelector(".say").textContent = "Lovely! Now small p."; say("s2", "Lovely! Now small p. Start at the green dot."); setup(); }, 1200); }
      else later(function () { document.querySelector(".say").textContent = "Pip's sign says P p! Now everyone knows it's Pip's picnic."; say("s3", "Pip's sign is ready!"); showNext(); }, 1000);
    }
    setup();
  }


  // 6a. Popcorn Pairs: blend two sounds (pa, pi, ta, sa) before 3-letter words
  function pairs() {
    var list = [["p", "a"], ["p", "i"], ["t", "a"], ["s", "a"]], n = 0, cols = { p: "#E8456B", a: "#F39A1E", t: "#2E9E4F", s: "#1E5BB8", i: "#7B4CC9" };
    frame("Popcorn Pairs", "Pip's popcorn has letters! Tap each one and say its sound. Then push them together to make a new sound!",
      '<div class="pairbox" id="pb"><div class="kern" id="k1"></div><div class="arrowhint">⟵ push</div><div class="kern" id="k2"></div></div><div class="bowl" id="bowl"><span id="bowlin"></span>' + I("popcorn") + '</div><p class="count" id="cnt"></p>', "pp1");
    var pb = document.getElementById("pb"), k1 = document.getElementById("k1"), k2 = document.getElementById("k2"), lock = false;
    function show() {
      var P = list[n]; document.getElementById("cnt").textContent = "Pair " + (n + 1) + " of " + list.length;
      [k1, k2].forEach(function (k, j) {
        k.textContent = P[j]; k.style.background = cols[P[j]]; k.className = "kern"; k.style.transition = "none"; k.style.transform = "scale(.3)"; k.style.opacity = 0;
      });
      pb.classList.remove("merged"); void k1.offsetWidth;
      [k1, k2].forEach(function (k) { k.style.transition = ""; k.style.transform = ""; k.style.opacity = 1; });   // new pair pops in
      later(function () { lock = false; }, 350);
    }
    // tap = its own sound; push = only the blended sound (her test 21 Dec)
    k1.onclick = function () { if (lock) return; ac(); sound(list[n][0]); k1.classList.add("lit"); };
    var down = false, moved = false, startX = 0;
    k2.onpointerdown = function (e) { if (lock) return; ac(); down = true; moved = false; startX = e.clientX; k2.setPointerCapture(e.pointerId); };
    k2.onpointermove = function (e) {
      if (!down || lock) return;
      var dx = Math.min(0, e.clientX - startX), gap = k2.offsetLeft - (k1.offsetLeft + k1.offsetWidth);
      if (dx < -10) moved = true;
      if (!moved) return;
      k2.style.transform = "translateX(" + Math.max(dx, -gap) + "px)";
      if (-dx >= gap - 6) { down = false; merge(); }
    };
    k2.onpointerup = function () {
      if (!down) return; down = false;
      if (!moved) { sound(list[n][1]); k2.classList.add("lit"); } else k2.style.transform = "";
    };
    function merge() {
      lock = true; stopAll();
      var P = list[n], w = P.join(""), went = false;
      pb.classList.add("merged"); k1.textContent = w; k1.classList.add("big"); k2.style.opacity = 0;
      function toBowl() {
        if (went) return; went = true;
        var a = k1.getBoundingClientRect(), b = document.getElementById("bowl").getBoundingClientRect();
        k1.style.transition = "transform .6s ease-in, opacity .6s";
        k1.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + 20 - a.top - a.height / 2) + "px) scale(.3)";
        k1.style.opacity = 0;
        later(function () {
          var m = document.createElement("span"); m.className = "bk"; m.textContent = w; document.getElementById("bowlin").appendChild(m);
          n++;
          if (n < list.length) later(show, 400);
          else { cheer(); later(function () { say("pp_done", "Wow! You blended sounds!"); }, 400); showNext(); }
        }, 650);
      }
      later(function () { say("bl_" + w, w, function () { later(toBowl, 300); }); }, 150);
      later(toBowl, 4000);   // safety if the clip does not end
    }
    show();
  }

  // 6. read to help Pip: blend the word, then give Pip the right thing
  function read() {
    var words = [{ w: "sip", pic: "pip_sip", say: "Pip wants to" }, { w: "tap", pic: "tap", say: "Pip needs water. Find the" }, { w: "pat", pic: "pip_pat", say: "Pip wants to" }];
    var all = ["pip_sip", "tap", "pip_pat", "pip_sit"], cols = { p: "#E8456B", a: "#F39A1E", t: "#2E9E4F", s: "#1E5BB8", i: "#7B4CC9" }, n = 0;
    frame("Read for Pip", "Pip has a note! Tap each letter, then slide the star to read the word. Then give Pip what the note says.",
      '<div class="note-card"><span id="ask"></span><div class="tiles" id="tiles"></div></div><div class="slide" id="slide"><div class="lbl">slide to read ➜</div><div class="knob">⭐</div></div><div class="word" id="word"></div><div class="choices pics" id="ch"></div><p class="count" id="cnt"></p>', "d1");
    function show() {
      var W = words[n]; document.getElementById("word").textContent = ""; document.getElementById("ch").innerHTML = "";
      document.getElementById("ask").textContent = W.say + " ...";
      document.getElementById("cnt").textContent = "Note " + (n + 1) + " of " + words.length;
      document.getElementById("tiles").innerHTML = W.w.split("").map(function (c) { return '<button class="tile" style="background:' + cols[c] + '">' + c + "</button>"; }).join("");
      var tiles = document.querySelectorAll(".tile");
      Array.prototype.forEach.call(tiles, function (b) { b.onclick = function () { ac(); sound(b.textContent); b.classList.add("lit"); }; });
      var sl = document.getElementById("slide"), kn = sl.querySelector(".knob"), dragging = false, done = false, lastLit = -1; kn.style.left = "4px";
      sl.onpointerdown = function (e) { ac(); dragging = true; sl.setPointerCapture(e.pointerId); };
      sl.onpointerup = function () { dragging = false; if (!done) { kn.style.left = "4px"; lastLit = -1; } };
      sl.onpointermove = function (e) {
        if (!dragging || done) return;
        var r = sl.getBoundingClientRect(), x = Math.max(4, Math.min(r.width - 50, e.clientX - r.left - 23)); kn.style.left = x + "px";
        var frac = x / (r.width - 54), idx = Math.min(tiles.length - 1, Math.floor(frac * tiles.length));
        if (idx > lastLit) { lastLit = idx; tiles[idx].classList.add("lit"); sound(W.w[idx]); }
        if (frac > 0.96) { done = true; dragging = false; later(function () { say("d_" + W.w, W.w + "! " + W.say + " " + W.w + "."); document.getElementById("word").textContent = W.w; choose(W); }, 350); }
      };
    }
    function choose(W) {
      var opts = ["pip_sip", "tap", "pip_pat"];
      opts.sort(function () { return Math.random() - 0.5; });
      var ch = document.getElementById("ch");
      ch.innerHTML = opts.map(function (o) { return '<button class="pchoice" data-o="' + o + '">' + I(o) + "</button>"; }).join("");
      Array.prototype.forEach.call(ch.querySelectorAll(".pchoice"), function (b) {
        b.onclick = function () {
          if (b.dataset.o === W.pic) { b.classList.add("ok"); cheer(); n++; later(function () { if (n < words.length) show(); else { say("d_done", "You read three words! You are a reader!"); showNext(); } }, 1500); }
          else { shake(b); say("d_no", "Look again. Read the note!"); }
        };
      });
    }
    show();
  }

  // 7. real-world mission (off screen, with a grown-up)
  function mission() {
    var things = [["pot", "img/pot.webp"], ["pen", "img/pen.webp"], ["pillow", ""]];
    frame("Pip's home mission", "Now put the phone down! With a grown-up, find these p things in your home. Tick each one when you find it.",
      '<div class="mission">' + things.map(function (t, i) {
        return '<button class="mitem" data-i="' + i + '"><span class="mpic">' + (t[1] ? '<img src="' + t[1] + '" alt="">' : "🛏️") + '</span><span class="mname">' + t[0] + '</span><span class="mtick">☐</span></button>';
      }).join("") + '</div><p class="tip"><b>For parents:</b> say the word slowly, "p...ot", and let your child hear the p first. Find more: plate, paper, potato, phone.</p>', "m1");
    var got = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".mitem"), function (b) {
      b.onclick = function () { if (b.classList.contains("on")) return; ac(); b.classList.add("on"); b.querySelector(".mtick").textContent = "✅"; say("m_" + things[+b.dataset.i][0], "p, " + things[+b.dataset.i][0] + "!"); got++; if (got === 3) { cheer(); showNext(); } };
    });
    later(function () { showNext("Do it later ➜"); }, 15000);
  }

  // 8. picnic photo album = reward + progress
  function album() {
    prog.done.p = 3; save();
    frame("Pip's picnic album", "What a day! You packed the basket, crossed the river, blew out the candles, wrote Pip's sign and made popcorn pairs. Pip's sticker is on your island!",
      '<div class="album">' + ["pip_popcorn", "pip_jump", "pip_sip", "pip_pat"].map(function (n, i) { return '<div class="photo" style="--r:' + [-6, 4, -3, 6][i] + 'deg">' + I(n) + "</div>"; }).join("") +
      '</div><div class="stars">⭐⭐⭐</div><div class="links"><a href="../../../lkg/english/letter-p/">🖨️ Letter P worksheets</a><a href="#" id="tomap">🏝️ Island map (next: n)</a></div>', "a1");
    cheer(); confetti(); showNext("Play again ↻");
    document.getElementById("next").onclick = function () { step = 0; run(); };
    document.getElementById("tomap").onclick = function (e) { e.preventDefault(); map(); };
  }

  function confetti() {
    var cols = ["#E8456B", "#F39A1E", "#2E9E4F", "#1E5BB8", "#7B4CC9", "#FFC93C"];
    for (var i = 0; i < 40; i++) {
      var d = document.createElement("div"); d.className = "conf";
      d.style.left = Math.random() * 100 + "vw"; d.style.background = cols[i % 6];
      d.style.animationDelay = Math.random() * 0.6 + "s"; d.style.animationDuration = 1.8 + Math.random() * 1.4 + "s";
      document.body.appendChild(d); (function (e) { setTimeout(function () { e.remove(); }, 3600); })(d);
    }
  }

  /* ---------------- parents panel ---------------- */
  function parents() {
    var p = document.createElement("div"); p.className = "panel show";
    p.innerHTML = '<div class="inner"><h3>👪 For parents: the p sound</h3>' +
      "<p><b>How to say it:</b> close your lips, then let a small puff of air out: <b>p</b>. No voice. Not \"puh\", not \"pee\" (that is the letter name).</p>" +
      "<p><b>Tissue test:</b> hold a tissue in front of the mouth. It moves when p is right.</p>" +
      "<p><b>At home (10 minutes):</b> find p things (pen, pot, plate, pillow), pop popcorn together and say p, p, p, play \"I spy something that starts with p\".</p>" +
      "<p><b>Candle game:</b> the phone listens for the puff of air only on that screen. Nothing is recorded or sent. No microphone? Use the puff button.</p><p><b>First reading:</b> with s, a, t, i, p your child can read sat, pat, tap, tip, pit, sip. Say the sounds slowly, then faster until it becomes the word.</p>" +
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
    var svg = '<svg viewBox="0 0 400 400"><defs><radialGradient id="sea" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#9BE3F2"/><stop offset="1" stop-color="#4FB6D6"/></radialGradient></defs><rect width="400" height="400" rx="26" fill="url(#sea)"/>' +
      '<path d="M20 60 q20 -8 40 0 M300 40 q20 -8 40 0 M40 240 q20 -8 40 0 M250 360 q20 -8 40 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>' +
      '<path d="M70 330 Q130 300 190 250 Q140 200 90 160 Q150 110 220 90 Q300 120 330 190 Q340 260 320 320" stroke="#FFF3C4" stroke-width="9" stroke-dasharray="2 16" stroke-linecap="round" fill="none"/>';
    isl.forEach(function (I) {
      var st = prog.done[I.c] || 0;
      svg += '<g class="isle" data-c="' + I.c + '"><ellipse cx="' + I.x + '" cy="' + (I.y + 22) + '" rx="54" ry="22" fill="#fff" opacity=".35"/><ellipse cx="' + I.x + '" cy="' + (I.y + 18) + '" rx="48" ry="20" fill="#F7D98B"/>' + (I.soon ? "" : '<path d="M' + (I.x + 30) + ' ' + (I.y + 10) + ' q2 -24 -4 -34" stroke="#8B5A2B" stroke-width="4" fill="none"/><path d="M' + (I.x + 26) + ' ' + (I.y - 24) + ' q-16 -6 -22 6 q12 -4 22 -6 q2 -16 16 -14 q-14 4 -16 14 q16 -2 20 10 q-12 -10 -20 -10z" fill="#3FAE5A"/>') + '<ellipse cx="' + I.x + '" cy="' + (I.y + 8) + '" rx="40" ry="22" fill="#8CCB60"/>' +
        '<circle cx="' + I.x + '" cy="' + (I.y - 10) + '" r="28" fill="' + I.col + '" stroke="#13234A" stroke-width="4"/>' +
        '<text x="' + I.x + '" y="' + (I.y + 3) + '" text-anchor="middle" font-size="36" fill="#fff">' + I.c + "</text>" +
        '<text x="' + I.x + '" y="' + (I.y + 52) + '" text-anchor="middle" font-size="17" fill="#13234A">' + (I.soon ? "soon" : st ? "⭐".repeat(Math.min(3, st)) : I.isNew ? "NEW!" : "") + "</text></g>";
    });
    svg += '<image href="img/pip_wave.webp" x="345" y="110" width="52" height="64" class="bob"/></svg>';
    app.innerHTML = '<div class="top"><a class="btn-round" href="../" aria-label="Back" style="display:flex;align-items:center;justify-content:center;text-decoration:none">⬅</a><div class="dots"></div><button class="btn-round" id="par" aria-label="For parents">👪</button></div>' +
      "<h1>Sunny's Sound Island</h1><p class=\"say\">Tap an island to play. Pip the Penguin is having a picnic on island <b>p</b>!</p>" +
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
