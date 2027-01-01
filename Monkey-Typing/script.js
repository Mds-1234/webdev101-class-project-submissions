const WORD_POOL = [
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "it",
  "for", "not", "on", "with", "as", "you", "do", "at", "this", "but",
  "by", "from", "they", "we", "say", "or", "will", "my", "one", "all",
  "would", "there", "their", "what", "so", "up", "out", "if", "about", "who",
  "get", "which", "go", "me", "when", "make", "can", "like", "time", "no",
  "just", "him", "know", "take", "people", "into", "year", "your", "good", "some",
  "could", "them", "see", "other", "than", "then", "now", "look", "only", "come",
  "its", "over", "think", "also", "back", "after", "use", "two", "how", "our",
  "work", "first", "well", "way", "even", "new", "want", "because", "any", "these",
  "give", "day", "most", "us", "code", "build", "fast", "clean", "focus", "light",
  "write", "read", "small", "great", "world", "still", "place", "found", "right", "under",
  "start", "point", "every", "never", "state", "house", "while", "might", "story", "night",
  "water", "sound", "paper", "music", "river", "plant", "stone", "cloud", "frame", "glass",
  "sharp", "quick", "quiet", "bright", "simple", "modern", "system", "screen", "memory", "random",
  "window", "button", "letter", "second", "minute", "number", "string", "object", "method", "script",
  "design", "layout", "render", "update", "change", "create", "delete", "handle", "target", "return",
  "always", "before", "around", "during", "though", "little", "change", "course", "moment", "future"
];

const PUNCTUATION_MARKS = [".", ",", "!", "?", ";", ":"];

const inputField = document.getElementById("input-field");
const wordsContainer = document.getElementById("words-container");
const wordsViewport = document.getElementById("words-viewport");
const typingArea = document.getElementById("typing-area");
const blurOverlay = document.getElementById("blur-overlay");
const caretEl = document.getElementById("caret");

const liveCounter = document.getElementById("live-counter");
const liveWpm = document.getElementById("live-wpm");
const resetBtn = document.getElementById("reset-btn");
const resultsRestartBtn = document.getElementById("results-restart-btn");

const typingSection = document.getElementById("typing-section");
const resultsSection = document.getElementById("results-section");
const modeTypeBtns = document.querySelectorAll(".mode-type-btn");
const timeOptions = document.getElementById("time-options");
const wordsOptions = document.getElementById("words-options");
const modPunctuationBtn = document.getElementById("mod-punctuation");
const modNumbersBtn = document.getElementById("mod-numbers");

const themeSelect = document.getElementById("theme-select");
const soundToggleBtn = document.getElementById("sound-toggle");
const pbValueEl = document.getElementById("pb-value");

const resWpm = document.getElementById("res-wpm");
const resAcc = document.getElementById("res-acc");
const resRaw = document.getElementById("res-raw");
const resChars = document.getElementById("res-chars");
const resConsistency = document.getElementById("res-consistency");
const resPb = document.getElementById("res-pb");
const resultModeLabel = document.getElementById("result-mode-label");
const newPbTag = document.getElementById("new-pb-tag");

let allLetters = [];
let targetText = "";

let mode = "time";
let timeLimit = 30;
let wordLimit = 25;
let usePunctuation = false;
let useNumbers = false;
let soundEnabled = false;

let timerId = null;
let timeLeft = timeLimit;
let elapsedSeconds = 0;
let startTime = 0;
let testStarted = false;
let testFinished = false;

let totalKeystrokes = 0;
let correctKeystrokes = 0;
let extraChars = 0;
let prevInputLength = 0;
let charsThisSecond = 0;
let wpmSamples = [];

let tabPressed = false;
let tabTimer = null;
let caretIdleTimer = null;
let audioCtx = null;

function getModeKey() {
  const base = mode === "time" ? `time-${timeLimit}` : `words-${wordLimit}`;
  const mods = `${usePunctuation ? "-p" : ""}${useNumbers ? "-n" : ""}`;
  return `typemaster_pb_${base}${mods}`;
}

function loadPersonalBest() {
  const saved = localStorage.getItem(getModeKey());
  return saved ? parseInt(saved, 10) : null;
}

function updatePersonalBestUI() {
  const pb = loadPersonalBest();
  pbValueEl.textContent = pb !== null ? pb : "--";
}

