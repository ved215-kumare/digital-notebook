export interface User {
  id: string;
  email: string;
  name: string;
  mobile?: string;
  avatarUrl?: string;
}

export interface Attachment {
  name: string;
  size: string;
  url: string;
  type?: string;
  borderStyle?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface DiaryEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  mood: string;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  target: string;
  current: string;
  progress: number;
  category: string;
  subtasks: Subtask[];
  createdAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export type TabType = "dashboard" | "diaries" | "goals" | "notes" | "day-manager";
