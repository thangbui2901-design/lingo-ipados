import type { ResolvedThemeMode } from '@/types';

export interface ColorPalette {
  background: string;
  surface: string;
  surfaceSubtle: string;
  surfaceElevated: string;
  primaryText: string;
  secondaryText: string;
  tertiaryText: string;
  accent: string;
  accentPressed: string;
  softAccent: string;
  accentText: string;
  inkButton: string;
  inkButtonPressed: string;
  inkButtonText: string;
  sidebar: string;
  sidebarSurface: string;
  sidebarText: string;
  sidebarSecondaryText: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  sidebarDivider: string;
  divider: string;
  border: string;
  success: string;
  softSuccess: string;
  error: string;
  softError: string;
  warning: string;
  softWarning: string;
  overlay: string;
  shadow: string;
  tabBarBg: string;
}

export const LIGHT_PALETTE: ColorPalette = {
  background: '#F5F0E8',
  surface: '#FFFCF7',
  surfaceSubtle: '#EFE8DD',
  surfaceElevated: '#FFFFFF',
  primaryText: '#191714',
  secondaryText: '#79736B',
  tertiaryText: '#9E978E',
  accent: '#E88B48',
  accentPressed: '#D47835',
  softAccent: '#F6DDC7',
  accentText: '#9B4F19',
  inkButton: '#191714',
  inkButtonPressed: '#2E2A25',
  inkButtonText: '#FFFCF7',
  sidebar: '#24221F',
  sidebarSurface: '#312E2A',
  sidebarText: '#F5F0E8',
  sidebarSecondaryText: '#A8A095',
  sidebarActiveBg: '#E88B48',
  sidebarActiveText: '#FFFCF7',
  sidebarDivider: '#34312C',
  divider: '#E6DED3',
  border: '#E6DED3',
  success: '#65856A',
  softSuccess: '#E6EFE7',
  error: '#C45B4D',
  softError: '#F8E4E1',
  warning: '#C98A3C',
  softWarning: '#F7ECD9',
  overlay: 'rgba(25, 23, 20, 0.45)',
  shadow: '#191714',
  tabBarBg: '#FFFCF7',
};

export const DARK_PALETTE: ColorPalette = {
  background: '#181614',
  surface: '#23201D',
  surfaceSubtle: '#2C2824',
  surfaceElevated: '#2E2A26',
  primaryText: '#F5F0E8',
  secondaryText: '#A8A095',
  tertiaryText: '#7A736A',
  accent: '#EC9A5E',
  accentPressed: '#DC8648',
  softAccent: '#3D2B1E',
  accentText: '#F6CBA5',
  inkButton: '#F5F0E8',
  inkButtonPressed: '#E6DED3',
  inkButtonText: '#191714',
  sidebar: '#12100E',
  sidebarSurface: '#1F1C19',
  sidebarText: '#F5F0E8',
  sidebarSecondaryText: '#8E867B',
  sidebarActiveBg: '#E88B48',
  sidebarActiveText: '#191714',
  sidebarDivider: '#262320',
  divider: '#332F2A',
  border: '#38332E',
  success: '#7FA385',
  softSuccess: '#223125',
  error: '#DC776A',
  softError: '#3A2320',
  warning: '#DCA052',
  softWarning: '#362B1D',
  overlay: 'rgba(0, 0, 0, 0.65)',
  shadow: '#000000',
  tabBarBg: '#1F1C19',
};

export const PALETTES: Record<ResolvedThemeMode, ColorPalette> = {
  light: LIGHT_PALETTE,
  dark: DARK_PALETTE,
};
