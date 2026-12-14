const app = document.querySelector("#app");
const overlayRoot = document.querySelector("#overlayRoot");

const students = [
  { id: "sora", name: "소라", hair: "#332a25", skin: "#efc9a4", shirt: "#e2a95f", hairStyle: "bob", interest: "종이접기와 작은 생물", way: "생각을 말하기 전에 그림으로 정리하는 편", situation: "모둠 활동에서 자기 생각을 꺼낼 순간을 기다리고 있어요", relations: "지우와 같은 모둠. 민재와는 쉬는 시간에 자주 책을 읽어요", face: "quiet", place: 29 },
  { id: "minjae", name: "민재", hair: "#242b2c", skin: "#d99f79", shirt: "#6d91a2", hairStyle: "spiky", interest: "축구와 규칙 만들기", way: "말로 설명하며 생각을 다듬어요", situation: "모둠에서 자료 정리를 맡고 있어요", relations: "소라가 만든 종이 작품을 좋아해요", face: "bright", place: 13 },
  { id: "jiwoo", name: "지우", hair: "#44332e", skin: "#f0c9a5", shirt: "#d27b68", hairStyle: "ponytail", interest: "만화와 친구들 이야기", way: "친구의 표정과 분위기를 잘 살펴요", situation: "모둠 의견이 한쪽으로 기울어지는 것을 보고 있어요", relations: "소라와 같은 모둠, 하린과 친해요", face: "thoughtful", place: 68 },
  { id: "harin", name: "하린", hair: "#262526", skin: "#e6b18d", shirt: "#829d67", hairStyle: "short", interest: "식물 관찰과 기록", way: "차분히 듣고 메모한 뒤 의견을 보태요", situation: "모둠이 놓친 관찰 내용을 노트에 적어 두었어요", relations: "지우와 관찰 일지를 함께 써요", face: "warm", place: 82 },
  { id: "doyun", name: "도윤", hair: "#49362e", skin: "#edc49e", shirt: "#ba8e58", hairStyle: "round", interest: "레고와 구조물", way: "손으로 직접 만들어 볼 때 이해가 빨라요", situation: "재료가 부족한 모둠을 살피고 있어요", relations: "민재와 체육 시간에 같은 편이에요", face: "curious", place: 45 },
  { id: "narae", name: "나래", hair: "#292726", skin: "#dba888", shirt: "#8a7ba5", hairStyle: "long", interest: "동물 다큐와 색연필", way: "질문을 많이 하고 다른 관점을 떠올려요", situation: "발표할 내용을 어떻게 나눌지 궁금해해요", relations: "하린의 기록을 꼼꼼히 읽어줘요", face: "curious", place: 57 },
  { id: "yuchan", name: "유찬", hair: "#332820", skin: "#e8b68d", shirt: "#64938d", hairStyle: "wave", interest: "곤충과 운동장 탐험", way: "관심 있는 주제에는 오래 집중해요", situation: "모둠 재료를 정리하느라 설명을 놓쳤어요", relations: "도윤과 만들기 활동을 즐겨요", face: "bright", place: 91 },
];

const chapterTitles = [
  "계획대로 되지 않는 수업",
  "모둠 활동의 현실",
  "쉬는 시간",
  "디지털 교실",
  "교사의 하루",
];

const initialState = () => ({
  mode: "rehearsal",
  modeName: "수업 리허설",
  step: 0,
  phase: "choice",
  time: 38,
  participation: 48,
  understanding: 43,
  trust: 53,
  energy: 82,
  flags: {},
  history: [],
  lastReaction: null,
  activeSpeaker: "teacher",
});
let state = initialState();
let selectedMode = "rehearsal";
let pauseReturn = null;

