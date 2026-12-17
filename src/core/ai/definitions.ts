/**
 * The definitions an element's styles depend on, in an AI request: the `@keyframes` its animations
 * name, and the design tokens its declarations read.
 *
 * Neither is a rule styling the element, so neither fits the ladder `route.ts` places declarations
 * on. Both are shared by nature (any element may name the animation or read the token), so the
 * request shows them with how widely they are used, and the reply is read back definition by
 * definition: a new one is written, an edit to one used elsewhere waits in the AI menu's review.
 *
 * What a definition left out of the reply means is the one place this differs from style rules:
 * it is kept. They are context the model may change, not the element's own code, and deleting an
 * animation because a reply did not repeat it would stop every element that plays it.
 */

import { everyRuleReaching } from '../cascade.js';
import type { FlatCssRule } from '../css-patch.js';
import { isOverlayNode } from '../dom.js';
import { propertiesIn, propertyText, type DesignProperty, type KeyframesRegistry } from '../keyframes.js';
import { ruleDeclarations } from '../sheets.js';
import type { TokenRegistry } from '../tokens.js';

/** A `@keyframes` the element plays, as sent. */
export interface SentKeyframes {
  name: string;
  /** The page's own block, when it is one; null for one the editor owns. */
  rule: CSSKeyframesRule | null;
  /** True when the editor owns it (an earlier run's). */
  owned: boolean;
  /** Each step: its selector as the CSSOM names it (`0%`, `100%`) and its declarations. */
  steps: { selector: string; declarations: Record<string, string> }[];
  /** How many page elements play it now. */
  reach: number;
}

/** A design token the element reads, as sent. */
export interface SentToken {
  name: string;
  value: string;
  /** How many places on the page read it. */
  reach: number;
}

/** A registered custom property (`@property`) the element's code names, as sent. */
export interface SentProperty extends DesignProperty {
  /** True when the editor owns it; false for one a page stylesheet registers. */
  owned: boolean;
  /** How many places on the page read it. */
  reach: number;
}

export interface SentDefinitions {
  keyframes: SentKeyframes[];
  tokens: SentToken[];
  properties?: SentProperty[];
}

/** One definition the reply changed or added. */
export type DefinitionChange =
  | {
    kind: 'keyframes';
    name: string;
    steps: { selector: string; declarations: Record<string, string> }[];
    sent: SentKeyframes | null;
    /** Only declaration values changed, every step kept: the page's block can be patched in place. */
    inPlace: boolean;
  }
  | { kind: 'token'; name: string; value: string; sent: SentToken | null }
  | { kind: 'property'; entry: DesignProperty; sent: SentProperty | null };

/** The keyframe step selector the CSSOM uses, so `to` and `100%` compare equal. */
export function stepKey(selector: string): string {
  return selector.split(',').map((part) => {
    const one = part.trim().toLowerCase();
    return one === 'from' ? '0%' : one === 'to' ? '100%' : one;
  }).join(', ');
}

