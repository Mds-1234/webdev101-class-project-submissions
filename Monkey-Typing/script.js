const words = [
    'river', 'light', 'home', 'quiet', 'road', 'dream', 'cloud', 'book', 'summer',
    'walk', 'near', 'morning', 'clear', 'water', 'open', 'sky', 'find', 'green',
    'slow', 'field', 'move', 'under', 'through', 'wind', 'stone', 'tree', 'blue',
    'small', 'sun', 'over', 'again', 'time', 'keep', 'still', 'bright', 'day',
    'night', 'star', 'rain', 'music', 'play', 'world', 'write', 'learn', 'make',
    'with', 'from', 'read', 'warm', 'new', 'every', 'after', 'before', 'place',
    'early', 'long', 'deep', 'city', 'soft', 'sound', 'fresh', 'start', 'way'
];

const inputField = document.querySelector('#input-field');
const passage = document.querySelector('#passage');
const practice = document.querySelector('#practice');
const results = document.querySelector('#results');
const hint = document.querySelector('#hint');
const options = document.querySelector('#options');
const punctuation = document.querySelector('#punctuation');
const numbers = document.querySelector('#numbers');
const theme = document.querySelector('#theme');

let mode = 'time';
let limit = 30;
let allLetters;
let target;
let correct;
let attempts;
let mistakes;
let missedKeys = {};
const keyboard = document.querySelector('#keyboard');
const misses = document.querySelector('#misses');

// Build the keyboard once. The map counts the expected key, even after Backspace.
for (let row of ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm,.', ' ']) {
    let line = document.createElement('div');
    for (let character of row) {
        let key = document.createElement('span');
        key.textContent = character === ' ' ? 'space' : character;
        line.appendChild(key);
    }
    keyboard.appendChild(line);
}

function showMisses() {
    let worst = '';
    let highest = 0;
    for (let key of keyboard.querySelectorAll('span')) {
        let count = missedKeys[key.textContent] || 0;
        key.classList.toggle('missed', count > 0);
        key.title = count + ' misses';
        if (count > highest) {
            highest = count;
            worst = key.textContent;
        }
    }
    misses.textContent = highest ? 'Most missed: ' + worst.toUpperCase() + ' × ' + highest
        : 'Missed keys will appear in red.';
}
let startTime;
let timer;

function renderPassage() {
    // A long passage lets fast typists continue until the countdown ends.
    let count = mode === 'time' ? 500 : limit;
    let list = [];
    for (let i = 1; i <= count; i++) {
        let word = words[Math.floor(Math.random() * words.length)];
        if (numbers.getAttribute('aria-pressed') === 'true' && i % 5 === 0) {
            word = String(Math.floor(Math.random() * 100));
        }
        if (punctuation.getAttribute('aria-pressed') === 'true' && i % 3 === 0) {
            word += i % 2 === 0 ? '.' : ',';
        }
        list.push(word);
    }

    target = list.join(' ');
    inputField.maxLength = target.length;
    passage.textContent = '';
    for (let character of target) {
        let span = document.createElement('span');
        span.className = 'letter';
        span.textContent = character;
        passage.appendChild(span);
    }
    allLetters = passage.querySelectorAll('.letter');
}

function moveCaret() {
    let current = allLetters[inputField.value.length];
    if (!current) return;
    current.classList.add('current');
    // Keep the active line visible in the three-line window.
    let lineHeight = parseFloat(getComputedStyle(practice).lineHeight);
    let line = Math.floor(current.offsetTop / lineHeight);
    let shift = Math.max(0, line - 1) * lineHeight;
    passage.style.top = -shift + 'px';
    const caret = document.querySelector('#caret');
    caret.style.left = current.offsetLeft - 3 + 'px';
    caret.style.top = current.offsetTop - shift + 'px';
}

function updateLetterDetails(input) {
    // Clear the previous attempt, including any letters erased by Backspace.
    for (let letter of passage.querySelectorAll('.correct, .incorrect, .current')) {
        letter.className = 'letter';
    }
    correct = 0;
    for (let i = 0; i < input.length; i++) {
        if (input[i] === target[i]) {
            allLetters[i].classList.add('correct');
            correct++;
        } else {
            allLetters[i].classList.add('incorrect');
        }
    }
    moveCaret();
}

function bestKey() {
    return 'typeMaster-' + mode + '-' + limit + '-' +
        punctuation.getAttribute('aria-pressed') + '-' + numbers.getAttribute('aria-pressed');
}

function showBest(score) {
    let display = document.querySelector('#best');
    try {
        let best = Number(localStorage.getItem(bestKey()));
        if (score > best) {
            best = score;
            localStorage.setItem(bestKey(), best);
        }
        display.textContent = best + ' wpm';
    } catch {
        display.textContent = 'Unavailable';
    }
}

