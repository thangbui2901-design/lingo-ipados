import {
  HStack,
  Image,
  ProgressView,
  Spacer,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  shapes,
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

  const isDark = environment.colorScheme === 'dark';
  const family = environment.widgetFamily ?? 'systemSmall';
  const isSmall = family === 'systemSmall';

  const bg = isDark ? '#1C1917' : '#F5F0E8';
  const surface = isDark ? '#282420' : '#FFFCF7';
  const primary = isDark ? '#F5EFE6' : '#191714';
  const secondary = isDark ? '#B2A89C' : '#6F665C';
  const accent = isDark ? '#EC9A5E' : '#C96D2E';
  const softAccent = isDark ? '#38291E' : '#F6DDC7';
  const success = isDark ? '#78C291' : '#3E7A56';

  const goal = Math.max(1, props.dailyGoalMinutes || 15);
  const progress = Math.min(1, Math.max(0, (props.todayMinutes || 0) / goal));

  if (isSmall) {
    return (
      <VStack
        alignment="leading"
        spacing={6}
        modifiers={[
          frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' }),
          padding({ all: 2 }),
          containerBackground(bg, 'widget'),
          widgetURL('lingo://review'),
        ]}
      >
        <HStack alignment="center" spacing={4}>
          <Image systemName="flame.fill" size={12} color={accent} />
          <Text
            modifiers={[
              font({ size: 12, weight: 'bold' }),
              foregroundStyle(accent),
              lineLimit(1),
            ]}
          >
            {`${props.streakDays}${props.daysShort}`}
          </Text>
          <Spacer />
          <Image systemName="rectangle.stack.fill" size={12} color={secondary} />
        </HStack>

        <Spacer />

        <VStack alignment="leading" spacing={1}>
          <Text
            modifiers={[
              font({ size: 34, weight: 'bold', design: 'serif' }),
              foregroundStyle(primary),
              lineLimit(1),
              minimumScaleFactor(0.75),
            ]}
          >
            {`${props.dueCount}`}
          </Text>
          <Text
            modifiers={[
              font({ size: 12, weight: 'medium' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {props.dueLabel}
          </Text>
        </VStack>

        <Spacer />

        <VStack alignment="leading" spacing={4}>
          <ProgressView value={progress} modifiers={[tint(accent)]} />
          <HStack alignment="center">
            <Text
              modifiers={[
                font({ size: 10, weight: 'semibold' }),
                foregroundStyle(secondary),
              ]}
            >
              {`${props.todayMinutes}/${goal}${props.minutesShort}`}
            </Text>
            <Spacer />
            <Text
              modifiers={[
                font({ size: 10, weight: 'bold' }),
                foregroundStyle(accent),
              ]}
            >
              {`${Math.round(progress * 100)}%`}
            </Text>
          </HStack>
        </VStack>
      </VStack>
    );
  }

  return (
    <HStack
      alignment="center"
      spacing={14}
      modifiers={[
        frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'leading' }),
        padding({ all: 4 }),
        containerBackground(bg, 'widget'),
        widgetURL('lingo://review'),
      ]}
    >
      {/* Left: Due Words Hero & CTA */}
      <VStack
        alignment="leading"
        spacing={6}
        modifiers={[frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' })]}
      >
        <Text
          modifiers={[
            font({ size: 10, weight: 'bold' }),
            foregroundStyle(accent),
            lineLimit(1),
          ]}
        >
          {props.overlineLabel}
        </Text>

        <HStack alignment="firstTextBaseline" spacing={6}>
          <Text
            modifiers={[
              font({ size: 36, weight: 'bold', design: 'serif' }),
              foregroundStyle(primary),
              lineLimit(1),
              minimumScaleFactor(0.75),
            ]}
          >
            {`${props.dueCount}`}
          </Text>
          <Text
            modifiers={[
              font({ size: 12, weight: 'medium' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {props.dueLabel}
          </Text>
        </HStack>

        <Spacer />

        <HStack
          alignment="center"
          spacing={5}
          modifiers={[
            padding({ horizontal: 10, vertical: 6 }),
            background(softAccent, shapes.capsule()),
          ]}
        >
          <Image systemName="rectangle.stack.fill" size={11} color={accent} />
          <Text
            modifiers={[
              font({ size: 11, weight: 'bold' }),
              foregroundStyle(accent),
              lineLimit(1),
            ]}
          >
            {props.ctaLabel}
          </Text>
        </HStack>
      </VStack>

      {/* Right: Streak, Mastered, & Daily Goal */}
      <VStack
        alignment="leading"
        spacing={8}
        modifiers={[
          frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'topLeading' }),
          padding({ all: 11 }),
          background(surface, shapes.roundedRectangle({ cornerRadius: 14 })),
        ]}
      >
        <HStack alignment="center" spacing={6}>
          <Image systemName="flame.fill" size={13} color={accent} />
          <Text
            modifiers={[
              font({ size: 12, weight: 'medium' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {props.streakLabel}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 14, weight: 'bold', design: 'serif' }),
              foregroundStyle(primary),
            ]}
          >
            {`${props.streakDays}${props.daysShort}`}
          </Text>
        </HStack>

        <HStack alignment="center" spacing={6}>
          <Image systemName="checkmark.seal.fill" size={13} color={success} />
          <Text
            modifiers={[
              font({ size: 12, weight: 'medium' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {props.masteredLabel}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 14, weight: 'bold', design: 'serif' }),
              foregroundStyle(primary),
            ]}
          >
            {`${props.masteredCount}/${props.totalWords}`}
          </Text>
        </HStack>

        <Spacer />

        <VStack alignment="leading" spacing={4}>
          <ProgressView value={progress} modifiers={[tint(accent)]} />
          <HStack alignment="center">
            <Text
              modifiers={[
                font({ size: 10, weight: 'semibold' }),
                foregroundStyle(secondary),
              ]}
            >
              {`${props.todayMinutes}/${goal}${props.minutesShort}`}
            </Text>
            <Spacer />
            <Text
              modifiers={[
                font({ size: 10, weight: 'bold' }),
                foregroundStyle(accent),
              ]}
            >
              {`${Math.round(progress * 100)}%`}
            </Text>
          </HStack>
        </VStack>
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
