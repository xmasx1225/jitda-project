import { STORY } from "./scenarios.js";
import { STUDENTS } from "./students.js";
import { getCurrentTime, getAvailableInteractions, getJournalData, getScene, SCENARIOS, getScenario } from "./engine.js";
import { ACTIVITY_OPTIONS, DEFAULT_CUSTOM_FORM, ISSUE_OPTIONS } from "./custom-scenario.js";
import { LAB_HYPOTHESES, LAB_PLAN_ACTIONS } from "./lab-case.js";
import { getDayScheduleView } from "./day-sim.js";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

export function spriteSvg(student, expression = "calm") {
  return `<span class="student-art expression-${escapeHtml(expression)}" style="--sprite-position:${escapeHtml(student.spriteCell || "0% 0%")};--skin:${student.skin};--fallback-shirt:${student.shirt}" role="img" aria-label="${escapeHtml(student.name)} 학생, ${escapeHtml(expressionLabel(expression))} 표정"><i class="expression-signal" aria-hidden="true"></i></span>`;
}

function expressionLabel(expression) {
  return ({ bright: "반가운", worried: "걱정하는", thoughtful: "고민하는", focused: "집중하는", surprised: "당황한", calm: "차분한" })[expression] || "차분한";
}

const BACKGROUNDS = {
  "classroom-main": "/ai-images/classroom-scene.webp", morning: "/ai-images/classroom-scene.webp",
  "classroom-explore": "/ai-images/classroom-explore-quarterview.webp",
  sunny: "/ai-images/classroom-window-side.webp", "window-group": "/ai-images/classroom-window-side.webp",
  "rear-group": "/ai-images/classroom-window-side.webp", recess: "/ai-images/school-hallway.webp", hallway: "/ai-images/school-hallway.webp",
  "classroom-recess": "/ai-images/classroom-scene.webp", afternoon: "/ai-images/classroom-window-side.webp",
  presentation: "/ai-images/classroom-scene.webp", closing: "/ai-images/classroom-after-school.webp",
  "after-school": "/ai-images/classroom-after-school.webp",
};
const PROP_TITLES = { desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" };
const PROP_NAMES = { desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" };
const SCENE_VIEWS = {
  "lesson.opening": "explore",
  "break.open": "explore",
  "case.open": "explore",
};

const TEACHER_PORTRAIT = { name: "선생님", portraitCell: "100% 100%", skin: "#efc9a4", shirt: "#526d55" };

function watchImage(path, onFailure) {
  const image = new Image();
  image.onerror = onFailure;
  image.src = path;
}
watchImage("/ai-images/student-sprite-sheet.webp", () => document.body.classList.add("missing-student-art"));
watchImage("/ai-images/teacher-sprite.webp", () => document.body.classList.add("missing-teacher-art"));
watchImage("/ai-images/dialogue-portrait-atlas.webp", () => document.body.classList.add("missing-dialogue-art"));
for (const [key, path] of Object.entries(BACKGROUNDS)) {
  watchImage(path, () => document.body.classList.add(`missing-bg-${key}`));
}

let activeTyping = null;
export function isTypingDialogue() { return Boolean(activeTyping); }
export function revealDialogueText() {
  if (!activeTyping) return false;
  const { element, text, state } = activeTyping;
  cancelAnimationFrame(activeTyping.frame);
  element.textContent = text;
  element.classList.remove("is-typing");
  state.isTyping = false;
  activeTyping = null;
  return true;
}

function beginDialogueTyping(app, state) {
  if (activeTyping) cancelAnimationFrame(activeTyping.frame);
  activeTyping = null;
  const element = app.querySelector(".dialogue-text");
  if (!element) return;
  const text = element.textContent;
  if (!text || matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("reduce-motion")) return;
  element.textContent = "";
  element.classList.add("is-typing");
  const glyphs = Array.from(text);
  const step = Math.max(1, Math.ceil(glyphs.length / 50));
  const start = performance.now();
  const typing = { element, text, state, frame: 0 };
  const type = (now) => {
    if (activeTyping !== typing || !element.isConnected) return;
    const shown = Math.min(glyphs.length, Math.floor((now - start) / 22) * step);
    element.textContent = glyphs.slice(0, shown).join("");
    if (shown >= glyphs.length) {
      element.textContent = text;
      element.classList.remove("is-typing");
      state.isTyping = false;
      activeTyping = null;
    } else typing.frame = requestAnimationFrame(type);
  };
  state.isTyping = true;
  activeTyping = typing;
  typing.frame = requestAnimationFrame(type);
}

function teacherSvg() {
  return `<span class="teacher-art" role="img" aria-label="교사 캐릭터"></span>`;
}

export function renderTitle(app, savedRuns = [], savedNotes = 0) {
  app.innerHTML = `<section class="screen title-screen"><div class="title-backdrop"></div><div class="title-noise"></div><div class="title-layout">
    <div class="title-topline"><div class="title-mark"><span class="seal"><span>오늘</span></span><span>가상의 교실에서 만나는 하루</span></div><div class="title-top-actions"><button class="sound-toggle" data-action="settings">환경 설정</button><button class="sound-toggle" data-action="guide">게임 안내</button></div></div>
    <div class="title-content"><div class="title-copy"><p class="title-kicker">5학년 2반 · 오늘의 기록</p><h1 class="game-title">오늘도<span class="comma">,</span><br>교실</h1><div class="title-rule">교사의 선택으로 만들어 가는 교실 이야기</div><p class="title-slogan">아이들의 말에 귀 기울이는 하루</p></div>
      <nav class="menu-board" aria-label="게임 메뉴"><button class="menu-choice menu-primary" data-mode="day"><span>새로운 하루 시작<span class="menu-sub">교사의 하루 · 종합 이야기</span></span></button><button class="menu-choice" data-mode="rehearsal"><span>수업 리허설<span class="menu-sub">수업을 설계하고 반응을 미리 경험</span></span></button><button class="menu-choice" data-mode="lab"><span>교실 의사결정 실험실<span class="menu-sub">정보를 살펴보고 교육적 판단</span></span></button><button class="menu-choice" data-action="customBuilder"><span>나만의 교실<span class="menu-sub">규칙·템플릿 기반 시나리오 만들기</span></span></button><button class="menu-choice" data-action="guide"><span>게임 안내<span class="menu-sub">플레이 방법과 교육적 활용</span></span></button><button class="menu-choice menu-history" data-action="clearRuns"><span>저장 기록 ${savedRuns.length}개 · 메모 ${savedNotes}개<span class="menu-sub">이 기기에 저장 · 기록과 메모 지우기</span></span></button></nav>
    </div><footer class="title-footer"><span class="fiction-note"><span class="pixel-moon">✦</span>등장인물과 이야기는 모두 가상입니다. 결과는 실제 학생을 예측하거나 교사의 전문성을 평가하지 않습니다.</span><span class="title-credits">오늘도, 교실 · Version 1.3<br>기획·개발: 임성탄 · 제작 도구: 짓다(JITDA) · 2026<br>교육적 의사결정과 교사 성찰을 위한 교실 시뮬레이션 프로젝트</span></footer></div></section>`;
}

export function renderSelection(app, mode, requestedId = null, savedRuns = []) {
  const allModes = mode === "all";
  const modeName = allModes ? "교실 시나리오" : mode === "day" ? "교사의 하루" : mode === "lab" ? "교실 의사결정 실험실" : "수업 리허설";
  const available = allModes ? SCENARIOS : SCENARIOS.filter((scenario) => scenario.mode === mode);
  const activeScenario = available.find((scenario) => scenario.id === requestedId) || available[0];
  const context = allModes ? "경험하고 싶은 교실 상황을 고르고, 교사의 선택에 따라 달라지는 학생들의 반응을 살펴보세요." : mode === "day" ? "수업부터 쉬는 시간, 학생과의 대화까지. 교실에서 마주하는 다양한 상황 속에서 나만의 하루를 만들어 갑니다." : mode === "lab" ? "하나의 교실 사건을 여러 관점에서 살펴보고, 제한된 정보 속에서 교육적 판단을 내립니다." : "수업을 설계하고 예상하지 못한 학생 반응과 돌발 상황에 대응하며 수업을 미리 경험합니다.";
  const lastRun = activeScenario ? savedRuns.find((run) => run.scenarioId === activeScenario.id) : null;
  app.innerHTML = `<section class="screen selection-screen"><header class="selection-top"><button class="back-button" data-action="home">← 첫 화면</button><span class="selection-label">${modeName}</span></header>
    <h1 class="selection-title">${allModes ? "어떤 교실 상황을 경험해 볼까요?" : `${modeName} · 이야기 선택`}</h1><p class="selection-desc">${context}</p>
    <div class="scenario-picker ${mode === "lab" ? "lab-case-picker" : ""}" role="list" aria-label="플레이 가능한 이야기">${available.map((scenario, index) => { const played = savedRuns.find((run) => run.scenarioId === scenario.id); const scenarioModeName = scenario.mode === "day" ? "하루 시뮬레이션" : scenario.mode === "lab" ? "의사결정 실험실" : "수업 리허설"; return `<button class="scenario-choice ${scenario.id === activeScenario?.id ? "selected" : ""}" data-scenario="${scenario.id}"><span class="scenario-index">${scenario.caseNumber ? `CASE ${scenario.caseNumber}` : String(index + 1).padStart(2, "0")}</span><span><b>${escapeHtml(scenario.title)}</b><small>${escapeHtml(scenario.description)}</small>${allModes ? `<small class="case-topic">${scenarioModeName}</small>` : mode === "lab" ? `<small class="case-topic">${escapeHtml(scenario.topic || "교육적 판단")}</small>` : ""}</span><span class="scenario-duration">약 ${scenario.expectedMinutes}분${mode === "lab" ? `<small>복잡도 ${escapeHtml(scenario.complexity || "보통")}</small><small>${played ? `${played.playCount}회 플레이` : "아직 플레이 전"}</small>` : ""}</span></button>`; }).join("")}</div>
    <div class="story-intro"><div class="story-poster pixel-scene"><span class="poster-tag">${activeScenario?.caseNumber ? `CASE ${activeScenario.caseNumber} · ${escapeHtml(activeScenario.topic || "사건 파일")}` : `${escapeHtml(modeName)} · 오늘의 교실`}</span><div class="poster-copy"><b>${escapeHtml(activeScenario?.title || "시나리오 준비 중")}</b><span>${escapeHtml(activeScenario?.description || "")}</span></div></div><div class="story-details"><h2>${activeScenario?.caseNumber ? `CASE ${activeScenario.caseNumber} · ` : ""}${escapeHtml(activeScenario?.title || "시나리오 준비 중")}</h2><p>${escapeHtml(activeScenario?.description || "현재 플레이 가능한 이야기가 없습니다.")}</p><div class="story-meta"><span>5학년 2반</span><span>약 ${activeScenario?.expectedMinutes || 0}분</span><span>${activeScenario ? `${Object.keys(activeScenario.scenes).length}개 장면` : "준비 중"}</span>${activeScenario?.caseNumber ? `<span>복잡도 ${escapeHtml(activeScenario.complexity || "보통")}</span>` : ""}</div>${activeScenario ? `<button class="enter-class" data-action="${activeScenario.custom ? "start" : "cast"}">이 이야기 시작하기　→</button>` : `<button class="enter-class" disabled>준비 중</button>`}${lastRun ? `<p class="saved-run-hint">이 기기에서 ${lastRun.playCount}회 플레이 · 마지막 기록 ${escapeHtml(lastRun.finishedAt)}</p>` : ""}${mode === "lab" ? `<p class="case-difficulty-note">복잡도는 교사의 역량이 아니라 사건의 정보량과 관련 관점의 수를 뜻합니다.</p>` : ""}<div class="safety-note">점수와 등급은 없습니다. 등장인물과 결과는 가상이며 실제 학생의 행동이나 의도를 확정하지 않습니다.</div></div></div>
    <section class="class-roster"><div class="roster-heading"><h2>함께할 5학년 2반</h2><span>같은 학생들이 여러 시나리오에 등장합니다</span></div><div class="roster-grid">${STUDENTS.map((student) => `<div class="roster-person"><div class="mini-sprite">${spriteSvg(student)}</div><b>${student.name}</b><span>${escapeHtml(student.interest)}</span></div>`).join("")}</div></section></section>`;
}

export function renderCast(app, scenarioId = STORY.id) {
  const scenario = getScenario(scenarioId);
  app.innerHTML = `<section class="screen selection-screen"><header class="selection-top"><button class="back-button" data-action="selection">← 이야기 선택</button><span class="selection-label">${escapeHtml(scenario.title)} · 5학년 2반</span></header><h1 class="selection-title">아이들을 먼저 만나봅니다</h1><p class="selection-desc">한 사람의 모습은 상황마다 달라질 수 있어요. 오늘의 소개는 작은 단서입니다.</p>
  <section class="class-roster cast-roster"><div class="roster-grid">${STUDENTS.map((student) => `<article class="roster-person"><div class="mini-sprite">${spriteSvg(student)}</div><b>${student.name}</b><span><i>관심</i>${escapeHtml(student.interest)}<br><i>표현</i>${escapeHtml(student.way)}<br><i>지금</i>${escapeHtml(student.situation)}<br><i>관계</i>${escapeHtml(student.relations)}</span></article>`).join("")}</div></section>
  <div class="story-intro cast-note"><div class="story-poster pixel-scene"><span class="poster-tag">${escapeHtml(scenario.schedule?.[0] || "오늘의 교실")}</span><div class="poster-copy"><b>5학년 2반 교실</b><span>${escapeHtml(scenario.title)}</span></div></div><div class="story-details"><h2>${escapeHtml(scenario.title)}가 시작됩니다</h2><p>${escapeHtml(scenario.description)}</p><div class="safety-note">실제 학생 정보는 사용하지 않습니다. 등장인물과 상황은 모두 가상으로 구성했습니다.</div><button class="enter-class" data-action="start">시뮬레이션 시작하기　→</button></div></div></section>`;
}

function studentById(id) { return STUDENTS.find((student) => student.id === id); }
function derivedExpression(student, studentState, isFocus = false) {
  const feeling = studentState?.feeling || "";
  if (feeling.includes("안심") || feeling.includes("편안") || feeling.includes("반가")) return "bright";
  if (feeling.includes("기다") || feeling.includes("망설") || feeling.includes("걱정")) return "worried";
  if (feeling.includes("방법") || feeling.includes("집중")) return "focused";
  if (feeling.includes("생각") || feeling.includes("고민")) return "thoughtful";
  if (feeling.includes("당황")) return "surprised";
  if (isFocus && studentState?.participation?.includes("그림")) return "focused";
  return student.face === "bright" || student.face === "warm" ? "bright" : "calm";
}
function currentPeriod(scene) { return scene?.period || "교실"; }
function timeNumber(label) {
  const match = label.match(/(오전|오후)\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  let hour = Number(match[2]);
  if (match[1] === "오후" && hour < 12) hour += 12;
  if (match[1] === "오전" && hour === 12) hour = 0;
  return hour * 60 + Number(match[3]);
}
function remainingTime(state) {
  if (getScene(state)?.investigation) return `확인 행동 ${state.actionRemaining}분`;
  if (state.freeRemaining > 0 || getScene(state)?.freeExplore) return `쉬는 시간 ${state.freeRemaining}분`;
  const scenario = getScenario(state);
  if (scenario.customContext?.duration) return `수업 약 ${Math.max(0, scenario.customContext.duration - state.elapsedMinutes)}분`;
  const scene = getScene(state);
  const target = scene?.period?.includes("1교시") ? 9 * 60 + 30 : scene?.period?.includes("2교시") ? 10 * 60 + 35 : null;
  const now = timeNumber(getCurrentTime(state));
  return target === null ? "활동 마무리" : `활동 약 ${Math.max(0, target - now)}분`;
}
function moodText(state) {
  if (state.classState.trust > 64 && state.classState.participation > 60) return "서로의 말이 오가는 중";
  if (state.classState.understanding < 42) return "다시 살펴볼 것이 남음";
  if (state.classState.participation < 43) return "생각을 기다리는 중";
  return "조금씩 흐름을 찾는 중";
}
function energyMarkup(state) {
  const count = Math.ceil(state.classState.energy / 20);
  return `<span class="energy-meter" aria-label="교사 에너지">${Array.from({ length: 5 }, (_, i) => `<i class="${i < count ? "on" : ""}"></i>`).join("")}</span>`;
}
function findTargetInteractions(state, target) {
  return getAvailableInteractions(state).filter((action) => action.target === target);
}
function getSpeakerName(id) { return id === "teacher" ? "교사의 독백" : studentById(id)?.name || "교실의 반응"; }

const SCENE_STAGING = {
  "lesson.opening": { minjae: [24, 17, .62], sora: [33, 7, .8], jiwoo: [43, 13, .68], harin: [67, 7, .82], doyun: [76, 17, .62], narae: [85, 10, .73] },
  "lesson.reteach": { harin: [53, 5, .92], sora: [32, 17, .62], minjae: [70, 18, .6] },
  "lesson.sora-noticed": { sora: [49, 5, .96], jiwoo: [34, 17, .62], harin: [66, 18, .61] },
  "lesson.doyun-materials": { doyun: [51, 5, .94], yuchan: [67, 16, .65], sora: [31, 18, .6] },
  "second.sora": { sora: [50, 5, .98], jiwoo: [69, 16, .64], harin: [31, 18, .61], minjae: [83, 17, .6] },
  "second.doyun": { doyun: [51, 5, .96], yuchan: [31, 17, .62], narae: [72, 9, .76] },
  "second.class": { harin: [49, 6, .9], minjae: [28, 18, .61], jiwoo: [70, 18, .61], narae: [86, 16, .62] },
  "incident.observation-question": { yuchan: [51, 5, .96], sora: [31, 17, .62], jiwoo: [71, 18, .61] },
  "incident.doyun-materials": { narae: [51, 5, .94], doyun: [32, 17, .63], yuchan: [71, 18, .61] },
  "incident.doyun-collab": { doyun: [50, 5, .91], narae: [32, 17, .62], yuchan: [71, 18, .6] },
  "incident.class-sharing": { minjae: [51, 5, .93], harin: [28, 17, .62], narae: [72, 18, .6], sora: [85, 17, .6] },
  "incident.sora-followup": { sora: [52, 5, .96], jiwoo: [29, 17, .62] },
  "incident.doyun-followup": { doyun: [51, 5, .96], narae: [29, 17, .62] },
  "closing.shared": { sora: [33, 7, .8], yuchan: [55, 13, .71], harin: [76, 17, .62] },
  "closing.sora": { sora: [52, 5, .94], jiwoo: [29, 17, .62] },
  "closing.doyun": { doyun: [32, 17, .62], narae: [53, 5, .91], yuchan: [75, 17, .61] },
  "setup.open": { minjae: [27, 17, .61], sora: [37, 7, .8], jiwoo: [47, 15, .65], harin: [60, 7, .79], doyun: [72, 16, .62], narae: [83, 8, .75] },
  "activity.student-roles": { sora: [48, 5, .94], minjae: [29, 17, .63], jiwoo: [68, 16, .63], harin: [83, 9, .73] },
  "activity.assigned-roles": { doyun: [49, 5, .94], yuchan: [29, 17, .62], narae: [69, 16, .63] },
  "activity.think-first": { jiwoo: [50, 5, .92], sora: [29, 17, .62], harin: [71, 16, .63] },
  "incident.uneven-talk": { sora: [48, 5, .94], minjae: [29, 17, .62], jiwoo: [70, 15, .65] },
  "incident.materials-focus": { narae: [51, 5, .92], doyun: [30, 17, .62], yuchan: [71, 16, .62] },
  "incident.fast-finish": { doyun: [49, 5, .91], narae: [29, 17, .62], yuchan: [70, 16, .62] },
  "incident.presentation-decoration": { minjae: [49, 5, .92], sora: [30, 17, .62], jiwoo: [70, 15, .64] },
  "presentation.open": { minjae: [47, 5, .94], sora: [29, 17, .62], jiwoo: [68, 17, .62], doyun: [83, 16, .62], narae: [17, 16, .62] },
  "presentation.shared-credit": { jiwoo: [51, 5, .92], sora: [31, 16, .63], harin: [71, 16, .63] },
  "wrap.up": { harin: [53, 5, .9], doyun: [31, 16, .63] },
  "case.open": { sora: [46, 5, .92], jiwoo: [72, 16, .62] },
  "case.respond-known": { teacher: [8, 0, .8], sora: [47, 6, .88], jiwoo: [72, 16, .62], harin: [29, 17, .61] },
  "case.respond-limited": { teacher: [8, 0, .8], sora: [49, 5, .92], jiwoo: [72, 17, .61] },
  "case.safety-response": { teacher: [8, 0, .8], sora: [51, 5, .92] },
  "case.respond": { sora: [48, 5, .92], jiwoo: [71, 16, .63], harin: [29, 17, .61] },
  "case.followup": { teacher: [8, 0, .8], sora: [49, 5, .9], jiwoo: [72, 16, .62], harin: [29, 17, .61] },
  "case.journal": {},
  "ai.setup": { teacher: [8, 0, .8], sora: [31, 17, .62], minjae: [47, 6, .84], harin: [68, 16, .62], doyun: [83, 17, .61] },
  "ai.early": { minjae: [47, 5, .92], sora: [29, 17, .62], yuchan: [70, 16, .62], doyun: [84, 17, .61] },
  "ai.access": { doyun: [49, 5, .92], yuchan: [30, 17, .62], narae: [71, 16, .62] },
  "ai.privacy": { sora: [49, 5, .92], jiwoo: [71, 16, .62] },
  "ai.wrap": { teacher: [8, 0, .8], sora: [29, 16, .62], minjae: [50, 5, .9], doyun: [73, 16, .62] },
};

const EXPLORE_SPACES = {
  "classroom-explore": {
    anchors: {
      "window-seat-left": { x: 26, y: 57, depth: 57, scale: .64, pose: "seat-side", interactable: true, purpose: "창가 쪽 자기 자리" },
      "front-desk-left": { x: 22, y: 84, depth: 84, scale: .78, pose: "seat-side", interactable: true, purpose: "앞쪽 모둠 책상 자리" },
      "middle-desk-left": { x: 36, y: 61, depth: 61, scale: .68, pose: "chatting", interactable: true, purpose: "왼쪽 모둠 책상 옆" },
      "middle-desk-right": { x: 64, y: 61, depth: 61, scale: .68, pose: "seat-side", interactable: true, purpose: "오른쪽 모둠 책상 옆" },
      "back-desk-right": { x: 73, y: 57, depth: 57, scale: .64, pose: "seat-side", interactable: true, purpose: "뒤쪽 모둠 책상 자리" },
      "front-desk-right": { x: 81, y: 84, depth: 84, scale: .78, pose: "walking", interactable: true, purpose: "앞쪽 오른 모둠 책상 자리" },
      "teacher-desk-front": { x: 49, y: 39, depth: 39, scale: .58, pose: "waiting", interactable: true, purpose: "교탁 앞에서 기다림" },
      "bookshelf-side": { x: 87, y: 47, depth: 47, scale: .62, pose: "alone", interactable: true, purpose: "책장 옆에서 자료 살펴보기" },
      "classroom-door": { x: 91, y: 65, depth: 65, scale: .71, pose: "walking", interactable: true, purpose: "교실 문 근처" },
    },
    relaxed: {
      sora: "window-seat-left", jiwoo: "middle-desk-left", doyun: "back-desk-right", yuchan: "front-desk-right",
    },
    "sora-followup": {
      sora: "window-seat-left", jiwoo: "middle-desk-left", doyun: "back-desk-right", yuchan: "front-desk-right",
    },
    "doyun-followup": {
      sora: "window-seat-left", jiwoo: "middle-desk-left", doyun: "back-desk-right", yuchan: "middle-desk-right",
    },
  },
};

function exploreSlots(scene, state) {
  const spaces = EXPLORE_SPACES["classroom-explore"];
  const arrangement = state.flags.soraDrawing || state.flags.soraHeard
    ? spaces["sora-followup"]
    : state.flags.doyunSupported || state.flags.materialShared || state.flags.oralObservation
      ? spaces["doyun-followup"]
      : spaces.relaxed;
  return Object.fromEntries(Object.entries(arrangement).map(([studentId, anchorId]) => [studentId, { ...spaces.anchors[anchorId], id: anchorId }]));
}

function stagePosition(scene, state, student, index) {
  if (scene.freeExplore || scene.investigation) {
    const slot = exploreSlots(scene, state)[student.id];
    if (slot) return { x: slot.x, bottom: 100 - slot.y, scale: slot.scale, depth: slot.depth, slotId: slot.id, pose: slot.pose, interactable: slot.interactable, purpose: slot.purpose };
  }
  const layout = SCENE_STAGING[scene.id] || {};
  const fallback = [24 + (index * 52 / Math.max(1, scene.cast.length - 1)), 16 - (index % 2) * 7, .62 + (index % 2) * .13];
  let [x, bottom, scale] = layout[student.id] || fallback;
  const focus = state.phase === "reaction" ? state.lastReaction?.focus : scene.speaker;
  if (focus === student.id && !layout[student.id]) [x, bottom, scale] = [50, 11, 1.04];
  const ground = Math.max(12, Math.min(25, 25 - bottom * .52));
  const perspectiveScale = Math.max(.52, Math.min(.9, scale * .87));
  return { x, bottom: ground, scale: perspectiveScale, depth: Math.round(ground * 10 + perspectiveScale * 4) };
}

function viewType(scene, state) {
  if (scene.freeExplore || scene.investigation) {
    return state.interactionTarget ? "conversation" : "explore";
  }
  if (state.phase === "reaction") return "reaction";
  return state.uiStage === "decision" ? "decision" : "conversation";
}

function portraitBust(studentId, expression = "calm", className = "") {
  const portrait = studentId === "teacher" ? TEACHER_PORTRAIT : studentById(studentId);
  if (!portrait) return "";
  return `<span class="portrait-bust ${className} mood-${escapeHtml(expression)}" style="--portrait-cell:${escapeHtml(portrait.portraitCell || "100% 100%")} ;--fallback-skin:${portrait.skin};--fallback-shirt:${portrait.shirt}" role="img" aria-label="${escapeHtml(portrait.name)} 대화 초상화"><i class="bust-spark" aria-hidden="true"></i></span>`;
}

function renderCharacters(scene, state) {
  const mode = viewType(scene, state);
  if (mode !== "explore") {
    let speakerId = scene.freeExplore || scene.investigation ? state.interactionTarget : state.phase === "reaction" ? state.lastReaction?.focus : scene.speaker;
    if (!speakerId || !studentById(speakerId) && speakerId !== "teacher") speakerId = "teacher";
    const student = studentById(speakerId);
    const mood = state.phase === "reaction" ? state.lastReaction?.mood === "warm" ? "bright" : state.lastReaction?.mood === "tense" ? "worried" : "thoughtful" : student ? derivedExpression(student, state.students[student.id], true) : "thoughtful";
    const anchor = student ? stagePosition(scene, state, student, Math.max(0, scene.cast?.indexOf(student.id) || 0)).x : 11;
    const composition = scene.camera || (mode === "decision" ? "decision" : "conversation");
    if (!student && speakerId === "teacher") {
      return `<div class="conversation-stage teacher-observation" aria-hidden="true"><span class="teacher-viewpoint"></span></div>`;
    }
    return `<div class="conversation-stage composition-${composition}" style="--speaker-anchor:${anchor}%">${student ? portraitBust(student.id, mood, "focus-portrait") : ""}</div>`;
  }

  const mainSpeaker = state.interactionTarget;
  const cast = (scene.cast || []).map((id, index) => {
    const student = studentById(id);
    if (!student) return "";
    const studentState = state.students[id];
    const isFocus = mainSpeaker === id;
    const position = stagePosition(scene, state, student, index);
    const expression = derivedExpression(student, studentState, isFocus);
    return `<div class="explore-character ${isFocus ? "is-target" : ""} ${position.pose ? `pose-${escapeHtml(position.pose)}` : ""}" style="--char-x:${position.x}%;--char-bottom:${position.bottom}%;--char-scale:${position.scale};--char-depth:${position.depth};--sprite-position:${escapeHtml(student.spriteCell || "0% 0%")};z-index:${position.depth}" data-anchor="${escapeHtml(position.slotId || "classroom-stage")}" title="${escapeHtml(position.purpose || student.name)}">${spriteSvg(student, expression)}</div>`;
  }).join("");
  return cast;
}

function hotspotMarkup(scene, state) {
  if (!scene.freeExplore && !scene.investigation) return "";
  const items = (scene.cast || []).map((id) => {
    const student = studentById(id);
    const available = findTargetInteractions(state, id).length > 0;
    const actions = findTargetInteractions(state, id);
    const hint = actions.length ? `${actions.map((action) => `${action.label} · ${action.cost}분`).join(", ")}` : "지금은 둘러보기만 할 수 있어요";
    const index = scene.cast.indexOf(id);
    const position = stagePosition(scene, state, student, index);
    const checked = state.checkedInfo?.some((key) => key === id || actions.some((item) => item.id === key));
    if (position.interactable === false) return "";
    return `<button class="hotspot student-hotspot ${available ? "has-action" : ""} ${checked ? "info-checked" : ""} ${state.interactionTarget === id ? "selected-hotspot" : ""}" style="--char-x:${position.x}%;--char-bottom:${position.bottom}%;--char-scale:${position.scale};--char-depth:${position.depth};" data-hotspot="${id}" data-slot="${escapeHtml(position.slotId || "classroom-stage")}" title="${student.name} · ${hint}" aria-label="${student.name} 학생 살펴보기: ${hint}"><span>${student.name}<small>${checked ? "확인한 정보" : available ? "살펴보기" : "둘러보기"}</small></span></button>`;
  });
  const props = [
    { id: "desk", label: "모둠 책상", cls: "hot-desk" },
    { id: "board", label: "칠판", cls: "hot-board" },
    { id: "teacherDesk", label: "교탁", cls: "hot-teacherdesk" },
    { id: "door", label: "교실 문·복도", cls: "hot-door" },
  ];
  return `${items.join("")}${props.map((prop) => `<button class="hotspot room-hotspot ${prop.cls} ${findTargetInteractions(state, prop.id).length ? "has-action" : ""} ${state.interactionTarget === prop.id ? "selected-hotspot" : ""}" data-hotspot="${prop.id}" title="${prop.label}" aria-label="${prop.label} 살펴보기"><span>${prop.label}<small>${findTargetInteractions(state, prop.id).length ? "살펴보기" : "둘러보기"}</small></span></button>`).join("")}`;
}

function portraitMarkup(studentId, expression = "calm", className = "") {
  const student = studentId === "teacher" ? TEACHER_PORTRAIT : studentById(studentId);
  const propLabels = { desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" };
  if (propLabels[studentId]) return `<span class="dialogue-portrait prop-portrait prop-${studentId} ${className}" role="img" aria-label="${propLabels[studentId]}"><i></i></span>`;
  if (!student) return `<span class="dialogue-portrait teacher-portrait ${className}" role="img" aria-label="선생님 초상화"><span class="portrait-art" style="--portrait-cell:${TEACHER_PORTRAIT.portraitCell};--fallback-skin:${TEACHER_PORTRAIT.skin};--fallback-shirt:${TEACHER_PORTRAIT.shirt}"></span></span>`;
  return `<span class="dialogue-portrait portrait-${escapeHtml(expression)} ${className}" role="img" aria-label="${escapeHtml(student.name)} 초상화"><span class="portrait-art" style="--portrait-cell:${escapeHtml(student.portraitCell || "0% 0%")};--fallback-skin:${student.skin};--fallback-shirt:${student.shirt}"></span></span>`;
}

function renderFreeControls(state, scene) {
  const investigating = Boolean(scene.investigation);
  const selected = state.interactionTarget;
  const options = selected ? findTargetInteractions(state, selected) : [];
  const reaction = state.lastReaction;
  let firstVisit = true;
  try { firstVisit = !localStorage.getItem(investigating ? "classroom-v04-lab-intro" : "classroom-v03-explore-intro"); } catch { /* 저장소가 없어도 안내와 게임은 계속 표시합니다. */ }
  const firstHint = firstVisit ? `<span class="first-explore-hint">${investigating ? "학생과 주변 공간을 눌러 정보를 확인하세요." : "학생이나 교실 공간을 눌러 행동을 골라보세요."}</span>` : "";
  const timeLeft = investigating ? state.actionRemaining : state.freeRemaining;
  const dayBlock = scene.dayBlock;
  const dayCopy = ({
    arrival: ["아침 준비", "학생 상태·수업 준비·학년 연락 중 필요한 일을 살펴보세요.", "1교시 과학 시작"],
    recess: ["쉬는 시간", "학생과의 약속, 다음 수업 준비, 휴식을 선택할 수 있습니다.", "2교시 수학 준비"],
    lunch: ["점심시간", "학생 지원과 오후 준비, 동료 협력, 교사 휴식이 함께 있습니다.", "오후 활동 시작"],
    "after-school": ["방과 후", "학생 약속, 가상 문의, 동료 협의, 내일 준비를 살펴보세요.", "퇴근 준비"],
  })[dayBlock];
  const timeText = investigating ? `확인 행동 ${timeLeft}분` : dayBlock ? `${scene.period} · ${timeLeft}분 남음` : `쉬는 시간 ${timeLeft}분`;
  if (!selected) return `<div class="explore-dock"><span class="explore-copy"><b>${investigating ? "사건을 살펴보는 중" : dayCopy?.[0] || "교실 탐색"}</b><small>${investigating ? "확인한 사실과 전해 들은 말을 구분하세요." : dayCopy?.[1] || (firstVisit ? "학생과 공간을 눌러 행동을 고르세요." : "학생이나 공간을 살펴볼 수 있습니다.")}</small></span><span class="explore-clock">${timeText}</span><button class="continue-button" data-action="advance">${investigating ? "확인 마치기" : dayCopy?.[2] || "다음 교시"}　▶</button></div>`;
  const selectedName = studentById(selected)?.name || PROP_NAMES[selected] || "교실";
  const selectedStudent = studentById(selected);
  const dialogueText = state.interactionResult
    ? reaction?.text || "확인한 내용이 기록되었습니다."
    : selectedStudent ? `${selectedStudent.name}의 상황을 살펴봅니다.` : `${selectedName}에서 확인할 수 있는 행동을 고릅니다.`;
  const dialogueSub = state.interactionResult ? reaction?.thought : investigating ? "전해 들은 말과 직접 확인한 사실을 구분합니다." : "행동을 마친 뒤 다른 곳도 살펴볼 수 있습니다.";
  const interactionChoices = state.interactionResult ? "" : options.length
    ? `<div class="conversation-actions">${options.map((action, index) => `<button class="interaction-choice" data-interaction="${action.id}"><span class="interaction-key">${index + 1}</span><span>${escapeHtml(action.label)}</span><small>${action.cost}분</small></button>`).join("")}</div>`
    : `<p class="no-action-copy">여기서 지금 할 수 있는 행동은 없습니다. 교실로 돌아가 다른 곳을 살펴보세요.</p>`;
  const portrait = portraitMarkup(selected, selectedStudent ? derivedExpression(selectedStudent, state.students[selected], true) : "calm");
  return `<section class="conversation-dialogue ${state.interactionResult ? "action-result" : ""}" data-dialogue-surface><header class="conversation-heading">${portrait}<span><b>${escapeHtml(selectedName)}</b><small>${state.interactionResult ? "확인한 내용" : "교실에서 마주한 대화"}</small></span><span class="conversation-clock">${timeText}</span><button class="close-conversation" data-action="returnExplore" aria-label="교실 둘러보기로">×</button></header><p class="conversation-line dialogue-text">${escapeHtml(dialogueText)}</p><small class="conversation-subline">${escapeHtml(dialogueSub || "")}</small>${interactionChoices}${state.interactionResult ? `<button class="return-explore-button" data-action="returnExplore">교실 둘러보기로　↩</button>` : ""}${firstHint}</section>`;
}

function renderChoiceControls(state, scene) {
  if (state.phase === "reaction") {
    const focus = state.lastReaction?.focus;
    const mood = state.lastReaction?.mood === "warm" ? "bright" : state.lastReaction?.mood === "tense" ? "worried" : "thoughtful";
    const isStudent = Boolean(studentById(focus));
    const focusName = studentById(focus)?.name || ({ desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" }[focus] || "교실");
    return `<section class="vn-dialogue reaction-dialogue" data-dialogue-surface>${portraitMarkup(isStudent ? focus : "teacher", mood, "vn-dialogue-face")}<header class="vn-speaker"><b>${escapeHtml(focusName)}</b><small>방금 선택한 뒤</small></header><p class="vn-line dialogue-text">${escapeHtml(state.lastReaction?.text || "교실의 다음 장면이 열립니다.")}</p><small class="vn-whisper">${escapeHtml(state.lastReaction?.thought || "잠시 교실의 반응을 살펴봅니다.")}</small><button class="vn-advance" data-action="advance">다음 장면　<span>▶</span></button></section>`;
  }
  const variant = scene.textVariants?.find((item) => {
    const condition = item.when || {};
    if (condition.flag && !state.flags[condition.flag]) return false;
    if (condition.flags && !Object.entries(condition.flags).every(([key, value]) => typeof value === "boolean" ? Boolean(state.flags[key]) === value : state.flags[key] === value)) return false;
    if (condition.anyFlags && !condition.anyFlags.some((key) => state.flags[key])) return false;
    return true;
  });
  const displayText = variant?.text || scene.text;
  const displayInner = variant?.inner || scene.inner;
  const speakerExpression = scene.speaker === "teacher" ? "thoughtful" : derivedExpression(studentById(scene.speaker), state.students[scene.speaker], true);
  const actorId = scene.speaker === "teacher" ? "teacher" : scene.speaker;
  const enteringDecision = state.uiStage !== "decision";
  const planButton = state.labCase && scene.id.startsWith("case.respond") ? `<button class="lab-inline-plan" data-action="labNotebook" data-lab-default-tab="plan">대응 계획 수첩 · 행동 조합하기</button>` : "";
  return `<section class="vn-dialogue ${scene.speaker === "teacher" ? "teacher-dialogue" : "student-dialogue"} ${enteringDecision ? "dialogue-opening" : "decision-copy"}" data-dialogue-surface>${portraitMarkup(actorId, speakerExpression, "vn-dialogue-face")}<header class="vn-speaker"><b>${escapeHtml(getSpeakerName(scene.speaker))}</b><small>${scene.speaker === "teacher" ? "교사의 생각" : "5학년 2반 · 지금 들려온 말"}</small></header><p class="vn-line dialogue-text">${escapeHtml(displayText)}</p>${displayInner ? `<small class="vn-whisper">${escapeHtml(displayInner)}</small>` : ""}${planButton}${scene.speaker === "teacher" ? "<span class=\"teacher-thought-ribbon\">교사의 독백</span>" : ""}${enteringDecision ? `<button class="vn-advance" data-action="openDecision">대응 방법 고르기　<span>▶</span></button>` : `<span class="vn-next-hint">상황을 살펴보고 대응을 선택하세요</span>`}</section>`;
}

function renderDecisionChoices(scene) {
  return `<nav class="decision-overlay" aria-label="대응 선택지"><div class="decision-title"><span>교실에서 어떻게 할까요?</span></div><div class="decision-options">${scene.choices.map((choice, index) => `<button class="decision-option" data-choice="${escapeHtml(choice.id)}"><span class="decision-number">${index + 1}</span><span class="decision-text">${escapeHtml(choice.label)}</span><small>${choice.cost || 0}분</small></button>`).join("")}</div></nav>`;
}

export function renderGame(app, state) {
  if (state.ended || state.sceneId === "journal") return renderJournal(app, state);
  const scene = getScene(state);
  if (!scene) return renderError(app, "현재 장면을 찾지 못했어요. 하루를 안전하게 마칠 수 있도록 일지로 이동합니다.");
  const reacting = state.phase === "reaction";
  const clock = getCurrentTime(state);
  const type = viewType(scene, state);
  const useExploreMap = type === "explore";
  const studentsMarkup = renderCharacters(scene, state, reacting);
  const interactions = type === "explore" ? hotspotMarkup(scene, state) : "";
  const background = scene.background || "classroom-main";
  const displayBackground = (type === "explore" || type === "conversation") && state.interactionTarget === "door" ? "hallway" : background;
  const sceneImage = useExploreMap ? BACKGROUNDS["classroom-explore"] : BACKGROUNDS[displayBackground] || BACKGROUNDS["classroom-main"];
  const focusId = type === "explore" || scene.freeExplore || scene.investigation ? state.interactionTarget : reacting ? state.lastReaction?.focus : scene.speaker;
  const focusStudentIndex = scene.cast?.indexOf(focusId) ?? -1;
  const focusStudent = focusStudentIndex >= 0 ? studentById(focusId) : null;
  const focusX = focusStudent ? stagePosition(scene, state, focusStudent, focusStudentIndex).x : focusId === "teacher" || focusId === "teacherDesk" ? 12 : focusId === "door" ? 88 : 50;
  let dialogue = type === "explore" || type === "conversation" && (scene.freeExplore || scene.investigation)
    ? renderFreeControls(state, scene)
    : renderChoiceControls(state, scene);
  const dialoguePanel = type === "explore" ? dialogue : `<div class="vn-overlay ${type}">${dialogue}</div>`;
  const choices = type === "decision" ? renderDecisionChoices(scene) : "";
  const stageLayers = useExploreMap
    ? `<div class="explore-map"><div class="scene-background classroom-explore"></div><div class="scene-vignette"></div><div class="scene-light"></div><div class="focus-wash" aria-hidden="true"></div><div class="game-world"><div class="class-desk desk-one"></div><div class="class-desk desk-two"></div><div class="class-desk desk-three"></div><div class="spriting-stage">${studentsMarkup}</div><div class="foreground-layer" aria-hidden="true"></div></div><div class="scene-caption"><span>${escapeHtml(scene.place)}</span></div>${interactions}</div>`
    : `<div class="scene-background ${escapeHtml(displayBackground)}"></div><div class="scene-vignette"></div><div class="scene-light"></div><div class="focus-wash" aria-hidden="true"></div><div class="game-world"><div class="class-desk desk-one"></div><div class="class-desk desk-two"></div><div class="class-desk desk-three"></div><div class="spriting-stage">${studentsMarkup}</div><div class="foreground-layer" aria-hidden="true"></div></div><div class="scene-caption"><span>${escapeHtml(scene.place)}</span></div>${interactions}`;
  app.innerHTML = `<section class="screen game-screen game-screen-v06 view-${type} phase-${scene.investigation ? "investigate" : scene.freeExplore ? "explore" : reacting ? "reaction" : "decision"} ${state.interactionTarget ? "focus-selected" : ""}"><section class="game-canvas scene-enter" aria-label="${escapeHtml(scene.place)} 장면" style="--focus-x:${focusX}%">
      ${stageLayers}${choices}${dialoguePanel}
        <header class="immersive-hud"><div class="hud-story"><small>${escapeHtml(getScenario(state).title)}</small><b>${escapeHtml(scene.period)}</b></div><div class="hud-live" aria-label="현재 교실 상태"><div class="hud-live-item"><small>시각</small><b>${clock}</b></div><i></i><div class="hud-live-item hud-time"><small>남은 활동</small><b>${remainingTime(state)}</b></div><i></i><div class="hud-live-item hud-energy"><small>기운</small>${energyMarkup(state)}</div></div><div class="hud-menu">${state.labCase ? `<button data-action="labNotebook" aria-label="사건 기록 수첩" title="사건 기록 수첩">▤</button>` : ""}${state.dayPlan ? `<button data-action="dayNotebook" aria-label="오늘의 일과 수첩" title="오늘의 일과 수첩">▤</button>` : ""}<button data-action="pause" aria-label="일시정지">Ⅱ</button><button data-action="settings" aria-label="환경 설정">⚙</button><button data-action="fullscreen" aria-label="전체 화면">⛶</button></div></header>
      <footer class="canvas-footer"><span>${escapeHtml(state.modeName)}</span><small>${type === "decision" ? "선택 장면" : type === "reaction" ? "반응 장면" : type === "conversation" ? "대화 장면" : "탐색 장면"}</small><span class="keyboard-hint">${type === "decision" ? "1–4 선택" : "클릭/Enter 진행"}</span></footer>
    </section></section>`;
  const stage = app.querySelector(".scene-background");
  stage.style.setProperty("--scene-image", `url("${sceneImage}")`);
  stage.dataset.background = useExploreMap ? "classroom-explore" : displayBackground;
  stage.dataset.location = scene.place;
  if (state.noTypewriterOnce) {
    state.noTypewriterOnce = false;
    state.isTyping = false;
  } else beginDialogueTyping(app, state);
}

function humanName(id) { return studentById(id)?.name || id; }
function eventLine(event, index) {
  const time = event.time || "교실에서";
  const action = event.choice ? `“${escapeHtml(event.choice)}”` : escapeHtml(event.scene || "교실을 살펴봄");
  const result = event.result ? `<p>${escapeHtml(event.result)}</p>` : "";
  const cost = event.cost ? `<span class="journal-cost">${event.cost}분</span>` : "";
  return `<article class="journal-entry"><span class="journal-entry-time">${escapeHtml(time)}</span><b>${String(index + 1).padStart(2, "0")} · ${action}</b>${cost}${result}</article>`;
}

export function renderJournal(app, state) {
  const data = getJournalData(state);
  if (data.scenario.mode === "rehearsal") return renderRehearsalJournal(app, state, data);
  if (data.scenario.mode === "lab") return renderLabJournal(app, state, data);
  if (data.scenario.custom) return renderCustomJournal(app, state, data);
  const activeStudents = data.activeStudents.map((id) => {
    const student = studentById(id);
    const memory = data.students[id];
    const details = [...memory.conversations.slice(-1), ...memory.memories.slice(-2)].filter(Boolean);
    return `<div class="journal-student">${portraitMarkup(id)}<div><b>${escapeHtml(student.name)}</b><span>이번 플레이에서 확인한 기록</span><p>${details.map(escapeHtml).join(" · ") || "이야기에서 마주침"}</p></div></div>`;
  }).join("");
  const missingIds = STUDENTS.map((student) => student.id).filter((id) => !data.activeStudents.includes(id));
  const promiseLabels = { kept: "이행함", rescheduled: "다시 약속함", unkept: "이번 하루에는 이행하지 못함", open: "아직 남아 있음" };
  const promises = data.promises.length ? data.promises.map((promise) => `<li><b>${escapeHtml(humanName(promise.studentId))}</b> — ${escapeHtml(promise.label)} <span class="promise-status ${promise.status}">${promiseLabels[promise.status] || "상태 확인 필요"}</span></li>`).join("") : "<li>오늘 기록된 별도 약속은 없습니다.</li>";
  const unresolved = data.unresolved.length ? data.unresolved.map((item) => `<li><b>${escapeHtml(humanName(item.studentId))}</b> — ${escapeHtml(item.text)}</li>`).join("") : "<li>기록된 미해결 상황은 없습니다. 다음 수업에서 새롭게 확인할 내용이 있을 수 있어요.</li>";
  const perspectives = missingIds.length ? `이번 경로에서는 ${missingIds.map(humanName).join(", ")}을(를) 직접 만나지 못했습니다. 이번에 다 살피지 못한 상황이 있었다는 뜻이지, 그 학생의 생각을 추측할 수 있다는 뜻은 아닙니다.` : "여러 학생의 이야기를 들었지만, 직접 말하지 않은 아이에게도 남은 생각이 있을 수 있습니다.";
  const ending = data.dayPlan ? "오늘은 여러 일과 속에서 우선순위를 정하고, 남은 일은 다시 이어갈 시점으로 조정했습니다." : state.flags.endedWithSoraPlan ? "소라가 정한 참여 방법으로 하루를 마쳤습니다." : state.flags.endedWithDoyunPlan ? "도윤 모둠의 관찰 방법을 다음 수업으로 이어가며 마쳤습니다." : state.flags.endedWithQuestion ? "학생들의 질문을 다음 관찰로 남기며 마쳤습니다." : state.flags.endedWithClassNote ? "남은 질문을 기록하고 수업을 마쳤습니다." : "오늘의 수업을 마치고 내일 이어갈 단서를 남겼습니다.";
  const dayDecisions = data.history.filter((event) => event.type === "choice").map((event) => ({ choice: event.choice }));
  const daySchedule = data.dayPlan ? getDayScheduleView({ ...state, currentTime: data.finalTime }) : [];
  const dayScheduleMarkup = data.dayPlan ? `<section class="journal-section"><h2>오늘의 일과 시간표</h2><ol class="day-journal-schedule">${daySchedule.map((item) => `<li class="${item.status === "진행 중" ? "active" : item.status === "지나감" ? "passed" : ""}"><time>${String(Math.floor(item.at / 60)).padStart(2, "0")}:${String(item.at % 60).padStart(2, "0")}</time><span>${escapeHtml(item.label)}</span><small>${item.status}</small></li>`).join("")}</ol></section>` : "";
  const dayTaskMarkup = data.dayPlan ? `<section class="journal-section"><h2>하루의 할 일과 약속</h2><div class="day-task-list">${data.dayPlan.tasks.map((task) => `<article class="day-task-card ${task.status}"><div><b>${escapeHtml(task.label)}</b><span>${escapeHtml(task.timing)} · ${task.status === "done" ? "기록됨" : task.status === "deferred" ? "다음 시점으로 조정" : "이어갈 수 있음"}</span></div>${task.note ? `<p>${escapeHtml(task.note)}</p>` : ""}</article>`).join("")}</div><h3>학생과의 약속</h3><ul class="journal-list">${promises}</ul></section><section class="journal-section"><h2>동료와의 협력 및 휴식</h2><ul class="journal-list">${data.dayPlan.colleagueCollaborations.length ? data.dayPlan.colleagueCollaborations.map((item) => `<li>${escapeHtml(item.label)} · ${escapeHtml(item.time)}</li>`).join("") : "<li>이번 플레이에서 별도 협력 기록은 없습니다.</li>"}<li>${data.dayPlan.restTaken ? "하루 중 잠시 쉬는 시간을 가졌습니다." : "휴식 행동을 선택하지 않았습니다. 한 가지 경로의 기록이며 교사의 전문성을 평가하지 않습니다."}</li></ul></section>` : "";
  const dynamics = data.classroomDynamics;
  const dynamicNames = { sora: "소라", jiwoo: "지우", minjae: "민재", doyun: "도윤" };
  const dynamicEventNames = { "sora-request": "소라가 이전 대화를 기억하고 참여 방법을 먼저 요청함", "sora-followup": "소라와 미뤄 둔 약속을 다시 확인함", "doyun-request": "도윤이 이전 지원 경험을 바탕으로 도움을 요청함" };
  const dynamicsMarkup = dynamics ? `<section class="journal-section"><h2>선택이 다음 반응으로 이어진 과정</h2><p>이번 경로에서 관련된 학생의 반응과 주변 학생에게 연결된 영향을 정리했습니다. 이는 규칙 기반 시뮬레이션의 한 가지 가능성입니다.</p>${dynamics.reactions.length ? `<ul class="journal-list">${dynamics.reactions.map((item) => `<li><b>${escapeHtml(dynamicNames[item.target] || "교실")}</b> — ${escapeHtml(item.response)}${item.relatedStudents?.length ? `<br><small>함께 영향을 받은 학생: ${item.relatedStudents.map((id) => escapeHtml(dynamicNames[id] || id)).join(" · ")}</small>` : ""}</li>`).join("")}</ul>` : "<p>이번 경로에서는 동적 반응 기록이 없습니다.</p>"}<h3>새로 발생하거나 다시 이어진 사건</h3><ul class="journal-list">${dynamics.events.length ? dynamics.events.map((id) => `<li>${escapeHtml(dynamicEventNames[id] || id)}</li>`).join("") : "<li>조건을 충족해 추가된 사건은 없습니다.</li>"}</ul><h3>남은 요청과 다음 지원</h3><ul class="journal-list">${dynamics.openNeeds.length ? dynamics.openNeeds.map((item) => `<li><b>${escapeHtml(dynamicNames[item.studentId] || item.studentId)}</b> — ${escapeHtml(item.text)}</li>`).join("") : "<li>기록된 미해결 요청은 없습니다. 확인하지 못한 생각이 없다고 단정하지는 않습니다.</li>"}<li>${escapeHtml(dynamics.nextSupport)}</li></ul><p class="fiction-reminder">확인한 대사·행동과 아직 모르는 학생의 생각을 구분해 주세요. 내부 상태값은 게임 진행용이며 실제 학생을 측정하거나 진단하지 않습니다.</p></section>` : "";
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><span class="journal-stamp">5학년 2반 · 하루의 기록</span><h1 class="journal-title">${escapeHtml(data.scenario.title)}</h1><div class="journal-date">${escapeHtml(state.modeName)}　·　${escapeHtml(data.finalTime)}에 하루를 마치며</div>
    <p class="journal-opening">${escapeHtml(ending)} 이 기록은 이번 플레이에서 실제로 지나온 장면과 선택을 바탕으로 정리했습니다.</p>
    ${dayScheduleMarkup}
    <section class="journal-section"><h2>오늘 지나온 시간</h2><div class="journal-timeline">${data.history.map(eventLine).join("")}</div></section>
    ${dynamicsMarkup}
    ${dayTaskMarkup}
    <section class="journal-section"><h2>학생과 나눈 이야기</h2><div class="journal-students">${activeStudents || "<p>이번 경로에서 개별 상호작용한 학생은 없습니다.</p>"}</div></section>
    <section class="journal-section"><h2>남아 있는 약속</h2><ul class="journal-list">${promises}</ul></section>
    <section class="journal-section"><h2>아직 해결되지 않은 상황</h2><ul class="journal-list">${unresolved}</ul></section>
    ${data.teacherNotes.length ? `<section class="journal-section"><h2>교탁에 남긴 메모</h2><ul class="journal-list">${data.teacherNotes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul></section>` : ""}
    <section class="journal-section"><h2>이번에는 충분히 만나지 못한 관점</h2><p>${escapeHtml(perspectives)}</p></section>
    <section class="journal-section"><h2>다른 길을 상상해 보기</h2><p>이번 플레이에서 선택하지 않은 행동은 다른 학생, 장소, 사건으로 이어질 수 있었습니다. 같은 수업을 다시 시작하면 다른 학생에게 먼저 다가가거나, 쉬는 시간에 다른 공간을 눌러 새로운 장면을 확인해 보세요.</p>${renderRunComparison(data.previousRun, dayDecisions, dynamics)}</section>
    <section class="journal-section"><h2>내가 남기는 성찰 메모</h2><textarea class="reflection-note" data-journal-note placeholder="오늘 선택할 때 중요하게 생각한 점, 다음에 다시 살펴보고 싶은 장면을 적어보세요.">${escapeHtml(state.journalNote || "")}</textarea><small class="note-storage-status">${state.journalNoteSaved === false ? "브라우저 저장을 사용할 수 없어 메모는 현재 화면에만 남아 있습니다." : "메모는 이 시나리오에 연결해 이 브라우저에 저장됩니다."}</small></section>
    <section class="journal-section"><h2>다음에 생각해 볼 질문</h2><ul class="journal-list">${data.scenario.reflection.map((question) => `<li>${escapeHtml(question)}</li>`).join("")}</ul></section>
    ${renderReplayButtons(data)}
    <section class="journal-section"><h2>내일 이어갈 교육활동</h2><ul class="journal-list"><li>오늘 확인하지 못한 학생의 생각은 내일 다시 물어볼 수 있습니다.</li><li>다음 수업 준비와 학생 지원은 동료와 나누거나 새 시점으로 조정할 수 있습니다.</li><li>하루의 모든 일을 마치는 것이 좋은 교사의 기준은 아닙니다.</li></ul></section>
    <div class="fiction-reminder">이 일지는 가상의 시뮬레이션 기록입니다. 결과는 실제 학생의 반응을 예측하거나 교사의 전문성을 평가하지 않습니다. 점수·등급·순위는 제공하지 않습니다.</div>
    <p class="run-save-status">${escapeHtml(state.runSaveMessage || "플레이 기록 저장 여부는 환경 설정에서 바꿀 수 있습니다.")}</p><div class="journal-actions"><button class="primary" data-action="replay">다른 길로 다시 걷기</button><button data-action="print">일지 인쇄하기</button><button data-action="home">첫 화면으로</button></div></article></section>`;
}

function renderReplayButtons(data) {
  const replayable = data.replayable || [];
  if (!replayable.length) return "";
  return `<section class="journal-section"><h2>다른 갈래 다시 경험하기</h2><p>이 플레이에서 지나온 장면부터 다시 시작할 수 있어요.</p><div class="replay-points">${replayable.slice(0, 6).map((sceneId) => `<button data-replay-scene="${escapeHtml(sceneId)}">${escapeHtml(data.scenario.scenes[sceneId]?.period || sceneId)}부터 다시</button>`).join("")}</div></section>`;
}

function renderRunComparison(previousRun, currentDecisions, currentDynamics = null) {
  if (!previousRun) return `<p>같은 이야기를 다시 플레이하면 이번 선택과 이전 경로를 나란히 비교할 수 있습니다.</p>`;
  const previous = previousRun.decisions || [];
  const current = currentDecisions || [];
  const changed = current.filter((entry, index) => entry.choice !== previous[index]?.choice);
  const dynamicComparison = currentDynamics ? (() => {
    const oldDynamics = previousRun.dynamics;
    if (!oldDynamics) return `<small>동적 학생 반응은 이번 플레이부터 기록되어 이전 경로와 비교할 과거 반응이 없습니다.</small>`;
    const labels = { "sora-request": "소라의 참여 방법 요청", "sora-followup": "소라와의 약속 확인", "doyun-request": "도윤의 학습 도움 요청" };
    const oldEvents = oldDynamics.events || [];
    const nextEvents = currentDynamics.events || [];
    const oldResponses = (oldDynamics.log || []).filter((item) => item.response).map((item) => item.response);
    const nextResponses = (currentDynamics.reactions || []).map((item) => item.response);
    const listEvents = (items) => items.length ? items.map((id) => labels[id] || id).join(" · ") : "추가 사건 없음";
    const listResponses = (items) => items.length ? items.slice(0, 2).map((text) => `“${escapeHtml(text)}”`).join(" / ") : "기록된 동적 대사 없음";
    return `<small>추가 사건 · 이전: ${escapeHtml(listEvents(oldEvents))} / 이번: ${escapeHtml(listEvents(nextEvents))}</small><small>학생 반응 · 이전: ${listResponses(oldResponses)} / 이번: ${listResponses(nextResponses)}</small>`;
  })() : "";
  return `<div class="run-compare"><div><b>이전 플레이</b><p>${previous.map((entry) => escapeHtml(entry.choice)).join(" → ") || "선택 기록 없음"}</p></div><div><b>이번 플레이</b><p>${current.map((entry) => escapeHtml(entry.choice)).join(" → ") || "선택 기록 없음"}</p></div><small>${changed.length ? `다르게 선택한 지점 ${changed.length}곳 · 이어진 사건도 달라질 수 있습니다.` : "이번 경로의 선택이 이전 플레이와 같습니다."}</small>${dynamicComparison}</div>`;
}

function renderRehearsalJournal(app, state, data) {
  const setup = data.designLog.filter((item) => item.label && item.value);
  const actual = data.history.filter((event) => event.type === "choice" || event.type === "interaction");
  const students = data.activeStudents.map((id) => {
    const student = studentById(id);
    const memories = data.students[id]?.memories?.slice(-2) || [];
    return `<div class="journal-student">${portraitMarkup(id)}<div><b>${escapeHtml(student?.name || id)}</b><span>플레이에서 확인한 내용</span><p>${memories.map(escapeHtml).join(" · ") || "수업 장면에서 만남"}</p></div></div>`;
  }).join("");
  const planChanges = data.designLog.filter((item) => item.actual || item.nextStep);
  const runDecisions = actual.map((event) => ({ choice: event.choice }));
  app.innerHTML = `<section class="screen journal-screen"><article class="journal rehearsal-journal"><span class="journal-stamp">수업 리허설 · 수업 후 기록</span><h1 class="journal-title">${escapeHtml(data.scenario.title)}</h1><div class="journal-date">5학년 2반 · ${escapeHtml(data.finalTime)}에 돌아봄</div>
    <p class="journal-opening">오늘 설계한 수업은 교실에서 이렇게 흘러갔습니다. 계획과 다른 장면은 수정할 점을 발견하는 자료일 뿐, 성공이나 실패 점수가 아닙니다.</p>
    <section class="journal-section"><h2>처음 세운 수업 설계</h2><ul class="journal-list">${setup.length ? setup.map((item) => `<li><b>${escapeHtml(item.label)}</b> — ${escapeHtml(item.value)}</li>`).join("") : "<li>설계 선택을 기록하지 않았습니다.</li>"}</ul></section>
    <section class="journal-section"><h2>실제 수업에서 일어난 일</h2><div class="journal-timeline">${actual.map(eventLine).join("")}</div></section>
    <section class="journal-section"><h2>계획과 달라진 지점</h2><ul class="journal-list">${planChanges.length ? planChanges.map((item) => `<li>${escapeHtml(item.actual || item.nextStep)}</li>`).join("") : `<li>처음 계획은 ${setup.map((item) => escapeHtml(item.value)).join(", ") || "수업 설계"}였고, 실제 진행은 위의 기록과 같이 이어졌습니다.</li>`}</ul></section>
    <section class="journal-section"><h2>학생의 참여 과정</h2><div class="journal-students">${students || "<p>이번 경로에서 상호작용한 학생 기록이 없습니다.</p>"}</div></section>
    <section class="journal-section"><h2>다시 설계해 보기</h2>${renderRunComparison(data.previousRun, runDecisions)}</section>
    <section class="journal-section"><h2>다음 수업을 위한 성찰 질문</h2><ul class="journal-list">${data.scenario.reflection.map((question) => `<li>${escapeHtml(question)}</li>`).join("")}</ul></section>
    <section class="journal-section"><h2>교사 메모</h2><textarea class="reflection-note" data-journal-note placeholder="다음 수업에서 바꾸거나 이어가고 싶은 점을 적어보세요.">${escapeHtml(state.journalNote || "")}</textarea><small class="note-storage-status">${state.journalNoteSaved === false ? "브라우저 저장을 사용할 수 없어 메모는 현재 화면에만 남아 있습니다." : "메모는 이 시나리오에 연결해 이 브라우저에 저장됩니다."}</small></section>
    ${renderReplayButtons(data)}<div class="fiction-reminder">가상의 시뮬레이션 기록입니다. 학생의 실제 행동이나 교사의 전문성을 예측·평가하지 않습니다.</div>
    <p class="run-save-status">${escapeHtml(state.runSaveMessage || "플레이 기록 저장 여부는 환경 설정에서 바꿀 수 있습니다.")}</p><div class="journal-actions"><button class="primary" data-action="replay">수업 다시 설계하기</button><button data-action="print">일지 인쇄하기</button><button data-action="home">첫 화면으로</button></div></article></section>`;
}

function renderLabJournal(app, state, data) {
  const decisions = data.history.filter((event) => event.type === "choice").map((event) => ({ choice: event.choice }));
  const kinds = [
    ["student-report", "당사자가 전달한 이야기"], ["peer-report", "다른 학생이 전달한 이야기"], ["witness-report", "목격 학생의 기억"], ["witness-fact", "목격 학생이 직접 본 장면"], ["context-fact", "상황 자료에서 확인한 내용"], ["document-comparison", "가상 자료 비교"], ["safety-check", "안전 및 보호 확인"], ["direct-fact", "교사가 직접 확인한 내용"], ["observed-dialogue", "함께 나눈 대화"], ["teacher-inference", "교사의 잠정 해석"], ["question-reflection", "질문 방식에 대한 기록"], ["confirmed-rule", "보호 원칙"], ["teacher-record", "교사 기록"],
  ];
  const evidence = data.caseEvidence || [];
  const evidenceMarkup = kinds.map(([type, title]) => {
    const items = evidence.filter((item) => item.type === type);
    return `<div class="evidence-kind"><b>${escapeHtml(title)}</b>${items.length ? `<ul class="journal-list">${items.map((item) => `<li>${escapeHtml(item.text)} <small>— ${escapeHtml(item.source || "출처 미기록")} · ${escapeHtml(item.checkedAt || "시각 미확인")}</small></li>`).join("")}</ul>` : `<p>이번 경로에서 확인되지 않았습니다.</p>`}</div>`;
  }).join("");
  const unknowns = [];
  const unknownItems = labProfileUnknowns(data.labCase || state.labCase);
  unknowns.push(...unknownItems.filter((item) => !state.flags[item.flag]).map((item) => item.text));
  unknowns.push("확인하지 않은 학생의 의도나 추가 상황은 사실로 단정할 수 없습니다.");
  const actual = data.history.filter((event) => ["choice", "interaction", "judgment", "plan"].includes(event.type));
  const lab = data.labCase || state.labCase || {};
  const initialAssessment = lab.initialAssessmentAtStart || lab.initialAssessment || {};
  const hypothesisNames = (ids = []) => ids.length ? ids.map((id) => LAB_HYPOTHESES.find((item) => item.id === id)?.label || id).map(escapeHtml).join(" · ") : "이번 단계에서는 가능성을 특정하지 않고 판단을 유보했습니다.";
  const responseNames = (ids = []) => ids.length ? ids.map((id) => LAB_PLAN_ACTIONS.find((item) => item.id === id)?.label || id).map(escapeHtml).join(" · ") : "별도 조합 계획을 저장하지 않았습니다. 아래에서 직접 선택한 대응은 시간순 기록에 표시됩니다.";
  const judgmentTrail = (lab.judgmentChanges || []).map((change, index) => `<li>${index === 0 ? "처음" : "수정"} · ${escapeHtml(change.time || "시각 미확인")} — ${escapeHtml(hypothesisNames(change.to))}${change.note ? `<small> · ${escapeHtml(change.note)}</small>` : ""}</li>`).join("") || "<li>가능성 검토 기록이 없습니다. 판단 유보도 선택할 수 있습니다.</li>";
  const followups = data.history.filter((event) => event.type === "scene" && /후속|다음 활동|다음 시간/.test(event.scene || ""));
  const questionComparison = (previous) => {
    const oldQuestions = previous?.questions || [];
    const currentQuestions = [...(data.caseEvidence || []).filter((item) => item.sceneId === "case.open").map((item) => ({ choice: item.source })), ...data.history.filter((event) => event.type === "interaction" && event.sceneId === "case.open")].filter((item, index, all) => all.findIndex((candidate) => candidate.choice === item.choice) === index);
    if (!previous) return "이전 경로와 비교하려면 사건을 다시 플레이해 보세요.";
    const oldLabels = oldQuestions.map((item) => item.question || item.choice).filter(Boolean);
    const currentLabels = currentQuestions.map((item) => item.choice);
    const added = currentLabels.filter((item) => !oldLabels.includes(item));
    const omitted = oldLabels.filter((item) => !currentLabels.includes(item));
    return `<div class="lab-compare-grid"><div><b>이전 경로에서 확인한 질문</b><p>${oldLabels.map(escapeHtml).join(" · ") || "질문 기록 없음"}</p></div><div><b>이번 경로에서 확인한 질문</b><p>${currentLabels.map(escapeHtml).join(" · ") || "질문 기록 없음"}</p></div><small>이번에 더한 질문 ${added.length}개 · 이번에는 확인하지 않은 질문 ${omitted.length}개. 정보가 많을수록 더 좋은 선택이라는 뜻은 아닙니다.</small></div>`;
  };
  const supportEvidence = (data.caseEvidence || []).filter((item) => ["safety-check", "confirmed-rule", "direct-fact"].includes(item.type));
  app.innerHTML = `<section class="screen journal-screen"><article class="journal lab-journal"><span class="journal-stamp">의사결정 실험실 · CASE ${escapeHtml(lab.profile?.caseNumber || data.scenario.caseNumber || "01")} 사건 기록</span><h1 class="journal-title">${escapeHtml(data.scenario.title)}</h1><div class="journal-date">5학년 2반 · ${escapeHtml(data.finalTime)}에 기록</div>
    <p class="journal-opening">이 기록은 가상 시나리오에서 이번에 선택한 질문과 대응을 정리합니다. 진술과 교사가 직접 확인한 내용, 잠정 해석을 구분하며 사건의 정답을 판정하지 않습니다.</p>
    <section class="journal-section"><h2>1. 사건 접수 당시의 초기 판단</h2><ul class="journal-list"><li><b>처음 들은 진술</b> — ${escapeHtml(lab.statement || "처음 들은 이야기가 기록되지 않았습니다.")}</li><li><b>처음 알고 있던 점</b> — ${escapeHtml(initialAssessment.known || "초기 기록 없음")}</li><li><b>아직 모르는 점</b> — ${escapeHtml(initialAssessment.unknown || "초기 기록 없음")}</li><li><b>우려와 질문</b> — ${escapeHtml(initialAssessment.concern || "초기 기록 없음")} · ${escapeHtml(initialAssessment.nextQuestions || "")}</li>${(lab.assessmentChanges || []).map((change) => `<li><b>${escapeHtml(change.time || "시각 미확인")}에 수정</b> — ${escapeHtml(change.to.known)} · ${escapeHtml(change.to.unknown)}</li>`).join("")}</ul></section>
    <section class="journal-section"><h2>2. 처음과 나중에 검토한 가능성</h2><p><b>처음:</b> ${hypothesisNames(lab.initialHypotheses || [])}</p><p><b>마지막:</b> ${hypothesisNames(lab.hypotheses || [])}</p>${lab.hypothesisNote ? `<p>마지막 판단 메모 — ${escapeHtml(lab.hypothesisNote)}</p>` : ""}<ul class="journal-list">${judgmentTrail}</ul></section>
    <section class="journal-section"><h2>3. 선택한 질문과 확인 과정</h2><div class="journal-timeline">${actual.filter((event) => event.type === "interaction").map(eventLine).join("") || "<p>추가 질문이나 확인 행동을 선택하지 않았습니다.</p>"}</div></section>
    <section class="journal-section"><h2>정보의 출처를 나누어 보기</h2><div class="evidence-grid">${evidenceMarkup}</div></section>
    <section class="journal-section"><h2>아직 확인되지 않은 부분</h2><ul class="journal-list">${unknowns.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>
    <section class="journal-section"><h2>학생의 요구와 필요한 지원</h2><ul class="journal-list">${lab.responsePlan?.length ? lab.responsePlan.map((id) => `<li>${escapeHtml(LAB_PLAN_ACTIONS.find((item) => item.id === id)?.label || id)}</li>`).join("") : "<li>사건 수첩에서 별도 계획을 저장하지 않았습니다. 이번에 선택한 행동은 아래 시간순 기록에서 확인할 수 있습니다.</li>"}${supportEvidence.map((item) => `<li>${escapeHtml(item.text)} <small>— ${escapeHtml(item.source || "출처 미기록")} · ${escapeHtml(item.checkedAt || "시각 미확인")}</small></li>`).join("")}</ul>${state.flags.safetyProtocolUsed ? `<p>안전 우려가 드러나 학생 보호 절차와 책임 교직원 협력을 우선했습니다.</p>` : ""}</section>
    <section class="journal-section"><h2>대응 계획과 실제 개입</h2><p>${responseNames(lab.responsePlan || [])}</p>${lab.planNote ? `<p>계획 메모 — ${escapeHtml(lab.planNote)}</p>` : ""}<div class="journal-timeline">${actual.filter((event) => event.type === "plan" || event.type === "choice").map(eventLine).join("") || "<p>대응 계획 또는 개입 기록이 없습니다.</p>"}</div></section>
    <section class="journal-section"><h2>후속 관찰</h2><div class="journal-timeline">${followups.map(eventLine).join("") || "<p>후속 장면까지 진행하지 않았습니다.</p>"}</div><p>한 번의 대응으로 상황이 모두 해결되었다고 단정하지 않고, 다음 활동에서 참여와 안전을 다시 살펴봅니다.</p></section>
    <section class="journal-section"><h2>이전 판단과 이번 경로 비교</h2>${questionComparison(data.previousRun)}${data.previousRun ? `<p><b>이전 계획:</b> ${responseNames(data.previousRun.responsePlan || [])}<br><b>이번 계획:</b> ${responseNames(lab.responsePlan || [])}</p>` : ""}${renderRunComparison(data.previousRun, decisions)}</section>
    <section class="journal-section"><h2>앞으로 이어갈 확인과 지원</h2><ul class="journal-list"><li>확인되지 않은 의도는 열린 질문으로 남깁니다.</li><li>학생이 원하는 참여 방식과 안전을 다음 활동에서 다시 확인합니다.</li><li>필요할 때 관련 교직원과 협력하고, 새 정보가 생기면 판단과 계획을 수정합니다.</li></ul></section>
    <section class="journal-section"><h2>토론과 연수를 위한 질문</h2><ul class="journal-list">${data.scenario.reflection.map((question) => `<li>${escapeHtml(question)}</li>`).join("")}</ul></section>
    <section class="journal-section"><h2>교사 메모</h2><textarea class="reflection-note" data-journal-note placeholder="어떤 정보가 더 필요했는지, 다음에 누구를 만날지 적어보세요.">${escapeHtml(state.journalNote || "")}</textarea><small class="note-storage-status">${state.journalNoteSaved === false ? "브라우저 저장을 사용할 수 없어 메모는 현재 화면에만 남아 있습니다." : "메모는 이 시나리오에 연결해 이 브라우저에 저장됩니다."}</small></section>
    ${renderReplayButtons(data)}<div class="fiction-reminder">확인되지 않은 의도나 감정을 사실처럼 제시하지 않습니다. 안전과 권리 보호가 필요한 경우에는 수업 시간과 비교하지 않고 학교의 지원 절차를 우선합니다.</div>
    <p class="run-save-status">${escapeHtml(state.runSaveMessage || "플레이 기록 저장 여부는 환경 설정에서 바꿀 수 있습니다.")}</p><div class="journal-actions"><button class="primary" data-action="replay">사건 다시 살펴보기</button><button data-action="print">기록 인쇄하기</button><button data-action="home">첫 화면으로</button></div></article></section>`;
}

function labProfileUnknowns(lab) {
  const unknowns = lab?.profile?.unknowns;
  if (!unknowns) return [];
  return Object.entries(unknowns).map(([flag, value]) => ({ flag, text: typeof value === "string" ? value : value.text }));
}

function renderCustomJournal(app, state, data) {
  const context = data.scenario.customContext;
  const decisions = data.history.filter((event) => event.type === "choice" || event.type === "interaction");
  const design = data.designLog;
  const deviations = design.filter((entry) => entry.actual);
  const alternatives = data.history.filter((entry) => entry.type === "choice" && entry.alternatives?.length);
  app.innerHTML = `<section class="screen journal-screen"><article class="journal custom-journal"><span class="journal-stamp">나만의 교실 · 수업 후 기록</span><h1 class="journal-title">${escapeHtml(data.scenario.title)}</h1><div class="journal-date">${escapeHtml(context.grade)}학년 ${escapeHtml(context.subject)} · ${escapeHtml(data.finalTime)}에 돌아봄</div>
    <p class="journal-opening">설정한 목표 “${escapeHtml(context.objective)}”를 중심으로 교실에서 일어난 일을 정리했습니다. 이 시뮬레이션은 가능한 상황을 미리 살펴보는 이야기이며 실제 수업의 결과를 예측하지 않습니다.</p>
    <section class="journal-section"><h2>처음 설정한 수업</h2><ul class="journal-list"><li>주제 — ${escapeHtml(context.topic)}</li><li>활동 — ${escapeHtml(ACTIVITY_OPTIONS.find((item) => item.id === context.activity)?.label || context.activity)}</li><li>예정 시간 — ${context.duration}분</li><li>포함한 상황 — ${context.situations.map((id) => ISSUE_OPTIONS.find((item) => item.id === id)?.label || id).map(escapeHtml).join(" · ")}</li>${context.context ? `<li>추가 메모 — ${escapeHtml(context.context)}</li>` : ""}</ul></section>
    <section class="journal-section"><h2>실제로 지나온 장면</h2><div class="journal-timeline">${decisions.map(eventLine).join("")}</div></section>
    <section class="journal-section"><h2>계획과 달라진 점</h2><ul class="journal-list">${deviations.length ? deviations.map((entry) => `<li>${escapeHtml(entry.actual)}</li>`).join("") : `<li>계획한 목표를 바탕으로 활동이 이어졌습니다. 다음에는 학생별 참여 과정도 함께 확인할 수 있습니다.</li>`}</ul></section>
    <section class="journal-section"><h2>다시 검토할 수업 계획</h2>${renderRunComparison(data.previousRun, decisions.map((event) => ({ choice: event.choice })))}</section>
    <section class="journal-section"><h2>다음 수업 전에 확인할 질문</h2><ul class="journal-list">${data.scenario.reflection.map((question) => `<li>${escapeHtml(question)}</li>`).join("")}</ul></section>
    <section class="journal-section"><h2>교사의 성찰 메모</h2><textarea class="reflection-note" data-journal-note placeholder="다음 실제 수업 전에 확인하거나 바꾸고 싶은 점을 적어보세요.">${escapeHtml(state.journalNote || "")}</textarea><small class="note-storage-status">${state.journalNoteSaved === false ? "브라우저 저장을 사용할 수 없어 메모는 현재 화면에만 남아 있습니다." : "메모는 시나리오별로 이 브라우저에 저장됩니다. 플레이 경로 저장과는 별도예요."}</small></section>
    ${renderReplayButtons(data)}<div class="fiction-reminder">이 시나리오는 ${escapeHtml(state.customGenerationMethod || "규칙·템플릿 기반 생성 (AI 미사용)")}입니다. 실제 학생의 개인정보를 받거나 AI로 학생 행동을 예측하지 않습니다.</div>
    <p class="run-save-status">${escapeHtml(state.runSaveMessage || "플레이 기록 저장 여부는 환경 설정에서 바꿀 수 있습니다.")}</p><div class="journal-actions"><button class="primary" data-action="replay">같은 설정으로 다시 플레이</button><button data-action="print">일지 인쇄하기</button><button data-action="home">첫 화면으로</button></div></article></section>`;
}

export function renderError(app, message) {
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><h1 class="journal-title">교실로 돌아가기</h1><p>${escapeHtml(message)}</p><button class="enter-class" data-action="home">첫 화면으로</button></article></section>`;
}

export function renderGuide(root) {
  root.innerHTML = `<div class="veil guide-veil" role="dialog" aria-modal="true" aria-labelledby="guideTitle"><div class="pause-panel guide-panel"><h2 id="guideTitle">오늘도, 교실 안내</h2><p class="guide-lead">교실에서는 매일 크고 작은 선택의 순간을 마주합니다. 계획했던 수업이 예상과 다르게 흘러가기도 하고, 학생의 작은 말 한마디가 하루의 방향을 바꾸기도 합니다.</p><p>‘오늘도, 교실’은 다양한 교실 상황을 경험하고 교사의 교육적 판단과 선택을 돌아보는 분기형 교육 시뮬레이션 게임입니다. 정해진 정답을 찾기보다 서로 다른 선택이 만들어 내는 교실의 모습을 경험하고, 자신의 교육적 판단을 성찰할 수 있습니다.</p>
    <section class="guide-section"><h3>게임 모드</h3><ul><li><b>교사의 하루</b> — 수업부터 쉬는 시간, 학생과의 대화까지. 교실에서 마주하는 다양한 상황 속에서 나만의 하루를 만들어 갑니다.</li><li><b>수업 리허설</b> — 수업을 설계하고 예상하지 못한 학생 반응과 돌발 상황에 대응하며 수업을 미리 경험합니다.</li><li><b>교실 의사결정 실험실</b> — 하나의 교실 사건을 여러 관점에서 살펴보고, 제한된 정보 속에서 교육적 판단을 내립니다.</li><li><b>나만의 교실</b> — 학년, 교과, 수업 주제와 교실 상황을 설정해 나만의 가상 수업 시나리오를 만들고 플레이합니다. 생성은 규칙 및 템플릿 기반이며 생성형 AI는 연결되어 있지 않습니다.</li></ul></section>
    <section class="guide-section"><h3>처음 플레이할 때</h3><ul><li>학생이나 교실 공간을 선택해 상황과 확인 가능한 행동을 살펴보세요.</li><li>교사의 대응을 선택하면 이후 이야기와 학생의 반응이 달라질 수 있습니다.</li><li>행동에 따라 게임 안의 시간이 흐르며, 이전 선택은 뒤이어 일어나는 사건에 영향을 줄 수 있습니다.</li><li>게임이 끝나면 교사 일지에 선택과 생각을 적고, 다른 선택으로 다시 플레이할 수 있습니다.</li></ul></section>
    <section class="guide-section"><h3>교육적 활용</h3><ul><li><b>현직 교사</b> — 수업 설계, 학생 참여, 생활지도 등 일상적인 교실 상황에서 여러 대응 가능성을 살펴보고 교육적 판단을 성찰할 수 있습니다.</li><li><b>예비교사</b> — 가상의 교실 상황을 경험하며 교사의 역할과 의사결정 과정을 살펴볼 수 있습니다.</li><li><b>교원연수·학습공동체</b> — 같은 시나리오를 다르게 플레이하고 선택 이유와 결과를 비교하는 토론 자료로 활용할 수 있습니다.</li></ul><p class="guide-process">개별 플레이 → 선택과 결과 확인 → 교사 일지 작성 → 동료와 토론 → 실제 교육활동 성찰</p></section>
    <section class="guide-section"><h3>이용 및 개인정보</h3><ul><li>학생, 사건, 대화는 모두 가상의 설정입니다. 게임 결과는 실제 학생의 행동이나 수업 효과를 예측하지 않으며, 교사의 전문성을 점수화하거나 평가하지 않습니다.</li><li>실제 학생의 이름, 학급 명단, 상담 기록 등 개인정보를 입력하지 마세요.</li><li>저장한 플레이 기록, 교사 메모, 사용자 제작 시나리오와 환경 설정은 현재 브라우저 내부 저장소(localStorage)에 저장됩니다. 플레이 기록은 환경 설정에 따라 저장할 수 있습니다.</li><li>플레이 기록과 메모는 메뉴의 기록 삭제 기능으로, 사용자 제작 시나리오는 시나리오 보관함에서 삭제할 수 있습니다. 브라우저 데이터 삭제 또는 기기 변경 시 저장 내용이 유지되지 않을 수 있습니다.</li></ul></section>
     <p class="guide-credit">오늘도, 교실 · Version 1.3<br>기획·개발: 임성탄 · 제작 도구: 짓다(JITDA) · 2026<br>교육적 의사결정과 교사 성찰을 위한 교실 시뮬레이션 프로젝트</p>
    <div class="pause-buttons"><button data-action="closeOverlay">알겠어요</button></div></div></div>`;
}

export function renderPause(root) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="pauseTitle"><div class="pause-panel"><h2 id="pauseTitle">잠시, 숨 고르기</h2><p>교실의 시간은 멈췄어요.<br>이야기는 이 자리에서 기다리고 있습니다.</p><div class="pause-buttons"><button data-action="resume">교실로 돌아가기</button><button data-action="settings">환경 설정</button><button data-action="restart">이야기 처음부터</button><button data-action="home">첫 화면으로</button></div></div></div>`;
}

export function renderSettings(root, preferences) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="settingsTitle"><div class="pause-panel settings-panel"><h2 id="settingsTitle">환경 설정</h2><p>화면 효과와 소리 크기를 조정할 수 있어요.</p>
    <label class="setting-row"><span><b>효과음</b><small>선택과 화면 조작에 짧은 소리를 재생합니다</small></span><input type="checkbox" data-setting="sound" ${preferences.sound ? "checked" : ""}></label>
    <label class="setting-row setting-volume"><span><b>소리 크기</b><small>효과음 음량</small></span><input type="range" min="0" max="100" value="${preferences.volume}" data-setting="volume"></label>
    <label class="setting-row"><span><b>움직임 줄이기</b><small>대사 효과와 화면 전환을 간단하게 표시합니다</small></span><input type="checkbox" data-setting="reduceMotion" ${preferences.reduceMotion ? "checked" : ""}></label>
    <label class="setting-row"><span><b>완료 플레이 기록 저장</b><small>선택 시 전체 경로를 이 기기에 저장합니다. 끄면 경로 기록은 보관하지 않습니다.</small></span><input type="checkbox" data-setting="saveRuns" ${preferences.saveRuns ? "checked" : ""}></label>
    <div class="pause-buttons"><button data-action="fullscreen">전체 화면 전환</button><button data-action="clearRuns">저장한 플레이 기록 지우기</button><button data-action="closeOverlay">닫기</button></div></div></div>`;
}

export function renderClearRunsConfirm(root) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="clearRunsTitle"><div class="pause-panel"><h2 id="clearRunsTitle">저장 내용을 지울까요?</h2><p>저장된 완료 기록과 성찰 메모가 삭제됩니다.<br>직접 저장한 시나리오와 기본 게임은 유지됩니다.</p><div class="pause-buttons"><button data-action="confirmClearRuns">기록과 메모 지우기</button><button data-action="cancelClearRuns">취소</button></div></div></div>`;
}

export function renderCustomBuilder(app, form = DEFAULT_CUSTOM_FORM, errors = []) {
  const issues = ISSUE_OPTIONS.map((item) => `<label class="issue-option"><input type="checkbox" name="situations" value="${item.id}" ${form.situations.includes(item.id) ? "checked" : ""}><span>${escapeHtml(item.label)}</span></label>`).join("");
  app.innerHTML = `<section class="screen selection-screen custom-builder-screen"><header class="selection-top"><button class="back-button" data-action="home">← 첫 화면</button><span class="selection-label">나만의 교실 · 수업 준비 수첩</span></header>
    <h1 class="selection-title">이번 교실을 함께 준비해요</h1><p class="selection-desc">수업 조건과 경험하고 싶은 상황을 고르면, 준비된 이야기 조각을 조합해 플레이 가능한 시뮬레이션을 만듭니다.</p>
    <div class="builder-layout"><section class="builder-notebook"><div class="notebook-heading"><span>01</span><div><b>기본 설정</b><small>수업의 큰 틀을 정해요</small></div></div>
      <div class="builder-grid">
        <label class="builder-field"><span>학교급</span><select name="schoolLevel" data-custom-field><option selected>초등학교</option><option disabled>중학교 · 준비 중</option><option disabled>고등학교 · 준비 중</option></select><small>초등학교 5학년 2반 학생과 배경을 사용합니다.</small></label>
        <label class="builder-field"><span>학년</span><select name="grade" data-custom-field>${[1,2,3,4,5,6].map((grade) => `<option value="${grade}" ${String(grade) === String(form.grade) ? "selected" : ""}>${grade}학년</option>`).join("")}</select></label>
        <label class="builder-field"><span>교과</span><select name="subject" data-custom-field>${["국어","수학","사회","과학","도덕","미술","실과"].map((subject) => `<option ${subject === form.subject ? "selected" : ""}>${subject}</option>`).join("")}</select></label>
        <label class="builder-field"><span>수업 시간</span><select name="duration" data-custom-field>${[30,35,40,45,50,60].map((minutes) => `<option value="${minutes}" ${String(minutes) === String(form.duration) ? "selected" : ""}>${minutes}분</option>`).join("")}</select></label>
        <label class="builder-field field-wide"><span>시나리오 제목 <small>선택 입력</small></span><input name="title" data-custom-field maxlength="50" value="${escapeHtml(form.title || "")}" placeholder="비워두면 수업 주제를 제목으로 사용해요"></label>
        <label class="builder-field field-wide"><span>수업 주제</span><input name="topic" data-custom-field maxlength="60" value="${escapeHtml(form.topic)}" placeholder="예: 우리 동네의 변화"></label>
        <label class="builder-field field-wide"><span>수업 목표</span><input name="objective" data-custom-field maxlength="100" value="${escapeHtml(form.objective)}" placeholder="학생들이 수업에서 해보길 바라는 것을 적어요"></label>
        <label class="builder-field field-wide"><span>주요 활동 방식</span><select name="activity" data-custom-field>${ACTIVITY_OPTIONS.map((item) => `<option value="${item.id}" ${item.id === form.activity ? "selected" : ""}>${item.label} — ${item.detail}</option>`).join("")}</select></label>
      </div>
      <details class="builder-details"><summary>상세 설정과 추가 메모 · 상황 ${form.situations.length}개 선택</summary><div class="builder-extra">
        <fieldset class="issue-fieldset"><legend>경험하고 싶은 교실 상황 <small>최대 2개</small></legend><div class="issue-grid">${issues}</div><p class="field-hint" data-issue-hint>상황을 1~2개 고르면 해당 사건과 후속 장면이 포함됩니다.</p></fieldset>
        <label class="builder-field"><span>추가 수업 메모 <small>선택 입력 · 220자 이내</small></span><textarea name="context" data-custom-field maxlength="220" placeholder="예: 발표 시간이 짧고 모둠별 준비 속도가 달라요.">${escapeHtml(form.context)}</textarea></label>
      </div></details>
      <div class="privacy-card"><span class="privacy-lock">▣</span><p>실제 학생 이름, 명단, 상담 기록, 연락처 등은 입력하지 마세요. 파일 업로드는 제공하지 않으며, 가상 인물과 수업 상황만 사용합니다.</p></div>
      ${errors.length ? `<div class="builder-errors" role="alert"><b>시나리오를 만들 수 없습니다</b><ul>${errors.map((error) => `<li>${escapeHtml(error)}</li>`).join("")}</ul></div>` : ""}
      <div class="builder-actions"><button class="back-button" data-action="customVault">나의 시나리오 보관함</button><button class="enter-class" data-action="generateCustom">교실 시뮬레이션 만들기　→</button></div>
    </section><aside class="builder-side"><span class="side-kicker">이번 시나리오 생성 방식</span><h2>AI 없이, 준비된<br>이야기 조각으로</h2><p>선택한 교과·활동·상황에 맞는 가상 장면과 분기를 규칙 기반 템플릿으로 구성합니다.</p><ol><li>수업 목표와 활동 방식 반영</li><li>상황별 사건·대응·후속 장면 연결</li><li>시작·종료·장면 연결 검사 후 플레이</li></ol><div class="side-bottom">생성된 뒤에는 기존 게임처럼 직접 교실을 살펴보고 선택합니다.</div></aside></div></section>`;
}

export function renderCustomPreview(app, scenario, saved = false, saveError = false) {
  const context = scenario.customContext;
  const issueNames = context.situations.map((id) => ISSUE_OPTIONS.find((item) => item.id === id)?.label || id);
  app.innerHTML = `<section class="screen selection-screen custom-preview-screen"><header class="selection-top"><button class="back-button" data-action="customBuilder">← 설정으로 돌아가기</button><span class="selection-label">나만의 교실 · 생성 결과 미리보기</span></header>
    <h1 class="selection-title">${escapeHtml(scenario.title)}</h1><p class="selection-desc">아래 설정과 범주를 확인한 뒤 플레이하세요. 전체 분기와 결말은 공개하지 않습니다.</p>
    <div class="preview-layout"><article class="custom-preview-paper"><span class="journal-stamp">규칙·템플릿 기반 생성 · AI 미사용</span><dl class="custom-summary"><div><dt>학교·학년</dt><dd>${escapeHtml(context.schoolLevel)} ${escapeHtml(context.grade)}학년</dd></div><div><dt>교과·주제</dt><dd>${escapeHtml(context.subject)} · ${escapeHtml(context.topic)}</dd></div><div><dt>수업 목표</dt><dd>${escapeHtml(context.objective)}</dd></div><div><dt>시간·활동</dt><dd>${context.duration}분 · ${escapeHtml(ACTIVITY_OPTIONS.find((item) => item.id === context.activity)?.label || context.activity)}</dd></div></dl>
      <section class="journal-section"><h2>이번 교실에서 다룰 상황</h2><div class="situation-chips">${issueNames.map((name) => `<span>${escapeHtml(name)}</span>`).join("")}</div></section>
      ${context.context ? `<section class="journal-section"><h2>추가 메모</h2><p>${escapeHtml(context.context)}</p></section>` : ""}
      <div class="safety-note">등장인물과 수업 반응은 모두 가상입니다. 수업 중 실제 학생의 행동을 예측하거나 교육적 효과를 보장하지 않습니다.</div>
      ${saveError ? `<p class="save-error" role="alert">브라우저에 저장하지 못했습니다. 저장 공간을 확인하거나 저장 없이 플레이할 수 있습니다.</p>` : saved ? `<p class="save-success">나의 시나리오 보관함에 저장했습니다.</p>` : ""}
      <div class="journal-actions custom-preview-actions"><button class="primary" data-action="playCustom">이 설정으로 플레이　→</button>${saved ? `<span class="save-success">보관함에 저장됨</span>` : `<button data-action="saveCustom">나의 시나리오에 저장</button>`}<button data-action="editCustom">설정 수정</button><button data-action="generateCustom">다른 시나리오 만들기</button></div>
    </article><aside class="preview-aside"><b>플레이 안내</b><p>${Object.keys(scenario.scenes).length}개 장면으로 구성되어 있으며, 선택에 따라 경험하는 사건과 순서가 달라집니다.</p><p>기본 그래픽과 기존 5학년 2반 캐릭터를 사용합니다. 실제 학생 정보나 외부 AI API는 사용하지 않습니다.</p><span>검증 완료 · 시작과 종료 경로 확인</span></aside></div></section>`;
}

export function renderCustomVault(app, savedScenarios = []) {
  app.innerHTML = `<section class="screen selection-screen custom-vault-screen"><header class="selection-top"><button class="back-button" data-action="customBuilder">← 나만의 교실</button><span class="selection-label">이 기기에만 저장됩니다</span></header><h1 class="selection-title">나의 시나리오 보관함</h1><p class="selection-desc">직접 저장한 시나리오만 이 목록에 있습니다. 기본 콘텐츠는 여기서 삭제되지 않습니다.</p>
    ${savedScenarios.length ? `<div class="vault-list">${savedScenarios.map((entry) => `<article class="vault-entry"><div><span class="journal-stamp">${escapeHtml(entry.scenario.customContext.subject)} · ${entry.scenario.customContext.grade}학년</span><h2>${escapeHtml(entry.scenario.title)}</h2><p>${escapeHtml(entry.scenario.description)}</p><small>저장 ${escapeHtml(entry.savedAt || "이 기기")}</small></div><div class="vault-actions"><button data-vault-action="play" data-scenario-id="${escapeHtml(entry.scenario.id)}">플레이</button><button data-vault-action="edit" data-scenario-id="${escapeHtml(entry.scenario.id)}">설정으로 복사</button><button data-vault-action="duplicate" data-scenario-id="${escapeHtml(entry.scenario.id)}">복제</button><button data-vault-action="delete" data-scenario-id="${escapeHtml(entry.scenario.id)}">삭제</button></div></article>`).join("")}</div>` : `<div class="vault-empty"><span>✦</span><h2>아직 저장한 시나리오가 없어요</h2><p>먼저 수업 조건을 설정하고 시뮬레이션을 만든 뒤<br>미리보기에서 직접 저장할 수 있습니다.</p><button class="enter-class" data-action="customBuilder">새 시나리오 만들기</button></div>`}
     <div class="journal-actions"><button class="primary" data-action="customBuilder">새 시나리오 만들기</button><button data-action="home">첫 화면으로</button></div></section>`;
  for (const card of app.querySelectorAll(".vault-entry")) {
    const oldEdit = card.querySelector('[data-vault-action="edit"]');
    if (!oldEdit) continue;
    const rename = document.createElement("button");
    rename.type = "button";
    rename.dataset.vaultAction = "rename";
    rename.dataset.scenarioId = oldEdit.dataset.scenarioId;
    rename.textContent = "제목 바꾸기";
    oldEdit.before(rename);
    oldEdit.textContent = "설정 복사";
  }
}

export function renderCustomDeleteConfirm(root, title) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="deleteCustomTitle"><div class="pause-panel"><h2 id="deleteCustomTitle">이 시나리오를 삭제할까요?</h2><p>‘${escapeHtml(title)}’와 해당 시나리오의 저장 기록이 삭제됩니다.<br>기본 시나리오에는 영향을 주지 않습니다.</p><div class="pause-buttons"><button data-action="confirmDeleteCustom">삭제하기</button><button data-action="cancelDeleteCustom">취소</button></div></div></div>`;
}

export function renderCustomRename(root, title) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="renameCustomTitle"><div class="pause-panel"><h2 id="renameCustomTitle">시나리오 제목 바꾸기</h2><p>보관함에서 알아보기 쉬운 이름으로 바꿀 수 있어요.</p><label class="builder-field rename-field"><span>새 제목</span><input data-rename-custom-title maxlength="50" value="${escapeHtml(title)}"></label><div class="pause-buttons"><button data-action="confirmRenameCustom">제목 저장</button><button data-action="cancelRenameCustom">취소</button></div></div></div>`;
}

export function renderTimeTransition(root, message, time, background = "after-school") {
  const image = BACKGROUNDS[background] || BACKGROUNDS["classroom-after-school"];
  root.innerHTML = `<div class="day-veil" role="dialog" aria-modal="true" aria-labelledby="dayTransitionTitle"><div class="day-card" style="--transition-image:url('${image}')"><span class="day-card-kicker">학교의 하루는 계속 흘러갑니다</span><h2 id="dayTransitionTitle">그사이의 시간</h2><p>${escapeHtml(message)}</p><span class="day-card-time">${escapeHtml(time)}</span><button class="continue-button" data-action="continueTransition">이어서 보기　→</button></div></div>`;
}

export { STORY };
