import {
  beginGame,
  continueStory,
  performInteraction,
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
  renderSelection,
  renderTitle,
} from "./js/ui.js";

const app = document.querySelector("#app");
const overlayRoot = document.querySelector("#overlayRoot");
const validationErrors = validateStory();
let game = null;
let selectedMode = "day";
let paused = false;
let overlayKind = null;

function showGuide() {
  overlayKind = "guide";
  renderGuide(overlayRoot);
}

function showPause() {
  if (!game || game.ended) return;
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
    case "home": goHome(); break;
    case "selection": renderSelection(app, selectedMode); break;
    case "cast": renderCast(app); break;
    case "start": resetAndStart(); break;
    case "pause": showPause(); break;
    case "advance": {
      if (!game || paused) return;
      const outcome = continueStory(game);
      if (!outcome.ok && outcome.reason) game.lastReaction = { focus: "teacher", text: outcome.reason, thought: "다른 행동을 선택하거나 다음 장면으로 이동해 주세요." };
      renderGame(app, game);
      break;
    }
    case "replay": resetAndStart(); break;
    case "print": window.print(); break;
  }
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
    selectHotspot(game, hotspot.dataset.hotspot);
    renderGame(app, game);
    return;
  }
  const interaction = event.target.closest("[data-interaction]");
  if (interaction && game) {
    performInteraction(game, interaction.dataset.interaction);
    renderGame(app, game);
    return;
  }
  const choice = event.target.closest("[data-choice]");
  if (choice && game) {
    selectChoice(game, choice.dataset.choice);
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
    case "closeOverlay": clearOverlay(); break;
  }
});

app.addEventListener("input", (event) => {
  if (event.target.matches("[data-journal-note]") && game) game.journalNote = event.target.value;
});

document.addEventListener("keydown", (event) => {
  if (overlayKind === "guide" && event.key === "Escape") { clearOverlay(); return; }
  if (paused || overlayKind) return;
  if (event.key === "Escape" && game) { showPause(); return; }
  if (!game || game.ended) return;
  if (game.phase === "choice" && !game.lastReaction && ["1", "2", "3"].includes(event.key)) {
    const scene = document.querySelectorAll("[data-choice]")[Number(event.key) - 1];
    if (scene) selectChoice(game, scene.dataset.choice);
    renderGame(app, game);
  } else if (game.phase === "reaction" && event.key === "Enter") {
    const outcome = continueStory(game);
    if (!outcome.ok && outcome.reason) game.lastReaction = { focus: "teacher", text: outcome.reason };
    renderGame(app, game);
  }
});

if (validationErrors.length) {
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><h1 class="journal-title">이야기 연결을 확인해 주세요</h1><p>${validationErrors.map((error) => `<br>${error}`).join("")}</p></article></section>`;
} else {
  renderTitle(app);
}
