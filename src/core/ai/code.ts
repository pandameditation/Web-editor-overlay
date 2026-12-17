/**
 * An AI request as code in, code out.
 *
 * The model is handed the element's markup and a `<style>` block holding the rules that style
 * it, and asked to return the same code with the change made. Models are far better at editing
 * code than at speaking a bespoke operation format, and the request a person can read in "Sent to
 * the model" is the request itself.
 *
 * The reply is then read back into edits by comparing it with what was sent:
 *
 * - the element's attributes, classes and `style` attribute, one edit each;
 * - its contents, rewritten only when they changed (pretty-printing aside);
 * - each rule in the style block, matched to the live rule it was rendered from by selector,
 *   at-rule context and occurrence, so an edit lands on that exact rule — the `:hover` one, the
 *   one inside `@media (max-width: 767px)` — and a rule the reply left out has its declarations
 *   removed: anything left out of the code is removed, which is what "return all of it" means;
 * - a rule the reply added becomes a new rule, at the top level or inside one `@media`.
 *
 * Every edit then goes through the broker like any other, so the boundary is unchanged: scope,
 * reach, the sanitiser and the declaration checks all still decide what lands.
 *
 * The parent, when its switch is on, is context only: shown with its styles, in its own block,
 * and never read back. Changing the parent means selecting it.
 */

import {
  attributeBeforePreview,
  everyRuleReaching,
  fromElementClass,
  peelPseudos,
  splitSelectorList,
  targetFor,
  type InlinePreview,
  type ReachingRule,
} from '../cascade.js';
import { flattenStyleRules, normalizeSelector, type FlatCssRule } from '../css-patch.js';
import { parseDeclarations } from '../css.js';
import { isOverlayNode, labelFor, selectableParent } from '../dom.js';
import { sameStructure } from '../mutations.js';
import { scrubElement } from '../sanitize.js';
import { ruleDeclarations } from '../sheets.js';
import {
  planAttributes,
  planNewRule,
  reviewOperation,
  type BrokerVerdict,
} from './broker.js';
import type { SentRule } from './ops.js';
import type { AiStyleChange } from './route.js';
import { unsupportedAtRules } from '../keyframes.js';
import { definitionChanges, renderDefinitions, splitDefinitions, type DefinitionChange, type SentDefinitions } from './definitions.js';
import type { AiContextScope } from './types.js';

/**
 * The instructions every request carries, before any the provider adds. Short on purpose: the
 * request itself says what to do, and what to return.
 */
export const AI_SYSTEM_PROMPT =
  'You edit the HTML and CSS of one element in a visual web editor. Reply with the edited code ' +
  'only, in a single html code block, with no explanation before or after it.';

/** Past this, the parent's other children are summarised rather than shown. It is context. */
const PARENT_BUDGET = 6000;

/** The element's code, as one side of the comparison. */
interface ReadCode {
  tag: string;
  attributes: Record<string, string>;
  classes: string[];
  inline: Record<string, string>;
  inner: string;
  css: string;
}

/** One request: what was sent, and what the reply is compared with. */
export interface AiCodeRequest {
  element: HTMLElement;
  /** The element's markup and its style block, as it goes inside the code fence. */
  code: string;
  /** The parent and its styles, for context, or null when the parent is not part of the request. */
  parent: string | null;
  /** The rules in the style block, in order, each with the key the reply's rules are matched by. */
  rules: { sent: SentRule; key: string }[];
  /** The sent code, read back by the same reader the reply goes through. */
  baseline: ReadCode;
  /** The keyframes and tokens the element depends on, as sent. */
  definitions: SentDefinitions;
}

/* -------------------------------------------------------------------------- */
/* Building the request                                                        */
/* -------------------------------------------------------------------------- */

/**
 * The request for one element.
 *
 * The style block holds every rule whose subject is the element, in every media, state and
 * pseudo-element, filtered by the two switches: Classes for rules on one of its own classes,
 * CSS rules for the rest. Its `style` attribute is in its markup, so it is always there.
 */
export function buildAiCode(
  el: HTMLElement,
  scope: AiContextScope,
  preview: InlinePreview | null = null,
  definitions: SentDefinitions = { keyframes: [], tokens: [] },
): AiCodeRequest {
  const markup = elementMarkup(el, preview);
  const reaching = everyRuleReaching(el).filter((entry) => {
    const kind = fromElementClass(entry.family, el) ? 'classes' : 'rules';
    return scope[kind];
  });
  const rendered = renderRules(reaching, el, true);
  const code = `${markup}\n<style>\n${rendered.css}${renderDefinitions(definitions)}</style>`;
  const baseline = readCode(code);
  if (!baseline) throw new Error(`The editor could not read ${labelFor(el)} back as code.`);
  return {
    element: el,
    code,
    parent: scope.parent ? parentContext(el) : null,
    rules: rendered.rules,
    baseline,
    definitions,
  };
}

