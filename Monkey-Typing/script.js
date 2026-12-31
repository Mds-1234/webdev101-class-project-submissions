
"use strict";

// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const textDisplay = document.querySelector("#text-display");
const inputField = document.querySelector("#input-field");

const timerDisplay = document.querySelector("#timer");
const wpmDisplay = document.querySelector("#live-wpm");
const accuracyDisplay = document.querySelector("#live-accuracy");

const modeSelect = document.querySelector("#mode-select");
const timeSelect = document.querySelector("#time-select");
const wordSelect = document.querySelector("#word-select");

const timeSettings = document.querySelector("#time-settings");
const wordSettings = document.querySelector("#word-settings");

const punctuationToggle = document.querySelector("#punctuation-toggle");
const numbersToggle = document.querySelector("#numbers-toggle");

const resetBtn = document.querySelector("#reset-btn");
const resultRestartBtn = document.querySelector("#result-restart-btn");

const resultsSection = document.querySelector("#results");
const themeSelect = document.querySelector("#theme-select");

// Result elements
const resultRaw = document.querySelector("#result-raw");
const resultNet = document.querySelector("#result-net");
const resultAccuracy = document.querySelector("#result-accuracy");
const resultConsistency = document.querySelector("#result-consistency");
const resultCorrect = document.querySelector("#result-correct");
const resultIncorrect = document.querySelector("#result-incorrect");
const resultExtra = document.querySelector("#result-extra");
const personalBestDisplay = document.querySelector("#personal-best");

// ==========================================
// 2. WORD DATA
// ==========================================

const wordBank = [
    "apple", "orange", "banana", "computer",
    "javascript", "website", "developer", "coding",
    "keyboard", "monitor", "internet", "programming",
    "learning", "practice", "success", "creative",
    "beautiful", "technology", "project", "design",
    "application", "function", "variable", "element",
    "document", "browser", "student", "challenge",
    "future", "knowledge", "amazing", "wonderful",
    "education", "science", "nature", "adventure",
    "friend", "family", "school", "language",
    "experience", "solution", "development", "innovation",
    "performance", "accuracy", "speed", "typing",
    "focus", "improve", "simple", "powerful",
    "random", "dynamic", "testing", "practice"
];

const punctuationMarks = [".", ",", "!", "?"];
const numberWords = ["2025", "123", "456", "2026", "789"];

// ==========================================
// 3. APPLICATION STATE
// ==========================================

let allLetters = [];

let targetText = "";

let timeLeft = 30;
let totalTime = 30;

let timerInterval = null;
let testStarted = false;
let testFinished = false;

let startTime = null;
let elapsedTime = 0;

let wpmSamples = [];
let extraCharacters = 0;

// ==========================================
// 4. GENERATE RANDOM TEXT
// ==========================================

function generateText() {
    const mode = modeSelect.value;

    const count = mode === "words"
        ? Number(wordSelect.value)
        : 80;

    const generatedWords = [];

    for (let i = 0; i < count; i++) {
        let word = wordBank[
            Math.floor(Math.random() * wordBank.length)
        ];

        if (numbersToggle.checked && Math.random() < 0.15) {
            word = numberWords[
                Math.floor(Math.random() * numberWords.length)
            ];
        }

        if (punctuationToggle.checked && Math.random() < 0.2) {
            const mark = punctuationMarks[
                Math.floor(Math.random() * punctuationMarks.length)
            ];

            word += mark;
        }

        generatedWords.push(word);
    }

    return generatedWords.join(" ");
}

// ==========================================
// 5. DYNAMIC DOM RENDERING
// ==========================================

function renderText() {
    textDisplay.innerHTML = "";

    targetText.split("").forEach(character => {
        const span = document.createElement("span");

        span.classList.add("letter");
        span.textContent = character;

        textDisplay.appendChild(span);
    });

    // Re-select after rendering
    allLetters = document.querySelectorAll(".letter");

    updateLetterDetails(inputField.value);
}

// ==========================================
// 6. CALCULATE TYPING STATS
// ==========================================

