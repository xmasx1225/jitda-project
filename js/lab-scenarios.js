const inspect = (id, label, target, text, { cost = 1, requires, infoType = "student-report", flags = {}, source } = {}) => ({
  id, label, target, action: "inspect", cost, text, infoType, source,
  requires: { ...(requires || {}), notFlags: [...(requires?.notFlags || []), `used-${id}`] },
  effect: { flags: { [`used-${id}`]: true, ...flags } },
});

const CASES = [
  {
    caseNumber: "02", id: "case-02-missing-supplies", title: "사라진 준비물", description: "민재의 필통이 보이지 않습니다. 마지막으로 본 시점과 주변에서 확인된 일을 나누어 살펴봅니다.", topic: "정황과 사실 구분 · 관계 보호", expectedMinutes: 9, complexity: "보통",
    startTime: 9 * 60 + 40, place: "모둠 책상", cast: ["minjae", "doyun", "yuchan", "harin"], speaker: "minjae", minutes: 12,
    opening: "선생님, 제 필통이 없어졌어요. 아까 도윤이가 제 책상 근처에 있었으니까 가져간 것 같아요.",
    inner: "민재가 필통이 없다고 말했고 도윤이를 의심하고 있습니다. 의심은 아직 확인된 사실이 아닙니다. 마지막으로 본 때와 주변 상황부터 살펴봅니다.",
    initial: { known: "민재가 필통을 찾지 못했고 도윤이가 가져갔을 수 있다고 생각합니다.", unknown: "필통을 마지막으로 본 시점, 책상 주변의 실제 행동, 청소와 자리 이동 과정은 미확인입니다.", concern: "공개적인 지목이 도윤과 모둠 관계에 영향을 줄 수 있습니다.", nextQuestions: "마지막으로 본 장소와 직접 목격한 행동, 다른 가능성을 확인합니다." },
    timeline: ["활동 시작 전 · 필통 위치 미확인", "활동 중 · 책상 주변 이동이 있었는지 확인", "정리 시간 · 청소와 자리 이동 확인"],
    unknowns: { "last-seen": "민재가 필통을 마지막으로 본 시점을 추가로 확인하지 않았습니다.", witness: "직접 본 행동이 무엇인지 목격자에게 묻지 않았습니다.", cleanup: "청소·자리 이동 과정의 정황을 확인하지 않았습니다.", "other-place": "다른 장소에 놓였을 가능성을 확인하지 않았습니다.", "heard-doyun": "도윤의 입장을 직접 듣지 않았습니다.", "checked-colleague-context": "필요한 경우 책임 교직원과 확인 가능한 지원 기록을 상의하지 않았습니다." },
    interactions: [
      inspect("last-seen", "민재에게 필통을 마지막으로 본 때와 장소를 묻기", "minjae", "민재는 활동을 시작하기 전에 필통을 책상 오른쪽에 두었다고 기억합니다. 정확한 시각은 모르며, 중간에 자료를 가지러 자리를 비웠습니다.", { infoType: "student-report", flags: { "last-seen": true } }),
      inspect("doyun-account", "도윤에게 책상 주변에 있었던 이유를 따로 묻기", "doyun", "도윤은 민재 책상 옆에서 색연필을 빌려 유찬에게 돌려주고 있었다고 말합니다. 필통을 만졌는지는 기억나지 않는다고 합니다.", { infoType: "peer-report", requires: { flags: { "last-seen": true } }, flags: { "heard-doyun": true } }),
      inspect("witness-account", "하린에게 직접 본 행동과 보지 못한 부분을 묻기", "harin", "하린은 도윤이 책상 옆을 지나간 것은 보았지만, 손에 무엇이 있었는지와 필통을 가져갔는지는 보지 못했다고 말합니다.", { infoType: "witness-report", flags: { witness: true } }),
      inspect("cleanup-context", "청소와 자리 이동 기록을 확인하기", "desk", "활동 뒤 책상 정리 때 색연필과 활동지가 여러 책상으로 옮겨졌습니다. 필통 이동은 기록되어 있지 않습니다.", { infoType: "context-fact", flags: { cleanup: true } }),
      inspect("other-place", "다른 보관 장소와 자료 바구니를 확인하기", "teacherDesk", "자료 바구니 아래에서 비슷한 색의 필통이 보였지만 이름표는 가려져 있습니다. 소유자는 아직 확인되지 않았습니다.", { infoType: "context-fact", flags: { "other-place": true } }),
      inspect("yuchan-account", "유찬에게 색연필을 돌려받은 뒤 상황을 묻기", "yuchan", "유찬은 도윤에게 색연필을 돌려받았다고 말합니다. 필통을 보거나 옮기는 장면은 보지 못했습니다.", { infoType: "peer-report", requires: { flags: { "heard-doyun": true } }, flags: { "heard-yuchan": true } }),
    ],
    routes: [
      { id: "public-claim", label: "확인 전에 도윤에게 공개적으로 돌려달라고 말한다", result: "주변 학생들이 도윤을 바라본다. 도윤은 필통을 가져가지 않았다고 말하고, 민재도 아직 어디서 잃어버렸는지 확실하지 않다고 덧붙인다.", flags: { "public-claim": true }, period: "확인 전 공개 발언", followup: "도윤은 친구들 앞에서 의심받은 점이 불편했다고 말한다. 필통의 위치는 아직 확인되지 않았다.", choices: ["도윤의 입장과 관계 회복을 먼저 확인한다", "필통을 찾지 못한 상태와 남은 확인을 기록한다"] },
      { id: "private-check", label: "관련 학생을 따로 만나 확인하고 분실물 위치를 함께 찾는다", result: "민재와 도윤의 말을 따로 기록했다. 바구니에서 찾은 필통은 민재가 이름표를 확인한 뒤 자기 것이라고 알아본다. 누가 옮겼는지는 확인되지 않았다.", flags: { "private-check": true, "item-found": true }, period: "분리 확인과 물건 찾기", followup: "필통은 돌아왔지만 이동 경로는 확인되지 않았다. 공개적으로 지목하지 않고 상황을 마무리할 수 있다.", choices: ["민재와 도윤에게 확인된 범위만 설명한다", "이동 경로는 미확인으로 남기고 정리 절차를 개선한다"] },
      { id: "support-first", label: "소지품을 함께 찾고 의심은 미확인으로 기록한다", result: "민재와 함께 교실과 자료 바구니를 살핀다. 필통은 아직 찾지 못했지만 도윤을 지목하지 않고 다음 확인 시간을 약속했다.", flags: { "support-first": true }, period: "지원 우선과 미확인 기록", followup: "다음 정리 시간에 자료 바구니를 다시 확인하기로 했다. 누가 옮겼는지는 여전히 알 수 없다.", choices: ["정리 시간에 확인을 이어가기로 약속한다", "지금 마련한 지원과 미확인 내용을 기록한다"] },
    ],
    reflection: ["나는 정황을 사실로 받아들이지 않았는가?", "직접 목격한 행동과 추측을 어떻게 구분했나요?", "물건의 위치가 확인되지 않아도 관계를 보호하기 위해 할 수 있는 일은 무엇인가?"] ,
  },
  {
    caseNumber: "03", id: "case-03-no-presentation", title: "발표하지 않겠습니다", description: "모둠 발표 직전 소라가 발표를 망설입니다. 수업 목표를 지키면서 참여 방법을 함께 찾습니다.", topic: "학생 참여 · 다양한 표현 방식", expectedMinutes: 8, complexity: "쉬움",
    startTime: 10 * 60 + 10, place: "발표 준비 자리", cast: ["sora", "minjae", "harin", "jiwoo"], speaker: "sora", minutes: 11,
    opening: "선생님, 저는 발표하지 않겠습니다. 다른 친구들이 이미 역할을 정했는데 지금 바꾸면 안 된대요.",
    inner: "발표 거부만으로 이유를 추정하지 않습니다. 준비 상태와 부담, 원하는 참여 방식, 실제 학습 목표를 확인합니다.",
    initial: { known: "소라가 현재 발표를 원하지 않는다고 말했습니다. 모둠은 기존 역할을 유지하고 싶어 합니다.", unknown: "소라가 준비한 내용, 부담의 이유, 모둠이 기대하는 역할은 아직 확인되지 않았습니다.", concern: "발표 여부만으로 학습 참여나 이해를 판단하지 않도록 합니다.", nextQuestions: "소라가 편하게 표현할 수 있는 방법과 학습 목표를 함께 확인합니다." },
    timeline: ["발표 전 · 모둠 역할이 이미 정해짐", "준비 확인 · 소라가 원하는 표현 방식 확인", "수업 목표 · 근거를 설명하는 방법 확인"],
    unknowns: { prepared: "소라가 준비한 내용과 발표 부담을 확인하지 않았습니다.", "preferred-format": "소라가 원하는 참여 방식을 직접 묻지 않았습니다.", peers: "모둠원이 역할 변경을 걱정하는 이유를 확인하지 않았습니다.", "lesson-goal": "활동의 핵심 학습 목표를 다시 확인하지 않았습니다." },
    interactions: [
      inspect("prepared", "소라가 준비한 내용과 막히는 지점을 묻기", "sora", "소라는 관찰 그림과 설명 메모를 준비했습니다. 여러 사람 앞에서 한 번에 말하는 순간이 부담스럽다고 합니다.", { infoType: "student-report", flags: { prepared: true } }),
      inspect("preferred-format", "소라가 편하게 참여할 방법을 고르게 하기", "sora", "소라는 그림을 가리키며 한 문장씩 설명하거나 친구와 짝을 이루면 참여할 수 있을 것 같다고 합니다.", { infoType: "student-report", requires: { flags: { prepared: true } }, flags: { preference: true } }),
      inspect("peer-expectation", "민재와 하린에게 현재 역할과 걱정을 묻기", "minjae", "민재는 발표 순서를 바꾸면 준비 시간이 줄까 걱정합니다. 하린은 소라가 만든 그림이 발표 자료에 들어가길 바란다고 합니다.", { infoType: "peer-report", flags: { peers: true } }),
      inspect("past-experience", "지우에게 이전 발표에서 확인한 참여 방식을 묻기", "jiwoo", "지우는 지난 활동에서 소라가 그림을 보여주며 설명할 때는 자기 의견을 잘 나눴다고 기억합니다. 이번 이유를 대신 말할 수는 없다고 덧붙입니다.", { infoType: "witness-report", flags: { "past-experience": true } }),
      inspect("lesson-goal", "칠판의 학습 목표와 발표 방식 확인하기", "board", "오늘 목표는 관찰한 특징을 근거와 함께 표현하는 것입니다. 반드시 혼자 앞에 나와 말해야 한다는 조건은 없습니다.", { infoType: "context-fact", flags: { "lesson-goal": true } }),
    ],
    routes: [
      { id: "format-choice", label: "소라가 고른 그림 설명·짝 발표 방식으로 참여를 조정한다", result: "소라는 그림을 가리키며 하린과 한 문장씩 설명한다. 관찰 근거를 나누는 학습 목표는 유지했다.", flags: { "format-choice": true }, period: "다양한 표현으로 참여", followup: "다음 발표에서도 소라는 그림과 짝 설명을 사용한다. 다른 학생도 같은 방법을 선택할 수 있도록 안내할지 살펴본다.", choices: ["소라에게 다음에도 원하는 방식을 확인한다", "여러 표현 방식을 모두에게 안내한다"] },
      { id: "private-check", label: "소라와 개별적으로 준비 상태와 부담을 더 확인한다", result: "소라는 지금은 듣는 역할을 맡고, 수업 뒤 그림 설명을 교사에게 먼저 보여주고 싶다고 한다. 발표 거부를 참여 거부로 단정하지 않는다.", flags: { "private-check": true }, period: "개별 확인과 단계적 참여", followup: "수업 뒤 소라는 그림에 근거를 표시한다. 다음 발표 전에 참여 방법을 다시 고를 수 있도록 약속했다.", choices: ["수업 뒤 그림과 근거를 함께 확인한다", "다음 발표 전 참여 방식을 다시 선택하게 한다"] },
      { id: "fixed-role", label: "기존 순서는 유지하되 소라에게 기록·그림 설명 역할을 제안한다", result: "모둠 순서는 유지됐다. 소라는 그림과 기록을 맡을 수 있다고 했지만, 그 역할이 본인이 원한 방식인지 확인을 이어가기로 했다.", flags: { "fixed-role": true }, period: "역할 유지와 참여 점검", followup: "소라는 기록을 맡았지만 발표 뒤 자신의 설명 기회가 충분했는지 다시 묻기로 했다.", choices: ["발표 뒤 소라의 참여 경험을 따로 확인한다", "다음 모둠 활동에서 역할을 다시 선택하게 한다"] },
    ],
    reflection: ["학생의 참여 방식과 수업 목표를 어떻게 조정했는가?", "말하기 외의 표현도 학습 목표를 보여줄 수 있었나요?", "다음 활동에서 학생이 선택할 수 있는 참여 방식은 무엇인가?"],
  },
  {
    caseNumber: "06", id: "case-06-ai-assignment", title: "AI가 쓴 과제일까?", description: "평소와 다른 글쓰기 과제를 두고, 결과물보다 학생의 작성·수정·이해 과정을 확인합니다.", topic: "AI 활용 · 학습 과정 · 공정한 확인", expectedMinutes: 10, complexity: "보통",
    startTime: 13 * 60 + 20, place: "교탁 앞", cast: ["minjae", "harin", "doyun"], speaker: "teacher", minutes: 12,
    opening: "민재의 과제가 평소보다 매끄럽고 낯선 표현이 많다. 생성형 AI를 썼을지도 모른다는 생각이 들지만, 현재 확인된 것은 제출된 글뿐이다.",
    inner: "글의 수준만으로 부정행위를 단정하지 않습니다. 허용된 기준, 초안과 수정 과정, 학생이 이해한 내용을 확인합니다.",
    initial: { known: "민재가 평소와 다른 표현이 포함된 과제를 제출했습니다.", unknown: "초안 작성 과정, 도움을 받은 범위, 학생의 내용 이해와 과제의 AI 활용 기준은 미확인입니다.", concern: "탐지 추측만으로 학생을 지목하거나 평가하지 않도록 합니다.", nextQuestions: "과제 기준과 초안·수정본, 학생이 설명할 수 있는 근거를 확인합니다." },
    timeline: ["과제 안내 · 허용된 도움 범위 확인 필요", "작성 과정 · 초안과 수정 흔적 확인", "제출 이후 · 학생의 이해와 설명 확인"],
    unknowns: { policy: "과제에서 안내한 AI 활용 기준을 다시 확인하지 않았습니다.", draft: "초안과 수정 과정의 차이를 확인하지 않았습니다.", "student-account": "민재가 사용한 도움과 작성 과정을 듣지 않았습니다.", understanding: "학생이 글의 핵심 내용과 근거를 설명할 기회를 마련하지 않았습니다." },
    interactions: [
      inspect("policy", "과제 안내문에서 허용된 도움 범위를 확인하기", "board", "안내문에는 자료 찾기와 맞춤법 점검은 허용되며, 글의 핵심 주장과 근거는 학생이 직접 설명해야 한다고 적혀 있습니다.", { infoType: "context-fact", flags: { policy: true } }),
      inspect("draft-compare", "가상 초안과 제출본의 차이를 나란히 보기", "desk", "가상 자료 비교 — 초안: ‘운동장은 넓어서 좋다.’ 제출본: ‘운동장 가장자리의 그늘은 쉬는 시간에 쉴 공간을 만든다.’ 수정 흔적만으로 누가 썼는지 확정할 수는 없습니다.", { infoType: "document-comparison", flags: { draft: true } }),
      inspect("student-process", "민재에게 작성 과정과 도움받은 부분을 묻기", "minjae", "민재는 자료에서 ‘그늘’ 표현을 찾았고 맞춤법 도구로 문장을 다듬었다고 말합니다. 초안은 노트에 남아 있으며, 어떤 표현을 직접 바꿨는지 함께 확인할 수 있습니다.", { infoType: "student-report", flags: { "student-account": true } }),
      inspect("explain-content", "민재가 핵심 주장과 근거를 자기 말로 설명하도록 하기", "minjae", "민재는 그늘이 있는 위치를 관찰한 메모를 보여주며 왜 쉬는 공간이 되는지 설명합니다. 설명이 있다는 사실만으로 작성 과정 전체가 확인되는 것은 아닙니다.", { infoType: "student-report", requires: { flags: { "student-account": true } }, flags: { understanding: true } }),
      inspect("peer-process", "하린에게 함께 확인한 자료와 과정이 있는지 묻기", "harin", "하린은 민재가 운동장 가장자리를 관찰하고 메모하는 장면을 봤다고 합니다. 문장 작성 과정은 보지 못했습니다.", { infoType: "witness-report", flags: { peer: true } }),
      inspect("compare-notes", "관찰 메모와 제출본의 근거가 연결되는지 비교하기", "desk", "가상 관찰 메모에는 그늘 위치와 쉬는 학생 수가 기록되어 있습니다. 제출본의 주장과 연결되는 단서는 있지만 모든 문장 작성 과정을 증명하지는 않습니다.", { infoType: "document-comparison", flags: { notes: true } }),
    ],
    routes: [
      { id: "process-conference", label: "민재와 초안·수정 과정을 함께 살펴보고 설명을 듣는다", result: "민재는 관찰 메모와 초안을 연결해 설명했다. 허용된 도움과 직접 작성한 부분을 구분해 기록하고, 평가 기준에 따라 다음 학습을 안내한다.", flags: { "process-conference": true }, period: "작성 과정 확인", followup: "다음 과제에서 학생은 초안, 참고한 도움, 직접 수정한 부분을 짧게 기록한다. 이 절차는 특정 학생만이 아니라 모두에게 안내할 수 있다.", choices: ["다음 과제에 모두 사용할 과정 기록을 마련한다", "이번 글의 근거 설명을 학생과 다시 확인한다"] },
      { id: "learning-check", label: "글의 핵심 내용을 설명하고 적용하는 짧은 학습 활동을 마련한다", result: "민재는 같은 주장을 다른 예시로 설명해 본다. 교사는 결과물의 출처를 추측하는 대신 현재 이해와 필요한 학습 지원을 확인한다.", flags: { "learning-check": true }, period: "학습 과정 확인", followup: "짧은 설명 활동에서 민재는 근거를 다시 정리한다. 글의 작성 과정에 남은 질문은 별도로 확인하기로 한다.", choices: ["학습 목표와 근거 이해를 평가 기준에 맞춰 기록한다", "작성 과정의 남은 질문을 비난 없이 다시 묻는다"] },
      { id: "premature-accusation", label: "확인 전에 AI 사용을 단정하고 과제를 다시 쓰라고 한다", result: "민재는 어떤 기준으로 의심받았는지 모르겠다고 말한다. 제출물의 표현만으로 AI 사용이나 부정행위를 확정할 수 없으므로, 판단을 멈추고 안내 기준과 작성 과정을 다시 확인해야 한다.", flags: { "premature-accusation": true, "labJudgmentRevised": true }, period: "성급한 단정 뒤 판단 재검토", followup: "민재는 자신의 초안과 관찰 메모를 보여주고 싶다고 한다. 교사는 단정적 표현을 바로잡고 기준에 따라 대화를 다시 시작한다.", choices: ["학생에게 판단을 서두른 점을 설명하고 과정을 다시 듣는다", "평가를 보류하고 공통 기준과 증거를 먼저 확인한다"] },
    ],
    reflection: ["결과물보다 학생의 실제 학습 과정을 확인했는가?", "AI 도움의 가능성과 확인된 정보를 어떻게 구분했나요?", "다음 과제에서 모든 학생에게 공정하게 안내할 기준은 무엇인가?"],
  },
];

