import { CHAPTERS, STORY } from "./scenarios.js";
import { STUDENTS } from "./students.js";
import { getCurrentTime, getAvailableInteractions, getJournalData, getScene } from "./engine.js";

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
  "classroom-main": "/ai-images/classroom-scene.png", morning: "/ai-images/classroom-scene.png",
  sunny: "/ai-images/classroom-window-side.png", "window-group": "/ai-images/classroom-window-side.png",
  "rear-group": "/ai-images/classroom-window-side.png", recess: "/ai-images/school-hallway.png", hallway: "/ai-images/school-hallway.png",
  "classroom-recess": "/ai-images/classroom-scene.png", afternoon: "/ai-images/classroom-window-side.png",
  presentation: "/ai-images/classroom-scene.png", closing: "/ai-images/classroom-after-school.png",
  "after-school": "/ai-images/classroom-after-school.png",
};

function watchImage(path, onFailure) {
  const image = new Image();
  image.onerror = onFailure;
  image.src = path;
}
watchImage("/ai-images/student-sprite-sheet.png", () => document.body.classList.add("missing-student-art"));
watchImage("/ai-images/teacher-sprite.png", () => document.body.classList.add("missing-teacher-art"));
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

export function renderTitle(app) {
  app.innerHTML = `<section class="screen title-screen"><div class="title-backdrop"></div><div class="title-noise"></div><div class="title-layout">
    <div class="title-topline"><div class="title-mark"><span class="seal"><span>오늘</span></span><span>가상의 교실에서 만나는 하루</span></div><div class="title-top-actions"><button class="sound-toggle" data-action="settings">환경 설정</button><button class="sound-toggle" data-action="guide">게임 안내</button></div></div>
    <div class="title-content"><div class="title-copy"><p class="title-kicker">5학년 2반 · 오늘의 기록</p><h1 class="game-title">오늘도<span class="comma">,</span><br>교실</h1><div class="title-rule">당신의 선택이 교실의 하루를 바꿉니다</div><p class="title-slogan">아이들의 말에 귀 기울이는 하루</p></div>
      <nav class="menu-board" aria-label="게임 메뉴"><button class="menu-choice menu-primary" data-mode="day"><span>새로운 하루 시작<span class="menu-sub">교사의 하루 · 지금 플레이할 수 있어요</span></span></button><button class="menu-choice menu-coming" disabled><span>수업 리허설<span class="menu-sub">준비 중</span></span></button><button class="menu-choice menu-coming" disabled><span>교실 의사결정 실험실<span class="menu-sub">준비 중</span></span></button><button class="menu-choice" data-action="guide"><span>게임 안내<span class="menu-sub">이야기와 선택에 관하여</span></span></button></nav>
    </div><footer class="title-footer"><span class="fiction-note"><span class="pixel-moon">✦</span>등장인물과 이야기는 모두 가상입니다. 선택은 교사의 능력을 평가하거나 실제 학생의 행동을 예측하지 않습니다.</span><span>새로운 하루를 시작할 준비가 되었나요?</span></footer></div></section>`;
}

