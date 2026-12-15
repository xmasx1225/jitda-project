import {
  beginGame,
  continueStory,
  performInteraction,
  getCurrentTime,
  getScene,
  getScenario,
  replayAtScene,
  SCENARIOS,
  registerScenario,
  returnToExplore,
  unregisterCustomScenario,
  selectChoice,
  selectHotspot,
  validateAllScenarios,
} from "./js/engine.js";
import {
  renderCast,
  renderClearRunsConfirm,
  renderCustomDeleteConfirm,
  renderCustomBuilder,
  renderCustomPreview,
  renderCustomVault,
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
import { DEFAULT_CUSTOM_FORM, generateCustomScenario, ISSUE_OPTIONS, validateCustomScenario } from "./js/custom-scenario.js";
import { renderLabNotebook, saveInitialAssessment, saveHypotheses, saveResponsePlan } from "./js/lab-case.js";
import { renderDayNotebook } from "./js/day-sim.js";

const app = document.querySelector("#app");
const overlayRoot = document.querySelector("#overlayRoot");
let validationErrors = [];
let game = null;
let selectedMode = "all";
let selectedScenarioId = "group-project-rehearsal";
let customForm = { ...DEFAULT_CUSTOM_FORM, situations: [...DEFAULT_CUSTOM_FORM.situations] };
let customVariant = 0;
let customPreview = null;
let customPreviewSaved = false;
let customPreviewSaveError = false;
let customBuilderErrors = [];
let pendingDeleteScenario = null;
let pendingRenameScenario = null;
let situationsTouched = false;
let paused = false;
let overlayKind = null;
let settingsReturn = "title";
let preferences = loadPreferences();
let audioContext = null;
const savedRunIds = new Set();
const completedRuns = new Set();
const lastSessionRuns = new Map();
let customLibrary = [];

function getSavedRuns() {
  try {
    const runs = JSON.parse(localStorage.getItem("classroom-v04-runs") || "[]");
    return Array.isArray(runs) ? runs.filter((run) => run && typeof run.scenarioId === "string" && typeof run.runId === "string") : [];
  }
  catch { return []; }
}

function getSelectionRuns() {
  const byScenario = new Map(getSavedRuns().map((run) => [run.scenarioId, run]));
  for (const [scenarioId, run] of lastSessionRuns) byScenario.set(scenarioId, run);
  return [...byScenario.values()];
}

function saveRuns(runs) {
  try { localStorage.setItem("classroom-v04-runs", JSON.stringify(runs.slice(0, 30))); return true; }
  catch { return false; }
}

function getSavedNoteCount() {
  try { return Object.keys(localStorage).filter((key) => key.startsWith("classroom-v05-note-") || key.startsWith("classroom-v04-note-") || key === "classroom-v03-reflection").length; }
  catch { return 0; }
}

function readCustomLibrary() {
  try {
    const value = JSON.parse(localStorage.getItem("classroom-v05-custom-scenarios") || "[]");
    return Array.isArray(value) ? value.filter((item) => item?.scenario && item?.config) : [];
  } catch { return []; }
}

function persistCustomLibrary(library) {
  try {
    localStorage.setItem("classroom-v05-custom-scenarios", JSON.stringify(library.slice(0, 30)));
    customLibrary = library.slice(0, 30);
    return true;
  } catch {
    return false;
  }
}

function restoreCustomLibrary() {
  customLibrary = [];
  for (const entry of readCustomLibrary()) {
    if (validateCustomScenario(entry.scenario).length) continue;
    const result = registerScenario(entry.scenario);
    if (result.ok) customLibrary.push(entry);
  }
}

function renderCurrentGame() {
  if (!game) return;
  renderGame(app, game);
  if (!game.ended || completedRuns.has(game.runId)) return;
  const scenario = getScenario(game);
  const runs = getSavedRuns();
  const previous = lastSessionRuns.get(scenario.id) || runs.find((run) => run.scenarioId === scenario.id);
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
    ...(game.classroomDynamics ? { dynamics: { seed: game.classroomDynamics.seed, log: structuredClone(game.classroomDynamics.log), events: [...game.classroomDynamics.seenEvents] } } : {}),
    ...(game.labCase ? { questions: game.history.filter((event) => event.type === "interaction" && event.sceneId === "case.open").map(({ choice, result, time }) => ({ question: choice, result, time })), labCase: structuredClone(game.labCase) } : {}),
  };
  game.previousRun = previous || null;
  if (preferences.saveRuns) {
    const saved = saveRuns([record, ...runs]);
    game.runSaved = saved;
    game.runSaveMessage = saved ? "이 플레이 기록을 이 기기에 저장했습니다." : "브라우저 저장 공간을 사용할 수 없어 플레이 기록을 저장하지 못했습니다.";
    if (saved) lastSessionRuns.set(scenario.id, record);
  } else {
    game.runSaved = false;
    game.runSaveMessage = "플레이 기록 저장이 꺼져 있어 이번 기록은 보관하지 않았습니다.";
    lastSessionRuns.set(scenario.id, record);
  }
  completedRuns.add(game.runId);
  renderJournal(app, game);
}

