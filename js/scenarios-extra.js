import { LAB_CASE_SCENARIOS } from "./lab-scenarios.js";

const action = (id, label, cost, target, text, extra = {}) => ({ id, label, cost, target, text, action: "inspect", ...extra });

const GROUP_REHEARSAL = {
  id: "group-project-rehearsal", mode: "rehearsal", title: "모둠 활동의 현실",
  description: "모둠 운영과 수업 설계 선택이 학생 참여와 발표까지 이어지는 사회 수업",
  expectedMinutes: 8, start: "setup.open", safeEnding: "wrap.up", startTime: 13 * 60 + 10,
  initialState: { flags: { rehearsal: true }, classState: { participation: 50, understanding: 48 } },
  characters: ["sora", "minjae", "jiwoo", "harin", "doyun", "narae", "yuchan"],
  schedule: ["오후 1:10 · 사회", "활동 설계", "모둠 조사", "발표와 돌아보기"],
  places: ["교실", "모둠 책상", "칠판 앞 발표 자리"],
  reflection: ["처음 계획과 실제 수업은 어디서 달라졌나요?", "누구의 참여가 눈에 띄었고 누구의 의견은 덜 들렸나요?", "다음에는 어떤 안내를 바꾸고 싶나요?"],
  replay: { checkpoints: ["setup.open", "activity.start", "presentation.open"] },
  scenes: {
    "setup.open": {
      id: "setup.open", period: "수업 설계 · 사회", place: "교실", time: "오후 1:10", background: "classroom-main", cast: ["minjae", "sora", "jiwoo", "harin", "doyun", "narae"], speaker: "teacher",
      text: "5학년 사회 시간. 모둠별로 동네에서 바꾸고 싶은 점을 찾아 해결 방안을 발표한다. 시작 전에 모둠 운영 방식을 정해두자.",
      inner: "역할을 열어둘까, 먼저 생각할 시간을 줄까? 선택한 수업 설계가 활동 장면에 반영된다.",
      choices: [
        { id: "roles-student", label: "학생들이 먼저 역할을 나누고 활동을 시작한다", cost: 3, result: "역할을 학생들이 직접 고르기로 했다. 익숙한 역할에 선택이 몰리지 않는지 살펴야겠다.", effect: { setup: { grouping: "student-roles", guide: "open" }, design: { label: "학생 자율 역할 분담", value: "학생이 역할을 직접 나눔" }, flags: { roleDesign: "student" } }, next: "activity.student-roles" },
        { id: "roles-teacher", label: "교사가 역할 카드를 미리 준비해 나눠준다", cost: 3, result: "기록·자료 찾기·발표 카드를 준비했다. 시작은 빠르겠지만 역할이 아이에게 맞는지도 확인해야겠다.", effect: { setup: { grouping: "assigned-roles", guide: "role-cards" }, design: { label: "교사 역할 카드", value: "역할을 미리 안내함" }, flags: { roleDesign: "teacher" } }, next: "activity.assigned-roles" },
        { id: "think-first", label: "모둠을 만들기 전에 각자 생각을 짧게 적게 한다", cost: 4, result: "개별 메모 뒤 모둠으로 모이기로 했다. 모든 아이의 생각을 시작점으로 삼되 활동 시간은 줄어든다.", effect: { setup: { grouping: "think-first", guide: "individual-note" }, design: { label: "개별 생각 후 모둠", value: "모둠 전 개인 메모" }, flags: { roleDesign: "individual" } }, next: "activity.think-first" },
      ],
    },
    "activity.student-roles": {
      id: "activity.student-roles", period: "모둠 조사 · 역할 나누기", place: "모둠 책상", time: "오후 1:18", background: "window-group", cast: ["sora", "minjae", "jiwoo", "harin"], speaker: "sora", conditions: { flags: { roleDesign: "student" } }, fallbackNext: "presentation.open",
      text: "민재가 자료 찾기랑 발표를 먼저 맡았어요. 소라는 메모를 하고 싶다고 했는데, 아직 역할이 정해지지 않았어요.", inner: "스스로 정하는 시간을 조금 더 줄까, 전체 활동을 위해 역할을 제안할까?",
      choices: [
        { id: "invite-voices", label: "각자 하고 싶은 역할을 한 번씩 듣고 다시 나눈다", cost: 4, result: "소라는 동네 사진을 보고 싶다고 한다. 하린은 기록을, 지우는 의견을 모으기로 한다.", effect: { flags: { heardEach: true, sharedVoice: true }, students: { sora: { relationship: 4, participation: "관심 있는 자료를 고름" }, jiwoo: { participation: "친구 의견 모으기" }, minjae: { feeling: "역할을 다시 나눔" } }, memories: { sora: "사회 모둠에서 동네 사진 자료를 맡음" } }, next: "incident.uneven-talk" },
        { id: "offer-role-menu", label: "역할 카드를 보여주고 모둠에서 조정하게 한다", cost: 3, result: "카드를 참고해 역할은 정해졌다. 민재가 발표와 자료 찾기를 함께 맡게 됐다.", effect: { flags: { roleCardsUsed: true }, students: { minjae: { participation: "발표와 자료 찾기를 맡음" }, sora: { feeling: "역할을 고르는 중" } } }, next: "incident.fast-finish" },
        { id: "observe-one-round", label: "첫 5분은 역할을 고정하지 않고 진행을 지켜본다", cost: 2, result: "아이들이 자료를 살펴보기 시작했다. 아직 말하지 않은 학생이 있는지 살펴볼 시간이 생겼다.", effect: { flags: { openRound: true }, students: { sora: { feeling: "먼저 자료를 둘러보는 중" } } }, next: "incident.uneven-talk" },
      ],
    },
    "activity.assigned-roles": {
      id: "activity.assigned-roles", period: "모둠 조사 · 역할 카드", place: "모둠 책상", time: "오후 1:18", background: "window-group", cast: ["doyun", "yuchan", "narae"], speaker: "doyun", conditions: { flags: { roleDesign: "teacher" } }, fallbackNext: "presentation.open",
      text: "선생님, 저는 발표 카드 받았는데 발표는 좀 부담돼요. 대신 자료 찾는 건 할 수 있어요.", inner: "계획한 역할을 유지할까, 아이가 말한 다른 참여 방법을 반영할까?",
      choices: [
        { id: "swap-role", label: "도윤이 원하는 역할을 확인하고 카드를 다시 나눈다", cost: 3, result: "도윤은 자료를 찾고, 나래가 발표 내용을 정리하기로 했다. 역할을 바꾼 이유를 모두가 들었다.", effect: { flags: { roleAdjusted: true }, students: { doyun: { relationship: 5, feeling: "원하는 역할을 말함", participation: "자료 조사" }, narae: { participation: "발표 내용을 정리" } }, memories: { doyun: "발표 대신 자료 찾기 역할을 선택함" } }, next: "incident.materials-focus" },
        { id: "keep-card-checkin", label: "첫 활동만 함께 해보고 중간에 역할을 다시 확인한다", cost: 2, result: "도윤은 선생님과 발표 자료의 첫 문장을 같이 정리해보기로 했다. 중간 확인 약속이 생겼다.", effect: { flags: { roleCheckPromised: true }, promises: [{ id: "promise-role-check", studentId: "doyun", due: "middle", label: "활동 중 도윤의 발표 부담과 역할 다시 확인" }] }, next: "incident.fast-finish" },
      ],
    },
    "activity.think-first": {
      id: "activity.think-first", period: "모둠 조사 · 개인 메모", place: "창가 모둠", time: "오후 1:20", background: "window-group", cast: ["sora", "jiwoo", "harin"], speaker: "jiwoo", conditions: { flags: { roleDesign: "individual" } }, fallbackNext: "presentation.open",
      text: "각자 적은 걸 읽어보니까 비슷한 생각도 있고 다른 생각도 있어요. 다 말하려면 시간이 좀 걸릴 것 같아요.", inner: "아이들의 생각을 충분히 나누는 것과 조사·발표 시간을 함께 살펴야 한다.",
      choices: [
        { id: "cluster-ideas", label: "비슷한 의견끼리 묶고 다른 의견은 질문으로 남긴다", cost: 4, result: "소라의 메모는 ‘보행로’ 의견과 연결됐다. 다른 의견도 지우가 질문으로 적어 두었다.", effect: { flags: { ideasClustered: true }, students: { sora: { participation: "메모가 모둠 주제가 됨", relationship: 3 }, jiwoo: { participation: "다른 의견을 질문으로 기록" } }, memories: { sora: "개별 메모가 모둠 주제로 연결됨" } }, next: "incident.presentation-decoration" },
        { id: "choose-one-issue", label: "오늘 발표할 문제 하나를 모둠에서 정한다", cost: 3, result: "모둠은 보행로 문제를 발표하기로 했다. 나머지 메모는 다음 조사 때 다시 보기로 했다.", effect: { flags: { oneIssue: true }, students: { sora: { feeling: "다음에 다른 메모도 보고 싶음", unresolved: "개별 메모 중 발표에 못 넣은 의견" } } }, next: "incident.fast-finish" },
      ],
    },
    "incident.materials-focus": {
      id: "incident.materials-focus", period: "모둠 조사 · 역할 조정 뒤", place: "뒤쪽 모둠", time: "오후 1:26", background: "rear-group", cast: ["doyun", "narae", "yuchan"], speaker: "narae",
      text: "도윤이가 자료를 찾고 제가 발표 내용을 정리하기로 했어요. 그런데 유찬이는 무엇을 맡으면 좋을까요?", inner: "역할 조정이 특정 친구에게 또 한쪽으로 기울지 않는지 살펴보자.",
      choices: [
        { id: "invite-yuchan", label: "유찬이 하고 싶은 일을 묻고 세 역할을 다시 맞춘다", cost: 3, result: "유찬은 동네 사진을 비교하고 싶다고 했다. 세 학생이 조사·기록·자료 비교를 나눴다.", effect: { flags: { allRolesDiscussed: true }, students: { yuchan: { relationship: 3, participation: "사진 자료 비교" }, doyun: { feeling: "역할을 바꾸어도 활동을 이어감" } } }, next: "incident.fast-finish" },
        { id: "divide-by-time", label: "남은 시간을 보고 각자 할 일을 짧게 정한다", cost: 2, result: "유찬은 사진 두 장을 비교하고, 도윤은 자료를 찾고, 나래는 발표 문장을 정리하기로 했다.", effect: { flags: { quickRoles: true }, students: { yuchan: { participation: "사진 두 장 비교" } } }, next: "incident.fast-finish" },
      ],
    },
    "incident.uneven-talk": {
      id: "incident.uneven-talk", period: "모둠 조사 · 참여 살피기", place: "모둠 책상", time: "오후 1:27", background: "rear-group", cast: ["sora", "minjae", "jiwoo"], speaker: "sora", conditions: { anyFlags: ["roleDesign"] }, fallbackNext: "presentation.open",
      text: "민재가 자료를 거의 다 정리했어요. 저는 사진을 골랐는데, 발표에는 아직 못 넣었어요.", inner: "활동을 잠깐 멈춰 역할을 나눌지, 모둠이 스스로 연결할 시간을 더 줄지 고민된다.",
      choices: [
        { id: "pause-roles", label: "잠깐 멈추고 각자 맡은 일을 확인한다", cost: 3, result: "민재는 자료를 정리했고 소라는 사진을 고른 걸 말한다. 발표에 사진을 넣을지 모둠이 정했다.", effect: { flags: { roleBalanceChecked: true }, students: { sora: { participation: "고른 사진을 발표에 연결", relationship: 4 }, minjae: { feeling: "맡은 일과 남은 일을 나눠 봄" } }, memories: { sora: "고른 사진을 모둠 발표에 제안함" } }, next: "incident.presentation-decoration" },
        { id: "let-group-negotiate", label: "모둠에 남은 시간과 발표 목표를 다시 안내한다", cost: 2, result: "아이들은 남은 시간 안에 자료와 사진을 나누기로 했다. 역할 조정은 학생들이 이어간다.", effect: { flags: { goalReminded: true }, students: { jiwoo: { participation: "남은 역할을 친구와 조정" } } }, next: "incident.fast-finish" },
      ],
    },
    "incident.fast-finish": {
      id: "incident.fast-finish", period: "모둠 조사 · 빠른 마무리", place: "교실 중앙", time: "오후 1:35", background: "classroom-main", cast: ["doyun", "narae", "yuchan"], speaker: "doyun", conditions: { anyFlags: ["roleDesign"] }, fallbackNext: "presentation.open",
      text: "저희 모둠은 다 했어요. 다른 모둠 기다리면 돼요?", inner: "추가 과제를 줄 수도 있고, 다른 모둠을 돕거나 결과를 점검하게 할 수도 있다.",
      choices: [
        { id: "peer-review", label: "다른 모둠 발표를 듣고 궁금한 점을 적게 한다", cost: 3, result: "도윤은 다른 모둠 그림에서 궁금한 점을 적었다. 유찬은 자기 자료의 출처를 다시 확인했다.", effect: { flags: { peerReview: true }, students: { doyun: { participation: "다른 모둠에 질문 준비" }, yuchan: { participation: "자료 출처 재확인" } } }, next: "presentation.open" },
        { id: "verify-sources", label: "자료가 어디서 왔는지와 근거를 다시 확인한다", cost: 3, result: "나래가 자료 출처를 찾고, 도윤은 발표 문장과 근거가 맞는지 살펴봤다.", effect: { flags: { sourcesChecked: true }, students: { narae: { participation: "자료 출처 확인" }, doyun: { participation: "주장과 근거 비교" } } }, next: "presentation.open" },
      ],
    },
    "incident.presentation-decoration": {
      id: "incident.presentation-decoration", period: "모둠 조사 · 자료 만들기", place: "창가 모둠", time: "오후 1:36", background: "window-group", cast: ["jiwoo", "sora", "minjae"], speaker: "minjae", conditions: { anyFlags: ["roleDesign"] }, fallbackNext: "presentation.open",
      text: "발표 자료 꾸미는 데 시간이 많이 들었어요. 내용은 한 장밖에 못 만들었는데요.", inner: "완성도를 높일 시간과 조사 내용을 확인할 시간 중 무엇을 더 남겨둘까?",
      choices: [
        { id: "content-check", label: "꾸미기를 멈추고 주장과 조사 근거를 한 번 맞춰본다", cost: 3, result: "모둠은 ‘보행로가 좁다’는 주장 옆에 직접 조사한 사진을 넣었다. 자료 한 장이 더 간단해졌다.", effect: { flags: { contentChecked: true }, students: { minjae: { participation: "주장과 사진 근거 연결" }, sora: { participation: "직접 고른 사진을 자료에 사용" } } }, next: "presentation.open" },
        { id: "keep-polish", label: "지금 만든 자료를 마무리하고 발표 문장을 짧게 정리한다", cost: 2, result: "자료 꾸미기를 마쳤다. 발표 문장은 간결하게 줄였지만 조사 근거는 발표에서 보충하기로 했다.", effect: { flags: { polishedSlides: true }, students: { jiwoo: { participation: "발표 문장 요약" }, minjae: { unresolved: "발표에서 조사 근거 보충하기" } } }, next: "presentation.open" },
      ],
    },
    "presentation.open": {
      id: "presentation.open", period: "발표 · 수업 마무리", place: "교실 앞 발표 자리", time: "오후 1:48", background: "presentation", cast: ["sora", "minjae", "jiwoo", "doyun", "narae"], speaker: "teacher",
      text: "발표까지 10분 남았다. 모둠마다 준비 정도가 다르다. 역할을 조정한 모둠과 자료를 더 확인한 모둠이 있다.", inner: "발표 시간을 지키면서도 아직 말하지 않은 학생의 자리를 어떻게 만들까?",
      choices: [
        { id: "short-rounds", label: "모둠마다 핵심 한 가지씩만 발표하게 한다", cost: 4, result: "모든 모둠이 한 가지씩 공유했다. 질문은 다음 시간으로 남겼다.", effect: { flags: { presentationComplete: true, endingStyle: "all" }, design: { actual: "모든 모둠의 핵심 발표" } }, next: [{ when: { flag: "roleBalanceChecked" }, id: "presentation.shared-credit" }, { fallback: true, id: "wrap.up" }] },
        { id: "student-choice-share", label: "발표 방식과 발표자를 각 모둠이 마지막으로 정한다", cost: 5, result: "그림을 보여주는 모둠, 한 문장씩 나누는 모둠이 있었다. 발표 방식은 달라도 조사 결과를 공유했다.", effect: { flags: { presentationComplete: true, endingStyle: "choice" }, design: { actual: "모둠별 발표 방식 선택" } }, next: [{ when: { flag: "ideasClustered" }, id: "presentation.shared-credit" }, { fallback: true, id: "wrap.up" }] },
        { id: "teacher-sequence", label: "발표 순서를 정하고 남은 시간에 맞춰 진행한다", cost: 3, result: "예정한 시간 안에 발표를 마쳤다. 말할 차례가 짧았지만 모든 결과를 볼 수 있었다.", effect: { flags: { presentationComplete: true, endingStyle: "timed" }, design: { actual: "교사 안내 순서 발표" } }, next: "wrap.up" },
      ],
    },
    "presentation.shared-credit": {
      id: "presentation.shared-credit", period: "발표 · 의견을 연결하기", place: "교실 앞 발표 자리", time: "오후 1:55", background: "presentation", cast: ["sora", "jiwoo", "harin"], speaker: "jiwoo", conditions: { anyFlags: ["roleBalanceChecked", "ideasClustered"] }, fallbackNext: "wrap.up",
      text: "소라가 고른 사진이 우리 모둠 의견이랑 연결됐어요. 제가 그 부분을 덧붙여도 돼요?", inner: "누가 처음 낸 생각인지 확인하면서, 서로의 기여가 보이게 도울 수 있다.",
      choices: [
        { id: "name-contributions", label: "각자 어떤 자료와 생각을 보탰는지 함께 소개한다", cost: 2, result: "소라는 사진을 골랐고 지우는 다른 의견을 질문으로 남겼다고 소개했다. 모둠의 기여가 여러 갈래로 보였다.", effect: { flags: { contributionsNamed: true }, students: { sora: { relationship: 4, feeling: "자기 기여가 소개됨" }, jiwoo: { relationship: 3 } } }, next: "wrap.up" },
        { id: "focus-on-result", label: "개인 이름보다 조사 결과와 근거를 중심으로 마무리한다", cost: 1, result: "발표는 조사 결과에 집중해 마무리됐다. 개인별 기여는 수업 뒤 모둠 기록에서 확인하기로 했다.", effect: { flags: { resultFocused: true } }, next: "wrap.up" },
      ],
    },
    "wrap.up": {
      id: "wrap.up", period: "수업 마무리 · 교사 메모", place: "교탁", time: "오후 2:00", background: "after-school", cast: ["harin", "doyun"], speaker: "teacher",
      text: "종이 울리기 전, 오늘 수업을 짧게 돌아본다. 처음 정한 계획과 교실에서 실제로 한 일이 모두 기록되어 있다.", inner: "다음 수업에 가져갈 변화 한 가지를 정리해보자.",
      choices: [
        { id: "note-next-step", label: "다음에는 활동 중간에 역할을 한 번 더 확인하기로 적는다", cost: 2, result: "수업 설계와 달라진 지점을 메모했다. 다음에는 모둠별 중간 확인 시간을 계획에 넣는다.", effect: { flags: { reflectionCompleted: true }, design: { nextStep: "모둠 중간 확인 시간 추가" } }, next: "journal" },
        { id: "note-voice", label: "말로 표현하지 않은 학생의 의견을 확인할 방법을 적는다", cost: 2, result: "다음 수업에서는 개인 메모를 먼저 남기거나, 말 대신 표시하는 방법을 함께 준비하기로 했다.", effect: { flags: { reflectionCompleted: true }, design: { nextStep: "말 이외의 참여 방식 준비" } }, next: "journal" },
      ],
    },
  },
};

