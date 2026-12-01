import { splitTopLevel, splitTopLevelCommas } from './css.js';

/**
 * `transform`, read and written as a list of functions, for the transform editor.
 *
 * Not `transform.ts`, which is the canvas gestures (move, resize, rotate an element by its handles)
 * and reads a transform as a matrix. This one keeps what the author wrote: the functions in their
 * order — `translate(10px) rotate(45deg)` and `rotate(45deg) translate(10px)` put the element in
 * different places — and each one's own spelling until it is edited. What the editor cannot model
 * (`matrix()`, `rotate3d()`, a `var()`, a `calc()` inside a function) is an opaque part: shown,
 * movable, removable, never rewritten.
 *
 * A function can repeat (`translate rotate translate` is an orbit), so a list may hold several of one.
 */

export type TransformFn = 'translate' | 'rotate' | 'scale' | 'skew' | 'perspective';

/**
 * Which axes a function moves, which decides the function written: translate's `x` is
 * `translateX()`, its `xy` is `translate()`, its `3d` is `translate3d()`; rotate's `z` is the flat
 * `rotate()`, its `x` and `y` turn the element in depth.
 */
export type TransformAxis = 'x' | 'y' | 'z' | 'xy' | '3d';

/** A number and its unit as written: `-4` and `px`, `0.5` and `turn`, a factor `1.1` and `''` or `%`. */
export interface Amount {
  value: number;
  unit: string;
}

export interface TransformPart {
  /** The function, or null for a part this cannot model. */
  fn: TransformFn | null;
  axis: TransformAxis;
  /**
   * The amounts. Translate, scale and skew use the ones of their axis; rotate's angle and
   * perspective's distance are `x`. A scale's factor keeps its unit as written: `''`, or `%`, with
   * the value still the factor (110% is 1.1).
   */
  x: Amount;
  y: Amount;
  z: Amount;
  /** Scale on both axes as one, written `scale(s)`. */
  linked: boolean;
  /** The part as written, or as last formatted. */
  text: string;
}

/** Every function the editor adds, in the order they are offered. */
export const TRANSFORM_FUNCTIONS: readonly TransformFn[] = ['translate', 'rotate', 'scale', 'skew', 'perspective'];

export interface AxisOption {
  axis: TransformAxis;
  label: string;
  /** The CSS function this axis writes. */
  writes: string;
}

/** The axis switch of each function that has one, in the order it shows them. */
export const TRANSFORM_AXES: Readonly<Partial<Record<TransformFn, readonly AxisOption[]>>> = {
  translate: [
    { axis: 'x', label: 'X', writes: 'translateX' },
    { axis: 'y', label: 'Y', writes: 'translateY' },
    { axis: 'xy', label: 'X Y', writes: 'translate' },
    { axis: '3d', label: '3D', writes: 'translate3d' },
  ],
  rotate: [
    { axis: 'z', label: '2D', writes: 'rotate' },
    { axis: 'x', label: 'X', writes: 'rotateX' },
    { axis: 'y', label: 'Y', writes: 'rotateY' },
  ],
  scale: [
    { axis: 'xy', label: 'Both', writes: 'scale' },
    { axis: 'x', label: 'X', writes: 'scaleX' },
    { axis: 'y', label: 'Y', writes: 'scaleY' },
  ],
  skew: [
    { axis: 'x', label: 'X', writes: 'skewX' },
    { axis: 'y', label: 'Y', writes: 'skewY' },
    { axis: 'xy', label: 'Both', writes: 'skew' },
  ],
};

/** The CSS function a part writes: `translateY`, `rotate`, `scale`. Empty for an opaque part. */
export function functionName(part: Pick<TransformPart, 'fn' | 'axis'>): string {
  if (!part.fn) return '';
  if (part.fn === 'perspective') return 'perspective';
  return TRANSFORM_AXES[part.fn]?.find((one) => one.axis === part.axis)?.writes ?? part.fn;
}

/** Which amounts a part's controls show: translate's `3d` shows all three, scale linked shows one. */
export function shownAxes(part: TransformPart): Array<'x' | 'y' | 'z'> {
  switch (part.fn) {
    case 'translate':
      return part.axis === 'x' ? ['x'] : part.axis === 'y' ? ['y'] : part.axis === '3d' ? ['x', 'y', 'z'] : ['x', 'y'];
    case 'scale':
    case 'skew':
      return part.axis === 'x' ? ['x'] : part.axis === 'y' ? ['y'] : part.fn === 'scale' && part.linked ? ['x'] : ['x', 'y'];
    case 'rotate':
    case 'perspective':
      return ['x'];
    default:
      return [];
  }
}

