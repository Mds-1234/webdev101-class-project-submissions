const sentences = [
    "The quick brown fox jumps over the lazy dog while the sun sets behind the hills.",
    "Practice typing every day to build speed and accuracy without looking at the keys.",
    "JavaScript makes web pages interactive by updating the document object model in real time.",
    "Simple code is easier to read, debug, and explain when you review your project later.",
    "Focus on typing each letter carefully first and your speed will naturally improve over time."
];

const wordsContainer = document.querySelector("#words-container");
const inputField = document.querySelector("#input-field");
const timerDisplay = document.querySelector("#timer-display");
const wpmDisplay = document.querySelector("#wpm-display");
const accuracyDisplay = document.querySelector("#accuracy-display");
const resetBtn = document.querySelector("#reset-btn");
const modeButtons = document.querySelectorAll(".mode-btn");

let allLetters = [];
let selectedTime = 30;
let timeLeft = selectedTime;
let timerInterval = null;
let testStarted = false;
let testEnded = false;

// Render a random sentence as <span class="letter"> elements
function loadSentence() {
    wordsContainer.innerHTML = "";
    const randomIndex = Math.floor(Math.random() * sentences.length);
    const sentence = sentences[randomIndex];

    for (let i = 0; i < sentence.length; i++) {
        const span = document.createElement("span");
        span.classList.add("letter");
        span.textContent = sentence[i];
        if (i === 0) {
            span.classList.add("current");
        }
        wordsContainer.appendChild(span);
    }

    // Re-select allLetters after rendering the new sentence
    allLetters = document.querySelectorAll(".letter");
}

// Re-evaluate every letter based on the current input (handles typing, backspace, and empty input)
function updateLetterDetails(input) {
    for (let i = 0; i < allLetters.length; i++) {
        const letterSpan = allLetters[i];
        letterSpan.classList.remove("correct", "incorrect", "current");

        if (i < input.length) {
            if (input[i] === letterSpan.textContent) {
                letterSpan.classList.add("correct");
            } else {
                letterSpan.classList.add("incorrect");
            }
        } else if (i === input.length) {
            letterSpan.classList.add("current");
        }
    }
}

// Calculate and display WPM and Accuracy %
function updateStats() {
    const inputValue = inputField.value;
    const totalTyped = inputValue.length;
    let correctChars = 0;

    for (let i = 0; i < totalTyped && i < allLetters.length; i++) {
        if (inputValue[i] === allLetters[i].textContent) {
            correctChars++;
        }
    }

    const elapsedSeconds = selectedTime - timeLeft;
    let wpm = 0;
    if (elapsedSeconds > 0) {
        wpm = Math.round((correctChars / 5) / (elapsedSeconds / 60));
    } else if (testEnded && totalTyped > 0) {
        wpm = Math.round((correctChars / 5) / (1 / 60));
    }

    const accuracy = totalTyped > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;

    wpmDisplay.textContent = wpm;
    accuracyDisplay.textContent = accuracy + "%";
}

function startTimer() {
    if (testStarted) return;
    testStarted = true;

    timerInterval = setInterval(() => {
        timeLeft--;
        timerDisplay.textContent = timeLeft;
        updateStats();

        if (timeLeft <= 0) {
            endTest();
        }
    }, 1000);
}

function endTest() {
    clearInterval(timerInterval);
    timerInterval = null;
    testEnded = true;
    inputField.disabled = true;
    updateStats();
}

function resetTest() {
    clearInterval(timerInterval);
    timerInterval = null;
    testStarted = false;
    testEnded = false;
    timeLeft = selectedTime;

    timerDisplay.textContent = timeLeft;
    wpmDisplay.textContent = "0";
    accuracyDisplay.textContent = "100%";
    inputField.value = "";
    inputField.disabled = false;

    loadSentence();
    inputField.focus();
}

// Start timer on first keystroke and update letters safely
inputField.addEventListener("input", () => {
    if (testEnded) return;

    const inputValue = inputField.value;
    if (!testStarted && inputValue.length > 0) {
        startTimer();
    }

    updateLetterDetails(inputValue);
    updateStats();

    // End test if user finishes typing the full sentence
    if (inputValue.length >= allLetters.length && allLetters.length > 0) {
        endTest();
    }
});

// Highlight or dim the typing area on focus/blur
inputField.addEventListener("focus", () => {
    wordsContainer.classList.add("focused");
});

inputField.addEventListener("blur", () => {
    wordsContainer.classList.remove("focused");
});

// Reset button click
resetBtn.addEventListener("click", resetTest);

// Timer mode buttons (15s / 30s / 60s)
modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        modeButtons.forEach((btn) => btn.classList.remove("active-mode"));
        button.classList.add("active-mode");
        selectedTime = Number(button.dataset.time);
        resetTest();
    });
});

// Escape shortcut to reset
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        resetTest();
    }
});

// Load initial sentence when the page loads
document.addEventListener("DOMContentLoaded", () => {
    loadSentence();
});
