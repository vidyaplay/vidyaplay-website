/* Lesson 4: the i sound, with Izzy the Iguana (igloo). Data only. Audio: her Lauren recording (1 Dec 2026), cut into i/audio/<name>.mp3
   by phonics/i_cut.py (workshop). Every lone "i" sound is the clean short i cut from her word "it" (ElevenLabs said the lone sound as "eh").
   Script + design: phonics/lesson4_i_design.md. */
VP.lesson({
  id: "i", letter: "i", bigLetter: "Ii", center: true, soundText: "i", soundClip: "i_sound", synth: "voice",
  base: "i/", audioV: 1,
  character: { name: "Izzy the Iguana", img: "izzy.webp", alt: "Izzy the Iguana, smiling and waving" },
  parentNote: '<b>For parents:</b> Sit with your child. This is the short <b>i</b> sound, like the start of ink and insect (not the letter name "eye"). Progress is saved only on this device, nothing is sent to us. No sign-up needed.',
  vocab: {
    insect: { img: "insect.webp", first: "i", yes: "y_insect", yesText: "Yes! i, insect!" },
    ink:    { img: "ink.webp",    first: "i", yes: "y_ink",    yesText: "Yes! i, ink!" },
    idli:   { img: "idli.webp",   first: "i", yes: "y_idli",   yesText: "Yes! i, idli!" },
    igloo:  { img: "igloo.webp",  first: "i", yes: "y_igloo",  yesText: "Yes! i, igloo!" },
    ball: { img: "ball.webp", first: "b", no: "n_ball" }, dog: { img: "dog.webp", first: "d", no: "n_dog" }, moon: { img: "moon.webp", first: "m", no: "n_moon" },
    cup:  { img: "cup.webp", first: "c", no: "n_cup" },   sock: { img: "sock.webp", first: "s", no: "n_sock" }, spoon: { img: "spoon.webp", first: "s", no: "n_spoon" }
  },
  steps: [
    { type: "intro", title: "Meet Izzy the Iguana", img: "izzy_itchy.webp", alt: "Izzy the Iguana scratching, she is itchy", audio: ["i_hello_izzy", "i_hello"], hearLabel: "🔊 Hear the i sound",
      text: "<b>i</b>, <b>i</b>, <b>i</b>! What was that sound? Look! Izzy the Iguana is here! Hello! I am Izzy. I am itchy! <b>i</b>, <b>i</b>, <b>i</b>! I love the sound <b>i</b>, like <b>i</b>nk. Can you say <b>i</b>, ink?" },
    { type: "intro", title: "Smile and say i", audio: ["i_not_e", "i_smile"], hearLabel: "🔊 Hear the i sound",
      text: "This is not the name E! It is the sound <b>i</b>, like ink and insect. Smile a little, open your mouth a little, and say <b>i</b>, ink! <span class=\"ph-cap\">(Grown-up: say it first, then let your child try.)</span>" },
    { type: "discover", title: "Izzy makes Ii!", audio: "i_trail", hearLabel: "🔊 Say the i sound", seconds: 5,
      text: "Izzy walks and makes a letter <b>i</b>: big <b>I</b> and small <b>i</b>. <b>i</b>, ink!",
      path: "M 90 80 L 90 230 M 50 80 L 130 80 M 50 230 L 130 230 M 212 140 L 212 230 M 212 100 L 212 104" },
    { type: "pictures", game: "basket", bin: '<img src="i/igloo_big.webp" alt="" style="height:1.5em;width:auto">', title: "Into the igloo!", audio: "i_igloo",
      text: "Help Izzy find things that start with <b>i</b>. Drag or tap them into the igloo.",
      wrongText: "Oh no! {Word} doesn't start with i. Izzy wants i.",
      rounds: [["ink", "ball", "insect", "dog"], ["moon", "idli", "sock", "ink"], ["cup", "insect", "spoon", "idli"]],
      finish: { title: "Hooray!", text: "The igloo is full!", audio: "i_igloo_full", alt: "A full igloo" } },
    { type: "shadow", title: "Mystery shadows", text: "Oh no! Izzy dropped three things in the snow! Whose shadow is this? Tap the matching picture.", audio: "shadow_intro",
      wrongText: "Not that one. Listen again: i, ink.", wrongAudio: "letter_no",
      foundAudio: ["found1", "found2"], foundText: ["You found one! A star for you!", "You found two! Another star!"],
      rounds: [ { word: "insect", choices: ["insect", "ink", "idli"] }, { word: "ink", choices: ["idli", "ink", "insect"] }, { word: "idli", choices: ["ink", "insect", "idli"] } ],
      finish: { title: "You found all three!", text: "Izzy is so happy!", audio: "found3" } },
    { type: "speak", title: "Say it slowly with me",
      items: [ { word: "insect", img: "insect.webp", text: "i… i… insect", audio: "say_insect" },
               { word: "igloo", img: "igloo.webp", text: "i… i… igloo", audio: "say_igloo" },
               { word: "ink", img: "ink.webp", text: "i… i… ink", audio: "say_ink" } ],
      finish: { title: "Great talking!", text: "Now you try it. Say it slowly: i, i, ink.", audio: "say_try" } },
    { type: "letters", title: "Which letter says i?", text: "Now listen. Press the speaker, then tap the letter.", audio: "which", hearLabel: "🔊 Hear it",
      choices: ["Ss", "Aa", "Tt", "Ii"], answer: "Ii",
      yes: { text: "Yes! The letter i says i.", audio: "letter_yes" },
      no:  { text: "Not that one. Listen again: i, ink.", audio: "letter_no" } },
    { type: "trace", title: "Write the i", text: "Now let's write the small letter <b>i</b>. Put your finger on the green dot. One, a short line down. Two, a dot on top.",
      letter: "i", labels: [[112, 140], [112, 84]], strokes: ["M 140 128 L 140 236", "M 140 76 A 8 8 0 1 1 139.9 76"],
      audio: ["trace1", "trace2"], great: { text: "Great writing!", audio: "great" } },
    { type: "trace", title: "Write the big I", text: "Now let's write the big <b>I</b>. One, a line down from the top. Two, a line across the top. Three, a line across the bottom.",
      audio: ["trace_bigI"], letter: "I", labels: [[164, 110], [70, 60], [70, 240]], strokes: ["M 140 62 L 140 240", "M 88 60 L 192 60", "M 88 240 L 192 240"],
      great: { text: "Great writing!", audio: "great" } },
    { type: "done", title: "Well done!", img: "izzy_sit.webp", alt: "Izzy the Iguana sitting down, smiling",
      text: "I says <b>i</b>, like insect, igloo and ink.<br>Now you know four sounds: <b>s</b>, <b>a</b>, <b>t</b>, <b>i</b>. s… i… t… <b>sit</b>! Izzy sits down.", audio: ["done", "sit", "next"],
      link: { text: "Print the free Letter I worksheets", href: "../../lkg/english/letter-i/" } }
  ]
});
