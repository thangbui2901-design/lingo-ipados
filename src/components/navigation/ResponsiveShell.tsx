import { useFocusEffect, usePathname, useRouter } from 'expo-router';
import React, {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DictionaryModal } from '@/components/ui/DictionaryModal';
import { SpotlightSearchModal } from '@/components/ui/SpotlightSearchModal';
import { useResponsiveLayout } from '@/hooks';
import { MOTION, useTheme } from '@/theme';
import {
  MAIN_NAV_ITEMS,
  type MainNavItemConfig,
  type MainRouteKey,
} from '@/types';
import { BottomTabBar } from './BottomTabBar';
import { Sidebar } from './Sidebar';

export interface ResponsiveShellProps {
  children: React.ReactNode;
}

const SIDEBAR_ROUTE_INDEX: Record<MainRouteKey, number> = {
  home: 0,
  vocabulary: 1,
  review: 2,
  progress: 3,
  settings: 4,
};

const BOTTOM_TAB_ROUTE_INDEX: Record<MainRouteKey, number> = {
  vocabulary: 0,
  review: 1,
  home: 2,
  progress: 3,
  settings: 4,
};

interface ShellContextValue {
  getDirection: () => 1 | -1;
  openSpotlight: () => void;
  openDictionary: (initialQuery?: string) => void;
}

const ShellContext = createContext<ShellContextValue>({
  getDirection: () => 1,
  openSpotlight: () => undefined,
  openDictionary: () => undefined,
});

export function useSpotlightSearch() {
  const { openSpotlight } = useContext(ShellContext);
  return { openSpotlight };
}

export function useDictionary() {
  const { openDictionary } = useContext(ShellContext);
  return { openDictionary };
}

function resolveActiveRoute(pathname: string): MainRouteKey {
  if (pathname.includes('/vocabulary')) return 'vocabulary';
  if (pathname.includes('/review')) return 'review';
  if (pathname.includes('/progress')) return 'progress';
  if (pathname.includes('/settings')) return 'settings';
  return 'home';
}

export function ResponsiveShell({ children }: ResponsiveShellProps) {
  const { colors } = useTheme();
  const { useSidebar, sidebarWidth } = useResponsiveLayout();
  const pathname = usePathname();
  const router = useRouter();

  const pathRoute = useMemo(() => resolveActiveRoute(pathname), [pathname]);
  const [pendingNav, setPendingNav] = useState<{
    fromPathname: string;
    target: MainRouteKey;
  } | null>(null);
  const directionRef = useRef<1 | -1>(1);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [dictionaryState, setDictionaryState] = useState<{
    open: boolean;
    query?: string;
  }>({ open: false });

  // Support Cmd+K / Ctrl+K Spotlight shortcut on Web & iPad hardware keyboard
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeRoute =
    pendingNav && pendingNav.fromPathname === pathname
      ? pendingNav.target
      : pathRoute;

  const handleSelectRoute = useCallback(
    (item: MainNavItemConfig) => {
      if (item.key === activeRoute) return;
      const routeMap = useSidebar ? SIDEBAR_ROUTE_INDEX : BOTTOM_TAB_ROUTE_INDEX;
      const fromIdx = routeMap[activeRoute] ?? 0;
      const toIdx = routeMap[item.key] ?? 0;
      directionRef.current = toIdx >= fromIdx ? 1 : -1;
      setPendingNav({ fromPathname: pathname, target: item.key });
      startTransition(() => {
        router.navigate(item.href);
      });
    },
    [activeRoute, pathname, router, useSidebar]
  );

  const getDirection = useCallback(() => directionRef.current, []);

  const openSpotlight = useCallback(() => {
    setSpotlightOpen(true);
  }, []);

  const closeSpotlight = useCallback(() => {
    setSpotlightOpen(false);
  }, []);

  const openDictionary = useCallback((initialQuery?: string) => {
    setDictionaryState({ open: true, query: initialQuery });
  }, []);

  const closeDictionary = useCallback(() => {
    setDictionaryState({ open: false });
  }, []);

  const shellCtx = useMemo<ShellContextValue>(
    () => ({ getDirection, openSpotlight, openDictionary }),
    [getDirection, openDictionary, openSpotlight]
  );

  return (
    <ShellContext.Provider value={shellCtx}>
      <View
        style={[
          styles.shell,
          {
            backgroundColor: colors.background,
            flexDirection: useSidebar ? 'row' : 'column',
          },
        ]}
      >
        {useSidebar && (
          <Sidebar
            activeRoute={activeRoute}
            width={sidebarWidth}
            onSelectRoute={handleSelectRoute}
          />
        )}

        <View style={styles.contentHost}>{children}</View>

        {!useSidebar && (
          <BottomTabBar
            activeRoute={activeRoute}
            onSelectRoute={handleSelectRoute}
          />
        )}

        <SpotlightSearchModal
          visible={spotlightOpen}
          onClose={closeSpotlight}
          onLookupDictionary={openDictionary}
        />

        <DictionaryModal
          visible={dictionaryState.open}
          initialQuery={dictionaryState.query}
          onClose={closeDictionary}
        />
      </View>
    </ShellContext.Provider>
  );
}

export interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Provides unified Safe Area padding, Editorial Ivory background, responsive
 * max-width centering, and ultra-lightweight 100% UI-thread directional tab slide.
 */
export function ScreenContainer({
  children,
  scrollable = true,
  style,
  contentStyle,
}: ScreenContainerProps) {
  const { colors } = useTheme();
  const { useSidebar, horizontalPadding, contentMaxWidth } =
    useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { getDirection } = useContext(ShellContext);

  const hasMountedRef = useRef(false);
  const enterProgress = useSharedValue(1);
  const slideDir = useSharedValue<number>(1);

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      slideDir.set(getDirection());
      enterProgress.set(0);
      enterProgress.set(
        withTiming(1, {
          duration: 165,
          easing: MOTION.easingEditorial,
        })
      );
    }, [enterProgress, getDirection, slideDir])
  );

  const tabSceneStyle = useAnimatedStyle(() => {
    const p = enterProgress.get();
    const d = slideDir.get();
    return {
      opacity: interpolate(p, [0, 1], [0.64, 1]),
      transform: [{ translateX: interpolate(p, [0, 1], [d * 15, 0]) }],
    };
  });

  const topPad = Math.max(insets.top, 16) + (useSidebar ? 12 : 8);
  const bottomPad = useSidebar
    ? Math.max(insets.bottom, 28)
    : Math.max(insets.bottom, 12) + 106;
  const rightPad = Math.max(insets.right, horizontalPadding);
  const leftPad = useSidebar
    ? horizontalPadding
    : Math.max(insets.left, horizontalPadding);

  if (!scrollable) {
    return (
      <View
        style={[
          styles.screenBase,
          {
            backgroundColor: colors.background,
            paddingTop: topPad,
            paddingBottom: bottomPad,
            paddingLeft: leftPad,
            paddingRight: rightPad,
          },
          style,
        ]}
      >
        <Animated.View
          style={[
            styles.innerMax,
            { maxWidth: contentMaxWidth },
            tabSceneStyle,
            contentStyle,
          ]}
        >
          {children}
        </Animated.View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screenBase, { backgroundColor: colors.background }, style]}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: topPad,
          paddingBottom: bottomPad,
          paddingLeft: leftPad,
          paddingRight: rightPad,
        },
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Animated.View
        style={[
          styles.innerMax,
          { maxWidth: contentMaxWidth },
          tabSceneStyle,
          contentStyle,
        ]}
      >
        {children}
      </Animated.View>
    </ScrollView>
  );
}

export { MAIN_NAV_ITEMS };

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
  contentHost: {
    flex: 1,
    minWidth: 0,
  },
  screenBase: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  innerMax: {
    width: '100%',
    alignSelf: 'center',
    flex: 1,
  },
});