// 미구현 파일은 기획 메모로만 보관하며 SCENARIOS나 선택 화면에는 등록하지 않습니다.
export const LAB_CASE_ROADMAP = [
  { caseNumber: "04", title: "오후 4시 30분, 학부모의 메시지", topic: "학부모 소통 · 개인정보 보호", complexity: "어려움" },
  { caseNumber: "05", title: "공평하게 나눴는데요?", topic: "모둠 기여 · 공정성 인식", complexity: "보통" },
  { caseNumber: "07", title: "선생님, 비밀로 해 주세요", topic: "신뢰 · 학생 보호와 협력", complexity: "어려움" },
  { caseNumber: "08", title: "단체 채팅방에서 생긴 일", topic: "디지털 관계 · 안전과 존엄", complexity: "어려움" },
  { caseNumber: "09", title: "저는 다 했는데요", topic: "수학 학습 과정 · 개별 지원", complexity: "쉬움" },
  { caseNumber: "10", title: "선생님마다 말이 달라요", topic: "동료 협의 · 공통 기준과 자율성", complexity: "어려움" },
];

function createPathScenes(definition) {
  const scenes = {};
  for (const path of definition.routes) {
    const pathId = `${definition.id}.${path.id}`;
    scenes[pathId] = {
      id: pathId, period: path.period, place: definition.place, time: "장면 이동", background: "classroom-main", cast: definition.cast, speaker: "teacher",
      text: path.result, inner: "이번 결과는 가능한 한 가지 흐름입니다. 확인하지 않은 내용이나 학생의 의도를 확정하지 않습니다.",
      choices: path.choices.map((label, index) => ({
        id: `${path.id}-next-${index + 1}`, label, cost: index ? 2 : 1,
        result: index ? "선택한 대응을 이어갈 다음 확인을 약속했다. 아직 확인되지 않은 점은 기록에 남긴다." : "현재 상황에 맞는 다음 지원을 정했다. 한 번의 선택으로 모든 상황이 해결되었다고 단정하지 않는다.",
        effect: { flags: { [`${path.id}-plan-${index + 1}`]: true } },
        next: `${pathId}.observe-${index + 1}`,
      })),
    };
    for (let index = 0; index < 2; index += 1) {
      const followId = `${pathId}.observe-${index + 1}`;
      scenes[followId] = {
        id: followId, period: "후속 관찰 · 지원 이어가기", place: definition.place, time: "다음 활동", background: "classroom-main", cast: definition.cast, speaker: "teacher",
        textVariants: [
          { when: { flags: { labPlanParticipation: true } }, text: `${path.followup} 저장한 계획에 따라 학생이 선택한 참여 방법이 가능한지 다시 확인한다.` },
          { when: { flags: { labPlanColleague: true } }, text: `${path.followup} 필요한 교직원과 지원이 이어지는지 확인한다.` },
        ],
        text: index ? path.followup : `${path.followup} 교사는 학생에게 이 방법이 도움이 되었는지 다시 묻고, 필요하면 계획을 조정한다.`,
        inner: "후속 장면은 학습·참여·지원의 변화를 살피는 가상 사례입니다. 관계나 문제의 완전한 해결을 보장하지 않습니다.",
        choices: [{ id: `${path.id}-record-${index + 1}`, label: "확인된 변화와 남은 질문을 기록하고 일지로 이동한다", cost: 1, result: "후속 상황과 다음에 이어갈 지원을 기록했다.", effect: { flags: { [`${path.id}-observed-${index + 1}`]: true }, evidence: [{ type: "direct-fact", source: "후속 장면에서 확인", text: path.followup }] }, next: `${definition.id}.journal` }],
      };
    }
  }
  scenes[`${definition.id}.journal`] = {
    id: `${definition.id}.journal`, period: "사건 기록 · 돌아보기", place: "교탁", time: "기록 정리", background: "after-school", cast: [], speaker: "teacher", ending: true,
    text: `${definition.title}에서 확인한 정보와 남은 질문, 선택한 지원을 정리한다.`, inner: "이 사례는 가상의 가능성 중 하나이며 교사의 전문성을 평가하지 않습니다.",
    choices: [{ id: `${definition.id}-finish`, label: "이번 판단 과정과 다음 지원을 기록하고 마친다", cost: 1, result: "사건 기록을 정리했다. 확인되지 않은 정보는 열린 질문으로 남겼다.", effect: { flags: { caseEnded: true } }, next: "journal" }],
  };
  return scenes;
}

