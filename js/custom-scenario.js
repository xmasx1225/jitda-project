import { validateStory } from "./engine.js";
import { STUDENTS } from "./students.js";

export const ISSUE_OPTIONS = [
  { id: "participation-gap", label: "학생 간 참여 격차" },
  { id: "understanding", label: "학습 내용 이해 부족" },
  { id: "time-short", label: "수업 시간 부족" },
  { id: "unexpected-question", label: "학생의 예상하지 못한 질문" },
  { id: "peer-conflict", label: "학생 간 갈등" },
  { id: "role-division", label: "활동 및 역할 분담 문제" },
  { id: "device-error", label: "디지털 기기 오류" },
  { id: "ai-ethics", label: "AI 활용과 디지털 윤리" },
];

export const ACTIVITY_OPTIONS = [
  { id: "individual", label: "개별 활동", detail: "혼자 생각하고 기록하기" },
  { id: "pair", label: "짝 활동", detail: "둘이 서로 설명하기" },
  { id: "group", label: "모둠 활동", detail: "역할을 나누어 함께 하기" },
  { id: "discussion", label: "전체 토의", detail: "여러 관점을 함께 듣기" },
  { id: "project", label: "프로젝트 수업", detail: "자료를 모아 결과 만들기" },
  { id: "digital", label: "디지털 도구 활용", detail: "기기나 AI 도구를 선택적으로 쓰기" },
];

export const DEFAULT_CUSTOM_FORM = {
  schoolLevel: "초등학교",
  grade: "5",
  subject: "사회",
  title: "",
  topic: "우리 동네의 변화",
  objective: "주변의 문제를 살펴보고 근거를 들어 해결 방법을 설명한다",
  duration: "40",
  activity: "group",
  situations: ["participation-gap", "role-division"],
  context: "",
};

