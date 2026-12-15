import test from "node:test";
import assert from "node:assert/strict";
import {
  beginGame,
  continueStory,
  enterScene,
  getAvailableInteractions,
  getCurrentTime,
  getScene,
  performInteraction,
  replayAtScene,
  registerScenario,
  SCENARIOS,
  selectChoice,
  validateStory,
  validateAllScenarios,
} from "../js/engine.js";
import { STORY } from "../js/scenarios.js";
import { generateCustomScenario, validateCustomScenario } from "../js/custom-scenario.js";
import { STUDENTS } from "../js/students.js";
import { saveHypotheses, saveInitialAssessment, saveResponsePlan } from "../js/lab-case.js";

function playPath({ choices = {}, interactions = [], strategy = null, beforeStart = null, mode = "day", scenarioId = STORY.id }) {
  const state = beginGame(mode, scenarioId);
  beforeStart?.(state);
  let interactionIndex = 0;
  for (let turn = 0; turn < 50 && !state.ended; turn += 1) {
    const scene = getScene(state);
    assert.ok(scene, `missing scene at ${state.sceneId}`);
    if (state.phase === "reaction") {
      const moved = continueStory(state);
      assert.equal(moved.ok, true, `could not continue from ${state.sceneId}`);
      continue;
    }
    if (scene.freeExplore || scene.investigation) {
      while (interactionIndex < interactions.length) {
        const action = interactions[interactionIndex];
        if (!getAvailableInteractions(state).some((candidate) => candidate.id === action)) break;
        interactionIndex += 1;
        const selected = performInteraction(state, action);
        assert.equal(selected.ok, true);
      }
      const next = continueStory(state);
      assert.equal(next.ok, true, "exploration should always continue");
      continue;
    }
    const requested = choices[scene.id] || strategy?.(scene, turn);
    const choice = scene.choices.find((item) => item.id === requested) || scene.choices[0];
    assert.ok(choice, `no choices in ${scene.id}`);
    const selected = selectChoice(state, choice.id);
    assert.equal(selected.ok, true, `choice failed at ${scene.id}`);
  }
  assert.equal(state.ended, true, `path did not end; last scene ${state.sceneId}`);
  return state;
}

test("story graph references valid scenes and every scene is reachable and endable", () => {
  assert.deepEqual(validateStory(), []);
  assert.ok(Object.keys(STORY.scenes).length >= 12);
  assert.deepEqual(Object.values(validateAllScenarios()).flat(), []);
  assert.equal(SCENARIOS.length, 7);
  assert.deepEqual(SCENARIOS.filter((scenario) => scenario.mode === "lab").map((scenario) => scenario.caseNumber), ["01", "02", "03", "06"]);
});

test("Sora path remembers her conversation and keeps the later promise", () => {
  const state = playPath({
    choices: {
      "lesson.opening": "notice-sora",
      "lesson.sora-noticed": "invite-drawing",
      "second.sora": "promise-later",
      "incident.sora-followup": "promise-kept-sora",
    },
    interactions: ["sora", "group-results"],
  });
  assert.equal(state.flags.endedWithSoraPlan, true);
  assert.equal(state.promises[0].status, "kept");
  assert.ok(state.students.sora.conversations.length > 0);
  assert.ok(state.students.sora.memories.length > 0);
  assert.ok(state.history.some((entry) => entry.sceneId === "incident.observation-question") === false);
  assert.equal(state.sceneId, "journal");
});

test("Doyun path branches to a different classroom incident and ending", () => {
  const state = playPath({
    choices: {
      "lesson.opening": "support-group",
      "lesson.doyun-materials": "adapt-task",
      "second.doyun": "model-doyun",
      "incident.doyun-materials": "revisit-observation",
    },
    interactions: ["doyun"],
  });
  assert.equal(state.flags.endedWithDoyunPlan, true);
  assert.ok(state.history.some((entry) => entry.sceneId === "incident.doyun-materials"));
  assert.ok(!state.history.some((entry) => entry.sceneId === "incident.class-sharing"));
  assert.ok(state.students.doyun.memories.length > 0);
});

test("class route can skip individual follow-up and still reach a different ending", () => {
  const state = playPath({
    choices: {
      "lesson.opening": "whole-class",
      "lesson.reteach": "give-role-menu",
      "second.class": "teacher-assign",
      "incident.class-sharing": "end-on-time",
    },
    interactions: ["group-results"],
  });
  assert.equal(state.flags.endedWithClassNote, true);
  assert.ok(state.history.some((entry) => entry.sceneId === "incident.class-sharing"));
  assert.equal(state.students.sora.conversations.length, 0);
});

