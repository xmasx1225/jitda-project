export const LAB_HYPOTHESES = [
  { id: "exclusion", label: "의도적인 배제 가능성" },
  { id: "miscommunication", label: "약속이나 의사소통 과정의 혼선 가능성" },
  { id: "repeated-pattern", label: "반복되는 관계 문제 가능성" },
  { id: "multiple-causes", label: "여러 원인이 함께 작용했을 가능성" },
  { id: "undetermined", label: "현재 정보만으로 판단하기 어려움" },
];

export const LAB_PLAN_ACTIONS = [
  { id: "participation", label: "다음 활동 참여 방법 함께 정하기", purpose: "학생이 혼자 남지 않고 참여할 방법을 마련합니다.", minutes: "수업 전" },
  { id: "separate-talk", label: "당사자와 따로 대화하기", purpose: "각자 편안한 환경에서 기억과 필요한 도움을 듣습니다.", minutes: "추가 확인" },
  { id: "consent-talk", label: "학생 동의를 확인한 뒤 함께 대화하기", purpose: "원하는 순서와 범위를 학생과 먼저 합의합니다.", minutes: "추가 확인" },
  { id: "compare-records", label: "서로 다른 진술과 미확인 내용을 나누어 기록하기", purpose: "진술 차이를 덮지 않고 출처와 확인 시점을 남깁니다.", minutes: "2분" },
  { id: "colleague-support", label: "필요한 교직원과 협력하기", purpose: "지원이 더 필요할 때 학교 안의 적절한 도움을 연결합니다.", minutes: "필요 시" },
  { id: "follow-up", label: "다음 활동에서 참여와 안전을 다시 확인하기", purpose: "대응 뒤에도 학생의 경험을 살피고 계획을 조정합니다.", minutes: "다음 시간" },
];

export function createLabCaseState(statement = "처음 접수된 이야기는 당사자의 진술이며 아직 전체 상황이 확인된 것은 아닙니다.", profile = {}) {
  return {
    statement,
    profile: structuredClone(profile),
    initialAssessment: { known: profile.initialAssessment?.known || statement, unknown: profile.initialAssessment?.unknown || "상황의 원인과 관련 인물의 기억은 아직 확인되지 않았습니다.", concern: profile.initialAssessment?.concern || "학생에게 필요한 지원과 보호를 먼저 확인합니다.", nextQuestions: profile.initialAssessment?.nextQuestions || "학생이 편안하게 말할 수 있는 환경과 필요한 지원을 확인합니다." },
    initialAssessmentAtStart: null,
    assessmentChanges: [],
    assessmentSaved: false,
    initialHypotheses: [],
    initialHypothesesCaptured: false,
    hypotheses: [],
    hypothesisNote: "",
    judgmentChanges: [],
    responsePlan: [],
    planNote: "",
    planSaved: false,
    notebookTab: "assessment",
  };
}

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const timeLabel = (item) => item.checkedAt || item.time || "시각 미확인";
const evidenceLabels = {
  "student-report": "당사자 진술", "peer-report": "다른 학생 진술", "witness-report": "목격 학생의 기억",
  "witness-fact": "목격 학생이 본 장면", "context-fact": "상황 자료", "safety-check": "안전 확인",
  "confirmed-rule": "보호 원칙", "teacher-inference": "교사의 잠정 해석", "question-reflection": "질문 방식 기록",
  "observed-dialogue": "함께 나눈 대화", "teacher-record": "교사 기록", "direct-fact": "직접 확인한 내용", "document-comparison": "가상 자료 비교",
};

function renderTabs(active) {
  const tabs = [["assessment", "초기 판단"], ["timeline", "사건 기록"], ["hypotheses", "가능성 검토"], ["plan", "대응 계획"]];
  return `<nav class="lab-notebook-tabs" aria-label="사건 수첩 항목">${tabs.map(([id, label]) => `<button type="button" data-lab-tab="${id}" class="${active === id ? "active" : ""}">${label}</button>`).join("")}</nav>`;
}

