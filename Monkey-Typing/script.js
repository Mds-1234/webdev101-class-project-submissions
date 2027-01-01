// ============================================================================
// 1. DYNAMIC WORDS & QUOTES ARRAY
// ============================================================================
const quotes = [
  "Practice makes perfect when learning how to write clean JavaScript code.",
  "The quick brown fox jumps over the lazy dog near the quiet river bank.",
  "Building projects step by step is the fastest way to master web development.",
  "Events in the browser allow websites to respond instantly to every keystroke.",
  "Typing with steady rhythm and high accuracy leads to faster speed over time.",
  "Good developers read error messages carefully and fix edge cases one by one."
];

// ============================================================================
// 2. DOM SELECTIONS & STATE VARIABLES
// ============================================================================
let allLetters = document.querySelectorAll('.letter');
const inputField = document.querySelector('#input-field');
const wordsContainer = document.querySelector('#words-container');
const typingArea = document.querySelector('#typing-area');
const focusMessage = document.querySelector('#focus-message');

const timerDisplay = document.querySelector('#timer-display');
const wpmDisplay = document.querySelector('#wpm-display');
const accuracyDisplay = document.querySelector('#accuracy-display');

const resultBox = document.querySelector('#result-box');
const resultTitle = document.querySelector('#result-title');
const resultStats = document.querySelector('#result-stats');

const resetBtn = document.querySelector('#reset-btn');
const modeButtons = document.querySelectorAll('.mode-btn');

let selectedTime = 30;
let timeLeft = selectedTime;
let timerId = null;
let isTimerRunning = false;
let isTestOver = false;
let startTime = null;
let lastQuoteIndex = -1;
let tabPressed = false;

// ============================================================================
// 3. DYNAMICALLY CREATE <span class="letter"> ELEMENTS
// ============================================================================
function renderQuote() {
  wordsContainer.innerHTML = '';

  // Pick a random quote (different from the previous one)
  let randomIndex = Math.floor(Math.random() * quotes.length);
  if (quotes.length > 1 && randomIndex === lastQuoteIndex) {
    randomIndex = (randomIndex + 1) % quotes.length;
  }
  lastQuoteIndex = randomIndex;
  const quoteText = quotes[randomIndex];

  // Create <span class="letter"> for each character using document.createElement
  for (let i = 0; i < quoteText.length; i++) {
    const span = document.createElement('span');
    span.classList.add('letter');
    span.textContent = quoteText[i];
    wordsContainer.appendChild(span);
  }

  // Re-select allLetters after rendering a new quote
  allLetters = document.querySelectorAll('.letter');

  // Set first letter as .current
  if (allLetters.length > 0) {
    allLetters[0].classList.add('current');
  }
}

// ============================================================================
// 4. UPDATE LETTER DETAILS (WITH ALL 3 EDGE-CASE FIXES)
// ============================================================================
function updateLetterDetails(input) {
  // Prevent out-of-bounds if input exceeds total letters (e.g., paste or extra keys)
  if (input.length > allLetters.length) {
    input = input.slice(0, allLetters.length);
    inputField.value = input;
  }

  const currentLetterIndex = input.length;
  const previousLetterIndex = currentLetterIndex - 1;

  // Fix 1 (Backspace): Reset classes on all letters before re-evaluating,
  // so deleting characters removes old .correct, .incorrect, and .current classes.
  for (let i = 0; i < allLetters.length; i++) {
    allLetters[i].classList.remove('current', 'correct', 'incorrect');
  }

  // Fix 2 (Empty Input): Only evaluate typed letters when previousLetterIndex >= 0.
  // When input is cleared (""), previousLetterIndex is -1, so this loop safely skips.
  if (previousLetterIndex >= 0) {
    for (let i = 0; i <= previousLetterIndex; i++) {
      if (input[i] === allLetters[i].textContent) {
        allLetters[i].classList.add('correct');
      } else {
        allLetters[i].classList.add('incorrect');
      }
    }
  }

  // Fix 3 (Out-of-Bounds): Only add .current when currentLetterIndex < allLetters.length
  if (currentLetterIndex < allLetters.length) {
    allLetters[currentLetterIndex].classList.add('current');
  } else if (allLetters.length > 0) {
    // User typed the final letter -> end test and calculate stats
    endTest('Quote Completed!');
  }
}

