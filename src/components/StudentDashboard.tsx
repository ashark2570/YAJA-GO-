import React, { useState } from 'react';
import {
  Check,
  Copy,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CancelScope,
  DAYS,
  SUBJECTS,
  StudentNotice,
  StudentPlanner,
  Subject,
  TodoItem,
  User,
  Weekday,
} from '../types/yaja';
import {
  copyTextSafe,
  formatTimerSeconds,
  getEffectiveDayInfo,
} from '../utils/yajaLogic';

interface StudentDashboardProps {
  user: User;
  activeTab: number;
  planner: StudentPlanner;
  studyLogs: Record<Subject, number>;
  todos: TodoItem[];
  notice?: StudentNotice;
  timerSubject: Subject;
  timerDurationSec: number;
  timerRemainingSec: number;
  timerRunning: boolean;
  noiseOn: boolean;
  onSelectSubject: (s: Subject) => void;
  onSetPreset: (sec: number) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onToggleNoise: () => void;
  onAddTodo: (text: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  onTogglePeriod: (day: Weekday, period: 'p1' | 'p2') => void;
  onSubmitWeeklyPlan: (notes: Record<Weekday, string>) => void;
  onSubmitCancelRequest: (scope: CancelScope, reason: string) => void;
  onDismissNotice: () => void;
  onShowToast: (msg: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  activeTab,
  planner,
  studyLogs,
  todos,
  notice,
  timerSubject,
  timerDurationSec,
  timerRemainingSec,
  timerRunning,
  noiseOn,
  onSelectSubject,
  onSetPreset,
  onToggleTimer,
  onResetTimer,
  onToggleNoise,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
  onTogglePeriod,
  onSubmitWeeklyPlan,
  onSubmitCancelRequest,
  onDismissNotice,
  onShowToast,
}) => {
  const [newTodo, setNewTodo] = useState('');
  const [dayNotes, setDayNotes] = useState<Record<Weekday, string>>(() => ({
    월: planner.days['월']?.note || '',
    화: planner.days['화']?.note || '',
    수: planner.days['수']?.note || '',
    목: planner.days['목']?.note || '',
    금: planner.days['금']?.note || '',
  }));
  const [cancelScope, setCancelScope] = useState<CancelScope>('all');
  const [cancelReason, setCancelReason] = useState('');

  // Tab 0: 집중 타이머 & 공부 플래너
  if (activeTab === 0) {
    const pct = Math.max(
      0,
      Math.min(
        100,
        Math.round(((timerDurationSec - timerRemainingSec) / timerDurationSec) * 100)
      )
    );
    const doneCount = todos.filter((t) => t.done).length;

    return (
      <div className="space-y-6">
        {notice && (
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
              notice.approved
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}
          >
            <div className="space-y-1">
              <div className="font-bold">
                {notice.scopeLabel === '담임선생님 쪽지'
                  ? '계동진 담임선생님으로부터 새 쪽지가 도착했습니다'
                  : `야자 취소 요청이 ${notice.approved ? '허락' : '거절'}되었습니다`}
              </div>
              <div>
                {notice.scopeLabel} · 내용: <span className="font-semibold">{notice.reply}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissNotice}
              className="px-3 py-1.5 text-xs font-semibold rounded-md border border-current/25 hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              확인 후 닫기
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Focus Timer */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                야자 집중 타이머
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                과목과 시간을 선택하고 완료하면 과목별 누적 시간에 자동 합산됩니다.
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
              {timerSubject} 집중
            </span>
          </div>

          {/* Subject Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              과목 선택
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECTS.map((subj) => {
                const active = timerSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => onSelectSubject(subj)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {subj}{' '}
                    <span className="font-mono-num opacity-85">({studyLogs[subj] || 0}분)</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration Preset Segmented Bar */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {[
              { label: '10초 시연', sec: 10 },
              { label: '25분 뽀모도로', sec: 25 * 60 },
              { label: '50분 야자 1교시', sec: 50 * 60 },
            ].map((p) => {
              const active = timerDurationSec === p.sec;
              return (
                <button
                  key={p.sec}
                  type="button"
                  onClick={() => onSetPreset(p.sec)}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Clock Face */}
          <div className="py-8 px-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center space-y-4">
            <div className="text-5xl sm:text-6xl font-bold tracking-wider text-slate-900 dark:text-white font-mono-num">
              {formatTimerSeconds(timerRemainingSec)}
            </div>
            <div className="max-w-xs mx-auto h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Timer Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTimer}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timerRunning ? '일시정지' : '집중 시작'}
            </button>
            <button
              type="button"
              onClick={onResetTimer}
              className="inline-flex items-center gap-1.5 py-2.5 px-3.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              리셋
            </button>
            <button
              type="button"
              onClick={onToggleNoise}
              className={`inline-flex items-center gap-1.5 py-2.5 px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                noiseOn
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {noiseOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {noiseOn ? '백색소음 ON' : '백색소음 OFF'}
            </button>
          </div>
        </section>

        {/* Personal To-Do Planner */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                오늘 야자 공부 플래너
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                야자 1교시(18:40~19:30)와 2교시(19:40~20:30) 목표를 관리합니다.
              </p>
            </div>
            <span className="text-xs font-semibold font-mono-num text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
              {doneCount} / {todos.length} 완료
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTodo.trim()) {
                onShowToast('추가할 학습 목표를 입력해 주세요.');
                return;
              }
              onAddTodo(newTodo.trim());
              setNewTodo('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="예: 영어 단어 30개 암기하기"
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              추가
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {todos.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                등록된 학습 목표가 없습니다. 위 입력창에서 할 일을 추가해 보세요.
              </div>
            ) : (
              todos.map((t) => (
                <div
                  key={t.id}
                  className="py-3 flex items-center justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTodo(t.id)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        t.done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                      }`}
                    >
                      {t.done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`text-sm truncate ${
                        t.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200 font-medium'
                      }`}
                    >
                      {t.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTodo(t.id)}
                    aria-label="삭제"
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
        </div>
      </div>
    );
  }

  // Tab 1: 주간 야자 신청
  if (activeTab === 1) {
    const statusLabel =
      planner.status === 'approved'
        ? '계동진 담임선생님 승인 완료'
        : planner.status === 'pending'
          ? '선생님 허락 대기 중'
          : '반려됨 (수정 후 재요청)';

    const statusTone =
      planner.status === 'approved'
        ? 'text-emerald-600 dark:text-emerald-400'
        : planner.status === 'pending'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-red-600 dark:text-red-400';

    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              주간 야자 신청표 (월~금 야자 1·2교시)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              요일별 참여 교시를 선택한 뒤 요청 버튼을 누르면 1학년 5반 계동진 담임선생님 화면으로 전달됩니다.
            </p>
          </div>
          <span className={`text-xs font-semibold whitespace-nowrap ${statusTone}`}>
            {statusLabel}
          </span>
        </div>

        {planner.teacherNote && (
          <div className="px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">선생님 메모:</span>{' '}
            {planner.teacherNote}
          </div>
        )}

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          {DAYS.map((d) => {
            const dp = planner.days[d];
            return (
              <div
                key={d}
                className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <div className="md:col-span-2 text-sm font-bold text-slate-900 dark:text-white">
                  {d}요일
                </div>

                <div className="md:col-span-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onTogglePeriod(d, 'p1')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      dp.p1
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-600 dark:border-blue-500 text-blue-700 dark:text-blue-300'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {dp.p1 && <Check className="w-3.5 h-3.5" />}
                    1교시 (18:40~19:30)
                  </button>

                  <button
                    type="button"
                    onClick={() => onTogglePeriod(d, 'p2')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      dp.p2
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-600 dark:border-blue-500 text-blue-700 dark:text-blue-300'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {dp.p2 && <Check className="w-3.5 h-3.5" />}
                    2교시 (19:40~20:30)
                  </button>
                </div>

                <div className="md:col-span-5">
                  <input
                    type="text"
                    value={dayNotes[d] ?? ''}
                    onChange={(e) =>
                      setDayNotes((prev) => ({ ...prev, [d]: e.target.value }))
                    }
                    placeholder={`${d}요일 학습 계획 또는 불참 사유`}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSubmitWeeklyPlan(dayNotes)}
          className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
        >
          계동진 담임선생님께 주간 야자 신청 허락 요청하기
        </button>
      </section>
    );
  }

  // Tab 2: 내 학습 통계 & 보고서
  if (activeTab === 2) {
    const totalMins = SUBJECTS.reduce((acc, s) => acc + (studyLogs[s] || 0), 0);
    const maxMins = Math.max(60, totalMins);
    const reportText = [
      '[1학년 5반 야자메이트 개인 학습 보고서]',
      `학번/이름: ${user.id} ${user.name}`,
      `총 누적 자기주도 학습 시간: ${totalMins}분`,
      ...SUBJECTS.map((s) => `- ${s}: ${studyLogs[s] || 0}분`),
    ].join('\n');

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                과목별 누적 학습 시간
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                집중 타이머 완료 시 과목별 누적 시간에 자동으로 반영됩니다.
              </p>
            </div>
            <span className="text-sm font-bold font-mono-num text-blue-600 dark:text-blue-400 whitespace-nowrap">
              총 {totalMins}분
            </span>
          </div>

          <div className="space-y-4">
            {SUBJECTS.map((s) => {
              const m = studyLogs[s] || 0;
              const widthPct = Math.round((m / maxMins) * 100);
              return (
                <div key={s} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-200">{s}</span>
                    <span className="font-mono-num text-slate-900 dark:text-white">{m}분</span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              생기부·동아리 제출용 학습 요약 보고서
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              자동 생성된 보고서를 클립보드에 복사해 제출할 수 있습니다.
            </p>
          </div>

          <textarea
            rows={8}
            readOnly
            value={reportText}
            className="w-full p-3.5 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none"
          />

          <button
            type="button"
            onClick={() => {
              const ok = copyTextSafe(reportText);
              onShowToast(
                ok
                  ? '보고서 내용이 클립보드에 복사되었습니다.'
                  : '복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.'
              );
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
          >
            <Copy className="w-4 h-4" />
            학습 보고서 복사하기
          </button>
        </section>
      </div>
    );
  }

  // Tab 3: 오늘 야자 빼기 (취소 신청)
  const dayInfo = getEffectiveDayInfo();
  const todayKey = dayInfo.weekdayKey;
  const todayPlan = planner.days[todayKey];
  const todayStatusText =
    todayPlan.p1 && todayPlan.p2
      ? '1·2교시 예정'
      : todayPlan.p1
        ? '1교시 예정'
        : todayPlan.p2
          ? '2교시 예정'
          : '야자 미신청';

  const scopeOptions: Array<{ key: CancelScope; title: string; desc: string }> = [
    {
      key: 'all',
      title: '오늘 야자 전체 취소 (1·2교시 모두 빼기)',
      desc: '야자 1교시(18:40)와 2교시(19:40)를 모두 취소하고 하교합니다.',
    },
    {
      key: 'p1',
      title: '오늘 야자 1교시만 빼기 (18:40~19:30)',
      desc: '야자 1교시만 불참하고 2교시(19:40~20:30)에 참여합니다.',
    },
    {
      key: 'p2',
      title: '오늘 야자 2교시만 빼기 (19:40~20:30)',
      desc: '야자 1교시(18:40~19:30)까지 참여하고 2교시만 빼고 조퇴합니다.',
    },
  ];

  const scopeLabelMap: Record<CancelScope, string> = {
    all: '오늘 야자 전체 취소 (1·2교시 빼기)',
    p1: '오늘 야자 1교시만 빼기 (18:40~19:30)',
    p2: '오늘 야자 2교시만 빼기 (19:40~20:30)',
  };

  const quickReasons = ['병원 진료 예약', '학원 보강 수업', '가족 행사/경조사', '컨디션 난조/몸살'];

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            오늘 야자 빼기 (취소 신청)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            취소 범위를 선택하고 사유를 작성해 계동진 담임선생님께 전송하세요.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
          오늘({todayKey}요일) · {todayStatusText}
        </span>
      </div>

      {notice && (
        <div
          className={`px-4 py-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
            notice.approved
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
          }`}
        >
          <div className="text-xs space-y-1">
            <div className="font-bold">
              {notice.approved
                ? '담임선생님이 야자 빼기 요청을 허락하셨습니다.'
                : '담임선생님이 야자 빼기 요청을 거절하셨습니다.'}
            </div>
            <div>
              {notice.scopeLabel} · 답변: <span className="font-semibold">{notice.reply}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            className="px-3 py-1.5 text-xs font-semibold rounded-md border border-current/25 hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
          >
            확인 후 닫기
          </button>
        </div>
      )}

      {/* Step 1: Scope Selection */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          1. 취소 범위 선택
        </div>
        <div className="grid grid-cols-1 gap-2.5">
          {scopeOptions.map((opt) => {
            const selected = cancelScope === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCancelScope(opt.key)}
                className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-center justify-between gap-4 ${
                  selected
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {opt.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {opt.desc}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                    selected
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {selected ? '선택됨' : '선택'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Reason */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          2. 빠른 사유 선택 또는 직접 입력
        </div>
        <div className="flex flex-wrap gap-1.5">
          {quickReasons.map((r) => {
            const active = cancelReason === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setCancelReason(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
        <textarea
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="담임선생님께 전달할 구체적인 야자 취소 사유를 입력하세요."
          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
        />
      </div>

      {/* Summary & Submit */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
          <div>
            대상: <span className="font-semibold text-slate-900 dark:text-white">{user.id} {user.name}</span> ({todayKey}요일)
          </div>
          <div>
            범위: <span className="font-semibold text-blue-600 dark:text-blue-400">{scopeLabelMap[cancelScope]}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!cancelReason.trim()) {
              onShowToast('담임선생님께 전달할 야자 취소 사유를 입력해 주세요.');
              return;
            }
            onSubmitCancelRequest(cancelScope, cancelReason.trim());
            setCancelReason('');
          }}
          className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
        >
          담임선생님께 요청 보내기
        </button>
      </div>
    </section>
  );
};
