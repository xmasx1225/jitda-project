const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export const DAY_SCHEDULE = [
  { id: "arrival", at: 8 * 60 + 40, label: "등교 및 아침 준비" },
  { id: "morning", at: 9 * 60, label: "아침 활동" },
  { id: "science", at: 9 * 60 + 10, label: "1교시 과학" },
  { id: "recess", at: 9 * 60 + 50, label: "쉬는 시간" },
  { id: "math", at: 10 * 60 + 50, label: "2교시 수학 활동" },
  { id: "lunch", at: 12 * 60 + 20, label: "점심시간 · 학생 지원과 교사 휴식" },
  { id: "afternoon", at: 13 * 60 + 10, label: "오후 공동 활동" },
  { id: "dismissal", at: 14 * 60 + 30, label: "하교 준비" },
  { id: "after-school", at: 15 * 60, label: "방과 후 상담 및 업무" },
  { id: "end", at: 16 * 60 + 30, label: "퇴근 준비" },
];

export const DAY_TASKS = [
  { id: "morning-checkin", label: "아침에 학생 상태 확인", timing: "등교 후", flag: "morningCheckin" },
  { id: "science-materials", label: "과학 수업 재료 준비", timing: "1교시 전", flag: "materialsChecked" },
  { id: "grade-message", label: "학년 공동 활동 연락 확인", timing: "아침 준비", flag: "gradeMessageChecked" },
  { id: "math-support", label: "수학 활동에서 필요한 지원 확인", timing: "2교시", flag: "mathSupportProvided" },
  { id: "afternoon-plan", label: "오후 활동 준비 및 조정", timing: "점심시간", flag: "afternoonPrepared" },
  { id: "parent-reply", label: "가상 학부모 문의 확인 및 답변 계획", timing: "방과 후", flag: "parentMessageChecked" },
  { id: "tomorrow-prep", label: "내일 수업 준비", timing: "방과 후", flag: "tomorrowPrepared" },
];

export function createDayPlan() {
  return {
    schedule: DAY_SCHEDULE.map((item) => ({ ...item })),
    tasks: DAY_TASKS.map((item) => ({ ...item, status: "open", note: "" })),
    currentBlock: "arrival",
    restTaken: false,
    colleagueCollaborations: [],
    dailyNotes: [],
  };
}

export function updateDayTask(state, taskUpdate) {
  if (!state.dayPlan || !taskUpdate?.id) return;
  const task = state.dayPlan.tasks.find((item) => item.id === taskUpdate.id);
  if (!task) return;
  task.status = taskUpdate.status || "done";
  if (taskUpdate.note) task.note = taskUpdate.note;
  task.updatedAt = taskUpdate.time || "시각 미확인";
  if (task.status === "done") state.flags[task.flag] = true;
}

