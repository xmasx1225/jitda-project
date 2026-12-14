import {
  beginGame,
  continueStory,
  performInteraction,
  getCurrentTime,
  getScene,
  selectChoice,
  selectHotspot,
  validateStory,
} from "./js/engine.js";
import {
  renderCast,
  renderGame,
  renderGuide,
  renderJournal,
  renderPause,
  renderSettings,
  renderSelection,
  renderTitle,
  renderTimeTransition,
  revealDialogueText,
  isTypingDialogue,
} from "./js/ui.js";

const app = document.querySelector("#app");
const overlayRoot = document.querySelector("#overlayRoot");
const validationErrors = validateStory();
let game = null;
let selectedMode = "day";
let paused = false;
let overlayKind = null;
let settingsReturn = "title";
let preferences = loadPreferences();
let audioContext = null;

function loadPreferences() {
  try {
    return { sound: false, volume: 25, reduceMotion: false, ...JSON.parse(localStorage.getItem("classroom-v03-settings") || "{}") };
  } catch { return { sound: false, volume: 25, reduceMotion: false }; }
}

function savePreferences() {
  localStorage.setItem("classroom-v03-settings", JSON.stringify(preferences));
  document.body.classList.toggle("reduce-motion", preferences.reduceMotion);
}

function playSfx(kind = "select") {
  if (!preferences.sound || preferences.volume <= 0) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.value = kind === "advance" ? 620 : kind === "choice" ? 480 : 700;
    gain.gain.setValueAtTime(Math.max(.001, preferences.volume / 1000), now);
    gain.gain.exponentialRampToValueAtTime(.001, now + (kind === "advance" ? .16 : .09));
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + .17);
  } catch { /* 음향 장치를 사용할 수 없어도 플레이는 계속됩니다. */ }
}

function showSettings() {
  settingsReturn = overlayKind || (game ? "pause" : "title");
  overlayKind = "settings";
  renderSettings(overlayRoot, preferences);
}

function handleAdvance() {
  if (!game || paused) return;
  const beforeTime = getCurrentTime(game);
  const result = continueStory(game);
  if (!result.ok && result.reason) game.lastReaction = { focus: "teacher", text: result.reason, thought: "다른 행동을 선택하거나 교실을 더 살펴보세요." };
  renderGame(app, game);
  const nextScene = getScene(game);
  const before = toMinutes(beforeTime);
  const after = toMinutes(getCurrentTime(game));
  if (result.ok && nextScene?.timeJumpLabel && before !== null && after !== null && after - before >= 180) {
    paused = true;
    overlayKind = "transition";
    renderTimeTransition(overlayRoot, nextScene.timeJumpLabel, getCurrentTime(game), nextScene.background);
  }
}

