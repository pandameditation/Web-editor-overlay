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

import { ManagedStyleSheet } from './stylesheet.js';

export const KEYFRAMES_STYLE_ID = 'heo-design-keyframes';

/** One animation's steps: each step's selector (`from`, `50%`) and its declarations. */
export interface DesignKeyframes {
  name: string;
  steps: { selector: string; declarations: Record<string, string> }[];
  /** True when it stands in for a `@keyframes` of the same name in a page stylesheet. */
  replaces?: boolean;
}

export class KeyframesRegistry {
  #map = new Map<string, DesignKeyframes>();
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

  /** Every block, as CSS, for the live sheet and the design system. */
  toCSS(): string {
    return this.list().map((entry) => keyframesText(entry)).join('\n\n');
  }

  onChange(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  destroy(): void {
    this.#map.clear();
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
