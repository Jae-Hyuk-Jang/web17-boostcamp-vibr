'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { useUnreadNotiCount } from '@/services/cache/noti';
import { useNotiOverlayStore } from '@/stores/useNotiOverlayStore';
import { feedKeys } from '@/services/cache/queryKeys';
import Button from '@/ui/Button';
import styles from './Header.module.css';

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
    <header className={styles.header}>
      <button type="button" onClick={handleLogoClick} className={styles.logo}>
        VIBR
      </button>

      {/* 모바일 전용 알림 버튼 */}
      <Button variant="ghost" size="icon" className={styles.noti} onClick={openNoti} aria-label="알림">
        <Bell />
        {unreadNotiCount > 0 && <span className={styles.badge}>{unreadNotiCount > 99 ? '99+' : unreadNotiCount}</span>}
      </Button>
    </header>
  );
}
