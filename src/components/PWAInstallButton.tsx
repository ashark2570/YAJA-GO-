import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'primary' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'primary'
            ? 'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>앱 설치</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setShowGuide(false)}
          >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {isIOS ? 'iPhone / iPad 앱 설치 안내' : '야자메이트 앱 설치 안내'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-decimal pl-4">
                <li>
                  Safari 하단 또는 상단 도구 막대에서 <strong>공유</strong> 버튼을 누르세요.
                </li>
                <li>
                  목록을 아래로 내려 <strong>홈 화면에 추가</strong>를 선택하세요.
                </li>
                <li>
                  오른쪽 상단 <strong>추가</strong>를 누르면 일반 앱처럼 전체 화면으로 실행됩니다.
                </li>
              </ol>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  현재 화면이 미리보기 창 안이라면 먼저 브라우저 새 탭으로 앱 주소를 열어 주세요.
                </p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong>Android (Chrome / 삼성 인터넷):</strong> 우측 상단 메뉴(⋮) →{' '}
                    <strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>
                  </li>
                  <li>
                    <strong>PC (Chrome / Edge):</strong> 주소창 오른쪽의{' '}
                    <strong>설치 아이콘(⊕)</strong> 클릭
                  </li>
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              확인
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>오프라인 모드 — 저장된 로컬 데이터를 사용 중입니다</span>
    </div>
  );
};