const ISSUE_LIBRARY = {
  "participation-gap": {
    label: "학생 간 참여 격차",
    place: "창가 모둠", background: "window-group", cast: ["sora", "minjae", "jiwoo"], speaker: "sora",
    prompt: (c) => `선생님, ${c.topic} 자료는 민재가 거의 다 찾았어요. 제가 고른 사진도 발표에 넣어도 돼요?`,
    question: "활동 결과를 서두르면서 아직 말하지 않은 학생의 참여를 어떻게 확인할까?",
    choices: [
      { label: "각자 맡은 일과 아직 나누지 못한 생각을 한 번씩 듣는다", cost: 3, branch: "voice", result: "소라는 고른 사진을 보여주고, 민재는 자료를 찾으며 어려웠던 점을 말했다.", flags: { invitedQuietVoice: true }, students: { sora: { relationship: 4, participation: "고른 사진을 모둠과 나눔" }, minjae: { feeling: "맡은 일을 설명함" } } },
      { label: "남은 시간과 발표 목표를 다시 알려주고 모둠이 역할을 조정하게 한다", cost: 2, branch: "goal", result: "아이들은 남은 시간 안에 자료와 사진을 나눠 정리하기로 했다.", flags: { goalRestated: true }, students: { jiwoo: { participation: "남은 역할을 친구와 조정" } } },
    ],
    follow: {
      voice: { speaker: "sora", text: "제가 고른 사진을 발표에 넣기로 했어요. 사진을 고른 이유도 한 문장으로 말해볼게요.", choice: "소라가 고른 사진을 발표에 넣고 이유를 덧붙인다", result: "소라의 자료가 모둠 발표에 반영됐다. 발표 준비에 시간이 조금 더 들었다." },
      goal: { speaker: "minjae", text: "역할을 나눠 다시 하니까 정리는 빨리 됐어요. 다른 모둠은 어디까지 했는지도 궁금해요.", choice: "한 모둠만 더 살펴보고 발표 시간을 다시 맞춘다", result: "다른 모둠 상황을 확인해 발표 순서를 조정했다. 먼저 마친 모둠은 질문을 준비했다." },
    },
  },
  understanding: {
    label: "학습 내용 이해 부족",
    place: "칠판 앞", background: "classroom-main", cast: ["harin", "doyun", "narae"], speaker: "harin",
    prompt: (c) => `선생님, ${c.topic}에서 이 부분이 잘 이해가 안 돼요. 예시를 하나 더 볼 수 있을까요?`,
    question: "설명을 더하는 것과 학생이 어디에서 막혔는지 먼저 듣는 일 중 무엇이 필요할까?",
    choices: [
      { label: "어디까지 이해했는지 먼저 묻고, 막힌 단계만 다시 본다", cost: 4, branch: "check", result: "하린은 앞부분은 이해했고, 마지막 단계에서 헷갈렸다고 설명했다.", flags: { checkedUnderstanding: true }, students: { harin: { relationship: 4, feeling: "막힌 지점을 말함" } } },
      { label: "전체가 함께 볼 수 있도록 짧은 예시를 하나 더 푼다", cost: 3, branch: "model", result: "몇몇 학생은 예시를 보고 다시 시작했다. 다른 학생에게도 같은 설명이 필요한지 살펴봐야 한다.", flags: { sharedExample: true }, students: { narae: { participation: "예시를 보고 질문을 적음" } } },
    ],
    follow: {
      check: { speaker: "doyun", text: "저도 같은 데서 헷갈렸어요. 손으로 순서를 만들어 보니까 조금 알겠어요.", choice: "이해한 학생이 풀이 순서를 말로 설명해보게 한다", result: "도윤이 순서를 설명하고 하린이 자신의 말로 다시 정리했다." },
      model: { speaker: "narae", text: "예시를 보니까 알겠어요. 그런데 우리 모둠 문제에도 이 방법을 써도 되나요?", choice: "새 예시와 모둠 과제의 공통점을 같이 찾아본다", result: "학생들이 예시에서 본 방법을 모둠 과제에 적용해 보기로 했다." },
    },
  },
  "time-short": {
    label: "수업 시간 부족",
    place: "교실 앞 발표 자리", background: "presentation", cast: ["minjae", "harin", "sora"], speaker: "minjae",
    prompt: () => "선생님, 발표 자료는 거의 됐는데 발표할 모둠이 아직 남았어요. 시간을 줄여야 할 것 같아요.",
    question: "모든 모둠의 공유와 학생이 충분히 설명할 시간을 어떻게 나눌까?",
    choices: [
      { label: "모둠마다 핵심 한 가지씩만 발표하고 질문은 다음으로 남긴다", cost: 3, branch: "short", result: "모든 모둠이 한 가지씩 공유했다. 질문은 칠판에 남겨 다음 시간에 이어가기로 했다.", flags: { shortShare: true }, students: { minjae: { participation: "핵심 내용을 짧게 발표" } } },
      { label: "발표 순서를 조정하고 아직 말하지 않은 모둠을 먼저 듣는다", cost: 4, branch: "voice", result: "준비가 덜 된 모둠에 짧은 시간을 더 주었다. 마무리 안내는 조금 줄였다.", flags: { lateGroupHeard: true }, students: { sora: { participation: "모둠 관찰을 한 문장으로 나눔" } } },
    ],
    follow: {
      short: { speaker: "harin", text: "다음 시간에 질문을 이어가면 저희가 찾아본 자료도 더 설명할 수 있어요.", choice: "남은 질문을 다음 활동 시작에 다룬다고 안내한다", result: "수업은 예정한 시간에 마쳤고 다음 활동의 질문이 남았다." },
      voice: { speaker: "sora", text: "저희 모둠도 짧게 발표했어요. 한 문장이라 덜 떨렸어요.", choice: "발표 뒤 각 모둠이 보충할 방법을 한 가지씩 적게 한다", result: "말할 시간을 줄이면서도 추가 설명을 남길 방법을 정했다." },
    },
  },
  "unexpected-question": {
    label: "예상하지 못한 질문",
    place: "교실 앞", background: "presentation", cast: ["yuchan", "narae", "jiwoo"], speaker: "yuchan",
    prompt: (c) => `선생님, 그런데 ${c.topic}은 다른 지역에서도 똑같이 나타나요?`,
    question: "예상하지 못한 질문을 지금 함께 탐구할지, 수업 흐름을 위해 남겨둘지 판단해야 한다.",
    choices: [
      { label: "질문을 수업 목표와 연결해 아는 점과 모르는 점을 나눈다", cost: 4, branch: "explore", result: "학생들은 현재 자료에서 확인할 수 있는 점과 추가 조사가 필요한 점을 나눴다.", flags: { questionExplored: true }, students: { yuchan: { participation: "질문을 탐구 주제로 연결" } } },
      { label: "질문을 기록하고 다음 시간에 확인하기로 약속한다", cost: 2, branch: "save", result: "질문을 칠판에 남겼다. 오늘 계획한 활동을 마치고 다음 수업에서 이어가기로 했다.", flags: { questionSaved: true }, students: { narae: { participation: "다음 시간 질문 기록" } } },
    ],
    follow: {
      explore: { speaker: "narae", text: "자료마다 설명이 조금 다르네요. 어디서 나온 자료인지도 적어야겠어요.", choice: "자료의 출처와 조사 범위를 함께 기록한다", result: "학생들은 자료가 다룬 지역과 출처를 함께 표시했다." },
      save: { speaker: "jiwoo", text: "질문을 적어뒀으니까 다음에 다시 찾아볼 수 있겠어요.", choice: "다음 수업에서 확인할 자료 담당을 정한다", result: "질문과 자료 확인 계획을 남겼다." },
    },
  },
  "peer-conflict": {
    label: "학생 간 갈등",
    place: "모둠 책상", background: "rear-group", cast: ["sora", "jiwoo", "minjae"], speaker: "sora",
    prompt: () => "선생님, 제 의견은 안 듣고 자기들끼리 정했어요. 저는 뭘 하면 돼요?",
    question: "지금 들은 이야기를 사실 전체로 단정하지 않고, 학생이 원하는 도움과 안전을 확인해야 한다.",
    choices: [
      { label: "소라에게 원하는 도움을 묻고 본인이 편한 방식으로 의견을 전한다", cost: 3, branch: "choice", result: "소라는 먼저 자기 의견을 말한 뒤 모둠 친구들의 생각도 듣고 싶다고 했다.", flags: { studentChoiceHonored: true }, students: { sora: { relationship: 5, feeling: "원하는 대화 방식을 말함" } } },
      { label: "각 학생의 설명을 따로 듣고 확인한 사실과 추측을 나눈다", cost: 4, branch: "listen", result: "소라와 지우가 각각 설명했다. 누가 일부러 그랬는지는 아직 확인되지 않았다.", flags: { separateAccounts: true }, students: { sora: { relationship: 3 }, jiwoo: { feeling: "자기 설명을 전함" } } },
    ],
    follow: {
      choice: { speaker: "jiwoo", text: "소라 의견을 못 들은 건 맞아요. 일부러 그런 건 아니었는데, 다음에는 먼저 물어볼게요.", choice: "모둠에 의견을 확인하는 순서를 함께 정한다", result: "모둠은 결정을 내리기 전 각자 의견을 한 번씩 확인하기로 했다." },
      listen: { speaker: "sora", text: "다 들었으니 이제 제가 어떤 방식으로 같이할지 정하고 싶어요.", choice: "소라가 원하는 참여 방법과 다시 확인할 시간을 정한다", result: "소라는 이번 활동에서 맡을 일을 정했고, 이후에도 참여가 이어지는지 보기로 했다." },
    },
  },
  "role-division": {
    label: "활동 및 역할 분담",
    place: "모둠 책상", background: "window-group", cast: ["sora", "minjae", "jiwoo", "harin"], speaker: "harin",
    prompt: () => "선생님, 역할은 정했는데 민재가 자료랑 발표를 다 하고 있어요. 저는 기록만 하고 있어요.",
    question: "역할 이름만 나눈 상태와 실제 참여가 나뉜 상태는 다를 수 있다.",
    choices: [
      { label: "각자 지금까지 한 일을 말하고 남은 일을 다시 나눈다", cost: 3, branch: "redistribute", result: "민재가 맡은 일을 확인하고 사진 고르기와 발표 정리를 새로 나눴다.", flags: { tasksRedistributed: true }, students: { harin: { participation: "남은 자료 정리 제안" }, minjae: { feeling: "맡은 일과 남은 일을 나눔" } } },
      { label: "다음 5분 동안 역할을 바꿔 해보고 어려운 점을 확인한다", cost: 4, branch: "rotate", result: "역할을 바꿔보니 자료를 찾는 데 시간이 더 필요했다. 발표는 한 가지로 줄이기로 했다.", flags: { rolesRotated: true }, students: { sora: { participation: "자료 찾기 역할 체험" } } },
    ],
    follow: {
      redistribute: { speaker: "harin", text: "이제 제가 사진을 정리하고 민재는 발표 문장을 다듬기로 했어요.", choice: "역할과 실제 맡은 일을 칠판에 간단히 적는다", result: "누가 무엇을 하는지 모둠이 함께 볼 수 있게 기록했다." },
      rotate: { speaker: "minjae", text: "역할을 바꿔보니까 자료 찾는 데 시간이 더 걸렸어요. 발표는 하나만 하죠.", choice: "발표 범위를 줄이고 남은 활동 시간을 다시 안내한다", result: "모둠은 핵심 한 가지를 골라 마무리했다." },
    },
  },
  "device-error": {
    label: "디지털 기기 오류",
    place: "교실 뒤쪽", background: "rear-group", cast: ["doyun", "narae", "yuchan"], speaker: "doyun",
    prompt: () => "선생님, 태블릿 로그인이 안 돼요. 다른 모둠은 벌써 자료를 찾고 있어요.",
    question: "접속을 기다릴 시간과 같은 학습 목표를 이어갈 대안을 함께 준비해야 한다.",
    choices: [
      { label: "접속을 확인하면서 같은 자료를 인쇄본으로 건넨다", cost: 3, branch: "paper", result: "로그인 절차를 확인하는 동안 인쇄 자료로 조사 활동을 시작했다.", flags: { paperBackup: true }, students: { doyun: { participation: "인쇄 자료로 조사 시작", relationship: 3 } } },
      { label: "기기 없이 가능한 관찰·질문 만들기부터 시작한다", cost: 2, branch: "offline", result: "학생들은 먼저 알고 싶은 질문을 만들었다. 접속이 복구되면 필요한 자료만 찾기로 했다.", flags: { offlineStart: true }, students: { narae: { participation: "자료 검색 질문 정리" } } },
    ],
    follow: {
      paper: { speaker: "narae", text: "종이로 먼저 찾았어요. 접속되면 사진 자료만 추가하면 되겠어요.", choice: "두 방식에서 얻은 자료를 같은 기준으로 비교한다", result: "인쇄 자료와 온라인 자료를 출처와 내용 기준으로 함께 살폈다." },
      offline: { speaker: "doyun", text: "로그인이 됐어요. 아까 만든 질문으로 필요한 것만 찾아볼게요.", choice: "처음 만든 질문에 답하는 자료만 찾아본다", result: "기기 복구 뒤 탐구 질문과 직접 연결되는 자료를 찾았다." },
    },
  },
  "ai-ethics": {
    label: "AI 활용과 디지털 윤리",
    place: "모둠 책상", background: "window-group", cast: ["minjae", "sora", "harin"], speaker: "minjae",
    prompt: () => "AI가 만든 설명을 발표에 넣었어요. 자료를 확인하진 않았는데, 문장이 괜찮아 보여요.",
    question: "그럴듯한 문장과 확인된 근거를 구분하고 학생의 생각이 드러나도록 도울 수 있다.",
    choices: [
      { label: "수업 자료와 비교해 확인한 내용만 발표에 남긴다", cost: 4, branch: "verify", result: "학생들은 AI 문장과 수업 자료를 대조해 확인되지 않은 부분을 표시했다.", flags: { customAiVerified: true }, students: { minjae: { participation: "문장 근거를 수업 자료와 비교" } } },
      { label: "자료를 덮고 자기 말로 다시 설명한 뒤 차이를 확인한다", cost: 3, branch: "own-words", result: "민재는 자료를 덮고 자기 설명을 썼다. 확인한 근거와 표현을 나눠 살폈다.", flags: { customOwnWords: true }, students: { minjae: { participation: "자기 말로 다시 설명" } } },
    ],
    follow: {
      verify: { speaker: "harin", text: "이 부분은 자료에서 확인되지 않아요. 빼거나 질문으로 남겨야 할 것 같아요.", choice: "확인되지 않은 내용을 빼고 남은 질문으로 기록한다", result: "검증된 내용만 발표에 남기고, 확인이 필요한 부분은 질문으로 보관했다." },
      "own-words": { speaker: "sora", text: "AI 문장하고 민재가 쓴 설명이 조금 달라요. 어떤 근거를 썼는지도 적을까요?", choice: "학생 설명과 근거 출처를 함께 표시한다", result: "학생의 설명과 참고한 근거를 구분해 기록했다." },
    },
  },
};