// ============================================================================
// 5. TIMER, STATS (WPM & ACCURACY %) & RESET
// ============================================================================
function startTimer() {
  if (isTimerRunning || isTestOver) {
    return;
  }

  isTimerRunning = true;
  startTime = Date.now();

  timerId = setInterval(() => {
    timeLeft -= 1;
    timerDisplay.textContent = `${timeLeft}s`;

    if (timeLeft <= 0) {
      endTest("Time's Up!");
    }
  }, 1000);
}

function calculateAndDisplayStats(reason) {
  const typedChars = inputField.value.length;
  const correctChars = document.querySelectorAll('.letter.correct').length;

  // Elapsed time in minutes (minimum 0.5s safeguard against division by zero)
  const elapsedSeconds = startTime
    ? Math.max((Date.now() - startTime) / 1000, 0.5)
    : selectedTime;
  const elapsedMinutes = elapsedSeconds / 60;

  // Standard WPM: (correct characters / 5) / elapsed minutes
  const wpm = correctChars > 0 ? Math.round((correctChars / 5) / elapsedMinutes) : 0;

  // Accuracy %: (correct characters / typed characters) * 100
  const accuracy = typedChars > 0 ? Math.round((correctChars / typedChars) * 100) : 0;

  wpmDisplay.textContent = wpm;
  accuracyDisplay.textContent = `${accuracy}%`;

  resultTitle.textContent = reason;
  resultStats.textContent = `WPM: ${wpm} | Accuracy: ${accuracy}% (${correctChars}/${typedChars} characters correct)`;
  resultBox.classList.remove('hidden');
}

function endTest(reason) {
  if (isTestOver) {
    return;
  }

  clearInterval(timerId);
  isTimerRunning = false;
  isTestOver = true;
  inputField.disabled = true;

  calculateAndDisplayStats(reason);
}

function resetTest() {
  clearInterval(timerId);
  timeLeft = selectedTime;
  isTimerRunning = false;
  isTestOver = false;
  startTime = null;
  tabPressed = false;

  timerDisplay.textContent = `${timeLeft}s`;
  wpmDisplay.textContent = '-';
  accuracyDisplay.textContent = '-';
  resultBox.classList.add('hidden');

  inputField.disabled = false;
  inputField.value = '';

  renderQuote();
  inputField.focus();
}

// ============================================================================
// 6. KEY DOM EVENTS
// ============================================================================

// 1. DOMContentLoaded – Render the initial quote automatically when page loads
document.addEventListener('DOMContentLoaded', () => {
  renderQuote();
  inputField.focus();
});

// 2. input – Start timer on first keystroke and update letter classes
inputField.addEventListener('input', () => {
  if (isTestOver) {
    return;
  }

  if (!isTimerRunning && inputField.value.length > 0) {
    startTimer();
  }

  updateLetterDetails(inputField.value);
});

// 3. keydown – Handle Backspace, Escape, and Tab + Enter shortcuts
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    resetTest();
    return;
  }

  if (event.key === 'Tab') {
    event.preventDefault();
    tabPressed = true;
    return;
  }

  if (event.key === 'Enter' && tabPressed) {
    event.preventDefault();
    resetTest();
    return;
  }

  tabPressed = false;

  if (event.key === 'Backspace' && document.activeElement === inputField && !isTestOver) {
    // Allow Backspace to delete character in #input-field; 'input' event then re-evaluates classes
    return;
  }
});

// 4. click – Trigger Reset button, Timer mode buttons (15s / 30s / 60s), and click-to-focus
resetBtn.addEventListener('click', () => {
  resetTest();
});

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    modeButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');

    selectedTime = Number(button.dataset.time);
    resetTest();
  });
});

wordsContainer.addEventListener('click', () => {
  if (!isTestOver) {
    inputField.focus();
  }
});

// 5. focus & blur – Highlight or dim the typing area when clicking in or out of #input-field
inputField.addEventListener('focus', () => {
  typingArea.classList.add('focused');
  typingArea.classList.remove('dimmed');
  focusMessage.textContent = 'Focused — Type the sentence below';
});

inputField.addEventListener('blur', () => {
  typingArea.classList.remove('focused');
  typingArea.classList.add('dimmed');
  focusMessage.textContent = 'Unfocused — Click inside the input box to continue';
});
