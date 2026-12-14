import test from "node:test";
import assert from "node:assert/strict";
import {
  beginGame,
  continueStory,
  getAvailableInteractions,
  getCurrentTime,
  getScene,
  performInteraction,
  selectChoice,
  validateStory,
} from "../js/engine.js";
import { STORY } from "../js/scenarios.js";

function playPath({ choices = {}, interactions = [] }) {
  const state = beginGame("day");
  let interactionIndex = 0;
  for (let turn = 0; turn < 50 && !state.ended; turn += 1) {
    const scene = getScene(state);
    assert.ok(scene, `missing scene at ${state.sceneId}`);
    if (state.phase === "reaction") {
      const moved = continueStory(state);
      assert.equal(moved.ok, true, `could not continue from ${state.sceneId}`);
      continue;
    }
    if (scene.freeExplore) {
      const action = interactions[interactionIndex++];
      if (action && getAvailableInteractions(state).some((candidate) => candidate.id === action)) {
        const selected = performInteraction(state, action);
        assert.equal(selected.ok, true);
      }
      const next = continueStory(state);
      assert.equal(next.ok, true, "free exploration should always continue");
      continue;
    }
    const requested = choices[scene.id];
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
  selectChoice(state, "whole-class");
  continueStory(state);
  selectChoice(state, "give-role-menu");
  continueStory(state);
  assert.equal(state.sceneId, "break.open");
  assert.equal(state.freeRemaining, 10);
  assert.equal(getCurrentTime(state), "오전 9:30");
  for (const action of ["group-results", "prep-next", "hall-request"]) {
    assert.equal(performInteraction(state, action).ok, true);
  }
  assert.equal(state.freeRemaining, 0);
  assert.equal(getCurrentTime(state), "오전 9:40");
  assert.equal(getAvailableInteractions(state).length, 0);
  assert.equal(continueStory(state).ok, true);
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
  const before = state.elapsedMinutes;
  assert.equal(selectChoice(state, "not-a-real-choice").ok, false);
  assert.equal(state.sceneId, STORY.start);
  assert.equal(state.elapsedMinutes, before);
});