/* -------------------------------------------------------------------------- */
/* Reading                                                                    */
/* -------------------------------------------------------------------------- */

const NUMBER = /^(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)([a-z%]*)$/i;
const ANGLE_UNITS = new Set(['deg', 'turn', 'rad', 'grad']);

/** A length, `px` for a bare zero. Null for anything else bare, an angle, a `calc()`, a `var()`. */
function lengthOf(text: string | undefined): Amount | null {
  const match = text === undefined ? null : NUMBER.exec(text.trim());
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!unit) return value === 0 ? { value: 0, unit: 'px' } : null;
  if (ANGLE_UNITS.has(unit)) return null;
  return { value, unit };
}

/** An angle, `deg` for a bare zero (which transform functions accept). */
function angleOf(text: string | undefined): Amount | null {
  const match = text === undefined ? null : NUMBER.exec(text.trim());
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!unit) return value === 0 ? { value: 0, unit: 'deg' } : null;
  return ANGLE_UNITS.has(unit) ? { value, unit } : null;
}

/** A scale factor: a number, or a percentage read as its factor. */
function factorOf(text: string | undefined): Amount | null {
  const match = text === undefined ? null : NUMBER.exec(text.trim());
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!unit) return { value, unit: '' };
  return unit === '%' ? { value: value / 100, unit: '%' } : null;
}

const ZERO_PX: Amount = { value: 0, unit: 'px' };
const ZERO_DEG: Amount = { value: 0, unit: 'deg' };
const ONE: Amount = { value: 1, unit: '' };

function part(fn: TransformFn, axis: TransformAxis, amounts: Partial<Pick<TransformPart, 'x' | 'y' | 'z' | 'linked'>>, text: string): TransformPart {
  const zero = fn === 'scale' ? ONE : fn === 'rotate' || fn === 'skew' ? ZERO_DEG : ZERO_PX;
  return { fn, axis, x: zero, y: zero, z: ZERO_PX, linked: false, ...amounts, text };
}

/** One function, read; null when it is not one this can model as written. */
function readFunction(name: string, args: string[], text: string): TransformPart | null {
  const one = args.length === 1;
  const all = <T>(list: Array<T | null>): list is T[] => list.every((item) => item !== null);
  switch (name) {
    case 'translatex': {
      const x = lengthOf(args[0]);
      return one && x ? part('translate', 'x', { x }, text) : null;
    }
    case 'translatey': {
      const y = lengthOf(args[0]);
      return one && y ? part('translate', 'y', { y }, text) : null;
    }
    case 'translatez': {
      const z = lengthOf(args[0]);
      return one && z ? part('translate', '3d', { z }, text) : null;
    }
    case 'translate': {
      const list = [lengthOf(args[0]), args[1] === undefined ? ZERO_PX : lengthOf(args[1])];
      return args.length <= 2 && all(list) ? part('translate', 'xy', { x: list[0], y: list[1] }, text) : null;
    }
    case 'translate3d': {
      const list = [lengthOf(args[0]), lengthOf(args[1]), lengthOf(args[2])];
      // A percentage depth means nothing: translate3d() refuses it.
      return args.length === 3 && all(list) && list[2].unit !== '%' ? part('translate', '3d', { x: list[0], y: list[1], z: list[2] }, text) : null;
    }
    case 'rotate':
    case 'rotatez':
    case 'rotatex':
    case 'rotatey': {
      const x = angleOf(args[0]);
      const axis: TransformAxis = name === 'rotatex' ? 'x' : name === 'rotatey' ? 'y' : 'z';
      return one && x ? part('rotate', axis, { x }, text) : null;
    }
    case 'scale': {
      const x = factorOf(args[0]);
      const y = args[1] === undefined ? x : factorOf(args[1]);
      return args.length <= 2 && x && y ? part('scale', 'xy', { x, y, linked: args.length === 1 }, text) : null;
    }
    case 'scalex': {
      const x = factorOf(args[0]);
      return one && x ? part('scale', 'x', { x }, text) : null;
    }
    case 'scaley': {
      const y = factorOf(args[0]);
      return one && y ? part('scale', 'y', { y }, text) : null;
    }
    case 'skew': {
      const list = [angleOf(args[0]), args[1] === undefined ? ZERO_DEG : angleOf(args[1])];
      return args.length <= 2 && all(list) ? part('skew', 'xy', { x: list[0], y: list[1] }, text) : null;
    }
    case 'skewx': {
      const x = angleOf(args[0]);
      return one && x ? part('skew', 'x', { x }, text) : null;
    }
    case 'skewy': {
      const y = angleOf(args[0]);
      return one && y ? part('skew', 'y', { y }, text) : null;
    }
    case 'perspective': {
      const x = lengthOf(args[0]);
      // perspective(none) and a percentage are kept as written.
      return one && x && x.unit !== '%' ? part('perspective', 'z', { x }, text) : null;
    }
    default:
      return null;
  }
}

