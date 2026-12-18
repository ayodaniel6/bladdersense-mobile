/*
 * Types for guide.js, which is a byte-for-byte copy of the web app's
 * src/content/guide.js (keep it that way: copy the web file over to update).
 */

export type GuideLink = { text: string; url: string };

export type GuideBlock =
  // `bold`: words inside the sentence shown in bold
  | { type: 'paragraph'; text: string; bold?: string }
  | { type: 'heading'; text: string }
  // `link`: words inside the sentence that open a website
  | { type: 'tip'; text: string; link?: GuideLink }
  | { type: 'list' | 'checklist'; items: string[] }
  // Items like "Early (weeks): …" — the part before ": " is shown in bold
  | { type: 'timeline'; items: string[] }
  | { type: 'warning'; title: string; items: string[] }
  | { type: 'resource'; title: string; text: string; url: string; linkText?: string };

export type GuideSection = {
  id: string;
  icon: string;
  title: string;
  // Longer name shown under the heading, for a few parts
  fullTitle?: string;
  shortDesc: string;
  content: {
    keyMessage: string;
    body: GuideBlock[];
  };
};

export declare const guideSections: GuideSection[];