test("break actions are time-limited and current time advances with each action", () => {
  const state = beginGame();
  assert.equal(state.sceneId, "morning.open");
  assert.equal(performInteraction(state, "morning-materials").ok, true);
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "lesson.opening");
  selectChoice(state, "whole-class");
  continueStory(state);
  selectChoice(state, "give-role-menu");
  continueStory(state);
  assert.equal(state.sceneId, "break.open");
  assert.equal(state.freeRemaining, 10);
  assert.equal(getCurrentTime(state), "오전 9:50");
  for (const action of ["group-results", "prep-next", "hall-request"]) {
    assert.equal(performInteraction(state, action).ok, true);
  }
  assert.equal(state.freeRemaining, 0);
  assert.equal(getCurrentTime(state), "오전 10:00");
  assert.equal(getAvailableInteractions(state).length, 0);
  assert.equal(continueStory(state).ok, true);
});

test("day starts with timed morning preparation and a checked science supply changes the lesson route", () => {
  const state = beginGame("day");
  assert.equal(state.sceneId, "morning.open");
  assert.equal(getCurrentTime(state), "오전 8:40");
  assert.ok(state.dayPlan);
  assert.equal(performInteraction(state, "morning-materials").ok, true);
  assert.equal(state.flags.materialsReady, true);
  assert.equal(state.dayPlan.tasks.find((task) => task.id === "science-materials").status, "done");
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "lesson.opening");
  assert.equal(getCurrentTime(state), "오전 9:10");
  assert.equal(selectChoice(state, "support-group").ok, true);
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "lesson.doyun-ready");
  assert.ok(!getScene(state).text.includes("종이가 한 장 모자란다"));
});

function reachSoraRecessResponse(checkInFirst) {
  const state = beginGame("day");
  if (checkInFirst) performInteraction(state, "morning-sora");
  continueStory(state);
  selectChoice(state, "whole-class");
  continueStory(state);
  selectChoice(state, "give-role-menu");
  continueStory(state);
  assert.equal(state.sceneId, "break.open");
  const result = performInteraction(state, "sora");
  assert.equal(result.ok, true);
  return { state, result: state.history.at(-1).result };
}

test("same Sora check-in produces a deterministic response shaped by earlier experience", () => {
  const first = reachSoraRecessResponse(false);
  const repeated = reachSoraRecessResponse(false);
  const remembered = reachSoraRecessResponse(true);
  assert.equal(first.result, repeated.result);
  assert.notEqual(first.result, remembered.result);
  assert.match(remembered.result, /아침에 선생님이 그림을 봐주셨잖아요/);
  assert.equal(first.state.classroomDynamics.seed, remembered.state.classroomDynamics.seed);
  assert.ok(remembered.state.classroomDynamics.students.sora.memories.length > first.state.classroomDynamics.students.sora.memories.length);
});

test("a classroom decision updates only present peers and creates a student-led follow-up event", () => {
  const state = beginGame("day");
  performInteraction(state, "morning-sora");
  performInteraction(state, "morning-materials");
  continueStory(state);
  const peerBefore = state.students.doyun.peers.minjae;
  selectChoice(state, "support-group");
  assert.ok(state.students.doyun.peers.minjae > peerBefore);
  assert.ok(state.classroomDynamics.students.minjae.actions.length > 0);

  continueStory(state);
  selectChoice(state, "ready-peer-method");
  continueStory(state);
  selectChoice(state, "three-way-compare");
  continueStory(state);
  selectChoice(state, "close-doyun");
  continueStory(state);
  assert.equal(state.sceneId, "dynamic.sora-request");
  selectChoice(state, "dynamic-sora-ask-choice");
  continueStory(state);
  selectChoice(state, "math-check-in");
  continueStory(state);
  selectChoice(state, "math-one-sixth");
  continueStory(state);
  assert.equal(state.sceneId, "lunch.open");
  assert.ok(state.history.some((event) => event.type === "dynamic-event"));
  assert.equal(state.history.find((event) => event.type === "dynamic-event").sceneId, "dynamic.sora-request");
  assert.match(state.dynamicScenes["dynamic.sora-request"].text, /그림을 먼저 보여드리는 게 편하다고/);
});

