import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LingoLogo } from '@/components/icons';
import { useI18n, type TranslationKey } from '@/i18n';
import { useTheme } from '@/theme';
import {
  MAIN_NAV_ITEMS,
  type MainNavItemConfig,
  type MainRouteKey,
} from '@/types';
import { NavigationItem } from './NavigationItem';

export interface SidebarProps {
  activeRoute: MainRouteKey;
  width: number;
  onSelectRoute: (item: MainNavItemConfig) => void;
}

const SIDEBAR_ITEMS = MAIN_NAV_ITEMS.filter((item) => item.showInSidebar);

const NAV_I18N_KEY: Record<MainRouteKey, TranslationKey> = {
  home: 'navHome',
  vocabulary: 'navVocabulary',
  review: 'navReview',
  progress: 'navProgress',
  settings: 'navSettings',
};

export const Sidebar = React.memo(function Sidebar({
  activeRoute,
  width,
  onSelectRoute,
}: SidebarProps) {
  const { colors, typography, radius } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          width,
          backgroundColor: colors.sidebar,
          paddingTop: Math.max(insets.top, 20) + 8,
          paddingBottom: Math.max(insets.bottom, 20),
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: 16,
        },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel="Primary navigation"
    >
      <View style={styles.brandHeader}>
        <LingoLogo variant="sidebar" size="md" showMark />
      </View>

      <ScrollView
        style={styles.navList}
        contentContainerStyle={styles.navListContent}
        showsVerticalScrollIndicator={false}
      >
        {SIDEBAR_ITEMS.map((item) => (
          <NavigationItem
            key={item.key}
            item={{ ...item, label: t(NAV_I18N_KEY[item.key]) }}
            active={activeRoute === item.key}
            variant="sidebar"
            onPress={() => onSelectRoute(item)}
          />
        ))}
      </ScrollView>

      <View
        style={[
          styles.footerBadge,
          {
            backgroundColor: colors.sidebarSurface,
            borderRadius: radius.pill,
          },
        ]}
      >
        <View
          style={[styles.offlineDot, { backgroundColor: colors.success }]}
        />
        <Text
          style={[typography.caption, { color: colors.sidebarSecondaryText }]}
          numberOfLines={1}
        >
          {t('offlineBadge')}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    height: '100%',
    justifyContent: 'space-between',
  },
  brandHeader: {
    paddingHorizontal: 8,
    paddingBottom: 24,
  },
  navList: {
    flex: 1,
  },
  navListContent: {
    gap: 4,
  },
  footerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
    marginTop: 12,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
