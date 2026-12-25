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
  isSynced?: boolean;
};

const INITIAL_WORD_PROPS: WordOfTheDayWidgetProps = {
  word: 'resilient',
  phonetic: '/rɪˈzɪl.jənt/',
  partOfSpeech: 'adj',
  meaning: 'kiên cường, bền bỉ',
  definition: 'Able to recover quickly from difficult conditions.',
  example: 'She remained calm and resilient through every setback.',
  categoryName: 'Daily Life',
  overlineLabel: 'WORD OF THE DAY',
  emptyHint: 'Open Lingo to add your first word',
  isSynced: false,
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

  const isLiveSynced = p.isSynced === true;

  // Built-in rotating deck guarantees hourly word rotation even when
  // sideloading with a Free Apple ID (AltStore/SideStore) strips App Groups.
  const builtInDeck: [string, string, string, string, string, string, string][] = [
    ['resilient', '/rɪˈzɪl.jənt/', 'adj', 'kiên cường, bền bỉ', 'She remained calm and resilient through every setback.', 'Daily Life', 'Able to recover quickly from difficult conditions.'],
    ['ephemeral', '/ɪˈfem.ər.əl/', 'adj', 'phù du, thoáng qua', 'Morning mist over the valley is brief and ephemeral.', 'Literature', 'Lasting for a very short time.'],
    ['eloquent', '/ˈel.ə.kwənt/', 'adj', 'hùng biện, lưu loát', 'He delivered an eloquent speech that moved the room.', 'Communication', 'Fluent or persuasive in speaking or writing.'],
    ['lucid', '/ˈluː.sɪd/', 'adj', 'minh bạch, rõ ràng', 'Her explanation of the theory was remarkably lucid.', 'Education', 'Expressed clearly and easy to understand.'],
    ['pragmatic', '/præɡˈmæt.ɪk/', 'adj', 'thực tế, thực dụng', 'We need a pragmatic plan that fits our current budget.', 'Business', 'Dealing with things sensibly and realistically.'],
    ['serendipity', '/ˌser.ənˈdɪp.ə.ti/', 'noun', 'sự tình cờ may mắn', 'Finding that quiet café in the alley was pure serendipity.', 'Daily Life', 'The occurrence of finding valuable things by chance.'],
    ['meticulous', '/məˈtɪk.jə.ləs/', 'adj', 'tỉ mỉ, kỹ lưỡng', 'Every detail in the report showed meticulous research.', 'Work', 'Showing great attention to detail; very careful.'],
    ['ubiquitous', '/juːˈbɪk.wɪ.təs/', 'adj', 'phổ biến khắp nơi', 'Contactless payment has become ubiquitous in big cities.', 'Technology', 'Present, appearing, or found everywhere.'],
    ['candor', '/ˈkæn.dər/', 'noun', 'sự thẳng thắn, chân thật', 'I appreciated her candor during the design review.', 'Communication', 'The quality of being open and honest in expression.'],
    ['momentum', '/məˈmen.təm/', 'noun', 'đà tiến triển, động lực', 'Ten minutes of daily reading keeps your learning momentum alive.', 'Growth', 'The driving force gained by the development of a process.'],
    ['nuance', '/ˈnjuː.ɑːns/', 'noun', 'sắc thái tinh tế', 'Good translation captures the nuance behind every phrase.', 'Language', 'A subtle difference in meaning, expression, or sound.'],
    ['tenacious', '/təˈneɪ.ʃəs/', 'adj', 'kiên trì, bền chí', 'Her tenacious practice paid off with a fluent interview.', 'Mindset', 'Persistent and determined not to give up easily.'],
    ['alleviate', '/əˈliː.vi.eɪt/', 'verb', 'làm dịu, giảm bớt', 'A short walk outside helped alleviate the afternoon fatigue.', 'Health', 'To make suffering, deficiency, or a problem less severe.'],
    ['coherent', '/kəʊˈhɪə.rənt/', 'adj', 'mạch lạc, chặt chẽ', 'Organize your notes into a coherent outline before writing.', 'Education', 'Logical and consistent; easy to follow.'],
    ['catalyst', '/ˈkæt.əl.ɪst/', 'noun', 'chất xúc tác, động lực', 'Traveling abroad became the catalyst for her confidence in English.', 'Growth', 'A person or thing that precipitates an event or change.'],
    ['versatile', '/ˈvɜː.sə.taɪl/', 'adj', 'đa năng, linh hoạt', 'This compact notebook is versatile enough for sketches and notes.', 'Daily Life', 'Able to adapt or be adapted to many different functions.'],
    ['brevity', '/ˈbrev.ə.ti/', 'noun', 'sự ngắn gọn, súc tích', 'The strength of her summary lay in its clarity and brevity.', 'Writing', 'Concise and exact use of words in writing or speech.'],
    ['empathy', '/ˈem.pə.θi/', 'noun', 'sự thấu cảm, đồng cảm', 'Listening with genuine empathy builds lasting trust.', 'Relationships', 'The ability to understand and share the feelings of another.'],
    ['innovate', '/ˈɪn.ə.veɪt/', 'verb', 'đổi mới, sáng tạo', 'Small teams often innovate faster because they stay close to users.', 'Technology', 'To make changes by introducing new methods or ideas.'],
    ['tranquil', '/ˈtræŋ.kwɪl/', 'adj', 'yên bình, tĩnh lặng', 'The lake looked completely tranquil just before sunrise.', 'Nature', 'Free from disturbance; calm and peaceful.'],
    ['diligent', '/ˈdɪl.ɪ.dʒənt/', 'adj', 'siêng năng, cần cù', 'Diligent review turns unfamiliar words into active vocabulary.', 'Study', 'Having or showing care and conscientiousness in one’s work.'],
    ['insightful', '/ˈɪn.saɪt.fəl/', 'adj', 'sâu sắc, thấu đáo', 'She asked an insightful question that reshaped the discussion.', 'Communication', 'Having or showing an accurate and deep understanding.'],
    ['feasible', '/ˈfiː.zə.bəl/', 'adj', 'khả thi, làm được', 'Finishing twenty cards before lunch is completely feasible.', 'Business', 'Possible to do easily or conveniently.'],
    ['gratitude', '/ˈɡræt.ɪ.tjuːd/', 'noun', 'lòng biết ơn', 'Writing three lines of gratitude each night calms the mind.', 'Daily Life', 'The quality of being thankful and ready to show appreciation.'],
    ['articulate', '/ɑːˈtɪk.jə.lət/', 'adj', 'diễn đạt rõ ràng, mạch lạc', 'Practice aloud to become more articulate under pressure.', 'Speaking', 'Having the ability to speak fluently and coherently.'],
    ['curiosity', '/ˌkjʊə.riˈɒs.ə.ti/', 'noun', 'sự tò mò, ham học hỏi', 'Genuine curiosity makes learning new languages effortless.', 'Mindset', 'A strong desire to know or learn something.'],
    ['substantial', '/səbˈstæn.ʃəl/', 'adj', 'đáng kể, vững chắc', 'Even fifteen minutes a day leads to substantial progress.', 'TOEIC', 'Of considerable importance, size, or worth.'],
    ['proficient', '/prəˈfɪʃ.ənt/', 'adj', 'thành thạo, giỏi giang', 'He became proficient in business English within a year.', 'Education', 'Competent or skilled in doing or using something.'],
    ['clarity', '/ˈklær.ə.ti/', 'noun', 'sự sáng rõ, rành mạch', 'Stepping away from the screen brought fresh clarity.', 'Mindset', 'The quality of being coherent, clear, and intelligible.'],
    ['endeavor', '/ɪnˈdev.ər/', 'noun', 'nỗ lực, sự cố gắng', 'Mastering a second language is a rewarding lifelong endeavor.', 'Growth', 'An attempt to achieve a goal through earnest effort.'],
    ['harmonious', '/hɑːˈməʊ.ni.əs/', 'adj', 'hài hoà, êm dịu', 'Warm paper tones create a calm, harmonious reading space.', 'Design', 'Forming a pleasing or consistent whole.'],
    ['adaptable', '/əˈdæp.tə.bəl/', 'adj', 'dễ thích nghi', 'Being adaptable helps you stay calm when plans shift.', 'Work', 'Able to adjust to new conditions quickly.'],
    ['persuasive', '/pəˈsweɪ.sɪv/', 'adj', 'có sức thuyết phục', 'Real examples always make an argument more persuasive.', 'Business', 'Good at persuading someone to do or believe something.'],
    ['mindful', '/ˈmaɪnd.fəl/', 'adj', 'chú tâm, tỉnh thức', 'Be mindful of pronunciation stress when learning new nouns.', 'Daily Life', 'Conscious or aware of something in the present moment.'],
    ['authentic', '/ɔːˈθen.tɪk/', 'adj', 'chân thực, đích thực', 'Reading authentic articles exposes you to natural phrasing.', 'Language', 'Of undisputed origin; genuine and real.'],
    ['serenity', '/səˈren.ə.ti/', 'noun', 'sự thanh bình, yên tĩnh', 'Early morning walks brought a quiet serenity to her day.', 'Daily Life', 'The state of being calm, peaceful, and untroubled.'],
  ];

  const envWithTs = env as WidgetEnvironment & { timestamp?: number };
  const nowMs =
    typeof envWithTs.timestamp === 'number' && envWithTs.timestamp > 0
      ? envWithTs.timestamp
      : Date.now();
  const fallbackIndex =
    Math.floor(nowMs / 3600000) % builtInDeck.length;
  const fallbackEntry = builtInDeck[fallbackIndex >= 0 ? fallbackIndex : 0];

  const wordText = isLiveSynced
    ? typeof p.word === 'string'
      ? p.word
      : ''
    : fallbackEntry[0];
  const phoneticText = isLiveSynced
    ? typeof p.phonetic === 'string'
      ? p.phonetic
      : ''
    : fallbackEntry[1];
  const posText = isLiveSynced
    ? typeof p.partOfSpeech === 'string'
      ? p.partOfSpeech
      : ''
    : fallbackEntry[2];
  const meaningText = isLiveSynced
    ? typeof p.meaning === 'string'
      ? p.meaning
      : ''
    : fallbackEntry[3];
  const exampleText = isLiveSynced
    ? typeof p.example === 'string'
      ? p.example
      : ''
    : fallbackEntry[4];
  const categoryText = isLiveSynced
    ? typeof p.categoryName === 'string' && p.categoryName
      ? p.categoryName
      : 'Lingo'
    : fallbackEntry[5];
  const definitionText = isLiveSynced
    ? typeof p.definition === 'string'
      ? p.definition
      : ''
    : fallbackEntry[6];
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
