// ============ EM动物园 - 听音训练游戏 ============

var ANIMALS = [
  { n: 'C3',  name: '大象',   emoji: '🐘' },
  { n: 'C#3', name: '老鼠',   emoji: '🐭' },
  { n: 'D3',  name: '狮子',   emoji: '🦁' },
  { n: 'D#3', name: '兔子',   emoji: '🐰' },
  { n: 'E3',  name: '老虎',   emoji: '🐯' },
  { n: 'F3',  name: '长颈鹿', emoji: '🦒' },
  { n: 'F#3', name: '松鼠',   emoji: '🐿️' },
  { n: 'G3',  name: '熊',     emoji: '🐻' },
  { n: 'G#3', name: '刺猬',   emoji: '🦔' },
  { n: 'A3',  name: '河马',   emoji: '🦛' },
  { n: 'A#3', name: '狐狸',   emoji: '🦊' },
  { n: 'B3',  name: '犀牛',   emoji: '🦏' },
  { n: 'C4',  name: '猫',     emoji: '🐱' },
  { n: 'C#4', name: '小鸟',   emoji: '🐦' },
  { n: 'D4',  name: '狗',     emoji: '🐶' },
  { n: 'D#4', name: '青蛙',   emoji: '🐸' },
  { n: 'E4',  name: '猴子',   emoji: '🐵' },
  { n: 'F4',  name: '熊猫',   emoji: '🐼' },
  { n: 'F#4', name: '小鸡',   emoji: '🐤' },
  { n: 'G4',  name: '考拉',   emoji: '🐨' },
  { n: 'G#4', name: '鸭子',   emoji: '🦆' },
  { n: 'A4',  name: '企鹅',   emoji: '🐧' },
  { n: 'A#4', name: '猫头鹰', emoji: '🦉' },
  { n: 'B4',  name: '鹦鹉',   emoji: '🦜' }
];

var ALL_NOTES = ANIMALS.map(function(a) { return a.n; });

function getLevelConfig(level, qIndex) {
  qIndex = qIndex || 0;
  if (level === 1) return { notes: ['C4','D4','E4','F4','G4','A4','B4'], animalCount: 1 };
  if (level === 2) return { notes: ['C4','D4','E4','F4','G4','A4','B4'], animalCount: 2 };
  if (level === 3) return { notes: ['C4','D4','E4','F4','G4','A4','B4'], animalCount: 3 };
  var TWELVE = ['C4','C#4','D4','D#4','E4','F4','F#4','G4','G#4','A4','A#4','B4'];
  if (level === 4) return { notes: TWELVE, animalCount: 1 };
  if (level === 5) return { notes: TWELVE, animalCount: 2 };
  if (level === 6) return { notes: TWELVE, animalCount: 3 };
  if (level === 7) return { notes: ALL_NOTES.slice(), animalCount: qIndex < 2 ? 1 : 2 };
  if (level === 8) return { notes: ALL_NOTES.slice(), animalCount: 2 };
  if (level === 9) return { notes: ALL_NOTES.slice(), animalCount: 3 };
  if (level === 10) return { notes: ALL_NOTES.slice(), animalCount: qIndex < 2 ? 3 : 4 };
  if (level === 11) return { notes: ALL_NOTES.slice(), animalCount: 4 };
  if (level === 12) return { notes: ALL_NOTES.slice(), animalCount: 5 };
  return { notes: ALL_NOTES.slice(), animalCount: 1 };
}

// ========== Game State ==========

var state = {
  level: 1, score: 0, lives: 3,
  currentAnimals: [], answered: false,
  questionsInLevel: 0
};

var synth = null;
var multiSelected = [];

// ========== Screen Navigation ==========

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
}

function updateUI() {
  document.getElementById('level-num').textContent = state.level;
  document.getElementById('score-num').textContent = state.score;
  document.getElementById('q-num').textContent = state.questionsInLevel + 1;
  var hearts = '';
  for (var i = 0; i < state.lives; i++) hearts += '❤';
  document.getElementById('lives-display').textContent = hearts;
}

// ========== Part 1: 听音辨音 ==========

