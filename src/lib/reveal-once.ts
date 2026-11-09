/**
 * Remembers which entrance animations have already played during this page
 * visit, so an item animates in once and then simply stays put — scrolling away
 * and back, or re-rendering the same list, never makes it hide and replay.
 */
const played = new Set<string>();

/** Stable identity for one element: page + kind of item + its own text. */
export function revealKey(el: HTMLElement, selector: string): string {
  const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  return `${location.pathname}::${selector}::${text}`;
}

export function hasPlayed(key: string): boolean {
  return played.has(key);
}

export function markPlayed(key: string): void {
  played.add(key);
}
