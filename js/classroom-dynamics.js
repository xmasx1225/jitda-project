const PILOT_STUDENTS = ["sora", "jiwoo", "minjae", "doyun"];

const ACTIONS = {
  "morning-sora": { kind: "private-checkin", target: "sora", public: false },
  sora: { kind: "private-checkin", target: "sora", public: false },
  "whole-class": { kind: "whole-class-guidance", target: null, public: true },
  "notice-sora": { kind: "private-invitation", target: "sora", public: false },
  "support-group": { kind: "adapt-learning", target: "doyun", peers: ["minjae"], linkPeers: true, public: false },
  "share-materials": { kind: "peer-cooperation", target: "doyun", peers: ["minjae"], public: true },
  "adapt-task": { kind: "adapt-learning", target: "doyun", peers: ["jiwoo"], public: false },
  "ready-model": { kind: "adapt-learning", target: "doyun", peers: ["minjae"], public: false },
  "ready-peer-method": { kind: "peer-cooperation", target: "doyun", peers: ["minjae", "jiwoo"], public: true },
  "sora-leads": { kind: "student-choice", target: "sora", peers: ["jiwoo"], public: true },
  "round-robin": { kind: "shared-participation", target: "sora", peers: ["jiwoo", "minjae"], public: true },
  "promise-later": { kind: "defer-support", target: "sora", public: false },
  "math-check-in": { kind: "adapt-learning", target: "doyun", peers: ["minjae", "jiwoo"], public: false },
  "math-one-sixth": { kind: "adapt-learning", target: "doyun", peers: ["minjae"], public: false },
  "math-peer-example": { kind: "peer-cooperation", target: "doyun", peers: ["minjae", "jiwoo"], public: true },
  "math-pairs": { kind: "peer-cooperation", target: "jiwoo", peers: ["sora", "minjae"], public: true },
  "math-choice-format": { kind: "student-choice", target: "sora", peers: ["jiwoo"], public: true },
  "dynamic-sora-ask": { kind: "ask-preference", target: "sora", public: false },
  "dynamic-sora-peer": { kind: "peer-cooperation", target: "sora", peers: ["jiwoo"], public: true },
  "dynamic-sora-defer": { kind: "defer-support", target: "sora", public: false },
  "dynamic-doyun-ask": { kind: "ask-preference", target: "doyun", public: false },
  "dynamic-doyun-peer": { kind: "peer-cooperation", target: "doyun", peers: ["minjae", "jiwoo"], public: true },
  "dynamic-sora-followup": { kind: "follow-up", target: "sora", public: false },
};

const responseSets = {
  sora: {
    "private-checkin": [
      { id: "picture", text: "아침에 선생님이 그림을 봐주셨잖아요. 오늘도 그림부터 보여드리고 싶어요.", when: (p) => p.trust + p.safety + p.memory >= 108 },
      { id: "time", text: "조금 더 생각해 보고 싶어요. 그림으로 먼저 정리하면 말하기가 쉬울 것 같아요.", when: (p) => p.load + (100 - p.safety) >= 105 },
      { id: "quiet", text: "말로는 아직 잘 모르겠어요. 그림을 먼저 보여드려도 될까요?", when: () => true },
    ],
    "private-invitation": [
      { id: "invite", text: "제가 본 곳을 그림에 표시했어요. 이 부분부터 같이 봐도 괜찮아요.", when: (p) => p.safety + p.trust >= 105 },
      { id: "small-step", text: "친구들 앞에서 말하기는 아직 어려워요. 그림을 가리키는 건 해볼게요.", when: () => true },
    ],
    "ask-preference": [
      { id: "picture-first", text: "그림을 먼저 보여주고 한 문장만 말하고 싶어요. 지우가 옆에서 들어주면 더 편할 것 같아요.", when: (p) => p.trust + p.safety + p.peerSupport >= 145 },
      { id: "one-more-minute", text: "조금만 더 준비하면 할 수 있을 것 같아요. 말 대신 그림으로 시작해도 될까요?", when: (p) => p.load >= 55 || p.safety < 45 },
      { id: "private-help", text: "친구들이 다 보는 곳에서는 어렵지만, 선생님과 먼저 연습해 볼 수 있어요.", when: () => true },
    ],
  },
  doyun: {
    "adapt-learning": [
      { id: "hands-on", text: "손으로 만든 다음 그림을 그리니까 어디부터 시작할지 알겠어요. 작은 부분부터 해볼게요.", when: (p) => p.understanding + p.support >= 105 },
      { id: "ask-again", text: "방법은 알 것 같은데, 첫 부분을 같이 시작해 주실 수 있어요?", when: (p) => p.load >= 58 || p.understanding < 48 },
      { id: "try-alone", text: "먼저 제 방식으로 해보고, 막히면 다시 도움을 요청할게요.", when: () => true },
    ],
    "ask-preference": [
      { id: "model", text: "분수 막대처럼 직접 놓아보면 이해가 쉬워요. 다음 문제에서도 써보고 싶어요.", when: (p) => p.understanding < 62 || p.memory > 0 },
      { id: "peer", text: "민재랑 풀이를 비교해 보면 제가 놓친 부분을 찾을 수 있을 것 같아요.", when: (p) => p.peerSupport >= 48 },
      { id: "explain", text: "제가 먼저 풀어볼게요. 다 풀고 나서 풀이를 함께 확인해 주세요.", when: () => true },
    ],
  },
  jiwoo: {
    "peer-cooperation": [
      { id: "partner", text: "소라가 그림을 보여주면 제가 관찰한 장소를 옆에 적어줄게요.", when: (p) => p.peerSupport >= 45 },
      { id: "listen", text: "먼저 친구들 이야기를 듣고, 제가 본 점을 덧붙여 볼게요.", when: () => true },
    ],
  },
  minjae: {
    "peer-cooperation": [
      { id: "compare", text: "제 풀이와 도윤이 방법을 나란히 놓고 어디가 다른지 같이 볼게요.", when: (p) => p.peerSupport >= 45 },
      { id: "wait", text: "제가 먼저 설명하기보다 도윤이가 해본 다음 필요한 부분을 도울게요.", when: () => true },
    ],
  },
};