export function renderSelection(app, mode) {
  const modeName = mode === "day" ? "교사의 하루" : mode === "lab" ? "교실 의사결정 실험실" : "수업 리허설";
  const active = mode === "day";
  const context = active ? "종합 모드에서는 수업과 쉬는 시간, 학생과의 약속이 하루 동안 이어집니다." : mode === "lab" ? "이 모드는 특정 교실 상황을 짧게 비교하는 이야기로 준비 중입니다. 현재는 종합 모드만 플레이할 수 있어요." : "이 모드는 하나의 수업을 준비하고 마무리하는 이야기로 준비 중입니다. 현재는 종합 모드만 플레이할 수 있어요.";
  app.innerHTML = `<section class="screen selection-screen"><header class="selection-top"><button class="back-button" data-action="home">← 첫 화면</button><span class="selection-label">${modeName}</span></header>
    <h1 class="selection-title">${active ? "오늘의 하루를 시작합니다" : "이야기를 준비하고 있어요"}</h1><p class="selection-desc">${context}</p>
    <div class="chapter-list" role="list" aria-label="이야기 목록">${CHAPTERS.map((title, index) => `<div class="chapter-item ${active && index === 0 ? "current" : ""}"><span class="chapter-no">이야기 ${String(index + 1).padStart(2, "0")}</span><span class="chapter-name">${escapeHtml(title)}</span><span class="chapter-state">${active && index === 0 ? "오늘의 하루에서 플레이" : "아직 준비 중"}</span></div>`).join("")}</div>
    <p class="mode-context">${active ? "이번 버전은 첫 이야기 ‘계획대로 되지 않는 수업’을 중심으로 아침부터 하교까지 이어집니다." : "준비되지 않은 시나리오는 플레이 메뉴로 연결하지 않습니다."}</p>
    <div class="story-intro"><div class="story-poster pixel-scene"><span class="poster-tag">오늘의 이야기 · 5학년 2반</span><div class="poster-copy"><b>${active ? "계획대로 되지 않는 수업" : modeName}</b><span>교실의 신호를 따라 만들어 가는 하루</span></div></div><div class="story-details"><h2>${active ? "화단의 작은 생태계를 그려봅니다" : "다음 이야기를 준비하고 있어요"}</h2><p>${active ? "모둠 활동에서 시작된 작은 어려움은 쉬는 시간의 대화와 오후의 발표로 이어집니다. 교실을 직접 살펴보고, 누구에게 시간을 쓸지 선택해 보세요." : "이 모드는 종합 모드와 다른 고유한 진행 구조와 시나리오를 갖추어 준비한 뒤 공개할 예정입니다."}</p><div class="story-meta"><span>5학년 2반</span><span>${active ? "약 8~12분" : "준비 중"}</span><span>${active ? "분기형 이야기" : "비활성"}</span></div>${active ? `<button class="enter-class" data-action="cast">오늘의 교실 살펴보기　→</button>` : `<button class="enter-class" disabled>아직 플레이할 수 없어요</button>`}<div class="safety-note">하나의 정답이나 점수는 없습니다. 등장인물과 사건은 모두 가상이며, 학생의 안전과 존엄은 시간과 비교하는 선택지가 아닙니다.</div></div></div>
    ${active ? `<section class="class-roster"><div class="roster-heading"><h2>오늘 함께할 5학년 2반</h2><span>같은 아이들이 하루 동안 다시 만나요</span></div><div class="roster-grid">${STUDENTS.map((student) => `<div class="roster-person"><div class="mini-sprite">${spriteSvg(student)}</div><b>${student.name}</b><span>${escapeHtml(student.interest)}</span></div>`).join("")}</div></section>` : ""}</section>`;
}

