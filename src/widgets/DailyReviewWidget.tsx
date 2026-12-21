import {
  Divider,
  Gauge,
  HStack,
  Image,
  Spacer,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  gaugeStyle,
  kerning,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  opacity,
  scaleEffect,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type DailyReviewWidgetProps = {
  dueCount: number;
  streakDays: number;
  masteredCount: number;
  totalWords: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  overlineLabel: string;
  dueLabel: string;
  streakLabel: string;
  masteredLabel: string;
  ctaLabel: string;
  daysShort: string;
  minutesShort: string;
};

const INITIAL_REVIEW_PROPS: DailyReviewWidgetProps = {
  dueCount: 0,
  streakDays: 0,
  masteredCount: 0,
  totalWords: 0,
  todayMinutes: 0,
  dailyGoalMinutes: 15,
  overlineLabel: 'DAILY REVIEW',
  dueLabel: 'Words Due',
  streakLabel: 'Streak',
  masteredLabel: 'Mastered',
  ctaLabel: 'Start Flashcards',
  daysShort: 'd',
  minutesShort: 'm',
};

const DailyReviewLayout = (
  props: DailyReviewWidgetProps,
  environment: WidgetEnvironment
) => {
  'widget';

  const p = props ?? ({} as Partial<DailyReviewWidgetProps>);
  const env = environment ?? ({} as WidgetEnvironment);
  const isDark = env.colorScheme === 'dark';
  const family = env.widgetFamily ?? 'systemSmall';
  const isSmall = family === 'systemSmall';

  const bgGradient = isDark
    ? {
        type: 'linearGradient' as const,
        colors: ['#261F1A', '#14110F'],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 },
      }
    : {
        type: 'linearGradient' as const,
        colors: ['#FFFDF9', '#F4E5D2'],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 },
      };

  const primary = isDark ? '#F7F1E8' : '#1A1714';
  const secondary = isDark ? '#A99F93' : '#746A5E';
  const accent = isDark ? '#EC9A5E' : '#D97236';

  const dueCount = typeof p.dueCount === 'number' ? p.dueCount : 0;
  const streakDays = typeof p.streakDays === 'number' ? p.streakDays : 0;
  const masteredCount = typeof p.masteredCount === 'number' ? p.masteredCount : 0;
  const totalWords = typeof p.totalWords === 'number' ? p.totalWords : 0;
  const todayMinutes = typeof p.todayMinutes === 'number' ? p.todayMinutes : 0;
  const goal = Math.max(
    1,
    typeof p.dailyGoalMinutes === 'number' ? p.dailyGoalMinutes : 15
  );
  const progress = Math.min(1, Math.max(0, todayMinutes / goal));
  const pct = Math.round(progress * 100);

  const overlineLabel = p.overlineLabel || 'DAILY REVIEW';
  const dueLabel = p.dueLabel || 'Words Due';
  const streakLabel = p.streakLabel || 'Streak';
  const masteredLabel = p.masteredLabel || 'Mastered';
  const daysShort = p.daysShort || 'd';
  const minutesShort = p.minutesShort || 'm';

  if (isSmall) {
    return (
      <VStack
        alignment="leading"
        spacing={0}
        modifiers={[
          containerBackground(bgGradient, 'widget'),
          widgetURL('lingo://review'),
        ]}
      >
        {/* Top Row: Circular Goal Ring + Streak Flame */}
        <HStack alignment="center">
          <Gauge
            value={progress}
            min={0}
            max={1}
            currentValueLabel={
              <Text
                modifiers={[
                  font({ size: 11, weight: 'bold' }),
                  monospacedDigit(),
                  foregroundStyle(primary),
                ]}
              >
                {`${pct}%`}
              </Text>
            }
            modifiers={[gaugeStyle('circularCapacity'), tint(accent)]}
          >
            <Text modifiers={[font({ size: 8 })]}>{minutesShort}</Text>
          </Gauge>

          <Spacer />

          <HStack alignment="center" spacing={3}>
            <Image systemName="flame.fill" size={13} color={accent} />
            <Text
              modifiers={[
                font({ size: 13, weight: 'bold' }),
                monospacedDigit(),
                foregroundStyle(accent),
                lineLimit(1),
              ]}
            >
              {`${streakDays}${daysShort}`}
            </Text>
          </HStack>
        </HStack>

        <Spacer />

        {/* Bottom Focal Metric */}
        <VStack alignment="leading" spacing={1}>
          <Text
            modifiers={[
              font({ size: 38, weight: 'bold', design: 'serif' }),
              monospacedDigit(),
              foregroundStyle(primary),
              lineLimit(1),
              minimumScaleFactor(0.75),
            ]}
          >
            {`${dueCount}`}
          </Text>
          <Text
            modifiers={[
              font({ size: 12, weight: 'medium' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {dueLabel}
          </Text>
        </VStack>
      </VStack>
    );
  }

  return (
    <HStack
      alignment="center"
      spacing={20}
      modifiers={[
        containerBackground(bgGradient, 'widget'),
        widgetURL('lingo://review'),
      ]}
    >
      {/* Left: Prominent Apple-Style Circular Goal Ring */}
      <VStack alignment="center" spacing={10}>
        <Gauge
          value={progress}
          min={0}
          max={1}
          currentValueLabel={
            <Text
              modifiers={[
                font({ size: 13, weight: 'bold' }),
                monospacedDigit(),
                foregroundStyle(primary),
              ]}
            >
              {`${pct}%`}
            </Text>
          }
          modifiers={[
            gaugeStyle('circularCapacity'),
            tint(accent),
            scaleEffect(1.32),
          ]}
        >
          <Text modifiers={[font({ size: 8 })]}>{minutesShort}</Text>
        </Gauge>
        <Text
          modifiers={[
            font({ size: 11, weight: 'semibold' }),
            monospacedDigit(),
            foregroundStyle(secondary),
            lineLimit(1),
          ]}
        >
          {`${todayMinutes}/${goal}${minutesShort}`}
        </Text>
      </VStack>

      {/* Right: Clean Open Editorial Typography */}
      <VStack alignment="leading" spacing={8}>
        <Text
          modifiers={[
            font({ size: 10, weight: 'bold' }),
            kerning(1.1),
            foregroundStyle(accent),
            lineLimit(1),
          ]}
        >
          {overlineLabel}
        </Text>

        <HStack alignment="firstTextBaseline" spacing={7}>
          <Text
            modifiers={[
              font({ size: 36, weight: 'bold', design: 'serif' }),
              monospacedDigit(),
              foregroundStyle(primary),
              lineLimit(1),
              minimumScaleFactor(0.75),
            ]}
          >
            {`${dueCount}`}
          </Text>
          <Text
            modifiers={[
              font({ size: 13, weight: 'medium' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {dueLabel}
          </Text>
        </HStack>

        <Divider modifiers={[opacity(0.35)]} />

        <HStack alignment="center" spacing={14}>
          <HStack alignment="center" spacing={4}>
            <Image systemName="flame.fill" size={12} color={accent} />
            <Text
              modifiers={[
                font({ size: 12, weight: 'semibold' }),
                monospacedDigit(),
                foregroundStyle(primary),
                lineLimit(1),
              ]}
            >
              {`${streakDays}${daysShort}`}
            </Text>
            <Text
              modifiers={[
                font({ size: 11, weight: 'regular' }),
                foregroundStyle(secondary),
                lineLimit(1),
              ]}
            >
              {streakLabel}
            </Text>
          </HStack>

          <Spacer />

          <HStack alignment="center" spacing={4}>
            <Text
              modifiers={[
                font({ size: 12, weight: 'semibold' }),
                monospacedDigit(),
                foregroundStyle(primary),
                lineLimit(1),
              ]}
            >
              {`${masteredCount}/${totalWords}`}
            </Text>
            <Text
              modifiers={[
                font({ size: 11, weight: 'regular' }),
                foregroundStyle(secondary),
                lineLimit(1),
              ]}
            >
              {masteredLabel}
            </Text>
          </HStack>
        </HStack>
      </VStack>
    </HStack>
  );
};

export const DailyReviewWidget = createWidget<DailyReviewWidgetProps>(
  'DailyReviewWidget',
  DailyReviewLayout,
  INITIAL_REVIEW_PROPS
);

export default DailyReviewWidget;
