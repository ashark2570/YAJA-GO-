import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { DAILY_SCHEDULE, User } from '../types/yaja';

interface ScheduleModalProps {
  open: boolean;
  now: Date;
  onClose: () => void;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({ open, now, onClose }) => {
  if (!open) return null;
  const currentMin = now.getHours() * 60 + now.getMinutes();

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              2026학년도 일과 운영 시간표
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              교무기획부 (2026.10.15 기준) · 1학년 야자 1·2교시 운영
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            닫기
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 font-semibold">일과 내용</th>
                <th className="py-2.5 px-3 font-semibold font-mono-num">일과 시간</th>
                <th className="py-2.5 px-3 font-semibold">비고</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {DAILY_SCHEDULE.map((row) => {
                const isNow =
                  row.startMin !== undefined &&
                  row.endMin !== undefined &&
                  currentMin >= row.startMin &&
                  currentMin < row.endMin;

                return (
                  <tr
                    key={`${row.title}-${row.time}`}
                    className={
                      isNow
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                        : row.kind === 'yaja'
                          ? 'bg-slate-50/80 dark:bg-slate-800/40 font-medium text-slate-900 dark:text-slate-100'
                          : row.kind === 'meal'
                            ? 'bg-amber-50/50 dark:bg-amber-950/20 text-slate-800 dark:text-slate-200'
                            : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    <td className="py-2.5 px-3">
                      <span>{row.title}</span>
                      {isNow && (
                        <span className="ml-2 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                          (현재 시간)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num whitespace-nowrap">{row.time}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">
                      {row.note}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface PasswordModalProps {
  open: boolean;
  user: User | null;
  onChangePassword: (currentPw: string, newPw: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export const PasswordModal: React.FC<PasswordModalProps> = ({
  open,
  user,
  onChangePassword,
  onClose,
}) => {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open || !user) return null;

  const resetAndClose = () => {
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setShowCurrent(false);
    setShowNew(false);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNew = newPw.trim();
    if (!currentPw.trim()) {
      setErrorMsg('현재 비밀번호를 입력해 주세요.');
      return;
    }
    if (trimmedNew.length < 4) {
      setErrorMsg('새 비밀번호는 4자 이상 입력해 주세요.');
      return;
    }
    if (trimmedNew !== confirmPw.trim()) {
      setErrorMsg('새 비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    if (currentPw.trim() === trimmedNew) {
      setErrorMsg('현재 비밀번호와 다른 새 비밀번호를 입력해 주세요.');
      return;
    }

    const res = onChangePassword(currentPw.trim(), trimmedNew);
    if (!res.ok) {
      setErrorMsg(res.error || '비밀번호 변경에 실패했습니다.');
      return;
    }
    resetAndClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                비밀번호 변경
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {user.role === 'teacher' ? user.name : `${user.id} ${user.name}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            닫기
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="current-pw-input"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              현재 비밀번호
            </label>
            <div className="relative">
              <input
                id="current-pw-input"
                type={showCurrent ? 'text' : 'password'}
                value={currentPw}
                onChange={(e) => {
                  setCurrentPw(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="현재 비밀번호 입력 (초기: 1234)"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((prev) => !prev)}
                aria-label={showCurrent ? '비밀번호 숨기기' : '비밀번호 보기'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-pw-input"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              새 비밀번호 (4자 이상)
            </label>
            <div className="relative">
              <input
                id="new-pw-input"
                type={showNew ? 'text' : 'password'}
                value={newPw}
                onChange={(e) => {
                  setNewPw(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="새 비밀번호 입력"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? '새 비밀번호 숨기기' : '새 비밀번호 보기'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-pw-input"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
            >
              새 비밀번호 확인
            </label>
            <input
              id="confirm-pw-input"
              type={showNew ? 'text' : 'password'}
              value={confirmPw}
              onChange={(e) => {
                setConfirmPw(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="새 비밀번호 다시 입력"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
          </div>

          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
            >
              비밀번호 변경 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
