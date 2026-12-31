// ---------- Select elements ----------
let allLetters = document.querySelectorAll(".letter");
let inputField = document.querySelector("#input-field");
let timerDisplay = document.querySelector("#timer");
let wordsBox = document.querySelector("#words");
let typingArea = document.querySelector("#typing-area");
let results = document.querySelector("#results");
let wpmResult = document.querySelector("#wpm-result");
let accuracyResult = document.querySelector("#accuracy-result");
let timeButtons = document.querySelectorAll("#time-options .opt");

// ---------- State ----------
let wordPool = [
    "the", "quick", "brown", "fox", "jumps", "over", "lazy", "dog",
    "keyboard", "speed", "focus", "flow", "type", "fast", "code", "web",
    "page", "click", "build", "learn", "practice", "skill", "every", "day",
    "small", "steps", "great", "things", "happy", "coding", "simple", "clean",
    "bright", "night", "river", "stone", "cloud", "light", "dream", "world"
];

let testDuration = 30;
let timeLeft = testDuration;
let timerId = null;
let tabPressed = false;

// ---------- Words ----------
function getRandomText(count) {
    let picked = [];
    for (let i = 0; i < count; i++) {
        let randomIndex = Math.floor(Math.random() * wordPool.length);
        picked.push(wordPool[randomIndex]);
    }
    return picked.join(" ");
}

function renderWords() {
    let text = getRandomText(25);
    wordsBox.innerHTML = "";

    text.split("").forEach((char) => {
        let span = document.createElement("span");
        span.classList.add("letter");
        span.textContent = char;
        wordsBox.appendChild(span);
    });

    allLetters = document.querySelectorAll(".letter");
    allLetters[0].classList.add("current");
}

// ---------- Typing ----------
function updateLetters(input) {
    allLetters.forEach((letter, i) => {
        letter.classList.remove("current", "correct", "incorrect");

        if (i < input.length) {
            if (input[i] === letter.textContent) {
                letter.classList.add("correct");
            } else {
                letter.classList.add("incorrect");
            }
        } else if (i === input.length) {
            letter.classList.add("current");
        }
    });
}

// ---------- Timer and stats ----------
function startTimer() {
    timerId = setInterval(() => {
        timeLeft--;
        timerDisplay.textContent = timeLeft;

        if (timeLeft === 0) {
            endTest();
        }
    }, 1000);
}

function showStats() {
    let correct = document.querySelectorAll(".letter.correct").length;
    let typed = inputField.value.length;
    let secondsUsed = testDuration - timeLeft;

    let accuracy = 0;
    let wpm = 0;

    if (typed > 0) {
        accuracy = Math.round((correct / typed) * 100);
    }
    if (secondsUsed > 0) {
        wpm = Math.round((correct / 5) / (secondsUsed / 60));
    }

    typingArea.hidden = true;
    results.hidden = false;
    wpmResult.textContent = wpm;
    accuracyResult.textContent = accuracy + "%";
}

function endTest() {
    clearInterval(timerId);
    inputField.disabled = true;
    showStats();
}

function resetTest() {
    clearInterval(timerId);
    timeLeft = testDuration;
    timerId = null;
    timerDisplay.textContent = timeLeft;

    results.hidden = true;
    typingArea.hidden = false;

    inputField.disabled = false;
    inputField.value = "";
    renderWords();
    inputField.focus();
}

// ---------- Events ----------
inputField.addEventListener("input", () => {
    if (timerId === null) startTimer();

    updateLetters(inputField.value);

    if (inputField.value.length >= allLetters.length) {
        endTest();
    }
});

document.querySelector("#reset-btn").addEventListener("click", resetTest);
document.querySelector("#next-btn").addEventListener("click", resetTest);

// Timer mode buttons (15 / 30 / 60 / 120)
timeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        testDuration = Number(button.dataset.time);

        timeButtons.forEach((b) => b.classList.remove("active"));
        button.classList.add("active");

        resetTest();
    });
});

// Keyboard: Tab + Enter or Esc restarts, any other key focuses the input
document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
        e.preventDefault();
        tabPressed = true;
        return;
    }

    if (e.key === "Escape" || (e.key === "Enter" && tabPressed)) {
        e.preventDefault();
        tabPressed = false;
        resetTest();
        return;
    }

    tabPressed = false;

    if (document.activeElement !== inputField && document.activeElement.tagName !== "SELECT") {
        inputField.focus();
    }
});

renderWords();
