'use strict';

// ---- Comparing answers ----

// Ignores case, umlaut spelling (ä = ae), hyphens, dots and spaces.
function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/\bsankt\b/g, 'st')
    .replace(/\ba\.? ?d\.? /g, 'an der ')
    .replace(/[^a-z]/g, '');
}

// At most one letter added, missing or wrong?
function isOneTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  return endA - start <= 1 && endB - start <= 1;
}

const districts = Object.entries(STATES).flatMap(([state, { name: stateName, districts: list }]) =>
  list.map(([code, name, options = {}]) => {
    const answers = [options.ruralName || name, ...(options.aliases || [])];
    const almost = [...(options.tooVague || [])];
    if (options.isCity) answers.push(`${name} Stadt`);
    if (options.ruralName) {
      answers.push(`${name} Land`, `${name} Umgebung`);
      almost.push(name, `${name} Stadt`);
    }
    return {
      code,
      state,
      stateName,
      name: options.ruralName || (options.isCity ? `${name} (Stadt)` : name),
      isRural: Boolean(options.ruralName),
      answers: answers.map(normalize),
      almost: almost.map(normalize),
    };
  })
);

function findDistrict(input) {
  return districts.find((d) => d.answers.includes(input));
}

// Returns 'right', 'almost' or 'wrong'
function judge(input, district) {
  if (district.answers.includes(input)) return 'right';
  if (district.almost.includes(input)) return 'almost';
  // Forgive a typo only in longer names, and only if no other district is meant
  if (input.length >= 6 && !findDistrict(input) && district.answers.some((a) => isOneTypo(input, a))) {
    return 'right';
  }
  return 'wrong';
}

// ---- Generating plates ----

const LETTERS = 'abcdefghijklmnoprstuvwxyz'; // Austrian plates never use Q
const BLOCKED = ['ss', 'sa', 'sd', 'hj', 'kz', 'ns', 'hh', 'ah']; // kept off the plates because of their Nazi connotations

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Works like a deck of cards: reshuffled only after every district has come up.
let deck = [];
function nextDistrict() {
  if (deck.length === 0) {
    deck = shuffle(districts);
    if (deck.at(-1) === current) deck.reverse();
  }
  return deck.pop();
}

function randomNumber() {
  return pick('123456789') + pick('0123456789') + pick('0123456789'); // never starts with 0
}

function randomLetters() {
  let letters;
  do {
    letters = pick(LETTERS.replace('o', '')) + pick(LETTERS); // O is not allowed as the first letter
  } while (BLOCKED.includes(letters));
  return letters;
}

// ---- Display ----

const plate = document.getElementById('plate');
const plateText = document.getElementById('plateText');
const nameInput = document.getElementById('name');
const message = document.getElementById('message');
const streakOutput = document.getElementById('streak');

let current = null;
let done = false; // guessed or revealed
let streak = 0;
let round = 0;

function image(folder, file) {
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.src = `graphics/${folder}/${file}.svg`;
  return img;
}

function part(...images) {
  const div = document.createElement('div');
  div.className = 'part';
  div.append(...images);
  return div;
}

function characters(folder, text) {
  return part(...[...text].map((char) => image(folder, char)));
}

function restartAnimation(name) {
  plate.classList.remove('new', 'wrong');
  void plate.offsetWidth;
  plate.classList.add(name);
}

function showMessage(text, kind = '') {
  message.textContent = text;
  message.className = `message ${kind}`;
}

function setDone(value) {
  done = value;
  document.body.classList.toggle('done', value);
}

function setStreak(value) {
  streak = value;
  streakOutput.textContent = value;
}

async function newPlate() {
  const thisRound = ++round;
  current = nextDistrict();
  setDone(false);
  showMessage('');
  nameInput.value = '';

  const number = randomNumber();
  const letters = randomLetters();
  const parts = [
    characters('alphabet', current.code.toLowerCase()),
    part(image('blazons', current.state)),
    characters('digits', number),
    characters('alphabet', letters),
  ];
  plate.setAttribute(
    'aria-label',
    `Kennzeichen ${current.code}, Wappen ${current.stateName}, ${number} ${letters.toUpperCase()}`
  );

  // Wait until all images are ready, so that nothing jumps
  const images = parts.flatMap((p) => [...p.children]);
  await Promise.all(images.map((img) => img.decode().catch(() => {})));
  if (thisRound !== round) return;
  plateText.replaceChildren(...parts);
  restartAnimation('new');
}

// ---- Moves ----

function checkDistrict() {
  if (done) {
    newPlate();
    return;
  }
  const input = normalize(nameInput.value);
  if (!input) {
    showMessage('Gib zuerst einen Bezirk ein.');
    return;
  }

  const result = judge(input, current);
  if (result === 'right') {
    setDone(true);
    setStreak(streak + 1);
    showMessage(`Richtig! ${current.code} ist ${current.name}.`, 'good');
  } else if (result === 'almost') {
    showMessage(current.isRural ? 'Fast! Achte auf Stadt oder Land.' : 'Fast! Den Ort gibt es zweimal.');
  } else {
    const other = findDistrict(input);
    showMessage(other ? `Falsch! ${other.name} hat ${other.code}.` : 'Falsch!', 'bad');
    restartAnimation('wrong');
  }
}

function showSolution() {
  if (done) return;
  setDone(true);
  setStreak(0);
  nameInput.value = '';
  showMessage(`${current.code} ist ${current.name}, ${current.stateName}.`);
}

function skip() {
  if (!done) setStreak(0);
  newPlate();
}

document.getElementById('check').addEventListener('click', checkDistrict);
document.getElementById('solution').addEventListener('click', showSolution);
document.getElementById('skip').addEventListener('click', skip);

// The buttons do not take focus from the input, so the phone keyboard stays open.
document.querySelector('.buttons').addEventListener('mousedown', (event) => event.preventDefault());

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat) return;
  if (event.key === 'Enter' && event.target === nameInput) {
    event.preventDefault();
    checkDistrict();
  } else if (event.key.toLowerCase() === 'q') {
    event.preventDefault(); // no district name contains a Q
    showSolution();
  } else if (event.key === 'ArrowRight' && (done || nameInput.value === '')) {
    event.preventDefault(); // with text in the field, the arrow moves the cursor
    skip();
  }
});

newPlate();

// Start typing right away on a computer; on a phone this would open the keyboard unasked.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) nameInput.focus();