/**
 * What follows the user's instructions in the message: the code, the parent when there is one,
 * and what to return. See `requestMessages` for the line that comes before it.
 */
export function renderAiCodeContext(request: AiCodeRequest): string {
  const parts = ['```html', request.code, '```'];
  if (request.parent) {
    parts.push(
      '',
      'For context only, this is where the element sits. Do not return it: changes to it are ignored.',
      '```html',
      request.parent,
      '```',
    );
  }
  parts.push(
    '',
    'Only return the new code with the changes, respecting the same encompassing tags. Return all ' +
    'of it, including the <style> block and the rules you did not change: anything left out is removed.',
  );
  return parts.join('\n');
}

/** The element's outer markup, bookkeeping and the editor's own classes taken off. */
function elementMarkup(el: HTMLElement, preview: InlinePreview | null): string {
  const clone = strip(el.cloneNode(true) as HTMLElement);
  // A value being dragged in a field is paint, not state: the model is shown what is declared.
  if (preview) {
    const before = attributeBeforePreview(el, preview);
    if (before === null) clone.removeAttribute('style');
    else if (before !== undefined) clone.setAttribute('style', before);
  }
  return clone.outerHTML;
}

/** Take the editor's attributes and `heo-` classes off a clone and everything in it. */
function strip<T extends Element>(clone: T): T {
  for (const node of [clone, ...Array.from(clone.querySelectorAll('*'))]) {
    for (const attr of Array.from(node.attributes)) {
      if (attr.name.startsWith('data-heo-') || attr.name === 'contenteditable') node.removeAttribute(attr.name);
    }
    const own = Array.from(node.classList).filter((name) => name.startsWith('heo-'));
    if (own.length) {
      node.classList.remove(...own);
      if (!node.classList.length) node.removeAttribute('class');
    }
  }
  return clone;
}

/**
 * The style block's text and the rules in it.
 *
 * Each rule is rendered on its own and read back on its own, which is how its key is the key the
 * reply's copy will have: same scanner, same normalisation. A rule the scanner cannot read back as
 * exactly one rule is left out rather than risk matching the wrong one.
 *
 * `annotate` adds the comments the model is warned with — a rule shared with other elements, a
 * rule that cannot be written to. The scanner skips comments, so they never come back as CSS.
 */
function renderRules(
  entries: readonly ReachingRule[],
  el: HTMLElement,
  annotate: boolean,
): { css: string; rules: { sent: SentRule; key: string }[] } {
  const occurrences = new Map<string, number>();
  const rules: { sent: SentRule; key: string }[] = [];
  let css = '';
  for (const entry of entries) {
    const declarations = ruleDeclarations(entry.rule);
    const body = declarations
      .map((one) => `${one.property}: ${one.value}${one.important ? ' !important' : ''};`);
    const text = wrap(entry.selector, entry.conditions, body);
    const flat = flattenStyleRules(text);
    if (flat.length !== 1) continue;
    const base = keyOf(flat[0]);
    const seen = occurrences.get(base) ?? 0;
    occurrences.set(base, seen + 1);
    const reach = countReach(entry.family);
    const media = [...entry.conditions].reverse().find((one) => /^@media\b/i.test(one.trim()));
    const sent: SentRule = {
      rule: entry.rule,
      selector: entry.selector,
      context: entry.conditions,
      media: media ? media.trim().replace(/^@media\s+/i, '') : null,
      state: entry.state,
      scope: fromElementClass(entry.family, el) ? 'classes' : 'rules',
      target: targetFor(entry.rule),
      reach,
    };
    if (annotate) {
      if (sent.target.kind === 'readonly' || sent.target.kind === 'block') {
        css += `/* Read-only: ${sent.target.kind === 'block' ? 'a block’s own CSS' : sent.target.reason} Leave this rule as it is. */\n`;
      } else if (reach > 1) {
        css += `/* Shared: ${entry.family} styles ${reach} elements on this page, so a change here changes all of them. */\n`;
      }
    }
    css += text;
    rules.push({ sent, key: `${base}#${seen}` });
  }
  return { css, rules };
}

