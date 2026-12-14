import {
  beginGame,
  continueStory,
  performInteraction,
  getCurrentTime,
  getScene,
  getScenario,
  replayAtScene,
  SCENARIOS,
  selectChoice,
  selectHotspot,
  validateStory,
  validateAllScenarios,
} from "./js/engine.js";
import {
  renderCast,
  renderClearRunsConfirm,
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
const validationErrors = Object.values(validateAllScenarios()).flat();
let game = null;
let selectedMode = "day";
let selectedScenarioId = "day-one-classroom";
let paused = false;
let overlayKind = null;
let settingsReturn = "title";
let preferences = loadPreferences();
let audioContext = null;
const savedRunIds = new Set();

function getSavedRuns() {
  try { return JSON.parse(localStorage.getItem("classroom-v04-runs") || "[]"); }
  catch { return []; }
}

function saveRuns(runs) {
  try { localStorage.setItem("classroom-v04-runs", JSON.stringify(runs.slice(0, 30))); return true; }
  catch { return false; }
}

function renderCurrentGame() {
  if (!game) return;
  renderGame(app, game);
  if (!game.ended || savedRunIds.has(game.runId)) return;
  const scenario = getScenario(game);
  const runs = getSavedRuns();
  const previous = runs.find((run) => run.scenarioId === scenario.id);
  const decisions = game.history.filter((event) => event.type === "choice").map((event) => ({ sceneId: event.sceneId, choice: event.choice, result: event.result }));
  const record = {
    runId: game.runId,
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    mode: scenario.mode,
    finishedAt: getCurrentTime(game),
    playCount: (previous?.playCount || 0) + 1,
    decisions,
    history: game.history.map(({ sceneId, scene, type, choice, result, time }) => ({ sceneId, scene, type, choice, result, time })),
    flags: { ...game.flags },
  };
  game.previousRun = previous || null;
  runs.unshift(record);
  saveRuns(runs);
  savedRunIds.add(game.runId);
  renderJournal(app, game);
}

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

function confirmClearRuns() {
  if (!getSavedRuns().length) {
    overlayKind = "clear-runs-empty";
    overlayRoot.innerHTML = `<div class="veil" role="dialog" aria-modal="true"><div class="pause-panel"><h2>저장된 기록이 없습니다</h2><p>완료한 플레이가 생기면 이 기기에 기록이 저장됩니다.</p><div class="pause-buttons"><button data-action="cancelClearRuns">닫기</button></div></div></div>`;
    return;
  }
  overlayKind = "clear-runs-confirm";
  renderClearRunsConfirm(overlayRoot);
}

function clearSavedRuns() {
  saveRuns([]);
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("classroom-v04-note-") || key === "classroom-v03-reflection") localStorage.removeItem(key);
    }
  } catch { /* 기록 저장소를 사용할 수 없어도 나머지 게임 기능은 유지됩니다. */ }
  if (game && overlayKind === "clear-runs-confirm") {
    overlayKind = "settings";
    renderSettings(overlayRoot, preferences);
  } else {
    clearOverlay();
    renderTitle(app, getSavedRuns());
  }
}

function handleAdvance() {
  if (!game || paused) return;
  const beforeTime = getCurrentTime(game);
  const result = continueStory(game);
  if (!result.ok && result.reason) game.lastReaction = { focus: "teacher", text: result.reason, thought: "다른 행동을 선택하거나 교실을 더 살펴보세요." };
  renderCurrentGame();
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
  const scenario = getScenario(selectedScenarioId);
  selectedMode = scenario.mode;
  game = beginGame(selectedMode, selectedScenarioId);
  game.previousRun = getSavedRuns().find((run) => run.scenarioId === selectedScenarioId) || null;
  try { game.journalNote = localStorage.getItem(`classroom-v04-note-${selectedScenarioId}`) || localStorage.getItem("classroom-v03-reflection") || ""; } catch { game.journalNote = ""; }
  renderCurrentGame();
}

function goHome() {
  paused = false;
  game = null;
  clearOverlay();
  renderTitle(app, getSavedRuns());
}

