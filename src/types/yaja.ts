export type Weekday = '월' | '화' | '수' | '목' | '금';
export type Subject = '국어' | '수학' | '영어' | '탐구' | '기타';
export type AttendanceStatus = 'present' | 'early' | 'absent';
export type PlannerStatus = 'approved' | 'pending' | 'rejected';
export type CancelScope = 'all' | 'p1' | 'p2';
export type AnnouncementMode = 'chapel_normal' | 'chapel_cancelled' | 'custom';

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
  status: PlannerStatus;
  teacherNote: string;
  days: Record<Weekday, DayPlan>;
  dailyAttendance: Record<Weekday, AttendanceStatus>;
}

export interface CancelRequest {
  id: string;
  studentId: string;
  studentName: string;
  day: Weekday;
  scope: CancelScope;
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
  mode: AnnouncementMode;
  customText: string;
  isCancelled: boolean;
}

export interface AppState {
  darkMode: boolean;
  currentUserId: string | null;
  activeTab: number;
  selectedTeacherDay: Weekday;
  teacherFilterMode: 'all' | 'applied';
  announcement: AnnouncementConfig;
  draftAnnouncement: AnnouncementConfig;
  users: User[];
  planners: Record<string, StudentPlanner>;
  studyLogs: Record<string, Record<Subject, number>>;
  todos: Record<string, TodoItem[]>;
  cancelRequests: CancelRequest[];
  studentNotices: Record<string, StudentNotice>;
  seatingLayout: string[][];
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ScheduleRow {
  title: string;
  time: string;
  note: string;
  kind?: 'normal' | 'meal' | 'yaja';
  startMin?: number;
  endMin?: number;
}

export const DAYS: Weekday[] = ['월', '화', '수', '목', '금'];
export const ALL_DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const;
export const SUBJECTS: Subject[] = ['국어', '수학', '영어', '탐구', '기타'];

export const CLASS_105_DATA: Array<{
  id: string;
  name: string;
  plan: Record<Weekday, [number, number]>;
}> = [
  { id: '10501', name: '강두연', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10502', name: '김민준', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [0, 0], 금: [0, 0] } },
  { id: '10503', name: '김재혁', plan: { 월: [1, 1], 화: [0, 0], 수: [0, 0], 목: [1, 1], 금: [1, 1] } },
  { id: '10504', name: '김준성', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [1, 1], 금: [1, 1] } },
  { id: '10505', name: '김지석', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10506', name: '김창운', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10507', name: '박건률', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [0, 0], 금: [1, 1] } },
  { id: '10508', name: '박성현', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10509', name: '박정우', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 0], 목: [0, 0], 금: [1, 0] } },
  { id: '10510', name: '서민산', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10511', name: '오정후', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10512', name: '유준서', plan: { 월: [1, 1], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10513', name: '윤성환', plan: { 월: [1, 1], 화: [0, 0], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10514', name: '이건욱', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10515', name: '이재형', plan: { 월: [0, 0], 화: [0, 0], 수: [0, 0], 목: [0, 0], 금: [0, 0] } },
  { id: '10516', name: '이정후', plan: { 월: [0, 0], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10517', name: '이지훈', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [0, 0], 금: [0, 0] } },
  { id: '10518', name: '전호영', plan: { 월: [1, 1], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
  { id: '10519', name: '정명재', plan: { 월: [0, 0], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [1, 1] } },
  { id: '10520', name: '정윤우', plan: { 월: [0, 0], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [1, 0] } },
  { id: '10521', name: '조우석', plan: { 월: [0, 0], 화: [0, 0], 수: [1, 1], 목: [0, 0], 금: [0, 0] } },
  { id: '10522', name: '조현준', plan: { 월: [1, 1], 화: [0, 0], 수: [1, 1], 목: [1, 1], 금: [1, 1] } },
  { id: '10523', name: '차화준', plan: { 월: [1, 1], 화: [1, 1], 수: [1, 1], 목: [0, 0], 금: [1, 1] } },
  { id: '10524', name: '추성훈', plan: { 월: [1, 1], 화: [1, 1], 수: [0, 0], 목: [1, 1], 금: [0, 0] } },
];

export const CLASS_105_SEATING_LAYOUT: string[][] = [
  ['10507', '10508', '10503', '10522', '10514', '10524'],
  ['10502', '10512', '10505', '10513', '10506', '10519'],
  ['10515', '10523', '10501', '10521', '10510', '10516'],
  ['10509', '10504', '10517', '10520', '10518', '10511'],
];

export const DAILY_SCHEDULE: ScheduleRow[] = [
  { title: '굿모닝 창신', time: '07:20 ~ 08:30', note: '70분', startMin: 440, endMin: 510 },
  { title: '담임교사 출근 및 학생 등교', time: '08:30', note: '-' },
  { title: '아침 청소', time: '08:30 ~ 08:40', note: '10분', startMin: 510, endMin: 520 },
  { title: '교직원 회의 및 경건회 (채플)', time: '08:30 ~ 08:40', note: '10분 · 화요일 채플 연동' },
  { title: '학급 조회', time: '08:40 ~ 08:50', note: '10분', startMin: 520, endMin: 530 },
  { title: '1교시 수업', time: '08:50 ~ 09:40', note: '50분', startMin: 530, endMin: 580 },
  { title: '2교시 수업', time: '09:50 ~ 10:40', note: '50분', startMin: 590, endMin: 640 },
  { title: '3교시 수업', time: '10:50 ~ 11:40', note: '50분', startMin: 650, endMin: 700 },
  { title: '4교시 수업', time: '11:50 ~ 12:40', note: '50분', startMin: 710, endMin: 760 },
  { title: '중식', time: '12:40 ~ 13:40', note: '60분', kind: 'meal', startMin: 760, endMin: 820 },
  { title: '5교시 수업', time: '13:40 ~ 14:30', note: '50분', startMin: 820, endMin: 870 },
  { title: '오후 청소', time: '14:30 ~ 14:50', note: '20분', startMin: 870, endMin: 890 },
  { title: '1,2,3학년 자습', time: '14:50 ~ 15:00', note: '10분', startMin: 890, endMin: 900 },
  { title: '6교시 수업', time: '15:00 ~ 15:45', note: '45분', startMin: 900, endMin: 945 },
  { title: '7교시 수업', time: '15:55 ~ 16:40', note: '45분', startMin: 955, endMin: 1000 },
  { title: '보충 수업', time: '16:50 ~ 17:40', note: '50분', startMin: 1010, endMin: 1060 },
  { title: '석식', time: '17:40 ~ 18:40', note: '60분', kind: 'meal', startMin: 1060, endMin: 1120 },
  { title: '1교시 자기주도 학습 (전학년)', time: '18:40 ~ 19:30', note: '50분 (야자 1교시)', kind: 'yaja', startMin: 1120, endMin: 1170 },
  { title: '야자 쉬는 시간', time: '19:30 ~ 19:40', note: '10분', startMin: 1170, endMin: 1180 },
  { title: '2교시 자기주도 학습 (전학년)', time: '19:40 ~ 20:30', note: '50분 (야자 2교시)', kind: 'yaja', startMin: 1180, endMin: 1230 },
  { title: '3교시 자기주도 학습 (2,3학년)', time: '20:40 ~ 21:30', note: '50분 (1학년 하교)', startMin: 1240, endMin: 1290 },
];
