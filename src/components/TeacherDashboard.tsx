import React, { useState } from 'react';
import { ArrowLeftRight, CheckSquare, Copy, RotateCcw, Search, Send } from 'lucide-react';
import {
  AnnouncementConfig,
  AnnouncementMode,
  AttendanceStatus,
  CancelRequest,
  DAYS,
  StudentPlanner,
  User,
  Weekday,
} from '../types/yaja';
import { computeDayAttendanceStats, copyTextSafe } from '../utils/yajaLogic';

interface TeacherDashboardProps {
  activeTab: number;
  selectedDay: Weekday;
  filterMode: 'all' | 'applied';
  students: User[];
  planners: Record<string, StudentPlanner>;
  seatingLayout: string[][];
  cancelRequests: CancelRequest[];
  announcement: AnnouncementConfig;
  draftAnnouncement: AnnouncementConfig;
  onSelectDay: (day: Weekday) => void;
  onSetFilterMode: (mode: 'all' | 'applied') => void;
  onSetStudentAtt: (userId: string, status: AttendanceStatus) => void;
  onSwapSeats: (r1: number, c1: number, r2: number, c2: number) => void;
  onResetSeats: () => void;
  onSetAllPresent: () => void;
  onApproveWeeklyPlan: (userId: string) => void;
  onRejectWeeklyPlan: (userId: string) => void;
  onHandleCancelRequest: (reqId: string, decision: 'approve' | 'reject', reply: string) => void;
  onSetDraftAnnMode: (mode: AnnouncementMode) => void;
  onSetDraftAnnCustomText: (text: string) => void;
  onApplyAnnouncement: () => void;
  onRevertAnnouncement: () => void;
  onSendDirectNotice: (targetId: string | 'all', message: string) => void;
  onShowToast: (msg: string) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  activeTab,
  selectedDay,
  filterMode,
  students,
  planners,
  seatingLayout,
  cancelRequests,
  announcement,
  draftAnnouncement,
  onSelectDay,
  onSetFilterMode,
  onSetStudentAtt,
  onSwapSeats,
  onResetSeats,
  onSetAllPresent,
  onApproveWeeklyPlan,
  onRejectWeeklyPlan,
  onHandleCancelRequest,
  onSetDraftAnnMode,
  onSetDraftAnnCustomText,
  onApplyAnnouncement,
  onRevertAnnouncement,
  onSendDirectNotice,
  onShowToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [absentOnly, setAbsentOnly] = useState(false);
  const [selectedSeat, setSelectedSeat] = useState<{ row: number; col: number } | null>(null);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [directTargetId, setDirectTargetId] = useState<string>('all');
  const [directMessage, setDirectMessage] = useState<string>('');