test("dynamic promise returns later and replay restores the exact agent state", () => {
  const state = beginGame("day");
  performInteraction(state, "morning-sora");
  continueStory(state);
  selectChoice(state, "whole-class");
  continueStory(state);
  selectChoice(state, "give-role-menu");
  continueStory(state);
  continueStory(state);
  selectChoice(state, "teacher-assign");
  continueStory(state);
  selectChoice(state, "end-on-time");
  continueStory(state);
  selectChoice(state, "close-class");
  continueStory(state);
  assert.equal(state.sceneId, "dynamic.sora-request");
  selectChoice(state, "dynamic-sora-defer-choice");
  continueStory(state);
  assert.equal(state.sceneId, "math.open");
  const snapshot = structuredClone(state.classroomDynamics);
  assert.ok(state.sceneSnapshots["math.open"]);
  selectChoice(state, "math-check-in");
  continueStory(state);
  selectChoice(state, "math-one-sixth");
  continueStory(state);
  performInteraction(state, "lunch-rest");
  continueStory(state);
  assert.equal(state.sceneId, "afternoon.open");
  selectChoice(state, "afternoon-shared-plan");
  continueStory(state);
  selectChoice(state, "afternoon-check-voices");
  continueStory(state);
  assert.equal(state.sceneId, "dynamic.sora-followup");
  assert.equal(state.promises.find((promise) => promise.id === "dynamic-promise-sora").status, "open");
  selectChoice(state, "dynamic-sora-followup-keep");
  assert.equal(state.promises.find((promise) => promise.id === "dynamic-promise-sora").status, "kept");

  const replay = replayAtScene(state, "math.open");
  assert.equal(replay.ok, true);
  assert.deepEqual(replay.state.classroomDynamics, snapshot);
  assert.ok(replay.state.classroomDynamics.seenEvents.includes("sora-request"));
  assert.equal(replay.state.dynamicScenes["dynamic.sora-request"].id, "dynamic.sora-request");
});

test("an unresolved learning need can produce a later Doyun request and a different follow-up", () => {
  const state = beginGame("day");
  performInteraction(state, "morning-materials");
  continueStory(state);
  selectChoice(state, "support-group");
  state.students.doyun.unresolved.push("분수 막대의 첫 단계를 다음 활동에서 확인");
  const arrived = enterScene(state, "afternoon.open");
  assert.equal(arrived.ok, true);
  assert.equal(state.sceneId, "dynamic.doyun-request");
  assert.match(getScene(state).text, /손으로 먼저 해보니까 도움이 됐어요/);
  selectChoice(state, "dynamic-doyun-ask-choice");
  assert.match(state.lastReaction.text, /제가 먼저 풀어볼게요|분수 막대|민재랑 풀이/);
  assert.equal(state.flags.doyunSupportChosen, true);
});

test("day carries science, math, lunch choices, appointments, and rest into a reflective 4:30 wrap", () => {
  const state = beginGame("day");
  performInteraction(state, "morning-materials");
  performInteraction(state, "morning-grade-message");
  continueStory(state);
  selectChoice(state, "support-group");
  continueStory(state);
  selectChoice(state, "ready-peer-method");
  continueStory(state);
  selectChoice(state, "three-way-compare");
  continueStory(state);
  selectChoice(state, "close-doyun");
  continueStory(state);
  assert.equal(state.sceneId, "math.open");
  assert.equal(getCurrentTime(state), "오전 10:50");
  selectChoice(state, "math-check-in");
  continueStory(state);
  assert.equal(state.sceneId, "math.check-in");
  selectChoice(state, "math-one-sixth");
  continueStory(state);
  assert.equal(state.sceneId, "lunch.open");
  assert.equal(performInteraction(state, "lunch-doyun").ok, true);
  assert.equal(performInteraction(state, "lunch-colleague").ok, true);
  assert.equal(performInteraction(state, "lunch-rest").ok, true);
  assert.equal(state.dayPlan.restTaken, true);
  continueStory(state);
  assert.equal(state.sceneId, "afternoon.open");
  selectChoice(state, "afternoon-shared-plan");
  continueStory(state);
  selectChoice(state, "afternoon-check-voices");
  continueStory(state);
  assert.equal(state.sceneId, "afterschool.open");
  assert.equal(performInteraction(state, "after-doyun-followup").ok, true);
  assert.equal(state.promises.find((promise) => promise.id === "promise-doyun-afternoon").status, "kept");
  assert.equal(performInteraction(state, "after-tomorrow-prep").ok, true);
  continueStory(state);
  assert.equal(state.sceneId, "day.wrap");
  assert.equal(getCurrentTime(state), "오후 4:30");
  selectChoice(state, "finish-day");
  assert.equal(continueStory(state).ended, true);
  assert.ok(state.dayPlan.colleagueCollaborations.length >= 1);
  assert.equal(state.dayPlan.tasks.find((task) => task.id === "tomorrow-prep").status, "done");
  assert.ok(getScene(state) === null);
});