function calculateStats(input) {
    let correct = 0;
    let incorrect = 0;

    const checkedLength = Math.min(
        input.length,
        targetText.length
    );

    for (let i = 0; i < checkedLength; i++) {
        if (input[i] === targetText[i]) {
            correct++;
        } else {
            incorrect++;
        }
    }

    const extra = Math.max(
        0,
        input.length - targetText.length
    );

    const totalTyped = input.length;

    const accuracy = totalTyped > 0
        ? (correct / totalTyped) * 100
        : 100;

    const elapsedMinutes = elapsedTime / 60;

    const rawWpm = elapsedMinutes > 0
        ? (totalTyped / 5) / elapsedMinutes
        : 0;

    const netWpm = elapsedMinutes > 0
        ? (correct / 5) / elapsedMinutes
        : 0;

    return {
        correct,
        incorrect,
        extra,
        accuracy,
        rawWpm,
        netWpm
    };
}

// ==========================================
// 7. UPDATE LETTER DETAILS
// ==========================================

function updateLetterDetails(input) {
    // Clear old states first.
    allLetters.forEach(letter => {
        letter.classList.remove(
            "correct",
            "incorrect",
            "current"
        );
    });

    // Compare typed characters.
    const checkedLength = Math.min(
        input.length,
        allLetters.length
    );

    for (let i = 0; i < checkedLength; i++) {
        if (input[i] === targetText[i]) {
            allLetters[i].classList.add("correct");
        } else {
            allLetters[i].classList.add("incorrect");
        }
    }

    // Prevent out-of-bounds errors.
    if (input.length < allLetters.length) {
        allLetters[input.length].classList.add("current");
    }

    // Empty input naturally highlights the first letter.
    // Extra input does not attempt to access an invalid index.
}

// ==========================================
// 8. LIVE STATS
// ==========================================

function updateLiveStats() {
    const stats = calculateStats(inputField.value);

    wpmDisplay.textContent = Math.round(stats.netWpm);

    accuracyDisplay.textContent =
        Math.round(stats.accuracy) + "%";
}

// ==========================================
// 9. TIMER
// ==========================================

function startTimer() {
    if (testStarted || testFinished) return;

    testStarted = true;
    startTime = Date.now();

    timerInterval = setInterval(() => {
        elapsedTime = (Date.now() - startTime) / 1000;

        timeLeft = Math.max(
            0,
            Math.ceil(totalTime - elapsedTime)
        );

        timerDisplay.textContent = timeLeft;

        updateLiveStats();

        const currentWpm = calculateStats(
            inputField.value
        ).rawWpm;

        wpmSamples.push(currentWpm);

        if (timeLeft <= 0) {
            finishTest();
        }
    }, 100);
}

// ==========================================
// 10. CONSISTENCY CALCULATION
// ==========================================

function calculateConsistency() {
    if (wpmSamples.length < 2) return 100;

    const average = wpmSamples.reduce(
        (sum, value) => sum + value,
        0
    ) / wpmSamples.length;

    if (average === 0) return 0;

    const variance = wpmSamples.reduce(
        (sum, value) => sum + Math.pow(value - average, 2),
        0
    ) / wpmSamples.length;

    const standardDeviation = Math.sqrt(variance);

    return Math.max(
        0,
        Math.min(
            100,
            100 * (1 - standardDeviation / average)
        )
    );
}

// ==========================================
// 11. PERSONAL BEST
// ==========================================

function getBestKey() {
    if (modeSelect.value === "time") {
        return `typeMasterBest_time_${timeSelect.value}`;
    }

    return `typeMasterBest_words_${wordSelect.value}`;
}

function savePersonalBest(wpm) {
    const key = getBestKey();

    const oldBest = Number(
        localStorage.getItem(key)
    ) || 0;

    if (wpm > oldBest) {
        localStorage.setItem(key, String(wpm));

        return {
            best: wpm,
            isNew: true
        };
    }

    return {
        best: oldBest,
        isNew: false
    };
}

// ==========================================
// 12. DISPLAY RESULTS
// ==========================================

function showResults(stats) {
    resultsSection.hidden = false;

    resultRaw.textContent = Math.round(stats.rawWpm);
    resultNet.textContent = Math.round(stats.netWpm);

    resultAccuracy.textContent =
        stats.accuracy.toFixed(1) + "%";

    resultConsistency.textContent =
        Math.round(calculateConsistency()) + "%";

    resultCorrect.textContent = stats.correct;
    resultIncorrect.textContent = stats.incorrect;
    resultExtra.textContent = stats.extra;

    const bestResult = savePersonalBest(
        Math.round(stats.netWpm)
    );

    personalBestDisplay.textContent =
        (bestResult.isNew ? "New personal best! " : "Personal best: ") +
        bestResult.best + " WPM";
}

