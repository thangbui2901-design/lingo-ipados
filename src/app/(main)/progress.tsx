import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { SegmentedControl } from '@/components/motion';
import { ScreenContainer } from '@/components/navigation';
import {
  Card,
  LoadingState,
  ProgressBar,
  ProgressRing,
  SectionHeader,
} from '@/components/ui';
import { useStudyState } from '@/context';
import { useResponsiveLayout } from '@/hooks';
import { useI18n } from '@/i18n';
import { useTheme } from '@/theme';

type RangeValue = '7d' | '30d' | 'all';
type ChartTab = 'time' | 'growth';

export default function ProgressScreen() {
  const { colors, typography, isDark } = useTheme();
  const { isTablet } = useResponsiveLayout();
  const { t } = useI18n();
  const {
    isReady,
    words,
    categories,
    reviewHistory,
    studySessions,
    settings,
    sessionMinutesStudied,
    currentStreakDays,
    weeklyActivity,
    masteredCount,
    reviewDueCount,
    favoriteCount,
  } = useStudyState();

  const [range, setRange] = useState<RangeValue>('7d');
  const [chartTab, setChartTab] = useState<ChartTab>('time');
  const [referenceNowMs] = useState(() => Date.now());

  const rangeOptions = useMemo(
    () =>
      [
        { value: '7d' as RangeValue, label: t('range7d') },
        { value: '30d' as RangeValue, label: t('range30d') },
        { value: 'all' as RangeValue, label: t('rangeAll') },
      ] as const,
    [t]
  );

  const chartOptions = useMemo(
    () =>
      [
        { value: 'time' as ChartTab, label: t('studyTime') },
        { value: 'growth' as ChartTab, label: t('wordsPracticed') },
      ] as const,
    [t]
  );

  const rangeCutoffMs = useMemo(() => {
    if (range === '7d') return referenceNowMs - 7 * 24 * 60 * 60 * 1000;
    if (range === '30d') return referenceNowMs - 30 * 24 * 60 * 60 * 1000;
    return 0;
  }, [range, referenceNowMs]);

  const filteredSessions = useMemo(
    () =>
      studySessions.filter(
        (s) => new Date(s.createdAt).getTime() >= rangeCutoffMs
      ),
    [rangeCutoffMs, studySessions]
  );

  const averageDailyMinutes = useMemo(() => {
    if (filteredSessions.length === 0) return 0;
    const totalMins = filteredSessions.reduce((acc, s) => acc + s.duration / 60, 0);
    const activeDays = new Set(
      filteredSessions.map((s) => s.createdAt.slice(0, 10))
    ).size;
    return activeDays > 0 ? Math.max(1, Math.round(totalMins / activeDays)) : 0;
  }, [filteredSessions]);

  const masteryRatio = words.length > 0 ? masteredCount / words.length : 0;
  const totalWordsCount = Math.max(1, words.length);

  const statusBreakdown = useMemo(() => {
    const counts = { new: 0, learning: 0, review: 0, mastered: 0 };
    for (const w of words) {
      counts[w.learningStatus] += 1;
    }
    return counts;
  }, [words]);

  const studyTimeSeries = useMemo(() => {
    if (range === '7d') {
      return weeklyActivity.map((d) => ({
        key: d.dateKey,
        label: d.label,
        minutes: d.minutes,
        highlight: d.isToday,
      }));
    }

    const buckets = [
      { key: 'w3', label: '3w', minutes: 0, highlight: false },
      { key: 'w2', label: '2w', minutes: 0, highlight: false },
      { key: 'w1', label: '1w', minutes: 0, highlight: false },
      { key: 'w0', label: t('today'), minutes: 0, highlight: true },
    ];
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    for (const s of filteredSessions) {
      const age = referenceNowMs - new Date(s.createdAt).getTime();
      const idx = Math.min(3, Math.max(0, 3 - Math.floor(age / weekMs)));
      buckets[idx].minutes += Math.round(s.duration / 60);
    }
    return buckets;
  }, [filteredSessions, range, referenceNowMs, t, weeklyActivity]);

  const maxStudyBar = Math.max(
    settings.dailyGoal,
    ...studyTimeSeries.map((b) => b.minutes),
    15
  );

  const growthPoints = useMemo(() => {
    return weeklyActivity.map((day, idx) => {
      const endOfDay = new Date(`${day.dateKey}T23:59:59`).getTime();
      const wordsReviewedByDay = new Set(
        reviewHistory
          .filter((r) => new Date(r.reviewDate).getTime() <= endOfDay)
          .map((r) => r.wordId)
      ).size;
      return {
        label: day.label,
        count: wordsReviewedByDay,
        x: 32 + idx * 49,
      };
    });
  }, [reviewHistory, weeklyActivity]);

  const maxGrowth = Math.max(...growthPoints.map((p) => p.count), 5);

  const growthPolyline = growthPoints
    .map((p) => {
      const y = 136 - Math.round((p.count / maxGrowth) * 96);
      return `${p.x},${y}`;
    })
    .join(' ');

  const masteryByTopic = useMemo(() => {
    return categories
      .map((cat) => {
        const catWords = words.filter(
          (w) => w.categoryId === cat.id || w.categoryName === cat.name
        );
        const mastered = catWords.filter(
          (w) => w.learningStatus === 'mastered'
        ).length;
        return {
          name: cat.name,
          mastered,
          total: catWords.length,
        };
      })
      .filter((entry) => entry.total > 0);
  }, [categories, words]);

  // 12-week (84-day) Editorial Terracotta Study Consistency Heatmap
  const heatmapWeeks = useMemo(() => {
    const activityByDay = new Map<string, number>();
    const toKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;

    for (const s of studySessions) {
      const d = new Date(s.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = toKey(d);
      activityByDay.set(key, (activityByDay.get(key) ?? 0) + Math.max(1, Math.round(s.duration / 60)));
    }
    for (const r of reviewHistory) {
      const d = new Date(r.reviewDate);
      if (Number.isNaN(d.getTime())) continue;
      const key = toKey(d);
      activityByDay.set(key, (activityByDay.get(key) ?? 0) + 1);
    }

    const totalDays = 12 * 7;
    const today = new Date(referenceNowMs);
    today.setHours(0, 0, 0, 0);
    const weeks: { key: string; level: 0 | 1 | 2 | 3 | 4 }[][] = [];
    for (let w = 0; w < 12; w += 1) {
      const col: { key: string; level: 0 | 1 | 2 | 3 | 4 }[] = [];
      for (let d = 0; d < 7; d += 1) {
        const offsetFromEnd = totalDays - 1 - (w * 7 + d);
        const dt = new Date(today);
        dt.setDate(today.getDate() - offsetFromEnd);
        const key = toKey(dt);
        const score = activityByDay.get(key) ?? 0;
        const level: 0 | 1 | 2 | 3 | 4 =
          score === 0 ? 0 : score < 5 ? 1 : score < 12 ? 2 : score < 22 ? 3 : 4;
        col.push({ key, level });
      }
      weeks.push(col);
    }
    return weeks;
  }, [referenceNowMs, reviewHistory, studySessions]);

  const heatmapSwatches = useMemo(
    () =>
      isDark
        ? ['#2E2925', '#4D3321', '#7A4929', '#B66A36', '#EC9A5E']
        : ['#EFEAE1', '#F6DFC9', '#F0BE90', '#EA9E5E', '#D87532'],
    [isDark]
  );

  if (!isReady) {
    return (
      <ScreenContainer>
        <LoadingState label={t('loadingLingo')} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.column}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Text
            style={[
              isTablet ? typography.displayLarge : typography.h1,
              { color: colors.primaryText },
            ]}
          >
            {t('progressTitle')}
          </Text>

          <SegmentedControl
            options={rangeOptions}
            value={range}
            onChange={setRange}
            style={styles.rangeControl}
          />
        </View>

        {/* Open Editorial Summary Band (NO 6 cluttered metric boxes!) */}
        <View style={styles.openSummaryBand}>
          <ProgressRing
            progress={masteryRatio}
            size={96}
            strokeWidth={9}
            centerLabel={`${Math.round(masteryRatio * 100)}%`}
            centerSublabel={t('masteredStatus')}
            color={colors.success}
          />

          <View style={styles.kpiGrid}>
            <View style={styles.kpiCell}>
              <Text style={[typography.metricMedium, { color: colors.primaryText }]}>
                {words.length}
              </Text>
              <Text style={[typography.caption, { color: colors.secondaryText }]}>
                {t('totalWords')}
              </Text>
            </View>

            <View style={styles.kpiCell}>
              <Text style={[typography.metricMedium, { color: colors.accent }]}>
                {currentStreakDays}{t('daysShort')}
              </Text>
              <Text style={[typography.caption, { color: colors.secondaryText }]}>
                {t('streak')}
              </Text>
            </View>

            <View style={styles.kpiCell}>
              <Text style={[typography.metricMedium, { color: colors.primaryText }]}>
                {reviewDueCount}
              </Text>
              <Text style={[typography.caption, { color: colors.secondaryText }]}>
                {t('due')}
              </Text>
            </View>

            <View style={styles.kpiCell}>
              <Text style={[typography.metricMedium, { color: colors.primaryText }]}>
                {averageDailyMinutes}{t('minutesShort')}
              </Text>
              <Text style={[typography.caption, { color: colors.secondaryText }]}>
                {t('dailyAvg')} · {favoriteCount} ♥
              </Text>
            </View>
          </View>
        </View>

        {/* Surface 1: Single Unified Activity Chart Card with Inline Toggle */}
        <Card style={styles.sectionCard}>
          <View style={styles.chartTopBar}>
            <View style={styles.flex1}>
              <Text style={[typography.h2, { color: colors.primaryText }]}>
                {t('activity')}
              </Text>
              <Text style={[typography.caption, { color: colors.secondaryText }]}>
                {t('today')}: {sessionMinutesStudied}/{settings.dailyGoal}{t('minutesShort')}
              </Text>
            </View>
            <SegmentedControl
              options={chartOptions}
              value={chartTab}
              onChange={setChartTab}
              style={styles.chartSwitch}
            />
          </View>

          <View style={styles.svgChartWrap}>
            {chartTab === 'time' ? (
              <Svg width="100%" height={175} viewBox="0 0 360 175">
                {[30, 80, 130].map((y) => (
                  <Line
                    key={y}
                    x1="12"
                    y1={y}
                    x2="348"
                    y2={y}
                    stroke={colors.divider}
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                ))}
                <Line
                  x1="12"
                  y1="145"
                  x2="348"
                  y2="145"
                  stroke={colors.divider}
                  strokeWidth="1.2"
                />

                {studyTimeSeries.map((point, idx) => {
                  const step = 336 / studyTimeSeries.length;
                  const barW = Math.min(34, step * 0.56);
                  const colX = 12 + idx * step + (step - barW) / 2;
                  const barH = Math.max(
                    4,
                    Math.round((point.minutes / maxStudyBar) * 108)
                  );
                  const barY = 145 - barH;

                  return (
                    <React.Fragment key={point.key}>
                      <Rect
                        x={colX}
                        y={barY}
                        width={barW}
                        height={barH}
                        rx={7}
                        fill={
                          point.minutes > 0
                            ? point.highlight
                              ? colors.accent
                              : colors.success
                            : colors.surfaceSubtle
                        }
                      />
                      <SvgText
                        x={colX + barW / 2}
                        y="165"
                        fontSize="11"
                        fill={
                          point.highlight
                            ? colors.primaryText
                            : colors.tertiaryText
                        }
                        fontWeight={point.highlight ? '700' : '500'}
                        textAnchor="middle"
                      >
                        {point.label}
                      </SvgText>
                    </React.Fragment>
                  );
                })}
              </Svg>
            ) : (
              <Svg width="100%" height={175} viewBox="0 0 360 175">
                {[40, 88, 136].map((y) => (
                  <Line
                    key={y}
                    x1="16"
                    y1={y}
                    x2="344"
                    y2={y}
                    stroke={colors.divider}
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                ))}
                <Polyline
                  points={growthPolyline}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {growthPoints.map((p) => {
                  const y = 136 - Math.round((p.count / maxGrowth) * 96);
                  return (
                    <React.Fragment key={p.label}>
                      <Circle
                        cx={p.x}
                        cy={y}
                        r={4.5}
                        fill={colors.surface}
                        stroke={colors.accent}
                        strokeWidth={2.5}
                      />
                      <SvgText
                        x={p.x}
                        y="162"
                        fontSize="11"
                        fill={colors.tertiaryText}
                        textAnchor="middle"
                      >
                        {p.label}
                      </SvgText>
                    </React.Fragment>
                  );
                })}
              </Svg>
            )}
          </View>

          {/* Subtle 12-Week Editorial Activity Heatmap */}
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <View style={styles.heatmapHeader}>
            <View>
              <Text style={[typography.bodySmall, { color: colors.primaryText, fontWeight: '700' }]}>
                {t('heatmapTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                {t('heatmapSubtitle')}
              </Text>
            </View>
            <View style={styles.heatmapLegend}>
              <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                {t('heatmapLess')}
              </Text>
              {heatmapSwatches.map((hex, i) => (
                <View
                  key={i}
                  style={[styles.heatmapLegendDot, { backgroundColor: hex }]}
                />
              ))}
              <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                {t('heatmapMore')}
              </Text>
            </View>
          </View>

          <View style={styles.heatmapGrid}>
            {heatmapWeeks.map((weekCol, wIdx) => (
              <View key={wIdx} style={styles.heatmapCol}>
                {weekCol.map((cell) => (
                  <View
                    key={cell.key}
                    style={[
                      styles.heatmapCell,
                      { backgroundColor: heatmapSwatches[cell.level] },
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
        </Card>

        {/* Surface 2: Single Unified Mastery Distribution & Books Breakdown */}
        <Card style={styles.sectionCard}>
          <SectionHeader title={t('mastery')} style={styles.subHeader} />

          {/* Clean Stacked Mastery Distribution Bar */}
          <View
            style={[
              styles.stackedTrack,
              { backgroundColor: colors.surfaceSubtle },
            ]}
          >
            {statusBreakdown.mastered > 0 && (
              <View
                style={{
                  flex: statusBreakdown.mastered / totalWordsCount,
                  backgroundColor: colors.success,
                  height: '100%',
                }}
              />
            )}
            {statusBreakdown.learning > 0 && (
              <View
                style={{
                  flex: statusBreakdown.learning / totalWordsCount,
                  backgroundColor: colors.accent,
                  height: '100%',
                }}
              />
            )}
            {statusBreakdown.review > 0 && (
              <View
                style={{
                  flex: statusBreakdown.review / totalWordsCount,
                  backgroundColor: colors.warning,
                  height: '100%',
                }}
              />
            )}
            {statusBreakdown.new > 0 && (
              <View
                style={{
                  flex: statusBreakdown.new / totalWordsCount,
                  backgroundColor: colors.divider,
                  height: '100%',
                }}
              />
            )}
          </View>

          <View style={styles.legendRow}>
            {[
              { label: t('masteredStatus'), count: statusBreakdown.mastered, color: colors.success },
              { label: t('learningStatus'), count: statusBreakdown.learning, color: colors.accent },
              { label: t('reviewStatus'), count: statusBreakdown.review, color: colors.warning },
              { label: t('newStatus'), count: statusBreakdown.new, color: colors.tertiaryText },
            ].map((item) => (
              <View key={item.label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                <Text style={[typography.caption, { color: colors.secondaryText }]}>
                  {item.label}{' '}
                  <Text style={{ color: colors.primaryText, fontWeight: '600' }}>
                    {item.count}
                  </Text>
                </Text>
              </View>
            ))}
          </View>

          {masteryByTopic.length > 0 && (
            <>
              <View
                style={[styles.divider, { backgroundColor: colors.divider }]}
              />

              <Text style={[styles.booksHeading, { color: colors.tertiaryText }]}>
                {t('byTopic').toUpperCase()}
              </Text>
              <View style={styles.breakdownList}>
                {masteryByTopic.map((item) => (
                  <ProgressBar
                    key={item.name}
                    label={item.name}
                    valueLabel={`${item.mastered}/${item.total}`}
                    progress={item.total > 0 ? item.mastered / item.total : 0}
                    color={colors.accent}
                    height={5}
                  />
                ))}
              </View>
            </>
          )}
        </Card>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  column: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  rangeControl: {
    minWidth: 196,
  },
  openSummaryBand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    paddingHorizontal: 4,
    paddingVertical: 8,
    marginBottom: 22,
  },
  kpiGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
    columnGap: 12,
  },
  kpiCell: {
    width: '45%',
    gap: 1,
  },
  sectionCard: {
    marginBottom: 16,
  },
  chartTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  chartSwitch: {
    minWidth: 186,
  },
  svgChartWrap: {
    width: '100%',
    paddingVertical: 4,
  },
  subHeader: {
    marginBottom: 14,
  },
  stackedTrack: {
    height: 10,
    borderRadius: 5,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 12,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 18,
  },
  booksHeading: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
    marginBottom: 12,
  },
  breakdownList: {
    gap: 12,
  },
  heatmapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heatmapLegendDot: {
    width: 9,
    height: 9,
    borderRadius: 2.5,
  },
  heatmapGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  heatmapCol: {
    flex: 1,
    gap: 5,
  },
  heatmapCell: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 3.5,
  },
});
