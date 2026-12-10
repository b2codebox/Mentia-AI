import type { Chat, Message } from '../types.ts';

/** A message the person can choose to share with a human. */
export interface ShareItem {
  id: string;
  role: Message['role'];
  content: string;
}

/**
 * How many recent messages the consent list offers. Short on purpose: the point
 * is that a person can read every line they are about to hand over.
 */
export const SHARE_LIMIT = 6;

/**
 * The messages a share offer may include, oldest first.
 *
 * Invitation questions ("Write or edit") are left out: they are the app opening
 * a chat, not something the person said. Empty messages are left out too, so an
 * aborted reply never appears in the consent list.
 */
export function shareableMessages(chat: Chat | null | undefined): ShareItem[] {
  if (!chat) return [];
  return chat.messages
    .filter((m) => m.content.trim().length > 0 && !m.invitation)
    .slice(-SHARE_LIMIT)
    .map((m) => ({ id: m.id, role: m.role, content: m.content.trim() }));
}

/** Author label for the consent list. */
export const shareAuthor = (role: Message['role']) => (role === 'user' ? 'You' : 'Mentia AI');

/** One line that says exactly how much leaves the device. */
export function shareSummary(count: number): string {
  if (count === 0) return 'No messages will be shared.';
  if (count === 1) return '1 message will be shared.';
  return `${count} messages will be shared.`;
}
