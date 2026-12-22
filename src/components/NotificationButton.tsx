import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, BellOff, BellRing, Volume2, VolumeX, X } from 'lucide-react';
import {
  DeviceNotificationPermission,
  getNotificationPermission,
  getSoundEnabled,
  isIOSDevice,
  isRunningStandalone,
  playNotificationChime,
  requestDeviceNotificationPermission,
  sendDeviceNotification,
  setSoundEnabled,
} from '../utils/notifications';

interface NotificationButtonProps {
  onShowToast: (msg: string) => void;
  compact?: boolean;
}

export const NotificationButton: React.FC<NotificationButtonProps> = ({
  onShowToast,
  compact = false,
}) => {
  const [permission, setPermission] = useState<DeviceNotificationPermission>(() =>
    getNotificationPermission()
  );
  const [soundOn, setSoundOn] = useState<boolean>(() => getSoundEnabled());
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const syncPermission = () => {
      setPermission(getNotificationPermission());
    };
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', syncPermission);
    return () => {
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', syncPermission);
    };
  }, []);

  const needsIOSInstall = isIOSDevice() && !isRunningStandalone();

  const handleEnable = async () => {
    if (needsIOSInstall) {
      setModalOpen(true);
      onShowToast('iPhone/iPad에서는 먼저 "홈 화면에 추가"로 앱을 설치해야 알림이 작동합니다.');
      return;
    }
    const next = await requestDeviceNotificationPermission();
    setPermission(next);
    if (next === 'granted') {
      playNotificationChime();
      await sendDeviceNotification({
        title: '야자메이트 알림 연결 완료',
        body: '이제 새 쪽지나 답장이 도착하면 이 기기로 바로 알려드립니다.',
        tag: 'yaja-test-welcome',
      });
      onShowToast('기기 알림이 활성화되었습니다.');
    } else if (next === 'denied') {
      onShowToast('브라우저에서 알림이 차단되어 있습니다. 사이트 설정에서 허용해 주세요.');
    } else if (next === 'unsupported') {
      onShowToast('이 브라우저에서는 기기 알림을 지원하지 않습니다.');
    }
  };

  const handleTest = async () => {
    const sent = await sendDeviceNotification({
      title: '야자메이트 테스트 알림',
      body: '쪽지가 도착하면 이런 형식으로 기기 알림이 표시됩니다.',
      tag: `yaja-test-${Date.now()}`,
    });
    if (sent) {
      onShowToast('테스트 알림을 보냈습니다.');
    } else {
      onShowToast('기기 알림 권한이 꺼져 있어 소리/화면 안내만 표시됩니다.');
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playNotificationChime();
    onShowToast(next ? '쪽지 도착 알림음을 켰습니다.' : '쪽지 도착 알림음을 껐습니다.');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={
          compact
            ? `px-2 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${
                permission === 'granted'
                  ? 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`
            : `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                permission === 'granted'
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                  : permission === 'denied'
                    ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`
        }
      >
        {!compact &&
          (permission === 'granted' ? (
            <BellRing className="w-3.5 h-3.5 shrink-0" />
          ) : permission === 'denied' ? (
            <BellOff className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Bell className="w-3.5 h-3.5 shrink-0" />
          ))}
        <span>
          {compact
            ? permission === 'granted'
              ? '알림 ON'
              : '알림'
            : permission === 'granted'
              ? '기기 알림 ON'
              : permission === 'denied'
                ? '알림 차단됨'
                : '기기 알림 켜기'}
        </span>
      </button>

      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setModalOpen(false)}
          >
          <div
            className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  쪽지 · 공지 기기 알림 설정
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">현재 기기 알림 상태</span>
                <span
                  className={`font-bold ${
                    permission === 'granted'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : permission === 'denied'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {permission === 'granted'
                    ? '허용됨 (실시간 알림 수신)'
                    : permission === 'denied'
                      ? '차단됨 (브라우저 설정 필요)'
                      : permission === 'unsupported'
                        ? '브라우저 미지원'
                        : '대기 중 (허용 필요)'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                새 야자 취소 요청 쪽지, 담임선생님 답장/쪽지, 주간 야자 승인 결과, 학급 공지가
                도착하면 기기 알림 배너와 알림음으로 바로 알려드립니다.
              </p>
              {needsIOSInstall && (
                <p className="text-amber-700 dark:text-amber-300 font-medium leading-relaxed">
                  iPhone / iPad에서는 Safari 공유 버튼 → &quot;홈 화면에 추가&quot;로 앱을 설치한 뒤
                  홈 화면 아이콘으로 실행해야 알림이 작동합니다.
                </p>
              )}
              {permission === 'denied' && (
                <p className="text-red-600 dark:text-red-400 leading-relaxed">
                  주소창 왼쪽 자물쇠/설정 아이콘 또는 휴대폰 앱 알림 설정에서 이 사이트의 알림 권한을
                  &quot;허용&quot;으로 바꾼 뒤 다시 눌러 주세요.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {permission !== 'granted' ? (
                <button
                  type="button"
                  onClick={() => {
                    void handleEnable();
                  }}
                  className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  이 기기에서 알림 허용하기
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void handleTest();
                  }}
                  className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  테스트 알림 보내보기
                </button>
              )}

              <button
                type="button"
                onClick={toggleSound}
                className="w-full flex items-center justify-between py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  {soundOn ? (
                    <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  )}
                  쪽지 도착 알림음
                </span>
                <span className={soundOn ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}>
                  {soundOn ? '켜짐' : '꺼짐'}
                </span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
              설치된 앱이 열려 있거나 백그라운드에서 실행 중일 때 즉시 기기 알림이 울립니다.
              앱을 완전히 강제 종료한 상태에서의 원격 푸시(FCM)는 별도 푸시 서버 연동이 필요합니다.
            </p>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
