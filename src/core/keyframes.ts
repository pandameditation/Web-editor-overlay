/**
 * `@keyframes` the editor owns: written by an AI run, saved with the design system.
 *
 * The fourth kind of definition the editor writes, beside tokens, classes and rules. None of
 * those can hold an animation's steps, so an AI reply that added `@keyframes spin` had nowhere to
 * go and was refused. Kept as whole blocks, by name, in a sheet of their own after every page
 * sheet: a later `@keyframes` of a name replaces an earlier one, which is also how an edit to the
 * page's own keyframes that adds or removes a step is written (the page's block cannot gain a step
 * through a declaration patch).
 */

import { parseDeclarations } from './css.js';
import { withParsedSheet } from './sheets.js';
import { ManagedStyleSheet } from './stylesheet.js';

export const KEYFRAMES_STYLE_ID = 'heo-design-keyframes';

/** One animation's steps: each step's selector (`from`, `50%`) and its declarations. */
export interface DesignKeyframes {
  name: string;
  steps: { selector: string; declarations: Record<string, string> }[];
  /** True when it stands in for a `@keyframes` of the same name in a page stylesheet. */
  replaces?: boolean;
}

/**
 * A registered custom property (`@property`). What makes `--angle` animate: an unregistered custom
 * property has no type, so it cannot be interpolated and a keyframe of it jumps or never moves.
 */
export interface DesignProperty {
  /** With its dashes: `--beam-angle`. */
  name: string;
  /** `'<angle>'`, `'<color>'`, `'*'`… as written, quotes included. */
  syntax: string;
  inherits: boolean;
  initialValue?: string;
}

export class KeyframesRegistry {
  #map = new Map<string, DesignKeyframes>();
  #properties = new Map<string, DesignProperty>();
  #sheet = new ManagedStyleSheet(KEYFRAMES_STYLE_ID);
  #listeners = new Set<() => void>();

  get(name: string): DesignKeyframes | undefined {
    return this.#map.get(name);
  }

  list(): DesignKeyframes[] {
    return [...this.#map.values()];
  }

  upsert(entry: DesignKeyframes): void {
    this.#map.set(entry.name, { ...entry, steps: entry.steps.map((step) => ({ ...step, declarations: { ...step.declarations } })) });
    this.#flush();
  }

  remove(name: string): void {
    if (this.#map.delete(name)) this.#flush();
  }

  getProperty(name: string): DesignProperty | undefined {
    return this.#properties.get(name);
  }

  listProperties(): DesignProperty[] {
    return [...this.#properties.values()];
  }

  upsertProperty(entry: DesignProperty): void {
    this.#properties.set(entry.name, { ...entry });
    this.#flush();
  }

  removeProperty(name: string): void {
    if (this.#properties.delete(name)) this.#flush();
  }

  /** Every block, as CSS, for the live sheet and the design system: properties first. */
  toCSS(): string {
    return [
      ...this.listProperties().map((entry) => propertyText(entry)),
      ...this.list().map((entry) => keyframesText(entry)),
    ].join('\n\n');
  }

  onChange(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  destroy(): void {
    this.#map.clear();
    this.#properties.clear();
    this.#sheet.destroy();
    this.#listeners.clear();
  }

  #flush(): void {
    this.#sheet.write(this.toCSS());
    for (const listener of [...this.#listeners]) listener();
  }
}

/** A block's text, indented as a person would write it. */
export function keyframesText(entry: DesignKeyframes): string {
  const steps = entry.steps.map((step) => {
    const body = Object.entries(step.declarations).map(([property, value]) => `    ${property}: ${value};`).join('\n');
    return `  ${step.selector} {\n${body}\n  }`;
  });
  return `@keyframes ${entry.name} {\n${steps.join('\n')}\n}`;
}

/** A registration's text. */
export function propertyText(entry: DesignProperty): string {
  const lines = [`  syntax: ${entry.syntax};`, `  inherits: ${entry.inherits ? 'true' : 'false'};`];
  if (entry.initialValue !== undefined && entry.initialValue !== '') lines.push(`  initial-value: ${entry.initialValue};`);
  return `@property ${entry.name} {\n${lines.join('\n')}\n}`;
}

/**
 * `@property` blocks in CSS text, read with a scanner of their own: the rule scanner flattens
 * at-rules into context for the rules inside them, and a `@property` holds declarations, not rules,
 * so it came out of that scanner as nothing at all, and was dropped without a word.
 */
export function propertiesIn(css: string): DesignProperty[] {
  const out: DesignProperty[] = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of text.matchAll(/@property\s+(--[\w-]+)\s*\{([^{}]*)\}/g)) {
    const body: Record<string, string> = {};
    for (const part of match[2].split(';')) {
      const colon = part.indexOf(':');
      if (colon > 0) body[part.slice(0, colon).trim().toLowerCase()] = part.slice(colon + 1).trim();
    }
    if (!body.syntax) continue;
    out.push({
      name: match[1],
      syntax: body.syntax,
      inherits: /^true$/i.test(body.inherits ?? 'false'),
      ...(body['initial-value'] !== undefined ? { initialValue: body['initial-value'] } : {}),
    });
  }
  return out;
}

/** At-rules holding declarations rather than rules, other than `@property`: not written, said so. */
export function unsupportedAtRules(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = new Set<string>();
  for (const match of text.matchAll(/@([\w-]+)[^{};]*\{[^{}]*\}/g)) {
    const name = match[1].toLowerCase();
    if (!['property', 'media', 'supports', 'container', 'layer', 'keyframes', '-webkit-keyframes', 'scope'].includes(name)) found.add(`@${name}`);
  }
  return [...found];
}

/**
 * The `@keyframes` and `@property` blocks in a piece of CSS, through the browser's own parser for
 * the keyframes (steps, `from`/`to`, values as the browser keeps them) and the scanner above for
 * the registrations. For a CSS paste and for a block typed under Tokens → Keyframes & properties.
 */
export function definitionsIn(css: string): { keyframes: DesignKeyframes[]; properties: DesignProperty[] } {
  const keyframes: DesignKeyframes[] = [];
  withParsedSheet(css, (sheet) => {
    const visit = (list: CSSRuleList): void => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSKeyframesRule) {
          keyframes.push({
            name: rule.name,
            steps: Array.from(rule.cssRules)
              .filter((step): step is CSSKeyframeRule => step instanceof CSSKeyframeRule)
              .map((step) => ({ selector: step.keyText, declarations: parseDeclarations(step.style.cssText) })),
          });
        } else if (rule instanceof CSSGroupingRule) visit(rule.cssRules);
      }
    };
    visit(sheet.cssRules);
    return null;
  });
  return { keyframes, properties: propertiesIn(css) };
}
