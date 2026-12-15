import { makeStudentStates } from "./students.js";
import { STORY } from "./scenarios.js";
import { EXTRA_SCENARIOS } from "./scenarios-extra.js";
import { createLabCaseState } from "./lab-case.js";
import { createDayPlan, updateDayTask } from "./day-sim.js";
import { advanceClassroomDynamics, applyTeacherAction, buildDynamicsJournal, createClassroomDynamics, selectDynamicEvent } from "./classroom-dynamics.js";

export const SCENARIOS = [STORY, ...EXTRA_SCENARIOS];
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((scenario) => [scenario.id, scenario]));
export function registerScenario(scenario) {
  if (!scenario?.id) return { ok: false, errors: ["시나리오 ID가 없습니다."] };
  const errors = validateStory(scenario);
  if (errors.length) return { ok: false, errors };
  SCENARIO_BY_ID[scenario.id] = scenario;
  if (!SCENARIOS.some((item) => item.id === scenario.id)) SCENARIOS.push(scenario);
  return { ok: true, scenario };
}
export function unregisterCustomScenario(scenarioId) {
  const scenario = SCENARIO_BY_ID[scenarioId];
  if (!scenario?.custom) return false;
  delete SCENARIO_BY_ID[scenarioId];
  const index = SCENARIOS.findIndex((item) => item.id === scenarioId);
  if (index >= 0) SCENARIOS.splice(index, 1);
  return true;
}
export function getScenario(stateOrId = "day-one-classroom") {
  const id = typeof stateOrId === "string" ? stateOrId : stateOrId?.scenarioId || "day-one-classroom";
  return SCENARIO_BY_ID[id] || STORY;
}

const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value));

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
  Object.assign(state.setup, effect.setup || {});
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
  for (const task of effect.dayTasks || []) updateDayTask(state, { ...task, time: getCurrentTime(state) });
  if (effect.dayRest && state.dayPlan) state.dayPlan.restTaken = true;
  for (const collaboration of effect.dayCollaborations || []) {
    if (state.dayPlan) state.dayPlan.colleagueCollaborations.push({ ...collaboration, time: getCurrentTime(state) });
  }
  for (const [studentId, conversation] of Object.entries(effect.conversations || {})) {
    state.students[studentId]?.conversations.push(conversation);
  }
  for (const [studentId, memory] of Object.entries(effect.memories || {})) {
    if (studentId === "teacher") state.teacherNotes.push(memory);
    else state.students[studentId]?.memories.push(memory);
  }
  if (effect.evidence) state.caseEvidence.push(...(Array.isArray(effect.evidence) ? effect.evidence : [effect.evidence]));
  if (effect.clearUnresolved) {
    for (const [studentId, items] of Object.entries(effect.clearUnresolved)) {
      const student = state.students[studentId];
      if (student) student.unresolved = student.unresolved.filter((item) => !items.includes(item));
    }
  }
  for (const promise of effect.promises || []) {
    const student = state.students[promise.studentId];
    const record = { ...promise, id: promise.id || `promise-${state.promises.length + 1}`, status: "open", createdAt: state.elapsedMinutes };
    state.promises.push(record);
    student?.promises.push(record.id);
  }
  if (effect.promiseAction) {
    const instruction = typeof effect.promiseAction === "string" ? { action: effect.promiseAction } : effect.promiseAction;
    const pending = state.promises.find((promise) =>
      (!instruction.promiseId || promise.id === instruction.promiseId)
      && (!instruction.studentId || promise.studentId === instruction.studentId)
      && ["open", "rescheduled"].includes(promise.status)
    );
    if (pending) {
      pending.status = instruction.action === "keep" ? "kept" : "rescheduled";
      pending.updatedAt = state.elapsedMinutes;
      const owner = state.students[pending.studentId];
      if (owner) {
        if (instruction.action === "keep") owner.unresolved = owner.unresolved.filter((item) => item !== pending.label);
        else if (!owner.unresolved.includes(pending.label)) owner.unresolved.push(pending.label);
      }
    }
  }
}