function toMinutes(label) {
  const match = label?.match(/(오전|오후)\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  let hour = Number(match[2]);
  if (match[1] === "오후" && hour < 12) hour += 12;
  if (match[1] === "오전" && hour === 12) hour = 0;
  return hour * 60 + Number(match[3]);
}

function showGuide() {
  overlayKind = "guide";
  renderGuide(overlayRoot);
}

function showPause() {
  if (!game || game.ended) return;
  revealDialogueText();
  game.noTypewriterOnce = true;
  paused = true;
  overlayKind = "pause";
  renderPause(overlayRoot);
}

function clearOverlay() {
  overlayRoot.innerHTML = "";
  overlayKind = null;
}

function resetAndStart() {
  paused = false;
  clearOverlay();
  game = beginGame(selectedMode);
  try { game.journalNote = localStorage.getItem("classroom-v03-reflection") || ""; } catch { game.journalNote = ""; }
  renderGame(app, game);
}

function goHome() {
  paused = false;
  game = null;
  clearOverlay();
  renderTitle(app);
}

function onMainAction(action) {
  switch (action) {
    case "guide": showGuide(); break;
    case "settings": showSettings(); break;
    case "home": goHome(); break;
    case "selection": renderSelection(app, selectedMode); break;
    case "cast": renderCast(app); break;
    case "start": resetAndStart(); break;
    case "pause": showPause(); break;
    case "advance": handleAdvance(); playSfx("advance"); break;
    case "skipText": revealDialogueText(); break;
    case "fullscreen": toggleFullscreen(); break;
    case "replay": resetAndStart(); break;
    case "print": window.print(); break;
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

app.addEventListener("click", (event) => {
  const modeButton = event.target.closest("[data-mode]");
  if (modeButton) {
    selectedMode = modeButton.dataset.mode;
    renderSelection(app, selectedMode);
    return;
  }
  if (paused) return;

  const hotspot = event.target.closest("[data-hotspot]");
  if (hotspot && game) {
    try { localStorage.setItem("classroom-v03-explore-intro", "seen"); } catch { /* 저장 기능이 없어도 상호작용은 가능합니다. */ }
    selectHotspot(game, hotspot.dataset.hotspot);
    renderGame(app, game);
    return;
  }
  const interaction = event.target.closest("[data-interaction]");
  if (interaction && game) {
    performInteraction(game, interaction.dataset.interaction);
    playSfx("choice");
    renderGame(app, game);
    return;
  }
  const choice = event.target.closest("[data-choice]");
  if (choice && game) {
    selectChoice(game, choice.dataset.choice);
    playSfx("choice");
    renderGame(app, game);
    return;
  }
  const control = event.target.closest("[data-action]");
  if (control) onMainAction(control.dataset.action);
});

overlayRoot.addEventListener("click", (event) => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  switch (control.dataset.action) {
    case "resume": paused = false; clearOverlay(); if (game) renderGame(app, game); break;
    case "restart": resetAndStart(); break;
    case "home": goHome(); break;
    case "closeOverlay":
      if (overlayKind === "settings" && settingsReturn === "pause") { overlayKind = "pause"; renderPause(overlayRoot); }
      else clearOverlay();
      break;
    case "settings": showSettings(); break;
    case "fullscreen": toggleFullscreen(); break;
    case "continueTransition": paused = false; clearOverlay(); renderGame(app, game); playSfx("advance"); break;
  }
});

app.addEventListener("input", (event) => {
  if (event.target.matches("[data-journal-note]") && game) {
    game.journalNote = event.target.value;
    try { localStorage.setItem("classroom-v03-reflection", game.journalNote); } catch { /* 저장이 막혀도 현재 화면에는 남습니다. */ }
  }
});

overlayRoot.addEventListener("input", (event) => {
  const setting = event.target.dataset.setting;
  if (!setting) return;
  preferences[setting] = event.target.type === "checkbox" ? event.target.checked : Number(event.target.value);
  savePreferences();
  if (setting === "sound" && preferences.sound) playSfx("select");
});

document.addEventListener("keydown", (event) => {
  if (overlayKind && event.key === "Escape") {
    if (overlayKind === "settings" && settingsReturn === "pause") { overlayKind = "pause"; paused = true; renderPause(overlayRoot); }
    else { overlayKind = null; paused = false; overlayRoot.innerHTML = ""; }
    return;
  }
  if (paused || overlayKind) return;
  if (event.key === "Escape" && game) { showPause(); return; }
  if (!game || game.ended) return;
  if (game.phase === "choice" && !game.lastReaction && ["1", "2", "3"].includes(event.key)) {
    const scene = document.querySelectorAll("[data-choice]")[Number(event.key) - 1];
    if (scene) selectChoice(game, scene.dataset.choice);
    renderGame(app, game);
  } else if (game.phase === "reaction" && event.key === "Enter") {
    if (isTypingDialogue()) { revealDialogueText(); return; }
    handleAdvance();
  }
});

savePreferences();

if (validationErrors.length) {
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><h1 class="journal-title">이야기 연결을 확인해 주세요</h1><p>${validationErrors.map((error) => `<br>${error}`).join("")}</p></article></section>`;
} else {
  renderTitle(app);
}
