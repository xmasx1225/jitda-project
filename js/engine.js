import { STUDENTS, makeStudentStates } from "./students.js";
import { STORY } from "./scenarios.js";

const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value));
const clone = (value) => structuredClone(value);

function applyStudentPatch(target, patch) {
  if (!patch) return;
  for (const [key, value] of Object.entries(patch)) {
    if (key === "relationship") target.relationship = clamp(target.relationship + value);
    else if (key === "peers" && typeof value === "object") {
      for (const [peerId, delta] of Object.entries(value)) target.peers[peerId] = clamp((target.peers[peerId] || 50) + delta);
    } else if (["memories", "conversations", "promises", "unresolved"].includes(key)) {
      const values = Array.isArray(value) ? value : [value];
      target[key].push(...values.filter(Boolean));
    } else if (key === "unresolvedRemove") {
      target.unresolved = target.unresolved.filter((item) => !value.includes(item));
    } else target[key] = value;
  }
}

function applyEffect(state, effect = {}) {
  for (const [key, delta] of Object.entries(effect.class || {})) {
    if (key in state.classState) state.classState[key] = clamp(state.classState[key] + delta);
  }
  for (const [studentId, patch] of Object.entries(effect.students || {})) {
    const student = state.students[studentId];
    if (!student) continue;
    const safePatch = { ...patch };
    if (safePatch.memories) {
      const memory = Array.isArray(safePatch.memories) ? safePatch.memories : [safePatch.memories];
      student.memories.push(...memory);
      delete safePatch.memories;
    }
    applyStudentPatch(student, safePatch);
  }
  Object.assign(state.flags, effect.flags || {});
  for (const [studentId, conversation] of Object.entries(effect.conversations || {})) {
    state.students[studentId]?.conversations.push(conversation);
  }
  for (const [studentId, memory] of Object.entries(effect.memories || {})) {
    if (studentId === "teacher") state.teacherNotes.push(memory);
    else state.students[studentId]?.memories.push(memory);
  }
  if (effect.clearUnresolved) {
    for (const [studentId, items] of Object.entries(effect.clearUnresolved)) {
      const student = state.students[studentId];
      if (student) student.unresolved = student.unresolved.filter((item) => !items.includes(item));
    }
  }
  for (const promise of effect.promises || []) {
    const student = state.students[promise.studentId];
    const record = { ...promise, id: `promise-${state.promises.length + 1}`, status: "open", createdAt: state.elapsedMinutes };
    state.promises.push(record);
    student?.promises.push(record.id);
  }
  if (effect.promiseAction) {
    const pending = state.promises.find((promise) => promise.status === "open" || promise.status === "rescheduled");
    if (pending) {
      pending.status = effect.promiseAction === "keep" ? "kept" : "rescheduled";
      pending.updatedAt = state.elapsedMinutes;
      const owner = state.students[pending.studentId];
      if (owner) {
        if (effect.promiseAction === "keep") owner.unresolved = owner.unresolved.filter((item) => !item.includes("약속"));
      }
    }
  }
}

function conditionMatches(condition, state) {
  if (!condition) return true;
  if (condition.fallback) return true;
  if (condition.flag && !state.flags[condition.flag]) return false;
  if (condition.flags && !Object.entries(condition.flags).every(([key, value]) => Boolean(state.flags[key]) === value)) return false;
  if (condition.anyFlags && !condition.anyFlags.some((key) => state.flags[key])) return false;
  if (condition.notFlags?.some((key) => state.flags[key])) return false;
  if (condition.promiseStatus && !state.promises.some((promise) => promise.status === condition.promiseStatus)) return false;
  return true;
}