function pickRandomAnimals(count, notes) {
  var available = ANIMALS.filter(function(a) { return notes.indexOf(a.n) !== -1; });
  var picked = [];
  var pool = available.slice();
  for (var i = 0; i < count && pool.length > 0; i++) {
    var idx = Math.floor(Math.random() * pool.length);
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return picked;
}

function renderAnimal() {
  var display = document.getElementById('animal-display');
  var hintEl = document.getElementById('hint');
  var feedbackEl = document.getElementById('feedback');

  display.innerHTML = '';
  state.currentAnimals.forEach(function(a) {
    var div = document.createElement('div');
    div.className = 'animal-emoji';
    div.textContent = a.emoji;
    display.appendChild(div);
  });

  var count = state.currentAnimals.length;
  hintEl.textContent = count === 1 ? '点击 Play 听音，在钢琴上选择正确的音' :
    '点击 Play 听"和弦"，在钢琴上选出所有音（可多选）';

  feedbackEl.textContent = '';
  feedbackEl.className = 'feedback';
  state.answered = false;
}

function renderKeyboard(notes) {
  var container = document.getElementById('keyboard-area');

  // Group notes by octave
  var octaveGroups = {};
  notes.forEach(function(n) {
    var oct = n.slice(-1);
    if (!octaveGroups[oct]) octaveGroups[oct] = [];
    octaveGroups[oct].push(n);
  });

  // Build octave groups in order
  var octaves = Object.keys(octaveGroups).sort();
  var html = '<div class="piano">';

  octaves.forEach(function(oct) {
    var groupNotes = octaveGroups[oct];
    var whiteOrder = ['C','D','E','F','G','A','B'];
    // Black key that sits between this white key and the next (null = none)
    var blackAfter = { 'C': 'C#', 'D': 'D#', 'E': null, 'F': 'F#', 'G': 'G#', 'A': 'A#', 'B': null };

    html += '<div class="octave-group" data-octave="' + oct + '">';
    html += '<div class="white-keys">';

    whiteOrder.forEach(function(name) {
      var fullNote = name + oct;
      var hasNote = groupNotes.indexOf(fullNote) !== -1;

      // Each white key is wrapped so its black key can anchor to it
      html += '<div class="white-key-wrap">';
      if (hasNote) {
        html += '<div class="key white-key" data-note="' + fullNote + '">' + name + '</div>';
      } else {
        html += '<div class="white-key disabled-key">' + name + '</div>';
      }

      // Black key attached to this wrapper (positioned relative to it)
      if (blackAfter[name]) {
        var blackFull = blackAfter[name] + oct;
        var hasBlack = groupNotes.indexOf(blackFull) !== -1;
        if (hasBlack) {
          html += '<div class="key black-key" data-note="' + blackFull + '">' + blackAfter[name] + '</div>';
        } else {
          html += '<div class="black-key disabled-key"></div>';
        }
      }
      html += '</div>'; // white-key-wrap
    });

    html += '</div>'; // white-keys
    html += '</div>'; // octave-group
  });

  html += '</div>'; // piano
  container.innerHTML = html;

  container.querySelectorAll('.key').forEach(function(key) {
    key.addEventListener('click', function() { onKeyClick(key.dataset.note); });
  });
}

function onKeyClick(note) {
  if (state.answered) return;
  if (!state.currentAnimals.length) return;

  var cfg = getLevelConfig(state.level, state.questionsInLevel);
  if (cfg.animalCount === 1) {
    handleSingleAnswer(note);
  } else {
    handleMultiAnswer(note);
  }
}

function handleSingleAnswer(note) {
  var target = state.currentAnimals[0].n;
  var key = document.querySelector('.key[data-note="' + note + '"]');
  var feedbackEl = document.getElementById('feedback');

  state.answered = true;

  if (synth) synth.triggerAttackRelease(note, '0.3n');

  if (note === target) {
    key.classList.add('correct');
    feedbackEl.textContent = '正确！';
    feedbackEl.className = 'feedback correct';
    state.score++;
    state.questionsInLevel++;
    updateUI();

    if (state.score > 0 && state.score % 5 === 0) {
      state.level++;
      state.questionsInLevel = 0;
      updateUI();
      showLevelUp();
      return;
    }

    setTimeout(function() { nextRound(); }, 1000);
  } else {
    key.classList.add('wrong');
    state.lives--;
    updateUI();

    if (state.lives <= 0) {
      feedbackEl.textContent = '游戏结束...';
      feedbackEl.className = 'feedback wrong';
      var targetKey = document.querySelector('.key[data-note="' + target + '"]');
      if (targetKey) targetKey.classList.add('correct');
      setTimeout(function() { gameOver(); }, 1500);
    } else {
      feedbackEl.textContent = '再试试！';
      feedbackEl.className = 'feedback wrong';
      setTimeout(function() {
        key.classList.remove('wrong');
        state.answered = false;
        feedbackEl.textContent = '';
        feedbackEl.className = 'feedback';
      }, 800);
    }
  }
}

function handleMultiAnswer(note) {
  var cfg = getLevelConfig(state.level, state.questionsInLevel);
  var targets = state.currentAnimals.map(function(a) { return a.n; });
  var key = document.querySelector('.key[data-note="' + note + '"]');

  if (synth) synth.triggerAttackRelease(note, '0.3n');

  if (multiSelected.indexOf(note) !== -1) {
    multiSelected = multiSelected.filter(function(n) { return n !== note; });
    key.classList.remove('correct');
  } else {
    multiSelected.push(note);
    if (targets.indexOf(note) !== -1) {
      key.classList.add('correct');
    } else {
      key.classList.add('wrong');
      setTimeout(function() { key.classList.remove('wrong'); multiSelected = multiSelected.filter(function(n) { return n !== note; }); }, 400);
    }
  }

  if (multiSelected.length === cfg.animalCount &&
      targets.every(function(t) { return multiSelected.indexOf(t) !== -1; })) {
    state.answered = true;
    state.score++;
    state.questionsInLevel++;
    updateUI();
    var feedbackEl = document.getElementById('feedback');
    feedbackEl.textContent = '完全正确！';
    feedbackEl.className = 'feedback correct';

    if (state.score > 0 && state.score % 5 === 0) {
      state.level++;
      state.questionsInLevel = 0;
      updateUI();
      showLevelUp();
      multiSelected = [];
      return;
    }
    multiSelected = [];
    setTimeout(function() { nextRound(); }, 1200);
  }
}

function nextRound() {
  var cfg = getLevelConfig(state.level, state.questionsInLevel);
  state.currentAnimals = pickRandomAnimals(cfg.animalCount, cfg.notes);
  state.answered = false;
  multiSelected = [];
  renderAnimal();
  renderKeyboard(cfg.notes);
  updateUI();
}

function renderChordResultKeyboard(highlightNotes) {
  var container = document.getElementById('cr-keyboard');
  if (!highlightNotes || highlightNotes.length === 0) {
    container.innerHTML = '';
    return;
  }

  var whiteNotes = ALL_NOTES.filter(function(n) { return n.indexOf('#') === -1; });
  var blackNotes = ALL_NOTES.filter(function(n) { return n.indexOf('#') !== -1; });
  var W = 21; // white key step (20 + 1 gap)
  var BK = 14; // black key width

  var html = '<div class="cr-piano"><div class="cr-piano-inner">';
  html += '<div class="cr-white-keys">';
  whiteNotes.forEach(function(note) {
    var hl = highlightNotes.indexOf(note) !== -1 ? ' hl' : '';
    html += '<div class="cr-white' + hl + '"></div>';
  });
  html += '</div>';

  html += '<div class="cr-black-keys">';
  blackNotes.forEach(function(note) {
    var base = note[0];
    var octave = note.slice(-1);
    var matchNote = base + octave;
    var whiteIdx = whiteNotes.findIndex(function(n) { return n === matchNote; });
    if (whiteIdx >= 0 && whiteIdx < whiteNotes.length - 1) {
      var left = whiteIdx * W + 13.5;
      var hl = highlightNotes.indexOf(note) !== -1 ? ' hl' : '';
      html += '<div class="cr-black' + hl + '" style="left:' + left + 'px;"></div>';
    }
  });
  html += '</div>';

  html += '</div></div>';
  container.innerHTML = html;
}

function showLevelUp() {
  var passedLevel = state.level;
  document.getElementById('lc-title').textContent = 'Level ' + passedLevel + ' 完成！';
  document.getElementById('lc-score').textContent = state.score;
  document.getElementById('lc-level').textContent = passedLevel;

  var starCount;
  if (state.lives >= 3) starCount = 3;
  else if (state.lives >= 2) starCount = 2;
  else starCount = 1;
  var stars = '';
  for (var i = 0; i < starCount; i++) stars += '⭐';
  document.getElementById('lc-stars').textContent = stars;

  document.getElementById('level-complete').style.display = 'flex';
}

function hideLevelComplete() {
  document.getElementById('level-complete').style.display = 'none';
}

function continueFromLevelComplete() {
  hideLevelComplete();
  var cfg = getLevelConfig(state.level, state.questionsInLevel);
  state.currentAnimals = pickRandomAnimals(cfg.animalCount, cfg.notes);
  state.answered = false;
  multiSelected = [];
  renderAnimal();
  renderKeyboard(cfg.notes);
  updateUI();
}

function goHomeFromLevelComplete() {
  hideLevelComplete();
  state.level = 1;
  state.score = 0;
  state.lives = 3;
  state.questionsInLevel = 0;
  state.answered = false;
  state.currentAnimals = [];
  multiSelected = [];
  updateUI();
  showScreen('screen-levels');
}

function gameOver() {
  document.getElementById('final-score').textContent = state.score;
  document.getElementById('final-level').textContent = state.level;
  showScreen('screen-gameover');
}

async function startGame(startLevel) {
  if (!synth) {
    await Tone.start();
    synth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3,
      modulationIndex: 12,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.4, sustain: 0.05, release: 1.5 },
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.3 }
    }).toDestination();
  }

  state.level = startLevel || 1;
  state.score = 0;
  state.lives = 3;
  state.questionsInLevel = 0;
  state.answered = false;
  multiSelected = [];
  hideLevelComplete();
  updateUI();
  showScreen('screen-game');
  nextRound();
}