/** A value's functions, in order. `none` and an empty value are an empty list. */
export function parseTransform(value: string): TransformPart[] {
  const text = value.trim();
  if (!text || /^none$/i.test(text)) return [];
  return splitTopLevel(text).map((token) => {
    const fn = /^([a-z0-9]+)\(([\s\S]*)\)$/i.exec(token);
    const read = fn ? readFunction(fn[1].toLowerCase(), splitTopLevelCommas(fn[2]), token) : null;
    return read ?? { fn: null, axis: 'z', x: ZERO_PX, y: ZERO_PX, z: ZERO_PX, linked: false, text: token };
  });
}

/* -------------------------------------------------------------------------- */
/* Writing                                                                    */
/* -------------------------------------------------------------------------- */

const round = (n: number): number => Math.round(n * 1000) / 1000;
const len = (a: Amount): string => (a.value === 0 ? '0' : `${round(a.value)}${a.unit}`);
const ang = (a: Amount): string => `${round(a.value)}${a.unit}`;
const fac = (a: Amount): string => (a.unit === '%' ? `${round(a.value * 100)}%` : `${round(a.value)}`);

/** A part's CSS, from its function, axis and amounts. */
export function formatPart(p: TransformPart): string {
  const name = functionName(p);
  switch (p.fn) {
    case 'translate':
      if (p.axis === 'x') return `${name}(${len(p.x)})`;
      if (p.axis === 'y') return `${name}(${len(p.y)})`;
      if (p.axis === '3d') return `${name}(${len(p.x)}, ${len(p.y)}, ${len(p.z)})`;
      return `${name}(${len(p.x)}, ${len(p.y)})`;
    case 'rotate':
      return `${name}(${ang(p.x)})`;
    case 'scale':
      if (p.axis === 'x') return `${name}(${fac(p.x)})`;
      if (p.axis === 'y') return `${name}(${fac(p.y)})`;
      return p.linked ? `${name}(${fac(p.x)})` : `${name}(${fac(p.x)}, ${fac(p.y)})`;
    case 'skew':
      if (p.axis === 'x') return `${name}(${ang(p.x)})`;
      if (p.axis === 'y') return `${name}(${ang(p.y)})`;
      return `${name}(${ang(p.x)}, ${ang(p.y)})`;
    case 'perspective':
      return `${name}(${len(p.x)})`;
    default:
      return p.text;
  }
}

/** A part changed, its text written from the change. Linking a scale makes Y follow X. */
export function editPart(p: TransformPart, changes: Partial<Omit<TransformPart, 'fn' | 'text'>>): TransformPart {
  if (!p.fn) return p;
  const next = { ...p, ...changes };
  if (next.fn === 'scale' && next.axis === 'xy' && next.linked) next.y = next.x;
  return { ...next, text: formatPart(next) };
}

/** The parts written back as one value. */
export function formatTransform(parts: readonly TransformPart[]): string {
  return parts.length ? parts.map((one) => one.text).join(' ') : 'none';
}

/**
 * A function as it is first added: at the value that moves nothing, so nothing changes on screen
 * until its control does. A perspective changes nothing either, until a 3D function follows it.
 */
export function neutralPart(fn: TransformFn): TransformPart {
  switch (fn) {
    case 'translate':
      return editPart(part('translate', 'xy', {}, ''), {});
    case 'rotate':
      return editPart(part('rotate', 'z', {}, ''), {});
    case 'scale':
      return editPart(part('scale', 'xy', { linked: true }, ''), {});
    case 'skew':
      return editPart(part('skew', 'x', {}, ''), {});
    case 'perspective':
      return editPart(part('perspective', 'z', { x: { value: 800, unit: 'px' } }, ''), {});
  }
}

/* -------------------------------------------------------------------------- */
/* Units                                                                      */
/* -------------------------------------------------------------------------- */

const DEGREES: Record<string, number> = { deg: 1, turn: 360, rad: 180 / Math.PI, grad: 0.9 };

/** An angle in degrees. */
export const degreesOf = (a: Amount): number => a.value * (DEGREES[a.unit] ?? 1);

/** Degrees as an angle in `unit`. */
export const angleIn = (deg: number, unit: string): Amount => ({ value: round(deg / (DEGREES[unit] ?? 1)), unit });

/**
 * An amount in another unit. Angles convert exactly; px, rem and em by the 16px a rem is by
 * default. A percentage is of the element's own box, which this does not know, so the number is
 * kept as it is: 20px becomes 20%.
 */