/** A rule's text inside its at-rules, indented the way a person would write it. */
function wrap(selector: string, conditions: readonly string[], body: readonly string[]): string {
  const pad = (depth: number): string => '  '.repeat(depth);
  const depth = conditions.length;
  let out = '';
  conditions.forEach((condition, index) => {
    out += `${pad(index)}${condition} {\n`;
  });
  out += `${pad(depth)}${selector} {\n`;
  for (const line of body) out += `${pad(depth + 1)}${line}\n`;
  out += `${pad(depth)}}\n`;
  for (let index = depth - 1; index >= 0; index -= 1) out += `${pad(index)}}\n`;
  return out;
}

/** How many page elements a selector reaches, the editor's own excluded. */
function countReach(selector: string): number {
  try {
    return Array.from(document.querySelectorAll(selector)).filter((node) => !isOverlayNode(node)).length;
  } catch {
    return 0;
  }
}

/**
 * The parent, with the element's place in it marked, and the rules that style the parent.
 *
 * The element itself is replaced by a comment: it is the code block above, and showing it twice
 * invites the reply to edit the copy that is thrown away. A parent with a lot in it is cut to its
 * own tag, since what it holds besides the element is the part least worth paying for.
 */
function parentContext(el: HTMLElement): string | null {
  const parent = selectableParent(el);
  if (!parent) return null;
  const marker = 'data-heo-ai-self';
  el.setAttribute(marker, '');
  let markup: string;
  try {
    const clone = parent.cloneNode(true) as HTMLElement;
    const self = clone.querySelector(`[${marker}]`);
    self?.replaceWith(document.createComment(' the element you are editing '));
    markup = strip(clone).outerHTML;
    if (markup.length > PARENT_BUDGET) {
      const shell = strip(parent.cloneNode(false) as HTMLElement);
      const others = parent.children.length - 1;
      shell.append(document.createComment(' the element you are editing '));
      if (others > 0) shell.append(document.createComment(` and ${others} other element${others === 1 ? '' : 's'} `));
      markup = shell.outerHTML;
    }
  } finally {
    el.removeAttribute(marker);
  }
  const { css } = renderRules(everyRuleReaching(parent), parent, false);
  return `${markup}\n<style>\n${css}</style>`;
}

/* -------------------------------------------------------------------------- */
/* Reading the reply                                                           */
/* -------------------------------------------------------------------------- */

/**
 * The code in a reply: the first fenced block, an unclosed one, or the whole text.
 *
 * Asked for one html block, a model nearly always sends one, and sometimes a sentence around it.
 */
