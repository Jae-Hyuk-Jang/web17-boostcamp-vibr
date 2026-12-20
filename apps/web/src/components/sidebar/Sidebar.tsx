'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, lazy, useEffect, useRef } from 'react';
import { LogIn, LogOut, Menu, Plus } from 'lucide-react';

import { menuItems } from '@/constants';
import { drawerTypes, SidebarItemType, type SidebarItemTypeValues } from '@/constants';
import { useModalStore, usePlayerStore, MODAL_TYPES } from '@/stores';
import { useAuthMe, useRequireLogin } from '@/hooks/useAuthMe';
import { clearGuestQueueSession } from '@/hooks/player/useGuestQueueSession';
import { hasOpenLayer } from '@/hooks/useCloseOnBackOrEscape';
import { useOutsideMouseDown } from '@/hooks/useOutsideMouseDown';
import { useResizable } from '@/hooks/useResizable';

import Drawer from './Drawer';
import MenuButton from './MenuButton';
import { Noti } from '@/components/noti';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { removeStorage } from '@/utils/storage';
import { useUnreadNotiCount } from '@/services/cache/noti';
import styles from './Sidebar.module.css';

const Search = lazy(() => import('@/components/search/Search'));
const isDrawerItem = (type: SidebarItemTypeValues): boolean => (drawerTypes as readonly SidebarItemTypeValues[]).includes(type);
const needLogin = (type: SidebarItemTypeValues) => {
  return type === SidebarItemType.PROFILE || type === SidebarItemType.ARCHIVE || type === SidebarItemType.SETTING;
};
/** 주소의 첫 마디가 메뉴다(/profile/{id}는 프로필) */
const itemFromPath = (pathname: string) => (pathname === '/' ? SidebarItemType.HOME : (pathname.split('/')[1] as SidebarItemTypeValues));

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const requireLogin = useRequireLogin();
  const { data: unreadNotiCount = 0 } = useUnreadNotiCount();

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<SidebarItemTypeValues | null>(null);
  // 드로어가 열려 있으면 그 메뉴를, 아니면 지금 주소의 메뉴를 강조한다
  const activeItem = activeDrawer ?? itemFromPath(pathname);

  // 검색·알림 드로어가 같은 너비를 쓴다
  const { width, isDragging, onPointerDown } = useResizable({
    defaultWidth: 384,
    min: 256,
    max: 600,
    direction: 'right',
    storageKey: 'vibr:drawerWidth',
  });
  const drawerFrame = { isSidebarExpanded: isExpanded, width, isResizing: isDragging, onResizePointerDown: onPointerDown };

  const sidebarRef = useRef<HTMLDivElement>(null);
  const closeDrawer = () => setActiveDrawer(null);

  const handleItemClick = async (type: SidebarItemTypeValues) => {
    // 드로어 메뉴는 누를 때마다 열고 닫는다. 열 때는 펼친 사이드바를 접어 드로어 자리를 만든다
    if (isDrawerItem(type)) {
      if (activeDrawer === type) {
        closeDrawer();
        return;
      }
      setIsExpanded(false);
      setActiveDrawer(type);
      return;
    }

    closeDrawer();
    if (!needLogin(type)) {
      router.push(type === SidebarItemType.HOME ? '/' : `/${type}`);
      return;
    }
    const meId = await requireLogin();
    if (meId) router.push(type === SidebarItemType.PROFILE ? `/profile/${meId}` : `/${type}`);
  };

  // 드로어에서 연 모달·확인창은 sidebarRef 밖에 그려지지만, 그 위를 누른 것은 바깥 클릭으로 보지 않는다
  useOutsideMouseDown(sidebarRef, activeDrawer !== null, () => {
    if (!hasOpenLayer()) closeDrawer();
  });

  useEffect(() => {
    if (activeDrawer === null) return;
    // 모달이나 확인창이 떠 있으면 그것이 먼저 닫힌다
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !hasOpenLayer()) setActiveDrawer(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawer]);

  return (
    <div className={styles.sidebar} ref={sidebarRef}>
      <nav className={styles.nav} data-expanded={isExpanded}>
        <div className={styles.top}>
          <div className={styles.topRow}>
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className={styles.toggle}
              title={isExpanded ? '사이드바 닫기' : '사이드바 열기'}
            >
              <Menu className={styles.icon} />
            </button>

            {isExpanded && (
              <button type="button" onClick={() => router.push('/')}>
                <span className={styles.logo}>VIBR</span>
              </button>
            )}
          </div>

          <div className={styles.menu}>
            {menuItems.map((item) => (
              <MenuButton
                key={item.type}
                type={item.type}
                Icon={item.icon}
                label={item.label}
                onClick={handleItemClick}
                isActive={item.type === activeItem}
                shouldShowSpan={isExpanded}
              >
                {item.type === SidebarItemType.NOTIFICATION && unreadNotiCount > 0 && (
                  <span className={styles.badge}>{unreadNotiCount > 99 ? '99+' : unreadNotiCount}</span>
                )}
              </MenuButton>
            ))}

            <div className={styles.divider} />

            <WriteButton isExpanded={isExpanded} />
          </div>
        </div>

        <LoginButton isExpanded={isExpanded} />
      </nav>

      {/* 1. 검색 */}
      <Drawer {...drawerFrame} isOpen={activeDrawer === SidebarItemType.SEARCH} title="검색">
        <Search enabled={activeDrawer === SidebarItemType.SEARCH} />
      </Drawer>

      {/* 2. 알림 */}
      <Drawer {...drawerFrame} isOpen={activeDrawer === SidebarItemType.NOTIFICATION} title="알림">
        <Noti onNavigate={closeDrawer} />
      </Drawer>
    </div>
  );
}

type ButtonProps = { isExpanded: boolean };

/** 글쓰기 모달을 연다. 로그인하지 않았으면 로그인 창을 연다 */
function WriteButton({ isExpanded }: ButtonProps) {
  const openModal = useModalStore((s) => s.openModal);
  const requireLogin = useRequireLogin();

  const handleClick = async () => {
    if (await requireLogin()) openModal(MODAL_TYPES.WRITE);
  };

  return (
    <button type="button" onClick={handleClick} className={styles.write} title="추천">
      <Plus className={styles.icon} />
      {isExpanded && <span className={styles.label}>추천</span>}
    </button>
  );
}

/** 로그인 창을 열거나 로그아웃한다. 로그인 정보를 받는 동안에는 누를 수 없다 */
function LoginButton({ isExpanded }: ButtonProps) {
  const openModal = useModalStore((s) => s.openModal);
  const { isAuthenticated, isLoading } = useAuthMe();
  const label = isAuthenticated ? '로그아웃' : '로그인';

  const handleClick = () => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    // 토큰은 sessionStorage에만 있어 서버에 알릴 것이 없다. 지우고 새로 열어 인증 상태를 다시 읽는다
    removeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);
    usePlayerStore.getState().clearQueue();
    useModalStore.getState().closeModal();
    clearGuestQueueSession();
    window.location.assign('/');
  };

  return (
    <button type="button" onClick={handleClick} disabled={isLoading} className={styles.login} title={label}>
      {isAuthenticated ? <LogOut className={styles.icon} /> : <LogIn className={styles.icon} />}
      {isExpanded && <span className={`${styles.label} ${styles.loginLabel}`}>{isLoading ? '...' : label}</span>}
    </button>
  );
}