// ==========================================
// 13. FINISH TEST
// ==========================================

function finishTest() {
    if (testFinished) return;

    testFinished = true;

    clearInterval(timerInterval);

    if (testStarted) {
        elapsedTime = Math.min(
            (Date.now() - startTime) / 1000,
            totalTime
        );
    }

    inputField.disabled = true;

    timeLeft = Math.max(
        0,
        Math.ceil(totalTime - elapsedTime)
    );

    timerDisplay.textContent = timeLeft;

    const stats = calculateStats(inputField.value);

    updateLetterDetails(inputField.value);
    showResults(stats);
}

// ==========================================
// 14. INPUT EVENT
// ==========================================

inputField.addEventListener("input", () => {
    if (testFinished) return;

    const input = inputField.value;

    // Start timer on first non-empty input.
    if (input.length > 0 && !testStarted) {
        startTimer();
    }

    updateLetterDetails(input);
    updateLiveStats();

    // Finish if the complete target text is typed.
    if (input.length >= targetText.length && testStarted) {
        finishTest();
    }
});

// ==========================================
// 15. BACKSPACE HANDLING
// ==========================================

inputField.addEventListener("keydown", event => {
    if (event.key === "Backspace") {
        // The input event re-renders all letter states.
        // This prevents stale correct/incorrect classes.
    }
});

// ==========================================
// 16. RESET TEST
// ==========================================

function resetTest() {
    clearInterval(timerInterval);

    testStarted = false;
    testFinished = false;

    startTime = null;
    elapsedTime = 0;

    wpmSamples = [];
    extraCharacters = 0;

    totalTime = modeSelect.value === "time"
        ? Number(timeSelect.value)
        : 60;

    timeLeft = totalTime;

    timerDisplay.textContent = timeLeft;

    inputField.value = "";
    inputField.disabled = false;

    wpmDisplay.textContent = "0";
    accuracyDisplay.textContent = "100%";

    resultsSection.hidden = true;

    if (modeSelect.value === "time") {
        timeSettings.hidden = false;
        wordSettings.hidden = true;
    } else {
        timeSettings.hidden = true;
        wordSettings.hidden = false;
    }

    targetText = generateText();

    renderText();

    inputField.focus();
}

// ==========================================
// 17. MODE SELECTORS
// ==========================================

modeSelect.addEventListener("change", resetTest);

timeSelect.addEventListener("change", resetTest);

wordSelect.addEventListener("change", resetTest);

punctuationToggle.addEventListener("change", resetTest);

numbersToggle.addEventListener("change", resetTest);

// ==========================================
// 18. RESET BUTTONS
// ==========================================

resetBtn.addEventListener("click", resetTest);

resultRestartBtn.addEventListener("click", resetTest);

// ==========================================
// 19. KEYBOARD SHORTCUTS
// ==========================================

let tabPressed = false;

document.addEventListener("keydown", event => {
    if (event.key === "Tab") {
        tabPressed = true;
    }

    if (event.key === "Escape") {
        resetTest();
    }

    if (tabPressed && event.key === "Enter") {
        event.preventDefault();
        tabPressed = false;
        resetTest();
    }
});

document.addEventListener("keyup", event => {
    if (event.key === "Tab") {
        tabPressed = false;
    }
});

// ==========================================
// 20. FOCUS AND BLUR EVENTS
// ==========================================

inputField.addEventListener("focus", () => {
    textDisplay.style.opacity = "1";
});

inputField.addEventListener("blur", () => {
    textDisplay.style.opacity = "0.65";
});

// ==========================================
// 21. THEME SWITCHER
// ==========================================

themeSelect.addEventListener("change", () => {
    document.body.dataset.theme = themeSelect.value;

    localStorage.setItem(
        "typeMasterTheme",
        themeSelect.value
    );
});

// ==========================================
// 22. INITIALIZE APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    const savedTheme = localStorage.getItem(
        "typeMasterTheme"
    );

    if (
        savedTheme &&
        ["serika", "dracula", "nord", "light"].includes(savedTheme)
    ) {
        themeSelect.value = savedTheme;
        document.body.dataset.theme = savedTheme;
    }

    resetTest();
});
