/**
 * Grid values read into what the Grid card's editor edits, and written back: a track list
 * (grid-template-columns, grid-template-rows) as a count of tracks or "as many as fit", an item's
 * placement (grid-column, grid-row) as a start line and a span, and the two-value shorthands the
 * editor writes its pairs as (gap, place-items, place-self).
 *
 * Whatever does not fit those shapes (named lines, line names in a track list, subgrid) is kept
 * as text: the editor says so and leaves it to the property's row, rather than rewriting it.
 */
import { tokens } from './flex.js';

/** A track list as the editor edits it. */
export type Tracks =
  /** Explicit tracks, one size each; [] is none (only the tracks the grid makes as needed). */
  | { mode: 'list'; tracks: string[] }
  /** As many tracks as fit, each at least `min` wide: repeat(auto-fit, minmax(min, max)). */
  | { mode: 'fit'; fill: 'auto-fit' | 'auto-fill'; min: string; max: string }
  /** Anything else, kept as written. */
  | { mode: 'raw'; text: string };

const COUNT_REPEAT = /^repeat\(\s*(\d+)\s*,\s*(.+)\)$/i;
const FIT_REPEAT = /^repeat\(\s*(auto-fit|auto-fill)\s*,\s*minmax\(\s*(.+?)\s*,\s*(.+?)\s*\)\s*\)$/i;

/** A track list read for the editor. */
export function parseTracks(value: string): Tracks {
  const text = value.trim();
  if (!text || text.toLowerCase() === 'none') return { mode: 'list', tracks: [] };
  const fit = FIT_REPEAT.exec(text);
  if (fit && !fit[2]!.includes(',')) {
    return { mode: 'fit', fill: fit[1]!.toLowerCase() as 'auto-fit' | 'auto-fill', min: fit[2]!, max: fit[3]! };
  }
  const list = tokens(text);
  const tracks: string[] = [];
  for (const token of list) {
    if (token.includes('[') || /^(?:subgrid|masonry|var\(|env\()/i.test(token)) return { mode: 'raw', text };
    const repeat = COUNT_REPEAT.exec(token);
    if (repeat) {
      const inner = tokens(repeat[2]!);
      const count = Number(repeat[1]);
      if (!count || count > 100 || inner.some((one) => one.includes('[') || /^repeat\(/i.test(one))) return { mode: 'raw', text };
      for (let at = 0; at < count; at++) tracks.push(...inner);
    } else if (/^repeat\(/i.test(token)) return { mode: 'raw', text };
    else tracks.push(token);
  }
  return { mode: 'list', tracks };
}

/** A track list written back: '' for none, repeat(n, size) when every track is the same size. */
export function composeTracks(tracks: Tracks): string {
  switch (tracks.mode) {
    case 'raw':
      return tracks.text.trim();
    case 'fit':
      return `repeat(${tracks.fill}, minmax(${tracks.min.trim() || '0'}, ${tracks.max.trim() || '1fr'}))`;
    case 'list': {
      const list = tracks.tracks.map((one) => one.trim() || 'auto');
      if (!list.length) return '';
      if (list.length > 1 && list.every((one) => one === list[0])) return `repeat(${list.length}, ${list[0]})`;
      return list.join(' ');
    }
  }
}

/** Where an item sits on one axis: from a line (null for wherever auto-placement puts it), for a span. */
export interface GridPlacement {
  start: number | null;
  span: number;
  /** From the first line to the last: 1 / -1. */
  full: boolean;
}

/** A grid-column or grid-row value as its two lines, the way the browser expands it. */
export function splitGridLine(value: string): { start: string; end: string } {
  const [first = '', second] = value.split('/');
  const start = first.trim() || 'auto';
  // One custom name stands for both lines; anything else leaves the end auto.
  const end = second !== undefined ? second.trim() || 'auto' : /^[a-z_-][\w-]*$/i.test(start) && !/^(?:auto|span)$/i.test(start) ? start : 'auto';
  return { start, end };
}

/** The placement two lines say, or null when they are named lines or otherwise not a start and a span. */
export function parsePlacement(start: string, end: string): GridPlacement | null {
  const s = (start.trim() || 'auto').toLowerCase();
  const e = (end.trim() || 'auto').toLowerCase();
  const int = /^-?\d+$/;
  const spanOf = (text: string): number | null => {
    const match = /^span\s+(\d+)$/.exec(text);
    return match ? Math.max(1, Number(match[1])) : null;
  };
  if (s === '1' && e === '-1') return { start: 1, span: 1, full: true };
  if (s === 'auto' || spanOf(s) !== null) {
    const fromStart = spanOf(s);
    if (e === 'auto') return { start: null, span: fromStart ?? 1, full: false };
    if (fromStart === null && spanOf(e) !== null) return { start: null, span: spanOf(e)!, full: false };
    return null;
  }
  if (!int.test(s) || Number(s) <= 0) return null;
  const from = Number(s);
  if (e === 'auto') return { start: from, span: 1, full: false };
  if (spanOf(e) !== null) return { start: from, span: spanOf(e)!, full: false };
  if (int.test(e) && Number(e) > from) return { start: from, span: Number(e) - from, full: false };
  return null;
}

/** A grid-column or grid-row value for a placement; '' when it says nothing (auto, one track). */
export function composePlacement(placement: GridPlacement): string {
  if (placement.full) return '1 / -1';
  const span = Math.max(1, Math.round(placement.span));
  if (placement.start === null) return span > 1 ? `span ${span}` : '';
  return span > 1 ? `${placement.start} / span ${span}` : String(placement.start);
}

/** A two-value shorthand (gap, place-items, place-self): one value when both say the same. */
export function composePair(first: string, second: string): string {
  const a = first.trim();
  const b = second.trim();
  if (!a && !b) return '';
  if (!a || !b || a === b) return a || b;
  return `${a} ${b}`;
}
