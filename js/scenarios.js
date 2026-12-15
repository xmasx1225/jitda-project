export const CHAPTERS = [
  "계획대로 되지 않는 수업", "모둠 활동의 현실", "쉬는 시간", "디지털 교실", "교사의 하루",
];

export const STORY = {
  id: "day-one-classroom",
  mode: "day",
  expectedMinutes: 20,
  description: "수업과 쉬는 시간, 학생과의 약속이 하루 동안 이어지는 종합 시뮬레이션",
  title: "계획대로 되지 않는 하루",
  start: "morning.open",
  safeEnding: "day.wrap",
  startTime: 8 * 60 + 40,
  initialFreeMinutes: 20,
  characters: ["sora", "minjae", "jiwoo", "harin", "doyun", "narae", "yuchan"],
  schedule: ["오전 8:40 · 등교 및 아침 준비", "오전 9:10 · 1교시 과학", "오전 9:50 · 쉬는 시간", "오전 10:50 · 2교시 수학 활동", "오후 12:20 · 점심시간", "오후 1:10 · 오후 공동 활동", "오후 3:00 · 방과 후 상담 및 업무", "오후 4:30 · 퇴근 준비"],
  places: ["교실", "창가 모둠", "뒤쪽 모둠", "교실 앞 발표 자리", "복도", "하교 후 교실"],
  reflection: ["오늘 먼저 만난 학생은 누구였나요?", "시간이 부족해 미뤄 둔 일은 무엇이었나요?", "다음 수업에서 바꾸고 싶은 선택은 무엇인가요?"],
  replay: { checkpoints: ["morning.open", "lesson.opening", "break.open", "math.open", "lunch.open", "afterschool.open"] },
  scenes: {
    "morning.open": {
      id: "morning.open", place: "교실", period: "등교 · 아침 준비", time: "오전 8:40", background: "classroom-main", dayBlock: "arrival",
      cast: ["sora", "minjae", "jiwoo", "harin", "doyun", "narae", "yuchan"], speaker: "teacher", freeExplore: true, minutes: 20,
      text: "아이들이 하나둘 교실에 들어온다. 1교시 과학 준비와 아침 활동, 학년 공동 활동 연락이 기다리고 있다.",
      inner: "무엇부터 챙길지 선택해 보세요. 아침의 준비가 수업 장면에 이어질 수 있습니다.",
      exitRoutes: [{ fallback: true, id: "lesson.opening" }],
      interactions: [
        { id: "morning-sora", label: "조용한 소라에게 인사하고 아침 상태를 묻기", action: "talk", cost: 3, target: "sora", requires: { notFlags: ["morningCheckin"] }, text: "소라는 괜찮다고 말하지만, 오늘은 그림을 누구에게 먼저 보여줄지 아직 정하지 못했다고 한다. 아침에 말을 걸어준 것을 고마워한다.", effect: { flags: { morningCheckin: true, soraMorningSeen: true }, students: { sora: { relationship: 3, feeling: "아침 인사를 나눔" } }, conversations: { sora: "등교 뒤 그림을 누구에게 먼저 보여줄지 아직 정하지 않았다고 말함" }, dayTasks: [{ id: "morning-checkin", status: "done", note: "소라와 아침 인사를 나누고 상태를 확인함" }] }, memory: { sora: "등교 뒤 교사가 먼저 아침 상태를 물어봄" } },
        { id: "morning-materials", label: "과학 수업 준비물을 모둠별로 점검하기", action: "prepare", cost: 6, target: "teacherDesk", requires: { notFlags: ["materialsChecked"] }, text: "관찰 종이와 색연필 수량을 확인했다. 모둠마다 쓸 종이가 준비되어 재료 부족을 줄일 수 있다.", effect: { flags: { materialsChecked: true, materialsReady: true }, dayTasks: [{ id: "science-materials", status: "done", note: "관찰 종이와 색연필을 모둠별로 준비함" }] }, memory: { teacher: "과학 수업 재료를 등교 후 미리 점검함" } },
        { id: "morning-grade-message", label: "학년 공동 활동 연락을 확인하고 동료와 역할 나누기", action: "review", cost: 4, target: "door", requires: { notFlags: ["gradeMessageChecked"] }, text: "학년 공동 활동의 자료 공유 시간이 오후로 바뀌었다. 동료 교사와 자료 확인을 나누어 맡기로 답했다.", effect: { flags: { gradeMessageChecked: true, gradeCollabPlanned: true }, dayTasks: [{ id: "grade-message", status: "done", note: "자료 확인을 동료와 나누기로 함" }], dayCollaborations: [{ label: "학년 공동 활동 자료 확인 역할을 나눔" }] } },
        { id: "morning-class-brief", label: "아침 활동을 안내하고 오늘 일정 알려주기", action: "review", cost: 3, target: "board", requires: { notFlags: ["morningBriefed"] }, text: "오늘 과학 관찰과 쉬는 시간, 이어질 수업 일정을 간단히 안내했다. 아이들은 준비할 시간을 얻는다.", effect: { flags: { morningBriefed: true }, class: { understanding: 2 } } },
        { id: "morning-doyun", label: "도윤에게 준비물과 활동 참여 방법 확인하기", action: "talk", cost: 3, target: "doyun", requires: { notFlags: ["doyunMorningChecked"] }, text: "도윤은 관찰 종이를 받았고, 먼저 구조를 손으로 만들어 본 뒤 그림으로 옮기면 좋겠다고 한다.", effect: { flags: { doyunMorningChecked: true }, students: { doyun: { relationship: 2, participation: "손으로 구조를 생각해 볼 준비" } }, conversations: { doyun: "손으로 구조를 만들어 본 뒤 그림으로 옮기고 싶다고 말함" } }, memory: { doyun: "아침에 활동 참여 방법을 미리 이야기함" } },
        { id: "morning-pause", label: "잠시 숨을 고르고 교실을 둘러보기", action: "prepare", cost: 4, target: "desk", requires: { notFlags: ["morningPause"] }, text: "잠시 교실을 둘러보며 오늘 우선 살필 일을 정리했다. 모든 일을 미리 끝내지 않아도 하루는 이어진다.", effect: { flags: { morningPause: true }, dayRest: true, class: { energy: 2 } } },
      ],
    },
    "lesson.opening": {
      id: "lesson.opening", place: "교실", period: "1교시 · 과학", time: "오전 9:10", background: "classroom-main", dayBlock: "science",
      cast: ["sora", "minjae", "jiwoo", "harin", "doyun", "narae"],
      speaker: "teacher", text: "화단의 작은 생태계를 모둠별로 그려보는 활동. 시작한 지 얼마 지나지 않아 몇몇 아이의 손이 멈췄다.", inner: "전체 흐름을 다시 잡을까, 지금 보이는 아이에게 다가갈까?",
      choices: [
        { id: "whole-class", label: "활동을 잠깐 멈추고 관찰 예시를 다시 그린다", cost: 4, result: "칠판에 관찰 예시를 다시 그린다. 몇몇 아이는 연필을 들지만, 소라는 접힌 종이를 만지작거리며 기다린다.", effect: { class: { understanding: 8 }, students: { harin: { relationship: 2, participation: "다시 따라가는 중" }, sora: { feeling: "아직 망설임", unresolved: "관찰 그림을 보여주지 못함" } }, flags: { reteach: true, soraUnseen: true }, memories: { harin: "칠판의 관찰 예시를 함께 살펴봄", sora: "하고 싶은 말을 꺼내지 못함" } }, next: "lesson.reteach" },
        { id: "notice-sora", label: "모둠 사이를 돌며 먼저 막힌 지점을 살펴본다", cost: 4, result: "소라가 접힌 종이에 작은 벌레를 그리고 있다. 아직 이름을 모르지만 모양과 움직임을 관찰했다.", effect: { class: { trust: 2 }, students: { sora: { relationship: 8, feeling: "조금 안심", participation: "그림으로 표현함", concern: "친구들 앞에서 그림을 보여도 될지 망설임" } }, flags: { soraNoticed: true, soraDrawing: true }, memories: { sora: "교사가 관찰 그림을 먼저 봐줌" } }, next: "lesson.sora-noticed" },
        { id: "support-group", label: "도윤 모둠의 참여 방법과 준비물을 먼저 살펴본다", cost: 4, result: "도윤 모둠을 살펴보니 필요한 재료와 활동 방식에 맞춘 지원이 필요하다.", effect: { students: { doyun: { relationship: 7, participation: "교사와 활동 방법을 찾음" }, yuchan: { feeling: "의견을 들어줌", relationship: 4 } }, flags: { doyunSupported: true, soraUnseen: true }, memories: { doyun: "과학 활동 방법을 교사와 함께 찾음", yuchan: "모둠의 제안을 교사가 들음" } }, next: [{ when: { flags: { materialsReady: true } }, id: "lesson.doyun-ready" }, { fallback: true, id: "lesson.doyun-materials" }] },
      ],
    },
    "lesson.reteach": {
      id: "lesson.reteach", place: "칠판 앞", period: "1교시 · 다시 설명", time: "장면 이동", background: "classroom-main", cast: ["harin", "sora", "minjae"], speaker: "harin",
      text: "예시를 보니 관찰하는 방법은 알겠어요. 그런데 우리 모둠은 누가 그림을 맡을지 못 정했어요.", inner: "설명 뒤에도 모둠 안의 참여 문제는 남아 있을 수 있다.",
      choices: [
        { id: "ask-roles", label: "각자 하고 싶은 역할을 한 번씩 듣는다", cost: 3, result: "하린은 기록, 민재는 발표를 맡겠다고 한다. 소라는 접힌 종이를 펴서 작은 그림을 보여준다.", effect: { class: { participation: 4 }, students: { sora: { relationship: 3, participation: "그림을 보여줌", unresolved: "발표 방식은 아직 정하지 않음" }, harin: { participation: "기록을 맡음" } }, flags: { rolesShared: true, soraDrawing: true }, memories: { sora: "모둠에서 관찰 그림을 처음 보여줌" } }, next: "break.open" },
        { id: "give-role-menu", label: "역할 예시를 주고 모둠에서 고르게 한다", cost: 2, result: "아이들은 역할을 빠르게 정한다. 익숙한 역할을 다시 맡은 친구도 있다.", effect: { class: { participation: 2 }, students: { sora: { feeling: "조금 편해짐", unresolved: "그림을 발표에 넣을지 고민" } }, flags: { roleMenu: true }, memories: { sora: "역할 예시 중 그림 정리를 고름" } }, next: "break.open" },
      ],
    },
    "lesson.sora-noticed": {
      id: "lesson.sora-noticed", place: "창가 모둠", period: "1교시 · 관찰", time: "장면 이동", background: "window-group", cast: ["sora", "jiwoo", "harin"], speaker: "sora",
      text: "선생님, 제가 그린 벌레도 관찰 그림에 넣어도 돼요? 이름은 아직 모르겠어요.", inner: "이름을 몰라도 관찰한 걸 나눌 수 있다는 걸 함께 찾을 수 있겠다.",
      choices: [
        { id: "invite-drawing", label: "이름 대신 본 모습과 장소를 먼저 그려보자고 한다", cost: 3, result: "소라가 화단 돌 밑에서 본 벌레의 다리와 더듬이를 그린다. 하린이 관찰한 곳을 옆에 적는다.", effect: { class: { understanding: 4 }, students: { sora: { relationship: 5, participation: "관찰 그림을 모둠과 나눔", unresolved: "발표 때 말할지는 아직 고민" }, harin: { relationship: 2, memories: "소라와 관찰 장소를 기록함" } }, flags: { soraDrawing: true, harinCollaborated: true }, memories: { sora: "관찰 그림에 장소와 특징을 함께 기록함", harin: "소라의 그림 옆에 관찰 장소를 적음" } }, next: "break.open" },
        { id: "let-sora-decide", label: "그림을 넣을지는 소라가 편한 때 정하도록 둔다", cost: 1, result: "소라는 그림을 접어 가방 옆에 두고 활동을 계속한다. 결정할 시간은 남았지만 발표 준비는 아직이다.", effect: { students: { sora: { relationship: 2, feeling: "생각할 시간이 생김", unresolved: "관찰 그림을 공유할지 결정하지 않음" } }, flags: { soraDrawing: true, soraUndecided: true }, memories: { sora: "그림을 넣을지 스스로 생각할 시간을 얻음" } }, next: "break.open" },
      ],
    },
    "lesson.doyun-materials": {
      id: "lesson.doyun-materials", place: "뒤쪽 모둠", period: "1교시 · 재료 나누기", time: "장면 이동", background: "rear-group", cast: ["doyun", "yuchan", "sora"], speaker: "doyun",
      text: "종이가 모자라서 관찰 그림을 다 못 그릴 것 같아요. 한 장을 나눠 써도 괜찮을까요?", inner: "재료를 바로 더 줄 수도 있고, 아이들끼리 해결 방법을 찾게 할 수도 있다.",
      choices: [
        { id: "share-materials", label: "남는 종이를 찾아 모둠이 함께 나누게 한다", cost: 2, result: "유찬이 종이를 반으로 나눈다. 도윤은 작은 종이에 관찰한 구조를 빠르게 그린다.", effect: { students: { doyun: { relationship: 3, participation: "작은 종이에 구조를 그림" }, yuchan: { relationship: 3, feeling: "제안을 함께 실행함" } }, flags: { materialShared: true, doyunSupported: true }, memories: { doyun: "유찬과 종이를 나눠 관찰을 이어감" }, dayTasks: [{ id: "science-materials", status: "done", note: "재료를 나눠 과학 관찰을 이어감" }] }, next: "break.open" },
        { id: "adapt-task", label: "그림 대신 말과 손짓으로 관찰 내용을 정리하게 한다", cost: 3, result: "도윤은 손으로 모양을 만들고, 나래가 설명을 받아 적는다. 종이가 부족해도 관찰은 이어진다.", effect: { students: { doyun: { relationship: 5, participation: "손짓으로 모양 설명", unresolved: "그림으로 남기지 못한 관찰이 있음" }, narae: { relationship: 2, participation: "친구의 설명을 기록" } }, flags: { oralObservation: true, doyunSupported: true }, memories: { doyun: "손으로 모양을 설명하고 나래가 기록함" }, dayTasks: [{ id: "science-materials", status: "done", note: "말과 손짓으로 재료 제약에 맞춰 활동을 조정함" }] }, next: "break.open" },
      ],
    },
    "lesson.doyun-ready": {
      id: "lesson.doyun-ready", place: "뒤쪽 모둠", period: "1교시 · 관찰 방법 찾기", time: "장면 이동", background: "rear-group", cast: ["doyun", "yuchan", "narae"], speaker: "doyun",
      text: "종이는 준비됐어요. 저는 손으로 모양을 먼저 만들어 보면 어디부터 그릴지 알 것 같아요.", inner: "준비물이 있어도 학생에게 필요한 참여 방식은 다를 수 있다.",
      choices: [
        { id: "ready-model", label: "도윤이 손으로 만든 구조를 함께 관찰하고 그림으로 옮긴다", cost: 3, result: "도윤은 손으로 만든 구조의 작은 부분부터 그린다. 나래가 관찰한 장소를 옆에 기록한다.", effect: { flags: { doyunDrawing: true, materialsReadyUsed: true }, students: { doyun: { participation: "손으로 만든 구조를 그림으로 옮김", relationship: 4 }, narae: { participation: "관찰 장소를 함께 기록함" } }, memories: { doyun: "준비한 종이에 손으로 만든 구조를 그림으로 옮김" }, dayTasks: [{ id: "science-materials", status: "done", note: "준비물을 활용해 모둠의 관찰을 지원함" }] }, next: "incident.doyun-materials" },
        { id: "ready-peer-method", label: "도윤과 나래가 설명하고 기록하는 순서를 정하게 한다", cost: 2, result: "두 학생은 번갈아 설명하고 기록하기로 했다. 교사는 다른 모둠의 발표 준비도 살핀다.", effect: { flags: { peerMethod: true, peersConnected: true, materialsReadyUsed: true }, students: { doyun: { participation: "친구와 번갈아 설명" }, narae: { participation: "친구 설명을 기록" } }, dayTasks: [{ id: "science-materials", status: "done", note: "준비한 재료와 학생 간 역할을 연결함" }] }, next: "incident.doyun-collab" },
      ],
    },
    "break.open": {
      id: "break.open", place: "교실", period: "쉬는 시간", time: "오전 9:50", background: "classroom-recess", dayBlock: "recess", cast: ["sora", "doyun", "jiwoo", "yuchan"], speaker: "teacher", freeExplore: true, minutes: 10,
      text: "수업 사이 잠깐의 쉬는 시간. 소라는 그림을 정리하고, 도윤은 모둠 결과를 보고 있다. 교탁에는 다음 수업 자료가 놓여 있다.", inner: "누구와 이야기하고 무엇을 확인할지, 남은 시간을 생각해 먼저 정해보자.",
      exitRoutes: [
        { when: { anyFlags: ["soraHeard", "soraDrawing"] }, id: "second.sora" },
        { when: { flag: "doyunSupported" }, id: "second.doyun" },
        { fallback: true, id: "second.class" },
      ],
      interactions: [
        { id: "sora", label: "소라와 개별 대화", action: "talk", cost: 5, target: "sora", requires: { anyFlags: ["soraUnseen", "soraDrawing", "soraUndecided"] }, text: "소라는 친구들 앞에서 말하는 건 조금 망설여지지만, 그림은 보여주고 싶다고 한다.", effect: { students: { sora: { relationship: 8, feeling: "말할 방법을 함께 찾음", concern: "그림을 어떻게 발표에 넣을지" } }, flags: { soraHeard: true, soraChoiceKnown: true }, conversations: { sora: "그림을 보여주고 싶지만 발표 방식은 망설인다고 말함" }, clearUnresolved: { sora: ["관찰 그림을 보여주지 못함"] } }, memory: { sora: "쉬는 시간에 교사와 발표 방법을 상의함" } },
        { id: "doyun", label: "도윤 모둠 결과 확인", action: "check", cost: 4, target: "doyun", requires: { anyFlags: ["doyunSupported", "materialIssue"] }, textVariants: [{ when: { flags: { oralObservation: true } }, text: "도윤은 손으로 모양을 설명하고 나래가 적은 기록을 보여준다. 다음에는 그림으로도 남기고 싶다고 한다." }, { when: { flags: { materialShared: true } }, text: "도윤은 유찬과 종이를 나눠 그린 그림을 보여준다. 유찬이 관찰한 점도 옆에 적혀 있다." }], text: "도윤은 모둠에서 이어간 관찰을 설명한다.", effect: { students: { doyun: { relationship: 5, feeling: "결과를 살펴봐 줌", participation: "관찰 그림을 완성함" }, yuchan: { relationship: 2 } }, flags: { doyunChecked: true }, conversations: { doyun: "모둠에서 이어간 관찰 방법과 결과를 설명함" } }, memory: { doyun: "교사가 모둠 결과를 확인하고 설명을 들음" } },
        { id: "group-results", label: "모둠 결과 둘러보기", action: "check", cost: 4, target: "desk", textVariants: [{ when: { flags: { oralObservation: true } }, text: "모둠마다 관찰 방법이 달랐다. 도윤은 손짓으로 설명했고 나래가 기록했다. 소라 모둠에는 접힌 종이가 놓여 있다." }, { when: { flags: { materialShared: true } }, text: "모둠마다 관찰 방법이 달랐다. 도윤과 유찬은 종이를 나눠 그림을 그렸다. 소라 모둠에는 접힌 종이가 놓여 있다." }], text: "모둠마다 관찰한 방법이 달랐다. 소라 모둠에는 접힌 종이가 놓여 있다.", effect: { class: { understanding: 2 }, flags: { checkedGroups: true }, students: { narae: { relationship: 2, participation: "모둠별 관찰 차이를 정리함" } }, memories: { narae: "모둠별 관찰 방법을 교사와 확인함" } } },
        { id: "prep-next", label: "교탁에서 다음 수업 준비", action: "prepare", cost: 3, target: "teacherDesk", text: "자료를 정리해 다음 수업 준비를 마쳤다. 아이들과 나눈 짧은 대화는 다음 장면에서 이어질 수 있다.", effect: { flags: { preparedNext: true }, class: { energy: 2 } }, memory: { teacher: "다음 수업 자료를 쉬는 시간에 미리 정리함" } },
        { id: "board-review", label: "칠판 안내를 다시 확인", action: "review", cost: 2, target: "board", text: "오늘 활동 목표는 ‘관찰한 특징을 근거와 함께 표현하기’. 이름을 알아내는 것보다 자세히 보는 것이 먼저다.", effect: { flags: { clarifiedGoal: true }, class: { understanding: 2 } } },
        { id: "hall-request", label: "복도에서 다른 학생 요청 확인", action: "talk", cost: 3, target: "door", text: "복도에서 나래가 묻는다. “선생님, 발표에 꼭 길게 말해야 해요? 한 문장만 말해도 돼요?”", effect: { students: { narae: { relationship: 4, feeling: "발표 기준을 확인함", concern: "짧은 발표도 인정되는지" } }, conversations: { narae: "발표는 한 문장으로도 가능한지 확인함" }, flags: { naraeAsked: true } }, memory: { narae: "발표 방식에 대해 교사에게 먼저 질문함" } },
      ],
    },
    "second.sora": {
      id: "second.sora", place: "창가 모둠", period: "1교시 · 과학 이어가기", time: "오전 10:00", background: "window-group", dayBlock: "science", cast: ["sora", "jiwoo", "harin", "minjae"], speaker: "sora", timeJumpLabel: "쉬는 시간을 마치고 과학 관찰을 이어갑니다.", conditions: { anyFlags: ["soraHeard", "soraDrawing"] }, fallbackNext: "second.class",
      text: "소라가 접힌 그림을 꺼낸다. 쉬는 시간에 이야기를 나눴다면, 먼저 그림을 보여주고 싶다고 말한다.", inner: "학생의 선택을 살리면서 발표 시간도 함께 조정해야 한다.",
      choices: [
        { id: "sora-leads", label: "소라가 순서와 표현 방법을 고르게 한다", cost: 5, result: "소라는 그림을 먼저 보여주고 한 문장으로 관찰한 점을 말한다. 지우가 관찰 장소를 덧붙인다.", effect: { students: { sora: { relationship: 6, participation: "자기 그림과 한 문장으로 발표", feeling: "자기 방식으로 참여함" }, jiwoo: { peers: { sora: 6 }, participation: "관찰 장소를 덧붙임" } }, flags: { soraPresented: true, peersConnected: true }, memories: { sora: "자기 순서와 방식으로 그림을 발표함", jiwoo: "소라의 발표에 관찰 장소를 덧붙임" } }, next: "incident.observation-question" },
        { id: "round-robin", label: "모든 학생이 한 가지씩 맡아 짧게 나눈다", cost: 4, result: "발표 시간을 줄여 모두가 한 번씩 말한다. 소라도 그림을 가리키며 짧게 참여한다.", effect: { class: { participation: 4 }, students: { sora: { participation: "짧게 발표에 참여", feeling: "말할 차례를 얻음" }, minjae: { participation: "자료 설명을 짧게 나눔" } }, flags: { soraPresented: true, roundShare: true } }, next: "incident.observation-question" },
        { id: "promise-later", label: "발표를 마친 뒤 다시 이야기하기로 약속한다", cost: 3, result: "발표는 계획한 시간에 끝난다. 소라와 하교 전에 그림을 다시 보기로 약속한다.", effect: { students: { sora: { relationship: 1, feeling: "약속을 기다리는 중" } }, promises: [{ id: "promise-sora-drawing", studentId: "sora", due: "closing", label: "하교 전 소라의 그림과 발표 방법 다시 이야기하기" }], flags: { soraPromise: true } }, next: "incident.sora-followup" },
      ],
    },
    "second.doyun": {
      id: "second.doyun", place: "뒤쪽 모둠", period: "1교시 · 과학 이어가기", time: "오전 10:00", background: "rear-group", dayBlock: "science", cast: ["doyun", "yuchan", "narae"], speaker: "doyun", timeJumpLabel: "쉬는 시간을 마치고 과학 관찰을 이어갑니다.", conditions: { flags: { doyunSupported: true } }, fallbackNext: "second.class",
      textVariants: [{ when: { flags: { oralObservation: true } }, text: "선생님, 손으로 설명한 걸 나래가 적어줬어요. 그런데 그림으로 그리려니 어디부터 그려야 할지 모르겠어요." }, { when: { flags: { materialShared: true } }, text: "유찬이랑 종이를 나눠서 그림을 그렸어요. 나래가 관찰한 곳도 적어줬어요. 이제 제 그림을 더 자세히 보고 싶어요." }],
      text: "도윤 모둠은 재료를 나누거나 손으로 설명하며 관찰을 이어갔다. 이제 그림으로 남길 방법을 찾고 싶어 한다.", inner: "표현 방법을 함께 찾을지, 다른 모둠의 발표 기회와 나눌지 결정해야 한다.",
      choices: [
        { id: "model-doyun", label: "도윤이 만든 모양을 같이 관찰하고 작은 부분부터 그린다", cost: 5, result: "도윤은 더듬이부터 그리기 시작한다. 나래가 관찰한 장소를 옆에 적는다.", effect: { students: { doyun: { relationship: 6, participation: "관찰 그림을 이어서 그림", feeling: "방법을 찾아가는 중" }, narae: { relationship: 3, participation: "관찰 장소를 기록함" } }, flags: { doyunDrawing: true } }, next: "incident.doyun-materials" },
        { id: "student-method", label: "도윤과 나래가 서로 설명하고 기록하는 순서를 정한다", cost: 4, result: "두 아이는 번갈아 설명하고 기록한다. 교사는 다른 모둠의 발표 준비도 확인한다.", effect: { students: { doyun: { participation: "친구와 번갈아 설명" }, narae: { relationship: 4, participation: "친구 설명을 기록" } }, flags: { peerMethod: true, peersConnected: true } }, next: "incident.doyun-collab" },
        { id: "check-other-groups", label: "우선 다른 모둠을 확인하고 곧 돌아오겠다고 알린다", cost: 2, result: "도윤은 알겠다고 하고 나래와 계속 이야기한다. 하교 전에 그림을 다시 확인하기로 약속한다.", effect: { students: { doyun: { feeling: "교사를 기다리는 중" } }, promises: [{ id: "promise-doyun-drawing", studentId: "doyun", due: "later", label: "도윤 모둠의 그림 방법을 다시 확인하기" }], flags: { doyunPromise: true } }, next: "incident.doyun-followup" },
      ],
    },
    "second.class": {
      id: "second.class", place: "교실 중앙", period: "1교시 · 과학 결과 나누기", time: "오전 10:00", background: "presentation", dayBlock: "science", cast: ["minjae", "jiwoo", "harin", "narae"], speaker: "harin", timeJumpLabel: "쉬는 시간을 마치고 관찰 결과를 나눕니다.", conditions: { fallback: true },
      text: "모둠별 그림은 거의 완성됐어요. 그런데 발표할 사람을 아직 못 정한 모둠이 있어요.", inner: "결과를 공유하는 시간과 각자의 참여 기회를 어떻게 나눌까?",
      choices: [
        { id: "choose-speaker", label: "발표할 사람과 방식을 모둠이 정하게 한다", cost: 4, result: "모둠마다 발표 방식이 달라진다. 그림을 보여주거나 한 문장씩 나누는 팀도 있다.", effect: { class: { participation: 4 }, students: { harin: { relationship: 3, participation: "관찰 기록을 설명함" }, narae: { participation: "발표 방식 선택에 참여" } }, flags: { groupChoice: true } }, next: "incident.class-sharing" },
        { id: "teacher-assign", label: "발표 순서를 정하고 각 모둠에 짧은 시간을 준다", cost: 3, result: "정해진 순서로 발표를 마친다. 말할 시간이 짧았지만 모든 결과를 볼 수 있었다.", effect: { class: { understanding: 4 }, students: { minjae: { participation: "모둠 자료를 설명함" } }, flags: { timedShare: true } }, next: "incident.class-sharing" },
      ],
    },
    "incident.observation-question": {
      id: "incident.observation-question", place: "교실 앞 발표 자리", period: "1교시 · 과학 질문", time: "오전 10:18", background: "presentation", dayBlock: "science", cast: ["sora", "yuchan", "jiwoo"], speaker: "yuchan", conditions: { flags: { soraPresented: true } }, fallbackNext: "incident.class-sharing",
      text: "소라가 그린 벌레는 돌 밑에서 본 거야? 나도 어제 운동장에서 비슷한 걸 봤어.", inner: "새로운 질문이 나왔다. 수업 목표와 연결할지, 관찰 이야기를 더 열어둘지 생각해 보자.",
      choices: [
        { id: "compare-observations", label: "서로 본 곳과 특징을 비교해 칠판에 기록한다", cost: 4, result: "두 아이의 관찰 장소와 모양 차이를 표로 적는다. 발표는 조금 길어졌지만 새로운 비교가 생겼다.", effect: { class: { understanding: 6 }, students: { sora: { feeling: "관찰을 더 나누고 싶음", relationship: 3 }, yuchan: { relationship: 4, participation: "비슷한 관찰을 설명함" } }, flags: { sharedObservation: true }, memories: { sora: "유찬과 관찰 장소와 특징을 비교함", yuchan: "소라와 비슷한 벌레 관찰을 나눔" } }, next: "closing.shared" },
        { id: "save-question", label: "질문을 칠판에 남기고 다음 관찰 시간에 이어간다", cost: 2, result: "질문을 적어둔다. 수업은 예정한 시간에 마쳤고 다음 탐구 주제가 생겼다.", effect: { students: { sora: { unresolved: "유찬과 관찰 비교를 다음 시간에 이어가기" } }, flags: { savedQuestion: true } }, next: "closing.shared" },
      ],
    },
    "incident.doyun-materials": {
      id: "incident.doyun-materials", place: "뒤쪽 모둠", period: "1교시 · 관찰 이어가기", time: "오전 10:22", background: "rear-group", dayBlock: "science", cast: ["doyun", "yuchan", "narae"], speaker: "narae", conditions: { flags: { doyunDrawing: true } }, fallbackNext: "incident.class-sharing",
      text: "도윤이가 그린 모양을 보니 제가 적은 장소랑 조금 다른 것 같아요. 같이 다시 확인해도 돼요?", inner: "서로의 기록 차이를 오류로만 볼지, 관찰을 더 살피는 기회로 삼을지 결정해 보자.",
      choices: [
        { id: "revisit-observation", label: "두 기록의 차이를 함께 보고 관찰한 위치를 다시 확인한다", cost: 4, result: "도윤과 나래가 관찰한 자리를 다시 떠올린다. 서로 다른 부분을 기록하고 다음 관찰 때 확인하기로 한다.", effect: { students: { doyun: { relationship: 3, participation: "관찰 차이를 설명함" }, narae: { relationship: 5, feeling: "기록을 다시 살펴봄" } }, flags: { doyunDifferenceDiscussed: true }, memories: { doyun: "나래와 서로 다른 관찰 기록을 비교함", narae: "도윤과 관찰 위치를 다시 확인함" } }, next: "closing.doyun" },
        { id: "note-for-next", label: "차이를 기록하고 다음 관찰 시간에 확인하도록 남긴다", cost: 2, result: "두 기록을 나란히 붙여 둔다. 지금은 다른 모둠이 발표할 시간을 지키기로 한다.", effect: { flags: { differenceDeferred: true }, students: { doyun: { unresolved: "관찰 기록의 차이를 다음에 확인하기" }, narae: { unresolved: "관찰 장소를 다시 확인하기" } } }, next: "closing.doyun" },
      ],
    },
    "incident.doyun-collab": {
      id: "incident.doyun-collab", place: "뒤쪽 모둠", period: "1교시 · 서로 기록하기", time: "오전 10:20", background: "rear-group", dayBlock: "science", cast: ["doyun", "narae", "yuchan"], speaker: "doyun", conditions: { flags: { peerMethod: true } }, fallbackNext: "closing.class",
      text: "나래가 제 말을 적어주니까 제가 놓친 부분도 보였어요. 유찬이 본 거랑도 비교해보고 싶어요.", inner: "학생들끼리 이어진 대화를 더 열어줄지, 수업 마무리 시간을 지킬지 살펴보자.",
      choices: [
        { id: "three-way-compare", label: "세 학생의 관찰을 짧게 나란히 놓고 비교한다", cost: 4, result: "도윤, 나래, 유찬이 각자 본 특징을 한 가지씩 더한다. 세 기록은 모두 조금씩 다르다.", effect: { students: { doyun: { relationship: 3 }, yuchan: { relationship: 4 }, narae: { relationship: 3 } }, flags: { peerInquiry: true }, memories: { doyun: "나래·유찬과 관찰 특징을 비교함" } }, next: "closing.doyun" },
        { id: "leave-records", label: "기록을 교실에 붙이고 다음 시간 질문으로 남긴다", cost: 2, result: "각자 기록을 게시판에 붙인다. 다음 관찰 시간에 이어갈 질문이 생겼다.", effect: { flags: { peerQuestionSaved: true }, students: { doyun: { unresolved: "세 친구의 관찰을 다음 시간에 비교하기" } } }, next: "closing.doyun" },
      ],
    },
    "incident.class-sharing": {
      id: "incident.class-sharing", place: "교실 앞 발표 자리", period: "1교시 · 발표를 마치며", time: "오전 10:25", background: "presentation", dayBlock: "science", cast: ["harin", "minjae", "narae", "sora"], speaker: "minjae", conditions: { fallback: true },
      text: "다른 모둠 그림도 보고 싶다는 친구가 있어요. 발표를 조금 더 할까요, 아니면 질문만 받고 마칠까요?", inner: "공유의 폭을 넓히는 일과 다음 수업을 제시간에 시작하는 일을 함께 생각한다.",
      choices: [
        { id: "one-more-group", label: "한 모둠만 더 듣고 질문은 다음 시간으로 남긴다", cost: 3, result: "한 모둠이 관찰 그림을 보여준다. 나머지 질문은 칠판에 남겨 다음 수업에서 이어간다.", effect: { students: { minjae: { participation: "다른 모둠 발표를 들음" }, harin: { relationship: 2 } }, flags: { oneMorePresentation: true } }, next: "closing.class" },
        { id: "end-on-time", label: "오늘은 여기서 마치고, 다음 활동을 안내한다", cost: 1, result: "발표를 마무리하고 다음 수업에서 확인할 내용을 안내한다. 예정된 수업 흐름은 지켰다.", effect: { flags: { classEndedOnTime: true } }, next: "closing.class" },
      ],
    },
    "incident.sora-followup": {
      id: "incident.sora-followup", place: "창가", period: "1교시 마무리 · 약속한 대화", time: "오전 10:35", background: "classroom-main", dayBlock: "science", cast: ["sora", "jiwoo"], speaker: "sora", timeJumpLabel: "과학 수업을 마치기 전, 쉬는 시간에 한 약속을 확인합니다.", conditions: { flags: { soraPromise: true } }, fallbackNext: "closing.class",
      text: "하교 전, 소라가 교사와 하기로 한 약속을 기억하고 있다. 친구들 앞에서 말하는 건 아직 조금 떨리지만 그림은 보여주고 싶다고 한다.", inner: "약속을 지키며 소라가 원하는 다음 한 걸음을 함께 정해보자.",
      choices: [
        { id: "promise-kept-sora", label: "약속을 지키고, 그림을 보여주는 방식은 소라가 정하게 한다", cost: 3, result: "소라는 그림을 먼저 보여주고 말은 한 문장만 해보기로 정한다. 약속한 대화가 다음 활동으로 이어진다.", effect: { promiseAction: { action: "keep", promiseId: "promise-sora-drawing", studentId: "sora" }, students: { sora: { relationship: 7, feeling: "다음 참여 방식을 스스로 정함" } }, flags: { soraPromiseKept: true, soraAgency: true }, memories: { sora: "교사와 약속한 대화를 하고 다음 참여 방법을 스스로 정함" } }, next: "closing.sora" },
        { id: "promise-replan-sora", label: "그림을 게시하고 원하는 친구에게 설명하는 방법을 제안한다", cost: 2, result: "소라는 그림을 게시판에 붙이고, 원하는 친구에게만 설명하기로 한다. 약속한 이야기는 나누었지만 다른 방식의 참여를 골랐다.", effect: { promiseAction: { action: "keep", promiseId: "promise-sora-drawing", studentId: "sora" }, students: { sora: { relationship: 5, participation: "그림 게시 방식으로 참여", feeling: "자기 방식으로 정함" } }, flags: { soraPromiseKept: true, soraPosted: true }, memories: { sora: "그림 게시 방식으로 참여하기로 정함" } }, next: "closing.sora" },
      ],
    },
    "incident.doyun-followup": {
      id: "incident.doyun-followup", place: "뒤쪽 모둠", period: "1교시 마무리 · 다시 확인하기", time: "오전 10:35", background: "classroom-main", dayBlock: "science", cast: ["doyun", "narae"], speaker: "doyun", timeJumpLabel: "과학 수업을 마치기 전, 모둠과 한 약속을 확인합니다.", conditions: { flags: { doyunPromise: true } }, fallbackNext: "closing.class",
      text: "하교 전, 도윤이 교사와 하기로 한 약속을 기억한다. 나래가 적은 장소와 그림이 다른 이유를 찾았다고 설명한다.", inner: "기다리던 학생의 설명을 듣고, 다음에 확인할 부분도 남겨두자.",
      choices: [
        { id: "doyun-promise-kept", label: "도윤과 나래가 찾은 차이를 듣고 관찰 기록에 남긴다", cost: 3, result: "두 학생은 관찰한 위치가 조금 달랐다고 설명한다. 다른 점을 그대로 기록하고 다음 관찰을 약속한다.", effect: { promiseAction: { action: "keep", promiseId: "promise-doyun-drawing", studentId: "doyun" }, students: { doyun: { relationship: 7, feeling: "기다린 이야기를 나눔" }, narae: { relationship: 4 } }, flags: { doyunPromiseKept: true }, memories: { doyun: "교사와 약속한 그림 확인을 마침" } }, next: "closing.doyun" },
        { id: "doyun-reschedule", label: "차이를 메모하고 다음 과학 시간에 함께 확인하기로 한다", cost: 1, result: "발견한 차이를 메모한다. 다음 과학 시간에 다시 보기로 시간을 정한다.", effect: { promiseAction: { action: "reschedule", promiseId: "promise-doyun-drawing", studentId: "doyun" }, students: { doyun: { relationship: 2 } }, flags: { doyunPromiseRescheduled: true } }, next: "closing.doyun" },
      ],
    },
    "closing.shared": {
      id: "closing.shared", place: "교실 앞 게시판", period: "1교시 마무리 · 질문 정리", time: "오전 10:40", background: "classroom-main", dayBlock: "science", cast: ["sora", "yuchan", "harin"], speaker: "sora", timeJumpLabel: "과학 활동을 마무리하고 다음 수업으로 이동합니다.", conditions: { anyFlags: ["sharedObservation", "savedQuestion"] }, fallbackNext: "closing.class",
      text: "오늘 본 것을 다시 살펴보고 싶어요. 다음에는 어디에 더 있는지도 찾아보고 싶어요.", inner: "오늘의 질문을 다음 관찰로 가져가며 하루를 마칠 수 있다.",
      choices: [
        { id: "close-shared", label: "다음 관찰 질문을 칠판에 남기고 2교시를 준비한다", cost: 1, result: "아이들이 궁금한 점을 칠판에 남긴다. 다음 수업을 위한 질문으로 이어간다.", effect: { flags: { endedWithQuestion: true } }, next: "math.open" },
      ],
    },
    "closing.sora": {
      id: "closing.sora", place: "창가", period: "1교시 마무리 · 소라의 다음 질문", time: "오전 10:40", background: "classroom-main", dayBlock: "science", cast: ["sora", "jiwoo"], speaker: "sora", timeJumpLabel: "과학 활동을 마무리하고 2교시를 준비합니다.", conditions: { anyFlags: ["soraPromiseKept", "soraAgency"] }, fallbackNext: "closing.class",
      text: "그림을 보여주는 건 괜찮았어요. 다음에는 친구들하고 벌레가 어디 사는지도 같이 찾아볼래요.", inner: "소라가 정한 참여 방식과 새로 생긴 질문을 기록해 두자.",
      choices: [
        { id: "close-sora", label: "소라가 정한 다음 관찰을 메모하고 2교시를 준비한다", cost: 1, result: "소라가 스스로 정한 다음 활동을 메모한다. 오늘의 약속이 다음 수업 계획으로 이어진다.", effect: { flags: { endedWithSoraPlan: true } }, next: "math.open" },
      ],
    },
    "closing.doyun": {
      id: "closing.doyun", place: "뒤쪽 모둠", period: "1교시 마무리 · 관찰 기록", time: "오전 10:40", background: "classroom-main", dayBlock: "science", cast: ["doyun", "narae", "yuchan"], speaker: "narae", timeJumpLabel: "과학 활동을 마무리하고 2교시를 준비합니다.", conditions: { flags: { doyunSupported: true } }, fallbackNext: "closing.class",
      text: "오늘 기록한 걸 다음 관찰 때 다시 보면 좋겠어요. 제가 표를 만들어 둘게요.", inner: "도윤 모둠의 발견과 남은 약속을 확인하고 하루를 정리하자.",
      choices: [
        { id: "close-doyun", label: "모둠 기록을 남기고 2교시를 준비한다", cost: 1, result: "도윤과 나래의 기록을 함께 보관한다. 다음 관찰 때 비교할 내용이 남았다.", effect: { flags: { endedWithDoyunPlan: true }, dayTasks: [{ id: "science-materials", status: "done", note: "오전 과학 활동을 마치고 남은 관찰 기록을 정리함" }] }, next: "math.open" },
      ],
    },
    "closing.class": {
      id: "closing.class", place: "교실", period: "1교시 마무리 · 다음 일과 준비", time: "오전 10:40", background: "classroom-main", dayBlock: "science", cast: [], speaker: "teacher", timeJumpLabel: "과학 활동을 마무리하고 2교시를 준비합니다.", conditions: { fallback: true },
      text: "교실이 조금씩 비어간다. 게시판에는 각 모둠의 관찰 그림이 붙어 있다. 오늘 못 들은 이야기가 있는지 돌아본다.", inner: "내일 다시 확인할 일과 오늘 마친 일을 구분해 기록하자.",
      choices: [
        { id: "close-class", label: "남은 질문을 적고 2교시 수학을 준비한다", cost: 1, result: "칠판에 남은 질문을 적고 교실을 정리한다. 학생의 관찰 질문은 남겨 두고 다음 수업을 준비한다.", effect: { flags: { endedWithClassNote: true } }, next: "math.open" },
      ],
    },
    "math.open": {
      id: "math.open", place: "교실", period: "2교시 · 수학 활동", time: "오전 10:50", background: "classroom-main", dayBlock: "math", cast: ["doyun", "sora", "harin", "narae"], speaker: "teacher",
      textVariants: [
        { when: { flags: { soraHeard: true } }, text: "분수 덧셈 활동을 시작한다. 소라는 과학 시간에 그림으로 먼저 참여하는 방식을 골랐다. 수학에서도 표현할 시간을 어떻게 마련할까?" },
        { when: { flags: { doyunDrawing: true, materialsChecked: true } }, text: "분수 덧셈 활동을 시작한다. 도윤은 준비물을 점검한 뒤 구조를 손으로 먼저 만들어 보았다. 학생마다 문제를 푸는 속도와 필요한 설명이 다르다." },
      ],
      text: "분수 덧셈 활동을 시작한다. 예시 문제는 1/4 + 2/4 = 3/4, 2/3 + 1/6 = 5/6이다. 학생마다 푸는 속도와 설명이 필요한 지점이 다르다.",
      inner: "속도가 이해 수준을 그대로 뜻하지는 않는다. 전체 설명, 개별 확인, 짝 풀이 중 수업 흐름을 정해 보자.",
      choices: [
        { id: "math-visual", label: "분수 막대 그림으로 공통 단위를 다시 확인한다", cost: 4, result: "칠판에 2/3를 4/6으로 바꾸고 1/6을 더해 5/6이 되는 과정을 그렸다. 몇몇 학생은 그림으로 단위를 비교하기 시작한다.", effect: { flags: { mathRoute: "visual", mathVisualReview: true }, class: { understanding: 4 }, dayTasks: [{ id: "math-support", status: "done", note: "분수 막대로 공통 단위를 다시 설명함" }] }, next: "math.visual" },
        { id: "math-check-in", label: "학생별 풀이 과정을 살피고 막힌 지점을 확인한다", cost: 4, result: "하린은 공통 분모를 찾았고, 도윤은 1/6 단위 그림을 다시 보고 싶다고 한다. 빨리 끝낸 학생도 풀이 근거를 설명할 수 있는지 확인한다.", effect: { flags: { mathRoute: "check-in", mathSupportProvided: true }, students: { doyun: { feeling: "풀이 과정을 함께 살펴봄" }, harin: { participation: "공통 분모를 설명함" } }, dayTasks: [{ id: "math-support", status: "done", note: "학생별 풀이 과정을 확인함" }] }, next: "math.check-in" },
        { id: "math-pairs", label: "짝끼리 서로 다른 풀이를 설명하고 비교하게 한다", cost: 3, result: "학생들은 같은 답에 도달한 서로 다른 풀이를 나눈다. 설명을 들으며 이해를 확인하되, 말하기가 어려운 학생에게는 그림이나 기록 방법도 열어 둔다.", effect: { flags: { mathRoute: "pairs", mathPairWork: true }, class: { participation: 3 }, dayTasks: [{ id: "math-support", status: "done", note: "짝 설명과 풀이 비교를 진행함" }] }, next: "math.pairs" },
      ],
    },
    "math.visual": {
      id: "math.visual", place: "칠판 앞", period: "수학 · 시각 자료로 확인", time: "장면 이동", background: "presentation", dayBlock: "math", cast: ["doyun", "harin", "sora"], speaker: "doyun",
      text: "그림에서 2/3를 6칸 중 4칸으로 바꾸니까 1/6을 더해 5/6이 되는 게 보였어요.", inner: "그림을 따라 했는지, 학생이 단위와 근거를 설명할 수 있는지 살펴보자.",
      choices: [
        { id: "visual-explain", label: "도윤에게 2/3를 4/6으로 바꾼 이유를 설명해 달라고 한다", cost: 2, result: "도윤은 한 칸의 크기를 1/3에서 1/6으로 나누었기 때문에 2/3가 4/6이 된다고 설명한다. 다른 문제에도 적용할 수 있는지 다음에 확인하기로 한다.", effect: { flags: { mathUnderstandingChecked: true }, students: { doyun: { participation: "분수 단위를 그림으로 설명함" } }, memories: { doyun: "분수 막대에서 단위가 바뀌는 이유를 설명함" } }, next: "lunch.open" },
        { id: "visual-more-practice", label: "비슷한 분수 문제를 하나 더 함께 풀어 본다", cost: 3, result: "3/4를 6/8로 바꾼 뒤 1/8을 더해 7/8을 만들었다. 풀이를 완전히 익혔다고 단정하지 않고 다음 활동에서 다시 살펴보기로 한다.", effect: { flags: { mathPracticeAdded: true }, class: { understanding: 2 } }, next: "lunch.open" },
      ],
    },
    "math.check-in": {
      id: "math.check-in", place: "모둠 책상", period: "수학 · 개별 확인", time: "장면 이동", background: "window-group", dayBlock: "math", cast: ["doyun", "harin", "narae"], speaker: "doyun",
      text: "저는 2/3를 2/6이라고 적었어요. 아래 숫자를 바꾸면 위 숫자도 어떻게 해야 하는지 헷갈렸어요.", inner: "오류를 빨리 고치기보다 학생이 생각한 단위를 말이나 그림으로 다시 살펴본다.",
      choices: [
        { id: "math-one-sixth", label: "분수 막대에서 1/3을 두 칸으로 나누어 2/3를 다시 표현한다", cost: 3, result: "도윤은 1/3 하나가 1/6 두 칸과 같다는 것을 보고 2/3가 4/6이라고 고친다. 이후에도 다른 예시로 이해를 확인하기로 한다.", effect: { flags: { mathSupportProvided: true, mathUnderstandingChecked: true }, students: { doyun: { participation: "분수 단위를 그림으로 다시 표현함", feeling: "막힌 부분을 함께 확인함" } }, memories: { doyun: "1/3을 1/6 두 칸으로 나누어 분수 크기를 비교함" } }, next: "lunch.open" },
        { id: "math-peer-example", label: "하린이 그림 풀이를 보여주고 도윤이 자기 말로 다시 설명한다", cost: 3, result: "하린의 그림을 본 뒤 도윤은 2/3가 4/6과 같다고 자기 말로 설명한다. 짝 설명이 도움이 되었는지 다음 문제에서도 살핀다.", effect: { flags: { mathSupportProvided: true, mathPeerHelp: true }, students: { harin: { participation: "분수 막대 풀이를 나눔" }, doyun: { participation: "친구 설명을 자기 말로 다시 표현함" } } }, next: "lunch.open" },
      ],
    },
    "math.pairs": {
      id: "math.pairs", place: "모둠 책상", period: "수학 · 짝 풀이 비교", time: "장면 이동", background: "rear-group", dayBlock: "math", cast: ["sora", "harin", "narae"], speaker: "harin",
      text: "같은 5/6인데 저는 분수 막대로, 나래는 수직선으로 설명했어요. 소라는 그림을 가리키며 듣고 있어요.", inner: "말하기 외에도 그림·기록·가리키기로 풀이에 참여할 수 있다.",
      choices: [
        { id: "math-choice-format", label: "소라가 그림·말·기록 중 편한 방식으로 풀이를 보태게 한다", cost: 2, result: "소라는 분수 막대 그림에서 2/3에 해당하는 부분을 가리키고, 하린이 표시를 기록한다. 모든 학생에게 같은 표현 방식만 요구하지 않는다.", effect: { flags: { mathSupportProvided: true, mathSoraParticipated: true }, students: { sora: { participation: "분수 막대 그림을 가리켜 풀이에 참여함", relationship: 2 }, harin: { participation: "친구의 그림 설명을 기록함" } }, memories: { sora: "수학 풀이를 그림을 가리켜 설명함" } }, next: "lunch.open" },
        { id: "math-compare", label: "두 풀이에서 공통으로 사용한 분수 단위를 찾아 정리한다", cost: 2, result: "분수 막대와 수직선 모두 같은 크기의 1/6 단위를 사용한다는 점을 확인했다. 더 빨리 푼 학생에게는 다른 풀이를 비교하는 질문을 남겼다.", effect: { flags: { mathSupportProvided: true, mathMethodsCompared: true }, class: { understanding: 3 } }, next: "lunch.open" },
      ],
    },
    "lunch.open": {
      id: "lunch.open", place: "교실과 복도", period: "점심시간 · 여러 요청과 휴식", time: "오후 12:20", background: "classroom-explore", dayBlock: "lunch", cast: ["sora", "doyun", "jiwoo", "harin"], speaker: "teacher", freeExplore: true, minutes: 50,
      text: "점심시간이 시작됐다. 학생과 나눈 약속, 오후 수업 준비, 동료의 연락이 있고 교사에게도 식사와 휴식이 필요하다.", inner: "모든 일을 이 시간에 끝낼 필요는 없다. 학생 지원과 나의 휴식, 협력을 함께 고려해 남은 시간을 사용한다.",
      exitRoutes: [{ fallback: true, id: "afternoon.open" }],
      interactions: [
        { id: "lunch-sora", label: "소라와 그림 발표 방법을 짧게 다시 확인", action: "talk", cost: 6, target: "sora", requires: { anyFlags: ["soraDrawing", "soraHeard"], notFlags: ["lunchSoraPromise"] }, text: "소라는 오후 활동에서 그림을 먼저 보여주고 말은 짧게 덧붙이고 싶다고 한다. 방과 후에 그림을 다시 살펴보기로 약속할 수도 있다.", effect: { flags: { lunchSoraPromise: true }, students: { sora: { relationship: 2, concern: "오후 활동에서 그림을 보여줄 순서 확인" } }, promises: [{ id: "promise-sora-afternoon", studentId: "sora", due: "afterschool", label: "소라와 그림 발표 방법을 다시 확인" }], conversations: { sora: "점심시간에 오후 활동의 그림 발표 방법을 이야기함" } }, memory: { sora: "점심시간에 오후 활동에서 원하는 표현 방식을 다시 말함" } },
        { id: "lunch-doyun", label: "도윤 모둠의 수학 풀이 과정을 다시 살펴보기로 약속", action: "check", cost: 6, target: "doyun", requires: { anyFlags: ["doyunSupported", "mathSupportProvided"], notFlags: ["lunchDoyunPromise"] }, text: "도윤은 다음 문제에서도 분수 막대를 써보고 싶다고 한다. 방과 후에 짧게 풀이를 다시 확인하기로 약속했다.", effect: { flags: { lunchDoyunPromise: true }, promises: [{ id: "promise-doyun-afternoon", studentId: "doyun", due: "afterschool", label: "도윤의 분수 풀이 과정을 다시 확인" }] }, memory: { doyun: "점심시간에 다음 수학 문제에서 분수 막대를 써보기로 약속함" } },
        { id: "lunch-colleague", label: "동료 교사와 오후 공동 활동의 역할을 나누기", action: "talk", cost: 8, target: "door", requires: { notFlags: ["lunchColleagueDone"] }, text: "동료 교사는 공통 안내를 맡고, 교사는 학생별 참여 방법을 살피기로 했다. 각자 맡을 부분을 정해 함께 준비한다.", effect: { flags: { lunchColleagueDone: true }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "동료와 공통 안내와 학생 지원 역할을 나눔" }], dayCollaborations: [{ label: "오후 공동 활동 안내와 학생 지원 역할 분담" }] } },
        { id: "lunch-parent-message", label: "가상의 학부모 문의를 읽고 답변 시간을 정하기", action: "review", cost: 5, target: "teacherDesk", requires: { notFlags: ["parentMessageChecked"] }, text: "가상의 메시지: ‘오늘 준비물 안내를 아이가 잘 못 들었다고 합니다. 다음 활동 준비물을 확인할 수 있을까요?’ 실제 연락처나 개인정보는 없으며, 준비물 안내를 확인한 뒤 답변할 시간을 정할 수 있다.", effect: { flags: { parentMessageChecked: true }, dayTasks: [{ id: "parent-reply", status: "deferred", note: "문의 내용을 확인했고, 확인된 준비물 안내를 방과 후에 답변하기로 함" }] }, memory: { teacher: "가상의 준비물 문의를 확인하고 답변 시간을 정함" } },
        { id: "lunch-afternoon-prep", label: "오후 활동 자료와 학생별 대안을 준비", action: "prepare", cost: 10, target: "board", requires: { notFlags: ["afternoonPrepared"] }, text: "오후 공동 활동 자료를 준비하고, 그림·말·기록 등 여러 참여 방법을 안내할 수 있도록 정리했다.", effect: { flags: { afternoonPrepared: true }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "오후 활동 자료와 여러 참여 방법을 준비함" }] }, memory: { teacher: "점심시간에 오후 활동 자료와 참여 대안을 준비함" } },
        { id: "lunch-rest", label: "잠시 식사하고 휴식하기", action: "prepare", cost: 15, target: "desk", requires: { notFlags: ["lunchRestTaken"] }, text: "잠시 식사와 휴식을 했다. 남은 일은 오후 활동과 방과 후에 다시 살펴볼 수 있다.", effect: { flags: { lunchRestTaken: true }, dayRest: true, class: { energy: 6 } } },
      ],
    },
    "afternoon.open": {
      id: "afternoon.open", place: "교실", period: "오후 1:10 · 공동 활동 준비", time: "오후 1:10", background: "classroom-main", dayBlock: "afternoon", cast: ["sora", "minjae", "harin", "doyun"], speaker: "teacher",
      textVariants: [
        { when: { flags: { mathSupportProvided: true } }, text: "오전에 풀이 확인이 필요했던 학생의 방법을 기억하며 오후 공동 활동을 준비한다. 한 가지 참여 방식만 요구하지 않도록 역할을 열어 둔다." },
        { when: { flags: { soraDrawing: true } }, text: "소라가 그림으로 먼저 생각을 보여준 오전의 경험이 있다. 오후 활동에서도 학생마다 편한 표현 방법을 안내할 수 있다." },
      ],
      text: "오후 공동 활동 준비를 시작한다. 학년 전체 안내와 학생별 참여 지원을 어떻게 나눌지 선택한다.", inner: "아침에 나눈 역할과 점심 준비가 오늘 오후 활동에 이어질 수 있다.",
      choices: [
        { id: "afternoon-shared-plan", label: "동료와 공통 안내를 맞추고 참여 방식은 학생이 고르게 한다", cost: 4, result: "공통 목표와 시간은 동료와 맞추고, 학생은 그림·말·기록 중 가능한 방식으로 참여할 수 있도록 안내했다.", effect: { flags: { afternoonCollaborative: true }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "공통 기준은 맞추고 참여 방식은 열어 둠" }], dayCollaborations: [{ label: "공통 목표와 학생 참여 방법을 함께 조율" }] }, next: "afternoon.collaborative" },
        { id: "afternoon-flex-plan", label: "준비된 자료를 중심으로 활동을 줄이고 남은 질문을 기록한다", cost: 3, result: "시간에 맞춰 활동 범위를 줄이고 학생이 남긴 질문을 다음 일과로 넘겼다. 계획을 조정해도 학습 목표를 이어갈 수 있다.", effect: { flags: { afternoonAdapted: true }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "활동 범위를 조정하고 남은 질문을 기록함" }] }, next: "afternoon.adapted" },
      ],
    },
    "afternoon.collaborative": {
      id: "afternoon.collaborative", place: "교실 앞 활동 자리", period: "오후 활동 · 역할 나누기", time: "오후 1:25", background: "presentation", dayBlock: "afternoon", cast: ["sora", "harin", "minjae", "doyun"], speaker: "harin",
      text: "동료와 맞춘 공통 안내를 듣고 학생들이 각자 그림과 짧은 설명, 기록 역할을 고른다. 모든 모둠이 같은 방식으로 발표할 필요는 없다.", inner: "하교 전에 다시 확인할 내용은 수첩에 남길 수 있다.",
      choices: [
        { id: "afternoon-check-voices", label: "발표하지 않은 학생에게도 편한 방식으로 의견을 확인한다", cost: 4, result: "하린은 관찰 메모를 보여주고, 도윤은 그림으로 설명한다. 말하지 않은 학생의 생각은 추측하지 않고 다시 물을 기회를 남긴다.", effect: { flags: { afternoonVoicesChecked: true }, students: { harin: { participation: "관찰 메모로 의견을 나눔" }, doyun: { participation: "그림으로 풀이를 설명함" } }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "말과 그림, 기록으로 참여를 확인함" }] }, next: "afterschool.open" },
        { id: "afternoon-save-questions", label: "남은 질문과 다음 확인할 일을 기록한다", cost: 2, result: "오늘 충분히 살피지 못한 질문을 다음 활동에 이어갈 수 있도록 기록했다. 지금 바로 모두 해결하지 않아도 된다.", effect: { flags: { afternoonQuestionsSaved: true }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "남은 질문을 다음 활동으로 넘김" }] }, next: "afterschool.open" },
      ],
    },
    "afternoon.adapted": {
      id: "afternoon.adapted", place: "교실", period: "오후 활동 · 계획 조정", time: "오후 1:25", background: "classroom-main", dayBlock: "afternoon", cast: ["minjae", "narae", "sora"], speaker: "teacher",
      text: "활동 범위를 줄이자 학생들이 준비된 자료를 살펴볼 시간이 생겼다. 소라는 그림으로 생각을 정리하고, 나래는 다음에 확인하고 싶은 질문을 적는다.", inner: "줄인 활동이 필요한 학습 목표를 유지하는지 간단히 살펴보자.",
      choices: [
        { id: "adapt-check-goal", label: "학생이 찾은 근거 한 가지를 확인하고 하교 준비를 시작한다", cost: 3, result: "학생들은 자료에서 근거를 하나씩 찾았다. 남은 질문은 다음 활동으로 기록하고 하교 준비를 이어간다.", effect: { flags: { adaptedGoalChecked: true }, dayTasks: [{ id: "afternoon-plan", status: "done", note: "활동 목표의 근거를 확인하고 남은 질문을 기록함" }] }, next: "afterschool.open" },
        { id: "adapt-defer", label: "오늘은 정리만 하고 나머지 활동은 다음 시간으로 넘긴다", cost: 1, result: "학생들에게 이어갈 부분을 안내하고 남은 활동을 다음 시간으로 조정했다.", effect: { flags: { adaptedActivityDeferred: true }, dayTasks: [{ id: "afternoon-plan", status: "deferred", note: "남은 활동을 다음 시간으로 조정함" }] }, next: "afterschool.open" },
      ],
    },
    "afterschool.open": {
      id: "afterschool.open", place: "교실", period: "방과 후 · 약속과 업무", time: "오후 3:00", background: "classroom-explore", dayBlock: "after-school", cast: ["sora", "doyun", "harin"], speaker: "teacher", freeExplore: true, minutes: 90,
      text: "하교 준비가 끝나고 방과 후 시간이 시작된다. 학생과 약속한 확인, 가상의 문의, 동료 협의와 내일 수업 준비가 남아 있다.", inner: "모든 업무를 오늘 끝내야 하는 것은 아니다. 약속을 이어가거나 새 시점으로 조정하고, 잠시 쉴 수도 있다.",
      exitRoutes: [{ fallback: true, id: "day.wrap" }],
      interactions: [
        { id: "after-sora-followup", label: "소라와 그림 발표 방법 약속을 확인", action: "talk", cost: 8, target: "sora", requires: { flags: { lunchSoraPromise: true }, notFlags: ["soraAfternoonFollowed"] }, text: "소라는 그림을 먼저 보여주고 한 문장만 덧붙인 방식이 편했다고 말한다. 다음 활동에서도 다시 선택할 수 있도록 약속을 확인했다.", effect: { flags: { soraAfternoonFollowed: true }, promiseAction: { action: "keep", promiseId: "promise-sora-afternoon", studentId: "sora" }, students: { sora: { feeling: "원한 방식으로 참여한 경험을 나눔", relationship: 3 } }, dayTasks: [{ id: "morning-checkin", status: "done", note: "점심에 정한 소라의 참여 방법을 방과 후에 다시 확인함" }] }, memory: { sora: "오후 활동에서 그림과 한 문장으로 참여한 경험을 교사와 돌아봄" } },
        { id: "after-sora-reschedule", label: "소라와 약속 시간을 다시 정하고 이유를 설명", action: "talk", cost: 2, target: "sora", requires: { flags: { lunchSoraPromise: true }, notFlags: ["soraAfternoonFollowed", "soraAfternoonRescheduled"] }, text: "오늘은 충분히 이야기하기 어려워 소라에게 이유를 설명하고 다음 아침 활동 뒤 다시 만나기로 정했다.", effect: { flags: { soraAfternoonRescheduled: true }, promiseAction: { action: "reschedule", promiseId: "promise-sora-afternoon", studentId: "sora" } } },
        { id: "after-doyun-followup", label: "도윤과 분수 풀이 과정 약속을 확인", action: "check", cost: 8, target: "doyun", requires: { flags: { lunchDoyunPromise: true }, notFlags: ["doyunAfternoonFollowed"] }, text: "도윤은 2/3를 4/6으로 바꾸는 그림을 다시 설명한다. 다른 문제에도 적용할 수 있는지 다음 수학 시간에 살펴보기로 한다.", effect: { flags: { doyunAfternoonFollowed: true }, promiseAction: { action: "keep", promiseId: "promise-doyun-afternoon", studentId: "doyun" }, students: { doyun: { participation: "분수 단위를 그림으로 다시 설명함", relationship: 2 } }, memories: { doyun: "방과 후에 분수 막대 풀이를 다시 설명함" } } },
        { id: "after-parent-reply", label: "가상의 학부모 문의에 확인된 준비물 안내로 답변 계획", action: "review", cost: 6, target: "teacherDesk", requires: { flags: { parentMessageChecked: true }, notFlags: ["parentReplyPlanned"] }, text: "가상의 문의에 다음 수업 준비물과 안내 방법을 답변하기로 했다. 학생이나 가정의 실제 연락처는 사용하지 않는다.", effect: { flags: { parentReplyPlanned: true }, dayTasks: [{ id: "parent-reply", status: "done", note: "확인된 준비물 안내로 답변 계획을 세움" }] }, memory: { teacher: "가상의 준비물 문의에 확인된 안내로 답변 계획을 세움" } },
        { id: "after-colleague", label: "동료와 오후 활동을 돌아보고 다음 역할을 조정", action: "talk", cost: 8, target: "door", requires: { notFlags: ["afterColleagueDone"] }, text: "동료와 오후 활동에서 잘 연결된 안내와 다음에 조정할 점을 나눴다. 학생 지원과 공통 일정의 역할을 다시 나누기로 했다.", effect: { flags: { afterColleagueDone: true }, dayCollaborations: [{ label: "오후 활동을 돌아보고 다음 역할을 조정" }] } },
        { id: "after-tomorrow-prep", label: "내일 수업 자료를 필요한 만큼 미리 준비", action: "prepare", cost: 12, target: "board", requires: { notFlags: ["tomorrowPrepared"] }, text: "내일 수업의 첫 자료를 정리하고, 확인이 더 필요한 부분은 메모로 남겼다. 오늘 모든 준비를 끝내야 하는 것은 아니다.", effect: { flags: { tomorrowPrepared: true }, dayTasks: [{ id: "tomorrow-prep", status: "done", note: "내일 수업의 첫 자료를 준비하고 남은 확인은 메모함" }] } },
        { id: "after-rest", label: "잠시 쉬고 남은 일을 내일 일정으로 조정", action: "prepare", cost: 10, target: "desk", requires: { notFlags: ["afterSchoolRest"] }, text: "오늘 이어온 일을 정리하고 잠시 쉬었다. 남은 업무는 필요한 순서를 정해 다음 근무 시간에 이어가기로 했다.", effect: { flags: { afterSchoolRest: true }, dayRest: true, class: { energy: 4 }, dayTasks: [{ id: "tomorrow-prep", status: "deferred", note: "남은 준비를 다음 근무 시간으로 조정함" }] } },
      ],
    },
    "day.wrap": {
      id: "day.wrap", place: "교실", period: "오후 4:30 · 퇴근 준비", time: "오후 4:30", background: "after-school", dayBlock: "end", cast: [], speaker: "teacher",
      text: "하루 동안 수업과 학생 지원, 동료 협력과 남겨 둔 일을 돌아본다. 모두 처리했는지보다 무엇을 우선했고 무엇을 이어갈지 정리한다.", inner: "필요한 약속은 다음 시점으로 조정할 수 있습니다. 완벽한 하루를 만드는 것이 목표는 아닙니다.",
      choices: [{ id: "finish-day", label: "오늘의 선택과 내일 이어갈 일을 기록하고 마친다", cost: 1, result: "오늘의 일과와 학생 지원, 남겨 둔 약속을 성찰 일지에 정리했다.", effect: { flags: { dayReflectionSaved: true } }, next: "journal" }],
    },
  },
};
