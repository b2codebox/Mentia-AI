import type { ModelId } from './config';

export type Mode = 'chat' | 'work' | 'mentia';

export type View =
  | 'chat'
  | 'checkin'
  | 'images'
  | 'scheduled'
  | 'library'
  | 'plugins'
  | 'apps'
  | 'codes'
  | 'explore';

export type Intensity = 'low' | 'medium' | 'high';

export interface Emotion {
  label: string;
  intensity: Intensity;
}

export type Widget = 'breathing' | 'checkin';

export interface Attachment {
  id: string;
  name: string;
  kind: 'file' | 'image' | 'screenshot';
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: Attachment[];
  emotion?: Emotion;
  widget?: Widget;
  feedback?: 'up' | 'down';
  /** index of the canned variant used, so "regenerate" can pick a different one */
  variant?: number;
  stopped?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  mode: Mode;
  model: ModelId;
  messages: Message[];
  updatedAt: number;
  archived?: boolean;
  /** Temporary chats are never persisted or listed in Recents. */
  temporary?: boolean;
}

export interface Project {
  id: string;
  name: string;
}

export interface MoodEntry {
  /** ISO date, yyyy-mm-dd */
  date: string;
  /** 1 (awful) – 5 (great) */
  level: number;
}

export interface Settings {
  theme: 'light' | 'dark';
  language: string;
  customInstructions: string;
  aboutYou: string;
}
