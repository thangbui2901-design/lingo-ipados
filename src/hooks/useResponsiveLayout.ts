import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { BREAKPOINTS } from '@/theme';

export type LayoutClass = 'compact' | 'medium' | 'expanded';

export interface ResponsiveLayoutInfo {
  width: number;
  height: number;
  isLandscape: boolean;
  isPortrait: boolean;
  layoutClass: LayoutClass;
  isTablet: boolean;
  useSidebar: boolean;
  sidebarWidth: number;
  canSplitDetail: boolean;
  columns: 1 | 2 | 3;
  horizontalPadding: number;
  contentMaxWidth: number;
}

/**
 * Computes adaptive layout metrics from the live window dimensions so the UI
 * responds smoothly to iPhone/iPad screen sizes, orientation changes, iPad
 * Split View, and Stage Manager window resizing.
 */
export function useResponsiveLayout(): ResponsiveLayoutInfo {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isLandscape = width > height;
    const isPortrait = !isLandscape;

    let layoutClass: LayoutClass = 'compact';
    if (width >= BREAKPOINTS.desktop) {
      layoutClass = 'expanded';
    } else if (width >= BREAKPOINTS.tablet) {
      layoutClass = 'medium';
    }

    const isTablet = width >= BREAKPOINTS.tablet;
    // Always use the floating notched BottomTabBar across iPhone & iPad (portrait + landscape)
    const useSidebar = false;
    const sidebarWidth = 0;
    const canSplitDetail = width >= BREAKPOINTS.splitDetail;

    const columns: 1 | 2 | 3 =
      width >= BREAKPOINTS.wide ? 3 : width >= BREAKPOINTS.tablet ? 2 : 1;

    const horizontalPadding =
      width >= BREAKPOINTS.desktop ? 36 : width >= BREAKPOINTS.tablet ? 28 : 20;

    const contentMaxWidth = width >= BREAKPOINTS.wide ? 1280 : 1080;

    return {
      width,
      height,
      isLandscape,
      isPortrait,
      layoutClass,
      isTablet,
      useSidebar,
      sidebarWidth,
      canSplitDetail,
      columns,
      horizontalPadding,
      contentMaxWidth,
    };
  }, [width, height]);
}
