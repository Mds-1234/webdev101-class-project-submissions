const sentences = [
    "The quick brown fox jumps over the lazy dog.",
    "Practice every day and your typing will improve.",
    "JavaScript makes web pages react to what you do.",
    "Small steps taken daily lead to big results."
];
const TEST_SECONDS = 30;

const textBox = document.querySelector("#text");
const inputField = document.querySelector("#input-field");
const timeText = document.querySelector("#time");
const resultText = document.querySelector("#result");
const resetBtn = document.querySelector("#reset-btn");

let allLetters = [];
let timer = null;      // null means the timer is not running
let startTime = 0;
let timeLeft = TEST_SECONDS;

// Task 2: make one <span> for every letter of a random sentence
function renderSentence() {
    const random = Math.floor(Math.random() * sentences.length);
    const sentence = sentences[random];

    textBox.innerHTML = "";
    for (const character of sentence) {
        const span = document.createElement("span");
        span.classList.add("letter");
        span.textContent = character;
        textBox.appendChild(span);
    }

    allLetters = document.querySelectorAll(".letter"); // select the new letters
    inputField.maxLength = sentence.length;
}

// Task 1: repaint every letter each time the text changes
function updateLetterDetails(input) {
    allLetters.forEach((letter, index) => {
        letter.classList.remove("correct", "incorrect", "current");

        if (index < input.length) {
            if (input[index] === letter.textContent) {
                letter.classList.add("correct");
            } else {
                letter.classList.add("incorrect");
            }
        } else if (index === input.length) {
            letter.classList.add("current");
        }
    });
}

// Task 3: timer
function startTimer() {
    startTime = Date.now();
    timer = setInterval(() => {
        timeLeft--;
        timeText.textContent = timeLeft;
        if (timeLeft <= 0) endTest();
    }, 1000);
}

// Task 3: stats
function endTest() {
    clearInterval(timer);
    inputField.disabled = true;

    const typed = inputField.value.length;
    const correct = document.querySelectorAll(".correct").length;
    const minutes = Math.min((Date.now() - startTime) / 1000, TEST_SECONDS) / 60;

    const wpm = Math.round(correct / 5 / minutes); // 5 characters count as 1 word
    const accuracy = typed === 0 ? 0 : Math.round((correct / typed) * 100);

    resultText.textContent = `WPM: ${wpm} | Accuracy: ${accuracy}%`;
}

// Task 3: reset
function resetTest() {
    clearInterval(timer);
    timer = null;
    timeLeft = TEST_SECONDS;
    timeText.textContent = timeLeft;
    resultText.textContent = "";
    inputField.value = "";
    inputField.disabled = false;

    renderSentence();
    updateLetterDetails("");
    inputField.focus();
}

inputField.addEventListener("input", () => {
    if (timer === null) startTimer(); // first keystroke

    updateLetterDetails(inputField.value);
    if (inputField.value.length === allLetters.length) endTest();
});

resetBtn.addEventListener("click", resetTest);
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") resetTest();
});
inputField.addEventListener("focus", () => inputField.classList.add("focused"));
inputField.addEventListener("blur", () => inputField.classList.remove("focused"));
document.addEventListener("DOMContentLoaded", resetTest);
