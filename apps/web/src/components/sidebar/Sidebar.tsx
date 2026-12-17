'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState, lazy, useEffect, useRef, useCallback } from 'react';
import { LogIn, LogOut, Menu, Plus } from 'lucide-react';

import { menuItems, SIDEBAR_WIDTH_EXPANDED, SIDEBAR_WIDTH_SHRINKED } from '@/constants';
import { drawerTypes, SidebarItemType, type SidebarItemTypeValues } from '@/constants';
import { useModalStore, usePlayerStore, MODAL_TYPES } from '@/stores';
import { useAuthMe } from '@/hooks/useAuthMe';
import { clearGuestQueueSession, hasOpenLayer, useOutsideMouseDown, useResizable } from '@/hooks';

import Drawer from './Drawer';
import MenuButton from './MenuButton';
import { NotiDrawerContent } from '../noti';

import { APP_ACCESS_TOKEN_STORAGE_KEY } from '@/constants/auth';
import { removeStorage } from '@/utils/storage';
import useNotifications from '@/hooks/noti/useNotifications';

const SearchDrawerContent = lazy(() => import('@/components/search/SearchDrawerContent'));
const isDrawerItem = (type: SidebarItemTypeValues): boolean => (drawerTypes as readonly SidebarItemTypeValues[]).includes(type);
const needLogin = (type: SidebarItemTypeValues) => {
  return type === SidebarItemType.PROFILE || type === SidebarItemType.ARCHIVE || type === SidebarItemType.SETTING;
};

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const openModal = useModalStore((s) => s.openModal);
  const { userId, isAuthenticated, isLoading } = useAuthMe();

  const { unreadCount: unreadNotiCount } = useNotifications();

  const initialActiveItem = useMemo<SidebarItemTypeValues>(() => {
    if (pathname === '/') {
      return SidebarItemType.HOME;
    }
    return pathname.split('/')[1] as SidebarItemTypeValues;
  }, [pathname]);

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

  const handleToggleSidebar = useCallback(() => setIsExpanded((prev) => !prev), []);

  const handleCloseDrawer = useCallback(() => setActiveDrawer(null), []);

  const handleOpenDrawer = useCallback(
    (type: SidebarItemTypeValues) => {
      setActiveDrawer((currentDrawer) => {
        if (currentDrawer === type) {
          return null;
        }

        if (isExpanded) setIsExpanded(false);
        return type;
      });
    },
    [isExpanded],
  );

  const handleMyProfileNavigate = useCallback(() => {
    if (!userId) return;
    setActiveItem(SidebarItemType.PROFILE);
    router.push(`/profile/${userId}`);
  }, [router, userId]);

  const handleNavigate = useCallback(
    (type: SidebarItemTypeValues) => {
      setActiveItem(type);
      router.push(type === SidebarItemType.HOME ? '/' : `/${type}`);
    },
    [router],
  );

  const handleItemClick = useCallback(
    (type: SidebarItemTypeValues) => {
      // 드로어 아이콘 클릭 시 토글 로직 수행
      if (isDrawerItem(type)) {
        setActiveItem(type);
        handleOpenDrawer(type);
        return;
      }

      // 일반 메뉴 아이템 클릭 시, 열려 있는 드로어를 닫고 페이지 이동/모달 오픈
      handleCloseDrawer();

      if (needLogin(type) && !isAuthenticated) {
        openModal(MODAL_TYPES.LOGIN);
        return;
      }

      if (type === SidebarItemType.PROFILE) handleMyProfileNavigate();
      else handleNavigate(type);
    },
    [handleCloseDrawer, handleOpenDrawer, isAuthenticated, openModal, handleMyProfileNavigate, handleNavigate],
  );

  const handleOpenWriteModal = useCallback(() => {
    if (!isAuthenticated) {
      openModal(MODAL_TYPES.LOGIN);
      return;
    }
    openModal(MODAL_TYPES.WRITE);
  }, [isAuthenticated, openModal]);

  const handleLoginButtonClick = useCallback(() => {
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
  }, [isLoading, isAuthenticated, openModal]);

  useEffect(() => {
    // 페이지 url 경로가 바뀔 때마다 사이드바 활성화 아이콘을 현재 pathname 기반으로 업데이트
    setActiveItem(initialActiveItem);
  }, [pathname, initialActiveItem]);

  useEffect(() => {
    // 드로어가 닫힐 때마다 사이드바 활성화 아이콘을 현재 pathname 기반으로 업데이트
    if (!activeDrawer) setActiveItem(initialActiveItem);
  }, [activeDrawer, initialActiveItem]);

  // 드로어에서 연 모달·확인창은 sidebarRef 밖에 그려지지만, 그 위를 누른 것은 바깥 클릭으로 보지 않는다
  const handleMouseDownOutside = useCallback(() => {
    if (!hasOpenLayer()) handleCloseDrawer();
  }, [handleCloseDrawer]);
  useOutsideMouseDown(sidebarRef, activeDrawer !== null, handleMouseDownOutside);

  useEffect(() => {
    // ESC 키로 열린 드로어 닫기 (모달이나 확인창이 떠 있으면 그것이 먼저 닫힌다)
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || hasOpenLayer()) return;
      if (activeDrawer) handleCloseDrawer();
    };

    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [activeDrawer, handleCloseDrawer]);

  return (
    <div className="flex h-full relative z-30" ref={sidebarRef}>
      {/* 메뉴 버튼 영역 */}
      <nav
        className={`
          h-full bg-white border-r-2 border-primary flex flex-col justify-between py-6 transition-all duration-200 ease-in-out relative z-40
          ${isExpanded ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_SHRINKED}
        `}
      >
        <div>
          <div className="px-4 mb-8 flex items-center justify-between">
            <button
              type="button"
              onClick={handleToggleSidebar}
              className="p-2 rounded-lg transition-colors border-2 border-transparent hover:bg-accent-cyan hover:border-primary"
              title={isExpanded ? '사이드바 닫기' : '사이드바 열기'}
            >
              <Menu className="sidebar-icon" />
            </button>

            {isExpanded && (
              <button type="button" onClick={() => handleNavigate(SidebarItemType.HOME)}>
                <span className="font-black text-xl tracking-tighter text-accent-pink animate-fade-in">VIBR</span>
              </button>
            )}
          </div>

          <div className="flex flex-col px-3 gap-4">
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
                  <span className="absolute top-1 left-6 min-w-5 h-5 px-1 rounded-full bg-accent-pink text-white text-[10px] flex items-center justify-center">
                    {unreadNotiCount > 99 ? '99+' : unreadNotiCount}
                  </span>
                )}
              </MenuButton>
            ))}

            <div className="h-0.5 bg-gray-4 mx-2 my-4" />

            <button
              type="button"
              onClick={handleOpenWriteModal}
              className={`
              flex items-center p-3 rounded-xl transition-all duration-150 mb-2
              bg-primary text-white hover:bg-accent-pink hover:shadow-[2px_2px_0px_0px_#00ebc7]
            `}
              title="추천"
            >
              <Plus className="sidebar-icon" />
              {isExpanded && <span className="ml-4 font-bold text-sm md:text-base whitespace-nowrap overflow-hidden">추천</span>}
            </button>
          </div>
        </div>

        {/* 로그인/로그아웃 토글 버튼 */}
        <button
          type="button"
          onClick={handleLoginButtonClick}
          disabled={isLoading}
          className="flex items-center p-6 disabled:opacity-60 disabled:cursor-not-allowed"
          title={isAuthenticated ? '로그아웃' : '로그인'}
        >
          {isAuthenticated ? <LogOut className="sidebar-icon" /> : <LogIn className="sidebar-icon" />}
          {isExpanded && (
            <span className="ml-4 font-medium text-sm md:text-base hover:font-bold whitespace-nowrap overflow-hidden">
              {isLoading ? '...' : isAuthenticated ? '로그아웃' : '로그인'}
            </span>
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
        <SearchDrawerContent enabled={isSearchOpen} />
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
        <NotiDrawerContent onNavigate={handleCloseDrawer} />
      </Drawer>
    </div>
  );
}
