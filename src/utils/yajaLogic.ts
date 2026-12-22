import {
  ALL_DAY_NAMES,
  AnnouncementConfig,
  AppState,
  CLASS_105_DATA,
  CLASS_105_SEATING_LAYOUT,
  DAYS,
  DayPlan,
  AttendanceStatus,
  StudentPlanner,
  User,
  Weekday,
} from '../types/yaja';

export const STORAGE_KEY = 'yaja_mate_105_v15';

const memoryCache: Record<string, string> = {};

export const SafeStorage = {
  getItem(key: string): string | null {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : memoryCache[key] ?? null;
    } catch {
      return memoryCache[key] ?? null;
    }
  },
  setItem(key: string, value: string): void {
    memoryCache[key] = value;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Fallback to in-memory cache when storage is restricted
    }
  },
};

export function parseStudentId(rawId: string): {
  validFormat: boolean;
  grade?: number;
  classNum?: number;
  number?: number;
  isTargetClass?: boolean;
} {
  const clean = String(rawId || '').trim();
  if (!/^\d{5}$/.test(clean)) {
    return { validFormat: false };
  }
  const grade = parseInt(clean.substring(0, 1), 10);
  const classNum = parseInt(clean.substring(1, 3), 10);
  const number = parseInt(clean.substring(3, 5), 10);
  const isTargetClass = grade === 1 && classNum === 5;
  return {
    validFormat: true,
    grade,
    classNum,
    number,
    isTargetClass,
  };
}

export interface InferredIdentity {
  id: string;
  name: string;
  role: 'student' | 'teacher';
  grade?: number;
  classNum?: number;
  number?: number;
  classLabel: string;
  matchedRoster: boolean;
  reason: string;
}

export function inferUserFromName(rawName: string, users: User[]): InferredIdentity | null {
  const clean = String(rawName || '').trim();
  if (!clean) return null;

  const compact = clean.replace(/\s+/g, '');
  if (compact === '계동진' || compact === '계동진선생님') {
    return {
      id: 'teacher',
      name: '계동진 선생님',
      role: 'teacher',
      classLabel: '1학년 5반 담임',
      matchedRoster: true,
      reason: '1학년 5반 담임교사 명단에서 자동 인식됨',
    };
  }

  const matchedStudent = users.find(
    (u) => u.role === 'student' && u.name.replace(/\s+/g, '') === compact
  );

  if (matchedStudent) {
    const parsed = parseStudentId(matchedStudent.id);
    const grade = matchedStudent.grade ?? parsed.grade ?? 1;
    const classNum = matchedStudent.classNum ?? parsed.classNum ?? 5;
    const num = matchedStudent.number ?? parsed.number ?? parseInt(matchedStudent.id.slice(3, 5), 10);
    return {
      id: matchedStudent.id,
      name: matchedStudent.name,
      role: 'student',
      grade,
      classNum,
      number: num,
      classLabel: `${grade}학년 ${classNum}반`,
      matchedRoster: true,
      reason: `명단 일치 · ${grade}학년 ${classNum}반 ${num}번으로 자동 유추`,
    };
  }

  // New student not in the 24-student roster: infer next number in 1학년 5반 (105XX)
  const existingNumbers = users
    .filter((u) => u.role === 'student' && /^105\d{2}$/.test(u.id))
    .map((u) => parseInt(u.id.slice(3, 5), 10));
  const nextNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
  const generatedId = `105${String(nextNum).padStart(2, '0')}`;

  return {
    id: generatedId,
    name: clean,
    role: 'student',
    grade: 1,
    classNum: 5,
    number: nextNum,
    classLabel: '1학년 5반',
    matchedRoster: false,
    reason: `신규 학생 배정 · 1학년 5반 ${nextNum}번으로 학번 자동 생성`,
  };
}