// ========== Level Select Flow ==========

function showLevelDetail(startLevel) {
  var tierNames = { 1: '入门 · 白键单音', 4: '进阶 · 全键单音', 7: '挑战 · 全音域', 10: '高手 · 双音和弦' };
  var tierColors = { 1: '#A8C5D6', 4: '#F4D35E', 7: '#E8A87C', 10: '#E8B4B8' };
  var tierDescs = { 1: '7个白键，辨识1→2→3音', 4: '12个音符，辨识1→2→3音', 7: '24个全音域，先单后双→全双→全三', 10: '全音域，3→4→5音逐级加难' };

  var labelDescs = {
    1: '7个白键 · 辨识1个音', 2: '7个白键 · 辨识2个音', 3: '7个白键 · 辨识3个音',
    4: '12个全键 · 辨识1个音', 5: '12个全键 · 辨识2个音', 6: '12个全键 · 辨识3个音',
    7: '全音域 · 先单后双音', 8: '全音域 · 辨识2个音', 9: '全音域 · 辨识3个音',
    10: '全音域 · 先三后四音', 11: '全音域 · 辨识4个音', 12: '全音域 · 辨识5个音'
  };

  var color = tierColors[startLevel] || '#A8C5D6';

  document.getElementById('detail-title').textContent = tierNames[startLevel] || '选择关卡';
  document.getElementById('detail-desc').textContent = tierDescs[startLevel] || '';

  var html = '';
  for (var lv = startLevel; lv <= startLevel + 2; lv++) {
    html += '<div class="detail-card" data-level="' + lv + '">';
    html += '<div class="dc-num" style="background:' + color + ';">' + lv + '</div>';
    html += '<div class="dc-info">';
    html += '<div class="dc-name">Level ' + lv + '</div>';
    html += '<div class="dc-desc">' + (labelDescs[lv] || '') + '</div>';
    html += '</div>';
    html += '<span class="dc-arrow">→</span>';
    html += '</div>';
  }
  document.getElementById('detail-levels').innerHTML = html;

  document.querySelectorAll('#detail-levels .detail-card').forEach(function(card) {
    card.addEventListener('click', function() {
      startGame(parseInt(card.dataset.level));
    });
  });

  showScreen('screen-level-detail');
}