export function renderCast(app) {
  app.innerHTML = `<section class="screen selection-screen"><header class="selection-top"><button class="back-button" data-action="selection">← 이야기 선택</button><span class="selection-label">오늘의 교실 · 5학년 2반</span></header><h1 class="selection-title">아이들을 먼저 만나봅니다</h1><p class="selection-desc">한 사람의 모습은 상황마다 달라질 수 있어요. 오늘의 소개는 작은 단서입니다.</p>
  <section class="class-roster cast-roster"><div class="roster-grid">${STUDENTS.map((student) => `<article class="roster-person"><div class="mini-sprite">${spriteSvg(student)}</div><b>${student.name}</b><span><i>관심</i>${escapeHtml(student.interest)}<br><i>표현</i>${escapeHtml(student.way)}<br><i>지금</i>${escapeHtml(student.situation)}<br><i>관계</i>${escapeHtml(student.relations)}</span></article>`).join("")}</div></section>
  <div class="story-intro cast-note"><div class="story-poster pixel-scene"><span class="poster-tag">오전 9:10</span><div class="poster-copy"><b>5학년 2반 교실</b><span>과학 시간, 화단 관찰 활동</span></div></div><div class="story-details"><h2>수업이 곧 시작됩니다</h2><p>소라와 민재, 지우와 하린, 도윤과 나래, 유찬. 각자 다른 방식으로 생각을 나누는 아이들이 기다리고 있습니다.</p><div class="safety-note">실제 학생 정보는 사용하지 않습니다. 이름과 인물, 상황은 모두 창작된 설정입니다.</div><button class="enter-class" data-action="start">수업 시작하기　→</button></div></div></section>`;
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
  if (state.freeRemaining > 0 || getScene(state)?.freeExplore) return `쉬는 시간 ${state.freeRemaining}분`;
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
  "lesson.opening": { minjae: [15, 7, .68], sora: [32, 10, .82], jiwoo: [49, 7, .7], harin: [66, 12, .85], doyun: [81, 8, .72], narae: [91, 11, .8] },
  "lesson.reteach": { harin: [50, 11, 1.04], sora: [33, 8, .72], minjae: [69, 7, .68] },
  "lesson.sora-noticed": { sora: [48, 11, 1.08], jiwoo: [29, 8, .7], harin: [73, 7, .68] },
  "lesson.doyun-materials": { doyun: [50, 10, 1.02], yuchan: [69, 7, .72], sora: [28, 7, .67] },
  "break.open": { sora: [26, 7, .72], doyun: [66, 8, .76], jiwoo: [46, 12, .84], yuchan: [83, 7, .7] },
  "second.sora": { sora: [50, 12, 1.08], jiwoo: [69, 8, .72], harin: [29, 7, .7], minjae: [84, 7, .68] },
  "second.doyun": { doyun: [50, 12, 1.08], yuchan: [29, 7, .7], narae: [72, 8, .76] },
  "second.class": { harin: [50, 12, 1], minjae: [28, 8, .72], jiwoo: [72, 8, .72], narae: [86, 7, .68] },
  "incident.observation-question": { yuchan: [50, 12, 1.08], sora: [32, 8, .76], jiwoo: [72, 7, .7] },
  "incident.doyun-materials": { narae: [50, 12, 1.04], doyun: [32, 8, .76], yuchan: [72, 7, .7] },
  "incident.doyun-collab": { doyun: [50, 12, 1], narae: [31, 8, .72], yuchan: [71, 7, .7] },
  "incident.class-sharing": { minjae: [50, 12, 1.02], harin: [28, 8, .72], narae: [72, 7, .7], sora: [86, 7, .65] },
  "incident.sora-followup": { sora: [53, 12, 1.08], jiwoo: [28, 8, .72] },
  "incident.doyun-followup": { doyun: [51, 12, 1.08], narae: [29, 8, .74] },
  "closing.shared": { sora: [33, 9, .8], yuchan: [55, 8, .74], harin: [75, 7, .7] },
  "closing.sora": { sora: [53, 10, .9], jiwoo: [29, 7, .7] },
  "closing.doyun": { doyun: [32, 8, .76], narae: [54, 11, .9], yuchan: [74, 7, .7] },
};

function stagePosition(scene, state, student, index) {
  const layout = SCENE_STAGING[scene.id] || {};
  const fallback = [15 + (index * 70 / Math.max(1, scene.cast.length - 1)), 7 + (index % 2) * 4, .72 + (index % 2) * .07];
  let [x, bottom, scale] = layout[student.id] || fallback;
  const focus = state.phase === "reaction" ? state.lastReaction?.focus : scene.speaker;
  if (focus === student.id && !layout[student.id]) [x, bottom, scale] = [50, 11, 1.04];
  return { x, bottom, scale, depth: Math.round(bottom * 10 + scale * 4) };
}

function renderCharacters(scene, state, reacting) {
  const mainSpeaker = scene.freeExplore && state.interactionTarget
    ? state.interactionTarget
    : state.phase === "reaction" ? state.lastReaction?.focus : scene.speaker;
  const cast = (scene.cast || []).map((id, index) => {
    const student = studentById(id);
    if (!student) return "";
    const studentState = state.students[id];
    const isFocus = mainSpeaker === id;
    const position = stagePosition(scene, state, student, index);
    const emotion = isFocus && state.phase === "reaction" ? state.lastReaction?.mood : null;
    const expression = emotion === "tense" ? "worried" : emotion === "warm" ? "bright" : derivedExpression(student, studentState, isFocus);
    return `<div class="character expression-${expression} ${isFocus ? "speaking" : ""} ${reacting && isFocus ? "reacting" : ""} ${scene.freeExplore && state.interactionTarget && !isFocus ? "background-character" : ""}" style="--char-x:${position.x}%;--char-bottom:${position.bottom}%;--char-scale:${position.scale};--char-depth:${position.depth};--coat:${student.shirt};--sprite-position:${escapeHtml(student.spriteCell || "0% 0%")};z-index:${position.depth}"><span class="speaker-tag ${isFocus ? "" : "hidden-tag"}">${student.name}</span>${spriteSvg(student, expression)}</div>`;
  }).join("");
  const teacherIsFocus = scene.freeExplore && state.interactionTarget
    ? state.interactionTarget === "teacherDesk"
    : state.phase === "reaction" ? state.lastReaction?.focus === "teacher" : scene.speaker === "teacher";
  const teacherX = teacherIsFocus ? 10 : 3;
  return `${cast}<div class="character teacher-sprite ${teacherIsFocus ? "speaking teacher-in-focus" : "teacher-in-scene"}" style="--char-x:${teacherX}%;--char-bottom:2%;--char-scale:${teacherIsFocus ? 1.05 : .92};--char-depth:3;z-index:3">${teacherIsFocus ? `<span class="speaker-tag">선생님</span>` : ""}${teacherSvg()}</div>`;
}

