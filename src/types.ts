import type { PlanId } from './config';
import type { RegionSetting } from './lib/region';
import type { ModelId } from './config';

export type Mode = 'chat' | 'work' | 'mentia';

export type View = 'chat' | 'checkin' | 'scheduled';

export type Intensity = 'low' | 'medium' | 'high';

export interface Emotion {
  label: string;
  intensity: Intensity;
}

export type Widget = 'breathing' | 'checkin' | 'crisis';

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
  /** True when the reply came from the escalated pool (same feeling came back). */
  escalated?: boolean;
  /**
   * Set when the message was copied into a new chat by the Chat/Work -> Mentia
   * handoff. It is shown in the new thread, but treated as read-only history:
   * no regenerate, no feedback, no second offer.
   */
  carriedFrom?: 'chat' | 'work';
  /**
   * The assistant's opening question in a chat started from an invitation card
   * ("Write or edit"). It is not a reply to anything: it gets copy only, and it
   * does not count towards reply rotation.
   */
  invitation?: boolean;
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
  /** A scripted persona conversation. Always temporary: it is never saved. */
  demo?: boolean;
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

export interface AIConfig {
  enabled: boolean;
  baseUrl: string;
  model: string;
  apiKey: string;
  /** Keep the key in localStorage so a reload does not forget it. Off = tab only. */
  remember: boolean;
  /**
   * Opt-in: send `reasoning_effort` when Think mode is on. Off by default
   * because a strict OpenAI-compatible gateway rejects unknown fields.
   */
  reasoning: boolean;
}

export interface VoiceConfig {
  enabled: boolean;
  /** ElevenLabs key. Stored the same way as the model key, never in the settings blob. */
  apiKey: string;
  /** Blank = use the first suitable voice on the account. */
  voiceId: string;
  /** An ElevenLabs agent. When set, voice mode is a live call with it. */
  agentId: string;
  remember: boolean;
}

/**
 * When the app should prompt a check-in. Stored as local wall-clock time
 * ("HH:MM") because that is what the person picked; the next occurrence is
 * computed against the current clock each render, never stored.
 */
export interface CheckinSchedule {
  daily: { on: boolean; time: string };
  weekly: { on: boolean; time: string; /** 0 = Sunday … 6 = Saturday */ day: number };
}

/**
 * Email reminder opt-in.
 *
 * The address and the consent are recorded together: a valid email with `on`
 * is an opt-in, and clearing the address is the withdrawal. Nothing here sends
 * mail from this build (there is no server); `agreedAt` is kept so the UI can
 * show the person what they agreed to and when, rather than a remembering a
 * silent flag.
 */
export interface EmailReminders {
  /** Empty until the person enters one. */
  email: string;
  /** Consent to be emailed reminders at all. */
  on: boolean;
  /** Which of the two reminders should be emailed. */
  daily: boolean;
  weekly: boolean;
  /** ISO timestamp of the most recent opt-in. */
  agreedAt?: string;
}

export interface Settings {
  theme: 'light' | 'dark';
  /** Phase 7 interface sounds. Opt-in experiment, default OFF. Absent in older
   *  saved blobs reads as off — never half-on. See src/lib/uiSound.ts. */
  uiSound?: boolean;
  language: string;
  customInstructions: string;
  aboutYou: string;
  ai: AIConfig;
  voice: VoiceConfig;
  schedule: CheckinSchedule;
  reminders: EmailReminders;
  /** Which country's numbers and services to show. */
  region: RegionSetting;
  /** The plan picked on the pricing screen. A label only: nothing is billed or locked. */
  plan: PlanId;
}