const clamp = (value) => Math.max(0, Math.min(100, value));

export function createClassroomDynamics(seed = 2026) {
  return {
    seed,
    sequence: 0,
    students: Object.fromEntries(PILOT_STUDENTS.map((id) => [id, {
      safety: 52, trust: 50, understanding: id === "doyun" ? 46 : 52,
      willingness: 50, belonging: 52, load: 38, fatigue: 18,
      support: id === "doyun" ? 58 : 42, peerSupport: 48,
      memories: [], actions: [],
    }])),
    seenEvents: [],
    log: [],
  };
}

function getProfile(state, id) {
  const profile = state.classroomDynamics?.students?.[id];
  const student = state.students?.[id];
  if (!profile || !student) return null;
  const peerValues = Object.entries(student.peers || {})
    .filter(([peerId]) => PILOT_STUDENTS.includes(peerId))
    .map(([, value]) => value);
  return {
    ...profile,
    trust: clamp((profile.trust + student.relationship) / 2),
    peerSupport: clamp((profile.peerSupport + (peerValues.length ? peerValues.reduce((sum, value) => sum + value, 0) / peerValues.length : 50)) / 2),
    memory: profile.memories.length,
    support: clamp(profile.support + Math.min(18, (student.unresolved || []).length * 8)),
    load: clamp(profile.load + Math.min(20, (student.unresolved || []).length * 6)),
  };
}

function chooseResponse(state, studentId, kind, isPublic) {
  const profile = getProfile(state, studentId);
  const candidates = responseSets[studentId]?.[kind];
  if (!profile || !candidates?.length) return null;
  const available = candidates.filter((candidate) => candidate.when(profile));
  const publicPenalty = isPublic ? 18 : 0;
  const score = (candidate) => {
    const base = candidate.id === "picture" || candidate.id === "picture-first" || candidate.id === "hands-on" || candidate.id === "partner" || candidate.id === "compare" ? profile.safety + profile.trust + profile.peerSupport : profile.understanding + profile.willingness;
    const stableTieBreak = (state.classroomDynamics.seed + state.classroomDynamics.sequence + candidate.id.length * 13) % 7;
    return base - publicPenalty + stableTieBreak;
  };
  return available.sort((left, right) => score(right) - score(left))[0];
}

function shift(profile, key, amount) {
  if (!(key in profile) || !amount) return;
  const diminishing = amount > 0 ? Math.max(0.3, (100 - profile[key]) / 55) : Math.max(0.3, profile[key] / 55);
  profile[key] = clamp(profile[key] + amount * diminishing);
}

