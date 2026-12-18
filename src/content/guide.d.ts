/*
 * Types for guide.js, which is a byte-for-byte copy of the web app's
 * src/content/guide.js (keep it that way: copy the web file over to update).
 */

export type GuideBlock =
  | { type: 'paragraph' | 'heading' | 'tip' | 'warning'; text: string; items?: string[] }
  | { type: 'list' | 'checklist' | 'timeline'; items: string[]; text?: string }
  | { type: 'resource' | string; text?: string; items?: string[]; [key: string]: unknown };

export type GuideSection = {
  id: string;
  icon: string;
  title: string;
  shortDesc: string;
  content: {
    keyMessage?: string;
    body: GuideBlock[];
    [key: string]: unknown;
  };
};

export declare const guideSections: GuideSection[];