export function createDefaultState(): AppState {
  const users: User[] = [
    {
      id: 'teacher',
      pw: '1234',
      role: 'teacher',
      name: '계동진 선생님',
      classLabel: '1학년 5반 담임',
    },
  ];
  const planners: Record<string, StudentPlanner> = {};
  const studyLogs: Record<string, { 국어: number; 수학: number; 영어: number; 탐구: number; 기타: number }> = {};
  const todos: Record<string, Array<{ id: string; text: string; done: boolean }>> = {};

  CLASS_105_DATA.forEach((stu) => {
    const parsed = parseStudentId(stu.id);
    users.push({
      id: stu.id,
      pw: '1234',
      role: 'student',
      name: stu.name,
      grade: parsed.grade,
      classNum: parsed.classNum,
      number: parsed.number,
      classLabel: '1학년 5반',
    });

    const daysObj = {} as Record<Weekday, DayPlan>;
    const attObj = {} as Record<Weekday, AttendanceStatus>;

    DAYS.forEach((d) => {
      const p1 = Boolean(stu.plan[d][0]);
      const p2 = Boolean(stu.plan[d][1]);
      daysObj[d] = {
        p1,
        p2,
        note: p1 || p2 ? '자기주도 학습' : '미신청',
      };
      attObj[d] = 'present';
    });

    planners[stu.id] = {
      status: 'approved',
      teacherNote: '1학년 5반 확정 야자 신청표 반영 완료',
      days: daysObj,
      dailyAttendance: attObj,
    };

    studyLogs[stu.id] = { 국어: 0, 수학: 0, 영어: 0, 탐구: 0, 기타: 0 };
    todos[stu.id] = [];
  });

  return {
    darkMode: false,
    currentUserId: null,
    activeTab: 0,
    selectedTeacherDay: '화',
    teacherFilterMode: 'all',
    announcement: {
      mode: 'chapel_normal',
      customText: '오늘 야간 자율학습(18:40~20:30) 정상 실시합니다. 면학 분위기를 유지해 주세요.',
      isCancelled: false,
    },
    draftAnnouncement: {
      mode: 'chapel_normal',
      customText: '오늘 야간 자율학습(18:40~20:30) 정상 실시합니다. 면학 분위기를 유지해 주세요.',
      isCancelled: false,
    },
    users,
    planners,
    studyLogs,
    todos,
    cancelRequests: [],
    studentNotices: {},
    seatingLayout: CLASS_105_SEATING_LAYOUT.map((row) => [...row]),
  };
}

export function ensureUserRecordsInState(draft: AppState, userId: string): AppState {
  if (!userId || userId === 'teacher') return draft;

  const nextPlanners = { ...draft.planners };
  if (!nextPlanners[userId]) {
    const daysObj = {} as Record<Weekday, DayPlan>;
    const attObj = {} as Record<Weekday, AttendanceStatus>;
    DAYS.forEach((d) => {
      daysObj[d] = { p1: false, p2: false, note: '미신청' };
      attObj[d] = 'absent';
    });
    nextPlanners[userId] = {
      status: 'approved',
      teacherNote: '신규 등록 학생 기본값',
      days: daysObj,
      dailyAttendance: attObj,
    };
  } else {
    const existing = nextPlanners[userId];
    const daysObj = { ...existing.days };
    const attObj = { ...(existing.dailyAttendance || {}) } as Record<Weekday, AttendanceStatus>;
    DAYS.forEach((d) => {
      if (!daysObj[d]) {
        daysObj[d] = { p1: false, p2: false, note: '미신청' };
      }
      if (!attObj[d]) {
        attObj[d] = 'present';
      }
    });
    nextPlanners[userId] = {
      ...existing,
      days: daysObj,
      dailyAttendance: attObj,
    };
  }

  const nextLogs = { ...draft.studyLogs };
  if (!nextLogs[userId]) {
    nextLogs[userId] = { 국어: 0, 수학: 0, 영어: 0, 탐구: 0, 기타: 0 };
  }

  const nextTodos = { ...draft.todos };
  if (!Array.isArray(nextTodos[userId])) {
    nextTodos[userId] = [{ id: `${userId}_init_1`, text: '오늘 야자 목표 계획 세우기', done: false }];
  }

  return {
    ...draft,
    planners: nextPlanners,
    studyLogs: nextLogs,
    todos: nextTodos,
  };
}