export function extractCode(reply: string): string {
  const fenced = /```[^\n`]*\n([\s\S]*?)```/.exec(reply);
  if (fenced) return fenced[1];
  const open = /```[^\n`]*\n([\s\S]*)$/.exec(reply);
  if (open) return open[1];
  return reply;
}

/**
 * Code read into the parts the comparison works on, or null when it does not hold exactly one
 * element.
 *
 * Parsed in a `<template>`, so nothing in it loads or runs, and so a `<td>` or an `<li>` parses
 * as itself rather than being dropped for having no table or list around it. Every `<style>` in it
 * is the style block, wherever the reply put it.
 */
function readCode(code: string): ReadCode | null {
  const template = document.createElement('template');
  template.innerHTML = code;
  const styles = Array.from(template.content.querySelectorAll('style'));
  const css = styles.map((style) => style.textContent ?? '').join('\n');
  for (const style of styles) style.remove();
  const roots = Array.from(template.content.children);
  if (roots.length !== 1) return null;
  const root = roots[0] as HTMLElement;
  const attributes: Record<string, string> = {};
  for (const attr of Array.from(root.attributes)) {
    if (attr.name === 'class' || attr.name === 'style') continue;
    attributes[attr.name] = attr.value;
  }
  return {
    tag: root.tagName.toLowerCase(),
    attributes,
    classes: Array.from(root.classList).filter((name) => !name.startsWith('heo-')),
    inline: parseDeclarations(root.getAttribute('style') ?? ''),
    inner: root.innerHTML,
    css,
  };
}

/**
 * The reply as edits, each one a broker verdict.
 *
 * Throws, with a sentence, when the reply is not the element it was given — no element, several,
 * or another tag — because then nothing in it can be matched to anything, and the run reports
 * that as its failure rather than guessing.
 */
export function planAiReply(
  request: AiCodeRequest,
  reply: string,
  scope: AiContextScope,
  existingToken: (name: string) => { value: string; reach: number } | null = () => null,
): { verdicts: BrokerVerdict[]; styles: AiStyleChange[]; definitions: DefinitionChange[] } {
  const el = request.element;
  const tag = el.tagName.toLowerCase();
  const code = readCode(extractCode(reply));
  if (!code || code.tag !== request.baseline.tag) {
    throw new Error(
      `The reply did not come back as the <${tag}> it was given, so nothing was changed. ` +
      'Try asking again, or more precisely.',
    );
  }
  const sent = request.baseline;
  const verdicts: BrokerVerdict[] = [];

  /*
   * The element's own attributes, both sides through the sanitiser: an `onclick` or a
   * `javascript:` link the reply added never becomes a value to write, and one the page already
   * had is not mistaken for something the reply removed.
   */
  const sentScrub = scrubbedAttributes(sent.tag, sent.attributes);
  const before = sentScrub.values;
  const after = scrubbedAttributes(code.tag, code.attributes);
  const attributes: Record<string, string | null> = {};
  for (const [name, value] of Object.entries(after.values)) {
    if (before[name] !== value) attributes[name] = value;
  }
  for (const name of Object.keys(before)) {
    if (!(name in after.values)) attributes[name] = null;
  }
  if (Object.keys(attributes).length) {
    const verdict = planAttributes(el, attributes);
    // Said only for what the reply brought: the page's own handler is not news.
    const handlers = after.handlers - sentScrub.handlers;
    const urls = after.urls - sentScrub.urls;
    if (verdict.ok && (handlers > 0 || urls > 0)) {
      verdict.plan.removed = [
        ...(verdict.plan.removed ?? []),
        ...(handlers > 0 ? [`${handlers} event handler${handlers === 1 ? '' : 's'} removed`] : []),
        ...(urls > 0 ? [`${urls} unsafe link${urls === 1 ? '' : 's'} removed`] : []),
      ];
    }
    verdicts.push(verdict);
  }

  const add = code.classes.filter((name) => !sent.classes.includes(name));
  const remove = sent.classes.filter((name) => !code.classes.includes(name));
  if (add.length || remove.length) {
    verdicts.push(reviewOperation({ op: 'setClasses', add, remove }, { element: el, parent: null }, scope));
  }

  /*
   * The element's declarations, wherever the model wrote them: they are placed afterwards, the way
   * the Styles panel places them (`route.ts`), not where the reply happened to put them.
   */
  const styles: AiStyleChange[] = Object.entries(declarationChanges(sent.inline, code.inline))
    .map(([property, value]) => ({ property, value, media: null, state: '', from: { kind: 'inline' } }));

  if (!sameStructure(sent.inner, code.inner)) {
    verdicts.push(reviewOperation({ op: 'setText', html: code.inner }, { element: el, parent: null }, scope));
  }

  // The keyframes and tokens first: what is left is the element's rules.
  const split = splitDefinitions(flattenStyleRules(code.css), code.css);
  const definitions = definitionChanges(request.definitions, split, existingToken);
  // An at-rule holding declarations the editor has no home for yet: said, never dropped silently.
  for (const name of unsupportedAtRules(code.css)) {
    verdicts.push({ ok: false, reason: `${name} is not something the editor can write yet, so it was left out.` });
  }
  const rules = planRules(request, split.rest, scope, add);
  verdicts.push(...rules.verdicts);
  styles.push(...rules.styles);
  return { verdicts, styles, definitions };
}

/** Attributes as the sanitiser leaves them on an element of this tag, and what it took out. */
function scrubbedAttributes(
  tag: string,
  attributes: Record<string, string>,
): { values: Record<string, string>; handlers: number; urls: number } {
  const holder = document.createElement('template');
  const probe = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    try {
      probe.setAttribute(name, value);
    } catch {
      /* not a name an attribute can have */
    }
  }
  holder.content.append(probe);
  const report = scrubElement(holder.content);
  const values: Record<string, string> = {};
  for (const attr of Array.from(probe.attributes)) values[attr.name] = attr.value;
  return { values, handlers: report.handlers, urls: report.urls };
}

/** The style block, rule by rule, against the rules that were sent. */
function planRules(
  request: AiCodeRequest,
  replyRules: readonly FlatCssRule[],
  scope: AiContextScope,
  addedClasses: readonly string[],
): { verdicts: BrokerVerdict[]; styles: AiStyleChange[] } {
  const styles: AiStyleChange[] = [];
  const byKey = new Map(request.rules.map((entry) => [entry.key, entry.sent]));
  const matched = new Set<string>();
  const verdicts: BrokerVerdict[] = [];
  const added: FlatCssRule[] = [];
  const occurrences = new Map<string, number>();

  for (const rule of replyRules) {
    const base = keyOf(rule);
    const seen = occurrences.get(base) ?? 0;
    occurrences.set(base, seen + 1);
    const key = `${base}#${seen}`;
    const sent = byKey.get(key);
    if (!sent) {
      added.push(rule);
      continue;
    }
    matched.add(key);
    const before = sentDeclarations(request, key);
    for (const [property, value] of Object.entries(declarationChanges(before, recordOf(rule)))) {
      styles.push({ property, value, media: sent.media, state: sent.state, from: { kind: 'rule', rule: sent.rule } });
    }
  }

  // Left out of the reply: removed, declaration by declaration, from that rule.
  for (const { sent, key } of request.rules) {
    if (matched.has(key)) continue;
    for (const property of Object.keys(sentDeclarations(request, key))) {
      styles.push({ property, value: '', media: sent.media, state: sent.state, from: { kind: 'rule', rule: sent.rule } });
    }
  }

  const el = request.element;
  const target = { element: el, parent: null };
  for (const rule of added) {
    const declarations = recordOf(rule);
    if (!Object.keys(declarations).length) continue;
    const media = rule.context.length === 1 ? /^@media\s+(.+)$/i.exec(rule.context[0].trim())?.[1].trim() ?? null : null;
    const plain = rule.context.length === 0 || media !== null;
    /*
     * A class the reply both put on the element and defined here, used by nothing else on the page:
     * the model's own new class, which styles this element alone. Written as that class, whatever
     * the Classes switch says, since it reaches no other element. Before, its rule was refused for
     * not being one of the element's classes yet, and the element kept a class that styled nothing.
     */
    const own = /^\.([A-Za-z_][\w-]*)((?::{1,2}[\w-]+(?:\([^)]*\))?)*)$/.exec(rule.selector.trim());
    if (own && plain && addedClasses.includes(own[1]) && countReach(`.${CSS.escape(own[1])}`) === 0) {
      verdicts.push(own[2] || media
        ? planNewRule(rule.selector, rule.context, declarations, target, { ...scope, rules: true })
        : reviewOperation({ op: 'upsertClass', name: own[1], declarations }, target, { ...scope, classes: true }));
      continue;
    }
    /*
     * A new rule whose subject is the element itself: its declarations are the element's, placed
     * like the rest. One reaching inside it (`#card b`) stays a rule of its own.
     */
    const parts = plain ? splitSelectorList(rule.selector) : [];
    const subject = parts.length === 1 ? peelPseudos(parts[0]) : null;
    let matches = false;
    try {
      matches = Boolean(subject?.base) && el.matches(subject!.base);
    } catch {
      matches = false;
    }
    if (subject && matches) {
      for (const [property, value] of Object.entries(declarations)) {
        styles.push({ property, value, media, state: subject.pseudo, from: { kind: 'new' } });
      }
      continue;
    }
    verdicts.push(planNewRule(rule.selector, rule.context, declarations, target, scope));
  }
  return { verdicts, styles };
}

