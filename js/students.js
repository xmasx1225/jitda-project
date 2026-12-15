export const STUDENTS = [
  { id: "sora", name: "소라", hair: "#332a25", skin: "#efc9a4", shirt: "#e2a95f", hairStyle: "bob", spriteCell: "0% 0%", portraitCell: "0% 0%", interest: "종이접기와 작은 생물", way: "생각을 그림으로 먼저 정리해요", situation: "모둠에서 자기 생각을 꺼낼 순간을 기다려요", relations: "지우와 같은 모둠, 민재와 책을 읽어요", face: "quiet", place: 29, peers: { jiwoo: 58, minjae: 49 } },
  { id: "minjae", name: "민재", hair: "#242b2c", skin: "#d99f79", shirt: "#6d91a2", hairStyle: "spiky", spriteCell: "33.33% 0%", portraitCell: "33.33% 0%", interest: "축구와 규칙 만들기", way: "말로 설명하며 생각을 다듬어요", situation: "모둠 자료 정리를 맡았어요", relations: "소라의 종이 작품을 좋아해요", face: "bright", place: 13, peers: { sora: 49, doyun: 70 } },
  { id: "jiwoo", name: "지우", hair: "#44332e", skin: "#f0c9a5", shirt: "#d27b68", hairStyle: "ponytail", spriteCell: "66.67% 0%", portraitCell: "66.67% 0%", interest: "만화와 친구들 이야기", way: "친구의 표정과 분위기를 잘 살펴요", situation: "모둠 의견이 한쪽으로 기울어지는 걸 봐요", relations: "소라와 같은 모둠, 하린과 친해요", face: "thoughtful", place: 68, peers: { sora: 58, harin: 71 } },
  { id: "harin", name: "하린", hair: "#262526", skin: "#e6b18d", shirt: "#829d67", hairStyle: "short", spriteCell: "100% 0%", portraitCell: "100% 0%", interest: "식물 관찰과 기록", way: "듣고 메모한 뒤 의견을 보태요", situation: "모둠이 놓친 관찰을 노트에 적었어요", relations: "지우와 관찰 일지를 써요", face: "warm", place: 82, peers: { jiwoo: 71, narae: 63 } },
  { id: "doyun", name: "도윤", hair: "#49362e", skin: "#edc49e", shirt: "#ba8e58", hairStyle: "round", spriteCell: "16.67% 100%", portraitCell: "0% 100%", interest: "레고와 구조물", way: "손으로 만들어 볼 때 이해가 빨라요", situation: "재료가 부족한 모둠을 살펴요", relations: "민재와 체육 시간에 같은 편이에요", face: "curious", place: 45, peers: { minjae: 70, yuchan: 74 } },
  { id: "narae", name: "나래", hair: "#292726", skin: "#dba888", shirt: "#8a7ba5", hairStyle: "long", spriteCell: "50% 100%", portraitCell: "33.33% 100%", interest: "동물 다큐와 색연필", way: "질문을 하고 다른 관점을 떠올려요", situation: "발표 내용을 어떻게 나눌지 궁금해요", relations: "하린의 기록을 꼼꼼히 읽어요", face: "curious", place: 57, peers: { harin: 63 } },
  { id: "yuchan", name: "유찬", hair: "#332820", skin: "#e8b68d", shirt: "#64938d", hairStyle: "wave", spriteCell: "83.33% 100%", portraitCell: "66.67% 100%", interest: "곤충과 운동장 탐험", way: "관심 주제에는 오래 집중해요", situation: "재료를 정리하다 설명을 놓쳤어요", relations: "도윤과 만들기 활동을 즐겨요", face: "bright", place: 91, peers: { doyun: 74 } },
];

export function makeStudentStates() {
  return Object.fromEntries(STUDENTS.map((student) => [student.id, {
    relationship: 50,
    feeling: "수업 중",
    participation: "살펴보는 중",
    concern: student.situation,
    memories: [],
    conversations: [],
    promises: [],
    unresolved: [],
    peers: { ...student.peers },
  }]));
}
