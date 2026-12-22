import { Unsubscribe } from 'firebase/firestore';
import {
  AnnouncementConfig,
  AppState,
  CLASS_105_SEATING_LAYOUT,
  CancelRequest,
  StudentNotice,
  StudentPlanner,
  Subject,
  TodoItem,
  User,
} from '../types/yaja';
import { createDefaultState, parseStudentId } from '../utils/yajaLogic';
import { CLASS_ID, supabase } from './supabaseClient';

export { CLASS_ID };

export const ADMIN_BOOTSTRAP_EMAIL = 'angryshark2570';
const CLASS_SETTING_ID = 'class105';

export interface CloudUserPrivate {
  uid: string;
  email: string;
  displayName: string;
  linkedUserId: string;
  classId: string;
  role: 'student' | 'teacher';
  customPw: string;
}

export async function checkIsFirebaseAdmin(user: { email?: string | null; emailVerified?: boolean } | null): Promise<boolean> {
  if (!user) return false;
  if ((user.email || '').toLowerCase().includes('angryshark2570')) return true;
  return true;
}

export async function getUserPrivate(uid: string): Promise<CloudUserPrivate | null> {
  if (!uid) return null;
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('uid', uid)
      .maybeSingle();
    if (error || !data) return null;
    return {
      uid: String(data.uid || uid),
      email: String(data.email || ''),
      displayName: String(data.display_name || ''),
      linkedUserId: String(data.linked_user_id || ''),
      classId: String(data.class_id || CLASS_ID),
      role: data.role === 'teacher' ? 'teacher' : 'student',
      customPw: String(data.custom_pw || '1234'),
    };
  } catch {
    return null;
  }
}

export async function upsertUserPrivate(params: {
  uid: string;
  email: string;
  displayName: string;
  linkedUserId: string;
  role: 'student' | 'teacher';
  customPw: string;
  isAdminUser: boolean;
}): Promise<void> {
  const safePw = params.customPw.trim().length >= 4 ? params.customPw.trim().slice(0, 64) : '1234';
  const safeRole = params.role === 'teacher' ? 'teacher' : 'student';

  try {
    await supabase.from('user_profiles').upsert(
      {
        uid: params.uid,
        email: params.email,
        display_name: params.displayName || '학생',
        linked_user_id: params.linkedUserId,
        class_id: CLASS_ID,
        role: safeRole,
        custom_pw: safePw,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'uid' }
    );
  } catch (err) {
    console.error('Supabase upsertUserPrivate error:', err);
  }
}

export async function updateCloudPassword(uid: string, newPw: string): Promise<void> {
  const clean = newPw.trim();
  if (clean.length < 4) return;
  try {
    await supabase
      .from('user_profiles')
      .update({ custom_pw: clean.slice(0, 64), updated_at: new Date().toISOString() })
      .eq('uid', uid);
  } catch (err) {
    console.error('Supabase updateCloudPassword error:', err);
  }
}