test("doyun promise can be explicitly rescheduled and reset starts with clean state", () => {
  const state = playPath({
    choices: {
      "lesson.opening": "support-group",
      "lesson.doyun-materials": "adapt-task",
      "second.doyun": "check-other-groups",
      "incident.doyun-followup": "doyun-reschedule",
    },
  });
  assert.equal(state.promises[0].status, "rescheduled");
  assert.ok(state.students.doyun.unresolved.length > 0);
  const fresh = beginGame("day");
  assert.equal(fresh.sceneId, STORY.start);
  assert.deepEqual(fresh.promises, []);
  assert.equal(fresh.history.length, 1);
  assert.equal(fresh.history[0].type, "scene");
  assert.equal(fresh.students.doyun.relationship, 50);
  assert.equal(fresh.elapsedMinutes, 0);
});

test("an unknown choice is rejected without changing the active scene", () => {
  const state = beginGame();
  enterScene(state, "lesson.opening");
  const before = state.elapsedMinutes;
  assert.equal(selectChoice(state, "not-a-real-choice").ok, false);
  assert.equal(state.sceneId, "lesson.opening");
  assert.equal(state.elapsedMinutes, before);
});

test("condition fallback stores and records the actual fallback scene id", () => {
  const state = beginGame("day");
  const result = enterScene(state, "second.sora");
  assert.equal(result.ok, true);
  assert.equal(state.sceneId, "second.class");
  assert.equal(state.history.at(-1).sceneId, "second.class");
  assert.equal(getScene(state).id, "second.class");
});

test("a missing scene falls back to the configured safe ending instead of ending abruptly", () => {
  const state = beginGame("day");
  const result = enterScene(state, "scene-that-does-not-exist");
  assert.equal(result.ok, true);
  assert.equal(state.ended, false);
  assert.equal(state.sceneId, STORY.safeEnding);
  assert.equal(state.history.at(-1).sceneId, STORY.safeEnding);
  assert.ok(state.teacherNotes.some((note) => note.includes("scene-that-does-not-exist")));
});

test("a choice with no valid route does not consume time or apply effects", () => {
  const state = beginGame("day");
  enterScene(state, "lesson.opening");
  const elapsedBefore = state.elapsedMinutes;
  const choice = STORY.scenes["lesson.opening"].choices[0];
  const originalNext = choice.next;
  try {
    choice.next = "missing-next-scene";
    const result = selectChoice(state, choice.id);
    assert.equal(result.ok, false);
    assert.equal(state.sceneId, "lesson.opening");
    assert.equal(state.elapsedMinutes, elapsedBefore);
    assert.equal(state.flags.reteach, undefined);
  } finally {
    choice.next = originalNext;
  }
});

test("promise action targets one promise and leaves another student's promise untouched", () => {
  const state = playPath({
    choices: {
      "lesson.opening": "support-group",
      "lesson.doyun-materials": "adapt-task",
      "second.doyun": "check-other-groups",
      "incident.doyun-followup": "doyun-reschedule",
    },
    beforeStart: (game) => {
      const promise = { id: "promise-sora-test", studentId: "sora", label: "하교 전 소라와 다시 이야기하기", status: "open" };
      game.promises.push(promise);
      game.students.sora.promises.push(promise.id);
    },
  });
  assert.equal(state.promises.find((promise) => promise.id === "promise-doyun-drawing").status, "rescheduled");
  assert.equal(state.promises.find((promise) => promise.id === "promise-sora-test").status, "unkept");
  assert.ok(state.students.sora.unresolved.includes("하교 전 소라와 다시 이야기하기"));
});

test("multiple deterministic choices and free-action orders always reach an ending", () => {
  const strategies = [
    (scene) => scene.choices?.[0]?.id,
    (scene) => scene.choices?.at(-1)?.id,
    (scene, turn) => scene.choices?.[turn % scene.choices.length]?.id,
  ];
  const explorationOrders = [
    ["sora", "doyun", "group-results"],
    ["hall-request", "board-review", "prep-next"],
    ["group-results", "doyun", "sora"],
  ];
  for (let index = 0; index < strategies.length; index += 1) {
    const state = playPath({ strategy: strategies[index], interactions: explorationOrders[index] });
    assert.equal(state.sceneId, "journal");
    assert.equal(state.ended, true);
  }
});

