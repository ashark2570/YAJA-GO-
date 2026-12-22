export type ThemeMode = 'lavender' | 'neon' | 'pop' | 'classic';
export type Weekday = '월' | '화' | '수' | '목' | '금';
export type Subject = '국어' | '수학' | '영어' | '탐구' | '한국사' | '기타';
export type AttendanceStatus = 'present' | 'early' | 'absent';
export type TodoStatus = 'done' | 'doing' | 'todo';

export interface User {
  id: string;
  pw: string;
  role: 'student' | 'teacher';
  name: string;
  grade?: number;
  classNum?: number;
  number?: number;
  classLabel: string;
}

export interface DayPlan {
  p1: boolean;
  p2: boolean;
  note: string;
}

export interface StudentPlanner {
  status: 'approved' | 'pending' | 'rejected';
  teacherNote: string;
  days: Record<Weekday, DayPlan>;
  dailyAttendance: Record<Weekday, AttendanceStatus>;
}

export interface TodoItem {
  id: string;
  title: string;
  subject: Subject;
  minutes: number;
  status: TodoStatus;
}

export interface Flashcard {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  difficulty?: 'hard' | 'medium' | 'easy';
}

export interface CancelRequest {
  id: string;
  studentId: string;
  studentName: string;
  day: Weekday;
  scope: 'all' | 'p1' | 'p2';
  scopeLabel: string;
  reason: string;
  createdAt: string;
}

export interface StudentNotice {
  approved: boolean;
  scopeLabel: string;
  reply: string;
}

export interface AnnouncementConfig {
  mode: 'chapel_normal' | 'chapel_cancelled' | 'custom';
  customText: string;
  isCancelled: boolean;
}

export interface AppState {
  theme: ThemeMode;
  currentUserId: string | null;
  activeTab: string;
  selectedTeacherDay: Weekday;
  teacherFilterMode: 'all' | 'applied';
  forceTuesdayDemo: boolean;
  dailyGoalMinutes: number;
  streakDays: number;
  announcement: AnnouncementConfig;
  draftAnnouncement: AnnouncementConfig;
  users: User[];
  planners: Record<string, StudentPlanner>;
  studyLogs: Record<string, Record<Subject, number>>;
  weeklyStudyMinutes: Record<string, Record<'월' | '화' | '수' | '목' | '금' | '토' | '일', number>>;
  todos: Record<string, TodoItem[]>;
  flashcards: Flashcard[];
  cancelRequests: CancelRequest[];
  studentNotices: Record<string, StudentNotice>;
}

export const STORAGE_KEY = 'yaja_mate_105_redesign_v1';
export const WEEKDAYS: Weekday[] = ['월', '화', '수', '목', '금'];
export const ALL_WEEK_DAYS: ('월' | '화' | '수' | '목' | '금' | '토' | '일')[] = ['월', '화', '수', '목', '금', '토', '일'];
export const ALL_DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
export const SUBJECTS: Subject[] = ['수학', '영어', '국어', '한국사', '탐구', '기타'];