  // Tab 0: 전체 대비 야자 출석률 & 교실 자리 배치도
  if (activeTab === 0) {
    const stats = computeDayAttendanceStats(students, planners, selectedDay);
    const pendingStudents = students.filter((s) => planners[s.id]?.status === 'pending');
    const studentById = new Map(students.map((s) => [s.id, s]));
    const assignedSeatIds = new Set(seatingLayout.flat());
    const extraStudents = students.filter((s) => !assignedSeatIds.has(s.id));

    const selectedSeatStudent =
      selectedSeat !== null
        ? studentById.get(seatingLayout[selectedSeat.row]?.[selectedSeat.col] ?? '')
        : undefined;

    const handleSeatClick = (row: number, col: number) => {
      if (!selectedSeat) {
        setSelectedSeat({ row, col });
        return;
      }
      if (selectedSeat.row === row && selectedSeat.col === col) {
        setSelectedSeat(null);
        return;
      }
      onSwapSeats(selectedSeat.row, selectedSeat.col, row, col);
      setSelectedSeat(null);
    };

    const trimmed = searchQuery.trim().toLowerCase();
    const visibleStudents = students.filter((s) => {
      if (absentOnly) {
        if (planners[s.id]?.dailyAttendance[selectedDay] !== 'absent') return false;
      } else if (filterMode === 'applied') {
        const dp = planners[s.id]?.days[selectedDay];
        if (!dp || (!dp.p1 && !dp.p2)) return false;
      }
      if (trimmed) {
        return s.id.toLowerCase().includes(trimmed) || s.name.toLowerCase().includes(trimmed);
      }
      return true;
    });

    return (
      <div className="space-y-6">
        {/* Pending Weekly Approvals */}
        {pendingStudents.length > 0 && (
          <section className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                주간 야자 신청 변경 허락 대기 ({pendingStudents.length}건)
              </h2>
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                승인 필요
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {pendingStudents.map((s) => {
                const pl = planners[s.id];
                const summary = DAYS.map((d) => {
                  const dp = pl.days[d];
                  return `${d}(${dp.p1 ? '1' : '-'}${dp.p2 ? '2' : '-'})`;
                }).join(' · ');

                return (
                  <div
                    key={s.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        <span className="font-mono-num text-xs text-slate-500 mr-1.5">{s.id}</span>
                        {s.name}
                      </div>
                      <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                        {summary}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onApproveWeeklyPlan(s.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
                      >
                        허락(승인)
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectWeeklyPlan(s.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                      >
                        반려
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Class Attendance Dashboard */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                1학년 5반 전체 학생 대비 야자 출석률
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                전체 정원 {stats.total}명 기준 · (야자 출석 인원 ÷ {stats.total}명) × 100
              </p>
            </div>

            {/* Weekday Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {DAYS.map((d) => {
                const active = selectedDay === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSelectDay(d)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {d}요일
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Column KPI Strip (Flat hairline divider grid, no nested shadow boxes) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-950/60">
            <div className="p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                오늘({selectedDay}) 학교 등교율
              </div>
              <div className="text-3xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
                {stats.schoolPct}%
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                등교 {stats.schoolPresentCount}명 / 전체 {stats.total}명
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                전체 학생 대비 야자 참여율
              </div>
              <div className="text-3xl font-bold font-mono-num text-indigo-600 dark:text-indigo-400">
                {stats.overallPct}%
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                야자 입실 {stats.overallAtt}명 / 전체 {stats.total}명
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                오늘({selectedDay}) 야자 대상 인원
              </div>
              <div className="text-3xl font-bold font-mono-num text-slate-900 dark:text-white">
                {stats.appliedCount}명
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                1교시 {stats.p1Att}명 · 2교시 {stats.p2Att}명
              </div>
            </div>

            <div className="p-5 space-y-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                현재 결석 인원
              </div>
              <div className="text-3xl font-bold font-mono-num text-red-600 dark:text-red-400">
                {stats.absentCount}명
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                조퇴 {stats.earlyCount}명 · 하단 학생별 표에서 출결 변경
              </div>
            </div>
          </div>

          {/* 1학년 5반 교실 자리 배치도 (2 · 2 · 2) */}
          <div className="pt-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  1학년 5반 교실 자리 배치도 (2 · 2 · 2)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  두 좌석을 순서대로 클릭하면 서로 자리를 바꿀 수 있습니다.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSeat(null);
                    onResetSeats();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  기본 자리 복원
                </button>
                <button
                  type="button"
                  onClick={onSetAllPresent}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  전원 등교 처리 ({students.length}명)
                </button>
              </div>
            </div>

            {selectedSeat && selectedSeatStudent && (
              <div className="px-4 py-2.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-2 text-blue-800 dark:text-blue-200 font-semibold">
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    <span className="font-mono-num">{selectedSeatStudent.id}</span>{' '}
                    {selectedSeatStudent.name} 선택됨 — 바꿀 다른 좌석을 클릭하세요.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSeat(null)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap"
                >
                  선택 취소
                </button>
              </div>
            )}

            {/* Clean Unboxed Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" aria-hidden="true" />
                등교 · 미신청 (학교 등교 완료)
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" aria-hidden="true" />
                야자 참여 (보라색 구분)
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
                조퇴
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" aria-hidden="true" />
                결석
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[680px] space-y-2.5">
                {seatingLayout.map((rowIds, rowIdx) => {
                  const renderSeat = (stuId: string, colIdx: number) => {
                    const stu = studentById.get(stuId);
                    if (!stu) {
                      return (
                        <div
                          key={`${rowIdx}_${colIdx}`}
                          className="h-[74px] rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30"
                        />
                      );
                    }
                    const isSelected =
                      selectedSeat?.row === rowIdx && selectedSeat?.col === colIdx;
                    const pl = planners[stu.id];
                    const dp = pl?.days[selectedDay];
                    const att = pl?.dailyAttendance[selectedDay] || 'present';
                    const isApplied = Boolean(dp?.p1 || dp?.p2);
                    const yajaLabel =
                      dp?.p1 && dp?.p2
                        ? '야자 1·2교시'
                        : dp?.p1
                          ? '야자 1교시'
                          : dp?.p2
                            ? '야자 2교시'
                            : '미신청';

                    let cardStyle =
                      'border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100 hover:border-emerald-500';
                    let statusText = '등교 · 미신청';
                    let statusTone = 'text-emerald-700 dark:text-emerald-300';

                    if (att === 'present' && isApplied) {
                      cardStyle =
                        'border-indigo-300 dark:border-indigo-700 bg-indigo-50/85 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 hover:border-indigo-500';
                      statusText = yajaLabel;
                      statusTone = 'text-indigo-700 dark:text-indigo-300';
                    } else if (att === 'early') {
                      cardStyle =
                        'border-amber-300 dark:border-amber-700 bg-amber-50/85 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 hover:border-amber-500';
                      statusText = isApplied ? '조퇴 (야자)' : '조퇴';
                      statusTone = 'text-amber-700 dark:text-amber-300';
                    } else if (att === 'absent') {
                      cardStyle =
                        'border-red-300 dark:border-red-800 bg-red-50/85 dark:bg-red-950/40 text-red-950 dark:text-red-100 hover:border-red-500';
                      statusText = '결석';
                      statusTone = 'text-red-700 dark:text-red-300';
                    }

                    const selectedRing = isSelected
                      ? 'ring-2 ring-blue-600 dark:ring-blue-400 border-blue-600 dark:border-blue-400'
                      : '';

                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => handleSeatClick(rowIdx, colIdx)}
                        title={
                          isSelected
                            ? `${stu.id} ${stu.name} 선택 해제`
                            : selectedSeat
                              ? `여기로 자리 바꾸기 (${stu.id} ${stu.name})`
                              : `${stu.id} ${stu.name} 선택하여 자리 바꾸기`
                        }
                        className={`w-full py-2.5 px-2 rounded-xl border transition-all text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer ${cardStyle} ${selectedRing}`}
                      >
                        <span className="text-[11px] font-mono-num opacity-75">{stu.id}</span>
                        <span className="text-sm font-bold leading-tight">{stu.name}</span>
                        <span className={`text-[11px] font-semibold mt-0.5 ${statusTone}`}>
                          {isSelected ? '이동할 자리 선택됨' : statusText}
                        </span>
                      </button>
                    );
                  };

                  return (
                    <div
                      key={rowIdx}
                      className="grid grid-cols-[1fr_1fr_24px_1fr_1fr_24px_1fr_1fr] gap-2 items-center"
                    >
                      {renderSeat(rowIds[0], 0)}
                      {renderSeat(rowIds[1], 1)}
                      <div
                        className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 text-center leading-tight select-none"
                        aria-hidden="true"
                      >
                        통
                        <br />
                        로
                      </div>
                      {renderSeat(rowIds[2], 2)}
                      {renderSeat(rowIds[3], 3)}
                      <div
                        className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 text-center leading-tight select-none"
                        aria-hidden="true"
                      >
                        통
                        <br />
                        로
                      </div>
                      {renderSeat(rowIds[4], 4)}
                      {renderSeat(rowIds[5], 5)}
                    </div>
                  );
                })}

                {extraStudents.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-slate-200 dark:border-slate-800 grid grid-cols-6 gap-2">
                    {extraStudents.map((stu) => {
                      const pl = planners[stu.id];
                      const dp = pl?.days[selectedDay];
                      const att = pl?.dailyAttendance[selectedDay] || 'present';
                      const isApplied = Boolean(dp?.p1 || dp?.p2);
                      const statusText =
                        att === 'absent'
                          ? '결석'
                          : att === 'early'
                            ? '조퇴'
                            : isApplied
                              ? '야자 참여'
                              : '등교 · 미신청';
                      return (
                        <div
                          key={stu.id}
                          className="py-2 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-center flex flex-col items-center gap-0.5"
                        >
                          <span className="text-[11px] font-mono-num text-slate-500">{stu.id}</span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {stu.name}
                          </span>
                          <span className="text-[11px] text-slate-600 dark:text-slate-400">
                            {statusText}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2 flex justify-center">
                  <div className="w-52 py-2 px-6 rounded-lg bg-slate-800 dark:bg-slate-800 text-white text-xs font-bold tracking-[0.35em] text-center select-none">
                    교 탁
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setAbsentOnly(false);
                    onSetFilterMode('all');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    !absentOnly && filterMode === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  전체 ({students.length}명)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAbsentOnly(false);
                    onSetFilterMode('applied');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    !absentOnly && filterMode === 'applied'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  야자 신청자 ({stats.appliedCount}명)
                </button>
                <button
                  type="button"
                  onClick={() => setAbsentOnly(true)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    absentOnly
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  결석자만 ({stats.absentCount}명)
                </button>
              </div>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="학번 또는 이름 검색..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
              />
            </div>
          </div>

          {/* High-Density Student Attendance Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4 font-semibold">학번</th>
                  <th className="py-2.5 px-4 font-semibold">이름</th>
                  <th className="py-2.5 px-4 font-semibold">야자 신청</th>
                  <th className="py-2.5 px-4 font-semibold text-right">출결 상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      표시할 학생이 없습니다.
                    </td>
                  </tr>
                ) : (
                  visibleStudents.map((s) => {
                    const pl = planners[s.id];
                    const dp = pl.days[selectedDay];
                    const att = pl.dailyAttendance[selectedDay];
                    const isApplied = dp.p1 || dp.p2;
                    const periodText =
                      dp.p1 && dp.p2
                        ? '야자 1·2교시'
                        : dp.p1
                          ? '야자 1교시만'
                          : dp.p2
                            ? '야자 2교시만'
                            : '미신청';

                    return (
                      <tr
                        key={s.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono-num text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {s.id}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {s.name}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${
                              isApplied
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {periodText}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onSetStudentAtt(s.id, 'present')}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                                att === 'present'
                                  ? isApplied
                                    ? 'bg-indigo-600 border-indigo-600 text-white'
                                    : 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {isApplied ? '야자참여' : '등교'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSetStudentAtt(s.id, 'early')}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                                att === 'early'
                                  ? 'bg-amber-500 border-amber-500 text-white'
                                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              조퇴
                            </button>
                            <button
                              type="button"
                              onClick={() => onSetStudentAtt(s.id, 'absent')}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                                att === 'absent'
                                  ? 'bg-red-600 border-red-600 text-white'
                                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              결석
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // Tab 1: 야자 취소 쪽지 & 화요일 채플 공지
  if (activeTab === 1) {
    const hasUnappliedChanges =
      announcement.mode !== draftAnnouncement.mode ||
      announcement.customText !== draftAnnouncement.customText ||
      announcement.isCancelled !== draftAnnouncement.isCancelled;

    const describeAnn = (a: AnnouncementConfig) => {
      if (a.mode === 'chapel_normal') return '화요일 채플 정상 진행 · 야자 정상 실시';
      if (a.mode === 'chapel_cancelled') return '화요일 채플 미실시 · 금일 야자 미실시';
      return `직접 입력 공지: ${a.customText || '(내용 없음)'}`;
    };

    return (
    <div className="space-y-6">
      {/* Cancellation Request Inbox */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              학생 야자 취소(빼기) 요청 쪽지함
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              요건을 들어주면 당일 야자 일정이 취소되고 출석률이 즉시 재계산되며 쪽지는 자동 삭제됩니다.
            </p>
          </div>
          <span className="text-xs font-semibold font-mono-num text-slate-600 dark:text-slate-300">
            대기 {cancelRequests.length}건
          </span>
        </div>

        {cancelRequests.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-500 dark:text-slate-400">
            현재 대기 중인 야자 빼기(취소) 요청이 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
            {cancelRequests.map((r) => (
              <div key={r.id} className="py-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    <span className="font-mono-num text-xs text-slate-500 mr-1.5">
                      {r.studentId}
                    </span>
                    {r.studentName}
                    <span className="text-xs font-normal text-slate-500 ml-2">
                      {r.day}요일 · {r.createdAt}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {r.scopeLabel}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300">사유: {r.reason}</p>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={replyMap[r.id] || ''}
                    onChange={(e) =>
                      setReplyMap((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    placeholder="학생에게 전달할 코멘트 (예: 확인했습니다. 조심해서 귀가하세요)"
                    className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onHandleCancelRequest(r.id, 'approve', replyMap[r.id] || '')
                    }
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
                  >
                    요건 들어주기 (허락)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onHandleCancelRequest(r.id, 'reject', replyMap[r.id] || '')
                    }
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                  >
                    거절하기
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Direct Teacher-to-Student Notification Note */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              학생에게 알림 쪽지 보내기
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              쪽지를 보내면 받는 학생의 설치된 앱·기기로 실시간 알림 배너와 알림음이 전송됩니다.
            </p>
          </div>
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
            실시간 기기 알림 연동
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!directMessage.trim()) {
              onShowToast('학생에게 보낼 쪽지 내용을 입력해 주세요.');
              return;
            }
            onSendDirectNotice(directTargetId, directMessage.trim());
            setDirectMessage('');
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={directTargetId}
              onChange={(e) => setDirectTargetId(e.target.value)}
              aria-label="쪽지 받는 학생 선택"
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            >
              <option value="all">전체 학생 ({students.length}명)</option>
              {students.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.id} {stu.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              maxLength={280}
              value={directMessage}
              onChange={(e) => setDirectMessage(e.target.value)}
              placeholder="전달할 쪽지 내용을 입력하세요 (예: 1교시 시작 전 교탁 앞으로 오세요)"
              className="sm:col-span-2 px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              알림 쪽지 보내기
            </button>
          </div>
        </form>
      </section>

      {/* 2-Step Tuesday Chapel & Announcement Manager */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              화요일 채플 연동 및 공지사항 설정
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              항목 선택 후 [공지사항에 최종 적용하기] 버튼을 눌러야 상단 배너에 게시됩니다.
            </p>
          </div>
          <span
            className={`text-xs font-semibold whitespace-nowrap ${
              hasUnappliedChanges
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {hasUnappliedChanges ? '미적용 변경사항 있음' : '상단 공지와 동일'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onSetDraftAnnMode('chapel_normal')}
            className={`px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              draftAnnouncement.mode === 'chapel_normal'
                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
            }`}
          >
            화요일 채플 실시 (정상 실시)
          </button>
          <button
            type="button"
            onClick={() => onSetDraftAnnMode('chapel_cancelled')}
            className={`px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              draftAnnouncement.mode === 'chapel_cancelled'
                ? 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
            }`}
          >
            화요일 채플 미실시 (미실시)
          </button>
          <button
            type="button"
            onClick={() => onSetDraftAnnMode('custom')}
            className={`px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              draftAnnouncement.mode === 'custom'
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
            }`}
          >
            직접 공지 작성
          </button>
        </div>

        {draftAnnouncement.mode === 'custom' && (
          <input
            type="text"
            value={draftAnnouncement.customText}
            onChange={(e) => onSetDraftAnnCustomText(e.target.value)}
            placeholder="상단 배너에 게시할 공지 문구를 입력하세요"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
          />
        )}

        <div className="py-3 px-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
          <div className="text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-white">현재 게시 중:</span>{' '}
            {describeAnn(announcement)}
          </div>
          <div className="text-blue-600 dark:text-blue-400 font-medium">
            <span className="font-semibold">적용 예정:</span> {describeAnn(draftAnnouncement)}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onApplyAnnouncement}
            className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
          >
            공지사항에 최종 적용하기
          </button>
          <button
            type="button"
            onClick={onRevertAnnouncement}
            className="inline-flex items-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            선택 되돌리기
          </button>
        </div>
      </section>
    </div>
  );
  }
};