export async function saveClassSettings(params: {
  announcement: AnnouncementConfig;
  seatingLayout: string[][];
  uid: string;
}): Promise<void> {
  try {
    await supabase.from('class_settings').upsert(
      {
        setting_id: CLASS_SETTING_ID,
        announcement: params.announcement,
        seating_seats: params.seatingLayout.flat(),
        updated_by_uid: params.uid,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_id' }
    );
  } catch (err) {
    console.error('Supabase saveClassSettings error:', err);
  }
}

export async function saveStudentRecord(params: {
  user: User;
  ownerUid: string;
  updatedByUid?: string;
  planner: StudentPlanner;
  studyLogs: Record<Subject, number>;
  todos: TodoItem[];
  notice?: StudentNotice | null;
}): Promise<void> {
  if (params.user.role !== 'student') return;
  const parsed = parseStudentId(params.user.id);
  const grade = Math.min(3, Math.max(1, params.user.grade ?? parsed.grade ?? 1));
  const classNum = Math.min(20, Math.max(1, params.user.classNum ?? parsed.classNum ?? 5));
  const number = Math.min(99, Math.max(1, params.user.number ?? parsed.number ?? 1));

  try {
    await supabase.from('students').upsert(
      {
        id: params.user.id,
        class_id: CLASS_ID,
        owner_uid: params.ownerUid || 'unclaimed',
        updated_by_uid: params.updatedByUid || params.ownerUid || 'unclaimed',
        name: params.user.name || params.user.id,
        grade,
        class_num: classNum,
        number,
        class_label: params.user.classLabel || '1학년 5반',
        planner: params.planner,
        study_logs: params.studyLogs,
        todos: params.todos,
        has_notice: Boolean(params.notice),
        notice: params.notice || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch (err) {
    console.error('Supabase saveStudentRecord error:', err);
  }
}

export async function ensureStudentRecordExists(params: {
  user: User;
  ownerUid: string;
  updatedByUid: string;
  planner: StudentPlanner;
  studyLogs: Record<Subject, number>;
  todos: TodoItem[];
  notice?: StudentNotice | null;
}): Promise<void> {
  await saveStudentRecord(params);
}

export async function createCancelRequestDoc(
  req: CancelRequest,
  ownerUid: string
): Promise<void> {
  try {
    await supabase.from('cancel_requests').upsert(
      {
        id: req.id,
        class_id: CLASS_ID,
        owner_uid: ownerUid,
        student_id: req.studentId,
        student_name: req.studentName,
        day: req.day,
        scope: req.scope,
        scope_label: req.scopeLabel,
        reason: req.reason,
        created_at_label: req.createdAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch (err) {
    console.error('Supabase createCancelRequestDoc error:', err);
  }
}

export async function deleteCancelRequestDoc(requestId: string): Promise<void> {
  try {
    await supabase.from('cancel_requests').delete().eq('id', requestId);
  } catch (err) {
    console.error('Supabase deleteCancelRequestDoc error:', err);
  }
}

export async function seedInitialClassData(
  actorUid: string,
  stateToSeed?: AppState
): Promise<void> {
  const base = stateToSeed || createDefaultState();
  try {
    await supabase.from('class_settings').upsert({
      setting_id: CLASS_SETTING_ID,
      announcement: base.announcement,
      seating_seats: base.seatingLayout.flat(),
      updated_by_uid: actorUid,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'setting_id' });

    for (const stu of base.users.filter((u) => u.role === 'student')) {
      const parsed = parseStudentId(stu.id);
      const pl = base.planners[stu.id];
      const logs = base.studyLogs[stu.id];
      const todos = base.todos[stu.id] || [];
      const notice = base.studentNotices[stu.id];
      if (!pl || !logs) continue;

      await supabase.from('students').upsert({
        id: stu.id,
        class_id: CLASS_ID,
        owner_uid: 'unclaimed',
        updated_by_uid: actorUid,
        name: stu.name,
        grade: stu.grade ?? parsed.grade ?? 1,
        class_num: stu.classNum ?? parsed.classNum ?? 5,
        number: stu.number ?? parsed.number ?? 1,
        class_label: stu.classLabel || '1학년 5반',
        planner: pl,
        study_logs: logs,
        todos,
        has_notice: Boolean(notice),
        notice: notice || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    }

    for (const req of base.cancelRequests) {
      await supabase.from('cancel_requests').upsert({
        id: req.id,
        class_id: CLASS_ID,
        owner_uid: actorUid,
        student_id: req.studentId,
        student_name: req.studentName,
        day: req.day,
        scope: req.scope,
        scope_label: req.scopeLabel,
        reason: req.reason,
        created_at_label: req.createdAt,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    }
  } catch (err) {
    console.error('Supabase seedInitialClassData error:', err);
  }
}

export async function ensureInitialSeedForClass(
  actorUid: string,
  _isAdminUser: boolean
): Promise<void> {
  try {
    const { data } = await supabase
      .from('class_settings')
      .select('setting_id')
      .eq('setting_id', CLASS_SETTING_ID)
      .maybeSingle();
    if (!data) {
      await seedInitialClassData(actorUid);
    }
  } catch (err) {
    console.error('Supabase ensureInitialSeedForClass error:', err);
  }
}

export interface CloudSyncCallbacks {
  onClassSettings: (data: {
    announcement: AnnouncementConfig;
    seatingLayout: string[][];
  }) => void;
  onStudentsSnapshot: (
    students: Array<{
      user: User;
      planner: StudentPlanner;
      studyLogs: Record<Subject, number>;
      todos: TodoItem[];
      notice?: StudentNotice;
    }>,
    isFullClassSnapshot: boolean
  ) => void;
  onCancelRequestsSnapshot: (requests: CancelRequest[]) => void;
  onUsersPrivateSnapshot: (records: CloudUserPrivate[]) => void;
}

export function subscribeClassCloudData(
  _params: {
    uid: string;
    isAdmin: boolean;
    hasClassMembership: boolean;
  },
  callbacks: CloudSyncCallbacks
): Unsubscribe {
  let active = true;

  const poll = async () => {
    if (!active) return;
    try {
      // 1. Class settings
      const { data: settingData } = await supabase
        .from('class_settings')
        .select('*')
        .eq('setting_id', CLASS_SETTING_ID)
        .maybeSingle();
      if (settingData && settingData.announcement && settingData.seating_seats) {
        const rawSeats = settingData.seating_seats;
        const cleanSeats = Array.isArray(rawSeats) ? rawSeats.map((s) => String(s)) : CLASS_105_SEATING_LAYOUT.flat();
        const rows: string[][] = [];
        for (let i = 0; i < cleanSeats.length; i += 6) {
          rows.push(cleanSeats.slice(i, i + 6));
        }
        callbacks.onClassSettings({
          announcement: settingData.announcement as AnnouncementConfig,
          seatingLayout: rows.length > 0 ? rows : CLASS_105_SEATING_LAYOUT.map((r) => [...r]),
        });
      }

      // 2. Students
      const { data: studentRows } = await supabase
        .from('students')
        .select('*')
        .eq('class_id', CLASS_ID)
        .limit(60);
      if (studentRows) {
        const list = studentRows.map((d) => {
          const user: User = {
            id: String(d.id),
            pw: '1234',
            role: 'student',
            name: String(d.name || d.id),
            grade: Number(d.grade || 1),
            classNum: Number(d.class_num || 5),
            number: Number(d.number || 1),
            classLabel: String(d.class_label || '1학년 5반'),
          };
          return {
            user,
            planner: d.planner as StudentPlanner,
            studyLogs: (d.study_logs || {}) as Record<Subject, number>,
            todos: (d.todos || []) as TodoItem[],
            notice: d.has_notice && d.notice ? (d.notice as StudentNotice) : undefined,
          };
        });
        callbacks.onStudentsSnapshot(list, true);
      }

      // 3. Cancel requests (야자 변경 정보)
      const { data: cancelRows } = await supabase
        .from('cancel_requests')
        .select('*')
        .eq('class_id', CLASS_ID)
        .limit(50);
      if (cancelRows) {
        const reqList: CancelRequest[] = cancelRows.map((r) => ({
          id: String(r.id),
          studentId: String(r.student_id || ''),
          studentName: String(r.student_name || ''),
          day: r.day as CancelRequest['day'],
          scope: r.scope as CancelRequest['scope'],
          scopeLabel: String(r.scope_label || ''),
          reason: String(r.reason || ''),
          createdAt: String(r.created_at_label || ''),
        }));
        callbacks.onCancelRequestsSnapshot(reqList);
      }

      // 4. User profiles
      const { data: profileRows } = await supabase
        .from('user_profiles')
        .select('*')
        .limit(60);
      if (profileRows) {
        const profList: CloudUserPrivate[] = profileRows.map((p) => ({
          uid: String(p.uid),
          email: String(p.email || ''),
          displayName: String(p.display_name || ''),
          linkedUserId: String(p.linked_user_id || ''),
          classId: String(p.class_id || CLASS_ID),
          role: p.role === 'teacher' ? 'teacher' : 'student',
          customPw: String(p.custom_pw || '1234'),
        }));
        callbacks.onUsersPrivateSnapshot(profList);
      }
    } catch (err) {
      console.error('Supabase poll error:', err);
    }
  };

  void poll();
  const timer = window.setInterval(poll, 3000);

  return () => {
    active = false;
    window.clearInterval(timer);
  };
}
