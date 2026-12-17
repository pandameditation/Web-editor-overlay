/**
 * Where an AI style change is written: the Styles panel's answer, not the model's.
 *
 * The model returns code, and the place it happened to write a declaration in is a guess about
 * the cascade. A model told "make it blur" edits the class rule it was shown, which changes every
 * element wearing that class; asked to add a class, it may add one the editor then cannot place.
 * So each changed declaration is placed the way a person editing in the Styles panel would place
 * it, from the same ladder (`placesFor`) and the same default (`defaultPlace`):
 *
 * - An update goes where the property is declared now: the place that wins under the condition.
 *   The value changes where it lives, so nothing new starts competing with it.
 * - A new property goes to the default place: inline at Element; under a size, a state or a
 *   pseudo-element, the element's own class (one it alone wears), else a new class of its own.
 * - A removal comes out of the place the model took it out of.
 *
 * A place styling other elements is never written without asking: the change waits in the AI
 * menu's review, with the ladder to pick another place, and writing it there asks first.
 *
 * The request's switches still decide what may be edited: a place a switched-off scope would be
 * needed for (one of the element's classes, another rule) is passed over for the default.
 */

import { defaultPlace, placesFor, type Place, type PlaceCondition, type PlacesOptions } from '../cascade-places.js';
import { fromElementClass, type ElementModel } from '../cascade.js';
import { mediaLabel } from '../breakpoints.js';
import type { AiContextScope } from './types.js';

/** One declaration the reply changed on the element, wherever the model wrote it. */
export interface AiStyleChange {
  property: string;
  /** The new value, `!important` included; empty for a removal. */
  value: string;
  /** The media query it was written under, as written; null for none. */
  media: string | null;
  /** The state or pseudo-element (`:hover`, `::before`), or empty. */
  state: string;
  /** Where the model wrote it: the style attribute, a rule it was sent, or a rule it added. */
  from: { kind: 'inline' } | { kind: 'rule'; rule: CSSStyleRule } | { kind: 'new' };
}

/** The condition the Styles panel names a media query and a state by. */
export function conditionOf(model: ElementModel, media: string | null, state: string): PlaceCondition {
  if (!media) return { media: 'base', state };
  const slot = model.slots().find((one) => one.media.replace(/\s+/g, ' ') === media.replace(/\s+/g, ' '));
  return { media: slot?.key ?? `other:${media}`, state };
}

/** Whether a place may be written for this request: inline and a new class always may. */
function allowed(place: Place, element: HTMLElement, scope: AiContextScope): boolean {
  if (place.target?.kind === 'readonly' || place.target?.kind === 'block') return false;
  if (!place.family) return true;
  return fromElementClass(place.family, element) ? scope.classes : scope.rules;
}

/** The places a change can be written to, writable ones only, and the one it goes to by default. */
export function aiPlaces(
  model: ElementModel,
  element: HTMLElement,
  change: AiStyleChange,
  scope: AiContextScope,
  options: PlacesOptions = {},
): { cond: PlaceCondition; places: Place[]; picked: Place | null } {
  const cond = conditionOf(model, change.media, change.state);
  const every = placesFor(model, change.property, cond, element, options);
  const places = every.filter((place) => allowed(place, element, scope));
  if (!change.value) {
    // A removal: out of the place it was taken from, and only that one.
    const from = change.from;
    const own = places.find((place) => place.declared && (from.kind === 'inline'
      ? place.key === 'inline'
      : from.kind === 'rule' && place.declared.source.kind === 'rule' && place.declared.source.entry.rule === from.rule));
    return { cond, places: own ? [own] : [], picked: own ?? null };
  }
  /*
   * The place that declares it now, under this same condition. A value written for a breakpoint or
   * a state is an update only of what that condition declares: the base rule winning there too is
   * another condition, and writing into it would apply the value at every width.
   */
  const winner = places.find((place) => place.winner && place.declared
    && place.slot === cond.media && place.state === cond.state);
  if (winner) return { cond, places, picked: winner };
  const fallback = defaultPlace(model, element, cond, every);
  const picked = places.includes(fallback)
    ? fallback
    : places.find((place) => place.key === 'inline') ?? places.find((place) => place.key.startsWith('new-class|')) ?? null;
  return { cond, places, picked };
}

/** How the transcript names a place: `inline`, `.card ≥768px`, `a new class at :hover`. */
export function placeName(place: Place): string {
  const size = place.media ? ` ${mediaLabel(place.media)}` : '';
  if (place.key === 'inline') return 'inline';
  if (place.key.startsWith('new-class|')) return `a new class${place.state ? ` at ${place.state}` : ''}${size}`;
  return `${place.label}${size}`;
}
