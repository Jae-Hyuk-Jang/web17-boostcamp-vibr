'use client';

import { Suspense, useEffect } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { ErrorBoundary } from 'react-error-boundary';
import { ArrowLeft } from 'lucide-react';
import { usePathname } from 'next/navigation';

import { useNotiOverlayStore } from '@/stores/useNotiOverlayStore';
import { dismissWith, useCloseOnBackOrEscape } from '@/hooks/useCloseOnBackOrEscape';
import useIsMobile from '@/hooks/useIsMobile';
import { Noti } from '@/components/noti';
import ErrorScreen from '@/ui/ErrorScreen';
import LoadingSpinner from '@/ui/LoadingSpinner';
import Button from '@/ui/Button';
import { NOTI_OVERLAY_Z_INDEX } from '@/constants';
import styles from './MobileNotiOverlay.module.css';

/**
 * 오른쪽에서 들어오는 모바일 알림 화면. 오른쪽으로 밀면 닫힌다.
 * 하단 내비로 다른 화면에 갈 수 있어야 해서 포커스를 가두지 않고(modal={false}) 바깥을 눌러도 닫지 않는다. 화면을 옮기면 닫힌다.
 */
export default function MobileNotiOverlay() {
  const isOpen = useNotiOverlayStore((s) => s.isOpen);
  const close = useNotiOverlayStore((s) => s.close);
  const isShown = useIsMobile() && isOpen;
  const pathname = usePathname();

  useEffect(() => close(), [pathname, close]);
  useCloseOnBackOrEscape({ isOpen: isShown, onClose: close });

  return (
    <Drawer.Root open={isShown} onOpenChange={dismissWith(close)} swipeDirection="right" modal={false} disablePointerDismissal>
      <Drawer.Portal>
        <Drawer.Viewport className={styles.viewport} style={{ zIndex: NOTI_OVERLAY_Z_INDEX }}>
          <Drawer.Popup className={styles.popup}>
            <div className={styles.header}>
              <Button variant="ghost" size="icon" onClick={close} aria-label="뒤로">
                <ArrowLeft />
              </Button>
              <Drawer.Title className={styles.title}>알림</Drawer.Title>
            </div>
            <Drawer.Content className={styles.content}>
              <ErrorBoundary FallbackComponent={ErrorScreen}>
                <Suspense fallback={<LoadingSpinner />}>
                  <Noti />
                </Suspense>
              </ErrorBoundary>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