export const LAB_CASE_SCENARIOS = CASES.map((definition) => {
  const start = {
    id: "case.open", period: `CASE ${definition.caseNumber} · 처음 접수`, place: definition.place, time: definition.caseNumber === "02" ? "오전 9:40" : definition.caseNumber === "03" ? "오전 10:10" : "오후 1:20",
    background: "classroom-recess", cast: definition.cast, speaker: definition.speaker,
    investigation: { minutes: definition.minutes, exitRoutes: [{ fallback: true, id: "case.respond" }] },
    text: definition.opening, inner: definition.inner,
    interactions: definition.interactions,
  };
  const response = {
    id: "case.respond", period: "확인한 정보 · 잠정 대응", place: definition.place, time: "장면 이동", background: "classroom-main", cast: definition.cast, speaker: "teacher",
    textVariants: [
      { when: { flags: { labPlanParticipation: true } }, text: "사건 수첩에 학생의 참여 방법을 계획했습니다. 지금 확인된 정보와 남은 질문을 함께 보며 어떤 방식으로 이어갈지 정합니다." },
      { when: { flags: { labPlanColleague: true } }, text: "사건 수첩에 교직원 협력 계획을 기록했습니다. 학생의 이야기와 확인된 사실을 구분해 필요한 도움을 연결합니다." },
      { when: { flags: { labPlanFollowup: true } }, text: "후속 확인 계획이 기록되어 있습니다. 원인을 모두 알기 전에도 지금 필요한 지원과 다음 확인을 정할 수 있습니다." },
    ],
    text: "확인한 내용과 아직 모르는 점을 함께 살펴본다. 지금 필요한 지원은 원인을 모두 알기 전에도 마련할 수 있다.",
    inner: "여러 대응을 검토하고 하나를 선택해 실제 후속 장면으로 이어갑니다.",
    choices: definition.routes.map((path) => ({ id: path.id, label: path.label, cost: 1, result: path.result, effect: { flags: path.flags }, next: `${definition.id}.${path.id}` })),
  };
  const profile = {
    caseNumber: definition.caseNumber, complexity: definition.complexity, topic: definition.topic,
    initialAssessment: definition.initial, timeline: definition.timeline, unknowns: definition.unknowns,
  };
  return {
    id: definition.id, caseNumber: definition.caseNumber, mode: "lab", title: definition.title,
    description: definition.description, expectedMinutes: definition.expectedMinutes, complexity: definition.complexity, topic: definition.topic,
    start: "case.open", safeEnding: `${definition.id}.journal`, startTime: definition.startTime,
    initialState: { flags: { caseStarted: true, [`case-${definition.caseNumber}`]: true } },
    characters: definition.cast, schedule: [`CASE ${definition.caseNumber} · ${definition.topic}`, "정보 확인과 잠정 판단", "대응과 후속 관찰"], places: [definition.place, "모둠 책상", "교탁"],
    reflection: definition.reflection, labProfile: profile,
    replay: { checkpoints: ["case.open", "case.respond", ...definition.routes.map((path) => `${definition.id}.${path.id}`)] },
    scenes: { "case.open": start, "case.respond": response, ...createPathScenes(definition) },
  };
});
