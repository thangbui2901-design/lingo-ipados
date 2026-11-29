export type MainRouteKey =
  | 'home'
  | 'vocabulary'
  | 'review'
  | 'progress'
  | 'settings';

export type MainRouteHref =
  | '/(main)/home'
  | '/(main)/vocabulary'
  | '/(main)/review'
  | '/(main)/progress'
  | '/(main)/settings';

export type NavIconName =
  | 'home'
  | 'vocabulary'
  | 'review'
  | 'progress'
  | 'settings';

export interface MainNavItemConfig {
  key: MainRouteKey;
  label: string;
  shortLabel: string;
  href: MainRouteHref;
  icon: NavIconName;
  showInBottomTabs: boolean;
  showInSidebar: boolean;
}

export const MAIN_NAV_ITEMS: readonly MainNavItemConfig[] = [
  {
    key: 'home',
    label: 'Home',
    shortLabel: 'Home',
    href: '/(main)/home',
    icon: 'home',
    showInBottomTabs: true,
    showInSidebar: true,
  },
  {
    key: 'vocabulary',
    label: 'Vocabulary',
    shortLabel: 'Vocab',
    href: '/(main)/vocabulary',
    icon: 'vocabulary',
    showInBottomTabs: true,
    showInSidebar: true,
  },
  {
    key: 'review',
    label: 'Review',
    shortLabel: 'Review',
    href: '/(main)/review',
    icon: 'review',
    showInBottomTabs: true,
    showInSidebar: true,
  },
  {
    key: 'progress',
    label: 'Progress',
    shortLabel: 'Progress',
    href: '/(main)/progress',
    icon: 'progress',
    showInBottomTabs: true,
    showInSidebar: true,
  },
  {
    key: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    href: '/(main)/settings',
    icon: 'settings',
    showInBottomTabs: true,
    showInSidebar: true,
  },
] as const;