function savePersonalBest(wpm) {
  const currentPb = loadPersonalBest();
  if (currentPb === null || wpm > currentPb) {
    localStorage.setItem(getModeKey(), String(wpm));
    updatePersonalBestUI();
    return true;
  }
  return false;
}

// tiny Web Audio click so we don't need external audio files
function playKeySound(isError) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    if (isError) {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    }
  } catch (err) {
    // ignore if browser blocks audio
  }
}

function generateWords(count) {
  const words = [];
  let prev = "";

  for (let i = 0; i < count; i++) {
    let word = "";

    if (useNumbers && Math.random() < 0.16) {
      word = String(Math.floor(Math.random() * 999) + 1);
    } else {
      do {
        word = WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)];
      } while (word === prev);
      prev = word;
    }

    if (usePunctuation) {
      const startsSentence = i === 0 || (words[i - 1] && /[.!?]$/.test(words[i - 1]));
      if (startsSentence && /^[a-z]/.test(word)) {
        word = word[0].toUpperCase() + word.slice(1);
      }
      if (Math.random() < 0.2 && i < count - 1) {
        const mark = PUNCTUATION_MARKS[Math.floor(Math.random() * PUNCTUATION_MARKS.length)];
        word += mark;
      }
    }

    words.push(word);
  }

  if (usePunctuation && words.length > 0 && !/[.!?]$/.test(words[words.length - 1])) {
    words[words.length - 1] += ".";
  }

  return words.join(" ");
}

function renderText() {
  const count = mode === "words" ? wordLimit : Math.max(85, timeLimit * 2);
  targetText = generateWords(count);

  wordsContainer.innerHTML = "";
  wordsContainer.appendChild(caretEl);
  wordsContainer.style.transform = "translateY(0px)";

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < targetText.length; i++) {
    const span = document.createElement("span");
    span.className = "letter";
    span.textContent = targetText[i];
    fragment.appendChild(span);
  }
  wordsContainer.appendChild(fragment);

  // re-select allLetters after creating the new spans
  allLetters = document.querySelectorAll(".letter");

  if (allLetters.length > 0) {
    allLetters[0].classList.add("current");
  }

  requestAnimationFrame(moveCaret);
}

function moveCaret() {
  if (allLetters.length === 0) return;

  const idx = inputField.value.length;
  let targetEl = null;
  let atEnd = false;

  if (idx < allLetters.length) {
    targetEl = allLetters[idx];
  } else {
    targetEl = allLetters[allLetters.length - 1];
    atEnd = true;
  }

  if (!targetEl) return;

  const left = atEnd ? targetEl.offsetLeft + targetEl.offsetWidth : targetEl.offsetLeft;
  const top = targetEl.offsetTop;

  caretEl.style.left = `${left}px`;
  caretEl.style.top = `${top + 6}px`;

  // keep the active line inside the 3-line viewport
  const lineHeight = parseFloat(getComputedStyle(wordsContainer).lineHeight) || 44;
  if (top >= lineHeight * 1.5) {
    const scrollOffset = top - lineHeight;
    wordsContainer.style.transform = `translateY(-${scrollOffset}px)`;
  } else {
    wordsContainer.style.transform = "translateY(0px)";
  }
}

function pauseCaretBlink() {
  caretEl.classList.add("typing");
  clearTimeout(caretIdleTimer);
  caretIdleTimer = setTimeout(() => {
    caretEl.classList.remove("typing");
  }, 450);
}

function updateLiveCounter() {
  if (mode === "time") {
    liveCounter.textContent = timeLeft;
  } else {
    const typed = inputField.value.trim();
    const typedWords = typed === "" ? 0 : typed.split(/\s+/).length;
    const shown = Math.min(typedWords, wordLimit);
    liveCounter.textContent = `${shown}/${wordLimit}`;
  }
}

function startTimer() {
  if (testStarted) return;
  testStarted = true;
  startTime = Date.now();
  liveWpm.classList.remove("opacity-0");

  timerId = setInterval(() => {
    elapsedSeconds++;

    const instantWpm = (charsThisSecond / 5) * 60;
    wpmSamples.push(instantWpm);
    charsThisSecond = 0;

    const correctSoFar = wordsContainer.querySelectorAll(".letter.correct").length;
    const currentWpm = Math.round((correctSoFar / 5) / (elapsedSeconds / 60));
    liveWpm.textContent = `${currentWpm} wpm`;

    if (mode === "time") {
      timeLeft--;
      updateLiveCounter();
      if (timeLeft <= 0) {
        finishTest();
      }
    }
  }, 1000);
}

