import type { EditorialArtworkKind } from '@/components/motion';
import type { AppSettings, VocabularyWord } from '@/types';

export interface EditorialQuote {
  id: string;
  text: string;
  translation: string;
  author: string;
}

export interface EditorialWordRecord extends VocabularyWord {
  artwork: EditorialArtworkKind;
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  dailyGoal: 15,
  dailyWordGoal: 10,
  pronunciationAccent: 'en-US',
  themeMode: 'light',
  reminderEnabled: true,
  reminderTime: '09:00',
  textSize: 'medium',
  hasCompletedOnboarding: false,
  appLanguage: 'en',
  nativeLanguage: 'vi',
  learningLevel: 'Intermediate',
};

export const DAILY_QUOTES: EditorialQuote[] = [
  {
    id: 'q1',
    text: 'One language sets you in a corridor for life. Two languages open every door along the way.',
    translation: 'Một ngôn ngữ đặt bạn vào hành lang của cuộc đời. Hai ngôn ngữ mở ra mọi cánh cửa dọc đường đi.',
    author: 'Frank Smith',
  },
  {
    id: 'q2',
    text: 'Small, unhurried steps taken every morning accomplish far more than occasional bursts of intensity.',
    translation: 'Những bước nhỏ thong thả mỗi buổi sáng mang lại nhiều thành quả hơn hẳn những đợt cố gắng ngắt quãng.',
    author: 'Lingo Editorial Note',
  },
  {
    id: 'q3',
    text: 'To learn a new word is to sharpen the lens through which you see the world.',
    translation: 'Học thêm một từ mới là mài sắc thêm lăng kính bạn dùng để nhìn ngắm thế giới.',
    author: 'Lingo Editorial Note',
  },
  {
    id: 'q4',
    text: 'Fluency is built in quiet ten-minute sessions that no one else sees.',
    translation: 'Sự lưu loát được xây nên từ những phiên học mười phút tĩnh lặng mỗi ngày.',
    author: 'Lingo Editorial Note',
  },
];
