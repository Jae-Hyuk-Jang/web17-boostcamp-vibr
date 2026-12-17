'use client';

import { Suspense, useEffect } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { ErrorBoundary } from 'react-error-boundary';
import { ArrowLeft } from 'lucide-react';
import { usePathname } from 'next/navigation';

import { useNotiOverlayStore } from '@/stores/useNotiOverlayStore';
import { dismissWith, useCloseOnBackOrEscape } from '@/hooks/useCloseOnBackOrEscape';
import useIsMobile from '@/hooks/useIsMobile';
import { NotiDrawerContent } from '@/components/noti';
import ErrorScreen from '@/components/ui/ErrorScreen';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';
import { NOTI_OVERLAY_Z_INDEX } from '@/constants';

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
        <Drawer.Viewport className={`fixed inset-0 ${NOTI_OVERLAY_Z_INDEX}`}>
          <Drawer.Popup className="flex h-full transform-[translateX(var(--drawer-swipe-movement-x))] flex-col bg-white outline-none transition-transform duration-300 ease-out data-ending-style:transform-[translateX(100%)] data-starting-style:transform-[translateX(100%)] data-swiping:select-none data-swiping:duration-0">
            <div className="flex items-center gap-3 px-4 py-4 border-b-2 border-primary flex-shrink-0">
              <Button variant="ghost" size="icon" onClick={close} aria-label="뒤로">
                <ArrowLeft />
              </Button>
              <Drawer.Title className="text-xl font-black text-primary">알림</Drawer.Title>
            </div>
            <Drawer.Content className="flex-1 overflow-y-auto">
              <ErrorBoundary fallbackRender={({ error, resetErrorBoundary }) => <ErrorScreen error={error} reset={resetErrorBoundary} />}>
                <Suspense fallback={<LoadingSpinner />}>
                  <NotiDrawerContent />
                </Suspense>
              </ErrorBoundary>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
