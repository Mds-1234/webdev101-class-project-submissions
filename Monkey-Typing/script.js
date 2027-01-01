const wordList = [
    "the", "be", "of", "and", "to", "in", "he", "have", "it", "that",
    "for", "they", "with", "as", "not", "on", "she", "at", "by", "this",
    "we", "you", "do", "but", "from", "or", "which", "one", "would",
    "all", "will", "there", "say", "who", "make", "when", "can", "more",
    "if", "no", "man", "out", "other", "so", "what", "time", "up",
    "go", "about", "than", "into", "could", "state", "only", "new",
    "year", "some", "take", "come", "these", "know", "see", "use",
    "get", "like", "then", "first", "any", "work", "now", "may",
    "such", "give", "over", "think", "most", "even", "find", "day",
    "also", "after", "way", "many", "must", "look", "before", "great",
    "back", "through", "long", "where", "much", "should", "well",
    "people", "down", "own", "just", "because", "good", "each", "those"
];

const wordsBox = document.querySelector("#words");
const input = document.querySelector("#input");
const resetButton = document.querySelector("#reset");
const modeButtons = document.querySelectorAll(".mode");
const resultsBox = document.querySelector("#results");

let words = [];
let timeLimit = 30;
let timeLeft = 30;
let timer = null;
let finished = false;
let totalKeys = 0;
let correctKeys = 0;
let keysThisSecond = 0;
let speeds = [];
let previousText = "";
let tabPressed = false;

function addWords(count) {
    for (let i = 0; i < count; i++) {
        const word = wordList[Math.floor(Math.random() * wordList.length)];

        words.push(word);

        const wordDiv = document.createElement("div");
        wordDiv.classList.add("word");

        for (let j = 0; j < word.length; j++) {
            const span = document.createElement("span");
            span.textContent = word[j];

            wordDiv.appendChild(span);
        }

        wordsBox.appendChild(wordDiv);
    }
}

function resetTest() {
    clearInterval(timer);

    timer = null;
    finished = false;
    timeLeft = timeLimit;
    totalKeys = 0;
    correctKeys = 0;
    keysThisSecond = 0;
    speeds = [];
    previousText = "";
    words = [];

    wordsBox.innerHTML = "";
    addWords(60);
    wordsBox.scrollTop = 0;

    input.value = "";
    input.disabled = false;
    resultsBox.hidden = true;

    document.querySelector("#time").textContent = timeLeft;
    document.querySelector("#wpm").textContent = 0;
    document.querySelector("#accuracy").textContent = 100;

    updateLetters();
    input.focus();
}

function updateLetters() {
    const typedWords = input.value.split(" ");
    const wordDivs = document.querySelectorAll(".word");
    const current = typedWords.length - 1;

    for (let i = 0; i < wordDivs.length; i++) {
        const wordDiv = wordDivs[i];
        const word = words[i];

        let typed = "";

        if (i <= current) {
            typed = typedWords[i];
        }

        while (wordDiv.children.length > word.length) {
            wordDiv.removeChild(wordDiv.lastChild);
        }

        const spans = wordDiv.children;

        for (let j = 0; j < spans.length; j++) {
            spans[j].className = "";

            if (j < typed.length) {
                if (typed[j] === word[j]) {
                    spans[j].classList.add("correct");
                } else {
                    spans[j].classList.add("incorrect");
                }
            }
        }

        for (let j = word.length; j < typed.length; j++) {
            const span = document.createElement("span");

            span.textContent = typed[j];
            span.classList.add("extra");

            wordDiv.appendChild(span);
        }

        wordDiv.classList.remove("wrong");

        if (i < current && typed !== word) {
            wordDiv.classList.add("wrong");
        }
    }

    const wordDiv = wordDivs[current];
    const position = typedWords[current].length;

    if (position < wordDiv.children.length) {
        wordDiv.children[position].classList.add("caret");
    } else {
        wordDiv.lastChild.classList.add("caret-end");
    }

    wordsBox.scrollTop = wordDiv.offsetTop - wordDiv.offsetHeight;
}

function countNewKeys(text) {
    for (let i = previousText.length; i < text.length; i++) {
        const parts = text.substring(0, i + 1).split(" ");
        const index = parts.length - 1;

        totalKeys++;
        keysThisSecond++;

        if (text[i] === " ") {
            if (parts[index - 1] === words[index - 1]) {
                correctKeys++;
            }
        } else {
            const position = parts[index].length - 1;

            if (parts[index][position] === words[index][position]) {
                correctKeys++;
            }
        }
    }
}