function updateStats() {
    let input = inputField.value;
    let elapsed = startTime ? (Date.now() - startTime) / 1000 : 0;
    let remaining = Math.max(0, Math.ceil(limit - elapsed));
    let progress = document.querySelector('#progress');
    if (mode === 'time') {
        progress.textContent = remaining + 's';
        elapsed = Math.min(elapsed, limit);
    } else {
        let completed = target.slice(0, input.length).split(' ').length - 1;
        if (input.length === target.length) completed = limit;
        progress.textContent = completed + '/' + limit;
    }

    // Five characters count as one standard word. Avoid dividing by zero.
    let minutes = Math.max(1, elapsed) / 60;
    let net = Math.round(correct / 5 / minutes);
    document.querySelector('#speed').textContent = net;
    document.querySelector('#accuracy').textContent = attempts
        ? Math.floor((attempts - mistakes) * 1000 / attempts) / 10 + '%' : '–';

    if ((mode === 'time' && remaining === 0) || input.length === target.length) {
        clearInterval(timer);
        inputField.disabled = true;
        practice.hidden = true;
        results.hidden = false;
        let raw = Math.round(input.length / 5 / minutes);
        document.querySelector('#summary').textContent =
            'Raw ' + raw + ' wpm · Net ' + net + ' wpm · ' + (attempts - mistakes) +
            ' correct attempts · Mistakes ' + mistakes;
        hint.textContent = 'Press Esc for a fresh test';
        if (mistakes === 0) misses.textContent = attempts ? 'No missed keys.' : 'No keys typed.';
        showBest(net);
        document.querySelector('#again').focus();
    }
}

function resetTest() {
    clearInterval(timer);
    startTime = null;
    attempts = 0;
    mistakes = 0;
    missedKeys = {};
    showMisses();
    inputField.disabled = false;
    inputField.value = '';
    results.hidden = true;
    practice.hidden = false;
    renderPassage();
    updateLetterDetails('');
    updateStats();
    showBest(0);
    inputField.focus();
    hint.textContent = 'Start typing to begin';
}

inputField.addEventListener('input', function (event) {
    // Count newly typed characters once. Backspace has no inserted text.
    if (event.data) {
        let start = inputField.selectionStart - event.data.length;
        for (let i = 0; i < event.data.length; i++) {
            attempts++;
            let expected = target[start + i];
            if (event.data[i] !== expected) {
                mistakes++;
                let key = expected === ' ' ? 'space' : expected;
                missedKeys[key] = (missedKeys[key] || 0) + 1;
                showMisses();
            }
        }
    }
    if (!startTime && inputField.value.length) {
        hint.textContent = 'Esc to restart';
        startTime = Date.now();
        timer = setInterval(updateStats, 250);
    }
    updateLetterDetails(inputField.value);
    updateStats();
});

// The test follows the end of the text, even after clicking the passage.
inputField.addEventListener('click', function () {
    let end = inputField.value.length;
    inputField.setSelectionRange(end, end);
});
inputField.addEventListener('keydown', function (event) {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) event.preventDefault();
});
inputField.addEventListener('paste', function (event) {
    event.preventDefault();
});
inputField.addEventListener('blur', function () {
    hint.textContent = 'Click the text to focus';
});
inputField.addEventListener('focus', function () {
    hint.textContent = startTime ? 'Keep typing' : 'Start typing to begin';
});

function changeMode(newMode) {
    mode = newMode;
    let choices = mode === 'time' ? [15, 30, 60, 120] : [10, 25, 50, 100];
    limit = choices[1];
    for (let button of document.querySelectorAll('#modes button')) {
        button.setAttribute('aria-pressed', button.id === mode);
    }
    options.textContent = '';
    for (let choice of choices) {
        let button = document.createElement('button');
        button.textContent = choice;
        button.setAttribute('aria-pressed', choice === limit);
        options.appendChild(button);
    }
    resetTest();
}

document.querySelector('#time').addEventListener('click', function () {
    changeMode('time');
});
document.querySelector('#words').addEventListener('click', function () {
    changeMode('words');
});

// One listener handles all the buttons created by changeMode.
options.addEventListener('click', function (event) {
    if (event.target.tagName !== 'BUTTON') return;
    limit = Number(event.target.textContent);
    for (let button of options.children) {
        button.setAttribute('aria-pressed', button === event.target);
    }
    resetTest();
});
for (let button of [numbers, punctuation]) {
    button.addEventListener('click', function () {
        button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
        resetTest();
    });
}
theme.addEventListener('change', function () {
    document.body.className = theme.value;
    inputField.focus();
});
document.querySelector('#reset').addEventListener('click', resetTest);
document.querySelector('#again').addEventListener('click', resetTest);
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') resetTest();
});
window.addEventListener('resize', moveCaret);
changeMode('time');