const scenes = [
  {
    title: "1교시 · 모둠 활동",
    time: 38,
    room: "morning",
    speaker: "teacher",
    caption: "오전 9:10 · 5학년 2반",
    text: "오늘은 모둠별로 학교 화단의 작은 생태계를 그려보기로 했다. 그런데 활동을 시작한 지 얼마 지나지 않아, 몇몇 모둠의 손이 멈췄다.",
    thought: "계획한 활동을 이어가야 할까, 지금 막힌 지점을 먼저 들여다볼까.",
    choices: [
      { label: "전체를 잠깐 멈추고, 관찰 예시를 칠판에 다시 그린다", speaker: "teacher", response: "칠판 앞으로 시선이 모인다. 몇몇 아이들은 다시 연필을 들지만, 뒤쪽 모둠의 소라는 종이를 접었다 펴며 조용히 기다린다.", effects: { understanding: 12, participation: 3, time: -8, energy: -5 }, flags: { reteach: true, missedSora: true }, perspective: "함께 시작할 수 있는 공통 발판을 만들었지만, 교실을 둘러볼 틈은 잠시 줄었다.", future: "소라는 자신의 어려움을 말할 기회를 찾지 못한 채 쉬는 시간까지 기다립니다." },
      { label: "모둠 사이를 천천히 돌며, 막힌 곳부터 살펴본다", speaker: "teacher", response: "소라의 모둠에서 잠시 발걸음을 멈춘다. 소라는 그림 대신 접힌 종이 위에 작은 벌레 모양을 그리고 있었다.", effects: { trust: 10, participation: 5, time: -5, energy: -10 }, flags: { noticedSora: true, earlyCheck: true }, perspective: "한 아이의 생각에 가까이 갈 수 있었고, 다른 모둠을 살필 시간은 조금 줄었다.", future: "소라는 쉬는 시간에 먼저 말을 걸어도 괜찮겠다고 느낄 수 있습니다." },
      { label: "진행 중인 모둠에 풀이 과정을 짧게 나눠 달라고 부탁한다", speaker: "teacher", response: "민재가 먼저 손을 든다. 다른 모둠도 설명을 듣고 움직이기 시작하지만, 아직 말하지 않은 아이들의 생각은 남아 있다.", effects: { participation: 10, understanding: 7, time: -6, energy: -3 }, flags: { peerModel: true }, perspective: "학생이 서로 배우는 흐름이 생겼지만, 발표하지 않은 모둠의 사정은 더 살펴봐야 한다.", future: "소라는 친구의 풀이를 참고해 활동을 이어가지만, 자신의 생각은 아직 꺼내지 못합니다." },
    ],
  },
  {
    title: "1교시 · 달라진 모둠",
    time: 29,
    room: "sunny",
    speaker: "jiwoo",
    caption: "오전 9:19 · 모둠별 관찰 시간",
    variants: {
      noticedSora: { speaker: "sora", text: "선생님, 제가 그린 벌레도 관찰 그림에 넣어도 돼요? 아직 이름은 모르겠어요.", thought: "작은 질문이 시작됐다. 이름을 몰라도 관찰한 걸 나눌 수 있다는 걸 함께 찾아볼 수 있겠다." },
      reteach: { speaker: "harin", text: "칠판에 그려주신 걸 보니까 알겠어요. 그런데 우리 모둠은 누가 그림을 맡을지 아직 못 정했어요.", thought: "내용 이해와 모둠 안의 역할은 다른 문제일 수 있다." },
      peerModel: { speaker: "jiwoo", text: "민재가 말한 방법으로 해 봤는데요. 우리 모둠은 소라가 그린 걸 먼저 보고 싶대요.", thought: "친구의 설명이 다음 대화를 열었다. 소라의 생각도 모둠 안에서 들릴 수 있을까." },
      default: { speaker: "jiwoo", text: "선생님, 우리 모둠은 누가 그림을 맡을지 아직 못 정했어요. 말이 빠른 친구가 먼저 정해 버렸어요.", thought: "활동이 멈춘 까닭은 개념 이해만이 아닐 수 있다." },
    },
    choices: [
      { label: "역할을 정하기 전에 각자 하고 싶은 일을 한 번씩 듣는다", speaker: "teacher", response: "아이들이 잠깐 서로를 바라본다. 하린은 기록을, 도윤은 재료를 맡고 싶다고 말한다. 소라 쪽으로도 시선이 향한다.", effects: { trust: 7, participation: 8, time: -5, energy: -4 }, flags: { sharedRoles: true }, perspective: "모두의 선택을 들을 수 있지만, 역할을 정하는 데 수업 시간이 더 필요하다.", future: "오후에 소라가 자기 그림을 발표할 수 있는 자리가 생깁니다." },
      { label: "각 모둠에 역할 예시를 주고, 아이들이 직접 고르게 한다", speaker: "teacher", response: "역할 예시가 책상마다 놓인다. 아이들은 조금 수월하게 나누지만, 익숙한 역할을 다시 맡는 모둠도 있다.", effects: { understanding: 5, participation: 5, time: -2, energy: -2 }, flags: { roleCards: true }, perspective: "정하는 부담은 덜었지만, 역할이 고르게 돌아가는지 확인할 필요가 있다.", future: "모둠마다 선택한 역할은 정해졌지만, 누가 목소리를 냈는지는 차이가 남습니다." },
      { label: "말로 정하기 어려운 친구는 그림이나 메모로 먼저 표현하게 한다", speaker: "teacher", response: "소라가 접힌 종이를 펴서 그린 벌레를 보여준다. 지우는 그 옆에 관찰한 곳을 적기 시작한다.", effects: { trust: 9, participation: 7, time: -4, energy: -7 }, flags: { visualVoice: true, noticedSora: true }, perspective: "말 이외의 표현 방법을 열어 두었고, 각자의 참여 속도를 기다릴 시간이 필요해졌다.", future: "소라가 자신의 그림으로 대화를 시작한 경험이 쉬는 시간의 말에도 이어집니다." },
    ],
  },
  {
    title: "쉬는 시간 · 문 앞에서",
    time: 20,
    room: "recess",
    speaker: "sora",
    caption: "오전 9:30 · 쉬는 시간",
    variants: {
      noticedSora: { text: "선생님, 아까 제 그림을 봐주셔서 고마웠어요. 그런데 친구들 앞에서 말하려니 조금 망설여져요." },
      missedSora: { text: "선생님… 아까는 말 못 했어요. 친구들이 제가 한 게 없다고 하면 어떡하죠?" },
      visualVoice: { text: "선생님, 그림으로는 보여줄 수 있었어요. 친구들한테 말할 때는 조금 천천히 해도 될까요?" },
      default: { text: "선생님, 우리 모둠에서 제가 맡은 게 별로 없는 것 같아요. 오후 발표가 걱정돼요." },
    },
    thought: "짧은 쉬는 시간 안에 무엇을 먼저 해 볼 수 있을까. 아이가 원하는 도움도 물어봐야겠다.",
    choices: [
      { label: "먼저 이야기를 듣고, 소라가 원하는 도움을 함께 정한다", speaker: "sora", response: "소라는 자신이 관찰한 벌레를 모둠에 보여주고 싶다고 말한다. 발표를 대신해 달라는 뜻은 아니었다.", effects: { trust: 12, energy: -7, time: -4 }, flags: { soraHeard: true, agency: true }, perspective: "아이의 바람을 확인할 수 있었고, 쉬는 시간 일부를 대화에 썼다.", future: "오후 발표에서 소라는 자신의 방식으로 참여할 준비를 합니다." },
      { label: "오후에 다시 이야기하기로 약속하고, 지금은 어떤 점이 걱정인지 메모한다", speaker: "sora", response: "소라는 고개를 끄덕이고 운동장으로 간다. 약속한 시간에 다시 만날 수 있도록 메모를 남긴다.", effects: { trust: 4, energy: 1 }, flags: { talkDeferred: true, promisedCheckIn: true }, perspective: "지금의 시간을 지키면서도 다시 만나기로 약속했다. 그 약속을 기억해야 한다.", future: "오후 발표 전 약속을 기억하고 먼저 찾아가면 대화가 이어지고, 놓치면 소라는 혼자 결정을 내립니다." },
      { label: "소라에게 괜찮은지 확인한 뒤, 모둠 친구와 함께 역할을 다시 살핀다", speaker: "sora", response: "소라가 괜찮다고 한 뒤 지우와 함께 짧게 이야기를 나눈다. 지우는 소라의 관찰 그림을 보지 못했다고 말한다.", effects: { trust: 7, participation: 6, time: -3, energy: -6 }, flags: { peerConversation: true, consentAsked: true }, perspective: "당사자의 동의를 확인하고 모둠의 상황을 함께 보았다. 이후에도 소라의 생각을 직접 확인하는 과정이 필요하다.", future: "소라와 지우가 서로의 생각을 알게 되어, 오후 모둠 대화가 달라집니다." },
    ],
  },
  {
    title: "2교시 · 다시 시작한 관찰",
    time: 16,
    room: "afternoon",
    speaker: "teacher",
    caption: "오전 10:05 · 모둠 발표 준비",
    variants: {
      heardAndShared: { speaker: "sora", text: "선생님, 제가 본 벌레 그림을 발표 첫 장에 넣어도 될까요? 하린이가 관찰한 곳도 같이 적어줬어요." },
      heardAlone: { speaker: "sora", text: "제가 그림을 먼저 보여주고, 친구들이 궁금한 걸 물어보면 대답해 볼게요." },
      deferred: { speaker: "jiwoo", text: "선생님, 소라가 아직 발표 준비가 안 된 것 같아요. 아까 약속한 얘기는 나중에 해도 돼요?" },
      unnoticed: { speaker: "minjae", text: "우리 발표는 거의 다 했어요. 소라는 그림을 안 그린 것 같아서 제가 대신 설명할까요?" },
      default: { speaker: "harin", text: "모둠이 그림을 완성했는데, 누가 어떤 부분을 말할지 정하는 중이에요." },
    },
    thought: "발표를 완성하는 것과 각자 참여할 자리를 만드는 일, 둘 다 놓치고 싶지 않다.",
    choices: [
      { label: "소라가 편한 방식과 순서를 고르고, 필요한 만큼 기다린다", speaker: "teacher", response: "소라는 그림을 먼저 보여주고 한 문장으로 관찰한 점을 나눈다. 지우가 그 뒤에 관찰 장소를 덧붙인다.", effects: { trust: 8, participation: 9, time: -5, energy: -4 }, flags: { soraPresented: true, supportedAgency: true }, perspective: "아이의 참여 방식과 속도를 존중했다. 발표 시간을 조정해야 했지만 새로운 관찰이 공유됐다.", future: "발표가 끝난 뒤 한 친구가 소라의 관찰을 더 묻고, 모둠 안에 다음 대화가 이어집니다." },
      { label: "모둠 발표 시간을 줄이고, 각자 한 가지씩 맡아 나누게 한다", speaker: "teacher", response: "발표 순서를 다시 나눈다. 모든 아이가 짧게 말하지만, 아직 준비가 덜 된 아이에게는 조금 빠르게 느껴진다.", effects: { participation: 7, understanding: 4, time: -3, energy: -3 }, flags: { roundShare: true, soraPresented: true }, perspective: "참여 기회를 넓히면서 발표 시간을 조정했다. 말할 준비가 되었는지 살피는 것이 남았다.", future: "모든 학생이 한 번씩 말한 경험이 생기지만, 다음 반응에 따라 참여감은 달라집니다." },
      { label: "먼저 모둠의 결과물을 공유하고, 발표 후 소라와 따로 확인한다", speaker: "teacher", response: "발표는 계획한 시간에 마무리된다. 소라에게는 끝나고 이야기하자고 다시 약속한다.", effects: { understanding: 5, time: 2, energy: 2 }, flags: { checkAfterPresentation: true, promisedCheckIn: true }, perspective: "수업 흐름을 지켰다. 발표 후 소라와의 약속을 잊지 않고 이어가는 일이 중요하다.", future: "발표 뒤 교사가 먼저 다가가면 소라는 자신의 그림 이야기를 나눕니다. 약속을 놓치면 아쉬움이 남습니다." },
    ],
  },
  {
    title: "2교시 · 발표가 끝난 뒤",
    time: 9,
    room: "sunny",
    speaker: "jiwoo",
    caption: "오전 10:12 · 서로의 관찰을 듣는 시간",
    variants: {
      soraPresented: { speaker: "yuchan", text: "소라가 그린 벌레는 화단 돌 밑에서 본 거야? 나도 거기서 본 적 있어!" },
      notPresented: { speaker: "minjae", text: "소라가 발표할 게 별로 없어 보이는데, 제가 대신 설명해도 될까요?" },
      deferredKept: { speaker: "sora", text: "선생님, 아까 약속한 이야기 지금 해도 돼요? 제 그림도 보여드리고 싶어요." },
      deferredMissed: { speaker: "sora", text: "선생님, 약속한 얘기는 괜찮아요. 그냥 오늘은 제가 정리를 할게요." },
      default: { speaker: "jiwoo", text: "모둠에서 서로 맡은 일을 이야기하다 보니, 아직 말하지 못한 게 있는 것 같아요." },
    },
    thought: "친구의 말이 누군가를 작게 만들지는 않았는지 살피고, 당사자의 마음을 먼저 확인하자.",
    choices: [
      { label: "소라가 괜찮은지 먼저 묻고, 각자가 맡은 일을 함께 확인한다", speaker: "teacher", response: "교실이 잠시 조용해진다. 소라는 자신이 관찰한 점을 직접 말하고, 민재는 소라가 발표할 내용을 대신 정할 수 없다는 걸 알아차린다.", effects: { trust: 8, participation: 5, time: -3, energy: -5 }, flags: { repairedWithCare: true, checkedSora: true }, perspective: "당사자의 마음과 뜻을 먼저 살피고 역할을 다시 확인했다. 이후에도 안전하게 말할 수 있는 분위기를 이어가야 한다.", future: "서로의 말을 들은 경험이 다음 모둠 활동에서 역할을 나누는 데 영향을 줍니다." },
      { label: "소라의 참여를 대신 단정하지 않도록 멈추고, 다시 묻는 말을 함께 찾는다", speaker: "teacher", response: "소라가 무엇을 할 수 있는지 다른 사람이 대신 정하지 않도록 대화를 멈춘다. “소라가 직접 보여주고 싶은 것은 무엇일까?”로 말을 바꾸고, 소라의 생각을 확인한다.", effects: { trust: 7, understanding: 4, time: -3, energy: -6 }, flags: { boundarySet: true, checkedSora: true }, perspective: "학생의 참여를 대신 판단하는 말에는 분명히 선을 세우고, 당사자에게 선택권을 돌려주었다.", future: "교실에서 서로를 존중하는 기준이 또렷해지고, 학생들은 다른 말하기 방식을 연습합니다." },
      { label: "상처가 남을 표현은 먼저 멈추고, 수업 뒤 각자의 이야기를 듣는다", speaker: "teacher", response: "소라가 발표할 내용을 대신 정하지 않도록 대화를 멈춘다. 남은 발표를 마친 뒤 소라와 민재의 이야기를 각각 듣기로 약속한다.", effects: { time: 2, energy: 1, trust: -1 }, flags: { boundarySet: true, followUpNeeded: true, privateFollowUp: true }, perspective: "해가 될 수 있는 표현에는 바로 선을 세우고, 각자의 마음을 들을 시간을 수업 뒤로 정했다.", future: "수업 뒤 약속을 지키면 관계 회복의 대화가 시작됩니다. 안전한 표현의 기준도 교실에 남습니다." },
    ],
  },
  {
    title: "하교 전 · 오늘을 마치며",
    time: 4,
    room: "closing",
    speaker: "teacher",
    caption: "오후 3:20 · 교실에 남은 햇빛",
    variants: {
      repaired: { speaker: "sora", text: "오늘 제 그림을 친구들이 봐줘서 좋았어요. 다음에는 다른 것도 같이 관찰해 보고 싶어요." },
      safeNotShared: { speaker: "sora", text: "아까 제 대신 정해지지 않게 선생님이 물어봐 주셔서 고마웠어요. 그림을 보여줄지는 조금 더 생각해 볼게요." },
      followup: { speaker: "jiwoo", text: "아까 소라한테 미안하다고 말했어요. 다음 모둠에서는 역할을 먼저 같이 정하고 싶어요." },
      missedPromise: { speaker: "sora", text: "선생님, 저 먼저 가볼게요. 다음에 이야기해도 괜찮아요." },
      default: { speaker: "harin", text: "오늘 우리 모둠이 관찰한 걸 교실 게시판에 붙여도 될까요? 다음에 이어서 해보고 싶어요." },
    },
    thought: "완벽하게 마치지는 못했더라도, 내일 다시 이어갈 수 있는 작은 약속을 남길 수 있다.",
    choices: [
      { label: "오늘 서로에게 배운 점을 한 문장씩 남기고 마무리한다", speaker: "teacher", response: "아이들은 관찰한 것과 친구에게서 배운 점을 짧게 나눈다. 교실에 다음 활동의 실마리가 남는다.", effects: { participation: 5, trust: 5, time: -2, energy: -3 }, flags: { classReflection: true }, perspective: "하루의 배움을 함께 정리했다. 학생마다 기억에 남은 장면은 다를 수 있다.", future: "학급이 함께 돌아본 문장이 다음 관찰 활동의 출발점이 됩니다." },
      { label: "소라에게 먼저 다가가, 오늘의 마음을 살핀다", speaker: "teacher", response: "교사가 먼저 다가가자 소라는 오늘의 일을 자신의 속도로 들려준다. 대화는 짧지만, 다음에 다시 이야기할 길이 열린다.", effects: { trust: 8, energy: -5, time: -3 }, flags: { endCheckIn: true }, perspective: "교사가 먼저 다가가 학생의 이야기를 들었다. 짧은 대화였지만 신뢰를 잇는 시간이 되었다.", future: "소라는 다음에도 도움이 필요할 때 교사에게 먼저 말할 수 있겠다고 느낄 수 있습니다." },
      { label: "내일을 위해 모둠 역할과 관찰 자료를 다시 준비한다", speaker: "teacher", response: "관찰 자료를 더 보기 쉽게 정리하고, 모둠이 역할을 나눌 수 있는 질문을 적어둔다.", effects: { understanding: 5, energy: 3, time: 1 }, flags: { preparedTomorrow: true }, perspective: "다음 수업을 위한 준비를 했다. 오늘 마음을 확인하지 못한 학생이 있다면 내일 먼저 말을 건다.", future: "내일의 준비는 수업을 돕지만, 오늘 남은 대화가 있는지도 기억해야 합니다." },
    ],
  },
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function spriteSvg(student, expression = "calm", mini = false) {
  const eyes = expression === "bright" ? "<rect x='29' y='31' width='4' height='5' fill='#342a24'/><rect x='51' y='31' width='4' height='5' fill='#342a24'/>" : "<rect x='30' y='33' width='4' height='3' fill='#342a24'/><rect x='51' y='33' width='4' height='3' fill='#342a24'/>";
  const mouth = expression === "worried" ? "<rect x='36' y='45' width='5' height='2' fill='#935c4d'/><rect x='41' y='43' width='5' height='2' fill='#935c4d'/><rect x='46' y='45' width='4' height='2' fill='#935c4d'/>" : expression === "bright" ? "<rect x='35' y='43' width='5' height='2' fill='#935c4d'/><rect x='40' y='46' width='7' height='2' fill='#935c4d'/><rect x='47' y='43' width='5' height='2' fill='#935c4d'/>" : "<rect x='37' y='45' width='12' height='2' fill='#935c4d'/>";
  const hair = student.hairStyle === "ponytail"
    ? `<path d="M52 14h7v7h4v9h-5v-5h-6Z" fill="${student.hair}"/><path d="M21 26h3V18h4v-6h7V8h15v4h7v7h4v13h-5v-6h-5v-5H35v5h-7v7h-5v-7h-2Z" fill="${student.hair}"/>`
    : student.hairStyle === "spiky"
      ? `<path d="M20 29V18h7V8h6v7h7V6h7v10h7V11h6v8h4v12h-6v-6H29v7h-6v-3Z" fill="${student.hair}"/>`
      : student.hairStyle === "long"
        ? `<path d="M19 26h4V16h5v-6h9V6h9v4h8v6h5v10h3v28h-8V29H28v25h-8V42h-3V29h2Z" fill="${student.hair}"/>`
        : student.hairStyle === "wave"
          ? `<path d="M20 28h3V17h5v-6h8V7h13v4h6v7h4v12h-5v-6h-5v5h-5v-4h-7v5h-6v-4h-6v7h-5Z" fill="${student.hair}"/>`
          : `<path d="M20 29v-9h4v-7h7V9h16v4h8v7h4v10h-5v-6h-5v-4H34v5h-6v8h-5v-4Z" fill="${student.hair}"/>`;
  const body = `<path d="M22 64h7v-5h7v-3h10v3h8v5h7v7h4v26H15V71h7Z" fill="${student.shirt}" stroke="#483d31" stroke-width="3"/><path d="M34 58v6h5v7h3v-7h5v-6" fill="#f2e4c6"/><path d="M34 72v19h3V72m9 0v19h3V72" fill="#f2e4c6" opacity=".75"/>`;
  return `<svg viewBox="0 0 80 108" role="img" aria-label="${escapeHtml(student.name)} 학생 캐릭터">
    <rect x="17" y="101" width="11" height="3" fill="#352d25" opacity=".3"/><rect x="28" y="103" width="24" height="3" fill="#352d25" opacity=".3"/><rect x="52" y="101" width="11" height="3" fill="#352d25" opacity=".3"/>
    ${body}
    <path d="M26 22h4v-6h6v-3h9v3h6v6h5v18h-4v8h-6v5H34v-4h-6v-7h-4V27h2Z" fill="${student.skin}" stroke="#483d31" stroke-width="3"/>
    ${hair}
    ${eyes}${mouth}
    <rect x="17" y="92" width="22" height="9" fill="#5a4433"/><rect x="42" y="92" width="22" height="9" fill="#5a4433"/>
    <rect x="18" y="100" width="21" height="4" fill="#3d352c"/><rect x="43" y="100" width="21" height="4" fill="#3d352c"/>
  </svg>`;
}

function teacherSvg() {
  return `<svg viewBox="0 0 90 125" role="img" aria-label="교사 캐릭터">
    <ellipse cx="45" cy="119" rx="26" ry="4" fill="#352d25" opacity=".35"/>
    <path d="M21 75q4-11 18-13h13q14 3 17 14l5 35H16Z" fill="#526d55" stroke="#493e31" stroke-width="3"/>
    <path d="M37 63 45 75l9-12" fill="#e8ddc6"/><path d="M45 75v35" stroke="#e8ddc6" stroke-width="2"/>
    <path d="M28 34q0-21 18-21t18 21v17q0 18-18 18T28 51Z" fill="#efc9a4" stroke="#493e31" stroke-width="3"/>
    <path d="M25 36Q23 11 47 9q20 0 22 24l-8 1-4-12q-11 8-31 6l-1 12Z" fill="#382c28"/>
    <rect x="35" y="41" width="4" height="3" fill="#3d3029"/><rect x="52" y="41" width="4" height="3" fill="#3d3029"/><path d="M40 54h10" stroke="#985c4e" stroke-width="2"/>
    <rect x="20" y="109" width="22" height="8" fill="#503e30"/><rect x="48" y="109" width="22" height="8" fill="#503e30"/>
  </svg>`;
}

function modeLabel(mode) { return mode === "day" ? "교사의 하루" : mode === "lab" ? "교실 의사결정 실험실" : "수업 리허설"; }

function renderTitle() {
  state = initialState();
  app.innerHTML = `
    <section class="screen title-screen">
      <div class="title-backdrop"></div><div class="title-noise"></div>
      <div class="title-layout">
        <div class="title-topline"><div class="title-mark"><span class="seal"><span>오늘</span></span><span>가상의 교실에서 만나는 하루</span></div><button class="sound-toggle" data-action="guide">게임 안내</button></div>
        <div class="title-content">
          <div class="title-copy"><p class="title-kicker">5학년 2반 · 오늘의 기록</p><h1 class="game-title">오늘도<span class="comma">,</span><br>교실</h1><div class="title-rule">당신의 선택이 교실의 하루를 바꿉니다</div><p class="title-slogan">아이들의 말에 귀 기울이는 하루</p></div>
          <nav class="menu-board" aria-label="게임 메뉴">
            <button class="menu-choice" data-mode="rehearsal"><span>수업 리허설<span class="menu-sub">계획과 교실 사이를 걸어보기</span></span></button>
            <button class="menu-choice" data-mode="lab"><span>교실 의사결정 실험실<span class="menu-sub">한 장면을 여러 관점에서 살펴보기</span></span></button>
            <button class="menu-choice" data-mode="day"><span>교사의 하루<span class="menu-sub">아침부터 하교까지 이어지는 종합 이야기</span></span></button>
            <button class="menu-choice" data-action="guide"><span>게임 안내<span class="menu-sub">이야기와 선택에 관하여</span></span></button>
          </nav>
        </div>
        <footer class="title-footer"><span class="fiction-note"><span class="pixel-moon">✦</span>등장인물과 이야기는 모두 가상입니다. 선택은 교사의 능력을 평가하거나 실제 학생의 행동을 예측하지 않습니다.</span><span>새로운 하루를 시작할 준비가 되었나요?</span></footer>
      </div>
    </section>`;
}

function renderSelection(mode = selectedMode) {
  selectedMode = mode;
  state.mode = mode;
  state.modeName = modeLabel(mode);
  const isDecisionLab = mode === "lab";
  const intro = isDecisionLab ? "교실에서 마주치는 한 장면을 골라 대응을 실험해 봅니다." : mode === "day" ? "수업과 쉬는 시간, 하교까지 이어지는 교사의 하루를 함께 걷습니다." : "준비한 수업이 교실에서 어떻게 달라지는지 경험해 봅니다.";
  app.innerHTML = `
    <section class="screen selection-screen">
      <header class="selection-top"><button class="back-button" data-action="home">← 첫 화면</button><span class="selection-label">${escapeHtml(modeLabel(mode))}</span></header>
      <h1 class="selection-title">어떤 하루를 만나볼까요?</h1><p class="selection-desc">${escapeHtml(intro)}<br>첫 번째 이야기부터 플레이할 수 있어요.</p>
      <div class="chapter-list" role="list" aria-label="이야기 목록">${chapterTitles.map((title, index) => `<button class="chapter-item ${index === 0 ? "current" : ""}" ${index ? "disabled" : "data-action=story"} aria-label="${index + 1}장 ${escapeHtml(title)}${index ? ", 준비 중" : ""}"><span class="chapter-no">이야기 ${String(index + 1).padStart(2, "0")}</span><span class="chapter-name">${escapeHtml(title)}</span><span class="chapter-state">${index === 0 ? "지금 플레이 가능" : "다음 이야기"}</span></button>`).join("")}</div>
      <p class="mode-context">${mode === "day" ? "종합 모드에서는 이 이야기가 교사의 하루 중 첫 장으로 이어집니다." : isDecisionLab ? "첫 이야기에서 교실의 한 사건을 여러 관점으로 살펴봅니다." : "5학년 2반 · 과학 · 생태계 관찰 수업"}</p>
      <div class="story-intro">
        <div class="story-poster pixel-scene"><span class="poster-tag">첫 번째 이야기 · 1교시</span><div class="poster-copy"><b>계획대로 되지 않는 수업</b><span>교실에서 예상하지 못한 배움을 만나다</span></div></div>
        <div class="story-details"><h2>오늘은 화단을 관찰하는 날</h2><p>모둠별로 작은 생태계를 그려보려던 수업. 그런데 활동이 시작되자 몇몇 학생의 손이 멈춥니다. 계획을 이어갈지, 교실의 신호를 따라갈지 선생님의 선택을 기다리고 있어요.</p><div class="story-meta"><span>5학년 2반</span><span>약 8분</span><span>6번의 선택</span></div><button class="enter-class" data-action="cast">교실 들어가기　→</button><div class="safety-note">하나의 정답을 찾는 게임이 아닙니다. 선택마다 얻는 것과 놓치는 것이 다르고, 학생의 안전과 존엄을 지키는 일은 언제나 먼저 살핍니다.</div></div>
      </div>
      <section class="class-roster"><div class="roster-heading"><h2>오늘 함께할 5학년 2반</h2><span>같은 아이들이 여러 장면에서 다시 만나요</span></div><div class="roster-grid">${students.map((student) => `<div class="roster-person"><div class="mini-sprite">${spriteSvg(student, "calm", true)}</div><b>${student.name}</b><span>${escapeHtml(student.interest)}</span></div>`).join("")}</div></section>
    </section>`;
}

function renderCast() {
  app.innerHTML = `
    <section class="screen selection-screen">
      <header class="selection-top"><button class="back-button" data-action="selection">← 이야기 선택</button><span class="selection-label">오늘의 교실 · 5학년 2반</span></header>
      <h1 class="selection-title">아이들을 먼저 만나봅니다</h1><p class="selection-desc">한 사람의 모습은 상황마다 달라질 수 있어요. 오늘의 소개는 아이들을 이해하기 위한 작은 단서입니다.</p>
      <section class="class-roster cast-roster"><div class="roster-grid">${students.map((student) => `<article class="roster-person cast-person"><div class="mini-sprite">${spriteSvg(student, "calm", true)}</div><b>${student.name}</b><span><i>관심</i>${escapeHtml(student.interest)}<br><i>표현</i>${escapeHtml(student.way)}<br><i>지금</i>${escapeHtml(student.situation)}<br><i>관계</i>${escapeHtml(student.relations)}</span></article>`).join("")}</div></section>
      <div class="story-intro cast-note"><div class="story-poster pixel-scene"><span class="poster-tag">오전 9:10</span><div class="poster-copy"><b>5학년 2반 교실</b><span>창가 쪽 화단 그림이 칠판에 남아 있다</span></div></div><div class="story-details"><h2>수업이 곧 시작됩니다</h2><p>소라와 민재, 지우와 하린, 도윤과 나래, 유찬. 각자 다른 방식으로 생각을 나누는 아이들이 기다리고 있습니다. 어떤 선택을 하든, 그 뒤에 이어지는 하루는 한 번뿐입니다.</p><div class="safety-note">실제 학생 정보는 사용하지 않습니다. 이름과 인물, 상황은 모두 창작된 설정입니다.</div><button class="enter-class" data-action="start">수업 시작하기　→</button></div></div>
    </section>`;
}

function currentScene() {
  const base = scenes[state.step];
  if (!base) return null;
  const variants = base.variants;
  if (!variants) return base;
  let variant = null;
  if (state.step === 1) variant = state.flags.noticedSora ? variants.noticedSora : state.flags.peerModel ? variants.peerModel : state.flags.reteach ? variants.reteach : variants.default;
  if (state.step === 2) variant = state.flags.visualVoice ? variants.visualVoice : state.flags.noticedSora ? variants.noticedSora : state.flags.missedSora ? variants.missedSora : variants.default;
  if (state.step === 3) {
    if (state.flags.talkDeferred && state.flags.promisedCheckIn) variant = variants.deferred;
    else if (state.flags.soraHeard && state.flags.sharedRoles) variant = variants.heardAndShared;
    else if (state.flags.soraHeard || state.flags.peerConversation) variant = variants.heardAlone;
    else if (state.flags.talkDeferred) variant = variants.deferred;
    else if (state.flags.missedSora) variant = variants.unnoticed;
    else variant = variants.default;
  }
  if (state.step === 4) {
    if (state.flags.soraPresented) variant = variants.soraPresented;
    else if (state.flags.promisedCheckIn && state.flags.checkAfterPresentation) variant = variants.deferredKept;
    else if (state.flags.talkDeferred) variant = state.flags.promiseKept ? variants.deferredKept : variants.deferredMissed;
    else variant = variants.notPresented;
  }
  if (state.step === 5) {
    if (state.flags.privateFollowUp && state.flags.promiseKept) variant = variants.followup;
    else if (state.flags.soraPresented) variant = variants.repaired;
    else if (state.flags.boundarySet || state.flags.repairedWithCare) variant = variants.safeNotShared;
    else if (state.flags.talkDeferred && !state.flags.promiseKept) variant = variants.missedPromise;
    else variant = variants.default;
  }
  return { ...base, ...(variant || {}) };
}

function studentById(id) { return students.find((student) => student.id === id); }
function speakerName(id) { return id === "teacher" ? "나" : studentById(id)?.name || "교실"; }
function sceneMood() {
  if (state.step === 0) return "morning";
  if (state.step === 2) return "recess";
  if (state.step === 3 || state.step === 4) return state.step === 4 ? "sunny" : "afternoon";
  if (state.step === 5) return "closing";
  return scenes[state.step]?.room || "morning";
}
function roomLabel() {
  if (state.step === 2) return "쉬는 시간";
  if (state.step >= 3 && state.step < 5) return "2교시";
  if (state.step === 5) return "하교 전";
  return "1교시";
}
function roomAtmosphere() {
  if (state.participation > 66 && state.trust > 62) return "조금씩 활기를 찾는 교실";
  if (state.trust < 43) return "말을 기다리는 교실";
  if (state.understanding < 43) return "다시 살펴볼 것이 남은 교실";
  if (state.participation > 57) return "서로의 말이 오가는 교실";
  return "생각이 모이는 중";
}
function energySegments() { return Array.from({ length: 5 }, (_, i) => `<i class="${state.energy > i * 20 ? "on" : ""}"></i>`).join(""); }

function renderCharacter(student, speaker, index, total) {
  const main = speaker === student.id;
  const reacting = state.phase === "reaction" && state.lastReaction?.focus === student.id;
  const positions = total > 2 ? [student.place, (student.place + 16) % 90, (student.place + 34) % 90] : [student.place];
  const left = positions[index % positions.length];
  const expression = reacting ? (state.lastReaction.mood === "warm" ? "bright" : "worried") : main ? "worried" : student.face;
  return `<div class="character ${main || reacting ? "speaking" : ""}" style="left:${left}%;--coat:${student.shirt};z-index:${Math.round(left)}">${main ? `<span class="speaker-tag">${student.name}</span>` : ""}<span class="thought-mark" aria-hidden="true">${reacting ? "!" : ""}</span>${spriteSvg(student, expression)}</div>`;
}

function renderGame() {
  const scene = currentScene();
  if (!scene) return renderJournal();
  const shownSpeaker = state.phase === "reaction" ? state.lastReaction.speaker : scene.speaker;
  const dialogue = state.phase === "reaction" ? state.lastReaction.text : scene.text;
  const thought = state.phase === "reaction" ? state.lastReaction.thought : scene.thought;
  const actorId = shownSpeaker === "teacher" ? null : shownSpeaker;
  const focusId = state.phase === "reaction" ? state.lastReaction.focus : actorId;
  const sceneStudents = state.step === 0 ? ["minjae", "sora", "jiwoo", "harin", "doyun", "narae"] : state.step === 2 ? ["sora", "jiwoo"] : state.step === 5 ? ["sora", "harin"] : ["sora", "minjae", "jiwoo", "harin"];
  const castMarkup = sceneStudents.map((id, index) => renderCharacter(studentById(id), focusId, index, sceneStudents.length)).join("");
  const teacherIsSpeaking = state.phase === "choice" && scene.speaker === "teacher";
  const teacherMarkup = `<div class="character teacher-sprite ${teacherIsSpeaking ? "speaking" : ""}" style="left:2%;z-index:4">${teacherIsSpeaking ? `<span class="speaker-tag">선생님</span>` : ""}${teacherSvg()}</div>`;
  const choicesMarkup = state.phase === "choice" ? `<div class="choice-list">${scene.choices.map((choice, index) => `<button class="choice-button" data-choice="${index}"><span class="choice-key">${index + 1}</span>${escapeHtml(choice.label)}</button>`).join("")}</div>` : `<div class="reaction-controls"><span class="reaction-note">교실에는 선택의 여운이 남았습니다</span><button class="continue-button" data-action="advance">다음 장면으로　→</button></div>`;
  const lessonTime = state.step === 2 ? "쉬는 시간" : state.step === 5 ? "하교 종까지" : `남은 시간 ${state.time}분`;
  const clockTimes = ["오전 9:10", "오전 9:19", "오전 9:30", "오전 10:05", "오전 10:12", "오후 3:20"];
  const currentClock = clockTimes[state.step] || clockTimes[0];
  app.innerHTML = `
    <section class="screen game-screen">
      <header class="game-topbar">
        <div class="chapter-crumb"><small>${escapeHtml(state.modeName)} · 첫 번째 이야기</small><b>${escapeHtml(scene.title)}</b></div>
        <div class="hud-center" aria-label="교실의 현재 상황">
          <div class="hud-piece time-piece"><span class="hud-icon">시각</span><span>${currentClock}</span></div>
          <div class="hud-piece period-piece"><span class="hud-icon">일과</span><span>${roomLabel()}</span></div>
          <div class="hud-piece"><span class="hud-icon">남은</span><span>${lessonTime}</span></div>
          <div class="hud-piece mood-piece"><span class="hud-icon">분위기</span><span class="room-mood">${escapeHtml(roomAtmosphere())}</span></div>
          <div class="hud-piece"><span class="hud-icon">기운</span><span class="energy-meter" aria-label="교사 에너지">${energySegments()}</span></div>
        </div>
        <div class="game-actions"><button data-action="pause" aria-label="일시정지">Ⅱ</button><button data-action="pause" aria-label="메뉴">메뉴</button></div>
      </header>
      <div class="playfield">
        <section class="scene-window scene-enter" aria-label="교실 장면">
          <div class="scene-background ${sceneMood()}"></div><div class="scene-vignette"></div><div class="scene-light"></div>
          <div class="scene-caption">${escapeHtml(scene.caption)}</div><div class="classroom-clock">${currentClock.replace("오전 ", "").replace("오후 ", "")}<span class="clock-hands"></span></div>
          <div class="class-desk desk-one"></div><div class="class-desk desk-two"></div><div class="class-desk desk-three"></div><div class="room-props"></div>
          <div class="spriting-stage">${castMarkup}${teacherMarkup}</div>
          <div class="ambient-note">${state.step === 2 ? "복도에서 들려오는 아이들의 웃음" : state.step === 5 ? "창가에 길게 내려앉은 오후 햇살" : "분필 가루가 햇살 속에서 천천히 떠다닌다"}</div>
        </section>
        <section class="dialogue-shell" aria-label="대화와 선택">
          <div class="dialogue-head"><span class="dialogue-speaker">${escapeHtml(state.phase === "reaction" ? "교실의 반응" : scene.speaker === "teacher" ? "교사의 독백" : `${speakerName(scene.speaker)}의 말`)}</span><span class="speaker-kind">${state.phase === "reaction" ? `${speakerName(focusId)}의 표정이 달라졌다` : scene.speaker === "teacher" ? "속으로" : "5학년 2반"}</span><span class="dialogue-rule"></span></div>
          <div class="dialogue-body"><p class="dialogue-text">${escapeHtml(dialogue)}</p>${state.phase === "choice" && thought ? `<p class="inner-thought">${escapeHtml(thought)}</p>` : ""}</div>
          ${choicesMarkup}
        </section>
      </div>
      <footer class="game-foot"><span>이야기 ${String(state.step + 1).padStart(2, "0")} / 06　·　${escapeHtml(state.modeName)}</span><span class="key-help">선택은 정답이 아니라, 다음 장면을 여는 열쇠입니다</span></footer>
    </section>`;
}

function applyChoice(index) {
  if (state.phase !== "choice") return;
  const scene = currentScene();
  const choice = scene.choices[index];
  if (!choice) return;
  for (const [key, delta] of Object.entries(choice.effects || {})) {
    if (key in state) state[key] = Math.max(0, Math.min(100, state[key] + delta));
  }
  Object.assign(state.flags, choice.flags || {});
  if (state.flags.talkDeferred && state.step === 2) state.flags.checkAfterPresentation = false;
  const responseText = choice.response;
  const defaultFocus = state.step === 1 && !state.flags.noticedSora ? "jiwoo" : "sora";
  const focus = choice.speaker && choice.speaker !== "teacher" ? choice.speaker : defaultFocus;
  state.history.push({
    scene: scene.title,
    timeLabel: scene.caption,
    choice: choice.label,
    response: responseText,
    perspective: choice.perspective,
    future: choice.future,
    unchosen: scene.choices.filter((_, choiceIndex) => choiceIndex !== index).map((option) => option.label),
    speaker: choice.speaker || "teacher",
  });
  state.lastReaction = {
    speaker: choice.speaker || "teacher",
    focus,
    mood: (choice.effects?.trust || 0) + (choice.effects?.participation || 0) >= 0 ? "warm" : "tense",
    text: responseText,
    thought: choice.future,
  };
  state.phase = "reaction";
  renderGame();
}

function advanceScene() {
  if (state.step === 2 && state.flags.promisedCheckIn) {
    // A postponed check-in is fulfilled only when the player explicitly selects it later.
    state.flags.promiseKept = false;
  }
  if (state.step === 3 && state.flags.checkAfterPresentation) state.flags.promiseKept = true;
  if (state.step === 4 && state.flags.privateFollowUp) {
    if (state.flags.promiseKept) state.flags.repairedWithCare = true;
  }
  if (state.step >= scenes.length - 1) return renderJournal();
  state.step += 1;
  state.phase = "choice";
  state.lastReaction = null;
  renderGame();
}

function renderJournal() {
  const notable = state.history.filter((entry) => entry.perspective);
  const events = notable.map((entry) => `<article class="journal-entry"><b>${escapeHtml(entry.scene)} — 내가 고른 대응</b><p>“${escapeHtml(entry.choice)}”<br>${escapeHtml(entry.perspective)}</p></article>`).join("");
  const unseen = state.flags.missedSora && !state.flags.checkedSora ? "소라가 모둠에서 어떤 마음이었는지, 직접 확인하지 못한 채 지나갔을 수 있습니다." : state.flags.talkDeferred && !state.flags.promiseKept ? "약속한 대화를 기다렸던 소라의 입장과, 수업 흐름을 지키려 한 교사의 사정을 함께 돌아볼 수 있습니다." : "친구의 말을 듣고도 망설였던 아이가 있었는지, 발표 뒤 교실의 표정을 다시 떠올려 볼 수 있습니다.";
  const alternatives = state.history.map((entry) => entry.unchosen?.[0]).filter(Boolean).slice(0, 2);
  const reflectionQuestion = state.flags.endCheckIn ? "하루 끝에 먼저 다가간 대화를 다음 만남에서 어떻게 이어갈 수 있을까요?" : state.flags.promiseKept ? "오늘 지킨 약속은 다음 만남에서 어떻게 이어갈 수 있을까요?" : state.flags.soraPresented ? "소라의 참여 방식이 존중받은 순간은 어디였나요? 다음에는 무엇을 더 살필 수 있을까요?" : "다음 수업에서 말보다 표정이나 행동으로 먼저 보내는 신호를 어떻게 알아챌 수 있을까요?";
  app.innerHTML = `
    <section class="screen journal-screen"><article class="journal">
      <span class="journal-stamp">5학년 2반 · 하루의 기록</span><h1 class="journal-title">오늘도, 교실</h1><div class="journal-date">${escapeHtml(state.modeName)}　·　하교 뒤, 조용해진 교실에서</div>
      <p class="journal-opening">아이들이 돌아간 뒤, 책상 위에 남은 관찰 그림을 다시 펼쳐봅니다. 오늘의 교실은 계획한 대로 흘러가지는 않았지만, 몇 번의 멈춤과 대화가 다음 장면을 만들었습니다.</p>
      <section class="journal-section"><h2>오늘 경험한 장면</h2><div class="journal-timeline">${events}</div></section>
      <section class="journal-section"><h2>내가 선택한 까닭과 달라진 교실</h2><p>${state.history.slice(0, 3).map((entry) => `“${escapeHtml(entry.choice)}”라는 선택은 ${escapeHtml(entry.perspective)}`).join(" ")}</p></section>
      <section class="journal-section"><h2>미처 살펴보지 못했을지 모르는 마음</h2><p>${escapeHtml(unseen)}</p></section>
      <section class="journal-section"><h2>다른 선택을 떠올려 보기</h2><p>${alternatives.length ? `그때 “${escapeHtml(alternatives.join("” 또는 “"))}”를 골랐다면 어떤 시간이 더 필요했을까요? 선택하지 않은 길이 더 옳았다는 뜻이 아니라, 다른 필요와 부담이 있었을 수 있습니다.` : "같은 상황에서도 다른 속도와 방식으로 대화할 수 있습니다. 다음에 비슷한 순간을 만난다면 무엇을 먼저 확인하고 싶나요?"}</p></section>
      <section class="journal-section"><h2>다음 수업에 가져갈 질문</h2><p class="journal-question">“${escapeHtml(reflectionQuestion)}”</p></section>
      <div class="fiction-reminder">이 일지는 가상의 시뮬레이션에서 고른 선택을 바탕으로 작성되었습니다. 이야기 속 결과는 가능한 한 가지 흐름이며, 실제 학생의 행동을 예측하거나 교사의 판단을 평가하지 않습니다. 점수나 등급은 없습니다.</div>
      <div class="journal-actions"><button class="primary" data-action="replay">같은 이야기 다시 걷기</button><button data-action="print">일지 인쇄하기</button><button data-action="home">첫 화면으로</button></div>
    </article></section>`;
}

function showPause() {
  pauseReturn = "game";
  overlayRoot.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="pauseTitle"><div class="pause-panel"><h2 id="pauseTitle">잠시, 숨 고르기</h2><p>교실의 시간은 잠시 멈췄어요.<br>이야기는 이 자리에서 기다리고 있습니다.</p><div class="pause-buttons"><button data-action="resume">교실로 돌아가기</button><button data-action="restart">이야기 처음부터</button><button data-action="home">첫 화면으로</button></div></div></div>`;
}

function showGuide() {
  overlayRoot.innerHTML = `<div class="veil" role="dialog" aria-modal="true" aria-labelledby="guideTitle"><div class="pause-panel"><h2 id="guideTitle">이야기와 선택에 관하여</h2><p>‘오늘도, 교실’은 실제 학생이 아닌 가상의 5학년 교실에서 하루를 경험하는 이야기입니다. 선택에는 하나의 정답이 없고, 각 대응은 시간·학생의 참여·관계에 서로 다른 영향을 줍니다.</p><p>선택 뒤의 반응과 후속 장면은 앞서 만든 약속이나 관계에 따라 달라집니다. 이는 가능한 이야기의 한 갈래이지, 실제 학생의 반응을 확정하거나 교사의 전문성을 평가하는 기준이 아닙니다.</p><div class="pause-buttons"><button data-action="closeOverlay">알겠어요</button></div></div></div>`;
}

function restartStory() {
  const mode = selectedMode;
  state = initialState();
  state.mode = mode;
  state.modeName = modeLabel(mode);
  renderGame();
  overlayRoot.innerHTML = "";
}

app.addEventListener("click", (event) => {
  const modeButton = event.target.closest("[data-mode]");
  if (modeButton) {
    selectedMode = modeButton.dataset.mode;
    renderSelection(selectedMode);
    return;
  }
  const choice = event.target.closest("[data-choice]");
  if (choice) return applyChoice(Number(choice.dataset.choice));
  const control = event.target.closest("[data-action]");
  if (!control) return;
  switch (control.dataset.action) {
    case "guide": showGuide(); break;
    case "home": overlayRoot.innerHTML = ""; renderTitle(); break;
    case "story": renderCast(); break;
    case "selection": renderSelection(selectedMode); break;
    case "cast": renderCast(); break;
    case "start": restartStory(); break;
    case "pause": showPause(); break;
    case "resume": overlayRoot.innerHTML = ""; renderGame(); break;
    case "closeOverlay": overlayRoot.innerHTML = ""; break;
    case "advance": advanceScene(); break;
    case "restart": restartStory(); break;
    case "replay": restartStory(); break;
    case "print": window.print(); break;
  }
});

overlayRoot.addEventListener("click", (event) => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  switch (control.dataset.action) {
    case "resume": overlayRoot.innerHTML = ""; renderGame(); break;
    case "restart": restartStory(); break;
    case "home": overlayRoot.innerHTML = ""; renderTitle(); break;
    case "closeOverlay": overlayRoot.innerHTML = ""; break;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && overlayRoot.innerHTML) { overlayRoot.innerHTML = ""; return; }
  if (event.key === "Escape" && app.querySelector(".game-screen")) showPause();
  if (state.phase === "choice" && app.querySelector(".game-screen") && ["1", "2", "3"].includes(event.key)) applyChoice(Number(event.key) - 1);
  if (state.phase === "reaction" && event.key === "Enter" && app.querySelector(".game-screen")) advanceScene();
});

renderTitle();