function localMinutes(time) {
  const match = String(time || "").match(/(오전|오후)\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  let hour = Number(match[2]);
  if (match[1] === "오후" && hour < 12) hour += 12;
  if (match[1] === "오전" && hour === 12) hour = 0;
  return hour * 60 + Number(match[3]);
}

export function getDayScheduleView(state) {
  const now = localMinutes(state ? (state.currentTime || "") : "") ?? ((8 * 60 + 40) + (state?.elapsedMinutes || 0));
  let active = -1;
  for (let index = 0; index < DAY_SCHEDULE.length; index += 1) {
    if (DAY_SCHEDULE[index].at <= now) active = index;
  }
  return DAY_SCHEDULE.map((item, index) => ({ ...item, status: index === active ? "진행 중" : index < active ? "지나감" : "예정" }));
}

export function renderDayNotebook(root, state, currentTime = null) {
  if (!state?.dayPlan) return;
  const now = currentTime || state.currentTime || "현재 시각";
  const schedule = getDayScheduleView({ ...state, currentTime: now });
  const next = schedule.find((item) => item.status === "예정");
  const promiseLabels = { open: "예정", kept: "확인함", rescheduled: "새 시점으로 조정", unkept: "아직 이어갈 약속", kept_with_support: "지원과 연결" };
  const promises = state.promises.length
    ? state.promises.map((promise) => `<article class="day-task-card"><div><b>${escapeHtml(promise.label)}</b><span>${escapeHtml(promise.due || "시점 미정")} · ${escapeHtml(promiseLabels[promise.status] || promiseLabels.open)}</span></div><p>${escapeHtml(promise.status === "rescheduled" ? "새로운 확인 시점을 이어서 정할 수 있습니다." : "필요하면 학생과 다시 시간을 조정할 수 있습니다.")}</p></article>`).join("")
    : `<p class="day-empty-note">현재 기록된 별도 약속은 없습니다. 학생과 약속이 생기면 여기에 표시됩니다.</p>`;
  const tasks = state.dayPlan.tasks.map((task) => `<article class="day-task-card ${task.status}"><div><b>${escapeHtml(task.label)}</b><span>${escapeHtml(task.timing)} · ${task.status === "done" ? "기록됨" : "확인할 수 있음"}</span></div>${task.note ? `<p>${escapeHtml(task.note)}</p>` : ""}</article>`).join("");
  const collabs = state.dayPlan.colleagueCollaborations.length
    ? state.dayPlan.colleagueCollaborations.map((item) => `<li>${escapeHtml(item.label)} <small>— ${escapeHtml(item.time)}</small></li>`).join("")
    : "<li>아직 동료와 나눈 협력 기록이 없습니다.</li>";
  root.innerHTML = `<div class="veil day-notebook-veil" role="dialog" aria-modal="true" aria-labelledby="dayNotebookTitle"><section class="day-notebook-panel"><header class="day-notebook-heading"><div><span>교사의 하루 · 가상 시간표</span><h2 id="dayNotebookTitle">오늘의 일과 수첩</h2></div><button type="button" class="lab-notebook-close" data-day-action="close" aria-label="수첩 닫기">×</button></header><div class="day-notebook-body"><p class="lab-notebook-intro">현재 ${escapeHtml(now)} · ${next ? `다음 예정: ${escapeHtml(next.label)}` : "오늘의 예정 일과가 마무리되었습니다."} · 시간표는 이 게임을 위한 가상 예시입니다.</p><section class="day-notebook-section"><h3>오늘의 시간표</h3><ol class="day-schedule-list">${schedule.map((item) => `<li class="${item.status === "진행 중" ? "active" : item.status === "지나감" ? "passed" : ""}"><time>${String(Math.floor(item.at / 60)).padStart(2, "0")}:${String(item.at % 60).padStart(2, "0")}</time><span>${escapeHtml(item.label)}</span><small>${item.status}</small></li>`).join("")}</ol></section><section class="day-notebook-section"><h3>할 일과 준비</h3><div class="day-task-list">${tasks}</div><small>항목은 교사의 업무량이나 전문성을 평가하지 않습니다. 필요한 일은 다음 시점으로 조정할 수 있습니다.</small></section><section class="day-notebook-section"><h3>학생과의 약속</h3><div class="day-task-list">${promises}</div></section><section class="day-notebook-section"><h3>동료와 나눈 협력</h3><ul class="journal-list">${collabs}</ul></section><section class="day-notebook-section"><h3>휴식</h3><p>${state.dayPlan.restTaken ? "오늘 잠시 쉬는 시간을 가졌습니다. 휴식도 하루를 이어가는 선택 중 하나입니다." : "오늘 기록된 휴식 행동은 없습니다. 필요한 경우 남은 일과에서 잠깐 쉴 수 있습니다."}</p></section></div><footer class="lab-notebook-footer"><span>기록은 이번 가상 플레이 안에서만 사용됩니다.</span><button type="button" data-day-action="close">교실로 돌아가기</button></footer></section></div>`;
}
