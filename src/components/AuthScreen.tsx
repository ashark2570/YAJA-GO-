import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Clock,
  Loader2,
  Mail,
  Moon,
  Sun,
  UserPlus,
} from 'lucide-react';
import {
  formatClockDateTime,
  getEffectiveDayInfo,
  getResolvedAnnouncement,
  getSchedulePeriodStatus,
  inferUserFromName,
} from '../utils/yajaLogic';
import { AnnouncementConfig, User } from '../types/yaja';
import { PWAInstallButton } from './PWAInstallButton';
import { supabase } from '../utils/supabaseClient';

interface AuthScreenProps {
  darkMode: boolean;
  announcement: AnnouncementConfig;
  users: User[];
  onToggleDark: () => void;
  onOpenSchedule: () => void;
  onLogin: (id: string, pw: string) => { ok: boolean; error?: string };
  onCompleteGoogleNameOnboarding?: (inferred: any, email: string, pw?: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  darkMode,
  announcement,
  users,
  onToggleDark,
  onOpenSchedule,
  onLogin,
  onCompleteGoogleNameOnboarding,
}) => {
  const [authTab, setAuthTab] = useState<'email-login' | 'email-signup'>('email-login');

  // Email login state
  const [emailLoginVal, setEmailLoginVal] = useState('');
  const [emailLoginPw, setEmailLoginPw] = useState('');
  const [emailLoginErr, setEmailLoginErr] = useState<string | null>(null);
  const [emailLoginLoading, setEmailLoginLoading] = useState(false);

  // Email signup state
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupErr, setSignupErr] = useState<string | null>(null);
  const [signupSuccessMsg, setSignupSuccessMsg] = useState<string | null>(null);
  const [signupLoading, setSignupLoading] = useState(false);

  const dayInfo = getEffectiveDayInfo();
  const periodInfo = getSchedulePeriodStatus(dayInfo.now);
  const resolvedAnn = getResolvedAnnouncement(announcement, dayInfo);

  const handleEmailLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailLoginErr(null);
    if (!emailLoginVal.trim() || !emailLoginPw.trim()) {
      setEmailLoginErr('이메일과 비밀번호를 모두 입력해 주세요.');
      return;
    }
    setEmailLoginLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLoginVal.trim(),
        password: emailLoginPw.trim(),
      });
      if (error) throw error;
      if (data?.session?.user) {
        const userEmail = data.session.user.email || emailLoginVal;
        const meta = data.session.user.user_metadata || {};
        const fullName = meta.full_name || meta.name || userEmail.split('@')[0];
        const inferred = inferUserFromName(fullName, users);
        if (inferred && onCompleteGoogleNameOnboarding) {
          onCompleteGoogleNameOnboarding(inferred, userEmail, emailLoginPw);
        } else {
          const matched = users.find((u) => u.name === fullName) || users[0];
          if (matched) {
            onLogin(matched.id, matched.pw);
          }
        }
      }
    } catch (err: any) {
      setEmailLoginErr(err.message || '이메일 로그인 중 오류가 발생했습니다.');
    } finally {
      setEmailLoginLoading(false);
    }
  };

  const handleEmailSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupErr(null);
    setSignupSuccessMsg(null);
    if (!signupEmail.trim() || !signupPassword.trim() || !signupName.trim()) {
      setSignupErr('이메일, 비밀번호, 이름을 모두 입력해 주세요.');
      return;
    }
    if (signupPassword.length < 6) {
      setSignupErr('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    setSignupLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: signupEmail.trim(),
        password: signupPassword.trim(),
        options: {
          data: {
            full_name: signupName.trim(),
          },
        },
      });
      if (error) throw error;
      setSignupSuccessMsg(
        '회원가입 요청이 완료되었습니다! 입력하신 이메일로 인증 메일이 발송되었으니 확인 후 로그인해 주세요.'
      );
    } catch (err: any) {
      setSignupErr(err.message || '회원가입 중 오류가 발생했습니다.');
    } finally {
      setSignupLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/20 to-slate-100 dark:from-slate-950 dark:via-emerald-950/10 dark:to-slate-900 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img
              src="/logo.png"
              alt="야자고 로고"
              className="w-9 h-9 rounded-xl shrink-0 object-cover shadow-sm ring-2 ring-emerald-500/20"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/icon.svg';
              }}
            />
            <div className="flex flex-col">
              <span className="text-base font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                야자고 <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold">1-5</span>
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono-num whitespace-nowrap bg-slate-100 dark:bg-slate-800/60 px-3.5 py-1.5 rounded-lg">
            <span>{formatClockDateTime(dayInfo.now, dayInfo.dayChar)}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                periodInfo.tone === 'active'
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : periodInfo.tone === 'meal'
                    ? 'text-amber-600 dark:text-amber-400 font-bold'
                    : 'text-slate-700 dark:text-slate-300 font-medium'
              }
            >
              {periodInfo.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onOpenSchedule}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>일과 시간표</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left Information Section */}
        <section className="lg:col-span-6 space-y-8">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <span>1학년 5반 공식 관리 시스템</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15] [text-wrap:balance]">
              스마트한 야간자율학습 관리, <span className="text-emerald-600 dark:text-emerald-400">야자고</span>
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              Supabase 이메일 인증을 통한 회원가입 및 로그인으로 출결, 학습 플래너, 실시간 사유서 제출 및 공지사항을 안전하게 이용하세요.
            </p>
          </div>

          {/* Notice & Simulation Strip */}
          <div className="bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4 backdrop-blur-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-md ${
                  resolvedAnn.tone === 'chapel'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : resolvedAnn.tone === 'cancelled'
                      ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                      : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                }`}
              >
                {resolvedAnn.tag}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label="테마 전환"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />}
                  <span>{darkMode ? '라이트' : '다크'}</span>
                </button>
              </div>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">{resolvedAnn.text}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{resolvedAnn.sub}</p>
          </div>
        </section>

        {/* Right Auth Card UI (Email Login & Signup only) */}
        <section className="lg:col-span-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-8 sm:p-10 max-w-md w-full mx-auto shadow-xl shadow-slate-200/50 dark:shadow-none space-y-7 relative overflow-hidden">
            {/* Top Emblem Accent */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500"></div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="로고"
                  className="w-12 h-12 rounded-2xl object-cover shadow-md ring-2 ring-emerald-500/30"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/icon.svg';
                  }}
                />
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                    야자고 이메일 인증 포털
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    이메일 로그인 또는 회원가입을 진행해 주세요.
                  </p>
                </div>
              </div>
            </div>

            {/* 2-way Auth Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setAuthTab('email-login')}
                className={`py-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  authTab === 'email-login'
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>이메일 로그인</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('email-signup')}
                className={`py-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  authTab === 'email-signup'
                    ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>회원가입</span>
              </button>
            </div>

            {/* Tab 1: Email Login */}
            {authTab === 'email-login' && (
              <form onSubmit={handleEmailLoginSubmit} className="space-y-5">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      이메일 주소
                    </label>
                    <input
                      type="email"
                      required
                      value={emailLoginVal}
                      onChange={(e) => setEmailLoginVal(e.target.value)}
                      placeholder="예: student@gmail.com"
                      className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      비밀번호
                    </label>
                    <input
                      type="password"
                      required
                      value={emailLoginPw}
                      onChange={(e) => setEmailLoginPw(e.target.value)}
                      placeholder="비밀번호 입력"
                      className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>

                {emailLoginErr && (
                  <div className="px-4 py-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    <span className="leading-relaxed">{emailLoginErr}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={emailLoginLoading}
                  className="w-full py-3.5 px-4 text-sm font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {emailLoginLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                  <span>이메일 계정으로 로그인</span>
                </button>
              </form>
            )}

            {/* Tab 2: Email Signup */}
            {authTab === 'email-signup' && (
              <form onSubmit={handleEmailSignupSubmit} className="space-y-4">
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      이름 (실명)
                    </label>
                    <input
                      type="text"
                      required
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="예: 이건욱"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      이메일 주소
                    </label>
                    <input
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="예: student@gmail.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      비밀번호 (6자 이상)
                    </label>
                    <input
                      type="password"
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="비밀번호 설정"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {signupErr && (
                  <div className="px-4 py-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    <span className="leading-relaxed">{signupErr}</span>
                  </div>
                )}

                {signupSuccessMsg && (
                  <div className="px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span className="leading-relaxed">{signupSuccessMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={signupLoading}
                  className="w-full py-3.5 px-4 text-sm font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {signupLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserPlus className="w-4 h-4" />
                  )}
                  <span>회원가입 및 인증메일 발송</span>
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
