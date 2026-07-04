export interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  image?: string; // base64 encoded string starting with data:image/...
  timestamp: Date;
}

export interface Question {
  id: string;
  text: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
}

export interface Theory {
  title: string;
  content: string;
  examples: string[];
}

export interface TutorContext {
  currentTopic: string;
  studentLevel: string;
  targetExam?: string;
}

export interface TutorResponse {
  ocrText?: string;
  translation?: string;
  grammarAnalysis?: string;
  vocabularyList?: { word: string; meaning: string; phonetic?: string; example?: string }[];
  explanation?: string;
}

export interface ChatMessage {
  role: "user" | "model";
  content: string;
  image?: string;
}