// ========== Part 2: 和弦实验室 ==========

var chordState = { animals: [], selected: new Set(), roundNum: 0 };

var CHORD_PATTERNS = [
  { name: '大三和弦 (Major)', intervals: [0,4,7], examples: '如 C-E-G' },
  { name: '小三和弦 (Minor)', intervals: [0,3,7], examples: '如 C-Eb-G' },
  { name: '增三和弦 (Augmented)', intervals: [0,4,8], examples: '如 C-E-G#' },
  { name: '减三和弦 (Diminished)', intervals: [0,3,6], examples: '如 C-Eb-Gb' },
  { name: '属七和弦 (Dominant 7th)', intervals: [0,4,7,10], examples: '如 C-E-G-Bb' },
  { name: '大七和弦 (Major 7th)', intervals: [0,4,7,11], examples: '如 C-E-G-B' },
  { name: '小七和弦 (Minor 7th)', intervals: [0,3,7,10], examples: '如 C-Eb-G-Bb' },
  { name: '减七和弦 (Dim 7th)', intervals: [0,3,6,9], examples: '如 C-Eb-Gb-Bbb' },
  { name: '挂四和弦 (Sus4)', intervals: [0,5,7], examples: '如 C-F-G' },
  { name: '挂二和弦 (Sus2)', intervals: [0,2,7], examples: '如 C-D-G' },
  { name: '小大七和弦 (mMaj7)', intervals: [0,3,7,11], examples: '如 C-Eb-G-B' },
  { name: '增七和弦 (Aug 7th)', intervals: [0,4,8,10], examples: '如 C-E-G#-Bb' }
];