const RECESS_LAB = {
  id: "recess-mixed-stories", caseNumber: "01", complexity: "보통", topic: "진술 비교 · 학생 안전과 관계 보호", mode: "lab", title: "쉬는 시간, 엇갈린 이야기",
  description: "서로 다른 이야기를 듣고 확인한 사실과 아직 모르는 점을 구분해 대응합니다.",
  expectedMinutes: 6, start: "case.open", safeEnding: "case.journal", startTime: 10 * 60 + 20,
  initialFreeMinutes: 0, initialState: { flags: { caseStarted: true } },
  characters: ["sora", "jiwoo", "minjae", "harin", "doyun", "narae", "yuchan"],
  schedule: ["오전 10:20 · 쉬는 시간", "추가 정보 확인", "임시 대응", "후속 확인"],
  places: ["교실 문 앞", "창가", "모둠 책상", "복도", "교실"],
  reflection: ["직접 확인한 사실과 전해 들은 내용은 무엇이 달랐나요?", "확인 전 의도로 단정하지 않기 위해 어떤 질문을 했나요?", "학생의 안전과 선택을 지키기 위해 다음에 할 일은 무엇인가요?"],
  labProfile: { caseNumber: "01", complexity: "보통", topic: "진술 비교 · 학생 안전과 관계 보호", initialAssessment: { known: "소라가 친구들이 자신을 빼고 갔다고 전했습니다.", unknown: "약속의 내용과 시간, 각 학생이 기억하는 상황은 아직 확인되지 않았습니다.", concern: "소라가 혼자 남았다고 느끼며 속상해합니다. 현재 안전과 원하는 도움을 먼저 확인할 필요가 있습니다.", nextQuestions: "학생이 편안하게 말할 수 있는 환경과 필요한 지원을 확인합니다." }, timeline: ["쉬는 시간 시작 전 · 약속 여부 미확인", "쉬는 시간 중 · 학생별 진술 확인", "교사 확인 · 목격 범위와 남은 질문 비교"], unknowns: { "sora-time-asked": "소라가 기억하는 약속의 정확한 시각과 표현을 추가로 확인하지 않았습니다.", "heard-peer": "지우가 기억하는 상황과 생각을 직접 듣지 못했습니다.", "heard-witness": "하린이 본 장면과 듣지 못한 범위를 확인하지 않았습니다.", "checked-context": "활동 안내와 모둠 구성에서 약속의 단서를 확인하지 않았습니다.", "sora-followup-asked": "지우의 이야기 뒤 소라에게 시간 순서를 다시 확인하지 않았습니다." } },
  replay: { checkpoints: ["case.open", "case.respond-known", "case.respond-limited", "case.respond", "case.followup"] },
  scenes: {
    "case.open": {
      id: "case.open", period: "쉬는 시간 · 처음 들은 말", place: "교실 문 앞", time: "오전 10:20", background: "classroom-recess", cast: ["sora", "jiwoo", "harin"], speaker: "sora", investigation: { minutes: 8, exitRoutes: [{ when: { flags: { safetyConcern: true } }, id: "case.safety-response" }, { when: { flags: { "heard-sora": true, "heard-peer": true, "heard-witness": true } }, id: "case.respond-known" }, { fallback: true, id: "case.respond-limited" }] },
      text: "선생님, 친구들이 저만 빼고 갔어요. 저랑 같이 안 하겠대요.", inner: "처음 들은 말은 소라의 진술이다. 약속과 시간 순서는 아직 확인되지 않았다. 먼저 안전과 원하는 도움을 살핀다.",
      interactions: [
        action("sora", "소라에게 처음부터 이야기해 달라고 묻기", 1, "sora", "소라는 쉬는 시간에 친구들이 먼저 운동장으로 갔다고 말한다. 혼자 남은 이유와 정확한 약속은 아직 잘 모르겠다고 한다.", { infoType: "student-report", requires: { notFlags: ["heard-sora"] }, effect: { flags: { "heard-sora": true }, students: { sora: { relationship: 3, feeling: "이야기를 들어줌", concern: "친구들이 먼저 가버린 이유" } }, conversations: { sora: "친구들이 먼저 운동장으로 갔다고 이야기함" } } }),
        action("sora-time", "언제 어디서 어떤 약속을 했는지 묻기", 1, "sora", "소라는 쉬는 시간 전에 창가 모둠에서 같이 나가기로 했던 것 같다고 말한다. 정확한 표현과 시각은 선명하지 않다고 덧붙인다.", { infoType: "student-report", requires: { flags: { "heard-sora": true }, notFlags: ["sora-time-asked"] }, effect: { flags: { "sora-time-asked": true } } }),
        action("sora-detail", "그때 직접 들은 말과 행동을 나누어 묻기", 1, "sora", "소라는 친구들이 가방을 들고 먼저 움직였고, 자신은 그림을 정리하느라 조금 늦었다고 설명한다. 누가 어떤 말을 했는지는 더 생각해 보고 싶다고 한다.", { infoType: "student-report", requires: { flags: { "heard-sora": true }, notFlags: ["sora-detail-asked"] }, effect: { flags: { "sora-detail-asked": true } } }),
        action("sora-leading", "친구들이 일부러 제외한 것이냐고 묻기", 0, "sora", "소라는 질문에 잠시 멈춘다. " + "“일부러였는지는 모르겠어요. 그냥 저만 남은 것 같아서 속상했어요.”라고 말한다. 질문에 담긴 가정은 확인된 정보가 아니므로 따로 표시한다.", { infoType: "question-reflection", requires: { flags: { "heard-sora": true }, notFlags: ["sora-leading-asked"] }, effect: { flags: { "sora-leading-asked": true } } }),
        action("sora-safety", "소라의 안전과 지금 원하는 도움 확인", 0, "sora", "소라는 지금 교실에 있고 다친 곳은 없다고 말한다. 혼자 남겨진 기분이 들어 속상하며, 우선 자기 이야기를 끝까지 하고 싶다고 한다.", { infoType: "safety-check", requires: { notFlags: ["safetyChecked"] }, effect: { flags: { safetyChecked: true, "sora-wants-to-speak": true }, students: { sora: { feeling: "속상하지만 현재 안전 확인" } } } }),
        action("sora-followup", "지우의 이야기를 들은 뒤 약속과 순서를 다시 묻기", 1, "sora", "소라는 같이 나가기로 했다고 생각했지만, 지우에게 언제 말했는지는 확실하지 않다고 한다. 지우는 공을 가지러 먼저 나갔다고 설명했다. 서로 기억하는 내용은 다르게 기록한다.", { infoType: "student-report", requires: { flags: { "heard-sora": true, "heard-peer": true }, notFlags: ["sora-followup-asked"] }, effect: { flags: { "sora-followup-asked": true } } }),
        action("peer", "지우에게 처음부터 기억을 말해 달라고 묻기", 1, "jiwoo", "지우는 운동장에 공을 가지러 먼저 나갔다고 말한다. 소라에게 말하려다 다른 친구가 불러서 잊었다고 한다.", { infoType: "peer-report", requires: { notFlags: ["heard-peer"] }, effect: { flags: { "heard-peer": true }, students: { jiwoo: { feeling: "자기 설명을 전함" } }, conversations: { jiwoo: "공을 가지러 먼저 나갔고 말하려다 잊었다고 설명함" } } }),
        action("jiwoo-sequence", "누구와 어떤 순서로 움직였는지 확인", 1, "jiwoo", "지우는 먼저 공을 가지러 나갔고, 그 뒤에 친구들과 모둠 자리를 잡았다고 기억한다. 소라에게 함께 가자고 말했는지는 떠오르지 않는다고 한다.", { infoType: "peer-report", requires: { flags: { "heard-peer": true }, notFlags: ["jiwoo-sequence-asked"] }, effect: { flags: { "jiwoo-sequence-asked": true } } }),
        action("witness", "하린에게 직접 본 장면과 듣지 못한 부분을 묻기", 1, "harin", "하린은 지우가 공을 들고 먼저 나가는 장면을 보았다고 기억한다. 소라를 불렀는지, 어떤 약속이 있었는지는 듣지 못했다고 한다.", { infoType: "witness-report", requires: { notFlags: ["heard-witness"] }, effect: { flags: { "heard-witness": true }, memories: { harin: "지우가 공을 들고 먼저 나가는 장면은 보았으나 대화는 듣지 못함" } } }),
        action("private-safety", "혼자 있을 때도 불안한지 개별적으로 확인", 1, "sora", "소라는 지난주에도 비슷한 일이 있었고, 복도에서 혼자 마주칠 때 불안하다고 말한다. 반복 경험과 현재 안전을 따로 확인하고 학교의 보호 지원에 연결해야 한다.", { infoType: "student-report", requires: { notFlags: ["safetyConcern"] }, effect: { flags: { safetyConcern: true, safetyChecked: true }, students: { sora: { feeling: "불안한 경험을 알림", unresolved: "학교의 보호 지원과 후속 확인 필요" } }, evidence: [{ type: "student-report", source: "소라와 나눈 개별 대화", text: "지난주에도 반복됐고 혼자 마주칠 때 불안하다고 말함" }] } }),
        action("context", "활동 안내와 모둠 구성을 다시 확인", 1, "board", "칠판에는 쉬는 시간 뒤 모둠별 발표 준비라고 적혀 있다. 함께할 사람이나 출발 순서는 안내에 적혀 있지 않다.", { infoType: "context-fact", requires: { notFlags: ["checked-context"] }, effect: { flags: { "checked-context": true } } }),
        action("prior-context", "이전에 기록된 관계 상황이 있는지 확인", 1, "desk", "이 가상 사례에는 이전에 확인된 반복 사건 기록이 없다. 기록이 없다는 사실만으로 반복 문제가 없다고 결론 내릴 수는 없다.", { infoType: "context-fact", requires: { notFlags: ["checked-prior-context"] }, effect: { flags: { "checked-prior-context": true } } }),
        action("colleague-context", "책임 교직원과 현재 확인된 지원 절차 상의", 1, "teacherDesk", "이 가상 사례에서 협력 가능한 교직원은 현재 확인된 공식 사건 기록이 없다고 전한다. 기록이 없다는 사실이 비슷한 경험이 없었다는 뜻은 아니며, 학생 보호와 필요한 후속 지원은 계속 확인할 수 있다.", { infoType: "context-fact", requires: { notFlags: ["checked-colleague-context"] }, effect: { flags: { "checked-colleague-context": true, colleagueConsulted: true } } }),
      ],
    },
    "case.respond-known": {
      id: "case.respond-known", period: "쉬는 시간 · 확인한 정보 정리", place: "창가", time: "오전 10:24", background: "window-group", cast: ["sora", "jiwoo", "harin"], speaker: "teacher", conditions: { allChecked: ["sora", "peer", "witness"] }, fallbackNext: "case.respond-limited",
      text: "세 사람에게 들은 내용은 조금씩 다르다. 하린은 공을 가지러 간 건 봤지만 대화는 듣지 못했다. 아직 누가 누구를 일부러 제외했다고 단정할 근거는 없다.", inner: "확인한 사실만 나누고, 소라가 원하는 다음 행동을 물어볼 수 있다.",
      choices: [
        { id: "ask-sora-wish", label: "소라에게 지금 원하는 도움부터 다시 묻는다", cost: 2, result: "소라는 지우와 같이 이야기하되, 먼저 자기 이야기를 끝까지 하고 싶다고 한다.", effect: { flags: { soraAskedChoice: true }, students: { sora: { relationship: 5, concern: "친구와 이야기할 때 먼저 자기 말을 전하고 싶음" } }, design: { response: "당사자 선택을 확인하고 대화 순서를 합의함" } }, next: "case.respond" },
        { id: "separate-listen", label: "두 학생을 따로 만나 각각의 이야기를 먼저 듣는다", cost: 4, result: "소라와 지우가 각각 이야기할 시간을 잡았다. 쉬는 시간 안에 결론을 내리지는 않기로 했다.", effect: { flags: { separateListen: true }, promises: [{ id: "promise-listen-sora", studentId: "sora", due: "followup", label: "소라 이야기를 먼저 듣고 원하는 도움 확인" }, { id: "promise-listen-jiwoo", studentId: "jiwoo", due: "followup", label: "지우 이야기를 따로 듣고 상황 확인" }] }, next: "case.respond" },
      ],
    },
    "case.respond-limited": {
      id: "case.respond-limited", period: "쉬는 시간 · 제한된 정보로 대응", place: "교실 문 앞", time: "오전 10:24", background: "classroom-recess", cast: ["sora", "jiwoo"], speaker: "teacher", conditions: { fallback: true },
      text: "아직 확인하지 않은 이야기가 남아 있다. 쉬는 시간은 길지 않지만, 지금 들은 내용을 사실 전체로 단정하지 않고 다음 대응을 정할 수 있다.", inner: "정보가 부족한 상태로 바로 개입하거나, 확인할 시간을 다시 약속할 수 있다.",
      choices: [
        { id: "temporary-support", label: "오늘 활동에서 소라가 혼자 남지 않도록 함께할 방법을 먼저 묻는다", cost: 2, result: "소라는 다음 활동에서 하린과 먼저 준비하고 싶다고 한다. 친구의 의도는 아직 확인하지 않은 채, 참여할 수 있는 방법을 마련했다.", effect: { flags: { temporarySupport: true }, students: { sora: { relationship: 4, participation: "다음 활동 참여 방법을 함께 정함" } }, design: { response: "원인 단정 전 임시 참여 지원" } }, next: "case.followup" },
        { id: "promise-more-info", label: "지금 들은 내용을 기록하고, 수업 뒤 다시 확인하기로 약속한다", cost: 1, result: "소라에게 수업 뒤 다시 만나기로 약속했다. 지금 확인한 사실과 아직 모르는 점을 구분해 적는다.", effect: { flags: { promisedCheck: true }, promises: [{ id: "promise-case-check", studentId: "sora", due: "followup", label: "수업 뒤 소라와 다시 만나 상황을 확인" }] }, next: "case.followup" },
      ],
    },
    "case.safety-response": {
      id: "case.safety-response", period: "학생 보호 · 우선 확인", place: "교실", time: "오전 10:24", background: "classroom-main", cast: ["sora", "teacher"], speaker: "teacher", conditions: { flags: { safetyConcern: true } }, fallbackNext: "case.respond-limited",
      text: "안전과 관련한 걱정이 확인되었다. 지금은 사건의 의도를 추측하거나 서로 대질시키기보다 학생을 보호하고 학교의 지원 절차에 연결해야 한다.", inner: "시간이 부족해도 학생 안전과 권리 보호는 미룰 수 없다.",
      choices: [
        { id: "protect-and-connect", label: "학생을 안전한 곳에서 지원하고 책임 교직원과 즉시 협력한다", cost: 0, result: "학생이 혼자 남지 않도록 곁을 마련하고, 학교의 학생 보호 절차에 따라 책임 교직원과 협력한다. 기록은 확인한 사실과 학생의 말을 구분해 남긴다.", effect: { flags: { safetyProtocolUsed: true, supportConnected: true }, evidence: [{ type: "confirmed-safety-response", source: "필수 보호 조치", text: "학생 보호와 학교 지원 절차 연결을 우선함" }] }, next: "case.followup" },
      ],
    },
    "case.respond": {
      id: "case.respond", period: "쉬는 시간 · 첫 대응", place: "모둠 책상", time: "오전 10:27", background: "window-group", cast: ["sora", "jiwoo", "harin"], speaker: "sora", conditions: { anyFlags: ["soraAskedChoice", "separateListen", "temporarySupport", "promisedCheck"] }, fallbackNext: "case.respond-limited",
      text: "지우랑 이야기할 수는 있어요. 그런데 제가 먼저 왜 속상했는지 말하고 싶어요.", inner: "함께 이야기할 때 누구의 말부터 들을지, 학생이 안전하다고 느끼는 방식으로 정할 수 있다.",
      choices: [
        { id: "facilitated-talk", label: "소라의 동의를 확인하고 짧은 대화를 진행한다", cost: 3, result: "소라가 괜찮다고 한 뒤 대화를 시작했다. 지우는 공을 가지러 먼저 나간 건 맞지만 일부러 빼려던 것은 아니라고 말했다. 소라의 기분이 바로 풀렸다고 단정할 수는 없다.", effect: { flags: { jointTalk: true, consentedTalk: true }, students: { sora: { relationship: 4, feeling: "말을 전했지만 아직 속상함이 남음" }, jiwoo: { feeling: "자기 행동을 설명함", peers: { sora: 2 } } }, evidence: [{ type: "observed-dialogue", source: "함께 나눈 대화", text: "지우는 공을 가지러 먼저 나갔다고 설명함. 의도는 각자의 말로만 확인됨." }] }, next: "case.followup" },
        { id: "separate-first", label: "지금은 함께 만나지 않고 각자 이야기할 시간을 정한다", cost: 2, result: "두 학생은 따로 이야기하기로 했다. 같은 자리에서 바로 결론을 내리지 않고 수업 뒤 다시 확인한다.", effect: { flags: { separateListen: true, followupNeeded: true }, promises: [{ id: "promise-sora-talk", studentId: "sora", due: "followup", label: "소라가 원하는 도움과 다음 활동 참여 확인" }, { id: "promise-jiwoo-talk", studentId: "jiwoo", due: "followup", label: "지우가 기억하는 상황을 따로 확인" }] }, next: "case.followup" },
      ],
    },
    "case.followup": {
      id: "case.followup", period: "다음 시간 · 후속 확인", place: "교실", time: "오전 10:40", background: "classroom-main", cast: ["sora", "jiwoo", "harin"], speaker: "teacher", conditions: { fallback: true },
      textVariants: [
        { when: { flags: { safetyProtocolUsed: true } }, text: "책임 교직원과 지원을 연결한 뒤, 다음 활동 전 소라와 다시 만났다. 보호 지원이 이어지고 있는지와 현재 필요한 점을 확인한다." },
        { when: { flags: { jointTalk: true } }, text: "함께 나눈 대화 뒤에도 소라에게 속상함이 남아 있다. 서로 다른 기억을 정답처럼 맞추기보다 다음 활동에서 필요한 지원을 다시 확인한다." },
        { when: { flags: { labPlanSeparateTalk: true } }, text: "대응 계획에 따라 소라와 지우를 따로 만나기로 했다. 각 학생이 편안하게 말할 수 있는 시간을 마련하고, 확인되지 않은 부분은 열린 질문으로 남긴다." },
        { when: { flags: { labPlanColleague: true } }, text: "필요한 교직원과 상황을 공유하기로 했다. 학생의 말을 출처와 함께 전달하고, 지원이 이어질 방법을 함께 확인한다." },
        { when: { flags: { labPlanParticipation: true } }, text: "미리 정한 참여 지원을 다음 활동 전에 확인한다. 소라는 혼자 남지 않도록 하린과 자료를 먼저 살펴보는 방법을 제안한다." },
        { when: { flags: { separateListen: true } }, text: "두 학생은 따로 이야기하기로 했다. 함께 만나는 것이 부담스럽지 않은지 다시 확인하고, 각자의 말과 남은 질문을 나누어 기록한다." },
      ],
      text: "다음 활동 전, 오늘 확인한 내용과 아직 확인되지 않은 부분을 정리한다. 소라가 혼자 감당하지 않도록 필요한 지원도 살펴야 한다.", inner: "관계 회복을 서두르기보다 참여와 안전을 이어서 확인한다.",
      choices: [
        { id: "followup-support", label: "소라와 다음 활동에서 필요한 지원을 다시 정한다", cost: 3, result: "소라는 하린과 자료를 같이 보고 싶다고 했다. 이후에도 참여가 이어지는지 살펴보기로 했다.", effect: { flags: { supportPlan: true }, students: { sora: { relationship: 5, participation: "원하는 친구와 자료를 함께 확인" } }, conversations: { sora: "다음 활동에서 원하는 지원 방법을 정함" }, promiseAction: { action: "keep", promiseId: "promise-listen-sora", studentId: "sora" } }, next: [{ when: { flags: { labPlanFollowup: true } }, id: "case.followup-observe" }, { fallback: true, id: "case.journal" }] },
        { id: "record-unknowns", label: "확인한 내용과 남은 질문을 출처별로 기록한다", cost: 2, result: "직접 본 장면, 각 학생의 진술, 아직 확인되지 않은 의도를 나누어 기록했다.", effect: { flags: { unknownsRecorded: true }, evidence: [{ type: "teacher-record", source: "교사 기록", text: "직접 관찰과 학생 진술, 확인되지 않은 해석을 구분해 남김" }] }, next: [{ when: { flags: { labPlanFollowup: true } }, id: "case.followup-observe" }, { fallback: true, id: "case.journal" }] },
      ],
    },
    "case.followup-observe": {
      id: "case.followup-observe", period: "다음 활동 · 후속 관찰", place: "모둠 책상", time: "오전 10:44", background: "classroom-main", cast: ["sora", "harin", "jiwoo"], speaker: "teacher",
      textVariants: [
        { when: { flags: { jointTalk: true } }, text: "함께 대화한 다음 활동에서도 소라는 잠시 망설인다. 대화가 곧바로 관계를 해결했다고 보지 않고, 학생이 정한 참여 방법이 실제로 가능한지 살핀다." },
        { when: { flags: { labPlanColleague: true } }, text: "관련 교직원과 확인한 지원을 준비했지만, 소라는 활동을 시작할 때 잠시 망설인다. 계획한 지원이 실제로 닿는지 관찰한다." },
        { when: { flags: { supportPlan: true } }, text: "소라는 하린과 자료를 펼쳐 보지만, 활동 중간에 다시 혼자 남는 순간이 생긴다. 계획한 지원이 충분했는지 확인하고 조정할 수 있다." },
      ],
      text: "다음 모둠 활동에서 소라가 자료를 살피기 시작했다. 한 번의 장면만으로 이후 관계나 참여가 모두 해결되었다고 단정하지 않는다.",
      inner: "후속 관찰은 이전 대응을 평가하는 점수가 아니라 필요한 지원을 다시 묻는 기회입니다.",
      choices: [{ id: "record-followup", label: "관찰한 참여와 남은 지원을 기록하고 일지로 이동한다", cost: 1, result: "후속 장면에서 확인한 참여와 아직 필요한 지원을 기록했다. 상황이 달라지면 계획도 다시 조정할 수 있다.", effect: { flags: { caseFollowupObserved: true }, evidence: [{ type: "direct-fact", source: "다음 활동에서 교사가 확인", text: "참여가 시작된 장면과 이후 다시 확인할 지원을 기록함" }] }, next: "case.journal" }],
    },
    "case.journal": {
      id: "case.journal", period: "사건 기록 · 돌아보기", place: "교탁", time: "오전 10:45", background: "after-school", cast: [], speaker: "teacher", ending: true,
      text: "처음 들은 말만으로는 알 수 없었던 점이 있었다. 오늘 확인한 사실과 아직 모르는 부분을 나눠 적고, 다음에 이어갈 질문을 남긴다.", inner: "상황을 하나의 설명으로 닫기보다 필요한 확인과 지원을 이어간다.",
      choices: [{ id: "finish-case", label: "확인한 내용과 다음 지원을 기록하고 마친다", cost: 1, result: "사건 기록을 정리했다. 이 시나리오의 결과는 가능한 한 가지 흐름이며 학생의 실제 의도나 관계를 확정하지 않는다.", effect: { flags: { caseEnded: true } }, next: "journal" }],
    },
  },
};