export function loadState(): AppState {
  const raw = SafeStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const init = createDefaultState();
    SafeStorage.setItem(STORAGE_KEY, JSON.stringify(init));
    return init;
  }
  try {
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    const merged: AppState = {
      ...base,
      ...parsed,
      announcement: { ...base.announcement, ...(parsed.announcement || {}) },
      draftAnnouncement: { ...base.draftAnnouncement, ...(parsed.draftAnnouncement || {}) },
      planners: { ...base.planners, ...(parsed.planners || {}) },
      studyLogs: { ...base.studyLogs, ...(parsed.studyLogs || {}) },
      todos: { ...base.todos, ...(parsed.todos || {}) },
      cancelRequests: Array.isArray(parsed.cancelRequests)
        ? parsed.cancelRequests.filter((r: any) => r.studentName !== '유준서' && !String(r.id).startsWith('req_demo'))
        : base.cancelRequests,
      studentNotices: parsed.studentNotices || {},
      seatingLayout:
        Array.isArray(parsed.seatingLayout) &&
        parsed.seatingLayout.length > 0 &&
        parsed.seatingLayout.every((row: unknown) => Array.isArray(row))
          ? parsed.seatingLayout
          : base.seatingLayout,
    };
    return merged;
  } catch {
    return createDefaultState();
  }
}

export function getEffectiveDayInfo() {
  const now = new Date();
  const realDayIdx = now.getDay();
  const isTuesday = realDayIdx === 2;
  const dayChar = realDayIdx >= 1 && realDayIdx <= 5 ? ALL_DAY_NAMES[realDayIdx] : '화';
  const weekdayKey: Weekday = DAYS.includes(dayChar as Weekday) ? (dayChar as Weekday) : '화';
  return {
    now,
    dayChar,
    weekdayKey,
    isTuesday,
    isWeekend: realDayIdx === 0 || realDayIdx === 6,
  };
}

export function getSchedulePeriodStatus(now: Date): {
  label: string;
  tone: 'neutral' | 'active' | 'meal';
} {
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins >= 440 && mins < 510) return { label: '굿모닝 창신 (07:20~08:30)', tone: 'neutral' };
  if (mins >= 510 && mins < 530) return { label: '아침 청소·경건회·조회 (08:30~08:50)', tone: 'neutral' };
  if (mins >= 530 && mins < 760) return { label: '오전 정규 수업 1~4교시 (08:50~12:40)', tone: 'neutral' };
  if (mins >= 760 && mins < 820) return { label: '중식 시간 (12:40~13:40)', tone: 'meal' };
  if (mins >= 820 && mins < 1060) return { label: '오후 수업 및 보충 (13:40~17:40)', tone: 'neutral' };
  if (mins >= 1060 && mins < 1120) return { label: '석식 시간 (17:40~18:40)', tone: 'meal' };
  if (mins >= 1120 && mins < 1170) return { label: '야자 1교시 진행 중 (18:40~19:30)', tone: 'active' };
  if (mins >= 1170 && mins < 1180) return { label: '야자 쉬는 시간 (19:30~19:40)', tone: 'meal' };
  if (mins >= 1180 && mins < 1230) return { label: '야자 2교시 진행 중 (19:40~20:30)', tone: 'active' };
  if (mins >= 1240 && mins < 1290) return { label: '2·3학년 3교시 (1학년 하교 완료)', tone: 'neutral' };
  return { label: '일과 외 시간 (야자 18:40~20:30)', tone: 'neutral' };
}

