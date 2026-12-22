import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  Clock,
  KeyRound,
  LogOut,
  Mail,
  Moon,
  RotateCcw,
  Sun,
  Timer,
  Users,
} from 'lucide-react';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { AuthScreen } from './components/AuthScreen';
import { PasswordModal, ScheduleModal } from './components/Modals';
import { NotificationButton } from './components/NotificationButton';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import {
  AnnouncementMode,
  AppState,
  CLASS_105_SEATING_LAYOUT,
  CancelRequest,
  CancelScope,
  Subject,
  Weekday,
} from './types/yaja';
import {
  InferredIdentity,
  SafeStorage,
  STORAGE_KEY,
  createDefaultState,
  ensureUserRecordsInState,
  formatClockDateTime,
  getEffectiveDayInfo,
  getResolvedAnnouncement,
  getSchedulePeriodStatus,
  loadState,
  parseStudentId,
} from './utils/yajaLogic';
import { googleSignOut, initGoogleAuth } from './utils/googleAuth';
import { sendDeviceNotification, updateAppBadge } from './utils/notifications';
import {
  CLASS_ID,
  CloudUserPrivate,
  checkIsFirebaseAdmin,
  createCancelRequestDoc,
  deleteCancelRequestDoc,
  ensureInitialSeedForClass,
  ensureStudentRecordExists,
  getUserPrivate,
  saveClassSettings,
  saveStudentRecord,
  seedInitialClassData,
  subscribeClassCloudData,
  updateCloudPassword,
  upsertUserPrivate,
} from './utils/firestoreSync';

interface ToastMessage {
  id: number;
  text: string;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Focus timer & brown noise state
  const [timerSubject, setTimerSubject] = useState<Subject>('수학');
  const [timerDurationSec, setTimerDurationSec] = useState(50 * 60);
  const [timerRemainingSec, setTimerRemainingSec] = useState(50 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [noiseOn, setNoiseOn] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  // Real-time device notification diff baselines (avoid spamming pre-existing items on initial load)
  const cancelHydratedRef = useRef(false);
  const knownCancelIdsRef = useRef<Set<string>>(new Set());
  const localCreatedCancelIdsRef = useRef<Set<string>>(new Set());
  const studentsHydratedRef = useRef(false);
  const knownMyNoticeSigRef = useRef('');
  const knownMyPlanStatusRef = useRef('');
  const annHydratedRef = useRef(false);
  const knownAnnSigRef = useRef('');
  const localAnnSigRef = useRef('');

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [cloudProfile, setCloudProfile] = useState<CloudUserPrivate | null>(null);
  const [linkedStudentId, setLinkedStudentId] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<Error | null>(null);

  if (cloudError) {
    throw cloudError;
  }

  const showToast = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const runCloudTask = useCallback((task: Promise<unknown>) => {
    task.catch((err) => {
      setCloudError(err instanceof Error ? err : new Error(String(err)));
    });
  }, []);

  const hasClassMembership = isCloudAdmin || cloudProfile?.classId === CLASS_ID;
  const canCollaborate = Boolean(
    firebaseUser && firebaseUser.emailVerified && hasClassMembership
  );

  const syncStudentToCloud = useCallback(
    (
      nextState: AppState,
      studentId: string,
      fbUser: FirebaseUser | null,
      adminFlag: boolean,
      canCollab: boolean
    ) => {
      if (!fbUser || !fbUser.emailVerified || !canCollab) return;
      const stuUser = nextState.users.find((u) => u.id === studentId && u.role === 'student');
      const planner = nextState.planners[studentId];
      const studyLogs = nextState.studyLogs[studentId];
      const todos = nextState.todos[studentId] || [];
      if (!stuUser || !planner || !studyLogs) return;
      const ownerUid = adminFlag ? 'unclaimed' : fbUser.uid;
      runCloudTask(
        saveStudentRecord({
          user: stuUser,
          ownerUid,
          updatedByUid: fbUser.uid,
          planner,
          studyLogs,
          todos,
          notice: nextState.studentNotices[studentId] ?? null,
        })
      );
    },
    [runCloudTask]
  );

  // Persist state & sync dark mode class on <html>
  useEffect(() => {
    SafeStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    document.documentElement.classList.toggle('dark', Boolean(state.darkMode));
  }, [state]);

  // 1-second live clock tick & Supabase Auth readiness gate
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 1000);