function updateLetterDetails(input) {
  if (testFinished) return;

  // prevent out-of-bounds TypeError when input exceeds allLetters length
  if (input.length > allLetters.length) {
    extraChars += input.length - allLetters.length;
    inputField.value = input.slice(0, allLetters.length);
    input = inputField.value;
    playKeySound(true);
  }

  // guard against previousLetterIndex being -1 when input is cleared
  const previousLetterIndex = input.length - 1;

  if (input.length > prevInputLength && previousLetterIndex >= 0) {
    const addedChar = input[previousLetterIndex];
    const expectedChar = allLetters[previousLetterIndex].textContent;
    totalKeystrokes++;
    charsThisSecond++;

    if (addedChar === expectedChar) {
      correctKeystrokes++;
      playKeySound(false);
    } else {
      playKeySound(true);
    }
  } else if (input.length < prevInputLength) {
    playKeySound(false);
  }

  prevInputLength = input.length;

  // re-evaluate all letters so Backspace cleanly strips .correct / .incorrect / .current
  for (let i = 0; i < allLetters.length; i++) {
    const letterEl = allLetters[i];
    letterEl.classList.remove("correct", "incorrect", "current");

    if (i < input.length) {
      if (input[i] === letterEl.textContent) {
        letterEl.classList.add("correct");
      } else {
        letterEl.classList.add("incorrect");
      }
    } else if (i === input.length) {
      letterEl.classList.add("current");
    }
  }

  if (mode === "words") {
    updateLiveCounter();
  }

  pauseCaretBlink();
  moveCaret();

  if (input.length === allLetters.length) {
    finishTest();
  }
}

function calcConsistency(samples) {
  if (samples.length < 2) return 100;
  const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
  if (mean === 0) return 0;

  const variance = samples.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / samples.length;
  const stdDev = Math.sqrt(variance);
  const score = Math.round(100 - (stdDev / mean) * 100);
  return Math.max(0, Math.min(100, score));
}

function finishTest() {
  if (testFinished) return;
  testFinished = true;
  clearInterval(timerId);
  timerId = null;

  const secondsUsed = mode === "time"
    ? Math.max(elapsedSeconds, 1)
    : Math.max((Date.now() - startTime) / 1000, 0.5);
  const minutes = secondsUsed / 60;

  const correctCount = wordsContainer.querySelectorAll(".letter.correct").length;
  const incorrectCount = wordsContainer.querySelectorAll(".letter.incorrect").length;

  const netWpm = Math.max(0, Math.round((correctCount / 5) / minutes));
  const rawWpm = Math.max(netWpm, Math.round((totalKeystrokes / 5) / minutes));
  const accuracy = totalKeystrokes > 0
    ? Math.round((correctKeystrokes / totalKeystrokes) * 100)
    : 0;
  const consistency = calcConsistency(wpmSamples);

  const isNewPb = netWpm > 0 && savePersonalBest(netWpm);
  const bestWpm = loadPersonalBest();

  resWpm.textContent = netWpm;
  resAcc.textContent = `${accuracy}%`;
  resRaw.textContent = rawWpm;
  resChars.textContent = `${correctCount}/${incorrectCount}/${extraChars}`;
  resConsistency.textContent = `${consistency}%`;
  resPb.textContent = bestWpm !== null ? `${bestWpm} wpm` : "-- wpm";

  const modeText = mode === "time" ? `time ${timeLimit}s` : `words ${wordLimit}`;
  const modList = [];
  if (usePunctuation) modList.push("punctuation");
  if (useNumbers) modList.push("numbers");
  resultModeLabel.textContent = modList.length ? `${modeText} · ${modList.join(" + ")}` : modeText;

  newPbTag.classList.toggle("hidden", !isNewPb);

  typingSection.classList.add("hidden");
  resultsSection.classList.remove("hidden");
  inputField.blur();
}