var NOTE_TO_SEMITONE = {};
(function() {
  var names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  for (var oct = 2; oct <= 5; oct++) {
    for (var i = 0; i < names.length; i++) {
      var noteName = names[i] + oct;
      NOTE_TO_SEMITONE[noteName] = (oct + 1) * 12 + i;
    }
  }
})();

function recognizeChord(notes) {
  if (notes.length < 2) return null;
  var semis = notes.map(function(n) { return NOTE_TO_SEMITONE[n]; }).sort(function(a,b) { return a-b; });
  var root = semis[0];
  var intervals = semis.map(function(s) { return s - root; });

  var best = null;
  var bestScore = 0;
  for (var p = 0; p < CHORD_PATTERNS.length; p++) {
    var pat = CHORD_PATTERNS[p];
    if (intervals.length !== pat.intervals.length) continue;
    var match = true;
    for (var i = 0; i < intervals.length; i++) {
      if (intervals[i] % 12 !== pat.intervals[i] % 12) { match = false; break; }
    }
    if (match) {
      var score = intervals.length;
      if (score > bestScore) { best = pat; bestScore = score; }
    }
  }
  if (best) {
    var rootNote = notes[0];
    var noteOrder = notes.slice().sort(function(a,b) { return NOTE_TO_SEMITONE[a] - NOTE_TO_SEMITONE[b]; });
    return { name: best.name, root: rootNote, notes: noteOrder, examples: best.examples, intervals: best.intervals };
  }
  return null;
}

function startChordRound() {
  chordState.roundNum++;
  chordState.selected = new Set();
  chordState.answerRevealed = false;

  var count = 4 + Math.floor(Math.random() * 3);

  var chordPat = CHORD_PATTERNS[Math.floor(Math.random() * CHORD_PATTERNS.length)];
  var maxInterval = Math.max.apply(null, chordPat.intervals);

  var validRoots = ALL_NOTES.filter(function(n) {
    var rootSemi = NOTE_TO_SEMITONE[n];
    var targetSemi = rootSemi + maxInterval;
    return ALL_NOTES.some(function(n2) { return NOTE_TO_SEMITONE[n2] === targetSemi; });
  });

  var root = validRoots[Math.floor(Math.random() * validRoots.length)];
  var rootSemi = NOTE_TO_SEMITONE[root];

  var chordNotes = chordPat.intervals.map(function(interval) {
    var targetSemi = rootSemi + interval;
    return ALL_NOTES.find(function(n) { return NOTE_TO_SEMITONE[n] === targetSemi; });
  });

  chordState.answer = { notes: chordNotes, name: chordPat.name, intervals: chordPat.intervals, root: root };

  var used = {};
  chordState.animals = [];

  chordNotes.forEach(function(note) {
    var animal = ANIMALS.find(function(a) { return a.n === note; });
    if (animal && !used[note]) {
      used[note] = true;
      chordState.animals.push(animal);
    }
  });

  var shuffled = ALL_NOTES.slice().sort(function() { return Math.random() - 0.5; });
  for (var i = 0; i < shuffled.length && chordState.animals.length < count; i++) {
    var note = shuffled[i];
    if (used[note]) continue;
    used[note] = true;
    var animal = ANIMALS.find(function(a) { return a.n === note; });
    if (animal) chordState.animals.push(animal);
  }

  chordState.animals.sort(function() { return Math.random() - 0.5; });

  renderChordGrid();
  document.getElementById('chord-hint').textContent = '点击动物试听，勾选你认为能组成和弦的动物';
  document.getElementById('btn-chord-confirm').disabled = true;
  document.getElementById('btn-chord-answer').style.display = 'inline-block';
  document.getElementById('chord-answer-text').textContent = '';
}

