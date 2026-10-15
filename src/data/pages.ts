// Mock content for the placeholder pages (Library, Explore, Codes, Scheduled, Plugins, Apps).

import type { View } from '../types';

export interface MockCard {
  title: string;
  body: string;
  meta: string;
  tag?: string;
  gradient: 1 | 2 | 3;
  /** Only Mentia AI related cards get the pastel gradient header. */
  mentia?: boolean;
}

export interface MockPage {
  title: string;
  description: string;
  cta?: string;
  cards: MockCard[];
}

export const PAGES: Partial<Record<View, MockPage>> = {
  library: {
    title: 'Library',
    description: 'Files, images and documents you have created or shared in chats, all in one place.',
    cta: 'Upload file',
    cards: [
      { title: 'Lesson plan – Fractions.pdf', body: '45-minute plan with warm-up, hands-on activity and exit ticket.', meta: 'Edited 2 days ago', tag: 'PDF', gradient: 1 },
      { title: 'Essay rubric (Year 9).docx', body: 'Four criteria scored out of 20 with level descriptors.', meta: 'Edited last week', tag: 'DOC', gradient: 2 },
      { title: 'Parent email draft', body: 'Friendly weekly update about the ecosystems unit.', meta: 'Edited last week', tag: 'Text', gradient: 3 },
      { title: 'Ecosystems quiz', body: '10 multiple-choice questions with answer key.', meta: 'Edited 2 weeks ago', tag: 'Quiz', gradient: 2 },
      { title: 'Classroom calm poster.png', body: 'Printable 4-7-8 breathing guide for the classroom wall.', meta: 'Edited 3 weeks ago', tag: 'Image', gradient: 1, mentia: true },
      { title: 'Mood check-in summary', body: 'Exported weekly trend from Mentia AI check-ins.', meta: 'Edited last month', tag: 'CSV', gradient: 3, mentia: true },
    ],
  },
  explore: {
    title: 'Explore',
    description: 'Discover assistants made for classrooms, studying and well-being.',
    cards: [
      { title: 'Mentia AI', body: 'A warm, mood-aware companion with daily check-ins and breathing exercises.', meta: 'Featured · Well-being', tag: 'New', gradient: 1, mentia: true },
      { title: 'Lesson Planner', body: 'Turns a topic and a time slot into a structured lesson plan.', meta: 'Education', gradient: 2 },
      { title: 'Quiz Maker', body: 'Generates quizzes with answer keys from any text you paste.', meta: 'Education', gradient: 3 },
      { title: 'Essay Coach', body: 'Gives kind, specific feedback on structure, evidence and style.', meta: 'Writing', gradient: 2 },
      { title: 'Study Buddy', body: 'Builds spaced-repetition flashcards and checks understanding.', meta: 'Students', gradient: 3 },
      { title: 'Classroom Calm', body: 'Short mindfulness scripts for the start or end of a lesson.', meta: 'Well-being', gradient: 1, mentia: true },
    ],
  },
  codes: {
    title: 'Codes',
    description: 'Code snippets and small projects created in your conversations.',
    cta: 'New snippet',
    cards: [
      { title: 'grade_average.py', body: 'Average a list of grades, dropping the lowest score.', meta: 'Python · 18 lines', tag: 'Python', gradient: 2 },
      { title: 'attendance.js', body: 'Counts present / absent students from a CSV export.', meta: 'JavaScript · 42 lines', tag: 'JS', gradient: 1 },
      { title: 'quiz-timer.html', body: 'A full-screen classroom countdown timer.', meta: 'HTML · 64 lines', tag: 'HTML', gradient: 3 },
      { title: 'seating_chart.py', body: 'Randomises a seating chart with a few constraints.', meta: 'Python · 37 lines', tag: 'Python', gradient: 2 },
    ],
  },
  scheduled: {
    title: 'Scheduled',
    description: 'Tasks that run automatically and send you the result.',
    cta: 'New task',
    cards: [
      { title: 'Daily mood check-in reminder', body: 'A gentle nudge to log how you feel.', meta: 'Every day · 8:00', tag: 'Active', gradient: 1, mentia: true },
      { title: 'Weekly mood summary', body: 'Your 7-day trend with one suggestion for next week.', meta: 'Sundays · 18:00', tag: 'Active', gradient: 3, mentia: true },
      { title: 'Lesson prep digest', body: "Tomorrow's lessons and materials in one list.", meta: 'Weekdays · 17:30', tag: 'Paused', gradient: 2 },
    ],
  },
  plugins: {
    title: 'Plugins',
    description: 'Extend the assistant with extra tools. Plugins are simulated in this demo.',
    cards: [
      { title: 'Calendar', body: 'Read and plan around your timetable.', meta: 'Productivity', tag: 'Connect', gradient: 1 },
      { title: 'Cloud Drive', body: 'Search and attach documents from your drive.', meta: 'Files', tag: 'Connect', gradient: 2 },
      { title: 'Classroom LMS', body: 'Pull assignments and post announcements.', meta: 'Education', tag: 'Connect', gradient: 3 },
      { title: 'Whiteboard', body: 'Turn sketches into diagrams for lessons.', meta: 'Creativity', tag: 'Connect', gradient: 2 },
    ],
  },
  apps: {
    title: 'Apps',
    description: 'Use the assistant inside the tools you already work with.',
    cards: [
      { title: 'Desktop app', body: 'Open with a keyboard shortcut from anywhere.', meta: 'Windows · macOS', tag: 'Get', gradient: 3 },
      { title: 'Mobile app', body: 'Check in on your mood and chat on the go.', meta: 'iOS · Android', tag: 'Get', gradient: 1 },
      { title: 'Browser extension', body: 'Summarise pages and draft replies in the browser.', meta: 'Chromium · Firefox', tag: 'Get', gradient: 2 },
      { title: 'Slides add-on', body: 'Generate lesson slides from an outline.', meta: 'Office suites', tag: 'Get', gradient: 3 },
    ],
  },
};