function readCustomForm() {
  const field = (name) => app.querySelector(`[name="${name}"]`);
  const value = (name, fallback) => field(name)?.value ?? fallback;
  customForm = {
    ...customForm,
    schoolLevel: value("schoolLevel", customForm.schoolLevel),
    grade: value("grade", customForm.grade),
    subject: value("subject", customForm.subject),
    title: value("title", customForm.title),
    topic: value("topic", customForm.topic),
    objective: value("objective", customForm.objective),
    duration: value("duration", customForm.duration),
    activity: value("activity", customForm.activity),
    situations: [...app.querySelectorAll('[name="situations"]:checked')].map((input) => input.value),
    context: value("context", customForm.context),
  };
  if (!customForm.situations.length && !situationsTouched) customForm.situations = [...DEFAULT_CUSTOM_FORM.situations];
  return customForm;
}

function openCustomBuilder(form = customForm, errors = []) {
  if (customPreview && !customPreviewSaved) unregisterCustomScenario(customPreview.id);
  customForm = { ...form, situations: [...(form.situations || [])] };
  customBuilderErrors = errors;
  situationsTouched = false;
  customPreview = null;
  renderCustomBuilder(app, customForm, customBuilderErrors);
}

function generateCustomPreview() {
  const config = readCustomForm();
  if (!config.situations.length) {
    customBuilderErrors = ["경험하고 싶은 상황을 하나 이상 선택해 주세요."];
    renderCustomBuilder(app, config, customBuilderErrors);
    return;
  }
  if (config.situations.length > 2) {
    customBuilderErrors = ["한 번의 플레이에서는 상황을 최대 2개까지 선택할 수 있습니다."];
    renderCustomBuilder(app, config, customBuilderErrors);
    return;
  }
  if (customPreview && !customPreviewSaved) unregisterCustomScenario(customPreview.id);
  const generated = generateCustomScenario(config, customVariant++);
  const validationErrors = validateCustomScenario(generated.scenario);
  if (validationErrors.length) {
    customBuilderErrors = validationErrors;
    renderCustomBuilder(app, config, validationErrors);
    return;
  }
  const registered = registerScenario(generated.scenario);
  if (!registered.ok) {
    customBuilderErrors = registered.errors;
    renderCustomBuilder(app, config, registered.errors);
    return;
  }
  customPreview = generated.scenario;
  customForm = generated.config;
  customPreviewSaved = false;
  customPreviewSaveError = false;
  selectedScenarioId = generated.scenario.id;
  selectedMode = "custom";
  renderCustomPreview(app, customPreview, false, false);
}

function saveCustomPreview() {
  if (!customPreview) return;
  const existing = customLibrary.filter((entry) => entry.scenario.id !== customPreview.id);
  if (existing.length >= 30) {
    customPreviewSaveError = true;
    renderCustomPreview(app, customPreview, false, true);
    return;
  }
  const entry = { scenario: customPreview, config: customForm, savedAt: new Date().toLocaleDateString("ko-KR") };
  const saved = persistCustomLibrary([entry, ...existing]);
  customPreviewSaved = saved;
  customPreviewSaveError = !saved;
  renderCustomPreview(app, customPreview, saved, !saved);
}