function renderAssessment(state) {
  const assessment = state.initialAssessment;
  const boxes = [["known", "지금 들은 내용", assessment.known], ["unknown", "아직 확인하지 못한 내용", assessment.unknown], ["concern", "우려와 보호 확인", assessment.concern], ["nextQuestions", "더 알아보고 싶은 점", assessment.nextQuestions]];
  return `<p class="lab-notebook-intro">처음 들은 말은 출처가 있는 진술로 기록합니다. 아직 확인되지 않은 일을 사실로 확정하지 않습니다.</p><div class="lab-field-grid">${boxes.map(([name, label, value]) => `<label class="lab-field"><span>${label}</span><textarea data-lab-field="${name}" rows="3">${escapeHtml(value)}</textarea></label>`).join("")}</div><div class="lab-panel-actions"><button type="button" class="enter-class" data-lab-case-action="save-assessment">초기 판단 기록</button><small>${state.assessmentSaved ? "초기 기록을 저장했습니다. 이후 판단은 별도 변경 기록으로 남습니다." : "나중에 수정해도 최초 기록은 비교용으로 보존됩니다."}</small></div>`;
}

function renderTimeline(state, history) {
  const items = (state.caseEvidence || []).map((item) => ({ ...item, time: timeLabel(item), label: evidenceLabels[item.type] || "기록된 내용" }));
  const questions = (history || []).filter((event) => event.type === "interaction" && event.sceneId === "case.open").map((event) => ({ type: event.infoType || "student-report", source: event.choice, text: event.result, checkedAt: event.time, label: evidenceLabels[event.infoType] || "대화 기록" }));
  const unique = [...items, ...questions].filter((item, index, all) => all.findIndex((candidate) => candidate.source === item.source && candidate.text === item.text) === index).sort((a, b) => String(a.checkedAt).localeCompare(String(b.checkedAt)));
  const markup = unique.length ? unique.map((item) => `<article class="lab-record-card"><div><b>${escapeHtml(item.label)}</b><span>${escapeHtml(item.checkedAt || "시각 미확인")} · ${escapeHtml(item.source || "출처 미기록")}</span></div><p>${escapeHtml(item.text)}</p>${item.type === "peer-report" || item.type === "witness-report" || item.type === "witness-fact" ? `<small>다른 사람의 진술·기억으로 기록했으며 객관적 사실로 확정하지 않았습니다.</small>` : ""}</article>`).join("") : `<p class="lab-empty-note">아직 확인 기록이 없습니다. 학생과 교실 공간을 살펴보면 출처와 확인 시점이 여기에 쌓입니다.</p>`;
  const soraReports = items.filter((item) => item.type === "student-report");
  const peerReports = items.filter((item) => item.type === "peer-report");
  const comparison = state.flags["heard-sora"] && state.flags["heard-peer"]
    ? `<section class="lab-report-compare"><b>기억이 다른 대목을 함께 보기</b>${[...soraReports, ...peerReports].map((item) => `<p><small>${escapeHtml(item.source)} · ${escapeHtml(item.checkedAt || "시각 미확인")}</small><br>${escapeHtml(item.text)}</p>`).join("")}<small>서로 다른 진술은 모두 남겨 둡니다. 차이만으로 한쪽의 말이나 의도를 확정하지 않습니다.</small></section>`
    : "";
  const known = state.flags["heard-sora"] ? "당사자의 이야기 확인" : "당사자 상세 이야기 미확인";
  const peer = state.flags["heard-peer"] ? "관련 학생의 이야기 확인" : "관련 학생의 이야기 미확인";
  const witness = state.flags["heard-witness"] ? "목격 범위 확인" : "목격 범위 미확인";
  const timeline = state.labCase?.profile?.timeline || ["사건 전 · 배경 정보 미확인", "사건 중 · 당사자 이야기 확인", "교사 확인 · 목격 범위와 남은 질문 비교"];
  return `<p class="lab-notebook-intro">진술은 출처별로 함께 보관합니다. 내용이 다르면 어느 쪽도 자동으로 덮어쓰지 않습니다.</p><div class="lab-timeline-strip">${timeline.map((item, index) => `${index ? "<i>→</i>" : ""}<span>${escapeHtml(item)}</span>`).join("")}</div>${comparison}<div class="lab-record-list">${markup}</div>`;
}