/** What a sent rule declared, read from the sent style block by the same scanner. */
function sentDeclarations(request: AiCodeRequest, key: string): Record<string, string> {
  const occurrences = new Map<string, number>();
  for (const rule of flattenStyleRules(request.baseline.css)) {
    const base = keyOf(rule);
    const seen = occurrences.get(base) ?? 0;
    occurrences.set(base, seen + 1);
    if (`${base}#${seen}` === key) return recordOf(rule);
  }
  return {};
}

/** The declarations to write to turn `before` into `after`: changed values, and `''` for removed. */
function declarationChanges(
  before: Record<string, string>,
  after: Record<string, string>,
): Record<string, string> {
  const name = (property: string): string => (property.startsWith('--') ? property : property.toLowerCase());
  const was = new Map(Object.entries(before).map(([property, value]) => [name(property), value.trim()]));
  const now = new Map(Object.entries(after).map(([property, value]) => [name(property), value.trim()]));
  const out: Record<string, string> = {};
  for (const [property, value] of now) if (was.get(property) !== value) out[property] = value;
  for (const property of was.keys()) if (!now.has(property)) out[property] = '';
  return out;
}

function recordOf(rule: FlatCssRule): Record<string, string> {
  return Object.fromEntries(rule.declarations.map((one) => [one.property, one.value]));
}

/** Selector and context, spaced and cased the same whoever wrote them. */
function keyOf(rule: FlatCssRule): string {
  const context = rule.context.map((one) =>
    one.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s*([:,()])\s*/g, '$1'));
  return `${context.join(' > ')}||${normalizeSelector(rule.selector)}`;
}