function loadCustomFormFromConfig(config) {
  if (customPreview && !customPreviewSaved) unregisterCustomScenario(customPreview.id);
  customForm = {
    schoolLevel: config.schoolLevel || "초등학교",
    grade: config.grade || "5",
    subject: config.subject || "사회",
    title: config.title || "",
    topic: config.topic || "",
    objective: config.objective || "",
    duration: String(config.duration || 40),
    activity: config.activity || "group",
    situations: [...(config.situations || [])],
    context: config.context || "",
  };
  customPreview = null;
  customPreviewSaved = false;
  selectedMode = "custom";
  renderCustomBuilder(app, customForm, []);
}

function deleteCustomScenario(scenarioId) {
  const entry = customLibrary.find((item) => item.scenario.id === scenarioId);
  if (!entry) return;
  const nextLibrary = customLibrary.filter((item) => item.scenario.id !== scenarioId);
  const nextRuns = getSavedRuns().filter((run) => run.scenarioId !== scenarioId);
  const runsSaved = saveRuns(nextRuns);
  const librarySaved = persistCustomLibrary(nextLibrary);
  if (!librarySaved) {
    clearOverlay();
    renderCustomVault(app, customLibrary);
    app.insertAdjacentHTML("afterbegin", `<p class="save-error">브라우저 저장 공간이 제한되어 시나리오를 삭제하지 못했습니다.</p>`);
    return;
  }
  unregisterCustomScenario(scenarioId);
  lastSessionRuns.delete(scenarioId);
  let noteRemoved = true;
  try { localStorage.removeItem(`classroom-v05-note-${scenarioId}`); } catch { noteRemoved = false; }
  overlayRoot.innerHTML = "";
  overlayKind = null;
  renderCustomVault(app, customLibrary);
  if (!runsSaved || !noteRemoved) app.insertAdjacentHTML("afterbegin", `<p class="save-error">일부 기록이나 메모를 삭제하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.</p>`);
}

