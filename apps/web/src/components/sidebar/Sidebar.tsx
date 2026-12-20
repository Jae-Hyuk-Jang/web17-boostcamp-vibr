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

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const openModal = useModalStore((s) => s.openModal);
  const { isAuthenticated, isLoading } = useAuthMe();
  const requireLogin = useRequireLogin();

  const { data: unreadNotiCount = 0 } = useUnreadNotiCount();

  const initialActiveItem = pathname === '/' ? SidebarItemType.HOME : (pathname.split('/')[1] as SidebarItemTypeValues);

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeItem, setActiveItem] = useState<SidebarItemTypeValues>(initialActiveItem);
  const [activeDrawer, setActiveDrawer] = useState<SidebarItemTypeValues | null>(null);

  // 드로어 너비 드래그 조절 (검색·알림 드로어가 동일 너비 공유)
  const {
    width: drawerWidth,
    isDragging: isDrawerResizing,
    onPointerDown: onDrawerResizePointerDown,
  } = useResizable({ defaultWidth: 384, min: 256, max: 600, direction: 'right', storageKey: 'vibr:drawerWidth' });

  // 사이드바 영역 클릭 여부 관리
  const sidebarRef = useRef<HTMLDivElement>(null);

  // 드로어별 open/close 여부 상태 관리
  const isSearchOpen = activeDrawer === SidebarItemType.SEARCH;
  const isNotificationOpen = activeDrawer === SidebarItemType.NOTIFICATION;

  const handleToggleSidebar = () => setIsExpanded((prev) => !prev);

  const handleCloseDrawer = () => setActiveDrawer(null);

  const handleOpenDrawer = (type: SidebarItemTypeValues) => {
    setActiveDrawer((currentDrawer) => {
      if (currentDrawer === type) {
        return null;
      }

      if (isExpanded) setIsExpanded(false);
      return type;
    });
  };

  const handleMyProfileNavigate = (meId: string) => {
    setActiveItem(SidebarItemType.PROFILE);
    router.push(`/profile/${meId}`);
  };

  const handleNavigate = (type: SidebarItemTypeValues) => {
    setActiveItem(type);
    router.push(type === SidebarItemType.HOME ? '/' : `/${type}`);
  };

  const handleItemClick = async (type: SidebarItemTypeValues) => {
    // 드로어 아이콘 클릭 시 토글 로직 수행
    if (isDrawerItem(type)) {
      setActiveItem(type);
      handleOpenDrawer(type);
      return;
    }

    // 일반 메뉴 아이템 클릭 시, 열려 있는 드로어를 닫고 페이지 이동/모달 오픈
    handleCloseDrawer();

    const meId = needLogin(type) ? await requireLogin() : null;
    if (needLogin(type) && !meId) return;

    if (type === SidebarItemType.PROFILE && meId) handleMyProfileNavigate(meId);
    else handleNavigate(type);
  };

  const handleOpenWriteModal = async () => {
    if (await requireLogin()) openModal(MODAL_TYPES.WRITE);
  };

  const handleLoginButtonClick = () => {
    if (isLoading) return;

    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }

    // 로그아웃: 토큰은 sessionStorage에만 있어 서버에 알릴 것이 없다. 지우고 새로 열어 인증 상태를 다시 읽는다
    removeStorage('session', APP_ACCESS_TOKEN_STORAGE_KEY);
    usePlayerStore.getState().clearQueue();
    useModalStore.getState().closeModal();
    clearGuestQueueSession();
    window.location.assign('/');
  };

  useEffect(() => {
    // 페이지 url 경로가 바뀔 때마다 사이드바 활성화 아이콘을 현재 pathname 기반으로 업데이트
    setActiveItem(initialActiveItem);
  }, [pathname, initialActiveItem]);

  useEffect(() => {
    // 드로어가 닫힐 때마다 사이드바 활성화 아이콘을 현재 pathname 기반으로 업데이트
    if (!activeDrawer) setActiveItem(initialActiveItem);
  }, [activeDrawer, initialActiveItem]);

  // 드로어에서 연 모달·확인창은 sidebarRef 밖에 그려지지만, 그 위를 누른 것은 바깥 클릭으로 보지 않는다
  const handleMouseDownOutside = () => {
    if (!hasOpenLayer()) handleCloseDrawer();
  };
  useOutsideMouseDown(sidebarRef, activeDrawer !== null, handleMouseDownOutside);

  useEffect(() => {
    // ESC 키로 열린 드로어 닫기 (모달이나 확인창이 떠 있으면 그것이 먼저 닫힌다)
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || hasOpenLayer()) return;
      if (activeDrawer) setActiveDrawer(null);
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [activeDrawer]);

  return (
    <div className={styles.sidebar} ref={sidebarRef}>
      {/* 메뉴 버튼 영역 */}
      <nav className={styles.nav} data-expanded={isExpanded}>
        <div className={styles.top}>
          <div className={styles.topRow}>
            <button type="button" onClick={handleToggleSidebar} className={styles.toggle} title={isExpanded ? '사이드바 닫기' : '사이드바 열기'}>
              <Menu className={styles.icon} />
            </button>

            {isExpanded && (
              <button type="button" onClick={() => handleNavigate(SidebarItemType.HOME)}>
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

            <button type="button" onClick={handleOpenWriteModal} className={styles.write} title="추천">
              <Plus className={styles.icon} />
              {isExpanded && <span className={styles.label}>추천</span>}
            </button>
          </div>
        </div>

        {/* 로그인/로그아웃 토글 버튼 */}
        <button
          type="button"
          onClick={handleLoginButtonClick}
          disabled={isLoading}
          className={styles.login}
          title={isAuthenticated ? '로그아웃' : '로그인'}
        >
          {isAuthenticated ? <LogOut className={styles.icon} /> : <LogIn className={styles.icon} />}
          {isExpanded && (
            <span className={`${styles.label} ${styles.loginLabel}`}>{isLoading ? '...' : isAuthenticated ? '로그아웃' : '로그인'}</span>
          )}
        </button>
      </nav>

      {/* 1. 검색 */}
      <Drawer
        isOpen={isSearchOpen}
        isSidebarExpanded={isExpanded}
        title="검색"
        width={drawerWidth}
        isResizing={isDrawerResizing}
        onResizePointerDown={onDrawerResizePointerDown}
      >
        <Search enabled={isSearchOpen} />
      </Drawer>

      {/* 2. 알림 */}
      <Drawer
        isOpen={isNotificationOpen}
        isSidebarExpanded={isExpanded}
        title="알림"
        width={drawerWidth}
        isResizing={isDrawerResizing}
        onResizePointerDown={onDrawerResizePointerDown}
      >
        <Noti onNavigate={handleCloseDrawer} />
      </Drawer>
    </div>
  );
}