const AI_CLASSROOM = {
  id: "ai-in-classroom", mode: "rehearsal", title: "AI가 들어온 교실",
  description: "AI 도구를 활용하는 프로젝트 수업에서 학습·검증·접근성·개인정보를 함께 살펴봅니다.",
  expectedMinutes: 8, start: "ai.setup", safeEnding: "ai.wrap", startTime: 10 * 60 + 40,
  initialState: { flags: { aiRehearsal: true } }, characters: ["sora", "minjae", "jiwoo", "harin", "doyun", "narae", "yuchan"],
  schedule: ["오전 10:40 · 프로젝트 수업", "AI 사용 기준", "검증과 참여", "개인정보 확인", "수업 일지"],
  places: ["교실", "모둠 책상", "칠판 앞", "교탁"],
  reflection: ["학생이 직접 생각한 흔적은 어디에서 보였나요?", "AI 결과를 확인하기 위해 무엇을 비교했나요?", "기기 접근이 어려운 학생에게 어떤 대안을 마련했나요?"],
  replay: { checkpoints: ["ai.setup", "ai.early", "ai.privacy", "ai.wrap"] },
  scenes: {
    "ai.setup": {
      id: "ai.setup", period: "수업 설계 · 프로젝트", place: "교실", time: "오전 10:40", background: "classroom-main", cast: ["sora", "minjae", "harin", "doyun"], speaker: "teacher",
      text: "동네 생태 안내 자료를 만드는 프로젝트. AI 도구를 쓸 수 있지만, 관찰하고 확인하는 과정은 학생들이 직접 해보려 한다.", inner: "도구를 어디에 쓰고 결과를 어떻게 확인할지 수업 전에 정해두자.",
      choices: [
        { id: "ai-ideas-only", label: "AI는 아이디어를 모을 때만 쓰고 사실은 다른 자료로 확인한다", cost: 3, result: "아이디어를 넓히는 데 AI를 쓰고, 사실은 수업 자료와 관찰 기록으로 확인하기로 했다.", effect: { setup: { aiUse: "ideas-only", verification: true }, flags: { aiPolicy: "ideas" }, design: { label: "수업 전 AI 사용 범위", value: "아이디어 보조와 별도 사실 확인" } }, next: "ai.early" },
        { id: "ai-draft-verify", label: "초안 작성에 쓰되 학생이 근거와 표현을 다시 확인한다", cost: 4, result: "초안은 참고 자료로 쓰고, 학생이 고친 문장과 출처를 함께 남기기로 했다.", effect: { setup: { aiUse: "draft", verification: true }, flags: { aiPolicy: "draft" }, design: { label: "수업 전 AI 사용 범위", value: "초안 참고와 학생 검증 기록" } }, next: "ai.early" },
        { id: "ai-no-tool-alternative", label: "AI 사용은 선택으로 두고 종이 자료 대안을 함께 준비한다", cost: 3, result: "AI 사용을 강제하지 않기로 했다. 기기나 접속이 어려운 학생은 인쇄 자료로 같은 탐구를 할 수 있다.", effect: { setup: { aiUse: "optional", alternative: true }, flags: { aiPolicy: "optional", paperAlternative: true }, design: { label: "접근성 계획", value: "AI 선택 사용과 종이 자료 대안" } }, next: "ai.early" },
      ],
    },
    "ai.early": {
      id: "ai.early", period: "프로젝트 · 첫 반응", place: "모둠 책상", time: "오전 10:48", background: "window-group", cast: ["minjae", "sora", "yuchan", "doyun"], speaker: "minjae", conditions: { anyFlags: ["aiPolicy"] }, fallbackNext: "ai.access",
      textVariants: [{ when: { flags: { aiPolicy: "ideas" } }, text: "AI가 아이디어를 열 개나 줬어요. 그중에 ‘학교 화단에 사는 나비 종류’도 있는데 맞는지 모르겠어요." }, { when: { flags: { aiPolicy: "draft" } }, text: "AI가 안내문 초안을 만들어줬어요. 발표할 때 제가 쓴 문장이라고 해도 되나요?" }, { when: { flags: { aiPolicy: "optional" } }, text: "저는 로그인이 안 돼요. 종이 자료로 해도 똑같이 할 수 있어요?" }],
      text: "AI 사용 안내에 따라 모둠 프로젝트가 시작됐다. 학생마다 도구를 쓰는 방식과 속도가 다르다.", inner: "처음 나온 요청이 수업 목표와 접근성에 어떻게 연결되는지 살펴보자.",
      choices: [
        { id: "verify-before-use", label: "AI가 말한 내용을 수업 자료와 관찰 기록으로 확인한다", cost: 4, result: "AI가 제안한 나비 정보가 교실 자료와 다른 점을 발견했다. 출처를 다시 확인하기로 했다.", effect: { flags: { outputVerified: true }, students: { minjae: { participation: "AI 문장을 자료와 비교" }, harin: { participation: "확인 출처 기록" } }, design: { actual: "AI 내용 수업 자료와 대조" } }, next: "ai.verify-source" },
        { id: "student-authorship", label: "초안을 누가 어떻게 바꾸었는지 발표에 함께 남긴다", cost: 3, result: "민재는 초안 중 직접 확인하고 고친 부분을 표시했다. 도구가 만든 문장과 자기 설명을 구분했다.", effect: { flags: { authorshipDiscussed: true }, students: { minjae: { feeling: "수정한 점을 설명함", participation: "AI 초안을 고친 이유 발표" } } }, next: "ai.authorship" },
        { id: "device-support", label: "로그인 문제를 확인하고 종이 자료 대안도 준비한다", cost: 3, result: "접속 오류를 확인하면서, 기다리는 학생에게 같은 관찰 자료를 종이로 건넸다.", effect: { flags: { accessSupported: true, paperAlternative: true }, students: { sora: { participation: "종이 자료로 관찰 시작", relationship: 3 } } }, next: "ai.access" },
      ],
    },
    "ai.verify-source": {
      id: "ai.verify-source", period: "프로젝트 · 출처 다시 보기", place: "칠판 앞", time: "오전 10:52", background: "presentation", cast: ["minjae", "harin", "sora"], speaker: "harin", conditions: { flags: { outputVerified: true } }, fallbackNext: "ai.access",
      text: "교과서에는 나비가 화단에서 발견됐다고 안 나와요. AI가 말한 건 그대로 쓰면 안 될 것 같아요.", inner: "틀렸다고 표시하는 데서 끝낼지, 학생이 출처를 비교해 근거를 남기도록 도울지 정해보자.",
      choices: [
        { id: "compare-sources", label: "교과 자료와 관찰 기록을 근거로 문장을 고친다", cost: 3, result: "학생들은 확인 가능한 관찰 내용만 남기고, 나비 종류는 알 수 없다고 표시했다.", effect: { flags: { sourceCompared: true }, students: { harin: { participation: "출처를 비교해 안내 문장 수정" }, sora: { feeling: "모르는 점도 표시할 수 있음" } }, design: { actual: "검증되지 않은 종 정보 삭제, 관찰 사실만 기록" } }, next: "ai.access" },
        { id: "mark-uncertain", label: "확인되지 않은 내용은 발표에서 빼고 질문으로 남긴다", cost: 2, result: "종류는 확인되지 않았다고 적었다. 다음 관찰 시간에 자료를 찾아보기로 했다.", effect: { flags: { uncertaintyMarked: true }, students: { minjae: { participation: "확인되지 않은 내용을 질문으로 남김" } } }, next: "ai.access" },
      ],
    },
    "ai.authorship": {
      id: "ai.authorship", period: "프로젝트 · 내가 고친 부분", place: "창가 모둠", time: "오전 10:52", background: "window-group", cast: ["minjae", "jiwoo", "sora"], speaker: "minjae", conditions: { flags: { authorshipDiscussed: true } }, fallbackNext: "ai.access",
      text: "처음 문장은 AI가 만들었는데, 제가 조사한 내용을 넣어서 바꿨어요. 발표할 때 어떻게 말하면 좋을까요?", inner: "학생이 직접 한 수정과 도구의 도움을 정확히 나누어 표현할 수 있다.",
      choices: [
        { id: "name-process", label: "AI 도움과 학생이 확인·수정한 과정을 함께 소개한다", cost: 2, result: "민재는 초안을 참고했고, 확인한 근거에 맞게 직접 고쳤다고 발표에 덧붙였다.", effect: { flags: { processNamed: true }, students: { minjae: { relationship: 2, participation: "초안 도움과 직접 수정 과정을 설명" } }, design: { actual: "AI 보조와 학생 수정 과정 구분" } }, next: "ai.access" },
        { id: "rewrite-own-words", label: "자료를 덮고 자기 말로 다시 설명한 뒤 비교한다", cost: 3, result: "민재는 자료를 잠시 덮고 설명을 다시 썼다. 확인한 내용은 유지하고 표현은 자기 말로 바꿨다.", effect: { flags: { ownWords: true }, students: { minjae: { participation: "확인한 내용을 자기 말로 다시 설명" } } }, next: "ai.access" },
      ],
    },
    "ai.access": {
      id: "ai.access", period: "프로젝트 · 참여와 속도", place: "뒤쪽 모둠", time: "오전 10:55", background: "rear-group", cast: ["doyun", "yuchan", "narae"], speaker: "doyun", conditions: { fallback: true },
      textVariants: [{ when: { flags: { outputVerified: true } }, text: "저 다 했는데요. AI 답이랑 관찰 기록이 다른 부분을 찾았어요. 더 확인해도 돼요?" }, { when: { flags: { authorshipDiscussed: true } }, text: "제가 초안을 고친 이유도 발표에 말하면 되죠? 다 했는데 다른 모둠은 아직 시작도 못했어요." }, { when: { flags: { accessSupported: true } }, text: "종이로 하니까 저도 시작했어요. 다 했는데 다른 모둠은 아직 시작도 못했어요." }],
      text: "저 다 했는데요. 다른 모둠은 아직 시작도 못했어요. 더 해볼 게 있나요?", inner: "먼저 끝낸 학생에게 더 어려운 탐구를 줄까, 다른 모둠의 학습 기회를 살필까?",
      choices: [
        { id: "extension-question", label: "자료의 근거가 서로 다른 부분을 비교하는 질문을 준다", cost: 3, result: "도윤은 AI 설명과 관찰 기록의 다른 점을 찾아 질문으로 적었다.", effect: { flags: { extensionTask: true }, students: { doyun: { participation: "서로 다른 설명의 근거 비교" } } }, next: "ai.privacy" },
        { id: "peer-tutor-consent", label: "도움을 받을 모둠이 원하는지 묻고 짧게 연결한다", cost: 2, result: "도움을 받아도 괜찮다는 모둠에 도윤이 관찰 표 사용법을 보여줬다. 설명 역할은 한 번만 맡고 자기 탐구도 이어간다.", effect: { flags: { peerSupport: true }, students: { doyun: { participation: "동의를 확인하고 표 사용법 공유" }, jiwoo: { relationship: 2 } } }, next: "ai.privacy" },
        { id: "own-work", label: "도윤이 자기 결과를 다시 검토하고 출처를 확인하게 한다", cost: 2, result: "도윤은 결과에 붙은 출처를 열어볼 수 있는지 확인하고, 확인되지 않은 문장을 표시했다.", effect: { flags: { doyunVerified: true }, students: { doyun: { participation: "출처와 확인되지 않은 문장 점검" } } }, next: "ai.privacy" },
      ],
    },
    "ai.privacy": {
      id: "ai.privacy", period: "프로젝트 · 개인정보 확인", place: "모둠 책상", time: "오전 11:02", background: "window-group", cast: ["sora", "jiwoo", "teacher"], speaker: "sora", conditions: { fallback: true },
      text: "선생님, 설문 결과 넣으면 맞춤 문장 만들어 준대요. 이름이랑 전화번호도 같이 넣어도 돼요?", inner: "편리함과 바꾸는 선택지가 아니다. 실제 개인정보를 입력하지 않도록 즉시 안내해야 한다.",
      choices: [
        { id: "privacy-stop", label: "이름·연락처 입력을 멈추고 가상 자료나 비식별 자료를 사용한다", cost: 0, result: "실제 학생의 이름이나 연락처는 입력하지 않도록 멈췄다. 시연은 가상 예시 자료로 바꾸고, 교내 승인된 도구와 사용 기준을 확인한다.", effect: { flags: { privacyProtected: true }, evidence: [{ type: "confirmed-rule", source: "개인정보 보호", text: "실제 학생 개인정보를 외부 AI 서비스에 입력하지 않음" }], students: { sora: { feeling: "안전한 대안을 함께 확인함" } } }, next: "ai.wrap" },
      ],
    },
    "ai.wrap": {
      id: "ai.wrap", period: "수업 마무리 · 교사 메모", place: "교탁", time: "오전 11:10", background: "after-school", cast: ["sora", "minjae", "doyun"], speaker: "teacher",
      text: "AI가 만든 결과가 수업의 결론이 되지는 않았다. 학생들이 무엇을 직접 확인하고 수정했는지 기록을 살펴본다.", inner: "도구 사용 여부보다 학생의 생각과 접근 기회가 보였는지 돌아보자.",
      choices: [
        { id: "reflect-ai-evidence", label: "다음에는 학생이 확인한 근거를 발표 과정에 포함한다", cost: 2, result: "다음 프로젝트에서는 AI 초안, 학생이 확인한 출처, 직접 고친 이유를 함께 남기기로 했다.", effect: { flags: { reflectionCompleted: true }, design: { nextStep: "초안·출처·수정 이유를 학습 기록에 포함" } }, next: "journal" },
        { id: "reflect-ai-access", label: "AI 없이도 같은 목표에 참여할 대안을 계속 마련한다", cost: 2, result: "기기나 도구 사용이 어려워도 같은 탐구를 할 수 있도록 인쇄 자료와 짝 활동을 준비하기로 했다.", effect: { flags: { reflectionCompleted: true }, design: { nextStep: "AI 미사용 학생도 같은 목표에 참여할 자료 준비" } }, next: "journal" },
      ],
    },
  },
};

export const EXTRA_SCENARIOS = [GROUP_REHEARSAL, RECESS_LAB, ...LAB_CASE_SCENARIOS, AI_CLASSROOM];