test("all scenarios start cleanly and scenario state never leaks between modes", () => {
  const starts = SCENARIOS.map((scenario) => beginGame(scenario.mode, scenario.id));
  assert.equal(starts[0].sceneId, STORY.start);
  assert.equal(starts[1].sceneId, "setup.open");
  assert.equal(starts[2].sceneId, "case.open");
  assert.equal(starts.find((state) => state.scenarioId === "ai-in-classroom").sceneId, "ai.setup");
  assert.notEqual(starts[1].runId, starts[2].runId);
  const labStart = starts.find((state) => state.scenarioId === "recess-mixed-stories");
  assert.deepEqual(labStart.caseEvidence, []);
  assert.deepEqual(starts[1].setup, {});
  assert.equal(starts[1].mode, "rehearsal");
  assert.equal(labStart.mode, "lab");
});

test("rehearsal lesson design changes the incidents and produces a plan reflection", () => {
  const studentLed = playPath({
    mode: "rehearsal", scenarioId: "group-project-rehearsal",
    choices: {
      "setup.open": "roles-student",
      "activity.student-roles": "invite-voices",
      "incident.uneven-talk": "pause-roles",
      "incident.presentation-decoration": "content-check",
      "presentation.open": "short-rounds",
      "presentation.shared-credit": "name-contributions",
      "wrap.up": "note-next-step",
    },
  });
  assert.equal(studentLed.ended, true);
  assert.equal(studentLed.flags.roleDesign, "student");
  assert.ok(studentLed.history.some((event) => event.sceneId === "incident.uneven-talk"));
  assert.ok(studentLed.history.some((event) => event.sceneId === "incident.presentation-decoration"));
  assert.equal(studentLed.flags.endedWithClassNote, undefined);
  assert.ok(studentLed.designLog.some((entry) => entry.value === "학생이 역할을 직접 나눔"));

  const assigned = playPath({
    mode: "rehearsal", scenarioId: "group-project-rehearsal",
    choices: {
      "setup.open": "roles-teacher",
      "activity.assigned-roles": "swap-role",
      "incident.materials-focus": "invite-yuchan",
      "incident.fast-finish": "verify-sources",
      "presentation.open": "teacher-sequence",
      "wrap.up": "note-voice",
    },
  });
  assert.equal(assigned.flags.roleDesign, "teacher");
  assert.ok(assigned.history.some((event) => event.sceneId === "incident.materials-focus"));
  assert.notDeepEqual(assigned.history.map((event) => event.sceneId), studentLed.history.map((event) => event.sceneId));
});

test("lab exploration distinguishes reports, witness limits, and safety escalation", () => {
  const investigated = playPath({
    mode: "lab", scenarioId: "recess-mixed-stories",
    interactions: ["sora", "peer", "witness"],
    choices: { "case.respond-known": "ask-sora-wish", "case.respond": "facilitated-talk", "case.followup": "record-unknowns", "case.journal": "finish-case" },
  });
  assert.equal(investigated.ended, true);
  assert.ok(investigated.caseEvidence.some((item) => item.type === "student-report"));
  assert.ok(investigated.caseEvidence.some((item) => item.type === "peer-report"));
  assert.ok(investigated.caseEvidence.some((item) => item.type === "witness-report"));
  assert.ok(investigated.history.some((event) => event.sceneId === "case.respond-known"));

  const safety = playPath({
    mode: "lab", scenarioId: "recess-mixed-stories",
    interactions: ["private-safety"],
    choices: { "case.safety-response": "protect-and-connect", "case.followup": "record-unknowns", "case.journal": "finish-case" },
  });
  assert.equal(safety.flags.safetyProtocolUsed, true);
  assert.ok(safety.history.some((event) => event.sceneId === "case.safety-response"));
});

test("lab questions unlock follow-ups, preserve sources, and cannot be repeated", () => {
  const state = beginGame("lab", "recess-mixed-stories");
  assert.ok(state.labCase);
  assert.ok(getAvailableInteractions(state).some((item) => item.id === "sora"));
  assert.equal(getAvailableInteractions(state).some((item) => item.id === "sora-time"), false);

  assert.equal(performInteraction(state, "sora").ok, true);
  assert.equal(getAvailableInteractions(state).some((item) => item.id === "sora"), false);
  assert.equal(getAvailableInteractions(state).some((item) => item.id === "sora-time"), true);
  assert.equal(performInteraction(state, "peer").ok, true);
  assert.equal(getAvailableInteractions(state).some((item) => item.id === "sora-followup"), true);
  assert.equal(performInteraction(state, "sora-followup").ok, true);
  assert.equal(performInteraction(state, "witness").ok, true);
  assert.equal(performInteraction(state, "witness").ok, false);
  assert.ok(state.caseEvidence.some((item) => item.type === "student-report" && item.checkedAt && item.source));
  assert.ok(state.caseEvidence.some((item) => item.type === "peer-report"));
  assert.ok(state.caseEvidence.some((item) => item.type === "witness-report"));
  assert.ok(state.history.some((item) => item.choice.includes("지우의 이야기를 들은 뒤")));
});