export function getResolvedAnnouncement(
  ann: AnnouncementConfig,
  dayInfo: ReturnType<typeof getEffectiveDayInfo>
): {
  text: string;
  sub: string;
  tag: string;
  tone: 'normal' | 'chapel' | 'cancelled';
} {
  if (ann.mode === 'chapel_normal') {
    if (dayInfo.isTuesday) {
      return {
        text: '[화요일 채플 안내] 오늘 화요일 채플이 정상 진행됩니다. 야간 자율학습(1·2교시) 정상으로 실시합니다.',
        sub: '화요일 채플 자동 감지 · 야자 1교시(18:40~19:30) · 야자 2교시(19:40~20:30)',
        tag: '화요일 채플 정상 · 야자 실시',
        tone: 'chapel',
      };
    }
    return {
      text: `오늘(${dayInfo.dayChar}요일) 야간 자율학습(18:40~20:30) 정상 실시합니다. 면학 분위기를 지켜주세요.`,
      sub: `${dayInfo.dayChar}요일 자동 감지 · 화요일 채플 연동 대기 중`,
      tag: `${dayInfo.dayChar}요일 야자 정상 실시`,
      tone: 'normal',
    };
  }
  if (ann.mode === 'chapel_cancelled') {
    if (dayInfo.isTuesday) {
      return {
        text: '[화요일 채플 안내] 오늘 화요일 채플이 미실시됩니다. 금일 일정 안내에 따라 야자를 미실시합니다.',
        sub: '화요일 채플 미실시 적용 · 금일 하교 및 귀가 지도 안내',
        tag: '화요일 채플 미실시 · 금일 휴무',
        tone: 'cancelled',
      };
    }
    return {
      text: `[긴급 공지] 금일(${dayInfo.dayChar}요일) 야간 자율학습은 학급 일정으로 미실시합니다.`,
      sub: '담임교사 미실시 공지 적용됨',
      tag: '금일 야자 미실시',
      tone: 'cancelled',
    };
  }
  return {
    text: ann.customText || '1학년 5반 야간 자율학습 공지사항입니다.',
    sub: `${dayInfo.isTuesday ? '화요일 자동 감지' : `${dayInfo.dayChar}요일`} · 담임교사 직접 작성 공지`,
    tag: ann.isCancelled ? '미실시 공지' : '학급 공지',
    tone: ann.isCancelled ? 'cancelled' : 'normal',
  };
}

export function computeDayAttendanceStats(
  students: User[],
  planners: Record<string, StudentPlanner>,
  dayKey: Weekday
) {
  const total = students.length;
  let overallAtt = 0;
  let p1Att = 0;
  let p2Att = 0;
  let appliedCount = 0;
  let schoolPresentCount = 0;
  let earlyCount = 0;
  let absentCount = 0;

  students.forEach((s) => {
    const pl = planners[s.id];
    if (!pl) return;
    const dp = pl.days[dayKey];
    const att = pl.dailyAttendance[dayKey];
    const isApplied = dp.p1 || dp.p2;
    if (isApplied) appliedCount++;

    if (att === 'present') {
      schoolPresentCount++;
      if (isApplied) overallAtt++;
      if (dp.p1) p1Att++;
      if (dp.p2) p2Att++;
    } else if (att === 'early') {
      schoolPresentCount++;
      earlyCount++;
      if (dp.p1) p1Att++;
    } else {
      absentCount++;
    }
  });

  const overallPct = total > 0 ? ((overallAtt / total) * 100).toFixed(1) : '0.0';
  const schoolPct = total > 0 ? ((schoolPresentCount / total) * 100).toFixed(1) : '0.0';
  const p1Pct = total > 0 ? ((p1Att / total) * 100).toFixed(1) : '0.0';
  const p2Pct = total > 0 ? ((p2Att / total) * 100).toFixed(1) : '0.0';

  return {
    total,
    appliedCount,
    overallAtt,
    p1Att,
    p2Att,
    schoolPresentCount,
    earlyCount,
    absentCount,
    overallPct,
    schoolPct,
    p1Pct,
    p2Pct,
  };
}

export function formatClockDateTime(now: Date, dayChar: string): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd} (${dayChar}) ${hh}:${mi}:${ss}`;
}

export function formatTimerSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function copyTextSafe(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}