export function applyTeacherAction(state, action, scene) {
  if (!state.classroomDynamics || state.scenarioId !== "day-one-classroom") return null;
  const metadata = typeof action === "string" ? ACTIONS[action] : action;
  if (!metadata) return null;
  const sceneCast = scene?.cast || [];
  const primary = metadata.target && sceneCast.includes(metadata.target) ? metadata.target : null;
  const recipients = primary ? [primary] : sceneCast.filter((id) => PILOT_STUDENTS.includes(id));
  if (metadata.peers) recipients.push(...metadata.peers.filter((id) => sceneCast.includes(id) && PILOT_STUDENTS.includes(id)));
  const uniqueRecipients = [...new Set(recipients)];
  if (!uniqueRecipients.length) return null;

  if (primary && metadata.peers && (metadata.linkPeers || ["peer-cooperation", "shared-participation"].includes(metadata.kind))) {
    for (const peerId of metadata.peers) {
      if (!sceneCast.includes(peerId) || !state.students[primary]?.peers || !state.students[peerId]?.peers) continue;
      const current = state.students[primary].peers[peerId] ?? 50;
      const next = clamp(current + (100 - current) * 0.08);
      state.students[primary].peers[peerId] = next;
      state.students[peerId].peers[primary] = clamp((state.students[peerId].peers[primary] ?? 50) + (100 - (state.students[peerId].peers[primary] ?? 50)) * 0.08);
    }
  }

  const dynamics = state.classroomDynamics;
  dynamics.sequence += 1;
  let primaryResponse = null;
  const relatedResponses = [];
  for (const studentId of uniqueRecipients) {
    const profile = dynamics.students[studentId];
    if (!profile) continue;
    const isPrimary = studentId === primary;
    const activeKind = isPrimary ? metadata.kind : metadata.kind === "whole-class-guidance" ? "whole-class-guidance" : "peer-cooperation";
    const response = responseSets[studentId]?.[activeKind] ? chooseResponse(state, studentId, activeKind, metadata.public) : null;
    if (isPrimary && response) primaryResponse = { studentId, ...response };
    else if (response) relatedResponses.push({ studentId, ...response });
    profile.actions.push({ kind: metadata.kind, sceneId: scene?.id, sequence: dynamics.sequence });
    if (profile.actions.length > 24) profile.actions.shift();
    const impact = isPrimary ? 1 : 0.42;
    if (["private-checkin", "private-invitation", "ask-preference", "follow-up"].includes(metadata.kind)) {
      shift(profile, "safety", 8 * impact);
      shift(profile, "trust", 6 * impact);
      shift(profile, "willingness", 5 * impact);
      shift(profile, "support", -5 * impact);
    } else if (["adapt-learning", "student-choice"].includes(metadata.kind)) {
      shift(profile, "understanding", 7 * impact);
      shift(profile, "willingness", 6 * impact);
      shift(profile, "load", -7 * impact);
      shift(profile, "support", -8 * impact);
    } else if (metadata.kind === "defer-support") {
      shift(profile, "load", 8 * impact);
      shift(profile, "support", 10 * impact);
    } else if (["peer-cooperation", "shared-participation"].includes(metadata.kind)) {
      shift(profile, "belonging", 6 * impact);
      shift(profile, "peerSupport", 8 * impact);
      shift(profile, "willingness", 4 * impact);
    } else if (metadata.kind === "whole-class-guidance") {
      shift(profile, "understanding", 3 * impact);
      if (isPrimary === false && profile.support > 55) shift(profile, "load", 4);
    }
    if (state.students[studentId]?.unresolved?.length) {
      shift(profile, "support", Math.min(8, state.students[studentId].unresolved.length * 3));
      shift(profile, "load", Math.min(5, state.students[studentId].unresolved.length * 2));
    }
    profile.memories.push({
      sequence: dynamics.sequence,
      at: state.elapsedMinutes,
      sceneId: scene?.id || "",
      action: metadata.kind,
      related: uniqueRecipients.filter((id) => id !== studentId),
      responseId: response?.id || null,
      unresolved: (state.students[studentId]?.unresolved || []).slice(-2),
    });
    if (profile.memories.length > 16) profile.memories.shift();
  }

  const textParts = [primaryResponse?.text, ...relatedResponses.map((item) => `${item.studentId === "minjae" ? "민재" : item.studentId === "jiwoo" ? "지우" : item.studentId === "sora" ? "소라" : "도윤"}: ${item.text}`)].filter(Boolean);
  const text = textParts.length ? textParts.join(" ") : null;
  const entry = {
    id: `dynamic-${dynamics.sequence}`,
    at: state.elapsedMinutes,
    sceneId: scene?.id || "",
    action: metadata.kind,
    target: primary,
    relatedStudents: uniqueRecipients.filter((id) => id !== primary),
    response: text,
    responseId: primaryResponse?.id || null,
    relatedResponses: relatedResponses.map(({ studentId, id, text: responseText }) => ({ studentId, id, text: responseText })),
    public: Boolean(metadata.public),
  };
  dynamics.log.push(entry);
  return { entry, response: text, focus: primary || uniqueRecipients[0], mood: primaryResponse ? "thoughtful" : "warm" };
}