test("lab notebook keeps initial judgments and a saved response plan changes later events", () => {
  const state = beginGame("lab", "recess-mixed-stories");
  saveInitialAssessment(state, { known: "소라가 먼저 전한 진술", unknown: "약속의 순서는 미확인" }, "오전 10:20");
  saveHypotheses(state, ["exclusion", "miscommunication"], "두 가능성을 함께 열어 둠", "오전 10:20");
  saveHypotheses(state, ["miscommunication", "repeated-pattern"], "새 진술 뒤 판단을 수정", "오전 10:23");
  saveResponsePlan(state, ["participation", "compare-records", "follow-up"], "다음 활동에서 다시 살펴보기", "오전 10:24");
  assert.deepEqual(state.labCase.initialHypotheses, ["exclusion", "miscommunication"]);
  assert.deepEqual(state.labCase.hypotheses, ["miscommunication", "repeated-pattern"]);
  assert.equal(state.labCase.judgmentChanges.length, 2);

  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "case.respond-limited");
  assert.equal(selectChoice(state, "temporary-support").ok, true);
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "case.followup");
  assert.equal(selectChoice(state, "followup-support").ok, true);
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "case.followup-observe");
  assert.equal(selectChoice(state, "record-followup").ok, true);
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "case.journal");
  assert.equal(selectChoice(state, "finish-case").ok, true);
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "journal");
  assert.equal(state.flags.caseFollowupObserved, true);
  assert.ok(state.history.some((item) => item.type === "plan"));
  const reopened = replayAtScene(state, "case.respond-limited");
  assert.equal(reopened.ok, true);
  assert.deepEqual(reopened.state.labCase.responsePlan, ["participation", "compare-records", "follow-up"]);
  assert.ok(reopened.state.previousRun);
});

test("CASE 02, 03, and 06 provide distinct questions, evidence, and three playable follow-up routes", () => {
  const cases = SCENARIOS.filter((scenario) => ["02", "03", "06"].includes(scenario.caseNumber));
  assert.equal(cases.length, 3);
  for (const scenario of cases) {
    const opening = scenario.scenes["case.open"];
    const response = scenario.scenes["case.respond"];
    assert.ok(opening.interactions.length >= 5, `${scenario.title} should have at least five inquiry actions`);
    assert.equal(new Set(opening.interactions.map((item) => item.text)).size, opening.interactions.length);
    assert.equal(response.choices.length, 3, `${scenario.title} should expose three materially different response paths`);
    assert.equal(new Set(response.choices.map((choice) => choice.next)).size, 3);

    for (const choice of response.choices) {
      const state = beginGame("lab", scenario.id);
      assert.equal(continueStory(state).ok, true);
      assert.equal(state.sceneId, "case.respond");
      assert.equal(selectChoice(state, choice.id).ok, true);
      assert.equal(continueStory(state).ok, true);
      assert.equal(state.sceneId, choice.next);
      const followupChoice = getScene(state).choices[0];
      assert.equal(selectChoice(state, followupChoice.id).ok, true);
      assert.equal(continueStory(state).ok, true);
      assert.equal(state.sceneId, followupChoice.next);
      assert.equal(selectChoice(state, getScene(state).choices[0].id).ok, true);
      assert.equal(continueStory(state).ok, true);
      assert.equal(state.sceneId, `${scenario.id}.journal`);
      assert.equal(selectChoice(state, getScene(state).choices[0].id).ok, true);
      assert.equal(continueStory(state).ended, true);
    }
  }
});

test("lab incident metadata distinguishes complexity from teacher skill and stores play history per case", () => {
  const labCases = SCENARIOS.filter((scenario) => scenario.mode === "lab");
  assert.deepEqual(labCases.map((scenario) => scenario.caseNumber), ["01", "02", "03", "06"]);
  assert.ok(labCases.every((scenario) => scenario.topic && scenario.complexity && scenario.expectedMinutes));
  for (const scenario of labCases) {
    const state = beginGame("lab", scenario.id);
    assert.equal(state.labCase.profile.caseNumber, scenario.caseNumber);
    assert.ok(state.labCase.profile.initialAssessment.known);
  }
});

