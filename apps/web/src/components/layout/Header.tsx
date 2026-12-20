'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { useUnreadNotiCount } from '@/services/cache/noti';
import { useNotiOverlayStore } from '@/stores/useNotiOverlayStore';
import { feedKeys } from '@/services/cache/queryKeys';
import Button from '@/ui/Button';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: unreadNotiCount = 0 } = useUnreadNotiCount();
  const openNoti = useNotiOverlayStore((s) => s.open);
  const queryClient = useQueryClient();

  const handleLogoClick = () => {
    if (pathname === '/') {
      queryClient.invalidateQueries({ queryKey: feedKeys.all });
    } else {
      router.push('/');
    }
  };

  return (
    <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b-2 border-primary px-6 h-16 flex items-center justify-between">
      <button type="button" onClick={handleLogoClick} className="text-2xl font-black italic tracking-tighter text-primary uppercase">
        VIBR
      </button>

      {/* 모바일 전용 알림 버튼 */}
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={openNoti} aria-label="알림">
        <Bell />
        {unreadNotiCount > 0 && (
          <span className="absolute top-1 right-1 min-w-4 h-4 px-0.5 rounded-full bg-accent-pink text-white text-[9px] flex items-center justify-center">
            {unreadNotiCount > 99 ? '99+' : unreadNotiCount}
          </span>
        )}
      </Button>
    </header>
  );
}