function renderChordGrid() {
  var grid = document.getElementById('chord-grid');
  grid.innerHTML = '';
  chordState.animals.forEach(function(animal) {
    var card = document.createElement('div');
    card.className = 'chord-animal-card';
    card.innerHTML =
      '<div class="animal-big chord-play-area">' + animal.emoji + '</div>' +
      '<div class="note-label chord-play-area">' + animal.n + '</div>' +
      '<div class="check-circle chord-check">' + (chordState.selected.has(animal.n) ? '✓' : '') + '</div>';

    card.querySelectorAll('.chord-play-area').forEach(function(el) {
      el.addEventListener('click', function(e) { e.stopPropagation(); playChordNote(animal.n); });
    });
    card.querySelector('.chord-check').addEventListener('click', function(e) {
      e.stopPropagation();
      toggleChordSelect(animal.n, card);
    });
    grid.appendChild(card);
  });
  updateConfirmButton();
}

function toggleChordSelect(note, card) {
  if (chordState.selected.has(note)) {
    chordState.selected.delete(note);
    if (card) card.classList.remove('selected');
  } else {
    chordState.selected.add(note);
    if (card) card.classList.add('selected');
  }
  updateConfirmButton();
  document.querySelectorAll('.chord-animal-card').forEach(function(c) {
    var n = c.querySelector('.note-label').textContent;
    if (chordState.selected.has(n)) {
      c.classList.add('selected');
      c.querySelector('.check-circle').textContent = '✓';
    } else {
      c.classList.remove('selected');
      c.querySelector('.check-circle').textContent = '';
    }
  });
}

function updateConfirmButton() {
  var btn = document.getElementById('btn-chord-confirm');
  btn.disabled = chordState.selected.size < 2;
}

function playChordNote(note) {
  if (!synth) {
    Tone.start();
    synth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3, modulationIndex: 12,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.4, sustain: 0.05, release: 1.5 },
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.3 }
    }).toDestination();
  }
  synth.triggerAttackRelease(note, '0.5n');
}

// ========== Event Listeners ==========

document.getElementById('btn-start').addEventListener('click', function() {
  var activeTab = document.querySelector('.tab.active');
  if (!activeTab) return;
  if (activeTab.dataset.mode === 'ear') {
    showScreen('screen-levels');
  } else {
    showScreen('screen-chord');
    startChordRound();
  }
});

document.getElementById('btn-retry').addEventListener('click', function() {
  startGame(state.level);
});

document.getElementById('btn-go-home').addEventListener('click', function() {
  state.level = 1;
  state.score = 0;
  state.lives = 3;
  state.questionsInLevel = 0;
  state.currentAnimals = [];
  multiSelected = [];
  updateUI();
  showScreen('screen-start');
});

document.querySelectorAll('.level-tier').forEach(function(tier) {
  tier.addEventListener('click', function() {
    showLevelDetail(parseInt(tier.dataset.start));
  });
});

document.getElementById('btn-back-detail').addEventListener('click', function() {
  showScreen('screen-levels');
});

document.getElementById('btn-back-from-levels').addEventListener('click', function() {
  showScreen('screen-start');
});