function hotspotMarkup(scene, state) {
  if (!scene.freeExplore) return "";
  const items = (scene.cast || []).map((id) => {
    const student = studentById(id);
    const available = findTargetInteractions(state, id).length > 0;
    const actions = findTargetInteractions(state, id);
    const hint = actions.length ? `${actions.map((action) => `${action.label} · ${action.cost}분`).join(", ")}` : "지금은 둘러보기만 할 수 있어요";
    const index = scene.cast.indexOf(id);
    const position = stagePosition(scene, state, student, index);
    return `<button class="hotspot student-hotspot ${available ? "has-action" : ""} ${state.interactionTarget === id ? "selected-hotspot" : ""}" style="--char-x:${position.x}%;--char-bottom:${position.bottom}%;" data-hotspot="${id}" title="${student.name} · ${hint}" aria-label="${student.name} 학생 살펴보기: ${hint}"><span>${student.name}<small>${available ? "대화 가능" : "살펴보기"}</small></span></button>`;
  });
  const props = [
    { id: "desk", label: "모둠 책상", cls: "hot-desk" },
    { id: "board", label: "칠판", cls: "hot-board" },
    { id: "teacherDesk", label: "교탁", cls: "hot-teacherdesk" },
    { id: "door", label: "교실 문·복도", cls: "hot-door" },
  ];
  return `${items.join("")}${props.map((prop) => `<button class="hotspot room-hotspot ${prop.cls} ${findTargetInteractions(state, prop.id).length ? "has-action" : ""} ${state.interactionTarget === prop.id ? "selected-hotspot" : ""}" data-hotspot="${prop.id}" title="${prop.label}" aria-label="${prop.label} 살펴보기"><span>${prop.label}<small>${findTargetInteractions(state, prop.id).length ? "살펴보기" : "둘러보기"}</small></span></button>`).join("")}`;
}

