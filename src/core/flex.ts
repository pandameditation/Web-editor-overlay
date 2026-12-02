/**
 * The two flex shorthands, read into their parts and written back: `flex` (grow, shrink, basis)
 * on a flex item, and `flex-flow` (direction, wrap) on a flex container.
 *
 * The Flex card's editor edits parts and writes the shorthand, the way Border and Background do,
 * so it needs to read a shorthand the author wrote (`flex: 1`, `flex: none`, `flex-flow: column
 * wrap`) as the parts it stands for. The expansions follow the CSS Flexbox spec, including the
 * one that surprises: a single number is `<n> 1 0`, not `<n> 1 auto`.
 */

export interface FlexParts {
  grow: string;
  shrink: string;
  basis: string;
}

export interface FlexFlowParts {
  /** '' when the shorthand does not say. */
  direction: string;
  wrap: string;
}

export const FLEX_DIRECTIONS = ['row', 'row-reverse', 'column', 'column-reverse'] as const;
export const FLEX_WRAPS = ['nowrap', 'wrap', 'wrap-reverse'] as const;

/** `flex`'s initial value, which is also what an item with nothing set gets. */
export const FLEX_INITIAL: FlexParts = { grow: '0', shrink: '1', basis: 'auto' };

const NUMBER = /^[+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** Split on whitespace outside parentheses, so `calc(100% - 2px)` stays one token. */
export function tokens(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of value.trim()) {
    if (char === '(') depth += 1;
    else if (char === ')') depth = Math.max(0, depth - 1);
    if (/\s/.test(char) && depth === 0) {
      if (current) out.push(current);
      current = '';
    } else current += char;
  }
  if (current) out.push(current);
  return out;
}

/**
 * The parts a `flex` value stands for, or null when it cannot be read as parts: a global keyword,
 * a `var()`, or something invalid. Those are kept whole by the caller rather than guessed at.
 */
export function parseFlex(value: string): FlexParts | null {
  const text = value.trim().toLowerCase();
  if (!text || /var\(|env\(|attr\(/.test(text)) return null;
  if (text === 'none') return { grow: '0', shrink: '0', basis: 'auto' };
  if (text === 'auto') return { grow: '1', shrink: '1', basis: 'auto' };
  if (text === 'initial') return { ...FLEX_INITIAL };
  if (/^(?:inherit|unset|revert|revert-layer)$/.test(text)) return null;
  const list = tokens(value.trim());
  if (!list.length || list.length > 3) return null;
  const numbers: string[] = [];
  let basis = '';
  for (const [index, token] of list.entries()) {
    // Three numbers: the third is the basis (`1 1 0`), the only place a unitless zero is one.
    if (NUMBER.test(token) && !(index === 2 && numbers.length === 2)) {
      // The two factors are adjacent: a number after the basis, with one before it, is invalid.
      if (basis && numbers.length) return null;
      numbers.push(token);
    } else {
      if (basis) return null;
      basis = token;
    }
  }
  if (numbers.length > 2) return null;
  if (!numbers.length) return { grow: '1', shrink: '1', basis };
  return {
    grow: numbers[0]!,
    shrink: numbers[1] ?? '1',
    // A factor and no basis: the basis is zero (the spec's 0, which browsers serialise as 0%).
    basis: basis || '0%',
  };
}

/**
 * A `flex` value for these parts: the keyword where one says exactly this (`none`, `auto`),
 * else all three, so the value reads the same to anyone who has not learnt the one-number rule.
 */
export function composeFlex(parts: FlexParts): string {
  const grow = parts.grow.trim() || FLEX_INITIAL.grow;
  const shrink = parts.shrink.trim() || FLEX_INITIAL.shrink;
  const basis = parts.basis.trim() || FLEX_INITIAL.basis;
  const zero = (text: string): boolean => Number(text) === 0;
  const one = (text: string): boolean => Number(text) === 1;
  if (basis.toLowerCase() === 'auto') {
    if (zero(grow) && zero(shrink)) return 'none';
    if (one(grow) && one(shrink)) return 'auto';
  }
  return `${grow} ${shrink} ${basis}`;
}

/** The parts a `flex-flow` value says, either '' when it does not; null when it cannot be read. */
export function parseFlexFlow(value: string): FlexFlowParts | null {
  const text = value.trim().toLowerCase();
  if (!text || /var\(|env\(/.test(text) || /^(?:initial|inherit|unset|revert|revert-layer)$/.test(text)) return null;
  const parts: FlexFlowParts = { direction: '', wrap: '' };
  for (const token of tokens(text)) {
    if ((FLEX_DIRECTIONS as readonly string[]).includes(token) && !parts.direction) parts.direction = token;
    else if ((FLEX_WRAPS as readonly string[]).includes(token) && !parts.wrap) parts.wrap = token;
    else return null;
  }
  return parts;
}

/** A `flex-flow` value saying only the parts given; '' when it says none. */
export function composeFlexFlow(parts: FlexFlowParts): string {
  return [parts.direction.trim(), parts.wrap.trim()].filter(Boolean).join(' ');
}