function renderHypotheses(state) {
  const selected = new Set(state.hypotheses || []);
  const initial = new Set(state.initialHypotheses || []);
  return `<p class="lab-notebook-intro">가능성을 여러 개 고르거나 판단을 유보할 수 있습니다. 선택은 정답이나 확률 점수가 아닙니다.</p><div class="lab-hypothesis-list">${LAB_HYPOTHESES.map((item) => `<label class="lab-check-row"><input type="checkbox" data-lab-hypothesis="${item.id}" ${selected.has(item.id) ? "checked" : ""}><span>${escapeHtml(item.label)}${initial.has(item.id) ? `<small>처음 검토한 가능성</small>` : ""}</span></label>`).join("")}</div><label class="lab-field"><span>판단 메모 · 무엇을 근거로 보거나 유보했나요?</span><textarea data-lab-field="hypothesisNote" rows="3" placeholder="확인한 내용과 아직 필요한 정보를 구분해 적어보세요.">${escapeHtml(state.hypothesisNote)}</textarea></label><div class="lab-panel-actions"><button type="button" class="enter-class" data-lab-case-action="save-hypotheses">현재 판단 저장</button><small>${state.judgmentChanges.length ? `판단 변경 ${state.judgmentChanges.length}회 기록됨` : "이후 판단을 수정하면 변화 이력을 남깁니다."}</small></div>`;
}

function renderPlan(state) {
  const selected = new Set(state.responsePlan || []);
  return `<p class="lab-notebook-intro">필요한 행동을 함께 계획하세요. 학생의 안전과 보호가 필요하다고 확인되면 시간과 관계없이 보호 절차가 우선입니다.</p><div class="lab-plan-list">${LAB_PLAN_ACTIONS.map((item) => `<label class="lab-plan-row"><input type="checkbox" data-lab-plan="${item.id}" ${selected.has(item.id) ? "checked" : ""}><span><b>${escapeHtml(item.label)}</b><small>${escapeHtml(item.purpose)}</small></span><em>${escapeHtml(item.minutes)}</em></label>`).join("")}</div><label class="lab-field"><span>계획 메모 · 다음에 확인할 사람이나 시점</span><textarea data-lab-field="planNote" rows="2" placeholder="후속 관찰 시점과 협력할 내용을 적어보세요.">${escapeHtml(state.planNote)}</textarea></label><div class="lab-panel-actions"><button type="button" class="enter-class" data-lab-case-action="save-plan">대응 계획 저장</button><small>${state.planSaved ? "계획이 기록되었습니다. 상황에 따라 다시 수정할 수 있습니다." : "아직 결론을 내리지 않아도 지원 계획부터 세울 수 있습니다."}</small></div>`;
}

export function renderLabNotebook(root, state, history = []) {
  if (!state.labCase) return;
  const active = state.labCase.notebookTab || "assessment";
  const contents = active === "timeline" ? renderTimeline(state, history)
    : active === "hypotheses" ? renderHypotheses(state.labCase)
      : active === "plan" ? renderPlan(state.labCase)
        : renderAssessment(state.labCase);
  root.innerHTML = `<div class="veil lab-notebook-veil" role="dialog" aria-modal="true" aria-labelledby="labNotebookTitle"><section class="lab-notebook-panel"><header class="lab-notebook-heading"><div><span>쉬는 시간, 엇갈린 이야기</span><h2 id="labNotebookTitle">사건 기록 수첩</h2></div><button type="button" class="lab-notebook-close" data-lab-case-action="close" aria-label="수첩 닫기">×</button></header>${renderTabs(active)}<div class="lab-notebook-body">${contents}</div><footer class="lab-notebook-footer"><span>가상 시뮬레이션 · 진술과 확인 사실을 구분해 기록합니다.</span><button type="button" data-lab-case-action="close">교실로 돌아가기</button></footer></section></div>`;
}

