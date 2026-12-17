/**
 * The edits an AI run is made of.
 *
 * The model never sees these. It is handed the element's code and a style block and returns them
 * edited (see `code.ts`); the reply is then compared with what was sent and each difference becomes
 * one of these, which the broker checks and the session applies. So this is the vocabulary of the
 * *diff*, not of the conversation.
 *
 * Two layers, because one of them can arrive from outside. `AiOperation` is the plain-data form
 * `runAiOperations` accepts (a fixture, or an embedder driving the boundary directly), and every
 * one of them goes through `reviewOperation` as untrusted input. `AiEdit` adds the two the diff
 * produces itself and that carry references no outside caller could supply: a live rule to edit,
 * and attributes read off the returned element.
 */

import type { WriteTarget } from '../cascade.js';
import type { AddDestination } from '../save-plan.js';
import type { Command } from '../history.js';

/** The edits that may arrive as plain data, and are reviewed as such. */
export type AiOperation =
  /** Replace what is inside the selected element. Markup, sanitised before it lands. */
  | { op: 'setText'; html: string }
  /** Write inline declarations onto the selected element. An empty value removes one. */
  | { op: 'setStyles'; declarations: Record<string, string> }
  /** Add or remove class names on the selected element. Does not define them. */
  | { op: 'setClasses'; add?: string[]; remove?: string[] }
  /** Define or extend a reusable class. Reaches every element wearing it. */
  | { op: 'upsertClass'; name: string; declarations: Record<string, string> }
  /** Define or extend a CSS rule, optionally under one media condition. */
  | { op: 'upsertRule'; selector: string; declarations: Record<string, string>; media?: string }
  /** Write inline declarations onto the direct parent. Moves every sibling. */
  | { op: 'setParentStyles'; declarations: Record<string, string> }
  /** What was done, in words. Changes nothing. */
  | { op: 'summary'; text: string };

export type AiOperationName = AiOperation['op'];

/**
 * A rule that was in the request's style block, and so may be edited by the reply.
 *
 * Kept with the live rule it was rendered from, so an edit lands on exactly that rule: the one
 * inside `@media (max-width: 600px)`, or the `:hover` one, rather than whichever rule happens to
 * share its selector.
 */
export interface SentRule {
  rule: CSSStyleRule;
  /** The selector as rendered, which is the rule's own `selectorText`. */
  selector: string;
  /** Enclosing at-rule preludes as rendered, outermost first. */
  context: string[];
  /** The innermost media query it sits under, as written; null for none. */
  media: string | null;
  /** The state or pseudo-element its selector needs (`:hover`, `::before`), or empty. */
  state: string;
  /** Which switch put it in the request: one of the element's own classes, or another rule. */
  scope: 'classes' | 'rules';
  /** Where an edit to it is written. */
  target: WriteTarget;
  /** How many elements on the page its selector reaches, state and pseudo-element aside. */
  reach: number;
}

/** Every edit a run can apply. */
export type AiEdit =
  | AiOperation
  /** Set or remove attributes on the selected element. `null` removes. */
  | { op: 'setAttributes'; values: Record<string, string | null> }
  /** Set or remove declarations of a rule that was sent. An empty value removes one. */
  | { op: 'editRule'; rule: SentRule; declarations: Record<string, string> }
  /**
   * One declaration of the element, written where the Styles panel would write it (see
   * `route.ts`): the place that declares it now, or the default place for a new one. `remove`
   * takes it out of that place instead.
   */
  | { op: 'writeStyle'; dest: AddDestination; property: string; value: string; remove: boolean; where: string }
  /**
   * A definition the element depends on (a `@keyframes`, a design token), as a command the engine
   * builds when the run reaches it. The engine owns the registries these live in.
   */
  | { op: 'command'; build: () => Command | null };

/**
 * Which scope each plain-data operation needs.
 *
 * `element` is not a scope — editing the selected element, and everything inside it, is the
 * feature — so it stands for "no check", and `summary` changes nothing at all. Everything else
 * names one of the three switches beside the prompt.
 */
export const OPERATION_SCOPE: Record<AiOperationName, 'element' | 'classes' | 'rules' | 'parent' | 'none'> = {
  setText: 'element',
  setStyles: 'element',
  setClasses: 'element',
  upsertClass: 'classes',
  upsertRule: 'rules',
  setParentStyles: 'parent',
  summary: 'none',
};