function conditionMatches(condition, state) {
  if (!condition) return true;
  if (condition.fallback) return true;
  if (condition.flag && !state.flags[condition.flag]) return false;
  if (condition.flags && !Object.entries(condition.flags).every(([key, value]) => typeof value === "boolean" ? Boolean(state.flags[key]) === value : state.flags[key] === value)) return false;
  if (condition.anyFlags && !condition.anyFlags.some((key) => state.flags[key])) return false;
  if (condition.allChecked && !condition.allChecked.every((key) => state.checkedInfo.includes(key))) return false;
  if (condition.anyChecked && !condition.anyChecked.some((key) => state.checkedInfo.includes(key))) return false;
  if (condition.setup && !Object.entries(condition.setup).every(([key, value]) => state.setup[key] === value)) return false;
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

function normalizeRoutes(next) {
  if (Array.isArray(next)) return next;
  return typeof next === "string" ? [{ id: next }] : [];
}

function routeMatches(route, state, story = getScenario(state)) {
  if (!route?.id || (route.id !== "journal" && !story.scenes[route.id])) return false;
  return route.fallback === true || conditionMatches(route.when, state);
}

function resolveRoute(routes, state, story = getScenario(state)) {
  return routes.find((route) => routeMatches(route, state, story)) || null;
}

function finishGame(state) {
  state.ended = true;
  state.sceneId = "journal";
  state.phase = "journal";
  for (const promise of state.promises) {
    if (promise.status === "open") {
      promise.status = "unkept";
      promise.updatedAt = state.elapsedMinutes;
      const student = state.students[promise.studentId];
      if (student && !student.unresolved.includes(promise.label)) student.unresolved.push(promise.label);
    }
  }
  return { ok: true, ended: true };
}

export function validateStory(story = STORY) {
  const errors = [];
  if (!story || typeof story !== "object" || !story.scenes || typeof story.scenes !== "object") return ["시나리오 장면 자료가 올바르지 않습니다."];
  if (!story.id || !story.title || !story.mode || !story.description) errors.push("시나리오 기본 정보(ID·제목·모드·설명)가 빠져 있습니다");
  if (!Number.isFinite(story.startTime)) errors.push("시작 시간이 올바르지 않습니다");
  if (!story.scenes[story.start]) errors.push(`시작 장면 없음: ${story.start}`);
  if (!story.scenes[story.safeEnding]) errors.push(`안전한 마무리 장면이 없습니다: ${story.safeEnding}`);
  for (const scene of Object.values(story.scenes)) {
    if (scene.id && story.scenes[scene.id] !== scene) errors.push(`장면 키와 ID가 일치하지 않습니다: ${scene.id}`);
    if (scene.fallbackNext && !story.scenes[scene.fallbackNext]) errors.push(`${scene.id}: 잘못된 대체 장면 ${scene.fallbackNext}`);
    if (scene.fallbackNext && story.scenes[scene.fallbackNext]?.conditions && !story.scenes[scene.fallbackNext].conditions.fallback) errors.push(`${scene.id}: 대체 장면의 조건도 충족되지 않을 수 있습니다`);
    if (scene.conditions && !scene.conditions.fallback && !scene.fallbackNext) errors.push(`${scene.id}: 조건 장면의 대체 경로가 없습니다`);
    if (scene.freeExplore || scene.investigation) {
      const exitRoutes = scene.exitRoutes || scene.investigation?.exitRoutes;
      if (!exitRoutes?.some((route) => route.id === "journal" || story.scenes[route.id])) errors.push(`${scene.id}: 자유 행동 종료 경로가 없습니다`);
      if (exitRoutes?.some((route) => route.fallback) === false) errors.push(`${scene.id}: 자유 행동 종료의 기본 경로가 없습니다`);
      for (const action of scene.interactions || []) if (action.next && !story.scenes[action.next]) errors.push(`${scene.id}: 잘못된 상호작용 이동 ${action.next}`);
      continue;
    }
    if (!scene.choices?.length) errors.push(`${scene.id}: 선택지가 없습니다`);
    for (const choice of scene.choices || []) {
      const routes = normalizeRoutes(choice.next);
      if (!routes.some((route) => route.id === "journal" || story.scenes[route.id])) errors.push(`${scene.id}/${choice.id}: 유효한 다음 장면이 없습니다`);
      if (routes.length > 1 && !routes.some((route) => route.fallback)) errors.push(`${scene.id}/${choice.id}: 조건 분기에 기본 경로가 없습니다`);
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
    if (scene.freeExplore || scene.investigation) {
      for (const route of scene.exitRoutes || scene.investigation?.exitRoutes || []) if (route.id) queue.push(route.id);
    } else {
      for (const choice of scene.choices || []) {
        const routes = normalizeRoutes(choice.next);
        for (const route of routes) if (route.id) queue.push(route.id);
      }
    }
  }
  for (const id of Object.keys(story.scenes)) if (!visited.has(id)) errors.push(`시작점에서 도달할 수 없는 장면: ${id}`);
  const visiting = new Set();
  const visitedForCycle = new Set();
  const visit = (id) => {
    if (id === "journal" || !story.scenes[id]) return;
    if (visiting.has(id)) { errors.push(`무한 반복 가능성이 있는 분기: ${id}`); return; }
    if (visitedForCycle.has(id)) return;
    visiting.add(id);
    const scene = story.scenes[id];
    const routes = scene.freeExplore || scene.investigation
      ? scene.exitRoutes || scene.investigation?.exitRoutes || []
      : (scene.choices || []).flatMap((choice) => normalizeRoutes(choice.next));
    for (const route of routes) visit(route.id);
    visiting.delete(id);
    visitedForCycle.add(id);
  };
  visit(story.start);
  const canEnd = (id, seen = new Set()) => {
    if (id === "journal") return true;
    if (seen.has(id) || !story.scenes[id]) return false;
    seen.add(id);
    const scene = story.scenes[id];
    if (scene.freeExplore || scene.investigation) return (scene.exitRoutes || scene.investigation?.exitRoutes || []).some((route) => canEnd(route.id, new Set(seen)));
    return (scene.choices || []).some((choice) => {
      const routes = normalizeRoutes(choice.next);
      return routes.some((route) => canEnd(route.id, new Set(seen)));
    });
  };
  if (!canEnd(story.start)) errors.push("종료 장면으로 이어지는 경로가 없습니다");
  return errors;
}

export function validateAllScenarios(scenarios = SCENARIOS) {
  return Object.fromEntries(scenarios.map((scenario) => [scenario.id, validateStory(scenario)]));
}

export function createGame(mode = "day", scenarioId = STORY.id) {
  const scenario = getScenario(scenarioId);
  mode = scenario.mode || mode;
  const state = {
    scenarioId: scenario.id,
    mode,
    modeName: mode === "day" ? "교사의 하루" : mode === "lab" ? "교실 의사결정 실험실" : mode === "custom" ? "나만의 교실" : "수업 리허설",
    sceneId: scenario.start,
    phase: "choice",
    uiStage: "conversation",
    elapsedMinutes: 0,
    freeRemaining: 0,
    actionRemaining: 0,
    checkedInfo: [],
    caseEvidence: [],
    labCase: scenario.mode === "lab" ? createLabCaseState(scenario.scenes[scenario.start]?.text, scenario.labProfile || {}) : null,
    dayPlan: scenario.id === "day-one-classroom" ? createDayPlan() : null,
    classroomDynamics: scenario.id === "day-one-classroom" ? createClassroomDynamics() : null,
    dynamicScenes: {},
    journalNote: "",
    runId: `${scenario.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sceneSnapshots: {},
    setup: {},
    customContext: scenario.customContext || null,
    customGenerationMethod: scenario.generationMethod || null,
    designLog: [],
    explorationUsed: [],
    interactionTarget: null,
    lastReaction: null,
    classState: { trust: 50, participation: 48, understanding: 44, energy: 80, ...(scenario.initialState?.classState || {}) },
    students: makeStudentStates(),
    flags: { ...(scenario.initialState?.flags || {}) },
    promises: [],
    teacherNotes: [],
    history: [],
    ended: false,
  };
  const startScene = scenario.scenes[scenario.start];
  if (startScene.freeExplore) state.freeRemaining = startScene.minutes || scenario.initialFreeMinutes || 10;
  if (startScene.investigation) state.actionRemaining = startScene.minutes || 8;
  recordHistory(state, { sceneId: scenario.start, scene: startScene.period, type: "scene", speaker: "교실", choice: "하루가 시작됨", result: startScene.text, cost: 0, students: startScene.cast || [] });
  saveSceneSnapshot(state, scenario.start);
  return state;
}

export function getCurrentTime(state) {
  const absolute = (getScenario(state).startTime || 9 * 60) + state.elapsedMinutes;
  const hour24 = Math.floor(absolute / 60);
  const minute = absolute % 60;
  const period = hour24 >= 12 ? "오후" : "오전";
  const hour12 = hour24 % 12 || 12;
  return `${period} ${hour12}:${String(minute).padStart(2, "0")}`;
}

export function getScene(state) { return state.dynamicScenes?.[state.sceneId] || getScenario(state).scenes[state.sceneId] || null; }

export function getAvailableInteractions(state) {
  const scene = getScene(state);
  if (!scene?.freeExplore && !scene?.investigation) return [];
  return (scene.interactions || []).filter((action) => {
    if (state.explorationUsed.includes(action.id)) return false;
    if (!conditionMatches(action.requires, state)) return false;
    const availableTime = scene.investigation ? state.actionRemaining : state.freeRemaining;
    return availableTime >= action.cost;
  });
}

function recordHistory(state, item) {
  state.history.push({ id: `event-${state.history.length + 1}`, time: getCurrentTime(state), ...item });
}

function saveSceneSnapshot(state, sceneId) {
  if (!getScenario(state).replay?.checkpoints?.includes(sceneId)) return;
  state.sceneSnapshots[sceneId] = structuredClone({ ...state, sceneSnapshots: {} });
}

export function enterScene(state, sceneId) {
  const story = getScenario(state);
  if (sceneId === "journal") return finishGame(state);
  let scene = state.dynamicScenes?.[sceneId] || null;
  let resolvedId = sceneId;
  if (!state.dynamicScenes?.[sceneId]) {
    const event = selectDynamicEvent(state, sceneId);
    if (event) {
      state.dynamicScenes[event.id] = event;
      scene = event;
      resolvedId = event.id;
    }
  }
  scene ||= story.scenes[sceneId];
  if (!scene) {
    state.teacherNotes.push(`이동할 장면(${sceneId})을 찾지 못해 안전하게 하루를 마무리했습니다.`);
    if (sceneId !== story.safeEnding && story.scenes[story.safeEnding]) return enterScene(state, story.safeEnding);
    return finishGame(state);
  }
  if (scene.conditions && !conditionMatches(scene.conditions, state)) {
    const fallbackId = scene.fallbackNext;
    const fallback = fallbackId ? story.scenes[fallbackId] : null;
    if (fallback) {
      scene = fallback;
      resolvedId = fallbackId;
    }
    else {
      state.teacherNotes.push(`장면 조건이 맞지 않아 다음 시간으로 이동했습니다: ${sceneId}`);
      if (sceneId !== story.safeEnding && story.scenes[story.safeEnding]) return enterScene(state, story.safeEnding);
      return finishGame(state);
    }
  }
  const target = timeTarget(scene);
  if (target !== null) state.elapsedMinutes = Math.max(state.elapsedMinutes, target - story.startTime);
  state.sceneId = resolvedId;
  if (state.dayPlan && scene.dayBlock) {
    state.dayPlan.currentBlock = scene.dayBlock;
    state.dayPlan.sceneId = resolvedId;
  }
  state.phase = "choice";
  state.uiStage = "conversation";
  state.interactionTarget = null;
  state.lastReaction = null;
  if (scene.freeExplore) {
    state.freeRemaining = scene.minutes || story.initialFreeMinutes || 10;
    state.actionRemaining = 0;
  } else if (scene.investigation) {
    state.actionRemaining = scene.minutes || 8;
    state.freeRemaining = 0;
  } else {
    state.freeRemaining = 0;
    state.actionRemaining = 0;
  }
  state.interactionTarget = null;
  advanceClassroomDynamics(state, scene);
  recordHistory(state, { sceneId: resolvedId, scene: scene.period, type: state.dynamicScenes?.[resolvedId] ? "dynamic-event" : "scene", speaker: scene.speaker === "teacher" ? "교실" : scene.speaker, choice: resolvedId === story.start && state.dayPlan ? "등교해 하루를 시작함" : state.dynamicScenes?.[resolvedId] ? "학생의 상태와 이전 경험에 따라 새 사건이 발생함" : "장면에 도착", result: scene.textVariants?.find((variant) => conditionMatches(variant.when, state))?.text || scene.text, cost: 0, students: scene.cast || [] });
  saveSceneSnapshot(state, resolvedId);
  return { ok: true, ended: false };
}

export function beginGame(mode = "day", scenarioId = STORY.id) { return createGame(mode, scenarioId); }

export function selectChoice(state, choiceId) {
  const scene = getScene(state);
  if (!scene || scene.freeExplore || scene.investigation || state.ended || state.phase !== "choice") return { ok: false, reason: "지금은 선택할 수 없습니다." };
  const choice = scene.choices?.find((item) => item.id === choiceId);
  if (!choice) return { ok: false, reason: "선택지를 찾지 못했습니다." };
  const cost = Math.max(0, choice.cost || 0);
  const previewState = structuredClone(state);
  previewState.elapsedMinutes += cost;
  applyEffect(previewState, choice.effect);
  const story = getScenario(state);
  const route = resolveRoute(normalizeRoutes(choice.next), previewState, story);
  if (!route) return { ok: false, reason: "조건에 맞는 다음 장면이 아직 연결되지 않았습니다. 다른 선택을 해보세요." };
  const nextId = route.id;
  state.elapsedMinutes += cost;
  applyEffect(state, choice.effect);
  const dynamicReaction = applyTeacherAction(state, choice.agentAction || choice.id, scene);
  if (choice.effect?.design) state.designLog.push({ sceneId: scene.id, choice: choice.label, ...choice.effect.design });
  const reaction = {
    focus: choice.effect?.students ? Object.keys(choice.effect.students)[0] : scene.cast?.[0],
    mood: Object.values(choice.effect?.students || {}).some((patch) => patch.relationship > 0) ? "warm" : "thoughtful",
    text: dynamicReaction?.response ? `${choice.result} ${dynamicReaction.response}` : choice.result,
    thought: choice.perspective || "잠시 뒤, 교실의 다음 순간을 마주합니다.",
  };
  recordHistory(state, { sceneId: scene.id, scene: scene.period, type: "choice", speaker: "교사", choice: choice.label, result: dynamicReaction?.response ? `${choice.result} ${dynamicReaction.response}` : choice.result, nextId, cost, students: [...new Set([...Object.keys(choice.effect?.students || {}), ...(dynamicReaction ? [dynamicReaction.focus] : [])])], design: choice.effect?.design || null, dynamic: dynamicReaction?.entry || null, alternatives: scene.choices.filter((item) => item.id !== choiceId).map((item) => item.label) });
  state.phase = "reaction";
  state.lastReaction = reaction;
  state.pendingNext = nextId;
  return { ok: true, reaction, nextId };
}

export function performInteraction(state, actionId) {
  const scene = getScene(state);
  if ((!scene?.freeExplore && !scene?.investigation) || state.phase !== "choice") return { ok: false, reason: "지금은 교실을 살펴볼 수 없습니다." };
  const action = getAvailableInteractions(state).find((item) => item.id === actionId);
  if (!action) return { ok: false, reason: "시간이 부족하거나 지금은 선택할 수 없는 행동입니다." };
  state.elapsedMinutes += action.cost;
  if (scene.investigation) state.actionRemaining = Math.max(0, state.actionRemaining - action.cost);
  else state.freeRemaining = Math.max(0, state.freeRemaining - action.cost);
  state.explorationUsed.push(action.id);
  const evidenceStart = state.caseEvidence.length;
  applyEffect(state, action.effect);
  if (action.effect?.design) state.designLog.push({ sceneId: scene.id, choice: action.label, ...action.effect.design });
  const actionText = action.textVariants?.find((variant) => conditionMatches(variant.when, state))?.text || action.text;
  for (const [studentId, memory] of Object.entries(action.memory || {})) {
    if (studentId === "teacher") state.teacherNotes.push(memory);
    else state.students[studentId]?.memories.push(memory);
  }
  if (scene.investigation) {
    const evidence = action.infoType || "teacher-inference";
    const item = { type: evidence, source: action.label, text: actionText, sceneId: scene.id, checkedAt: getCurrentTime(state) };
    state.checkedInfo.push(action.id);
    if (!action.effect?.evidence) state.caseEvidence.push(item);
    for (const entry of state.caseEvidence.slice(evidenceStart)) {
      entry.sceneId ||= scene.id;
      entry.checkedAt ||= getCurrentTime(state);
      entry.source ||= action.label;
      entry.questionId ||= action.id;
    }
  }
  const dynamicReaction = applyTeacherAction(state, action.agentAction || action.id, scene);
  const interactionText = dynamicReaction?.response ? `${actionText} ${dynamicReaction.response}` : actionText;
  recordHistory(state, { sceneId: scene.id, scene: scene.period, type: "interaction", speaker: action.target === "teacherDesk" ? "교사" : "교실", choice: action.label, result: interactionText, target: action.target, cost: action.cost, students: [...new Set([...Object.keys(action.effect?.students || {}), ...(dynamicReaction ? [dynamicReaction.focus] : [])])], dynamic: dynamicReaction?.entry || null, infoType: action.infoType || null });
  const left = scene.investigation ? state.actionRemaining : state.freeRemaining;
  const leftLabel = scene.investigation ? "확인 행동" : "쉬는 시간";
  state.interactionResult = true;
  state.lastReaction = { focus: dynamicReaction?.focus || action.target, mood: dynamicReaction?.mood || "warm", text: interactionText, thought: `${action.cost}분 사용 · ${leftLabel} ${left}분 남음` };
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
    const story = getScenario(state);
    const route = resolveRoute(scene.exitRoutes || [], state, story);
    if (!route) return { ok: false, reason: "남은 하루로 이어지는 장면을 찾지 못했습니다. 교실에서 다른 곳을 더 살펴볼 수 있어요." };
    if (scene.id === "break.open") state.flags.breakUsed = true;
    if (scene.dayBlock && state.dayPlan) state.flags[`${scene.dayBlock}Completed`] = true;
    const blockName = scene.period || "자유 시간";
    state.history.push({ id: `event-${state.history.length + 1}`, time: getCurrentTime(state), sceneId: scene.id, scene: blockName, type: "transition", speaker: "교사", choice: `${blockName}을 마치고 다음 일과로 이동`, result: `남은 시간 ${state.freeRemaining}분을 다음 일과 준비와 이동에 사용했습니다.`, cost: 0 });
    state.freeRemaining = 0;
    return enterScene(state, route.id);
  }
  if (scene?.investigation) {
    const routes = scene.investigation.exitRoutes || scene.exitRoutes || [];
    const route = resolveRoute(routes, state, getScenario(state));
    if (!route) return { ok: false, reason: "확인한 내용에 맞는 다음 장면을 찾지 못했습니다." };
    state.elapsedMinutes += Math.max(0, scene.investigation.transitionCost || 0);
    return enterScene(state, route.id);
  }
  return { ok: false, reason: "다음 장면으로 이동할 수 없습니다." };
}

export function selectHotspot(state, target) {
  const scene = getScene(state);
  if (!scene?.freeExplore && !scene?.investigation) return { ok: false };
  const available = getAvailableInteractions(state).filter((action) => action.target === target);
  state.interactionTarget = target;
  state.interactionResult = false;
  if (!available.length) {
    const left = scene.investigation ? state.actionRemaining : state.freeRemaining;
    state.lastReaction = { focus: target, mood: "thoughtful", text: "지금은 이곳에서 확인할 내용이 없어요. 주변의 다른 정보도 살펴볼 수 있습니다.", thought: `남은 시간 ${left}분` };
  } else {
    const left = scene.investigation ? state.actionRemaining : state.freeRemaining;
    state.lastReaction = { focus: target, mood: "thoughtful", text: "어떤 내용을 확인할지 골라주세요.", thought: `남은 시간 ${left}분` };
  }
  return { ok: true, actions: available };
}

export function returnToExplore(state) {
  const scene = getScene(state);
  if (!scene?.freeExplore && !scene?.investigation) return false;
  state.interactionTarget = null;
  state.interactionResult = false;
  state.lastReaction = null;
  return true;
}

export function isSceneReachable(state, sceneId) {
  const scene = getScenario(state).scenes[sceneId];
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
    scenario: getScenario(state),
    setup: state.setup,
    designLog: state.designLog,
    caseEvidence: state.caseEvidence,
    labCase: state.labCase,
    dayPlan: state.dayPlan,
    classroomDynamics: buildDynamicsJournal(state),
    checkedInfo: state.checkedInfo,
    snapshots: Object.keys(state.sceneSnapshots || {}),
    previousRun: state.previousRun || null,
    replayable: (getScenario(state).replay?.checkpoints || []).filter((sceneId) => Boolean(state.sceneSnapshots?.[sceneId])),
  };
}

export function replayAtScene(state, sceneId) {
  const snapshot = state.sceneSnapshots?.[sceneId];
  if (!snapshot) return { ok: false, reason: "이 플레이에서 다시 열 수 있는 장면이 아닙니다." };
  const restored = structuredClone(snapshot);
  restored.runId = `${state.runId}-replay-${Date.now()}`;
  restored.ended = false;
  restored.phase = "choice";
  restored.journalNote = state.journalNote || "";
  restored.previousRun = {
    runId: state.runId,
    scenarioId: state.scenarioId,
    decisions: state.history.filter((event) => event.type === "choice").map((event) => ({ sceneId: event.sceneId, choice: event.choice, result: event.result })),
    questions: state.history.filter((event) => event.type === "interaction" && event.sceneId === "case.open").map((event) => ({ question: event.choice, result: event.result, time: event.time })),
    responsePlan: state.labCase?.responsePlan || [],
    hypotheses: state.labCase?.hypotheses || [],
  };
  const arrival = restored.history.filter((event) => event.sceneId === sceneId && event.type === "scene").at(-1);
  restored.history = arrival ? [arrival] : [];
  restored.history.push({ id: `event-${restored.history.length + 1}`, time: getCurrentTime(restored), sceneId, scene: getScenario(restored).scenes[sceneId].period, type: "replay", speaker: "교사", choice: "이 장면부터 다시 살펴봄", result: "이전 선택 뒤의 장면 상태에서 다시 시작했습니다.", cost: 0, students: [] });
  return { ok: true, state: restored };
}

export { STORY };