function renameCustomScenario(scenarioId) {
  const entry = customLibrary.find((item) => item.scenario.id === scenarioId);
  const input = overlayRoot.querySelector("[data-rename-custom-title]");
  const title = String(input?.value || "").replace(/[<>]/g, "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 50);
  if (!entry || !title) {
    const note = overlayRoot.querySelector(".rename-error");
    if (note) note.textContent = "제목을 한 글자 이상 입력해 주세요.";
    else overlayRoot.querySelector(".pause-panel")?.insertAdjacentHTML("beforeend", `<p class="rename-error">제목을 한 글자 이상 입력해 주세요.</p>`);
    return;
  }
  const updatedScenario = { ...entry.scenario, title, customContext: { ...entry.scenario.customContext, title } };
  const updated = { ...entry, scenario: updatedScenario, config: { ...entry.config, title }, savedAt: new Date().toLocaleDateString("ko-KR") };
  const nextLibrary = customLibrary.map((item) => item.scenario.id === scenarioId ? updated : item);
  if (!persistCustomLibrary(nextLibrary)) {
    overlayRoot.querySelector(".pause-panel")?.insertAdjacentHTML("beforeend", `<p class="rename-error">브라우저 저장 공간을 사용할 수 없어 제목을 바꾸지 못했습니다.</p>`);
    return;
  }
  const registered = registerScenario(updatedScenario);
  if (!registered.ok) {
    overlayRoot.querySelector(".pause-panel")?.insertAdjacentHTML("beforeend", `<p class="rename-error">새 제목을 적용하지 못했습니다.</p>`);
    return;
  }
  const runs = getSavedRuns().map((run) => run.scenarioId === scenarioId ? { ...run, scenarioTitle: title } : run);
  const runSaveOk = saveRuns(runs);
  clearOverlay();
  renderCustomVault(app, customLibrary);
  if (!runSaveOk) app.insertAdjacentHTML("afterbegin", `<p class="save-error">제목은 저장했지만 과거 플레이 기록 제목을 갱신하지 못했습니다.</p>`);
}

function loadPreferences() {
  try {
    return { sound: false, volume: 25, reduceMotion: false, saveRuns: false, ...JSON.parse(localStorage.getItem("classroom-v03-settings") || "{}") };
  } catch { return { sound: false, volume: 25, reduceMotion: false, saveRuns: false }; }
}

function savePreferences() {
  try { localStorage.setItem("classroom-v03-settings", JSON.stringify(preferences)); } catch { /* 설정 저장이 막혀도 화면 설정은 현재 플레이에 적용됩니다. */ }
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
  if (!getSavedRuns().length && !getSavedNoteCount()) {
    overlayKind = "clear-runs-empty";
    overlayRoot.innerHTML = `<div class="veil" role="dialog" aria-modal="true"><div class="pause-panel"><h2>저장된 기록이 없습니다</h2><p>완료한 플레이가 생기면 이 기기에 기록이 저장됩니다.</p><div class="pause-buttons"><button data-action="cancelClearRuns">닫기</button></div></div></div>`;
    return;
  }
  overlayKind = "clear-runs-confirm";
  renderClearRunsConfirm(overlayRoot);
}

function clearSavedRuns() {
  const runsCleared = saveRuns([]);
  let notesCleared = true;
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("classroom-v05-note-") || key.startsWith("classroom-v04-note-") || key === "classroom-v03-reflection") localStorage.removeItem(key);
    }
  } catch { notesCleared = false; }
  lastSessionRuns.clear();
  if (game) game.previousRun = null;
  if (game) game.runSaveMessage = runsCleared && notesCleared ? "저장한 플레이 기록과 성찰 메모를 지웠습니다." : "브라우저 저장 기능이 제한되어 일부 내용을 지우지 못했습니다.";
  if (game && overlayKind === "clear-runs-confirm") {
    overlayKind = "settings";
    renderSettings(overlayRoot, preferences);
  } else {
    clearOverlay();
    renderTitle(app, getSavedRuns(), getSavedNoteCount());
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

function showLabNotebook(tab = null) {
  if (!game?.labCase) return;
  if (tab && ["assessment", "timeline", "hypotheses", "plan"].includes(tab)) game.labCase.notebookTab = tab;
  overlayKind = "lab-notebook";
  renderLabNotebook(overlayRoot, game, game.history);
}

function showDayNotebook() {
  if (!game?.dayPlan) return;
  overlayKind = "day-notebook";
  renderDayNotebook(overlayRoot, game, getCurrentTime(game));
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
  game.previousRun = lastSessionRuns.get(selectedScenarioId) || getSavedRuns().find((run) => run.scenarioId === selectedScenarioId) || null;
  try { game.journalNote = localStorage.getItem(`classroom-v05-note-${selectedScenarioId}`) || ""; game.journalNoteSaved = true; }
  catch { game.journalNote = ""; game.journalNoteSaved = false; }
  renderCurrentGame();
}

function goHome() {
  paused = false;
  game = null;
  clearOverlay();
  renderTitle(app, getSavedRuns(), getSavedNoteCount());
}

function onMainAction(action) {
  switch (action) {
    case "guide": showGuide(); break;
    case "settings": showSettings(); break;
    case "home": goHome(); break;
    case "selection": renderSelection(app, selectedMode, selectedScenarioId, getSelectionRuns()); break;
    case "cast": renderCast(app, selectedScenarioId); break;
    case "start": resetAndStart(); break;
    case "pause": showPause(); break;
    case "advance": handleAdvance(); playSfx("advance"); break;
    case "skipText": revealDialogueText(); break;
    case "returnExplore":
      if (game && returnToExplore(game)) renderCurrentGame();
      break;
    case "openDecision":
      if (game && game.phase === "choice") { revealDialogueText(); game.uiStage = "decision"; renderCurrentGame(); }
      break;
    case "fullscreen": toggleFullscreen(); break;
    case "replay": resetAndStart(); break;
    case "print": window.print(); break;
    case "clearRuns": confirmClearRuns(); break;
    case "customBuilder": openCustomBuilder(); break;
    case "labNotebook": showLabNotebook(); break;
    case "dayNotebook": showDayNotebook(); break;
    case "customVault": renderCustomVault(app, customLibrary); break;
    case "generateCustom": generateCustomPreview(); break;
    case "saveCustom": saveCustomPreview(); break;
    case "playCustom": if (customPreview) { selectedScenarioId = customPreview.id; selectedMode = "custom"; resetAndStart(); } break;
    case "editCustom": if (customPreview) loadCustomFormFromConfig(customPreview.customContext); break;
    case "duplicateCustom": if (customPreview) loadCustomFormFromConfig(customPreview.customContext); break;
    case "createCustom": openCustomBuilder(); break;
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

app.addEventListener("click", (event) => {
  const dialogueSurface = event.target.closest("[data-dialogue-surface]");
  if (dialogueSurface && !event.target.closest("button") && game) {
    if (isTypingDialogue()) revealDialogueText();
    else if (game.phase === "reaction") handleAdvance();
    else if (game.phase === "choice" && game.uiStage === "conversation" && !getScene(game)?.freeExplore && !getScene(game)?.investigation) {
      game.uiStage = "decision";
      renderCurrentGame();
    }
    return;
  }
  const modeButton = event.target.closest("[data-mode]");
  if (modeButton) {
    selectedMode = modeButton.dataset.mode;
    selectedScenarioId = SCENARIOS.find((scenario) => scenario.mode === selectedMode)?.id || "day-one-classroom";
    renderSelection(app, selectedMode, selectedScenarioId, getSelectionRuns());
    return;
  }
  const scenarioButton = event.target.closest("[data-scenario]");
  if (scenarioButton) {
    const showAllScenarios = selectedMode === "all";
    selectedScenarioId = scenarioButton.dataset.scenario;
    selectedMode = showAllScenarios ? "all" : getScenario(selectedScenarioId).mode;
    renderSelection(app, selectedMode, selectedScenarioId, getSelectionRuns());
    return;
  }
  const vaultAction = event.target.closest("[data-vault-action]");
  if (vaultAction) {
    const scenarioId = vaultAction.dataset.scenarioId;
    const entry = customLibrary.find((item) => item.scenario.id === scenarioId);
    if (!entry) return;
    const action = vaultAction.dataset.vaultAction;
    if (action === "play") { selectedScenarioId = scenarioId; selectedMode = "custom"; resetAndStart(); }
    else if (action === "edit" || action === "duplicate") loadCustomFormFromConfig(entry.config);
    else if (action === "delete") {
      pendingDeleteScenario = scenarioId;
      overlayKind = "delete-custom";
      renderCustomDeleteConfirm(overlayRoot, entry.scenario.title);
    }
    else if (action === "rename") {
      pendingRenameScenario = scenarioId;
      overlayKind = "rename-custom";
      renderCustomRename(overlayRoot, entry.scenario.title);
    }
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
  if (control?.dataset.action === "labNotebook") { showLabNotebook(control.dataset.labDefaultTab || null); return; }
  if (control) onMainAction(control.dataset.action);
});

overlayRoot.addEventListener("click", (event) => {
  const dayAction = event.target.closest("[data-day-action]");
  if (dayAction) {
    if (dayAction.dataset.dayAction === "close") { clearOverlay(); if (game) renderCurrentGame(); }
    return;
  }
  const notebookTab = event.target.closest("[data-lab-tab]");
  if (notebookTab && game?.labCase) {
    game.labCase.notebookTab = notebookTab.dataset.labTab;
    renderLabNotebook(overlayRoot, game, game.history);
    return;
  }
  const labAction = event.target.closest("[data-lab-case-action]");
  if (labAction && game?.labCase) {
    const action = labAction.dataset.labCaseAction;
    if (action === "close") { clearOverlay(); return; }
    if (action === "save-assessment") {
      const values = Object.fromEntries(["known", "unknown", "concern", "nextQuestions"].map((name) => [name, overlayRoot.querySelector(`[data-lab-field="${name}"]`)?.value || ""]));
      saveInitialAssessment(game, values, getCurrentTime(game));
    } else if (action === "save-hypotheses") {
      const selected = [...overlayRoot.querySelectorAll("[data-lab-hypothesis]:checked")].map((input) => input.dataset.labHypothesis);
      saveHypotheses(game, selected, overlayRoot.querySelector('[data-lab-field="hypothesisNote"]')?.value || "", getCurrentTime(game));
    } else if (action === "save-plan") {
      const selected = [...overlayRoot.querySelectorAll("[data-lab-plan]:checked")].map((input) => input.dataset.labPlan);
      saveResponsePlan(game, selected, overlayRoot.querySelector('[data-lab-field="planNote"]')?.value || "", getCurrentTime(game));
    }
    renderLabNotebook(overlayRoot, game, game.history);
    return;
  }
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
    case "confirmDeleteCustom": if (pendingDeleteScenario) deleteCustomScenario(pendingDeleteScenario); pendingDeleteScenario = null; break;
    case "cancelDeleteCustom": pendingDeleteScenario = null; clearOverlay(); break;
    case "confirmRenameCustom": if (pendingRenameScenario) renameCustomScenario(pendingRenameScenario); pendingRenameScenario = null; break;
    case "cancelRenameCustom": pendingRenameScenario = null; clearOverlay(); break;
  }
});

app.addEventListener("input", (event) => {
  if (event.target.matches("[data-journal-note]") && game) {
    game.journalNote = event.target.value;
    try { localStorage.setItem(`classroom-v05-note-${game.scenarioId}`, game.journalNote); game.journalNoteSaved = true; }
    catch { game.journalNoteSaved = false; }
    const noteStatus = app.querySelector(".note-storage-status");
    if (noteStatus) noteStatus.textContent = game.journalNoteSaved ? "메모는 이 시나리오에 연결해 이 브라우저에 저장됩니다." : "브라우저 저장을 사용할 수 없어 메모는 현재 화면에만 남아 있습니다.";
  }
});

app.addEventListener("change", (event) => {
  if (!event.target.matches('[name="situations"]')) return;
  situationsTouched = true;
  const selected = [...app.querySelectorAll('[name="situations"]:checked')];
  if (selected.length > 2) {
    event.target.checked = false;
    const hint = app.querySelector("[data-issue-hint]");
    if (hint) hint.textContent = "한 번의 플레이에서는 상황을 최대 2개까지 고를 수 있어요.";
  } else {
    const hint = app.querySelector("[data-issue-hint]");
    if (hint) hint.textContent = "상황을 1~2개 고르면 해당 사건과 후속 장면이 포함됩니다.";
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
  const currentScene = getScene(game);
  if ((currentScene?.freeExplore || currentScene?.investigation) && game.interactionTarget && !game.interactionResult && ["1", "2", "3", "4"].includes(event.key)) {
    const action = document.querySelectorAll("[data-interaction]")[Number(event.key) - 1];
    if (action) { performInteraction(game, action.dataset.interaction); renderCurrentGame(); }
    return;
  }
  if ((currentScene?.freeExplore || currentScene?.investigation) && game.interactionTarget && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    if (game.interactionResult) returnToExplore(game);
    else {
      const action = document.querySelector("[data-interaction]");
      if (action) performInteraction(game, action.dataset.interaction);
      else returnToExplore(game);
    }
    renderCurrentGame();
    return;
  }
  if ((currentScene?.freeExplore || currentScene?.investigation) && (event.key === "Enter" || event.key === " ") && !game.interactionTarget) {
    event.preventDefault();
    handleAdvance();
    return;
  }
  if (game.phase === "choice" && game.uiStage === "conversation" && (event.key === "Enter" || event.key === " ") && !currentScene?.freeExplore && !currentScene?.investigation) {
    event.preventDefault();
    if (isTypingDialogue()) revealDialogueText();
    else { game.uiStage = "decision"; renderCurrentGame(); }
  } else if (game.phase === "choice" && !game.lastReaction && game.uiStage === "decision" && ["1", "2", "3", "4"].includes(event.key)) {
    const scene = document.querySelectorAll("[data-choice]")[Number(event.key) - 1];
    if (scene) { selectChoice(game, scene.dataset.choice); renderCurrentGame(); }
    else if (isTypingDialogue()) revealDialogueText();
  } else if ((event.key === "Enter" || event.key === " ") && game.phase === "choice" && isTypingDialogue()) {
    event.preventDefault();
    revealDialogueText();
  } else if (game.phase === "reaction" && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    if (isTypingDialogue()) { revealDialogueText(); return; }
    handleAdvance();
  }
});

savePreferences();
restoreCustomLibrary();
validationErrors = Object.values(validateAllScenarios()).flat();

if (validationErrors.length) {
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><h1 class="journal-title">이야기 연결을 확인해 주세요</h1><p>${validationErrors.map((error) => `<br>${error}`).join("")}</p></article></section>`;
} else {
  renderTitle(app, getSavedRuns(), getSavedNoteCount());
}