function handleInput() {
    if (finished) return;

    const text = input.value;
    const typedWords = text.split(" ");
    const current = typedWords.length - 1;

    if (text.startsWith(" ") || text.includes("  ")) {
        input.value = previousText;
        return;
    }

    while (typedWords.length > words.length - 20) {
        addWords(20);
    }

    if (typedWords[current].length > words[current].length + 8) {
        input.value = previousText;
        return;
    }

    if (timer === null && text.length > 0) {
        timer = setInterval(tick, 1000);
    }

    countNewKeys(text);
    previousText = text;

    updateLetters();

    document.querySelector("#accuracy").textContent = getAccuracy();
}

function tick() {
    timeLeft--;

    speeds.push(keysThisSecond * 12);
    keysThisSecond = 0;

    document.querySelector("#time").textContent = timeLeft;

    const counts = countCharacters();

    document.querySelector("#wpm").textContent = getWPM(
        counts.correct,
        timeLimit - timeLeft
    );

    if (timeLeft <= 0) {
        endTest();
    }
}

function countCharacters() {
    const typedWords = input.value.split(" ");

    let correct = 0;
    let incorrect = 0;
    let extra = 0;

    for (let i = 0; i < typedWords.length; i++) {
        const typed = typedWords[i];
        const word = words[i];

        for (let j = 0; j < typed.length; j++) {
            if (j >= word.length) {
                extra++;
            } else if (typed[j] === word[j]) {
                correct++;
            } else {
                incorrect++;
            }
        }

        if (i < typedWords.length - 1) {
            if (typed === word) {
                correct++;
            } else {
                incorrect++;
            }
        }
    }

    return {
        correct: correct,
        incorrect: incorrect,
        extra: extra
    };
}

function getWPM(characters, seconds) {
    return Math.round((characters / 5) / (seconds / 60));
}

function getAccuracy() {
    if (totalKeys === 0) {
        return 100;
    }

    return Math.round((correctKeys / totalKeys) * 100);
}

function getConsistency() {
    let sum = 0;

    for (let i = 0; i < speeds.length; i++) {
        sum += speeds[i];
    }

    const average = sum / speeds.length;

    if (average === 0) {
        return 0;
    }

    let squares = 0;

    for (let i = 0; i < speeds.length; i++) {
        squares += (speeds[i] - average) * (speeds[i] - average);
    }

    const deviation = Math.sqrt(squares / speeds.length);

    return Math.max(
        0,
        Math.round(100 - (deviation / average) * 100)
    );
}

function endTest() {
    clearInterval(timer);

    finished = true;
    input.disabled = true;

    const counts = countCharacters();

    const net = getWPM(counts.correct, timeLimit);
    const raw = getWPM(
        counts.correct + counts.incorrect + counts.extra,
        timeLimit
    );

    document.querySelector("#wpm").textContent = net;
    document.querySelector("#net").textContent = net;
    document.querySelector("#raw").textContent = raw;

    document.querySelector("#final-accuracy").textContent = getAccuracy() + "%";
    document.querySelector("#consistency").textContent = getConsistency() + "%";

    document.querySelector("#correct").textContent = counts.correct;
    document.querySelector("#incorrect").textContent = counts.incorrect;
    document.querySelector("#extra").textContent = counts.extra;

    resultsBox.hidden = false;

    saveBest(net);
}

function saveBest(score) {
    if (score > Number(localStorage.getItem("bestWPM"))) {
        localStorage.setItem("bestWPM", score);
    }

    showBest();
}

function showBest() {
    document.querySelector("#best").textContent =
        Number(localStorage.getItem("bestWPM"));
}

input.addEventListener("input", handleInput);

input.addEventListener("keydown", function (event) {
    if (event.key.startsWith("Arrow") || event.key === "Home") {
        event.preventDefault();
    }
});

input.addEventListener("paste", function (event) {
    event.preventDefault();
});

input.addEventListener("click", function () {
    input.setSelectionRange(input.value.length, input.value.length);
});

resetButton.addEventListener("click", resetTest);

for (let i = 0; i < modeButtons.length; i++) {
    modeButtons[i].addEventListener("click", function () {
        for (let j = 0; j < modeButtons.length; j++) {
            modeButtons[j].classList.remove("active");
        }

        modeButtons[i].classList.add("active");

        timeLimit = Number(modeButtons[i].dataset.time);

        resetTest();
    });
}

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        event.preventDefault();
        resetTest();

    } else if (
        event.key === "Tab" &&
        (event.target === input || event.target === document.body)
    ) {
        event.preventDefault();
        tabPressed = true;

    } else if (event.key === "Enter" && tabPressed) {
        event.preventDefault();
        tabPressed = false;
        resetTest();

    } else {
        tabPressed = false;
    }
});

showBest();
resetTest();