const ACTIVITY_CONTEXT = {
  individual: { label: "개별 활동", opener: "학생들이 각자 생각을 적고 있다.", cast: ["sora", "harin", "narae"] },
  pair: { label: "짝 활동", opener: "짝끼리 서로 설명하며 활동을 시작했다.", cast: ["sora", "jiwoo", "doyun"] },
  group: { label: "모둠 활동", opener: "모둠별로 역할을 나누어 활동하고 있다.", cast: ["sora", "minjae", "jiwoo", "harin"] },
  discussion: { label: "전체 토의", opener: "교실 앞에서 학생들이 차례로 의견을 나눈다.", cast: ["minjae", "narae", "jiwoo"] },
  project: { label: "프로젝트 수업", opener: "모둠별로 자료를 모아 결과물을 만들고 있다.", cast: ["sora", "minjae", "doyun", "narae"] },
  digital: { label: "디지털 도구 활용", opener: "태블릿과 인쇄 자료를 함께 펼쳐 활동을 시작했다.", cast: ["doyun", "minjae", "sora", "yuchan"] },
};

const SUBJECT_CONTEXT = {
  국어: "글의 내용과 표현", 수학: "풀이 방법과 설명", 사회: "주변 사례와 자료", 과학: "관찰과 근거", 도덕: "서로 다른 관점", 미술: "표현 과정과 선택", 실과: "만들기 과정과 안전",
};