export function selectDynamicEvent(state, baseSceneId) {
  if (!state.classroomDynamics || state.scenarioId !== "day-one-classroom") return null;
  const dynamics = state.classroomDynamics;
  const sora = dynamics.students.sora;
  const doyun = dynamics.students.doyun;
  if (baseSceneId === "math.open" && !dynamics.seenEvents.includes("sora-request") && sora.actions.length) {
    dynamics.seenEvents.push("sora-request");
    const hasEarlierTalk = sora.memories.some((memory) => memory.action === "private-checkin" || memory.action === "private-invitation");
    const text = hasEarlierTalk
      ? "선생님, 아까 그림을 먼저 보여드리는 게 편하다고 했잖아요. 오늘 활동에서도 그렇게 시작해도 될까요? 지우가 옆에서 도와주겠대요."
      : "선생님, 발표할 때 그림으로 먼저 보여줘도 돼요? 말로 설명하는 건 조금 더 생각해 보고 싶어요.";
    return {
      id: "dynamic.sora-request", baseSceneId, period: "과학 활동 · 학생의 새 요청", time: "장면 이동",
      place: "창가 모둠", background: "window-group", cast: ["sora", "jiwoo", "minjae"], speaker: "sora",
      text, inner: "이전 경험과 지금 원하는 참여 방식을 확인하고 다음 수업으로 연결합니다.",
      choices: [
        { id: "dynamic-sora-ask-choice", label: "소라에게 편한 표현 방법과 순서를 다시 묻는다", cost: 2, result: "소라가 원하는 방식으로 활동 순서를 조정한다.", agentAction: "dynamic-sora-ask", effect: { flags: { soraDynamicChoiceKnown: true }, clearUnresolved: { sora: ["그림을 어떻게 나눌지 아직 결정하지 않음"] } }, next: "math.open" },
        { id: "dynamic-sora-peer-choice", label: "소라와 지우가 그림과 기록을 함께 나누게 한다", cost: 3, result: "지우가 관찰 장소를 기록하고 소라가 그림을 설명하기로 한다.", agentAction: "dynamic-sora-peer", effect: { flags: { soraPeerSupport: true }, students: { sora: { peers: { jiwoo: 4 } }, jiwoo: { peers: { sora: 4 } } } }, next: "math.open" },
        { id: "dynamic-sora-defer-choice", label: "수학 활동 뒤 다시 확인하기로 약속한다", cost: 1, result: "소라와 활동 뒤에 다시 이야기하기로 약속한다.", agentAction: "dynamic-sora-defer", effect: { flags: { soraFollowupPending: true }, students: { sora: { unresolved: "그림을 어떻게 나눌지 아직 결정하지 않음" } }, promises: [{ id: "dynamic-promise-sora", studentId: "sora", due: "afterschool", label: "소라가 편한 그림 발표 방법 다시 확인" }] }, next: "math.open" },
      ],
    };
  }
  if (baseSceneId === "afterschool.open" && state.flags.soraFollowupPending && !dynamics.seenEvents.includes("sora-followup")) {
    dynamics.seenEvents.push("sora-followup");
    return {
      id: "dynamic.sora-followup", baseSceneId, period: "방과 후 · 약속한 대화", time: "장면 이동",
      place: "하교 후 교실", background: "after-school", cast: ["sora", "jiwoo"], speaker: "sora",
      text: "선생님, 수학 활동 뒤에 다시 이야기하기로 한 거 기억하고 있어요. 내일은 그림을 먼저 보여주고 지우가 장소를 적어주면 좋겠어요.",
      inner: "약속을 이어가거나, 이유를 나누고 다시 만날 시간을 정할 수 있습니다.",
      choices: [
        { id: "dynamic-sora-followup-keep", label: "소라의 제안을 듣고 약속한 대화를 마친다", cost: 3, result: "소라가 그림을 먼저 보여주고 지우가 장소를 기록하는 방식으로 약속을 정리한다.", agentAction: "dynamic-sora-followup", effect: { flags: { soraFollowupKept: true }, promiseAction: { action: "keep", promiseId: "dynamic-promise-sora", studentId: "sora" }, clearUnresolved: { sora: ["그림을 어떻게 나눌지 아직 결정하지 않음"] } }, next: "afterschool.open" },
        { id: "dynamic-sora-followup-reschedule", label: "이유를 설명하고 내일 다시 만날 시간을 정한다", cost: 1, result: "소라에게 이유를 설명하고 내일 아침에 다시 이야기하기로 한다.", agentAction: { kind: "defer-support", target: "sora", public: false }, effect: { promiseAction: { action: "reschedule", promiseId: "dynamic-promise-sora", studentId: "sora" }, flags: { soraFollowupRescheduled: true } }, next: "afterschool.open" },
      ],
    };
  }
  const doyunNeedsSupport = doyun.actions.length && (doyun.support >= 63 || (state.students.doyun?.unresolved || []).length > 0);
  if (baseSceneId === "afternoon.open" && doyunNeedsSupport && !dynamics.seenEvents.includes("doyun-request")) {
    dynamics.seenEvents.push("doyun-request");
    const hasPriorSupport = doyun.memories.some((memory) => memory.action === "adapt-learning" || memory.action === "peer-cooperation");
    const text = hasPriorSupport
      ? "선생님, 아까 손으로 먼저 해보니까 도움이 됐어요. 다음 활동에서도 제가 먼저 방법을 골라보고, 막히면 질문해도 될까요?"
      : "선생님, 분수 문제를 그림으로 보면 좋을 것 같은데 어디부터 시작할지 헷갈려요. 잠깐 같이 봐주실 수 있어요?";
    return {
      id: "dynamic.doyun-request", baseSceneId, period: "오후 활동 · 학생의 도움 요청", time: "장면 이동",
      place: "교실", background: "classroom-main", cast: ["doyun", "minjae", "jiwoo"], speaker: "doyun",
      text, inner: "이전의 지원 방식과 지금의 학습 요구를 함께 살펴봅니다.",
      choices: [
        { id: "dynamic-doyun-ask-choice", label: "도윤에게 먼저 시도할 방법과 필요한 도움을 묻는다", cost: 2, result: "도윤이 원하는 지원을 정하고 다음 활동을 시작한다.", agentAction: "dynamic-doyun-ask", effect: { flags: { doyunSupportChosen: true } }, next: "afternoon.open" },
        { id: "dynamic-doyun-peer-choice", label: "민재와 풀이 방법을 나란히 비교하도록 돕는다", cost: 3, result: "도윤과 민재가 풀이를 비교하고 서로 다른 부분을 찾는다.", agentAction: "dynamic-doyun-peer", effect: { flags: { doyunPeerSupport: true }, students: { doyun: { peers: { minjae: 4 } }, minjae: { peers: { doyun: 4 } } } }, next: "afternoon.open" },
      ],
    };
  }
  return null;
}