/** What the element's styles depend on, read from the page now. */
export function collectDefinitions(
  el: HTMLElement,
  registries: { tokens: TokenRegistry; keyframes: KeyframesRegistry },
): SentDefinitions {
  // The animation names it could play: its rules (every width and state) and its style attribute.
  const texts: string[] = [el.getAttribute('style') ?? ''];
  for (const entry of everyRuleReaching(el)) {
    for (const one of ruleDeclarations(entry.rule)) {
      if (/^animation(-name)?$/i.test(one.property)) texts.push(one.value);
    }
  }
  texts.push(getComputedStyle(el).animationName);
  const words = new Set(texts.join(' ').split(/[\s,]+/).filter(Boolean));
  const keyframes: SentKeyframes[] = [];
  for (const rule of pageKeyframes()) {
    if (!words.has(rule.name) || keyframes.some((one) => one.name === rule.name)) continue;
    const owned = Boolean(registries.keyframes.get(rule.name));
    keyframes.push({
      name: rule.name,
      rule: owned ? null : rule,
      owned,
      steps: Array.from(rule.cssRules)
        .filter((step): step is CSSKeyframeRule => step instanceof CSSKeyframeRule)
        .map((step) => ({ selector: stepKey(step.keyText), declarations: declarationsOf(step.style) })),
      reach: playing(rule.name),
    });
  }
  const usage = registries.tokens.usage();
  const tokens: SentToken[] = registries.tokens.usedBy(el).map((token) => ({
    name: token.name,
    value: token.value,
    reach: usage.get(token.name) ?? 0,
  }));
  // The registrations of the custom properties its code or its keyframes name.
  const named = [texts.join(' '), ...everyRuleReaching(el).map((entry) => entry.rule.style.cssText),
    ...keyframes.flatMap((one) => one.steps.map((step) => Object.keys(step.declarations).join(' ')))].join(' ');
  const properties: SentProperty[] = [];
  for (const entry of pageProperties()) {
    if (properties.some((one) => one.name === entry.name)) continue;
    if (!new RegExp(`${entry.name.replace(/[-]/g, '\\-')}(?![\\w-])`).test(named)) continue;
    properties.push({
      ...entry,
      owned: Boolean(registries.keyframes.getProperty(entry.name)),
      reach: usage.get(entry.name.replace(/^--/, '')) ?? 0,
    });
  }
  return { keyframes, tokens, properties };
}

/** Every `@property` in readable sheets, the registration in effect (the last) first. */
export function pageProperties(): DesignProperty[] {
  const found: DesignProperty[] = [];
  const visit = (list: CSSRuleList): void => {
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSGroupingRule) visit(rule.cssRules);
      else if (/^@property\b/.test(rule.cssText)) found.push(...propertiesIn(rule.cssText));
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.ownerNode instanceof Element && sheet.ownerNode.hasAttribute('data-heo-internal')) continue;
    try {
      visit(sheet.cssRules);
    } catch {
      /* cross-origin */
    }
  }
  return found.reverse();
}

/** The `@keyframes` in readable sheets, the one in effect for each name (the last) first. */
export function pageKeyframes(): CSSKeyframesRule[] {
  const found: CSSKeyframesRule[] = [];
  const visit = (list: CSSRuleList): void => {
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSKeyframesRule) found.push(rule);
      else if (rule instanceof CSSGroupingRule) visit(rule.cssRules);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.ownerNode instanceof Element && sheet.ownerNode.hasAttribute('data-heo-internal')) continue;
    try {
      visit(sheet.cssRules);
    } catch {
      /* cross-origin */
    }
  }
  return found.reverse();
}

function declarationsOf(style: CSSStyleDeclaration): Record<string, string> {
  const out: Record<string, string> = {};
  for (let index = 0; index < style.length; index += 1) {
    const property = style.item(index);
    const value = style.getPropertyValue(property).trim();
    const important = style.getPropertyPriority(property) === 'important';
    if (value) out[property] = important ? `${value} !important` : value;
  }
  return out;
}

/** How many page elements play an animation now. */
function playing(name: string): number {
  let count = 0;
  for (const node of Array.from(document.body?.querySelectorAll('*') ?? [])) {
    if (isOverlayNode(node)) continue;
    const names = getComputedStyle(node).animationName.split(',').map((one) => one.trim());
    if (names.includes(name)) count += 1;
  }
  return count;
}

/** The definitions as CSS, after the element's rules in the style block, each with its reach. */
export function renderDefinitions(defs: SentDefinitions): string {
  let css = '';
  if (defs.properties?.length) {
    css += '/* Registered custom properties: a custom property animates only when it is registered here. A new one goes here. */\n';
    css += `${defs.properties.map((one) => propertyText(one)).join('\n')}\n`;
  }
  if (defs.tokens.length) {
    const shared = defs.tokens.filter((one) => one.reach > 1).map((one) => `--${one.name}`);
    css += `/* Design tokens it reads.${shared.length ? ` Shared: ${shared.join(', ')} ${shared.length === 1 ? 'is' : 'are'} read elsewhere too, so changing ${shared.length === 1 ? 'it' : 'them'} changes those places.` : ''} A new token goes here. */\n`;
    css += `:root {\n${defs.tokens.map((one) => `  --${one.name}: ${one.value};`).join('\n')}\n}\n`;
  }
  for (const one of defs.keyframes) {
    css += one.reach > 1
      ? `/* Shared: ${one.reach} elements play ${one.name}, so a change here changes all of them. */\n`
      : '';
    css += `@keyframes ${one.name} {\n${one.steps.map((step) => `  ${step.selector} {\n${Object.entries(step.declarations)
      .map(([property, value]) => `    ${property}: ${value};`).join('\n')}\n  }`).join('\n')}\n}\n`;
  }
  return css;
}