    let cancelled = false;
    const unsubscribeAuth = initGoogleAuth((sessionUser) => {
      if (cancelled) return;
      const fbUserLike = {
        uid: sessionUser.uid,
        email: sessionUser.email || '',
        emailVerified: true,
      };
      setFirebaseUser(fbUserLike as never);
      setAuthReady(true);

      void (async () => {
        try {
          const adminFlag = await checkIsFirebaseAdmin(fbUserLike);
          if (cancelled) return;
          setIsCloudAdmin(adminFlag);

          let priv = await getUserPrivate(fbUserLike.uid);
          if (cancelled) return;

          if (priv && priv.classId !== CLASS_ID) {
            await upsertUserPrivate({
              uid: fbUserLike.uid,
              email: fbUserLike.email || priv.email || '',
              displayName: priv.displayName || '학생',
              linkedUserId: priv.linkedUserId || '10501',
              role: priv.role,
              customPw: priv.customPw || '1234',
              isAdminUser: adminFlag,
            });
            if (cancelled) return;
            priv = { ...priv, classId: CLASS_ID };
          }

          if (adminFlag || priv?.classId === CLASS_ID) {
            await ensureInitialSeedForClass(fbUserLike.uid, adminFlag);
            if (cancelled) return;
          }

          setCloudProfile(priv);
          if (priv?.linkedUserId) {
            setLinkedStudentId(priv.linkedUserId !== 'teacher' ? priv.linkedUserId : null);
            setState((prev) => {
              const exists = prev.users.some((u) => u.id === priv.linkedUserId);
              if (!exists) {
                const parsed = parseStudentId(priv.linkedUserId);
                const nextUsers = [
                  ...prev.users,
                  {
                    id: priv.linkedUserId,
                    pw: priv.customPw || '1234',
                    role: priv.role,
                    name: priv.displayName || priv.linkedUserId,
                    grade: parsed.grade ?? 1,
                    classNum: parsed.classNum ?? 5,
                    number: parsed.number,
                    classLabel: priv.role === 'teacher' ? '1학년 5반 담임' : '1학년 5반',
                  },
                ];
                return ensureUserRecordsInState({ ...prev, users: nextUsers }, priv.linkedUserId);
              }
              return {
                ...prev,
                users: prev.users.map((u) =>
                  u.id === priv.linkedUserId ? { ...u, pw: priv.customPw || u.pw } : u
                ),
              };
            });
          }
        } catch (err) {
          if (!cancelled) {
            setCloudError(err instanceof Error ? err : new Error(String(err)));
          }
        }
      })();
    }, () => {
      if (cancelled) return;
      setFirebaseUser(null);
      setAuthReady(true);
      setIsCloudAdmin(false);
      setCloudProfile(null);
      setLinkedStudentId(null);
    });

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (typeof unsubscribeAuth === 'function') {
        unsubscribeAuth();
      }
    };
  }, []);

  // Reset student-specific notification baselines when switching account
  useEffect(() => {
    const curId = state.currentUserId;
    if (!curId || curId === 'teacher') {
      studentsHydratedRef.current = false;
      knownMyNoticeSigRef.current = '';
      knownMyPlanStatusRef.current = '';
      return;
    }
    const existingNotice = stateRef.current.studentNotices[curId];
    const existingPlan = stateRef.current.planners[curId];
    knownMyNoticeSigRef.current = existingNotice ? JSON.stringify(existingNotice) : '';
    knownMyPlanStatusRef.current = existingPlan?.status || '';
    studentsHydratedRef.current = true;
  }, [state.currentUserId]);

  // Handle Service Worker notification click routing inside running PWA
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type?: string; targetTab?: number }
        | undefined;
      if (data?.type === 'YAJA_NOTIFICATION_CLICK' && typeof data.targetTab === 'number') {
        setState((prev) => ({ ...prev, activeTab: data.targetTab! }));
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, []);

  // Real-time Firestore cross-device subscription (strictly gated on verified Firebase Auth)
  const firebaseUid = firebaseUser?.emailVerified ? firebaseUser.uid : null;
  useEffect(() => {
    if (!authReady || !firebaseUid) return;

    cancelHydratedRef.current = false;
    knownCancelIdsRef.current = new Set();
    annHydratedRef.current = false;

    const unsubscribeCloud = subscribeClassCloudData(
      {
        uid: firebaseUid,
        isAdmin: isCloudAdmin,
        hasClassMembership,
      },
      {
        onClassSettings: ({ announcement, seatingLayout }) => {
          const nextAnnSig = JSON.stringify(announcement);
          if (!annHydratedRef.current) {
            knownAnnSigRef.current = nextAnnSig;
            annHydratedRef.current = true;
          } else if (nextAnnSig !== knownAnnSigRef.current) {
            knownAnnSigRef.current = nextAnnSig;
            const curUser = stateRef.current.currentUserId;
            if (
              localAnnSigRef.current !== nextAnnSig &&
              curUser &&
              curUser !== 'teacher'
            ) {
              const annBody =
                announcement.mode === 'custom'
                  ? announcement.customText || '새 학급 공지가 등록되었습니다.'
                  : announcement.mode === 'chapel_cancelled'
                    ? '화요일 채플 미실시 · 금일 야자 미실시 공지'
                    : '화요일 채플 정상 진행 · 야자 정상 실시 공지';
              void sendDeviceNotification({
                title: '야자메이트 · 학급 공지 업데이트',
                body: annBody,
                tag: 'class-announcement',
                targetTab: 0,
              });
              showToast(`📢 학급 공지 업데이트: ${annBody}`);
            }
          }

          setState((prev) => ({
            ...prev,
            announcement,
            draftAnnouncement: announcement,
            seatingLayout,
          }));
        },
        onStudentsSnapshot: (cloudStudents, isFullClassSnapshot) => {
          const curId = stateRef.current.currentUserId;
          if (curId && curId !== 'teacher') {
            const myEntry = cloudStudents.find((item) => item.user.id === curId);
            if (myEntry) {
              const nextNoticeSig = myEntry.notice ? JSON.stringify(myEntry.notice) : '';
              const nextPlanStatus = myEntry.planner?.status || '';

              if (!studentsHydratedRef.current) {
                knownMyNoticeSigRef.current = nextNoticeSig;
                knownMyPlanStatusRef.current = nextPlanStatus;
                studentsHydratedRef.current = true;
              } else {
                if (nextNoticeSig && nextNoticeSig !== knownMyNoticeSigRef.current && myEntry.notice) {
                  knownMyNoticeSigRef.current = nextNoticeSig;
                  const isDirect = myEntry.notice.scopeLabel === '담임선생님 쪽지';
                  const title = isDirect
                    ? '야자메이트 · 담임선생님 쪽지 도착'
                    : `야자메이트 · 야자 요청 ${myEntry.notice.approved ? '허락' : '답장'} 알림`;
                  void sendDeviceNotification({
                    title,
                    body: myEntry.notice.reply,
                    tag: `notice-${curId}`,
                    targetTab: 3,
                    targetRole: 'student',
                  });
                  showToast(`📩 ${myEntry.notice.scopeLabel}: ${myEntry.notice.reply}`);
                } else if (!nextNoticeSig) {
                  knownMyNoticeSigRef.current = '';
                }

                if (
                  nextPlanStatus &&
                  nextPlanStatus !== knownMyPlanStatusRef.current &&
                  (nextPlanStatus === 'approved' || nextPlanStatus === 'rejected')
                ) {
                  knownMyPlanStatusRef.current = nextPlanStatus;
                  const title =
                    nextPlanStatus === 'approved'
                      ? '야자메이트 · 주간 야자 신청 허락'
                      : '야자메이트 · 주간 야자 신청 반려';
                  const body =
                    myEntry.planner.teacherNote || '주간 야자 신청 처리 결과를 확인하세요.';
                  void sendDeviceNotification({
                    title,
                    body,
                    tag: `plan-${curId}`,
                    targetTab: 1,
                    targetRole: 'student',
                  });
                  showToast(`📋 ${title}`);
                } else if (nextPlanStatus) {
                  knownMyPlanStatusRef.current = nextPlanStatus;
                }
              }
            }
          }

          setState((prev) => {
            const existingPwMap = new Map(prev.users.map((u) => [u.id, u.pw]));
            const nextUsers = [...prev.users];
            const nextPlanners = { ...prev.planners };
            const nextStudyLogs = { ...prev.studyLogs };
            const nextTodos = { ...prev.todos };
            const nextNotices = isFullClassSnapshot ? {} : { ...prev.studentNotices };

            cloudStudents.forEach(({ user, planner, studyLogs, todos, notice }) => {
              const preservedPw = existingPwMap.get(user.id) || '1234';
              const idx = nextUsers.findIndex((u) => u.id === user.id);
              const mergedUser = { ...user, pw: preservedPw };
              if (idx >= 0) {
                nextUsers[idx] = mergedUser;
              } else {
                nextUsers.push(mergedUser);
              }
              nextPlanners[user.id] = planner;
              nextStudyLogs[user.id] = studyLogs;
              nextTodos[user.id] = todos;
              if (notice) {
                nextNotices[user.id] = notice;
              } else if (!isFullClassSnapshot) {
                delete nextNotices[user.id];
              }
            });

            return {
              ...prev,
              users: nextUsers,
              planners: nextPlanners,
              studyLogs: nextStudyLogs,
              todos: nextTodos,
              studentNotices: nextNotices,
            };
          });
        },
        onCancelRequestsSnapshot: (requests) => {
          if (!cancelHydratedRef.current) {
            knownCancelIdsRef.current = new Set(requests.map((r) => r.id));
            cancelHydratedRef.current = true;
          } else {
            const incomingNew = requests.filter(
              (r) =>
                !knownCancelIdsRef.current.has(r.id) &&
                !localCreatedCancelIdsRef.current.has(r.id)
            );
            knownCancelIdsRef.current = new Set(requests.map((r) => r.id));

            const isTeacherActive = stateRef.current.currentUserId === 'teacher';
            if (incomingNew.length > 0 && isTeacherActive) {
              const latest = incomingNew[incomingNew.length - 1];
              void sendDeviceNotification({
                title: '야자메이트 · 새 취소 쪽지 도착',
                body: `${latest.studentName}(${latest.studentId}) · ${latest.scopeLabel} (${latest.reason})`,
                tag: `cancel-${latest.id}`,
                targetTab: 2,
                targetRole: 'teacher',
              });
              showToast(
                `📩 새 쪽지: ${latest.studentName}(${latest.studentId}) 야자 취소 요청이 도착했습니다.`
              );
            }
          }

          setState((prev) => ({
            ...prev,
            cancelRequests: requests,
          }));
        },
        onUsersPrivateSnapshot: (records) => {
          const own = records.find((r) => r.uid === firebaseUid);
          if (own) {
            setCloudProfile(own);
            setLinkedStudentId(own.linkedUserId !== 'teacher' ? own.linkedUserId : null);
          }

          setState((prev) => {
            let nextState = prev;
            const userMap = new Map(prev.users.map((u) => [u.id, u]));
            records.forEach((rec) => {
              if (!rec.linkedUserId) return;
              const existing = userMap.get(rec.linkedUserId);
              if (existing) {
                userMap.set(rec.linkedUserId, {
                  ...existing,
                  pw: rec.customPw || existing.pw,
                });
              } else {
                const parsed = parseStudentId(rec.linkedUserId);
                userMap.set(rec.linkedUserId, {
                  id: rec.linkedUserId,
                  pw: rec.customPw || '1234',
                  role: rec.role,
                  name: rec.displayName || rec.linkedUserId,
                  grade: parsed.grade ?? 1,
                  classNum: parsed.classNum ?? 5,
                  number: parsed.number,
                  classLabel: rec.role === 'teacher' ? '1학년 5반 담임' : '1학년 5반',
                });
              }
            });
            nextState = {
              ...nextState,
              users: Array.from(userMap.values()),
            };
            records.forEach((rec) => {
              if (rec.linkedUserId && rec.linkedUserId !== 'teacher') {
                nextState = ensureUserRecordsInState(nextState, rec.linkedUserId);
              }
            });
            return nextState;
          });
        },
      }
    );

    return () => {
      unsubscribeCloud();
    };
  }, [authReady, firebaseUid, isCloudAdmin, hasClassMembership]);

  const stopNoise = useCallback(() => {
    if (noiseNodeRef.current) {
      try {
        noiseNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      noiseNodeRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
    }
    setNoiseOn(false);
  }, []);

  const toggleNoise = useCallback(() => {
    if (noiseOn) {
      stopNoise();
      showToast('백색소음을 껐습니다.');
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 0.25;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      whiteNoise.connect(ctx.destination);
      whiteNoise.start(0);
      audioCtxRef.current = ctx;
      noiseNodeRef.current = whiteNoise;
      setNoiseOn(true);
      showToast('집중용 브라운 노이즈(백색소음)를 켰습니다.');
    } catch {
      showToast('브라우저 오디오 정책으로 소리를 시작할 수 없습니다.');
    }
  }, [noiseOn, stopNoise, showToast]);

  // Countdown timer loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev > 1) return prev - 1;
        // Session completed
        setTimerRunning(false);
        const earnedMins = Math.max(1, Math.round(timerDurationSec / 60));
        const cur = stateRef.current;
        const uid = cur.currentUserId;
        if (uid && uid !== 'teacher') {
          const ensured = ensureUserRecordsInState(cur, uid);
          const prevLogs = ensured.studyLogs[uid];
          const nextState: AppState = {
            ...ensured,
            studyLogs: {
              ...ensured.studyLogs,
              [uid]: {
                ...prevLogs,
                [timerSubject]: (prevLogs[timerSubject] || 0) + earnedMins,
              },
            },
          };
          setState(nextState);
          syncStudentToCloud(nextState, uid, firebaseUser, isCloudAdmin, canCollaborate);
        }
        showToast(`집중 완료! [${timerSubject}] +${earnedMins}분 학습 기록에 누적되었습니다.`);
        return timerDurationSec;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    timerRunning,
    timerDurationSec,
    timerSubject,
    showToast,
    firebaseUser,
    isCloudAdmin,
    canCollaborate,
    syncStudentToCloud,
  ]);

  const currentUser = state.currentUserId
    ? state.users.find((u) => u.id === state.currentUserId) ?? null
    : null;

  const studentUsers = state.users.filter((u) => u.role === 'student');

  const loginAsUser = useCallback(
    (userId: string) => {
      setTimerRunning(false);
      stopNoise();
      setPasswordOpen(false);
      setState((prev) => {
        const ensured = ensureUserRecordsInState(prev, userId);
        const dayInfo = getEffectiveDayInfo();
        return {
          ...ensured,
          currentUserId: userId,
          activeTab: 0,
          selectedTeacherDay: dayInfo.weekdayKey,
        };
      });
    },
    [stopNoise]
  );

  const handleLogin = (id: string, pw: string): { ok: boolean; error?: string } => {
    const cleanId = id.trim();
    const cleanPw = pw.trim();
    const normalizedId = cleanId.toLowerCase();
    const matchedAccount = state.users.find(
      (u) => u.id.toLowerCase() === normalizedId || u.name === cleanId
    );
    if (!matchedAccount) {
      const msg = '등록된 5자리 학번(예: 10514), 이름 또는 teacher를 찾을 수 없습니다.';
      showToast(msg);
      return { ok: false, error: msg };
    }
    if (matchedAccount.pw !== cleanPw) {
      const msg = '비밀번호가 일치하지 않습니다. (초기 비밀번호: 1234)';
      showToast(msg);
      return { ok: false, error: msg };
    }
    loginAsUser(matchedAccount.id);
    showToast(`환영합니다, ${matchedAccount.name}님.`);
    return { ok: true };
  };

  const handleGoogleNameOnboarding = (
    inferred: InferredIdentity,
    googleEmail: string,
    customPassword?: string
  ) => {
    const cleanPw = customPassword?.trim();
    const prev = stateRef.current;
    const existing = prev.users.find((u) => u.id === inferred.id);
    const assignedPw = cleanPw || existing?.pw || '1234';

    let nextState: AppState;
    if (existing) {
      const updatedUsers = cleanPw
        ? prev.users.map((u) => (u.id === existing.id ? { ...u, pw: cleanPw } : u))
        : prev.users;
      const ensured = ensureUserRecordsInState({ ...prev, users: updatedUsers }, existing.id);
      const dayInfoNow = getEffectiveDayInfo();
      nextState = {
        ...ensured,
        currentUserId: existing.id,
        activeTab: 0,
        selectedTeacherDay: dayInfoNow.weekdayKey,
      };
      setState(nextState);
      showToast(
        `${existing.name}님(${existing.id})으로 로그인되었습니다.${
          cleanPw ? ' 설정한 비밀번호가 클라우드에 저장되었습니다.' : ''
        }${googleEmail ? ` (${googleEmail})` : ''}`
      );
    } else {
      const nextUsers = [
        ...prev.users,
        {
          id: inferred.id,
          pw: assignedPw,
          role: inferred.role,
          name: inferred.name,
          grade: inferred.grade,
          classNum: inferred.classNum,
          number: inferred.number,
          classLabel: inferred.classLabel,
        },
      ];
      const ensured = ensureUserRecordsInState({ ...prev, users: nextUsers }, inferred.id);
      const dayInfoNow = getEffectiveDayInfo();
      nextState = {
        ...ensured,
        currentUserId: inferred.id,
        activeTab: 0,
        selectedTeacherDay: dayInfoNow.weekdayKey,
      };
      setState(nextState);
      showToast(
        `${inferred.classLabel} ${inferred.number ?? ''}번 ${inferred.name} · 아이디 ${
          inferred.id
        }가 자동 생성되었습니다.${cleanPw ? ' (비밀번호 설정 완료)' : ''}`
      );
    }

    if (inferred.role === 'student') {
      setLinkedStudentId(inferred.id);
    } else {
      setLinkedStudentId(null);
    }

    const activeFbUser = firebaseUser;
    if (activeFbUser && activeFbUser.emailVerified) {
      const effectiveRole: 'student' | 'teacher' =
        isCloudAdmin && inferred.role === 'teacher' ? 'teacher' : 'student';
      const resolvedEmail = googleEmail || activeFbUser.email || '';
      runCloudTask(
        (async () => {
          await upsertUserPrivate({
            uid: activeFbUser.uid,
            email: resolvedEmail,
            displayName: inferred.name,
            linkedUserId: inferred.id,
            role: inferred.role,
            customPw: assignedPw,
            isAdminUser: isCloudAdmin,
          });
          setCloudProfile({
            uid: activeFbUser.uid,
            email: resolvedEmail,
            displayName: inferred.name,
            linkedUserId: inferred.id,
            classId: CLASS_ID,
            role: effectiveRole,
            customPw: assignedPw,
          });
          await ensureInitialSeedForClass(activeFbUser.uid, isCloudAdmin);
          if (inferred.role === 'student') {
            const stuUser = nextState.users.find((u) => u.id === inferred.id);
            const planner = nextState.planners[inferred.id];
            const studyLogs = nextState.studyLogs[inferred.id];
            const todos = nextState.todos[inferred.id] || [];
            if (stuUser && planner && studyLogs) {
              await ensureStudentRecordExists({
                user: stuUser,
                ownerUid: isCloudAdmin ? 'unclaimed' : activeFbUser.uid,
                updatedByUid: activeFbUser.uid,
                planner,
                studyLogs,
                todos,
                notice: nextState.studentNotices[inferred.id] ?? null,
              });
            }
          }
        })()
      );
    }
  };

  const handleLogout = () => {
    setTimerRunning(false);
    stopNoise();
    setPasswordOpen(false);
    void googleSignOut();
    setState((prev) => ({ ...prev, currentUserId: null }));
    showToast('로그아웃되었습니다.');
  };

  const dayInfo = getEffectiveDayInfo();
  const periodInfo = getSchedulePeriodStatus(nowTick);
  const resolvedAnn = getResolvedAnnouncement(state.announcement, dayInfo);

  const pendingPlannersCount = studentUsers.filter(
    (s) => state.planners[s.id]?.status === 'pending'
  ).length;
  const pendingCancelsCount = state.cancelRequests.length;
  const studentUnreadNoticeCount =
    currentUser?.role === 'student' && state.studentNotices[currentUser.id] ? 1 : 0;

  useEffect(() => {
    if (!currentUser) {
      updateAppBadge(0);
      return;
    }
    if (currentUser.role === 'teacher') {
      updateAppBadge(pendingCancelsCount + pendingPlannersCount);
    } else {
      updateAppBadge(studentUnreadNoticeCount);
    }
  }, [currentUser, pendingCancelsCount, pendingPlannersCount, studentUnreadNoticeCount]);

  const navItems =
    currentUser?.role === 'student'
      ? [
          { idx: 0, label: '집중 타이머 & 플래너', icon: Timer },
          { idx: 1, label: '주간 야자 신청', icon: CalendarCheck },
          { idx: 2, label: '내 학습 통계 & 보고서', icon: BarChart3 },
          {
            idx: 3,
            label: '오늘 야자 빼기',
            icon: Mail,
            count: studentUnreadNoticeCount,
          },
        ]
      : [
          {
            idx: 0,
            label: '야자 출석률 & 신청 허락',
            icon: CalendarCheck,
            count: pendingPlannersCount,
          },
          {
            idx: 1,
            label: '취소 쪽지 & 채플 공지',
            icon: Mail,
            count: pendingCancelsCount,
          },
        ];

  const activeNavLabel =
    navItems.find((item) => item.idx === state.activeTab)?.label || navItems[0]?.label || '';

  return (
    <>
      {!currentUser ? (
        <AuthScreen
          darkMode={state.darkMode}
          announcement={state.announcement}
          users={state.users}
          onToggleDark={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
          onOpenSchedule={() => setScheduleOpen(true)}
          onLogin={handleLogin}
          onCompleteGoogleNameOnboarding={handleGoogleNameOnboarding}
        />
      ) : (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
          {/* Desktop Left Workspace Sidebar (256px) */}
          <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
              <img
                src="/logo.png"
                alt="로고"
                className="w-8 h-8 rounded-lg shrink-0 object-cover shadow-xs"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/icon.svg';
                }}
              />
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                1학년 5반
              </span>
            </div>

            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 space-y-0.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                1학년 5반 · 담임 계동진
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {currentUser.role === 'teacher'
                  ? currentUser.name
                  : `${currentUser.id} ${currentUser.name}`}
              </div>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = state.activeTab === item.idx;
                return (
                  <button
                    key={item.idx}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, activeTab: item.idx }))}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && item.count > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-red-600 dark:text-red-400 shrink-0">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">

              <button
                type="button"
                onClick={() => setPasswordOpen(true)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                비밀번호 변경
              </button>

              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {state.darkMode ? (
                  <Sun className="w-4 h-4 shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 shrink-0" />
                )}
                {state.darkMode ? '라이트 모드' : '다크 모드'}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                로그아웃
              </button>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
            {/* Top Header Bar (Clean single-row contract) */}
            <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
                <div className="lg:hidden flex items-center gap-2 shrink-0">
                  <img
                    src="/logo.png"
                    alt="로고"
                    className="w-7 h-7 rounded-md shrink-0 object-cover shadow-xs"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/icon.svg';
                    }}
                  />
                </div>
                <span className="hidden lg:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                  1학년 5반
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  /
                </span>
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {activeNavLabel}
                </span>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num whitespace-nowrap">
                  <span>{formatClockDateTime(nowTick, dayInfo.dayChar)}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      periodInfo.tone === 'active'
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : periodInfo.tone === 'meal'
                          ? 'text-amber-600 dark:text-amber-400 font-semibold'
                          : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    {periodInfo.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <NotificationButton onShowToast={showToast} />
                  <PWAInstallButton />
                  <button
                    type="button"
                    onClick={() => setScheduleOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    일과 시간표
                  </button>
                </div>
              </div>
            </header>

            {/* Mobile Navigation & Utility Strip (Non-sticky to preserve mobile viewport) */}
            <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {currentUser.role === 'teacher'
                    ? `${currentUser.name} (담임)`
                    : `${currentUser.id} ${currentUser.name}`}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <NotificationButton compact onShowToast={showToast} />
                  <button
                    type="button"
                    onClick={() => setPasswordOpen(true)}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700"
                  >
                    비번변경
                  </button>
                  <button
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700"
                  >
                    {state.darkMode ? '라이트' : '다크'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400"
                  >
                    로그아웃
                  </button>
                </div>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {navItems.map((item) => {
                  const active = state.activeTab === item.idx;
                  return (
                    <button
                      key={item.idx}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, activeTab: item.idx }))}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                      {item.count !== undefined && item.count > 0 ? ` (${item.count})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Content Viewport */}
            <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
              {/* Unboxed Announcement Bar */}
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p
                    className={`text-sm font-semibold ${
                      resolvedAnn.tone === 'cancelled'
                        ? 'text-red-600 dark:text-red-400'
                        : resolvedAnn.tone === 'chapel'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {resolvedAnn.text}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{resolvedAnn.sub}</p>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                    resolvedAnn.tone === 'cancelled'
                      ? 'text-red-600 dark:text-red-400'
                      : resolvedAnn.tone === 'chapel'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {resolvedAnn.tag}
                </span>
              </div>

              {currentUser.role === 'student' ? (
                <StudentDashboard
                  user={currentUser}
                  activeTab={state.activeTab}
                  planner={state.planners[currentUser.id]}
                  studyLogs={state.studyLogs[currentUser.id]}
                  todos={state.todos[currentUser.id] || []}
                  notice={state.studentNotices[currentUser.id]}
                  timerSubject={timerSubject}
                  timerDurationSec={timerDurationSec}
                  timerRemainingSec={timerRemainingSec}
                  timerRunning={timerRunning}
                  noiseOn={noiseOn}
                  onSelectSubject={(s) => setTimerSubject(s)}
                  onSetPreset={(sec) => {
                    setTimerRunning(false);
                    setTimerDurationSec(sec);
                    setTimerRemainingSec(sec);
                  }}
                  onToggleTimer={() => setTimerRunning((prev) => !prev)}
                  onResetTimer={() => {
                    setTimerRunning(false);
                    setTimerRemainingSec(timerDurationSec);
                  }}
                  onToggleNoise={toggleNoise}
                  onAddTodo={(text) => {
                    const prev = stateRef.current;
                    const ensured = ensureUserRecordsInState(prev, currentUser.id);
                    const list = ensured.todos[currentUser.id] || [];
                    const nextState: AppState = {
                      ...ensured,
                      todos: {
                        ...ensured.todos,
                        [currentUser.id]: [
                          ...list,
                          { id: `todo_${Date.now()}`, text, done: false },
                        ],
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      currentUser.id,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                  }}
                  onToggleTodo={(tid) => {
                    const prev = stateRef.current;
                    const list = prev.todos[currentUser.id] || [];
                    const nextState: AppState = {
                      ...prev,
                      todos: {
                        ...prev.todos,
                        [currentUser.id]: list.map((item) =>
                          item.id === tid ? { ...item, done: !item.done } : item
                        ),
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      currentUser.id,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                  }}
                  onDeleteTodo={(tid) => {
                    const prev = stateRef.current;
                    const list = prev.todos[currentUser.id] || [];
                    const nextState: AppState = {
                      ...prev,
                      todos: {
                        ...prev.todos,
                        [currentUser.id]: list.filter((item) => item.id !== tid),
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      currentUser.id,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                  }}
                  onTogglePeriod={(day: Weekday, period: 'p1' | 'p2') => {
                    const prev = stateRef.current;
                    const ensured = ensureUserRecordsInState(prev, currentUser.id);
                    const pl = ensured.planners[currentUser.id];
                    const dp = pl.days[day];
                    const nextDp = { ...dp, [period]: !dp[period] };
                    const nextState: AppState = {
                      ...ensured,
                      planners: {
                        ...ensured.planners,
                        [currentUser.id]: {
                          ...pl,
                          days: { ...pl.days, [day]: nextDp },
                        },
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      currentUser.id,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                  }}
                  onSubmitWeeklyPlan={(notes) => {
                    const prev = stateRef.current;
                    const ensured = ensureUserRecordsInState(prev, currentUser.id);
                    const pl = ensured.planners[currentUser.id];
                    const nextDays = { ...pl.days };
                    (Object.keys(notes) as Weekday[]).forEach((dk) => {
                      nextDays[dk] = {
                        ...nextDays[dk],
                        note: notes[dk].trim(),
                      };
                    });
                    const nextState: AppState = {
                      ...ensured,
                      planners: {
                        ...ensured.planners,
                        [currentUser.id]: {
                          ...pl,
                          days: nextDays,
                          status: 'pending',
                        },
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      currentUser.id,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                    showToast('계동진 담임선생님께 주간 야자 신청 허락 요청을 보냈습니다.');
                  }}
                  onSubmitCancelRequest={(scope: CancelScope, reason: string) => {
                    const scopeLabels: Record<CancelScope, string> = {
                      all: '오늘 야자 전체 취소 (1·2교시 빼기)',
                      p1: '오늘 야자 1교시만 빼기 (18:40~19:30)',
                      p2: '오늘 야자 2교시만 빼기 (19:40~20:30)',
                    };
                    const now = new Date();
                    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
                      now.getMinutes()
                    ).padStart(2, '0')}`;
                    const newReq: CancelRequest = {
                      id: `req_${Date.now()}`,
                      studentId: currentUser.id,
                      studentName: currentUser.name,
                      day: dayInfo.weekdayKey,
                      scope,
                      scopeLabel: scopeLabels[scope],
                      reason,
                      createdAt: timeLabel,
                    };
                    localCreatedCancelIdsRef.current.add(newReq.id);
                    setState((prev) => ({
                      ...prev,
                      cancelRequests: [...prev.cancelRequests, newReq],
                    }));
                    if (canCollaborate && firebaseUser) {
                      runCloudTask(createCancelRequestDoc(newReq, firebaseUser.uid));
                    }
                    showToast('계동진 담임선생님 쪽지함으로 야자 취소 요청을 보냈습니다.');
                  }}
                  onDismissNotice={() => {
                    const prev = stateRef.current;
                    const nextNotices = { ...prev.studentNotices };
                    delete nextNotices[currentUser.id];
                    const nextState: AppState = { ...prev, studentNotices: nextNotices };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      currentUser.id,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                  }}
                  onShowToast={showToast}
                />
              ) : (
                <TeacherDashboard
                  activeTab={state.activeTab}
                  selectedDay={state.selectedTeacherDay}
                  filterMode={state.teacherFilterMode}
                  students={studentUsers}
                  planners={state.planners}
                  seatingLayout={state.seatingLayout}
                  cancelRequests={state.cancelRequests}
                  announcement={state.announcement}
                  draftAnnouncement={state.draftAnnouncement}
                  onSelectDay={(day) =>
                    setState((prev) => ({ ...prev, selectedTeacherDay: day }))
                  }
                  onSetFilterMode={(mode) =>
                    setState((prev) => ({ ...prev, teacherFilterMode: mode }))
                  }
                  onSetStudentAtt={(userId, status) => {
                    const prev = stateRef.current;
                    const ensured = ensureUserRecordsInState(prev, userId);
                    const dCur = ensured.selectedTeacherDay;
                    const pl = ensured.planners[userId];
                    const nextState: AppState = {
                      ...ensured,
                      planners: {
                        ...ensured.planners,
                        [userId]: {
                          ...pl,
                          dailyAttendance: { ...pl.dailyAttendance, [dCur]: status },
                        },
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      userId,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                  }}
                  onSwapSeats={(r1, c1, r2, c2) => {
                    const prev = stateRef.current;
                    const layout = prev.seatingLayout;
                    const id1 = layout[r1]?.[c1];
                    const id2 = layout[r2]?.[c2];
                    if (!id1 || !id2) return;
                    const u1 = prev.users.find((u) => u.id === id1);
                    const u2 = prev.users.find((u) => u.id === id2);
                    const nextLayout = prev.seatingLayout.map((row) => [...row]);
                    const temp = nextLayout[r1][c1];
                    nextLayout[r1][c1] = nextLayout[r2][c2];
                    nextLayout[r2][c2] = temp;
                    setState((cur) => ({ ...cur, seatingLayout: nextLayout }));
                    if (canCollaborate && firebaseUser) {
                      runCloudTask(
                        saveClassSettings({
                          announcement: prev.announcement,
                          seatingLayout: nextLayout,
                          uid: firebaseUser.uid,
                        })
                      );
                    }
                    if (u1 && u2) {
                      showToast(`${u1.name}(${u1.id}) ↔ ${u2.name}(${u2.id}) 자리를 바꿨습니다.`);
                    } else {
                      showToast('선택한 두 좌석의 자리를 바꿨습니다.');
                    }
                  }}
                  onResetSeats={() => {
                    const prev = stateRef.current;
                    const resetLayout = CLASS_105_SEATING_LAYOUT.map((row) => [...row]);
                    setState((cur) => ({
                      ...cur,
                      seatingLayout: resetLayout,
                    }));
                    if (canCollaborate && firebaseUser) {
                      runCloudTask(
                        saveClassSettings({
                          announcement: prev.announcement,
                          seatingLayout: resetLayout,
                          uid: firebaseUser.uid,
                        })
                      );
                    }
                    showToast('1학년 5반 기본 자리 배치도로 복원되었습니다.');
                  }}
                  onSetAllPresent={() => {
                    const prev = stateRef.current;
                    const dCur = prev.selectedTeacherDay;
                    let nextState = prev;
                    const allStudents = prev.users.filter((u) => u.role === 'student');
                    allStudents.forEach((stu) => {
                      nextState = ensureUserRecordsInState(nextState, stu.id);
                      const pl = nextState.planners[stu.id];
                      nextState = {
                        ...nextState,
                        planners: {
                          ...nextState.planners,
                          [stu.id]: {
                            ...pl,
                            dailyAttendance: { ...pl.dailyAttendance, [dCur]: 'present' },
                          },
                        },
                      };
                    });
                    setState(nextState);
                    if (canCollaborate && firebaseUser) {
                      runCloudTask(
                        Promise.all(
                          allStudents.map((stu) =>
                            saveStudentRecord({
                              user: stu,
                              ownerUid: isCloudAdmin ? 'unclaimed' : firebaseUser.uid,
                              updatedByUid: firebaseUser.uid,
                              planner: nextState.planners[stu.id],
                              studyLogs: nextState.studyLogs[stu.id],
                              todos: nextState.todos[stu.id] || [],
                              notice: nextState.studentNotices[stu.id] ?? null,
                            })
                          )
                        )
                      );
                    }
                    showToast(
                      `${prev.selectedTeacherDay}요일 전체 학생(${studentUsers.length}명) 등교 처리가 완료되었습니다.`
                    );
                  }}
                  onApproveWeeklyPlan={(userId) => {
                    const prev = stateRef.current;
                    const ensured = ensureUserRecordsInState(prev, userId);
                    const nextState: AppState = {
                      ...ensured,
                      planners: {
                        ...ensured.planners,
                        [userId]: {
                          ...ensured.planners[userId],
                          status: 'approved',
                          teacherNote: '계동진 담임선생님 허락 완료',
                        },
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      userId,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                    showToast('학생의 주간 야자 신청을 허락(승인)했습니다.');
                  }}
                  onRejectWeeklyPlan={(userId) => {
                    const prev = stateRef.current;
                    const ensured = ensureUserRecordsInState(prev, userId);
                    const nextState: AppState = {
                      ...ensured,
                      planners: {
                        ...ensured.planners,
                        [userId]: {
                          ...ensured.planners[userId],
                          status: 'rejected',
                          teacherNote: '일정 재확인 후 다시 제출해 주세요.',
                        },
                      },
                    };
                    setState(nextState);
                    syncStudentToCloud(
                      nextState,
                      userId,
                      firebaseUser,
                      isCloudAdmin,
                      canCollaborate
                    );
                    showToast('학생의 주간 야자 신청을 반려했습니다.');
                  }}
                  onHandleCancelRequest={(reqId, decision, reply) => {
                    const prev = stateRef.current;
                    const reqObj = prev.cancelRequests.find((r) => r.id === reqId);
                    if (!reqObj) return;
                    const approved = decision === 'approve';
                    const replyText =
                      reply.trim() ||
                      (approved
                        ? '확인했습니다. 조심해서 귀가하세요.'
                        : '금일은 학급 일정상 야자에 참여해야 합니다.');

                    let nextState = prev;
                    if (approved) {
                      nextState = ensureUserRecordsInState(prev, reqObj.studentId);
                      const pl = nextState.planners[reqObj.studentId];
                      const dp = { ...pl.days[reqObj.day] };
                      let nextAtt = pl.dailyAttendance[reqObj.day];

                      if (reqObj.scope === 'all') {
                        dp.p1 = false;
                        dp.p2 = false;
                        nextAtt = 'absent';
                      } else if (reqObj.scope === 'p1') {
                        dp.p1 = false;
                        if (!dp.p2) nextAtt = 'absent';
                      } else if (reqObj.scope === 'p2') {
                        dp.p2 = false;
                        nextAtt = dp.p1 ? 'early' : 'absent';
                      }

                      nextState = {
                        ...nextState,
                        planners: {
                          ...nextState.planners,
                          [reqObj.studentId]: {
                            ...pl,
                            days: { ...pl.days, [reqObj.day]: dp },
                            dailyAttendance: { ...pl.dailyAttendance, [reqObj.day]: nextAtt },
                          },
                        },
                      };
                    }

                    nextState = {
                      ...nextState,
                      studentNotices: {
                        ...nextState.studentNotices,
                        [reqObj.studentId]: {
                          approved,
                          scopeLabel: reqObj.scopeLabel,
                          reply: replyText,
                        },
                      },
                      cancelRequests: nextState.cancelRequests.filter(
                        (item) => item.id !== reqId
                      ),
                    };

                    setState(nextState);
                    if (canCollaborate && firebaseUser) {
                      runCloudTask(deleteCancelRequestDoc(reqId));
                      syncStudentToCloud(
                        nextState,
                        reqObj.studentId,
                        firebaseUser,
                        isCloudAdmin,
                        canCollaborate
                      );
                    }

                    showToast(
                      approved
                        ? '요건을 들어주어 야자 취소 및 출석률이 반영되었고 쪽지가 자동 삭제되었습니다.'
                        : '요청을 거절했으며 쪽지가 자동 삭제되었습니다.'
                    );
                  }}
                  onSetDraftAnnMode={(mode: AnnouncementMode) => {
                    setState((prev) => ({
                      ...prev,
                      draftAnnouncement: {
                        ...prev.draftAnnouncement,
                        mode,
                        isCancelled: mode === 'chapel_cancelled',
                      },
                    }));
                  }}
                  onSetDraftAnnCustomText={(text: string) => {
                    setState((prev) => ({
                      ...prev,
                      draftAnnouncement: {
                        ...prev.draftAnnouncement,
                        customText: text,
                      },
                    }));
                  }}
                  onApplyAnnouncement={() => {
                    const prev = stateRef.current;
                    const nextAnn = { ...prev.draftAnnouncement };
                    localAnnSigRef.current = JSON.stringify(nextAnn);
                    setState((cur) => ({
                      ...cur,
                      announcement: nextAnn,
                    }));
                    if (canCollaborate && firebaseUser) {
                      runCloudTask(
                        saveClassSettings({
                          announcement: nextAnn,
                          seatingLayout: prev.seatingLayout,
                          uid: firebaseUser.uid,
                        })
                      );
                    }
                    showToast('선택한 공지사항이 상단 배너에 최종 적용되었습니다.');
                  }}
                  onRevertAnnouncement={() => {
                    setState((prev) => ({
                      ...prev,
                      draftAnnouncement: { ...prev.announcement },
                    }));
                    showToast('선택 사항을 현재 게시 중인 공지 상태로 되돌렸습니다.');
                  }}
                  onSendDirectNotice={(targetId, message) => {
                    const cleanMsg = message.trim().slice(0, 280);
                    if (!cleanMsg) return;
                    const prev = stateRef.current;
                    const allStudents = prev.users.filter((u) => u.role === 'student');
                    const targets =
                      targetId === 'all'
                        ? allStudents
                        : allStudents.filter((u) => u.id === targetId);
                    if (targets.length === 0) return;

                    let nextState = prev;
                    const nextNotices = { ...prev.studentNotices };
                    targets.forEach((stu) => {
                      nextState = ensureUserRecordsInState(nextState, stu.id);
                      nextNotices[stu.id] = {
                        approved: true,
                        scopeLabel: '담임선생님 쪽지',
                        reply: cleanMsg,
                      };
                    });
                    nextState = {
                      ...nextState,
                      studentNotices: nextNotices,
                    };
                    setState(nextState);

                    if (canCollaborate && firebaseUser) {
                      runCloudTask(
                        Promise.all(
                          targets.map((stu) =>
                            saveStudentRecord({
                              user: stu,
                              ownerUid: isCloudAdmin ? 'unclaimed' : firebaseUser.uid,
                              updatedByUid: firebaseUser.uid,
                              planner: nextState.planners[stu.id],
                              studyLogs: nextState.studyLogs[stu.id],
                              todos: nextState.todos[stu.id] || [],
                              notice: nextNotices[stu.id],
                            })
                          )
                        )
                      );
                    }

                    showToast(
                      targetId === 'all'
                        ? `1학년 5반 전체 학생(${targets.length}명)에게 알림 쪽지를 보냈습니다.`
                        : `${targets[0].name}(${targets[0].id}) 학생에게 알림 쪽지를 보냈습니다.`
                    );
                  }}
                  onShowToast={showToast}
                />
              )}
            </main>
          </div>
        </div>
      )}

      <ScheduleModal
        open={scheduleOpen}
        now={nowTick}
        onClose={() => setScheduleOpen(false)}
      />

      <PasswordModal
        open={passwordOpen}
        user={currentUser}
        onChangePassword={(currentPw, newPw) => {
          if (!currentUser) {
            return { ok: false, error: '로그인 상태를 확인할 수 없습니다.' };
          }
          if (currentUser.pw !== currentPw) {
            return { ok: false, error: '현재 비밀번호가 일치하지 않습니다.' };
          }
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) =>
              u.id === currentUser.id ? { ...u, pw: newPw } : u
            ),
          }));
          if (
            firebaseUser &&
            firebaseUser.emailVerified &&
            (cloudProfile?.linkedUserId === currentUser.id || isCloudAdmin)
          ) {
            if (cloudProfile && cloudProfile.linkedUserId === currentUser.id) {
              runCloudTask(updateCloudPassword(firebaseUser.uid, newPw));
            } else {
              runCloudTask(
                upsertUserPrivate({
                  uid: firebaseUser.uid,
                  email: firebaseUser.email || '',
                  displayName: currentUser.name,
                  linkedUserId: currentUser.id,
                  role: currentUser.role,
                  customPw: newPw,
                  isAdminUser: isCloudAdmin,
                })
              );
            }
          }
          showToast(
            `${currentUser.name}님의 비밀번호가 변경되었습니다. 다른 기기에서도 Google 로그인 시 자동 동기화됩니다.`
          );
          return { ok: true };
        }}
        onClose={() => setPasswordOpen(false)}
      />

      <OfflineIndicator />

      {/* Clean Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="px-4 py-3 rounded-lg bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 text-xs font-medium shadow-lg"
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
