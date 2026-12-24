import type { Metadata, Viewport } from 'next';
import './globals.css';
import 'react-toastify/dist/ReactToastify.css';
import { AuthLoginQueryHandler, Header, MobileBottomNav, PrivacyConsentGate, PwaInstallBanner, PwaRegister } from '@/components/layout';
import { Sidebar } from '@/components/sidebar';
import { Player } from '@/components/player';
import ModalContainer from '@/modals/ModalContainer';
import LoadingSpinner from '@/ui/LoadingSpinner';
import MobileNotiOverlay from '@/components/layout/MobileNotiOverlay';
import { Suspense } from 'react';
import { ToastContainer } from 'react-toastify';
import { TOAST_Z_INDEX } from '@/constants';
import Providers from './Providers';
import styles from './layout.module.css';

export const metadata: Metadata = {
  title: 'VIBR - Sharing your Music Vibe',
  description: 'Share your music vibe through playlists, posts, and social listening.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.svg',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'VIBR',
  },
};

export const viewport: Viewport = {
  themeColor: '#111111',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pwaPrompt=e;});`,
          }}
        />
      </head>
      <body>
        <Providers>
          <PwaRegister />
          <PwaInstallBanner />
          <Suspense fallback={<LoadingSpinner />}>
            <AuthLoginQueryHandler />
          </Suspense>
          <ModalContainer />
          <PrivacyConsentGate />

          <div className={styles.app}>
            {/* 좌측 사이드바 (데스크탑 전용) */}
            <div className={styles.sidebar}>
              <Sidebar />
            </div>

            {/* min-width 0: 가로로 긴 콘텐츠(피드 선반)가 이 영역을 넓혀 우측 패널을 밀어내지 않게 한다 */}
            <div className={styles.body}>
              {/* 중앙 컨텐츠 */}
              <div className={styles.center}>
                <Header />
                <main className={styles.main}>{children}</main>
              </div>

              {/* 플레이어: 모바일 하단 스트립 / 데스크탑 우측 패널 (너비 드래그 조절) */}
              <Player />

              {/* 모바일 하단 네비게이션 (flex 흐름 안에서 자연스럽게 맨 아래) */}
              <MobileBottomNav />
            </div>
          </div>

          {/* 모바일 알림 오버레이 (스와이프 제스처 포함) */}
          <MobileNotiOverlay />
          <ToastContainer position="top-right" autoClose={3000} closeOnClick style={{ zIndex: TOAST_Z_INDEX }} />
        </Providers>
      </body>
    </html>
  );
}