export function buildDynamicsJournal(state) {
  const dynamics = state.classroomDynamics;
  if (!dynamics) return null;
  return {
    memories: dynamics.students.sora.memories.length + dynamics.students.jiwoo.memories.length + dynamics.students.minjae.memories.length + dynamics.students.doyun.memories.length,
    actions: dynamics.log.length,
    reactions: dynamics.log.filter((entry) => entry.response).map((entry) => ({
      time: entry.at,
      sceneId: entry.sceneId,
      target: entry.target,
      response: entry.response,
      relatedStudents: entry.relatedStudents,
      action: entry.action,
    })),
    events: dynamics.seenEvents.slice(),
    openNeeds: PILOT_STUDENTS.flatMap((id) => {
      const student = state.students[id];
      return (student?.unresolved || []).map((text) => ({ studentId: id, text }));
    }),
    nextSupport: state.flags.soraFollowupPending ? "방과 후 소라와 약속한 참여 방법을 다시 확인합니다." : state.flags.doyunSupportChosen ? "도윤이 요청한 지원 방법이 다음 활동에서 도움이 되었는지 살펴봅니다." : "이번에 확인하지 못한 학생의 요구가 남아 있으면 다음 수업에서 다시 물어볼 수 있습니다.",
  };
}

export function advanceClassroomDynamics(state, scene) {
  const dynamics = state.classroomDynamics;
  if (!dynamics || !scene) return;
  const elapsed = state.elapsedMinutes || 0;
  const passed = Math.max(0, elapsed - (dynamics.lastElapsed ?? elapsed));
  if (passed) {
    for (const id of scene.cast || []) {
      const profile = dynamics.students[id];
      if (!profile) continue;
      shift(profile, "fatigue", Math.min(5, passed * 0.08));
      if (profile.support > 58) shift(profile, "load", Math.min(3, passed * 0.035));
    }
  }
  dynamics.lastElapsed = elapsed;
}