function cleanInput(value, maxLength, fallback = "") {
  return String(value || "").replace(/[<>]/g, "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength) || fallback;
}

export function validateCustomScenario(scenario) {
  if (!scenario || typeof scenario !== "object" || !scenario.scenes || typeof scenario.scenes !== "object") return ["시나리오 데이터 형식이 올바르지 않습니다."];
  if (Object.keys(scenario.scenes).length > 40) return ["맞춤형 시나리오는 최대 40개 장면까지 사용할 수 있습니다."];
  const unsafeKeys = new Set(["__proto__", "prototype", "constructor"]);
  const seen = new WeakSet();
  const inspect = (value, path = "시나리오", depth = 0) => {
    if (!value || typeof value !== "object") return [];
    if (depth > 20) return [`${path}: 데이터 중첩이 너무 깊습니다.`];
    if (seen.has(value)) return [`${path}: 순환 참조가 포함되어 있습니다.`];
    seen.add(value);
    if (Array.isArray(value) && value.length > 100) return [`${path}: 목록 길이가 허용 범위를 넘었습니다.`];
    const found = [];
    for (const [key, child] of Object.entries(value)) {
      if (unsafeKeys.has(key)) found.push(`${path}: 허용되지 않는 데이터 키가 있습니다.`);
      if (typeof child === "function" || typeof child === "string" && child.length > 1200) found.push(`${path}.${key}: 데이터 길이 또는 형식이 허용 범위를 넘었습니다.`);
      if (child && typeof child === "object") found.push(...inspect(child, `${path}.${key}`, depth + 1));
    }
    seen.delete(value);
    return found;
  };
  const structuralErrors = inspect(scenario);
  if (structuralErrors.length) return [...new Set(structuralErrors)];
  for (const [id, scene] of Object.entries(scenario.scenes)) {
    if (!scene || typeof scene !== "object" || Array.isArray(scene)) return [`${id}: 장면 데이터 형식이 올바르지 않습니다.`];
  }
  const errors = validateStory(scenario);
  const knownStudents = new Set(STUDENTS.map((student) => student.id));
  const allowedBackgrounds = new Set(["classroom-main", "morning", "sunny", "window-group", "rear-group", "recess", "classroom-recess", "afternoon", "presentation", "closing", "after-school"]);
  const ids = Object.keys(scenario?.scenes || {});
  if (!scenario?.custom) errors.push("맞춤형 시나리오 표시가 없습니다.");
  if (scenario?.mode !== "custom") errors.push("맞춤형 시나리오 모드가 올바르지 않습니다.");
  if (!Array.isArray(scenario?.characters) || !scenario.characters.length) errors.push("가상 등장인물이 없습니다.");
  if (new Set(ids).size !== ids.length) errors.push("장면 ID가 중복되었습니다.");
  for (const scene of Object.values(scenario?.scenes || {})) {
    if (scene.background && !allowedBackgrounds.has(scene.background)) errors.push(`${scene.id}: 허용되지 않은 배경 키입니다.`);
    if (scene.speaker && scene.speaker !== "teacher" && !knownStudents.has(scene.speaker)) errors.push(`${scene.id}: 알 수 없는 발화자 ${scene.speaker}`);
    for (const id of scene.cast || []) if (!knownStudents.has(id)) errors.push(`${scene.id}: 등록되지 않은 학생 ID ${id}`);
    if (!Number.isFinite(scene.timeCost || 0) || (scene.timeCost || 0) < 0 || (scene.timeCost || 0) > 20) errors.push(`${scene.id}: 시간 변화 범위를 벗어났습니다.`);
    for (const choice of scene.choices || []) {
      if (!choice.id || !choice.label || !choice.result) errors.push(`${scene.id}: 선택지 필수 문구가 비어 있습니다.`);
      if (!Number.isFinite(choice.cost || 0) || (choice.cost || 0) < 0 || (choice.cost || 0) > 20) errors.push(`${scene.id}/${choice.id}: 선택 시간 범위를 벗어났습니다.`);
      const effects = choice.effect || {};
      for (const amount of Object.values(effects.class || {})) if (!Number.isFinite(amount) || Math.abs(amount) > 25) errors.push(`${scene.id}/${choice.id}: 상태 변화 범위를 벗어났습니다.`);
      for (const [studentId, patch] of Object.entries(effects.students || {})) {
        if (!knownStudents.has(studentId)) errors.push(`${scene.id}/${choice.id}: 알 수 없는 학생 상태 ${studentId}`);
        if (typeof patch.relationship === "number" && Math.abs(patch.relationship) > 20) errors.push(`${scene.id}/${choice.id}: 관계 변화 범위를 벗어났습니다.`);
      }
    }
  }
  return [...new Set(errors)];
}

function createIssueScene(issueId, config, index, total, variant, customId, orderedSituations = config.situations) {
  const issue = ISSUE_LIBRARY[issueId];
  const slug = `${index + 1}-${issueId}`;
  const decisionId = `custom.${customId}.issue.${slug}`;
  const nextId = index + 1 < total ? `custom.${customId}.issue.${index + 2}-${orderedSituations[index + 1]}` : `custom.${customId}.presentation`;
  const nextIssue = index + 1 < total ? ISSUE_LIBRARY[orderedSituations[index + 1]] : null;
  const choices = issue.choices.map((entry, choiceIndex) => {
    const followId = `custom.${customId}.follow.${slug}.${entry.branch}`;
    return {
      id: `choice-${slug}-${entry.branch}`,
      label: entry.label,
      cost: entry.cost,
      result: entry.result,
      effect: { flags: { [`${slug}-${entry.branch}`]: true, ...(entry.flags || {}) }, students: entry.students || {}, design: { actual: `${issueId}: ${entry.branch}` } },
      next: followId,
    };
  });
  const followScenes = issue.choices.map((entry) => {
    const followId = `custom.${customId}.follow.${slug}.${entry.branch}`;
    const follow = issue.follow[entry.branch];
    return [followId, {
      id: followId,
      period: `활동 ${index + 1} · 이어진 반응`,
      place: issue.place,
      time: "장면 이동",
      background: issue.background,
      cast: issue.cast,
      speaker: follow.speaker,
      text: follow.text,
    inner: `이 장면은 선택한 대응 뒤 이어졌습니다. ${nextIssue ? "다음으로 남은 상황을 살펴봅니다." : "이제 발표와 수업 마무리를 준비합니다."}`,
    choices: [{ id: `continue-${slug}-${entry.branch}`, label: nextIssue ? `${nextIssue.label} 상황을 살펴본다` : "발표 준비와 수업 마무리로 이동한다", cost: 1, result: follow.result, effect: { design: { actual: `후속 장면: ${entry.branch}` } }, next: nextId }],
    }];
  });
  const scene = {
    id: decisionId,
    period: `${config.subject} · 상황 ${index + 1}`,
    place: issue.place,
    time: "장면 이동",
    background: issue.background,
    cast: issue.cast,
    speaker: issue.speaker,
    textVariants: variant % 2 === 1 ? [{ when: { flags: { [`custom-${customId}-alt`]: true } }, text: issue.prompt(config) }] : undefined,
    text: `${ACTIVITY_CONTEXT[config.activity].opener} ${issue.prompt(config)}`,
    inner: issue.question,
    choices,
  };
  return { scene, followScenes };
}

export function generateCustomScenario(rawConfig, variant = 0) {
  const config = {
    schoolLevel: "초등학교",
    grade: String(Math.min(6, Math.max(1, Number(rawConfig.grade) || 5))),
    subject: cleanInput(rawConfig.subject, 20, "사회"),
    title: cleanInput(rawConfig.title, 50, ""),
    topic: cleanInput(rawConfig.topic, 60, "오늘의 수업 주제"),
    objective: cleanInput(rawConfig.objective, 100, "핵심 내용을 근거와 함께 설명한다"),
    duration: Math.min(60, Math.max(30, Number(rawConfig.duration) || 40)),
    activity: ACTIVITY_CONTEXT[rawConfig.activity] ? rawConfig.activity : "group",
    situations: [...new Set((rawConfig.situations || []).filter((id) => ISSUE_LIBRARY[id]))].slice(0, 2),
    context: cleanInput(rawConfig.context, 220, ""),
  };
  if (!config.situations.length) config.situations = ["participation-gap"];
  const safeVariant = Math.max(0, Math.floor(variant));
  const issueOrder = safeVariant % 2 === 1 ? [...config.situations].reverse() : [...config.situations];
  const nonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const id = `custom-${nonce}`;
  const toClock = (minutes) => `${Math.floor(minutes / 60) >= 12 ? "오후" : "오전"} ${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, "0")}`;
  const activity = ACTIVITY_CONTEXT[config.activity];
  const subjectContext = SUBJECT_CONTEXT[config.subject] || "주제와 관련된 자료";
  const customContext = {
    schoolLevel: config.schoolLevel,
    grade: config.grade,
    subject: config.subject,
    title: config.title || config.topic,
    topic: config.topic,
    objective: config.objective,
    duration: config.duration,
    activity: config.activity,
    activityLabel: activity.label,
    situations: issueOrder,
    context: config.context,
    generationMethod: "규칙·템플릿 기반 생성 (AI 미사용)",
    variant: safeVariant,
  };
  const scenario = {
    id,
    mode: "custom",
    custom: true,
    generationMethod: "규칙·템플릿 기반 생성 (AI 미사용)",
    title: config.title || config.topic,
    description: `${config.grade}학년 ${config.subject} · ${activity.label} · ${config.objective}`,
    expectedMinutes: Math.ceil(config.duration / 5),
    start: `custom.${id}.opening`,
    safeEnding: `custom.${id}.ending`,
    startTime: 9 * 60 + 10,
    characters: [...new Set(["sora", "minjae", "jiwoo", "harin", "doyun", "narae", "yuchan"])],
    places: ["교실", "모둠 책상", "창가 모둠", "뒤쪽 모둠", "교실 앞 발표 자리", "하교 후 교실"],
    schedule: [`오전 9:10 · ${config.subject}`, "활동 진행", "수업 마무리"],
    reflection: ["처음 세운 목표가 실제 활동에서 어떻게 드러났나요?", "수업 중 누구의 참여나 어려움을 새롭게 확인했나요?", "다음 수업에서 조정하고 싶은 선택은 무엇인가요?"],
    replay: { checkpoints: [] },
    initialState: { flags: { customScenario: true, [`custom-${id}-alt`]: safeVariant % 2 === 1 } },
    customContext,
    scenes: {},
  };
  const setupId = `custom.${id}.opening`;
  const setupChoices = [
    { id: `custom-${id}-teacher-guidance`, label: "활동 목표와 확인할 기준을 먼저 짧게 안내한다", cost: 3, result: `${config.topic} 활동 목표와 ${subjectContext}를 확인할 기준을 함께 살펴봤다.`, effect: { setup: { opening: "teacher-guidance" }, design: { label: "처음 안내 방식", value: "목표와 확인 기준을 먼저 안내" } }, next: `custom.${id}.activity` },
    { id: `custom-${id}-student-question`, label: "학생들이 먼저 궁금한 점을 말하고 목표와 연결한다", cost: 4, result: `학생들이 ${config.topic}에서 알고 싶은 점을 나눴다. 나온 질문을 수업 목표와 연결했다.`, effect: { setup: { opening: "student-question" }, design: { label: "처음 안내 방식", value: "학생 질문에서 출발" }, flags: { studentQuestionStart: true } }, next: `custom.${id}.activity` },
    { id: `custom-${id}-example-first`, label: "짧은 예시를 먼저 보고 활동 방법을 함께 확인한다", cost: 3, result: `예시를 본 뒤 학생들이 ${config.objective}에서 무엇을 해야 할지 자기 말로 확인했다.`, effect: { setup: { opening: "example-first" }, design: { label: "처음 안내 방식", value: "예시를 보고 활동 방법 확인" } }, next: `custom.${id}.activity` },
  ];
  scenario.scenes[setupId] = {
    id: setupId, period: `${config.grade}학년 ${config.subject} · 수업 시작`, place: "교실", time: "오전 9:10", background: "classroom-main", cast: ["sora", "minjae", "jiwoo", "harin"], speaker: "teacher",
    text: `${config.grade}학년 ${config.subject} 시간. 주제는 ‘${config.topic}’이다. 목표는 ‘${config.objective}’. ${activity.opener}${config.context ? ` 준비 메모: ${config.context}` : ""}`,
    inner: `수업 시간은 약 ${config.duration}분. 시작 안내 방식에 따라 학생들이 활동을 받아들이는 흐름이 달라질 수 있다.`,
    choices: setupChoices,
  };
  scenario.replay.checkpoints.push(setupId);
  scenario.scenes[`custom.${id}.activity`] = {
    id: `custom.${id}.activity`, period: `${config.subject} · ${activity.label}`, place: "모둠 책상", time: toClock(9 * 60 + 10 + Math.max(3, Math.round(config.duration * .32))), background: config.activity === "discussion" ? "presentation" : config.activity === "individual" ? "classroom-main" : "window-group", cast: activity.cast, speaker: "teacher",
    text: `${activity.opener} 오늘 주제 ‘${config.topic}’에서 ${subjectContext}를 찾아 ‘${config.objective}’에 연결해 본다.`,
    inner: config.activity === "digital" ? "디지털 도구는 선택적으로 활용하고, 종이 자료로도 같은 목표에 참여할 수 있다." : "교실을 둘러보며 계획한 활동이 어떻게 진행되는지 살펴본다.",
    choices: [
      { id: `custom-${id}-checkpoint`, label: "중간에 잠깐 멈춰 학생들이 어디까지 했는지 확인한다", cost: 3, result: "확인해보니 모둠마다 진행 속도와 필요한 도움이 조금씩 달랐다.", effect: { flags: { customCheckpoint: true }, design: { actual: "중간 확인 시간을 사용함" } }, next: `custom.${id}.issue.1-${issueOrder[0]}` },
      { id: `custom-${id}-keep-flow`, label: "활동 흐름을 이어가고 막힌 학생이 있는지 돌아본다", cost: 2, result: "활동은 이어졌지만 도움이 필요한 신호가 있었는지 한 번 더 살펴야 한다.", effect: { flags: { customFlowKept: true }, design: { actual: "활동 흐름을 유지하며 순회" } }, next: `custom.${id}.issue.1-${issueOrder[0]}` },
    ],
  };
  scenario.replay.checkpoints.push(`custom.${id}.activity`);

  issueOrder.forEach((issueId, index) => {
    const generated = createIssueScene(issueId, config, index, issueOrder.length, safeVariant, id, issueOrder);
    scenario.scenes[generated.scene.id] = generated.scene;
    scenario.replay.checkpoints.push(generated.scene.id);
    for (const [sceneId, scene] of generated.followScenes) scenario.scenes[sceneId] = scene;
  });

  const endingId = `custom.${id}.ending`;
  const presentationMinute = 9 * 60 + 10 + Math.max(15, config.duration - 8);
  const endingMinute = 9 * 60 + 10 + config.duration;
  scenario.scenes[`custom.${id}.presentation`] = {
    id: `custom.${id}.presentation`, period: `${config.subject} · 수업 마무리`, place: "교실 앞 발표 자리", time: toClock(presentationMinute), background: "presentation", cast: ["minjae", "sora", "harin", "doyun"], speaker: "teacher",
    text: `${config.topic} 활동을 마무리한다. 처음 정한 목표 ‘${config.objective}’가 학생들의 결과와 설명에서 어떻게 드러났는지 살펴본다.`,
    inner: "결과물뿐 아니라 학생이 생각을 나누고 확인한 과정도 함께 돌아보자.",
    choices: [
      { id: `custom-${id}-share`, label: "모둠마다 핵심 한 가지와 근거를 짧게 나눈다", cost: 4, result: "학생들은 활동 결과와 근거를 나눴다. 처음 계획과 달라진 점도 교사 메모에 남겼다.", effect: { flags: { customShared: true }, design: { actual: "핵심 결과와 근거를 공유" } }, next: endingId },
      { id: `custom-${id}-exit-note`, label: "마무리 질문에 각자 답하고 다음 시간 질문을 남긴다", cost: 3, result: "학생별로 이해한 점과 남은 질문을 적었다. 말로 발표하지 않은 생각도 기록에 담겼다.", effect: { flags: { customExitNote: true }, design: { actual: "개별 마무리 질문 사용" } }, next: endingId },
    ],
  };
  scenario.scenes[endingId] = {
    id: endingId, period: "수업 후 · 교사 메모", place: "교탁", time: toClock(endingMinute), background: "after-school", cast: ["sora", "harin"], speaker: "teacher",
    text: `오늘은 ‘${config.objective}’를 목표로 ${activity.label}을 진행했다. 실제 수업에서 일어난 일과 계획을 다시 정리한다.`,
    inner: "계획과 달라진 장면을 다음 수업의 조정점으로 남겨보자.",
    choices: [
      { id: `custom-${id}-reflect`, label: "다음 수업에서 확인할 점을 적고 마친다", cost: 2, result: "수업 목표, 실제 선택, 학생의 참여 과정이 교사 일지에 정리됐다.", effect: { flags: { customReflection: true }, design: { nextStep: "이번 플레이 성찰을 다음 수업 준비에 반영" } }, next: "journal" },
    ],
  };
  scenario.replay.checkpoints.push(endingId);
  return { scenario, config, method: "규칙·템플릿 기반 생성 (AI 미사용)", validation: validateCustomScenario(scenario) };
}
