const sentences = [
    "Practice makes typing fast and easy when you focus on accuracy.",
    "JavaScript helps us build interactive web pages using the DOM.",
    "Small daily steps lead to big results if you keep learning.",
    "Clean code is simple to read and easy to explain to others.",
    "The quick brown fox jumps over the lazy dog near the river."
];

const typingBox = document.querySelector("#typing-box");
const inputField = document.querySelector("#input-field");
const timeEl = document.querySelector("#time");
const wpmEl = document.querySelector("#wpm");
const accuracyEl = document.querySelector("#accuracy");
const resultEl = document.querySelector("#result");
const resetBtn = document.querySelector("#reset-btn");

const TOTAL_TIME = 30;
let allLetters = [];
let timeLeft = TOTAL_TIME;
let timerId = null;
let started = false;
let finished = false;

function loadSentence() {
    const text = sentences[Math.floor(Math.random() * sentences.length)];
    typingBox.innerHTML = "";
    for (let i = 0; i < text.length; i++) {
        const span = document.createElement("span");
        span.classList.add("letter");
        span.textContent = text[i];
        typingBox.appendChild(span);
    }
    allLetters = document.querySelectorAll(".letter");
    if (allLetters.length > 0) allLetters[0].classList.add("current");
}

function updateLetterDetails(input) {
    let correct = 0;
    for (let i = 0; i < allLetters.length; i++) {
        const letter = allLetters[i];
        letter.classList.remove("correct", "incorrect", "current");
        if (i < input.length) {
            if (input[i] === letter.textContent) {
                letter.classList.add("correct");
                correct++;
            } else {
                letter.classList.add("incorrect");
            }
        }
    }
    if (input.length < allLetters.length) {
        allLetters[input.length].classList.add("current");
    }
    return correct;
}

function updateStats(correct, typed) {
    const elapsed = TOTAL_TIME - timeLeft;
    const minutes = elapsed > 0 ? elapsed / 60 : 1 / 60;
    const wpm = Math.round((correct / 5) / minutes);
    const accuracy = typed > 0 ? Math.round((correct / typed) * 100) : 100;
    wpmEl.textContent = wpm;
    accuracyEl.textContent = accuracy;
    return { wpm, accuracy };
}

function startTimer() {
    if (started) return;
    started = true;
    timerId = setInterval(() => {
        timeLeft--;
        timeEl.textContent = timeLeft;
        const correct = updateLetterDetails(inputField.value);
        updateStats(correct, inputField.value.length);
        if (timeLeft <= 0) finishTest("Time's up!");
    }, 1000);
}

function finishTest(message) {
    if (finished) return;
    finished = true;
    clearInterval(timerId);
    inputField.disabled = true;
    const correct = updateLetterDetails(inputField.value);
    const { wpm, accuracy } = updateStats(correct, inputField.value.length);
    resultEl.textContent = `${message} WPM: ${wpm} | Accuracy: ${accuracy}%`;
}

function resetTest() {
    clearInterval(timerId);
    timerId = null;
    started = false;
    finished = false;
    timeLeft = TOTAL_TIME;
    timeEl.textContent = timeLeft;
    wpmEl.textContent = "0";
    accuracyEl.textContent = "100";
    resultEl.textContent = "";
    inputField.value = "";
    inputField.disabled = false;
    loadSentence();
    inputField.focus();
}

inputField.addEventListener("input", () => {
    if (finished) return;
    if (inputField.value.length > 0) startTimer();
    const correct = updateLetterDetails(inputField.value);
    updateStats(correct, inputField.value.length);
    if (inputField.value.length >= allLetters.length) finishTest("Completed!");
});

inputField.addEventListener("focus", () => typingBox.classList.add("focused"));
inputField.addEventListener("blur", () => typingBox.classList.remove("focused"));
resetBtn.addEventListener("click", resetTest);
document.addEventListener("DOMContentLoaded", () => {
    loadSentence();
    inputField.focus();
});
