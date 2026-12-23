export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const GLYPHS = "01<>/\\{}[]#$%&*+=;:";
export const pickGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

// Lets the terminal make the robot guide talk without the two knowing about each other
export const botSay = (text: string) => window.dispatchEvent(new CustomEvent("bit:say", { detail: text }));

// A bare "/" outside a text field is the shortcut to the terminal prompt
export const isSlashShortcut = (e: KeyboardEvent) =>
  e.key === "/" &&
  !e.ctrlKey &&
  !e.metaKey &&
  !e.altKey &&
  !e.repeat &&
  !(e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]"));