function portraitMarkup(studentId, expression = "calm") {
  const student = studentById(studentId);
  const propLabels = { desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" };
  if (propLabels[studentId]) return `<span class="dialogue-portrait prop-portrait prop-${studentId}" role="img" aria-label="${propLabels[studentId]}"><i></i></span>`;
  if (!student) return `<span class="dialogue-portrait teacher-portrait">${teacherSvg()}</span>`;
  return `<span class="dialogue-portrait portrait-${escapeHtml(expression)}"><span class="student-art expression-${escapeHtml(expression)}" style="--sprite-position:${escapeHtml(student.spriteCell || "0% 0%")};--skin:${student.skin};--fallback-shirt:${student.shirt}"></span></span>`;
}

function renderFreeControls(state, scene) {
  const selected = state.interactionTarget;
  const options = selected ? findTargetInteractions(state, selected) : [];
  const reaction = state.lastReaction;
  const bodyText = reaction?.text || scene.text;
  const thought = reaction?.thought || scene.inner;
  const firstVisit = !localStorage.getItem("classroom-v03-explore-intro");
  const firstHint = firstVisit ? `<p class="first-explore-hint">처음 교실을 살펴보는 중이에요. 학생이나 칠판·책상·교탁·문에 마우스를 올린 뒤 눌러보세요.</p>` : "";
  const interactionChoices = selected && options.length
    ? `<div class="choice-list interaction-options">${options.map((action) => `<button class="choice-button" data-interaction="${action.id}"><span class="choice-key">${action.cost}분</span>${action.label}</button>`).join("")}</div>`
    : selected ? `<div class="interaction-empty">여기서 할 수 있는 행동은 다 살펴봤어요. 다른 곳을 눌러보거나 다음 교시로 이동하세요.</div>` : `<div class="explore-hint">교실 속 학생이나 책상·칠판·교탁·문을 눌러 행동을 골라보세요.</div>`;
  return `<div class="dialogue-head free-head">${selected && studentById(selected) ? portraitMarkup(selected, derivedExpression(studentById(selected), state.students[selected], true)) : ""}<span class="speaker-name-block"><span class="dialogue-speaker">${selected ? escapeHtml(studentById(selected)?.name || ({ desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" }[selected] || "교실")) : "쉬는 시간"}</span><span class="speaker-kind">${selected ? "잠깐 이야기 나누기" : "교실을 살펴보는 중"}</span></span><span class="dialogue-rule"></span><span class="free-time-chip">남은 시간 ${state.freeRemaining}분</span>${reaction ? `<button class="skip-text" data-action="skipText" title="대사 전체 표시">대사 보기</button>` : ""}</div>
    <div class="dialogue-body"><p class="dialogue-text">${escapeHtml(bodyText)}</p>${thought ? `<p class="inner-thought">${escapeHtml(thought)}</p>` : ""}</div>${interactionChoices}
    ${firstHint}<div class="reaction-controls"><span class="reaction-note">학생의 안전이 걱정되면 먼저 살펴봅니다.</span><button class="continue-button" data-action="advance">${state.freeRemaining ? "쉬는 시간 계속하기" : "쉬는 시간 마치기"}　→</button></div>`;
}

function renderChoiceControls(state, scene) {
  if (state.phase === "reaction") {
    const focus = state.lastReaction?.focus;
    const mood = state.lastReaction?.mood === "warm" ? "bright" : state.lastReaction?.mood === "tense" ? "worried" : "thoughtful";
    const isStudent = Boolean(studentById(focus));
    const focusName = studentById(focus)?.name || ({ desk: "모둠 책상", board: "칠판", teacherDesk: "교탁", door: "교실 문" }[focus] || "교실");
    return `<div class="dialogue-head reaction-head">${isStudent ? portraitMarkup(focus, mood) : portraitMarkup(focus || "teacher")}<span class="speaker-name-block"><span class="dialogue-speaker">${escapeHtml(focusName)}</span><span class="speaker-kind">방금 선택한 뒤</span></span><span class="dialogue-rule"></span><button class="skip-text" data-action="skipText" title="대사 전체 표시">대사 보기</button></div>
      <div class="dialogue-body reaction-body"><p class="dialogue-text">${escapeHtml(state.lastReaction?.text || "교실의 다음 장면이 열립니다.")}</p></div>
      <div class="reaction-footer"><p class="result-whisper">${escapeHtml(state.lastReaction?.thought || "이 선택은 이후 장면에도 이어집니다.")}</p><div class="reaction-controls"><span class="reaction-note">이야기는 가능한 한 갈래로 이어집니다.</span><button class="continue-button" data-action="advance">장면 이어보기　→</button></div></div>`;
  }
  const variant = scene.textVariants?.find((item) => {
    const condition = item.when || {};
    if (condition.flag && !state.flags[condition.flag]) return false;
    if (condition.flags && !Object.entries(condition.flags).every(([key, value]) => Boolean(state.flags[key]) === value)) return false;
    if (condition.anyFlags && !condition.anyFlags.some((key) => state.flags[key])) return false;
    return true;
  });
  const displayText = variant?.text || scene.text;
  const displayInner = variant?.inner || scene.inner;
  const speakerExpression = scene.speaker === "teacher" ? "thoughtful" : derivedExpression(studentById(scene.speaker), state.students[scene.speaker], true);
  return `<div class="dialogue-head ${scene.speaker === "teacher" ? "teacher-head" : "student-head"}">${scene.speaker === "teacher" ? portraitMarkup("teacher") : portraitMarkup(scene.speaker, speakerExpression)}<span class="speaker-name-block"><span class="dialogue-speaker">${escapeHtml(getSpeakerName(scene.speaker))}</span><span class="speaker-kind">${scene.speaker === "teacher" ? "속으로" : "5학년 2반 · 지금 들려온 말"}</span></span><span class="dialogue-rule"></span><button class="skip-text" data-action="skipText" title="대사 전체 표시">대사 보기</button></div>
    <div class="dialogue-body"><p class="dialogue-text">${escapeHtml(displayText)}</p>${displayInner ? `<p class="inner-thought">${escapeHtml(displayInner)}</p>` : ""}</div>
    <div class="decision-prompt"><span class="decision-glyph">◆</span><span>이제 어떻게 할까요?</span></div><div class="choice-list">${scene.choices.map((choice, index) => `<button class="choice-button" data-choice="${choice.id}"><span class="choice-key">${index + 1}</span><span class="choice-copy">${escapeHtml(choice.label)}</span><span class="choice-cost">${choice.cost}분</span></button>`).join("")}</div>`;
}

export function renderGame(app, state) {
  if (state.ended || state.sceneId === "journal") return renderJournal(app, state);
  const scene = getScene(state);
  if (!scene) return renderError(app, "현재 장면을 찾지 못했어요. 하루를 안전하게 마칠 수 있도록 일지로 이동합니다.");
  const reacting = state.phase === "reaction";
  const clock = getCurrentTime(state);
  const speaker = reacting ? state.lastReaction?.focus : scene.speaker;
  const studentsMarkup = renderCharacters(scene, state, reacting);
  const interactions = scene.freeExplore ? hotspotMarkup(scene, state) : "";
  const dialogue = scene.freeExplore ? renderFreeControls(state, scene) : renderChoiceControls(state, scene);
  const background = scene.background || "classroom-main";
  const displayBackground = scene.freeExplore && state.interactionTarget === "door" ? "hallway" : background;
  const sceneImage = BACKGROUNDS[displayBackground] || BACKGROUNDS["classroom-main"];
  const timeJump = "";
  app.innerHTML = `<section class="screen game-screen phase-${scene.freeExplore ? "explore" : reacting ? "reaction" : "decision"} ${scene.freeExplore && state.interactionTarget ? "focus-selected" : ""}"><header class="game-topbar">
    <div class="chapter-crumb"><small>${escapeHtml(state.modeName)} · ${escapeHtml(STORY.title)}</small><b>${escapeHtml(scene.period)}</b></div>
    <div class="hud-center" aria-label="교실의 현재 상황"><div class="hud-piece time-piece"><span class="hud-icon">시각</span><span>${clock}</span></div><div class="hud-piece period-piece"><span class="hud-icon">일과</span><span>${escapeHtml(scene.period)}</span></div><div class="hud-piece"><span class="hud-icon">남은</span><span>${remainingTime(state)}</span></div><div class="hud-piece mood-piece"><span class="hud-icon">분위기</span><span class="room-mood">${moodText(state)}</span></div><div class="hud-piece"><span class="hud-icon">기운</span>${energyMarkup(state)}</div></div>
    <div class="game-actions"><button data-action="pause" aria-label="일시정지">Ⅱ</button><button data-action="pause" aria-label="메뉴">메뉴</button></div></header>
    <div class="playfield"><section class="scene-window scene-enter" aria-label="${escapeHtml(scene.place)} 장면"><div class="scene-background ${escapeHtml(displayBackground)}"></div><div class="scene-vignette"></div><div class="scene-light"></div><div class="focus-wash" aria-hidden="true"></div>
      <div class="scene-caption">${clock} · ${escapeHtml(scene.place)}</div><div class="classroom-clock">${clock.replace("오전 ", "").replace("오후 ", "")}<span class="clock-hands"></span></div>
       <div class="class-desk desk-one"></div><div class="class-desk desk-two"></div><div class="class-desk desk-three"></div><div class="room-props"></div><div class="spriting-stage">${studentsMarkup}</div>${interactions}${timeJump}<div class="ambient-note">${scene.freeExplore ? state.interactionTarget ? "선택한 곳의 행동을 확인해 보세요" : "교실을 둘러보며 살펴볼 곳을 고르세요" : `${escapeHtml(scene.place)} · ${escapeHtml(scene.period)}`}</div></section>
      <section class="dialogue-shell ${scene.freeExplore ? "free-dialogue" : ""}" aria-label="대화와 선택">${dialogue}</section></div>
    <footer class="game-foot"><span>${escapeHtml(state.modeName)}　·　이야기는 선택에 따라 다른 길로 이어집니다</span><span class="key-help">숫자키 1–3 선택　·　Enter 다음 장면　·　Esc 일시정지</span><button data-action="fullscreen" class="fullscreen-button" aria-label="전체 화면">전체 화면</button></footer></section>`;
  const stage = app.querySelector(".scene-background");
  stage.style.setProperty("--scene-image", `url("${sceneImage}")`);
  stage.dataset.background = displayBackground;
  stage.dataset.location = scene.place;
  const focusId = scene.freeExplore ? state.interactionTarget : reacting ? state.lastReaction?.focus : scene.speaker;
  const focusIndex = scene.cast?.indexOf(focusId);
  const focusStudent = focusIndex >= 0 ? studentById(focusId) : null;
  if (focusStudent) stage.parentElement.style.setProperty("--focus-x", `${stagePosition(scene, state, focusStudent, focusIndex).x}%`);
  else stage.parentElement.style.setProperty("--focus-x", "50%");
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
  const perspectives = missingIds.length ? `${missingIds.map(humanName).join(", ")}의 이야기는 이번 경로에서 충분히 만나지 못했습니다. 모든 학생을 한 번에 살피기 어려웠던 이유와 다음에 누구에게 다가갈지 생각해볼 수 있습니다.` : "여러 학생의 이야기를 들었지만, 직접 말하지 않은 아이에게도 남은 생각이 있을 수 있습니다.";
  const ending = state.flags.endedWithSoraPlan ? "소라가 정한 참여 방법으로 하루를 마쳤습니다." : state.flags.endedWithDoyunPlan ? "도윤 모둠의 관찰 방법을 다음 수업으로 이어가며 마쳤습니다." : state.flags.endedWithQuestion ? "학생들의 질문을 다음 관찰로 남기며 마쳤습니다." : state.flags.endedWithClassNote ? "남은 질문을 기록하고 수업을 마쳤습니다." : "오늘의 수업을 마치고 내일 이어갈 단서를 남겼습니다.";
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><span class="journal-stamp">5학년 2반 · 하루의 기록</span><h1 class="journal-title">오늘도, 교실</h1><div class="journal-date">${escapeHtml(state.modeName)}　·　${escapeHtml(data.finalTime)}에 하루를 마치며</div>
    <p class="journal-opening">${escapeHtml(ending)} 이 기록은 이번 플레이에서 실제로 지나온 장면과 선택을 바탕으로 정리했습니다.</p>
    <section class="journal-section"><h2>오늘 지나온 시간</h2><div class="journal-timeline">${data.history.map(eventLine).join("")}</div></section>
    <section class="journal-section"><h2>학생과 나눈 이야기</h2><div class="journal-students">${activeStudents || "<p>이번 경로에서 개별 상호작용한 학생은 없습니다.</p>"}</div></section>
    <section class="journal-section"><h2>남아 있는 약속</h2><ul class="journal-list">${promises}</ul></section>
    <section class="journal-section"><h2>아직 해결되지 않은 상황</h2><ul class="journal-list">${unresolved}</ul></section>
    ${data.teacherNotes.length ? `<section class="journal-section"><h2>교탁에 남긴 메모</h2><ul class="journal-list">${data.teacherNotes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul></section>` : ""}
    <section class="journal-section"><h2>이번에는 충분히 만나지 못한 관점</h2><p>${escapeHtml(perspectives)}</p></section>
    <section class="journal-section"><h2>다른 길을 상상해 보기</h2><p>이번 플레이에서 선택하지 않은 행동은 다른 학생, 장소, 사건으로 이어질 수 있었습니다. 같은 수업을 다시 시작하면 다른 학생에게 먼저 다가가거나, 쉬는 시간에 다른 공간을 눌러 새로운 장면을 확인해 보세요.</p></section>
    <section class="journal-section"><h2>내가 남기는 성찰 메모</h2><textarea class="reflection-note" data-journal-note placeholder="오늘 선택할 때 중요하게 생각한 점, 다음에 다시 살펴보고 싶은 장면을 적어보세요.">${escapeHtml(state.journalNote || "")}</textarea></section>
    <section class="journal-section"><h2>다음에 생각해 볼 질문</h2><p class="journal-question">오늘 제한된 시간 안에서 먼저 만난 학생과 아직 만나지 못한 학생은 누구였나요? 다음 수업에서 그 순서를 어떻게 바꾸고 싶나요?</p></section>
    <div class="fiction-reminder">이 일지는 가상의 시뮬레이션 기록입니다. 결과는 실제 학생의 반응을 예측하거나 교사의 전문성을 평가하지 않습니다. 점수·등급·순위는 제공하지 않습니다.</div>
    <div class="journal-actions"><button class="primary" data-action="replay">다른 길로 다시 걷기</button><button data-action="print">일지 인쇄하기</button><button data-action="home">첫 화면으로</button></div></article></section>`;
}

export function renderError(app, message) {
  app.innerHTML = `<section class="screen journal-screen"><article class="journal"><h1 class="journal-title">교실로 돌아가기</h1><p>${escapeHtml(message)}</p><button class="enter-class" data-action="home">첫 화면으로</button></article></section>`;
}

export function renderGuide(root) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="guideTitle"><div class="pause-panel"><h2 id="guideTitle">이야기와 선택에 관하여</h2><p>‘오늘도, 교실’은 실제 학생이 아닌 가상의 5학년 교실에서 하루를 경험하는 이야기입니다. 학생을 클릭하거나 교실 공간을 살펴보고, 남은 시간 안에서 누구와 이야기할지 선택해 보세요.</p><p>각 선택은 다른 사건과 학생의 기억으로 이어집니다. 하나의 정답은 없으며, 학생 안전과 권리를 살피는 일은 시간과 비교하는 선택지가 아닙니다.</p><div class="pause-buttons"><button data-action="closeOverlay">알겠어요</button></div></div></div>`;
}

export function renderPause(root) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="pauseTitle"><div class="pause-panel"><h2 id="pauseTitle">잠시, 숨 고르기</h2><p>교실의 시간은 멈췄어요.<br>이야기는 이 자리에서 기다리고 있습니다.</p><div class="pause-buttons"><button data-action="resume">교실로 돌아가기</button><button data-action="settings">환경 설정</button><button data-action="restart">이야기 처음부터</button><button data-action="home">첫 화면으로</button></div></div></div>`;
}

export function renderSettings(root, preferences) {
  root.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="settingsTitle"><div class="pause-panel settings-panel"><h2 id="settingsTitle">환경 설정</h2><p>화면 효과와 소리 크기를 조정할 수 있어요.</p>
    <label class="setting-row"><span><b>효과음</b><small>선택과 화면 조작에 짧은 소리를 재생합니다</small></span><input type="checkbox" data-setting="sound" ${preferences.sound ? "checked" : ""}></label>
    <label class="setting-row setting-volume"><span><b>소리 크기</b><small>효과음 음량</small></span><input type="range" min="0" max="100" value="${preferences.volume}" data-setting="volume"></label>
    <label class="setting-row"><span><b>움직임 줄이기</b><small>대사 효과와 화면 전환을 간단하게 표시합니다</small></span><input type="checkbox" data-setting="reduceMotion" ${preferences.reduceMotion ? "checked" : ""}></label>
    <div class="pause-buttons"><button data-action="fullscreen">전체 화면 전환</button><button data-action="closeOverlay">닫기</button></div></div></div>`;
}

export function renderTimeTransition(root, message, time, background = "after-school") {
  const image = BACKGROUNDS[background] || BACKGROUNDS["classroom-after-school"];
  root.innerHTML = `<div class="day-veil" role="dialog" aria-modal="true" aria-labelledby="dayTransitionTitle"><div class="day-card" style="--transition-image:url('${image}')"><span class="day-card-kicker">학교의 하루는 계속 흘러갑니다</span><h2 id="dayTransitionTitle">그사이의 시간</h2><p>${escapeHtml(message)}</p><span class="day-card-time">${escapeHtml(time)}</span><button class="continue-button" data-action="continueTransition">이어서 보기　→</button></div></div>`;
}

export { STORY };
