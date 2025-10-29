declare module '*.json' {
  const value: any;
  export default value;
}

declare module './data/english.json' {
  interface Flashcard {
    id: number;
    polish: string;
    foreign: string;
    example: string;
  }

  interface Lesson {
    id: number;
    name: string;
    category: string;
    type: string;
    difficulty: string;
    nextLessonId: number | null;
    flashcards: Flashcard[];
  }

  interface LanguageData {
    language: string;
    lessons: Lesson[];
  }

  const data: LanguageData;
  export default data;
}

declare module './data/spanish.json' {
  interface Flashcard {
    id: number;
    polish: string;
    foreign: string;
    example: string;
  }

  interface Lesson {
    id: number;
    name: string;
    category: string;
    type: string;
    difficulty: string;
    nextLessonId: number | null;
    flashcards: Flashcard[];
  }

  interface LanguageData {
    language: string;
    lessons: Lesson[];
  }

  const data: LanguageData;
  export default data;
}