function onMainAction(action) {
  switch (action) {
    case "guide": showGuide(); break;
    case "settings": showSettings(); break;
    case "home": goHome(); break;
    case "selection": renderSelection(app, selectedMode, selectedScenarioId, getSavedRuns()); break;
    case "cast": renderCast(app, selectedScenarioId); break;
    case "start": resetAndStart(); break;
    case "pause": showPause(); break;
    case "advance": handleAdvance(); playSfx("advance"); break;
    case "skipText": revealDialogueText(); break;
    case "fullscreen": toggleFullscreen(); break;
    case "replay": resetAndStart(); break;
    case "print": window.print(); break;
    case "clearRuns": confirmClearRuns(); break;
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
    selectedScenarioId = SCENARIOS.find((scenario) => scenario.mode === selectedMode)?.id || "day-one-classroom";
    renderSelection(app, selectedMode, selectedScenarioId, getSavedRuns());
    return;
  }
  const scenarioButton = event.target.closest("[data-scenario]");
  if (scenarioButton) {
    selectedScenarioId = scenarioButton.dataset.scenario;
    selectedMode = getScenario(selectedScenarioId).mode;
    renderSelection(app, selectedMode, selectedScenarioId, getSavedRuns());
    return;
  }
  if (paused) return;

  const hotspot = event.target.closest("[data-hotspot]");
  if (hotspot && game) {
    const scene = getScene(game);
    try { localStorage.setItem(scene?.investigation ? "classroom-v04-lab-intro" : "classroom-v03-explore-intro", "seen"); } catch { /* 저장 기능이 없어도 상호작용은 가능합니다. */ }
    selectHotspot(game, hotspot.dataset.hotspot);
    renderCurrentGame();
    return;
  }
  const interaction = event.target.closest("[data-interaction]");
  if (interaction && game) {
    performInteraction(game, interaction.dataset.interaction);
    playSfx("choice");
    renderCurrentGame();
    return;
  }
  const choice = event.target.closest("[data-choice]");
  if (choice && game) {
    selectChoice(game, choice.dataset.choice);
    playSfx("choice");
    renderCurrentGame();
    return;
  }
  const replay = event.target.closest("[data-replay-scene]");
  if (replay && game) {
    const result = replayAtScene(game, replay.dataset.replayScene);
    if (result.ok) { game = result.state; renderCurrentGame(); }
    return;
  }
  const control = event.target.closest("[data-action]");
  if (control) onMainAction(control.dataset.action);
});

overlayRoot.addEventListener("click", (event) => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  switch (control.dataset.action) {
    case "resume": paused = false; clearOverlay(); if (game) renderCurrentGame(); break;
    case "restart": resetAndStart(); break;
    case "home": goHome(); break;
    case "closeOverlay":
      if (overlayKind === "settings" && settingsReturn === "pause") { overlayKind = "pause"; renderPause(overlayRoot); }
      else clearOverlay();
      break;
    case "settings": showSettings(); break;
    case "fullscreen": toggleFullscreen(); break;
    case "continueTransition": paused = false; clearOverlay(); renderCurrentGame(); playSfx("advance"); break;
    case "clearRuns": confirmClearRuns(); break;
    case "confirmClearRuns": clearSavedRuns(); break;
    case "cancelClearRuns": clearOverlay(); break;
  }
});

  app.addEventListener("input", (event) => {
  if (event.target.matches("[data-journal-note]") && game) {
    game.journalNote = event.target.value;
    try { localStorage.setItem(`classroom-v04-note-${game.scenarioId}`, game.journalNote); } catch { /* 저장이 막혀도 현재 화면에는 남습니다. */ }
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
    renderCurrentGame();
  } else if (game.phase === "reaction" && event.key === "Enter") {
    if (isTypingDialogue()) { revealDialogueText(); return; }
    handleAdvance();
  }
});

savePreferences();

if (validationErrors.length) {
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><h1 class="journal-title">이야기 연결을 확인해 주세요</h1><p>${validationErrors.map((error) => `<br>${error}`).join("")}</p></article></section>`;
} else {
  renderTitle(app, getSavedRuns());
}
