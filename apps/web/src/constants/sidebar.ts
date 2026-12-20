import { Bell, Box, Home, Search, Settings, User } from 'lucide-react';
export const SidebarItemType = {
  PROFILE: 'profile',
  SEARCH: 'search',
  NOTIFICATION: 'notification',
  ARCHIVE: 'archive',
  HOME: 'home',
  SETTING: 'setting',
  CREATE: 'create',
} as const;

export type SidebarItemTypeValues = (typeof SidebarItemType)[keyof typeof SidebarItemType];

export const drawerTypes = [SidebarItemType.SEARCH, SidebarItemType.NOTIFICATION] as const;

export const menuItems = [
  { type: SidebarItemType.HOME, icon: Home, label: '홈' },
  { type: SidebarItemType.SEARCH, icon: Search, label: '검색' },
  { type: SidebarItemType.NOTIFICATION, icon: Bell, label: '알림' },
  { type: SidebarItemType.ARCHIVE, icon: Box, label: '보관함' },
  { type: SidebarItemType.PROFILE, icon: User, label: '프로필' },
  { type: SidebarItemType.SETTING, icon: Settings, label: '설정' },
];