test("AI lesson supports independent non-AI design, verification, and privacy-safe completion", () => {
  const state = playPath({
    mode: "rehearsal", scenarioId: "ai-in-classroom",
    choices: {
      "ai.setup": "ai-no-tool-alternative",
      "ai.early": "device-support",
      "ai.access": "extension-question",
      "ai.privacy": "privacy-stop",
      "ai.wrap": "reflect-ai-access",
    },
  });
  assert.equal(state.ended, true);
  assert.equal(state.flags.paperAlternative, true);
  assert.equal(state.flags.privacyProtected, true);
  assert.equal(state.flags.endedWithClassNote, undefined);
  assert.ok(state.caseEvidence.some((item) => item.type === "confirmed-rule"));
  assert.ok(state.history.some((event) => event.sceneId === "ai.privacy"));
});

test("decision lab can end with limited information and replay a recorded checkpoint", () => {
  const state = playPath({
    mode: "lab", scenarioId: "recess-mixed-stories",
    choices: { "case.respond-limited": "temporary-support", "case.followup": "record-unknowns", "case.journal": "finish-case" },
  });
  assert.equal(state.ended, true);
  assert.ok(state.history.some((event) => event.sceneId === "case.respond-limited"));
  const reopened = replayAtScene(state, "case.open");
  assert.equal(reopened.ok, true);
  assert.equal(reopened.state.ended, false);
  assert.equal(reopened.state.sceneId, "case.open");
  assert.deepEqual(reopened.state.caseEvidence, []);
});

test("only configured replay checkpoints are stored as scene snapshots", () => {
  const state = beginGame("day", STORY.id);
  assert.deepEqual(Object.keys(state.sceneSnapshots), [STORY.start]);
  enterScene(state, "lesson.opening");
  selectChoice(state, "whole-class");
  assert.equal(continueStory(state).ok, true);
  assert.equal(state.sceneId, "lesson.reteach");
  assert.deepEqual(Object.keys(state.sceneSnapshots), [STORY.start, "lesson.opening"]);
  assert.deepEqual(state.sceneSnapshots["lesson.opening"].sceneSnapshots, {});
});

test("AI verification and authorship design lead to separate follow-up scenes", () => {
  const verified = playPath({
    mode: "rehearsal", scenarioId: "ai-in-classroom",
    choices: {
      "ai.setup": "ai-ideas-only",
      "ai.early": "verify-before-use",
      "ai.verify-source": "mark-uncertain",
      "ai.access": "extension-question",
      "ai.privacy": "privacy-stop",
      "ai.wrap": "reflect-ai-evidence",
    },
  });
  const authorship = playPath({
    mode: "rehearsal", scenarioId: "ai-in-classroom",
    choices: {
      "ai.setup": "ai-draft-verify",
      "ai.early": "student-authorship",
      "ai.authorship": "rewrite-own-words",
      "ai.access": "own-work",
      "ai.privacy": "privacy-stop",
      "ai.wrap": "reflect-ai-access",
    },
  });
  assert.ok(verified.history.some((event) => event.sceneId === "ai.verify-source"));
  assert.ok(authorship.history.some((event) => event.sceneId === "ai.authorship"));
  assert.equal(verified.flags.uncertaintyMarked, true);
  assert.equal(authorship.flags.ownWords, true);
});

test("rehearsal scenario choices reset to its own start on replay", () => {
  const state = playPath({
    mode: "rehearsal", scenarioId: "group-project-rehearsal",
    choices: {
      "setup.open": "roles-student",
      "activity.student-roles": "offer-role-menu",
      "incident.fast-finish": "verify-sources",
      "presentation.open": "teacher-sequence",
      "wrap.up": "note-voice",
    },
  });
  assert.equal(state.ended, true);
  const replay = replayAtScene(state, "setup.open");
  assert.equal(replay.ok, true);
  assert.equal(replay.state.scenarioId, "group-project-rehearsal");
  assert.equal(replay.state.sceneId, "setup.open");
  assert.deepEqual(replay.state.setup, {});
});