/** Take the definitions out of a style block's rules, leaving the rest. */
export function splitDefinitions(rules: readonly FlatCssRule[], css = ''): {
  keyframes: Map<string, { selector: string; declarations: Record<string, string> }[]>;
  tokens: Record<string, string>;
  properties: DesignProperty[];
  rest: FlatCssRule[];
} {
  const keyframes = new Map<string, { selector: string; declarations: Record<string, string> }[]>();
  const tokens: Record<string, string> = {};
  const rest: FlatCssRule[] = [];
  for (const rule of rules) {
    const frames = rule.context.length === 1 ? /^@(?:-webkit-)?keyframes\s+(.+)$/i.exec(rule.context[0].trim()) : null;
    if (frames) {
      const name = frames[1].trim().replace(/^["']|["']$/g, '');
      const list = keyframes.get(name) ?? [];
      list.push({
        selector: stepKey(rule.selector),
        declarations: Object.fromEntries(rule.declarations.map((one) => [one.property, one.value])),
      });
      keyframes.set(name, list);
      continue;
    }
    if (!rule.context.length && /^:root$/i.test(rule.selector.trim())) {
      const others = rule.declarations.filter((one) => !one.property.startsWith('--'));
      for (const one of rule.declarations) if (one.property.startsWith('--')) tokens[one.property.slice(2)] = one.value;
      if (others.length) rest.push({ ...rule, declarations: others });
      continue;
    }
    rest.push(rule);
  }
  return { keyframes, tokens, properties: propertiesIn(css), rest };
}

/** What the reply changed or added among the definitions. Ones it left out are kept. */
export function definitionChanges(
  sent: SentDefinitions,
  reply: ReturnType<typeof splitDefinitions>,
  existingToken: (name: string) => { value: string; reach: number } | null,
): DefinitionChange[] {
  const out: DefinitionChange[] = [];
  const same = (a: Record<string, string>, b: Record<string, string>): boolean => {
    const norm = (x: Record<string, string>): string => JSON.stringify(
      Object.entries(x).map(([k, v]) => [k.toLowerCase(), v.trim().replace(/\s+/g, ' ')]).sort(),
    );
    return norm(a) === norm(b);
  };
  for (const [name, steps] of reply.keyframes) {
    const was = sent.keyframes.find((one) => one.name === name) ?? null;
    if (was) {
      const unchanged = was.steps.length === steps.length
        && was.steps.every((step, index) => step.selector === steps[index].selector && same(step.declarations, steps[index].declarations));
      if (unchanged) continue;
    }
    const inPlace = Boolean(was?.rule) && was!.steps.length === steps.length
      && was!.steps.every((step, index) => step.selector === steps[index].selector);
    out.push({ kind: 'keyframes', name, steps, sent: was, inPlace });
  }
  for (const entry of reply.properties) {
    const was = sent.properties?.find((one) => one.name === entry.name) ?? null;
    const same = was && was.syntax.replace(/\s+/g, '') === entry.syntax.replace(/\s+/g, '')
      && was.inherits === entry.inherits && (was.initialValue ?? '').trim() === (entry.initialValue ?? '').trim();
    if (same) continue;
    out.push({ kind: 'property', entry, sent: was });
  }
  for (const [name, value] of Object.entries(reply.tokens)) {
    const was = sent.tokens.find((one) => one.name === name) ?? null;
    const existing = was ?? (() => {
      const found = existingToken(name);
      return found ? { name, ...found } : null;
    })();
    if (existing && existing.value.trim() === value.trim()) continue;
    out.push({ kind: 'token', name, value, sent: existing });
  }
  return out;
}