export function inUnit(a: Amount, unit: string): Amount {
  if (a.unit === unit) return a;
  if (a.unit in DEGREES && unit in DEGREES) return angleIn(degreesOf(a), unit);
  const PX: Record<string, number> = { px: 1, rem: 16, em: 16 };
  if (a.unit in PX && unit in PX) return { value: round((a.value * PX[a.unit]) / PX[unit]), unit };
  return { value: a.value, unit };
}

/** How far a pad or slider reaches each way, in a unit: ±200px, ±100%, ±12rem. */
export function reachOf(unit: string): number {
  return ({ px: 200, '%': 100, rem: 12, em: 12, deg: 180, turn: 0.5, rad: Math.PI, grad: 200 } as Record<string, number>)[unit] ?? 200;
}

/** The step of a number box and of the arrow keys, in a unit. */
export function stepOf(unit: string): number {
  return ({ rem: 0.25, em: 0.25, turn: 0.01, rad: 0.01 } as Record<string, number>)[unit] ?? 1;
}

/* -------------------------------------------------------------------------- */
/* What the editor says about the list                                        */
/* -------------------------------------------------------------------------- */

/** A function that turns or moves the element in depth: flat on screen with no perspective before it. */
export function isDepth(p: TransformPart): boolean {
  return (p.fn === 'rotate' && p.axis !== 'z') || (p.fn === 'translate' && p.axis === '3d' && p.z.value !== 0);
}

/**
 * What to say under the part at `index`: a 3D function with no `perspective()` before it looks
 * flat, and a `perspective()` that is not first leaves the functions before it flat.
 */
export function depthAdvice(parts: readonly TransformPart[], index: number): 'add-perspective' | 'move-first' | null {
  const p = parts[index];
  if (!p) return null;
  /*
   * Anywhere but first, whatever is before it: a perspective only deepens what follows, so one that
   * is not first leaves part of the transform out (and, last, deepens nothing at all). Offering the
   * move only when a 3D function sat before it hid it on `scale(1.1) perspective(800px)`.
   */
  if (p.fn === 'perspective') return index > 0 ? 'move-first' : null;
  if (!isDepth(p)) return null;
  return parts.slice(0, index).some((one) => one.fn === 'perspective') ? null : 'add-perspective';
}

/** The functions the transform-origin moves the result of: what turns, grows or slants around a point. */
export const ORIGIN_MATTERS: ReadonlySet<TransformFn> = new Set(['rotate', 'scale', 'skew']);

/** The nine points the origin picker offers, row by row. */
export const ORIGIN_POINTS = [
  'left top', 'center top', 'right top',
  'left center', 'center', 'right center',
  'left bottom', 'center bottom', 'right bottom',
] as const;

export type OriginPoint = (typeof ORIGIN_POINTS)[number];

/**
 * Which of the nine points a computed transform-origin is (`"110px 60px 0px"` on a 220 × 120 box is
 * `center`), or null when it is none of them.
 */
export function originPoint(computed: string, width: number, height: number): OriginPoint | null {
  const [x, y] = computed.trim().split(/\s+/).map((one) => Number.parseFloat(one));
  if (!Number.isFinite(x) || !Number.isFinite(y) || width <= 0 || height <= 0) return null;
  const at = (offset: number, size: number): number | null => {
    for (const step of [0, 0.5, 1]) if (Math.abs(offset - step * size) <= 0.5) return step;
    return null;
  };
  const col = at(x, width);
  const row = at(y, height);
  if (col === null || row === null) return null;
  return ORIGIN_POINTS[row * 6 + col * 2];
}

/**
 * A transform for a small picture of it, on the field's opener: what turns, slants and squashes,
 * without the moves (which would carry the picture out of its box) or what cannot be read, and
 * with the scale kept small enough to stay in it.
 */
export function transformPreview(value: string): string {
  const shown: string[] = [];
  for (const p of parseTransform(value)) {
    if (!p.fn || p.fn === 'translate') continue;
    if (p.fn === 'scale') {
      const clamp = (a: Amount): Amount => ({ value: Math.sign(a.value || 1) * Math.min(1.25, Math.max(0.45, Math.abs(a.value))), unit: '' });
      shown.push(formatPart({ ...p, x: clamp(p.x), y: clamp(p.y) }));
      continue;
    }
    if (p.fn === 'perspective') {
      // Its distance is the page's; a 15px picture needs a nearer viewer to show the same depth.
      shown.push('perspective(40px)');
      continue;
    }
    shown.push(p.text);
  }
  return shown.join(' ') || 'none';
}