export const CLASS_105_DATA: { id: string; name: string; plan: Record<Weekday, [number, number]> }[] = [
  { id: '10501', name: '강두연', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10502', name: '김민준', plan: { 월: [1, 1], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10503', name: '김재혁', plan: { 월: [1, 1], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [1, 1] } },
  { id: '10504', name: '김준성', plan: { 월: [0, 0], 화: [1, 1], 수: [1, 0], 목: [1, 1], 금: [1, 1] } },
  { id: '10505', name: '김지석', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [1, 1], 금: [1, 1] } },
  { id: '10506', name: '김창운', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10507', name: '박건률', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10508', name: '박성현', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10509', name: '박정우', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [0, 0], 금: [1, 1] } },
  { id: '10510', name: '서민산', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10511', name: '오정후', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10512', name: '유준서', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10513', name: '윤성환', plan: { 월: [1, 1], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10514', name: '이건욱', plan: { 월: [1, 1], 화: [0, 0], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10515', name: '이재형', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10516', name: '이정후', plan: { 월: [1, 1], 화: [0, 0], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10517', name: '이지훈', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [0, 0], 금: [0, 0] } },
  { id: '10518', name: '전호영', plan: { 월: [1, 1], 화: [1, 1], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10519', name: '정명재', plan: { 월: [0, 0], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [1, 0] } },
  { id: '10520', name: '정윤우', plan: { 월: [0, 0], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [1, 1] } },
  { id: '10521', name: '조우석', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10522', name: '조현준', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [0, 0], 금: [1, 1] } },
  { id: '10523', name: '차화준', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10524', name: '추성훈', plan: { 월: [1, 1], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
];

export const DAILY_SCHEDULE_2026 = [
  { title: '굿모닝 창신', time: '07 : 20 ~ 08 : 30', note: '70분', kind: 'normal' },
  { title: '담임교사 출근 및 학생 등교', time: '08 : 30', note: '-', kind: 'normal' },
  { title: '아침 청소', time: '08 : 30 ~ 08 : 40', note: '10분', kind: 'normal' },
  { title: '교직원 회의 및 경건회 (채플)', time: '08 : 30 ~ 08 : 40', note: '10분 · 화요일 채플 연동', kind: 'normal' },
  { title: '학급 조회', time: '08 : 40 ~ 08 : 50', note: '10분', kind: 'normal' },
  { title: '1교시 수업', time: '08 : 50 ~ 09 : 40', note: '50분', kind: 'normal' },
  { title: '2교시 수업', time: '09 : 50 ~ 10 : 40', note: '50분', kind: 'normal' },
  { title: '3교시 수업', time: '10 : 50 ~ 11 : 40', note: '50분', kind: 'normal' },
  { title: '4교시 수업', time: '11 : 50 ~ 12 : 40', note: '50분', kind: 'normal' },
  { title: '중 식', time: '12 : 40 ~ 13 : 40', note: '60분', kind: 'meal' },
  { title: '5교시 수업', time: '13 : 40 ~ 14 : 30', note: '50분', kind: 'normal' },
  { title: '오후 청소', time: '14 : 30 ~ 14 : 50', note: '20분', kind: 'normal' },
  { title: '1,2,3학년 자습', time: '14 : 50 ~ 15 : 00', note: '10분', kind: 'normal' },
  { title: '6교시 수업', time: '15 : 00 ~ 15 : 45', note: '45분', kind: 'normal' },
  { title: '7교시 수업', time: '15 : 55 ~ 16 : 40', note: '45분', kind: 'normal' },
  { title: '보충 수업', time: '16 : 50 ~ 17 : 40', note: '50분', kind: 'normal' },
  { title: '석 식', time: '17 : 40 ~ 18 : 40', note: '60분', kind: 'meal' },
  { title: '1교시 자기주도 학습 (전학년)', time: '18 : 40 ~ 19 : 30', note: '50분 · 야자 1교시', kind: 'yaja' },
  { title: '야자 쉬는 시간', time: '19 : 30 ~ 19 : 40', note: '10분', kind: 'normal' },
  { title: '2교시 자기주도 학습 (전학년)', time: '19 : 40 ~ 20 : 30', note: '50분 · 야자 2교시', kind: 'yaja' },
  { title: '3교시 자기주도 학습 (2,3학년)', time: '20 : 40 ~ 21 : 30', note: '50분 · 1학년 하교', kind: 'normal' },
] as const;

export const DEFAULT_FLASHCARDS: Flashcard[] = [
  {
    id: 'fc_1',
    word: 'resilient',
    phonetic: '/rɪˈzɪliənt/',
    meaning: '회복력 있는, 탄력 있는, 어려움을 금방 극복하는',
    example: 'She remained resilient even after facing setbacks in the mock exam.',
  },
  {
    id: 'fc_2',
    word: 'coherent',
    phonetic: '/koʊˈhɪrənt/',
    meaning: '일관성 있는, 논리 정연한',
    example: 'Write a coherent essay with clear topic sentences.',
  },
  {
    id: 'fc_3',
    word: 'ubiquitous',
    phonetic: '/juːˈbɪkwɪtəs/',
    meaning: '어디에나 있는, 아주 흔한',
    example: 'Smartphones have become ubiquitous in modern classrooms.',
  },
  {
    id: 'fc_4',
    word: 'diligent',
    phonetic: '/ˈdɪlɪdʒənt/',
    meaning: '부지런한, 성실한, 꼼꼼한',
    example: 'Diligent evening study builds steady academic confidence.',
  },
  {
    id: 'fc_5',
    word: 'ephemeral',
    phonetic: '/ɪˈfemərəl/',
    meaning: '수명이 짧은, 일시적인, 덧없는',
    example: 'Fame on social media is often ephemeral.',
  },
  {
    id: 'fc_6',
    word: 'pragmatic',
    phonetic: '/præɡˈmætɪk/',
    meaning: '실용적인, 현실적인',
    example: 'He took a pragmatic approach to balancing club work and study.',
  },
];

export function parseStudentId(rawId: string) {
  const clean = String(rawId || '').trim();
  if (!/^\d{5}$/.test(clean)) {
    return { validFormat: false as const };
  }
  const grade = parseInt(clean.substring(0, 2), 10);
  const classNum = parseInt(clean.substring(2, 3), 10);
  const number = parseInt(clean.substring(3, 5), 10);
  return {
    validFormat: true as const,
    grade,
    classNum,
    number,
    isTargetClass: grade === 1 && classNum === 5,
  };
}

export function createDefaultState(): AppState {
  const users: User[] = [
    { id: 'teacher', pw: '1234', role: 'teacher', name: '계동진 선생님', classLabel: '1학년 5반 담임' },
  ];
  const planners: Record<string, StudentPlanner> = {};
  const studyLogs: Record<string, Record<Subject, number>> = {};
  const weeklyStudyMinutes: Record<string, Record<'월' | '화' | '수' | '목' | '금' | '토' | '일', number>> = {};
  const todos: Record<string, TodoItem[]> = {};

  CLASS_105_DATA.forEach((stu) => {
    const parsed = parseStudentId(stu.id);
    users.push({
      id: stu.id,
      pw: '1234',
      role: 'student',
      name: stu.name,
      grade: parsed.validFormat ? parsed.grade : 1,
      classNum: parsed.validFormat ? parsed.classNum : 5,
      number: parsed.validFormat ? parsed.number : 1,
      classLabel: '1학년 5반',
    });

    const daysObj = {} as Record<Weekday, DayPlan>;
    const attObj = {} as Record<Weekday, AttendanceStatus>;
    WEEKDAYS.forEach((d) => {
      const p1 = Boolean(stu.plan[d][0]);
      const p2 = Boolean(stu.plan[d][1]);
      daysObj[d] = { p1, p2, note: p1 || p2 ? '자기주도 학습' : '미신청' };
      attObj[d] = p1 || p2 ? 'present' : 'absent';
    });

    planners[stu.id] = {
      status: 'approved',
      teacherNote: '1학년 5반 확정 야자 신청표 반영 완료',
      days: daysObj,
      dailyAttendance: attObj,
    };

    studyLogs[stu.id] = { 수학: 60, 영어: 45, 국어: 25, 한국사: 25, 탐구: 15, 기타: 10 };
    weeklyStudyMinutes[stu.id] = { 월: 165, 화: 210, 수: 130, 목: 0, 금: 0, 토: 0, 일: 0 };
    todos[stu.id] = [
      { id: `${stu.id}_t1`, title: '영어 단어 50개', subject: '영어', minutes: 30, status: 'done' },
      { id: `${stu.id}_t2`, title: '수학 문제집 3단원', subject: '수학', minutes: 60, status: 'doing' },
      { id: `${stu.id}_t3`, title: '한국사 요약 정리', subject: '한국사', minutes: 40, status: 'todo' },
    ];
  });

  planners['10504'].status = 'pending';
  planners['10504'].teacherNote = '수요일 야자 2교시 추가 신청 허락 요청';

  return {
    theme: 'lavender',
    currentUserId: null,
    activeTab: 'home',
    selectedTeacherDay: '화',
    teacherFilterMode: 'all',
    forceTuesdayDemo: false,
    dailyGoalMinutes: 200,
    streakDays: 12,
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
    weeklyStudyMinutes,
    todos,
    flashcards: DEFAULT_FLASHCARDS,
    cancelRequests: [
      {
        id: 'req_demo_1',
        studentId: '10511',
        studentName: '오정후',
        day: '화',
        scope: 'p2',
        scopeLabel: '오늘 야자 2교시만 빼기 (19:40~20:30)',
        reason: '병원 치과 진료 예약이 있어 1교시까지 마치고 조퇴하고자 합니다.',
        createdAt: '17:55',
      },
    ],
    studentNotices: {},
  };
}

export function ensureUserRecords(state: AppState, userId: string): AppState {
  if (!userId || userId === 'teacher') return state;

  if (!state.planners[userId]) {
    const daysObj = {} as Record<Weekday, DayPlan>;
    const attObj = {} as Record<Weekday, AttendanceStatus>;
    WEEKDAYS.forEach((d) => {
      daysObj[d] = { p1: false, p2: false, note: '미신청' };
      attObj[d] = 'absent';
    });
    state.planners[userId] = {
      status: 'approved',
      teacherNote: '신규 등록 학생 기본값',
      days: daysObj,
      dailyAttendance: attObj,
    };
  }
  if (!state.studyLogs[userId]) {
    state.studyLogs[userId] = { 수학: 0, 영어: 0, 국어: 0, 한국사: 0, 탐구: 0, 기타: 0 };
  }
  if (!state.weeklyStudyMinutes[userId]) {
    state.weeklyStudyMinutes[userId] = { 월: 0, 화: 0, 수: 0, 목: 0, 금: 0, 토: 0, 일: 0 };
  }
  if (!Array.isArray(state.todos[userId])) {
    state.todos[userId] = [
      { id: `${userId}_init_1`, title: '오늘 야자 목표 계획 세우기', subject: '수학', minutes: 50, status: 'todo' },
    ];
  }
  return state;
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createDefaultState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      announcement: { ...base.announcement, ...(parsed.announcement || {}) },
      draftAnnouncement: { ...base.draftAnnouncement, ...(parsed.draftAnnouncement || {}) },
      planners: { ...base.planners, ...(parsed.planners || {}) },
      studyLogs: { ...base.studyLogs, ...(parsed.studyLogs || {}) },
      weeklyStudyMinutes: { ...base.weeklyStudyMinutes, ...(parsed.weeklyStudyMinutes || {}) },
      todos: { ...base.todos, ...(parsed.todos || {}) },
      flashcards: Array.isArray(parsed.flashcards) && parsed.flashcards.length > 0 ? parsed.flashcards : base.flashcards,
      cancelRequests: Array.isArray(parsed.cancelRequests) ? parsed.cancelRequests : base.cancelRequests,
      studentNotices: parsed.studentNotices || {},
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function getEffectiveDayInfo(now: Date, forceTuesdayDemo: boolean) {
  const realDayIdx = now.getDay();
  const isTuesday = forceTuesdayDemo ? true : realDayIdx === 2;
  const dayChar = forceTuesdayDemo ? '화' : ALL_DAY_NAMES[realDayIdx];
  const weekdayKey: Weekday = (WEEKDAYS.includes(dayChar as Weekday) ? dayChar : '화') as Weekday;
  return {
    now,
    dayChar,
    weekdayKey,
    isTuesday,
  };
}

export function getSchedulePeriodStatus(now: Date): { label: string; tone: 'neutral' | 'active' | 'meal' } {
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins >= 440 && mins < 510) return { label: '굿모닝 창신 (07:20~08:30)', tone: 'neutral' };
  if (mins >= 510 && mins < 530) return { label: '아침 청소·경건회·조회 (08:30~08:50)', tone: 'neutral' };
  if (mins >= 530 && mins < 760) return { label: '오전 정규 수업 1~4교시 (08:50~12:40)', tone: 'neutral' };
  if (mins >= 760 && mins < 820) return { label: '중식 시간 (12:40~13:40)', tone: 'meal' };
  if (mins >= 820 && mins < 1060) return { label: '오후 수업 및 보충 (13:40~17:40)', tone: 'neutral' };
  if (mins >= 1060 && mins < 1120) return { label: '석식 시간 (17:40~18:40)', tone: 'meal' };
  if (mins >= 1120 && mins < 1170) return { label: '야자 1교시 집중 중 (18:40~19:30)', tone: 'active' };
  if (mins >= 1170 && mins < 1180) return { label: '야자 쉬는 시간 (19:30~19:40)', tone: 'meal' };
  if (mins >= 1180 && mins < 1230) return { label: '야자 2교시 집중 중 (19:40~20:30)', tone: 'active' };
  if (mins >= 1240 && mins < 1290) return { label: '2·3학년 3교시 · 1학년 하교', tone: 'neutral' };
  return { label: '일과 외 시간 (야자 18:40~20:30)', tone: 'neutral' };
}

export function getResolvedAnnouncement(ann: AnnouncementConfig, dayChar: string, isTuesday: boolean) {
  if (ann.mode === 'chapel_normal') {
    if (isTuesday) {
      return {
        text: '화요일 채플 정상 진행 · 야간 자율학습(1·2교시) 정상 실시합니다.',
        sub: '화요일 자동 감지됨 · 야자 1교시(18:40~19:30) / 야자 2교시(19:40~20:30)',
        tone: 'normal' as const,
      };
    }
    return {
      text: `${dayChar}요일 야간 자율학습(18:40~20:30) 정상 실시합니다.`,
      sub: `${dayChar}요일 자동 감지됨 · 화요일 채플 연동 대기 중`,
      tone: 'info' as const,
    };
  }
  if (ann.mode === 'chapel_cancelled') {
    if (isTuesday) {
      return {
        text: '화요일 채플 미실시 · 금일 야간 자율학습을 미실시합니다.',
        sub: '화요일 채플 미실시 적용됨 · 금일 하교 및 귀가 지도 안내',
        tone: 'cancelled' as const,
      };
    }
    return {
      text: `금일(${dayChar}요일) 야간 자율학습은 학급 일정으로 미실시합니다.`,
      sub: '담임교사 미실시 공지 적용됨',
      tone: 'cancelled' as const,
    };
  }
  return {
    text: ann.customText || '1학년 5반 야간 자율학습 공지사항입니다.',
    sub: `${isTuesday ? '화요일 자동 감지' : `${dayChar}요일`} · 담임교사 공지`,
    tone: ann.isCancelled ? ('cancelled' as const) : ('info' as const),
  };
}

export function computeDayAttendanceStats(state: AppState, dayKey: Weekday) {
  const students = state.users.filter((u) => u.role === 'student');
  const total = students.length;
  let overallAtt = 0;
  let p1Att = 0;
  let p2Att = 0;
  let appliedCount = 0;

  students.forEach((s) => {
    const pl = state.planners[s.id];
    if (!pl) return;
    const dp = pl.days[dayKey];
    const att = pl.dailyAttendance[dayKey];
    const isApplied = dp.p1 || dp.p2;
    if (isApplied) appliedCount++;

    if (att === 'present') {
      if (isApplied) overallAtt++;
      if (dp.p1) p1Att++;
      if (dp.p2) p2Att++;
    } else if (att === 'early') {
      if (dp.p1) p1Att++;
    }
  });

  return {
    total,
    appliedCount,
    overallAtt,
    p1Att,
    p2Att,
    overallPct: total > 0 ? ((overallAtt / total) * 100).toFixed(1) : '0.0',
    p1Pct: total > 0 ? ((p1Att / total) * 100).toFixed(1) : '0.0',
    p2Pct: total > 0 ? ((p2Att / total) * 100).toFixed(1) : '0.0',
  };
}