export function saveInitialAssessment(state, values, time = "시각 미확인") {
  const lab = state.labCase;
  if (!lab) return false;
  const next = { ...lab.initialAssessment, ...values };
  if (!lab.assessmentSaved) {
    lab.initialAssessmentAtStart = structuredClone(next);
    state.history.push({ id: `event-${state.history.length + 1}`, time, sceneId: state.sceneId, scene: "사건 기록", type: "judgment", speaker: "교사", choice: "초기 판단을 기록함", result: next.known || "초기 판단을 기록했습니다.", cost: 0 });
  } else if (JSON.stringify(lab.initialAssessment) !== JSON.stringify(next)) {
    lab.assessmentChanges.push({ time, from: structuredClone(lab.initialAssessment), to: structuredClone(next) });
    state.history.push({ id: `event-${state.history.length + 1}`, time, sceneId: state.sceneId, scene: "사건 기록", type: "judgment", speaker: "교사", choice: "초기 판단 메모 수정", result: next.known || "최초 기록을 보존하고 판단 메모를 수정했습니다.", cost: 0 });
  }
  lab.initialAssessment = next;
  lab.assessmentSaved = true;
  return true;
}

export function saveHypotheses(state, selected, note, time = "시각 미확인") {
  const lab = state.labCase;
  if (!lab) return false;
  const previous = [...(lab.hypotheses || [])];
  const next = [...new Set(selected)];
  if (!lab.assessmentSaved) saveInitialAssessment(state, lab.initialAssessment, time);
  if (!lab.initialHypothesesCaptured) {
    lab.initialHypotheses = next;
    lab.initialHypothesesCaptured = true;
  }
  if (JSON.stringify(previous) !== JSON.stringify(next)) {
    lab.judgmentChanges.push({ time, from: previous, to: next, note: String(note || "") });
    state.flags.labJudgmentRevised = lab.judgmentChanges.length > 1;
    state.history.push({ id: `event-${state.history.length + 1}`, time, sceneId: state.sceneId, scene: "사건 기록", type: "judgment", speaker: "교사", choice: previous.length ? "가능성 검토를 수정함" : "가능성을 처음 기록함", result: next.length ? `검토 중인 가능성: ${next.map((id) => LAB_HYPOTHESES.find((item) => item.id === id)?.label || id).join(" · ")}` : "현재 판단을 유보함.", cost: 0 });
  }
  lab.hypotheses = next;
  lab.hypothesisNote = String(note || "");
  return true;
}

export function saveResponsePlan(state, selected, note, time = "시각 미확인") {
  const lab = state.labCase;
  if (!lab) return false;
  const wasSaved = lab.planSaved;
  const nextPlan = [...new Set(selected)];
  const nextNote = String(note || "");
  const changed = JSON.stringify(lab.responsePlan) !== JSON.stringify(nextPlan) || lab.planNote !== nextNote;
  lab.responsePlan = nextPlan;
  lab.planNote = nextNote;
  lab.planSaved = true;
  state.flags.labPlanParticipation = lab.responsePlan.includes("participation");
  state.flags.labPlanSeparateTalk = lab.responsePlan.includes("separate-talk");
  state.flags.labPlanConsentTalk = lab.responsePlan.includes("consent-talk");
  state.flags.labPlanRecordDifferences = lab.responsePlan.includes("compare-records");
  state.flags.labPlanColleague = lab.responsePlan.includes("colleague-support");
  state.flags.labPlanFollowup = lab.responsePlan.includes("follow-up");
  if (changed || !wasSaved) state.history.push({ id: `event-${state.history.length + 1}`, time, sceneId: state.sceneId, scene: "대응 계획", type: "plan", speaker: "교사", choice: changed && wasSaved ? "대응 계획을 수정함" : "여러 행동을 조합해 대응 계획을 기록함", result: lab.responsePlan.map((id) => LAB_PLAN_ACTIONS.find((item) => item.id === id)?.label || id).join(" · ") || "계획한 행동 없음", cost: 0 });
  return true;
}