test("rules-based custom generation creates a validated, playable scenario without executable code", () => {
  const generated = generateCustomScenario({
    schoolLevel: "중학교",
    grade: "5",
    subject: "과학",
    topic: "<script>alert('x')</script> 우리 동네 생태",
    objective: "관찰 근거를 들어 설명한다",
    duration: "45",
    activity: "digital",
    situations: ["device-error", "ai-ethics"],
    context: "학생 명단은 입력하지 않음",
  }, 1);
  assert.equal(generated.method, "규칙·템플릿 기반 생성 (AI 미사용)");
  assert.deepEqual(generated.validation, []);
  assert.deepEqual(validateCustomScenario(generated.scenario), []);
  assert.equal(generated.config.schoolLevel, "초등학교");
  assert.equal(generated.config.situations.length, 2);
  assert.ok(!JSON.stringify(generated.scenario).includes("<script>"));
  const registered = registerScenario(generated.scenario);
  assert.equal(registered.ok, true);
  const state = beginGame("custom", generated.scenario.id);
  assert.equal(state.scenarioId, generated.scenario.id);
  assert.equal(state.sceneId, generated.scenario.start);
});

test("custom form values alter both setting and incident content, and validator rejects unknown assets", () => {
  const first = generateCustomScenario({ topic: "동네의 나무", subject: "과학", activity: "individual", situations: ["understanding"] }, 0);
  const second = generateCustomScenario({ topic: "교실의 약속", subject: "도덕", activity: "discussion", situations: ["peer-conflict"] }, 0);
  assert.notEqual(first.scenario.scenes[first.scenario.start].text, second.scenario.scenes[second.scenario.start].text);
  const firstIncident = Object.values(first.scenario.scenes).find((scene) => scene.id.includes("issue.1-"));
  const secondIncident = Object.values(second.scenario.scenes).find((scene) => scene.id.includes("issue.1-"));
  assert.notEqual(firstIncident.id, secondIncident.id);
  assert.notEqual(firstIncident.text, secondIncident.text);
  const alternate = generateCustomScenario({ topic: "교실의 약속", subject: "도덕", activity: "discussion", situations: ["participation-gap", "peer-conflict"] }, 1);
  assert.notEqual(alternate.scenario.customContext.situations[0], generateCustomScenario({ topic: "교실의 약속", subject: "도덕", activity: "discussion", situations: ["participation-gap", "peer-conflict"] }, 0).scenario.customContext.situations[0]);
  const tampered = structuredClone(first.scenario);
  tampered.scenes[tampered.start].background = "javascript:alert(1)";
  assert.ok(validateCustomScenario(tampered).some((error) => error.includes("배경 키")));
});

test("generated custom scenario reaches its own journal and caps selected situations at two", () => {
  const generated = generateCustomScenario({
    topic: "교실 주변의 안전한 길",
    objective: "관찰한 근거를 들어 개선 방법을 제안한다",
    subject: "사회",
    activity: "group",
    situations: ["participation-gap", "role-division", "device-error"],
    duration: 40,
  });
  assert.equal(generated.config.situations.length, 2);
  assert.equal(registerScenario(generated.scenario).ok, true);
  const state = playPath({ mode: "custom", scenarioId: generated.scenario.id, strategy: (scene) => scene.choices?.[0]?.id });
  assert.equal(state.ended, true);
  assert.equal(state.sceneId, "journal");
  assert.equal(state.scenarioId, generated.scenario.id);
  assert.ok(state.history.some((event) => event.sceneId.includes("issue.1-")));
  assert.ok(state.history.some((event) => event.sceneId.includes("issue.2-")));
});

test("custom validator rejects cycles and executable-looking object keys", () => {
  const generated = generateCustomScenario({ situations: ["understanding"] }).scenario;
  const cycle = structuredClone(generated);
  cycle.scenes[cycle.start].choices[0].next = cycle.start;
  assert.ok(validateCustomScenario(cycle).some((error) => error.includes("반복")));
  const unsafe = structuredClone(generated);
  Object.defineProperty(unsafe, "constructor", { enumerable: true, value: "not executable" });
  assert.ok(validateCustomScenario(unsafe).some((error) => error.includes("데이터 키")));
});

test("every student has a separate face-atlas cell from the full-body sprite cell", () => {
  const portraitCells = STUDENTS.map((student) => student.portraitCell);
  assert.equal(new Set(portraitCells).size, STUDENTS.length);
  assert.ok(portraitCells.every((cell) => ["0% 0%", "33.33% 0%", "66.67% 0%", "100% 0%", "0% 100%", "33.33% 100%", "66.67% 100%"].includes(cell)));
  const doyun = STUDENTS.find((student) => student.id === "doyun");
  assert.equal(doyun.portraitCell, "0% 100%");
  assert.notEqual(doyun.portraitCell, doyun.spriteCell);
});