document.getElementById('btn-play').addEventListener('click', function() {
  if (!synth) return;
  if (state.answered) return;

  var notes = state.currentAnimals.map(function(a) { return a.n; });
  synth.triggerAttackRelease(notes, '1.2n');

  var display = document.getElementById('animal-display');
  display.classList.remove('singing');
  void display.offsetWidth;
  display.classList.add('singing');

  var note = document.createElement('div');
  note.className = 'music-note';
  note.textContent = notes.length > 1 ? '♫' : '♪';
  note.style.left = (30 + Math.random() * 40) + '%';
  note.style.animationDuration = (1 + Math.random() * 0.6) + 's';
  display.appendChild(note);
  setTimeout(function() { note.remove(); }, 1400);
});

// Mode tab switching
document.querySelectorAll('.tab').forEach(function(tab) {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.tab').forEach(function(t) { t.classList.remove('active'); });
    tab.classList.add('active');
    document.getElementById('mode-desc-ear').style.display = tab.dataset.mode === 'ear' ? 'block' : 'none';
    document.getElementById('mode-desc-chord').style.display = tab.dataset.mode === 'chord' ? 'block' : 'none';
    document.getElementById('mode-subtitle').textContent = tab.dataset.mode === 'ear' ? '听音辨音' : '和弦实验室';
  });
});

// Chord lab events
document.getElementById('btn-chord-confirm').addEventListener('click', function() {
  var selectedNotes = Array.from(chordState.selected);
  var result = recognizeChord(selectedNotes);

  var overlay = document.getElementById('chord-result');
  if (result) {
    document.getElementById('cr-name').textContent = '🎵 ' + result.name;
    document.getElementById('cr-notes').textContent = result.notes.join(' - ');
    document.getElementById('cr-detail').textContent = result.examples;
    renderChordResultKeyboard(result.notes);
    if (!synth) {
      Tone.start();
      synth = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 3, modulationIndex: 12,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.4, sustain: 0.05, release: 1.5 },
        modulation: { type: 'sine' },
        modulationEnvelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.3 }
      }).toDestination();
    }
    synth.triggerAttackRelease(selectedNotes, '1.5n');
  } else {
    document.getElementById('cr-name').textContent = '🤔 不是和弦…';
    document.getElementById('cr-notes').textContent = selectedNotes.join(' - ');
    document.getElementById('cr-detail').textContent = '这些音不能组成常见和弦，试试别的组合吧！';
    renderChordResultKeyboard([]);
  }
  overlay.style.display = 'flex';
});

document.getElementById('btn-cr-retry').addEventListener('click', function() {
  document.getElementById('chord-result').style.display = 'none';
  chordState.selected = new Set();
  chordState.answerRevealed = false;
  document.getElementById('chord-answer-text').textContent = '';
  renderChordGrid();
  document.getElementById('btn-chord-confirm').disabled = true;
  document.getElementById('btn-chord-answer').style.display = 'inline-block';
  document.getElementById('chord-hint').textContent = '点击动物试听，勾选你认为能组成和弦的动物';
});

document.getElementById('btn-cr-next').addEventListener('click', function() {
  document.getElementById('chord-result').style.display = 'none';
  startChordRound();
});

document.getElementById('btn-chord-answer').addEventListener('click', function() {
  if (!chordState.answer) return;
  chordState.answerRevealed = true;
  var answerNotes = chordState.answer.notes;
  document.getElementById('chord-answer-text').textContent = '答案：' + chordState.answer.name + ' — ' + answerNotes.join('、');
  document.querySelectorAll('.chord-animal-card').forEach(function(c) {
    var n = c.querySelector('.note-label').textContent;
    if (answerNotes.indexOf(n) !== -1) {
      c.classList.add('answer-highlight');
    }
  });
  document.getElementById('btn-chord-answer').style.display = 'none';
});

document.getElementById('btn-chord-back').addEventListener('click', function() {
  showScreen('screen-start');
});

document.getElementById('btn-chord-hint').addEventListener('click', function() {
  document.getElementById('chord-reference').style.display = 'flex';
});

document.getElementById('btn-ref-back').addEventListener('click', function() {
  document.getElementById('chord-reference').style.display = 'none';
});

document.getElementById('btn-lc-next').addEventListener('click', continueFromLevelComplete);
document.getElementById('btn-lc-home').addEventListener('click', goHomeFromLevelComplete);

document.getElementById('btn-exit-game').addEventListener('click', function() {
  hideLevelComplete();
  state.currentAnimals = [];
  multiSelected = [];
  showScreen('screen-levels');
});
