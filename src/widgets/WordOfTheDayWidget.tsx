import {
  Circle,
  HStack,
  Image,
  Label,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  italic,
  kerning,
  lineLimit,
  minimumScaleFactor,
  opacity,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type WordOfTheDayWidgetProps = {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  definition: string;
  example: string;
  categoryName: string;
  overlineLabel: string;
  emptyHint: string;
};

const INITIAL_WORD_PROPS: WordOfTheDayWidgetProps = {
  word: 'serenity',
  phonetic: '/səˈrenəti/',
  partOfSpeech: 'noun',
  meaning: 'sự thanh bình, yên tĩnh',
  definition: 'The state of being calm, peaceful, and untroubled.',
  example: 'Early morning walks brought a quiet serenity to her day.',
  categoryName: 'Daily Life',
  overlineLabel: 'WORD OF THE DAY',
  emptyHint: 'Open Lingo to add your first word',
};

const WordOfTheDayLayout = (
  props: WordOfTheDayWidgetProps,
  environment: WidgetEnvironment
) => {
  'widget';

  const p = props ?? ({} as Partial<WordOfTheDayWidgetProps>);
  const env = environment ?? ({} as WidgetEnvironment);
  const isDark = env.colorScheme === 'dark';
  const family = env.widgetFamily ?? 'systemSmall';
  const isSmall = family === 'systemSmall';
  const isLarge = family === 'systemLarge';
  const isAccessoryInline = family === 'accessoryInline';
  const isAccessoryRectangular = family === 'accessoryRectangular';

  const bgGradient = isDark
    ? {
        type: 'linearGradient' as const,
        colors: ['#251F1B', '#14110F'],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 },
      }
    : {
        type: 'linearGradient' as const,
        colors: ['#FFFDF9', '#F2E5D3'],
        startPoint: { x: 0, y: 0 },
        endPoint: { x: 1, y: 1 },
      };

  const primary = isDark ? '#F7F1E8' : '#1A1714';
  const secondary = isDark ? '#A99F93' : '#746A5E';
  const accent = isDark ? '#EC9A5E' : '#D97236';

  const wordText = typeof p.word === 'string' ? p.word : '';
  const phoneticText = typeof p.phonetic === 'string' ? p.phonetic : '';
  const posText = typeof p.partOfSpeech === 'string' ? p.partOfSpeech : '';
  const meaningText = typeof p.meaning === 'string' ? p.meaning : '';
  const definitionText = typeof p.definition === 'string' ? p.definition : '';
  const exampleText = typeof p.example === 'string' ? p.example : '';
  const categoryText =
    typeof p.categoryName === 'string' && p.categoryName
      ? p.categoryName
      : 'Lingo';
  const emptyHintText =
    typeof p.emptyHint === 'string' && p.emptyHint
      ? p.emptyHint
      : 'Open Lingo to add your first word';

  const hasWord = Boolean(wordText);

  // Lock Screen: Single-line inline widget above the clock
  if (isAccessoryInline) {
    const inlineText = hasWord
      ? meaningText
        ? `${wordText} · ${meaningText}`
        : wordText
      : 'Lingo';
    return (
      <Label
        title={inlineText}
        systemImage="book.closed.fill"
        modifiers={[
          containerBackground('#00000000', 'widget'),
          widgetURL('lingo://home'),
        ]}
      />
    );
  }

  // Lock Screen: Rectangular widget below the clock
  if (isAccessoryRectangular) {
    if (!hasWord) {
      return (
        <VStack
          alignment="leading"
          spacing={3}
          modifiers={[
            containerBackground('#00000000', 'widget'),
            widgetURL('lingo://home'),
          ]}
        >
          <HStack alignment="center" spacing={4}>
            <Image systemName="book.closed.fill" size={11} />
            <Text modifiers={[font({ size: 11, weight: 'bold' }), kerning(0.8)]}>
              LINGO
            </Text>
          </HStack>
          <Text
            modifiers={[
              font({ size: 12, weight: 'regular' }),
              opacity(0.8),
              lineLimit(2),
            ]}
          >
            {emptyHintText}
          </Text>
        </VStack>
      );
    }

    return (
      <VStack
        alignment="leading"
        spacing={2}
        modifiers={[
          containerBackground('#00000000', 'widget'),
          widgetURL('lingo://home'),
        ]}
      >
        <HStack alignment="firstTextBaseline" spacing={5}>
          <Text
            modifiers={[
              font({ size: 16, weight: 'bold', design: 'serif' }),
              lineLimit(1),
              minimumScaleFactor(0.75),
            ]}
          >
            {wordText}
          </Text>
          {phoneticText ? (
            <Text
              modifiers={[
                font({ size: 10, weight: 'regular' }),
                opacity(0.75),
                lineLimit(1),
              ]}
            >
              {phoneticText}
            </Text>
          ) : null}
        </HStack>
        <Text
          modifiers={[
            font({ size: 13, weight: 'medium' }),
            opacity(0.9),
            lineLimit(2),
          ]}
        >
          {meaningText || definitionText}
        </Text>
      </VStack>
    );
  }

  if (!hasWord) {
    return (
      <VStack
        alignment="leading"
        spacing={8}
        modifiers={[
          containerBackground(bgGradient, 'widget'),
          widgetURL('lingo://home'),
        ]}
      >
        <HStack alignment="center" spacing={6}>
          <Circle modifiers={[frame({ width: 6, height: 6 }), foregroundStyle(accent)]} />
          <Text
            modifiers={[
              font({ size: 10, weight: 'bold' }),
              kerning(1.2),
              foregroundStyle(accent),
            ]}
          >
            LINGO
          </Text>
          <Spacer />
        </HStack>
        <Spacer />
        <Text
          modifiers={[
            font({ size: 15, weight: 'medium', design: 'serif' }),
            foregroundStyle(secondary),
            lineLimit(3),
          ]}
        >
          {emptyHintText}
        </Text>
        <Spacer />
      </VStack>
    );
  }

  return (
    <VStack
      alignment="leading"
      spacing={0}
      modifiers={[
        containerBackground(bgGradient, 'widget'),
        widgetURL('lingo://home'),
      ]}
    >
      {/* Minimal Editorial Masthead */}
      <HStack alignment="center" spacing={6}>
        <Circle
          modifiers={[frame({ width: 6, height: 6 }), foregroundStyle(accent)]}
        />
        <Text
          modifiers={[
            font({ size: 10, weight: 'bold' }),
            kerning(1.1),
            foregroundStyle(accent),
            lineLimit(1),
          ]}
        >
          {categoryText.toUpperCase()}
        </Text>
        <Spacer />
        {!isSmall && posText ? (
          <Text
            modifiers={[
              font({ size: 11, design: 'serif' }),
              italic(),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {posText}
          </Text>
        ) : null}
      </HStack>

      <Spacer />

      {/* Hero Editorial Word + IPA */}
      <VStack alignment="leading" spacing={3}>
        <Text
          modifiers={[
            font({
              size: isSmall ? 26 : isLarge ? 38 : 32,
              weight: 'bold',
              design: 'serif',
            }),
            foregroundStyle(primary),
            lineLimit(1),
            minimumScaleFactor(0.68),
          ]}
        >
          {wordText}
        </Text>

        {phoneticText ? (
          <Text
            modifiers={[
              font({ size: isSmall ? 11 : 13, weight: 'regular' }),
              foregroundStyle(secondary),
              lineLimit(1),
            ]}
          >
            {isSmall && posText ? `${phoneticText} · ${posText}` : phoneticText}
          </Text>
        ) : null}
      </VStack>

      {/* Signature Terracotta Editorial Accent Bar */}
      <VStack alignment="leading" spacing={6} modifiers={[]}>
        <RoundedRectangle
          cornerRadius={2}
          modifiers={[
            frame({ width: 22, height: 2.5 }),
            foregroundStyle(accent),
            opacity(0.85),
          ]}
        />
        <Text
          modifiers={[
            font({ size: isSmall ? 13 : isLarge ? 17 : 15, weight: 'semibold' }),
            foregroundStyle(primary),
            lineLimit(2),
          ]}
        >
          {meaningText}
        </Text>
      </VStack>

      {!isSmall && exampleText ? (
        <>
          <Spacer />
          <HStack alignment="top" spacing={7}>
            <RoundedRectangle
              cornerRadius={1.5}
              modifiers={[
                frame({ width: 2, height: isLarge ? 36 : 26 }),
                foregroundStyle(accent),
                opacity(0.45),
              ]}
            />
            <Text
              modifiers={[
                font({ size: isLarge ? 14 : 12, design: 'serif' }),
                italic(),
                foregroundStyle(secondary),
                lineLimit(isLarge ? 3 : 2),
              ]}
            >
              {exampleText}
            </Text>
          </HStack>
        </>
      ) : null}

      {isLarge && definitionText ? (
        <>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 13, weight: 'regular' }),
              foregroundStyle(secondary),
              lineLimit(3),
            ]}
          >
            {definitionText}
          </Text>
        </>
      ) : null}
    </VStack>
  );
};

export const WordOfTheDayWidget = createWidget<WordOfTheDayWidgetProps>(
  'WordOfTheDayWidget',
  WordOfTheDayLayout,
  INITIAL_WORD_PROPS
);

export default WordOfTheDayWidget;