function resetTest() {
  clearInterval(timerId);
  timerId = null;

  testStarted = false;
  testFinished = false;
  timeLeft = timeLimit;
  elapsedSeconds = 0;
  startTime = 0;
  totalKeystrokes = 0;
  correctKeystrokes = 0;
  extraChars = 0;
  prevInputLength = 0;
  charsThisSecond = 0;
  wpmSamples = [];

  inputField.value = "";
  liveWpm.textContent = "0 wpm";
  liveWpm.classList.add("opacity-0");

  resultsSection.classList.add("hidden");
  typingSection.classList.remove("hidden");

  renderText();
  updateLiveCounter();
  updatePersonalBestUI();
  inputField.focus();
}

function applyTheme(themeName) {
  document.documentElement.setAttribute("data-theme", themeName);
  themeSelect.value = themeName;
  localStorage.setItem("typemaster_theme", themeName);
}

function updateSoundUI() {
  soundToggleBtn.textContent = soundEnabled ? "sound: on" : "sound: off";
  soundToggleBtn.classList.toggle("accent-text", soundEnabled);
}

function initListeners() {
  inputField.addEventListener("input", () => {
    if (testFinished) return;
    if (!testStarted && inputField.value.length > 0) {
      startTimer();
    }
    updateLetterDetails(inputField.value);
  });

  inputField.addEventListener("focus", () => {
    typingArea.classList.add("is-focused");
    typingArea.classList.remove("is-blurred");
    blurOverlay.classList.add("hidden");
    blurOverlay.classList.remove("flex");
  });

  inputField.addEventListener("blur", () => {
    typingArea.classList.remove("is-focused");
    if (!testFinished) {
      typingArea.classList.add("is-blurred");
      blurOverlay.classList.remove("hidden");
      blurOverlay.classList.add("flex");
    }
  });

  typingArea.addEventListener("click", () => {
    if (!testFinished) {
      inputField.focus();
    }
  });

  resetBtn.addEventListener("click", resetTest);
  resultsRestartBtn.addEventListener("click", resetTest);

  // global keyboard shortcuts: Esc and Tab + Enter
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      resetTest();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      tabPressed = true;
      clearTimeout(tabTimer);
      tabTimer = setTimeout(() => {
        tabPressed = false;
      }, 900);
      return;
    }

    if (e.key === "Enter" && tabPressed) {
      e.preventDefault();
      tabPressed = false;
      resetTest();
      return;
    }

    if (e.key !== "Shift" && e.key !== "Control" && e.key !== "Alt" && e.key !== "Meta") {
      tabPressed = false;
    }

    // auto-focus input if user starts typing while blurred
    if (
      !testFinished &&
      document.activeElement !== inputField &&
      document.activeElement !== themeSelect &&
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      inputField.focus();
    }
  });

  modeTypeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      modeTypeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      timeOptions.classList.toggle("hidden", mode !== "time");
      timeOptions.classList.toggle("flex", mode === "time");
      wordsOptions.classList.toggle("hidden", mode !== "words");
      wordsOptions.classList.toggle("flex", mode === "words");
      resetTest();
    });
  });

  timeOptions.querySelectorAll(".submode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      timeLimit = parseInt(btn.dataset.value, 10);
      timeOptions.querySelectorAll(".submode-btn").forEach((b) => b.classList.toggle("active", b === btn));
      resetTest();
    });
  });

  wordsOptions.querySelectorAll(".submode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      wordLimit = parseInt(btn.dataset.value, 10);
      wordsOptions.querySelectorAll(".submode-btn").forEach((b) => b.classList.toggle("active", b === btn));
      resetTest();
    });
  });

  modPunctuationBtn.addEventListener("click", () => {
    usePunctuation = !usePunctuation;
    modPunctuationBtn.classList.toggle("active", usePunctuation);
    resetTest();
  });

  modNumbersBtn.addEventListener("click", () => {
    useNumbers = !useNumbers;
    modNumbersBtn.classList.toggle("active", useNumbers);
    resetTest();
  });

  themeSelect.addEventListener("change", (e) => {
    applyTheme(e.target.value);
    if (!testFinished) inputField.focus();
  });

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem("typemaster_sound", soundEnabled ? "on" : "off");
    updateSoundUI();
    if (soundEnabled) playKeySound(false);
    if (!testFinished) inputField.focus();
  });

  window.addEventListener("resize", moveCaret);
}

document.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("typemaster_theme") || "serika-dark";
  applyTheme(savedTheme);

  soundEnabled = localStorage.getItem("typemaster_sound") === "on";
  updateSoundUI();

  initListeners();
  resetTest();
});