function timeTarget(scene) {
  if (!scene?.time || scene.time === "장면 이동") return null;
  const match = scene.time.match(/(오전|오후)\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  let hours = Number(match[2]);
  if (match[1] === "오후" && hours < 12) hours += 12;
  if (match[1] === "오전" && hours === 12) hours = 0;
  return hours * 60 + Number(match[3]);
}

export function validateStory(story = STORY) {
  const errors = [];
  if (!story.scenes[story.start]) errors.push(`시작 장면 없음: ${story.start}`);
  for (const scene of Object.values(story.scenes)) {
    if (scene.freeExplore) {
      for (const action of scene.interactions || []) if (action.next && !story.scenes[action.next]) errors.push(`${scene.id}: 잘못된 상호작용 이동 ${action.next}`);
      continue;
    }
    if (!scene.choices?.length) errors.push(`${scene.id}: 선택지가 없습니다`);
    for (const choice of scene.choices || []) {
      const routes = Array.isArray(choice.next) ? choice.next : [{ id: choice.next }];
      if (!routes.some((route) => route.id === "journal" || story.scenes[route.id])) errors.push(`${scene.id}/${choice.id}: 유효한 다음 장면이 없습니다`);
      for (const route of routes) if (route.id !== "journal" && !story.scenes[route.id]) errors.push(`${scene.id}/${choice.id}: 잘못된 장면 ${route.id}`);
    }
  }
  const visited = new Set();
  const queue = [story.start];
  while (queue.length) {
    const id = queue.shift();
    if (id === "journal" || visited.has(id) || !story.scenes[id]) continue;
    visited.add(id);
    const scene = story.scenes[id];
    if (scene.freeExplore) {
      queue.push("second.sora", "second.doyun", "second.class");
    } else {
      for (const choice of scene.choices || []) {
        const routes = Array.isArray(choice.next) ? choice.next : [{ id: choice.next }];
        for (const route of routes) if (route.id) queue.push(route.id);
      }
    }
  }
  for (const id of Object.keys(story.scenes)) if (!visited.has(id)) errors.push(`시작점에서 도달할 수 없는 장면: ${id}`);
  const canEnd = (id, seen = new Set()) => {
    if (id === "journal") return true;
    if (seen.has(id) || !story.scenes[id]) return false;
    seen.add(id);
    const scene = story.scenes[id];
    if (scene.freeExplore) return ["second.sora", "second.doyun", "second.class"].some((nextId) => canEnd(nextId, new Set(seen)));
    return (scene.choices || []).some((choice) => {
      const routes = Array.isArray(choice.next) ? choice.next : [{ id: choice.next }];
      return routes.some((route) => canEnd(route.id, new Set(seen)));
    });
  };
  if (!canEnd(story.start)) errors.push("종료 장면으로 이어지는 경로가 없습니다");
  return errors;
}

export function createGame(mode = "day") {
  const state = {
    mode,
    modeName: mode === "day" ? "교사의 하루" : mode === "lab" ? "교실 의사결정 실험실" : "수업 리허설",
    sceneId: STORY.start,
    phase: "choice",
    elapsedMinutes: 0,
    freeRemaining: 0,
    explorationUsed: [],
    interactionTarget: null,
    lastReaction: null,
    classState: { trust: 50, participation: 48, understanding: 44, energy: 80 },
    students: makeStudentStates(),
    flags: {},
    promises: [],
    teacherNotes: [],
    history: [],
    ended: false,
  };
  recordHistory(state, { sceneId: STORY.start, scene: STORY.scenes[STORY.start].period, type: "scene", speaker: "교실", choice: "수업이 시작됨", result: STORY.scenes[STORY.start].text, cost: 0, students: [] });
  return state;
}

export function getCurrentTime(state) {
  const absolute = STORY.startTime + state.elapsedMinutes;
  const hour24 = Math.floor(absolute / 60);
  const minute = absolute % 60;
  const period = hour24 >= 12 ? "오후" : "오전";
  const hour12 = hour24 % 12 || 12;
  return `${period} ${hour12}:${String(minute).padStart(2, "0")}`;
}

export function getScene(state) { return STORY.scenes[state.sceneId] || null; }

export function getAvailableInteractions(state) {
  const scene = getScene(state);
  if (!scene?.freeExplore) return [];
  return (scene.interactions || []).filter((action) => {
    if (state.explorationUsed.includes(action.id)) return false;
    if (!conditionMatches(action.requires, state)) return false;
    return state.freeRemaining >= action.cost;
  });
}

function recordHistory(state, item) {
  state.history.push({ id: `event-${state.history.length + 1}`, time: getCurrentTime(state), ...item });
}

function enterScene(state, sceneId) {
  if (sceneId === "journal") {
    state.ended = true;
    state.sceneId = "journal";
    state.phase = "journal";
    return { ok: true, ended: true };
  }
  let scene = STORY.scenes[sceneId];
  if (!scene) {
    state.ended = true;
    state.sceneId = "journal";
    state.phase = "journal";
    state.teacherNotes.push(`이동할 장면(${sceneId})을 찾지 못해 안전하게 하루를 마무리했습니다.`);
    return { ok: false, ended: true };
  }
  if (scene.conditions && !conditionMatches(scene.conditions, state)) {
    const fallbackId = sceneId.startsWith("closing.") ? "closing.class" : sceneId.startsWith("incident.") ? "incident.class-sharing" : sceneId.startsWith("second.") ? "second.class" : null;
    const fallback = fallbackId ? STORY.scenes[fallbackId] : null;
    if (fallback) scene = fallback;
    else {
      state.teacherNotes.push(`장면 조건이 맞지 않아 다음 시간으로 이동했습니다: ${sceneId}`);
      return enterScene(state, "closing.class");
    }
  }
  const target = timeTarget(scene);
  if (target !== null) state.elapsedMinutes = Math.max(state.elapsedMinutes, target - STORY.startTime);
  state.sceneId = sceneId;
  state.phase = "choice";
  state.interactionTarget = null;
  state.lastReaction = null;
  if (scene.freeExplore) state.freeRemaining = STORY.initialFreeMinutes;
  else if (state.freeRemaining > 0) state.freeRemaining = 0;
  recordHistory(state, { sceneId: scene.id, scene: scene.period, type: "scene", speaker: scene.speaker === "teacher" ? "교실" : scene.speaker, choice: "장면에 도착", result: scene.textVariants?.find((variant) => conditionMatches(variant.when, state))?.text || scene.text, cost: 0, students: scene.cast || [] });
  return { ok: true, ended: false };
}

export function beginGame(mode = "day") { return createGame(mode); }

export function selectChoice(state, choiceId) {
  const scene = getScene(state);
  if (!scene || scene.freeExplore || state.ended || state.phase !== "choice") return { ok: false, reason: "지금은 선택할 수 없습니다." };
  const choice = scene.choices?.find((item) => item.id === choiceId);
  if (!choice) return { ok: false, reason: "선택지를 찾지 못했습니다." };
  const cost = Math.max(0, choice.cost || 0);
  state.elapsedMinutes += cost;
  applyEffect(state, choice.effect);
  const routeList = Array.isArray(choice.next) ? choice.next : [{ id: choice.next }];
  const route = routeList.find((item) => item.id && conditionMatches(item.when, state));
  const nextId = route?.id || "journal";
  const nextScene = STORY.scenes[nextId];
  const reaction = {
    focus: choice.effect?.students ? Object.keys(choice.effect.students)[0] : scene.cast?.[0],
    mood: Object.values(choice.effect?.students || {}).some((patch) => patch.relationship > 0) ? "warm" : "thoughtful",
    text: choice.result,
    thought: choice.perspective || "선택의 결과는 교실의 다음 장면에 이어집니다.",
  };
  recordHistory(state, { sceneId: scene.id, scene: scene.title || scene.period, type: "choice", speaker: "교사", choice: choice.label, result: choice.result, nextId, cost, students: Object.keys(choice.effect?.students || {}) });
  state.phase = "reaction";
  state.lastReaction = reaction;
  state.pendingNext = nextId;
  return { ok: true, reaction, nextId };
}

export function performInteraction(state, actionId) {
  const scene = getScene(state);
  if (!scene?.freeExplore || state.phase !== "choice") return { ok: false, reason: "지금은 교실을 살펴볼 수 없습니다." };
  const action = getAvailableInteractions(state).find((item) => item.id === actionId);
  if (!action) return { ok: false, reason: "시간이 부족하거나 지금은 선택할 수 없는 행동입니다." };
  state.elapsedMinutes += action.cost;
  state.freeRemaining = Math.max(0, state.freeRemaining - action.cost);
  state.explorationUsed.push(action.id);
  applyEffect(state, action.effect);
  const actionText = action.textVariants?.find((variant) => conditionMatches(variant.when, state))?.text || action.text;
  for (const [studentId, memory] of Object.entries(action.memory || {})) {
    if (studentId === "teacher") state.teacherNotes.push(memory);
    else state.students[studentId]?.memories.push(memory);
  }
  recordHistory(state, { sceneId: scene.id, scene: scene.period, type: "interaction", speaker: action.target === "teacherDesk" ? "교사" : "교실", choice: action.label, result: actionText, target: action.target, cost: action.cost, students: Object.keys(action.effect?.students || {}) });
  state.lastReaction = { focus: action.target, mood: "warm", text: actionText, thought: `이 행동에 ${action.cost}분을 사용했습니다. 쉬는 시간 ${state.freeRemaining}분 남음.` };
  state.interactionTarget = action.target;
  return { ok: true, action };
}

export function continueStory(state) {
  if (state.ended) return { ok: false, ended: true };
  if (state.phase === "reaction") {
    const nextId = state.pendingNext;
    state.pendingNext = null;
    if (nextId === "break.open") state.flags.breakStarted = true;
    return enterScene(state, nextId);
  }
  const scene = getScene(state);
  if (scene?.freeExplore) {
    state.flags.breakUsed = true;
    state.history.push({ id: `event-${state.history.length + 1}`, time: getCurrentTime(state), sceneId: scene.id, scene: scene.period, type: "transition", speaker: "교사", choice: "쉬는 시간을 마치고 2교시로 이동", result: `남은 쉬는 시간 ${state.freeRemaining}분을 다음 수업 준비와 이동에 사용했습니다.`, cost: 0 });
    state.freeRemaining = 0;
    const nextId = state.flags.soraHeard || state.flags.soraDrawing ? "second.sora" : state.flags.doyunSupported ? "second.doyun" : "second.class";
    return enterScene(state, nextId);
  }
  return { ok: false, reason: "다음 장면으로 이동할 수 없습니다." };
}

export function selectHotspot(state, target) {
  const scene = getScene(state);
  if (!scene?.freeExplore) return { ok: false };
  const available = getAvailableInteractions(state).filter((action) => action.target === target);
  state.interactionTarget = target;
  if (!available.length) {
    state.lastReaction = { focus: target, mood: "thoughtful", text: "지금은 이곳에서 할 수 있는 행동이 없어요. 다른 학생이나 공간을 살펴보세요.", thought: `쉬는 시간 ${state.freeRemaining}분 남음.` };
  } else {
    state.lastReaction = { focus: target, mood: "thoughtful", text: "어떤 행동을 할지 골라주세요.", thought: `쉬는 시간 ${state.freeRemaining}분 남음. 행동을 마친 뒤 다른 곳도 살펴볼 수 있어요.` };
  }
  return { ok: true, actions: available };
}

export function findEndingRoute(state) {
  if (state.flags.soraPresented && state.flags.sharedObservation) return "closing.shared";
  if (state.flags.soraPromiseKept || state.flags.soraAgency) return "closing.sora";
  if (state.flags.doyunSupported) return "closing.doyun";
  return "closing.class";
}

export function isSceneReachable(state, sceneId) {
  const scene = STORY.scenes[sceneId];
  return Boolean(scene && (!scene.conditions || conditionMatches(scene.conditions, state)));
}

export function getJournalData(state) {
  const visited = new Set(state.history.map((event) => event.sceneId));
  const activeStudents = new Set();
  for (const event of state.history) {
    for (const id of event.students || []) activeStudents.add(id);
  }
  for (const [id, student] of Object.entries(state.students)) if (student.conversations.length || student.memories.length) activeStudents.add(id);
  return {
    history: state.history,
    promises: state.promises,
    unresolved: Object.entries(state.students).flatMap(([studentId, student]) => student.unresolved.map((text) => ({ studentId, text }))),
    students: state.students,
    activeStudents: [...activeStudents],
    visitedScenes: [...visited],
    teacherNotes: state.teacherNotes,
    finalTime: getCurrentTime(state),
    flags: state.flags,
  };
}

export { STUDENTS, STORY };
