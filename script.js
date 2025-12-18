// TinyTimer - simple Pomodoro-style timer with adaptive breaks

// ---- DOM elements ----
const timeDisplay = document.getElementById("timeDisplay");
const modeLabel = document.getElementById("modeLabel");
const subLabel = document.getElementById("subLabel");
const focusCountEl = document.getElementById("focusCount");
const nextBreakLabel = document.getElementById("nextBreakLabel");
const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const resetButton = document.getElementById("resetButton");
const timerCore = document.getElementById("timerCore");
const ringProgress = document.querySelector(".ring-progress");

// ---- Constants ----
const STORAGE_KEY = "tinytimer_state_v1";
const FOCUS_MINUTES = 25;
const BASE_BREAK_MINUTES = 5;
const ADAPT_AFTER_FOCUS = 3; // after 3 focus sessions, increase break slightly

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ---- State ----
let currentMode = "focus"; // "focus" or "break"
let remainingSeconds = FOCUS_MINUTES * 60;
let timerId = null;
let focusSessionsToday = 0;
let adaptiveBreakMinutes = BASE_BREAK_MINUTES;

// ---- Helpers ----
function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function saveState() {
  const payload = {
    date: getTodayKey(),
    focusSessionsToday,
    adaptiveBreakMinutes,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.date === getTodayKey()) {
      focusSessionsToday = parsed.focusSessionsToday || 0;
      adaptiveBreakMinutes = parsed.adaptiveBreakMinutes || BASE_BREAK_MINUTES;
    }
  } catch {
    // ignore invalid storage
  }
}

function updateRing() {
  const totalSeconds =
    currentMode === "focus" ? FOCUS_MINUTES * 60 : adaptiveBreakMinutes * 60;
  const progress = 1 - remainingSeconds / totalSeconds; // 0 -> 1
  const offset = CIRCUMFERENCE * (1 - progress);
  ringProgress.style.strokeDasharray = `${CIRCUMFERENCE}`;
  ringProgress.style.strokeDashoffset = `${offset}`;
}

function updateLabels() {
  timeDisplay.textContent = formatTime(remainingSeconds);
  focusCountEl.textContent = String(focusSessionsToday);
  nextBreakLabel.textContent = `${adaptiveBreakMinutes} min`;

  if (currentMode === "focus") {
    modeLabel.textContent = "Focus";
    timerCore.classList.remove("breathing");
    subLabel.textContent = `Session ${focusSessionsToday + 1} • ${FOCUS_MINUTES} min`;
  } else {
    modeLabel.textContent = "Break";
    timerCore.classList.add("breathing");
    subLabel.textContent = `Rest • ${adaptiveBreakMinutes} min`;
  }
}

// Soft chime using Web Audio API (optional, no external files)
function playChime() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.2);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 1.2);
  } catch {
    // If audio context is blocked, just skip the sound.
  }
}

function switchMode() {
  if (currentMode === "focus") {
    // Completed a focus session
    focusSessionsToday += 1;

    // After every 3 focus sessions, gently increase the break by 1 minute (up to 10 minutes)
    if (focusSessionsToday % ADAPT_AFTER_FOCUS === 0) {
      adaptiveBreakMinutes = Math.min(adaptiveBreakMinutes + 1, 10);
    }

    currentMode = "break";
    remainingSeconds = adaptiveBreakMinutes * 60;
  } else {
    currentMode = "focus";
    remainingSeconds = FOCUS_MINUTES * 60;
  }

  saveState();
  updateLabels();
  updateRing();
  playChime();
}

function stepTimer() {
  if (remainingSeconds > 0) {
    remainingSeconds -= 1;
    updateLabels();
    updateRing();
  } else {
    switchMode();
  }
}

function startTimer() {
  if (timerId !== null) return; // already running
  timerId = setInterval(stepTimer, 1000);
}

function pauseTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function resetTimer() {
  pauseTimer();
  currentMode = "focus";
  remainingSeconds = FOCUS_MINUTES * 60;
  // Do not reset counters or adaptive break, only current cycle
  updateLabels();
  updateRing();
}

// ---- Event listeners ----
startButton.addEventListener("click", startTimer);
pauseButton.addEventListener("click", pauseTimer);
resetButton.addEventListener("click", resetTimer);

// ---- Init ----
loadState();
remainingSeconds = FOCUS_MINUTES * 60;
updateLabels();
updateRing();


