'use client';

import { useEffect, useState } from 'react';
import Button from '@/ui/Button';
import { readStorage, writeStorage } from '@/utils/storage';
import styles from './PwaInstallBanner.module.css';

const DISMISSED_KEY = 'pwa-install-dismissed';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7일

type BannerType = 'chromium' | 'ios' | null;

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __pwaPrompt?: BeforeInstallPromptEvent;
  }
}

function detectBannerType(): BannerType {
  const dismissedAt = Number(readStorage('local', DISMISSED_KEY) ?? 0);
  if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) return null;
  if (window.matchMedia('(display-mode: standalone)').matches) return null;

  const ua = navigator.userAgent;

  const isIos = /iphone|ipad|ipod/i.test(ua) && !(navigator as unknown as { standalone?: boolean }).standalone;
  if (isIos) return 'ios';

  // Chrome / Edge / Samsung Internet – beforeinstallprompt 지원 브라우저
  // serviceWorker 체크 제외: HTTP(192.168.x.x 등)에서는 SW 미지원이지만 배너는 표시해야 함
  const isChromium = /chrome|edg|samsungbrowser/i.test(ua) && !/firefox/i.test(ua);
  if (isChromium) return 'chromium';

  return null;
}

export default function PwaInstallBanner() {
  const [bannerType, setBannerType] = useState<BannerType>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const type = detectBannerType();
    setBannerType(type);

    if (type !== 'chromium') return;

    // 인라인 스크립트에서 미리 캡처해둔 이벤트 확인
    if (window.__pwaPrompt) {
      setDeferredPrompt(window.__pwaPrompt);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const dismiss = () => {
    writeStorage('local', DISMISSED_KEY, String(Date.now()));
    setBannerType(null);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') writeStorage('local', DISMISSED_KEY, String(Date.now()));
    setBannerType(null);
    setDeferredPrompt(null);
  };

  if (!bannerType) return null;

  return (
    <div className={styles.banner}>
      <div className={styles.row}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="VIBR" className={styles.appIcon} />
        <div className={styles.text}>
          <p className={styles.title}>VIBR 앱 설치</p>
          <p className={styles.description}>
            {bannerType === 'ios' ? (
              <>
                하단 <span className={styles.emphasis}>공유</span> 버튼 → <span className={styles.emphasis}>홈 화면에 추가</span>를 탭하세요.
              </>
            ) : (
              '홈 화면에 추가하면 앱처럼 빠르게 실행할 수 있어요.'
            )}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={dismiss} aria-label="닫기">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </Button>
      </div>

      {bannerType === 'chromium' && (
        <div className={styles.actions}>
          <Button variant="secondary" size="sm" className={styles.action} onClick={dismiss}>
            나중에
          </Button>
          <Button size="sm" className={styles.action} onClick={install} disabled={!deferredPrompt}>
            설치하기
          </Button>
        </div>
      )}
    </div>
  );
}
