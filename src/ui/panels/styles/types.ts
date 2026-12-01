import type { ElementModel } from '../../../core/cascade.js';
import type { EditorEngine } from '../../../core/editor.js';
import type { AddDestination } from '../../../core/save-plan.js';
import type { FormErrors } from '../../form-errors.js';
import type { AdderHost } from './property-adder.js';

/**
 * The Styles panel's pieces program against these.
 *
 * One state object rather than a field per concern, because the pieces live in separate modules
 * and each needs to read and change what the others show: a press outside the popover closes it,
 * only one adder or menu may be open at once. Handing every
 * piece the same `ui` and one `patch` keeps those rules in the panel instead of in six places.
 */

/**
 * Which cascade a row shows and where its edits go: the condition picked on the panel's strip,
 * the same for every card's rows and rich editors.
 */
export type RowScope =
  /** Element: what the element renders with. */
  | { kind: 'element' }
  /** A size: the cascade at the slot's width. */
  | { kind: 'size'; slot: string }
  /**
   * A state or pseudo-element: edits go into that state's rule. Under a media key (`tablet`,
   * `other:print`) when `slot` is set: `:hover ≥768px`. A pseudo-element with no slot reads any
   * of its rules in effect now.
   */
  | { kind: 'state'; state: string; slot?: string }
  /** The parent's own controls in the In its parent card. */
  | { kind: 'parent'; element: HTMLElement };

export interface StylesUiState {
  /** What the panel is being filtered by. Empty shows everything. */
  filter: string;
  /**
   * The one cascade popover. `rowId` names the row it is anchored to.
   */
  popover: {
    scope: RowScope;
    property: string;
    rowId: string;
    /**
     * Opened from a card's row: that card's declaration, read-only. The ladder shows what
     * overrides it on the element, down to it; `rule` null is the element's own style.
     */
    readonly?: { rule: CSSStyleRule | null };
  } | null;
  /**
   * The element's cards opened over the panel from the header. `key` is what opened it: a class's family,
   * `element` (the tag chip: inline style and the id's rules) or `id` (the id chip: its rules).
   * `cards` are the cards shown, in order, when they are not just `key`'s. `anchor` selects what
   * it is placed against.
   */
  cardPop: { key: string; anchor: string; cards?: string[] } | null;
  /**
   * The place each row edits, picked on its cascade ladder, by row id (`rowIdOf`): a place key
   * (`cascade-places.ts`). A row with no pick edits where its value is written, else the default
   * place. Kept until the selection or the preview width changes: the ladder is a choice, not a
   * one-off, and a rich editor writes every one of its properties through the same pick.
   */
  places: ReadonlyMap<string, string>;
  /**
   * `!important` asked for on an empty place, before anything is written there, by
   * `<row id>|<place key>`: the first value typed there is written with it.
   */
  pendingImportant: ReadonlySet<string>;
  /** The name being typed on a ladder's new-class rung, for one row at a time. */
  newClass: { rowId: string; name: string } | null;
  /** The one open menu, by id. */
  menu: { id: string } | null;
  /**
   * The one open adder: its id, the draft, the destination picked in it (a place key on a ladder)
   * and the `!important` asked for there before the value is written.
   */
  adder: { id: string; draft: string; dest: string; important?: boolean } | null;
  /**
   * The condition picked on the panel's strip (a condition key, pseudo-elements included); null
   * follows the preview's size (R13).
   */
  cond: string | null;
  /** Cards to edit by category, or Applied to see everything set at once. */
  view: 'cards' | 'applied';
  /** The header's "find or create a class" field is showing. */
  finderOpen: boolean;
  /** The header's "N rules" chip is open on the rules' own chips. */
  rulesOpen: boolean;
  /** A strip menu's "Add a media query…" field, for one strip at a time. */
  mediaDraft: { owner: string; text: string; width?: { side: 'max' | 'min'; text: string } } | null;
  /**
   * Media queries added to a strip with nothing written at them yet, by strip owner. Held here
   * until a declaration lands, so nothing empty is ever stored to show a size.
   */
  otherSlots: ReadonlyMap<string, readonly string[]>;
  /** A card's hand-picked size, by family key; cleared when the preview width changes (R13). */
  cardPicks: ReadonlyMap<string, string>;
  /**
   * States and pseudo-elements added to a card with nothing written yet (§5.7). Shown as blocks
   * until their first property lands; nothing empty is ever stored to show them.
   */
  pendingStates: ReadonlyArray<PendingState>;
  /** A note under one card block after an add, such as why no `content` was written. */
  blockHint: { block: string; text: string } | null;
  /** The class card whose "Detach styles from class" panel is open, by class name. */
  detachOpen: string | null;
  /** The name typed for the detached copy; empty while the suggested one will do. */
  forkDraft: string;
}

/** A block waiting for its first property: where it is shown and where that property goes. */
export interface PendingState {
  family: string;
  slot: string;
  state: string;
  dest: AddDestination;
}

export interface StylesHost extends AdderHost {
  /** The ladder's new-class name field. */
  newClassForm: FormErrors;
  /** Flash a property's row in a list once it has rendered: where an add landed. */
  flashRow(property: string, listId: string): void;
  engine: EditorEngine;
  /** The selected element. */
  element: HTMLElement;
  /** Its cascade model, built once per render. */
  model: ElementModel;
  /** The width being previewed, or null at Actual. */
  previewWidth: number | null;
  /**
   * Whether a bar nobody picked on takes the previewed width's size, so edits go there: true but
   * after "Edit for all sizes", until the next width.
   */
  followsPreview: boolean;
  ui: StylesUiState;
  /** Replace part of `ui` and schedule a render. */
  patch(next: Partial<StylesUiState>): void;
  /** Whether a search narrows the panel, and the one predicate every surface filters with. */
  filtering: boolean;
  hit(...texts: Array<string | undefined>): boolean;
  /**
   * Run `then` (put a condition on a bar) where that condition shows: at once, or, for a size not
   * in effect, after moving the preview to a width it is (a toast says so). Any other media query
   * is picked where the page is, preview kept.
   */
  showCondition(media: string | null, then: () => void): void;
  /** Focus a control inside the panel once the next render has landed. */
  focusSelector(selector: string): void;
  /** The strips' "Add a media query…" field: one is open at a time. */
  mediaForm: FormErrors;
  /** Open or close one of the panel's menus; closing hands focus back to what opened it. */
  /** Open or close a menu; closing hands focus back to its opener unless `refocus` is false. */
  toggleMenu(id: string, open: boolean, refocus?: boolean): void;
  /** The Detach copy's name field. */
  forkForm: FormErrors;
  /** Open a card from its chip in the header. */
  openCard(key: string): void;
}
