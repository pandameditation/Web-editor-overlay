import { css, html, LitElement, nothing, svg, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { enterModal, exitModal } from '../../core/modal.js';
import { composePlacement, composeTracks, parsePlacement, parseTracks, splitGridLine, type GridPlacement, type Tracks } from '../../core/grid.js';
import { icon } from '../icons.js';
import { baseStyles } from '../theme.js';
import { ALIGN_PIC, type FlexFieldSpec, type FlexPart } from './flex-editor.js';
import type { ValueKind } from './value-field.js';
import './value-field.js';

/** The grid box's parts. */
export interface GridContainerView {
  /** The track lists as declared ('' when not), and the sizes the browser resolved them to, in px. */
  columns: FlexPart;
  rows: FlexPart;
  columnSizes: number[];
  rowSizes: number[];
  autoRows: FlexPart;
  flow: FlexPart;
  justifyItems: FlexPart;
  alignItems: FlexPart;
  rowGap: FlexPart;
  columnGap: FlexPart;
}

export type GridAxis = 'column' | 'row';

/** Where the item is in its parent's grid, as track indexes from 0, measured on the page. */
export interface GridCell {
  column: number;
  row: number;
  columnSpan: number;
  rowSpan: number;
}

/** The item's parts: where it sits in its grid parent, and how it sits in its cell. */
export interface GridItemView {
  /** As declared, null when it cannot be read as a start and a span (named lines). */
  column: GridPlacement | null;
  row: GridPlacement | null;
  /** The declared grid-column and grid-row text, '' when nothing places it. */
  columnText: string;
  rowText: string;
  justifySelf: FlexPart;
  alignSelf: FlexPart;
  order: FlexPart;
  /** The parent's tracks in px, to draw it, and where the item is in them now. */
  parentColumns: number[];
  parentRows: number[];
  at: GridCell | null;
  /** Where the parent's other children are, drawn on the map so the empty cells read as empty. */
  others: GridCell[];
  /**
   * The parent's grid as it is meant to be: its declared columns (or the ones it has now, when it
   * declares none), and its declared rows, or null when it declares none and grows rows as needed.
   * A placement past these makes the browser add tracks, which changes every row or column.
   */
  explicitColumns: number;
  explicitRows: number | null;
  /**
   * The parent's track lists as it declares them ('' when not; via when a grid-template or grid
   * shorthand writes them), so a placement past its grid can add the tracks it needs instead.
   */
  parentTracks: { columns: FlexPart; rows: FlexPart };
  /**
   * The other selected elements in the same grid parent, measured as `at` is: drawn as selected on
   * the map, and moved with the item when a cell is picked, keeping where they are from it.
   */
  group: GridCell[];
  parentLabel: string;
  /** The element, as the panel names it: the large map's title. */
  label: string;
}

export interface GridChange {
  property: string;
  value: string;
}

interface Choice {
  value: string;
  label: string;
  turned?: boolean;
}

const CELL_ALIGN: Choice[] = [
  { value: 'stretch', label: 'Stretch' },
  { value: 'start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'end', label: 'End' },
];
const SELF_ALIGN: Choice[] = [{ value: 'auto', label: 'Auto' }, ...CELL_ALIGN];
const FLOWS: Choice[] = [
  { value: 'row', label: 'Row by row' },
  { value: 'column', label: 'Column by column' },
];
/** The pictures are drawn for the cross axis of a row: a column's (justify) is the same, turned. */
const PIC_OF: Record<string, string> = { start: 'flex-start', end: 'flex-end', center: 'center', stretch: 'stretch', baseline: 'baseline' };

/** At most this many tracks are drawn in a map; a grid of more reads as noise in 300px. */
const MAP_MAX = 12;
/** More tracks than this either way, and the map offers a larger view: cells get too small to aim at. */
const MAP_EXPAND = 5;

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** The keyword a computed value is drawn as: grid's normal stretches, and flex-start is start. */
function drawnAs(value: string, fallback: string): string {
  const text = value.trim().toLowerCase();
  if (!text || text === 'normal' || text === 'legacy') return fallback;
  if (text === 'flex-start' || text === 'self-start' || text === 'left') return 'start';
  if (text === 'flex-end' || text === 'self-end' || text === 'right') return 'end';
  return text;
}

/**
 * The Grid card's editor: how a grid box divides itself into tracks and places its children, and
 * how this element sits in its own grid parent. Either half, or both, as the flex editor.
 *
 * The pairs (the gaps, an item's two alignments in its cell) are fired as their longhands, so the
 * panel writes them the way the flex editor's parts are written: as their shorthand (gap,
 * place-items, place-self) unless a block writes the longhands. A track list, a placement and the
 * flow are each one property and fired whole.
 *
 * Fires grid-input (typing, to preview) with { changes: [one] }, grid-change with { changes },
 * which may hold two (a cell picked on the map places the column and the row in one step), and
 * grid-revert when typing is cancelled. A placement past the parent's grid, with its tracks added
 * to the parent first, is grid-grow with { parent, changes }: the parent's track lists and the
 * item's placement, written as one step. A bar on a map fires grid-select-track with
 * { of: 'self' | 'parent', axis, index }. A cell picked with others selected (the view's group)
 * moves them all: grid-change and grid-grow then carry `group`, one change list per member.
 */
@customElement('heo-grid-editor')
export class HeoGridEditor extends LitElement {
  static override styles = [
    baseStyles,
    css`
      :host {
        display: grid;
        gap: 12px;
      }
      .half {
        display: grid;
        gap: 10px;
      }
      .half + .half {
        padding-top: 12px;
        border-top: 1px solid var(--heo-line);
      }
      .sub {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0;
        color: var(--heo-text-dim);
        font-size: 10.5px;
        font-weight: 600;
      }
      .sub b {
        color: var(--heo-text);
      }
      /* The parent's name: a link that selects it, and shows it on the page while hovered. */
      .sub .parent {
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--heo-text);
        font: inherit;
        font-weight: 700;
        text-decoration: underline;
        text-decoration-color: var(--heo-line-strong);
        text-underline-offset: 2px;
        cursor: pointer;
      }
      .sub .parent:hover,
      .sub .parent:focus-visible {
        color: var(--heo-accent-text);
        text-decoration-color: currentColor;
      }
      .lab {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 4px;
        color: var(--heo-text-dim);
        font-size: 10.5px;
      }
      .lab code {
        margin-left: auto;
        color: var(--heo-text-faint);
        font: 10px var(--heo-mono);
      }
      .icon-btn {
        display: inline-grid;
        place-items: center;
        width: 16px;
        height: 16px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--heo-text-dim);
        cursor: pointer;
      }
      .icon-btn:hover {
        background: var(--heo-hover);
        color: var(--heo-text);
      }
      .seg {
        display: flex;
        gap: 2px;
        padding: 2px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
      }
      .seg button {
        flex: 1 1 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 0;
        height: 26px;
        padding: 0 4px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--heo-text-dim);
        font-size: 10.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: pointer;
      }
      .seg button:hover {
        background: var(--heo-hover);
        color: var(--heo-text);
      }
      .seg button[aria-pressed='true'] {
        background: var(--heo-raised);
        box-shadow: var(--heo-shadow-sm);
        color: var(--heo-text);
      }
      .seg.set button[aria-pressed='true'] {
        color: var(--heo-accent-text);
        box-shadow: var(--heo-shadow-sm), inset 0 0 0 1px var(--heo-accent-line);
      }
      .seg svg {
        width: 18px;
        height: 18px;
        flex: none;
      }
      .seg.turned svg g {
        transform: rotate(90deg);
        transform-origin: 12px 12px;
      }
      /* The count: a stepper, minus, the number, plus. */
      .stepper {
        display: inline-flex;
        align-items: center;
        height: 26px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
      }
      .stepper button {
        width: 24px;
        height: 24px;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--heo-text-dim);
        cursor: pointer;
      }
      .stepper button:hover:not(:disabled) {
        color: var(--heo-text);
      }
      .stepper button:disabled {
        color: var(--heo-text-disabled);
        cursor: not-allowed;
      }
      .stepper output {
        min-width: 22px;
        text-align: center;
        font: 11px var(--heo-mono);
        color: var(--heo-text);
      }
      .line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .tracks {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: 6px;
      }
      .tracks heo-value-field {
        width: 82px;
      }
      .grow {
        flex: 1 1 0;
        min-width: 0;
      }
      .toggle {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        color: var(--heo-text-dim);
        font-size: 10.5px;
        cursor: pointer;
      }
      .chip {
        height: 24px;
        padding: 0 8px;
        border: 1px solid var(--heo-line);
        border-radius: 99px;
        background: var(--heo-sunken);
        color: var(--heo-text-dim);
        font-size: 10.5px;
        cursor: pointer;
      }
      .chip[aria-pressed='true'] {
        border-color: var(--heo-accent-line);
        color: var(--heo-accent-text);
      }
      .two {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 8px;
      }
      .hint {
        margin: 4px 0 0;
        color: var(--heo-text-faint);
        font-size: 10px;
        line-height: 1.4;
      }
      .hint code {
        font: 10px var(--heo-mono);
        color: var(--heo-text-dim);
      }
      /*
       * The map: the grid drawn as its tracks, columns in proportion, each at least a target's size
       * (an empty track is 0px wide on the page and was a hairline here). Under the cells, the other
       * children, so an empty cell reads as one; over them, the element.
       */
      .map {
        display: grid;
        gap: 3px;
        align-content: start;
        padding: 4px;
        border: 1px dashed var(--heo-line-strong);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
      }
      .map .cell {
        z-index: 1;
        min-width: 0;
        min-height: 0;
        padding: 0;
        border: 1px dashed color-mix(in oklab, var(--heo-text) 22%, transparent);
        border-radius: 3px;
        background: transparent;
        color: var(--heo-text-faint);
        font-size: 10px;
      }
      .map span.cell {
        border-style: solid;
        background: color-mix(in oklab, var(--heo-text) 12%, transparent);
      }
      .map button.cell {
        cursor: pointer;
      }
      .map button.cell:hover,
      .map button.cell:focus-visible {
        border-style: solid;
        border-color: var(--heo-accent);
        background: color-mix(in oklab, var(--heo-accent) 30%, transparent);
        outline: none;
      }
      /* One track past the grid on each axis, to place the element in a new row or column. */
      .map .cell.ghost {
        border-color: color-mix(in oklab, var(--heo-accent) 35%, transparent);
        color: var(--heo-accent-text);
      }
      /* A bar over a column or beside a row: selects every element in it. */
      .map .head {
        z-index: 1;
        min-width: 0;
        min-height: 0;
        padding: 0;
        border: 0;
        border-radius: 3px;
        background: color-mix(in oklab, var(--heo-text) 10%, transparent);
        cursor: pointer;
      }
      .map .head:hover,
      .map .head:focus-visible {
        background: var(--heo-accent);
        outline: none;
      }
      /* The other selected elements: the selection's ring, a lighter fill than the item's. */
      .map .me.also {
        background: color-mix(in oklab, var(--heo-accent) 32%, transparent);
        box-shadow: inset 0 0 0 2px var(--heo-accent);
      }
      .map .head[aria-pressed='true'] {
        background: var(--heo-accent);
      }
      /* Where the selection would go, under the pointer: outlined, the item filled. */
      .map .drop {
        z-index: 3;
        border-radius: 3px;
        box-shadow: inset 0 0 0 2px var(--heo-accent-text);
        background: color-mix(in oklab, var(--heo-accent-text) 14%, transparent);
        pointer-events: none;
      }
      .map .drop.main {
        background: color-mix(in oklab, var(--heo-accent-text) 55%, transparent);
      }
      .map .other {
        border-radius: 3px;
        background: color-mix(in oklab, var(--heo-text) 18%, transparent);
        pointer-events: none;
      }
      .map .me {
        z-index: 2;
        border-radius: 3px;
        background: var(--heo-accent);
        box-shadow: inset 0 0 0 2px var(--heo-accent-text);
        pointer-events: none;
      }
      /* A map cut short, with the edge that opens the rest. */
      .cut {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 3px;
      }
      .cut .more {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 0;
        border: 1px dashed var(--heo-accent-line);
        border-radius: var(--heo-r-sm);
        background: color-mix(in oklab, var(--heo-accent) 8%, transparent);
        color: var(--heo-accent-text);
        font: 10px var(--heo-mono);
        cursor: pointer;
      }
      .cut .more:hover,
      .cut .more:focus-visible {
        background: color-mix(in oklab, var(--heo-accent) 20%, transparent);
        outline: none;
        border-style: solid;
      }
      .cut .more.columns {
        grid-column: 2;
        grid-row: 1;
        width: 26px;
        flex-direction: column;
      }
      .cut .more.rows {
        grid-column: 1;
        grid-row: 2;
        height: 22px;
      }
      .map.large {
        gap: 4px;
        padding: 6px;
      }
      .map.large .cell {
        font-size: 11px;
      }
      /* A placement past the grid, held until it is confirmed. */
      .warn {
        display: grid;
        gap: 8px;
        padding: 9px 10px;
        border: 1px solid color-mix(in oklab, var(--heo-warn) 55%, transparent);
        border-radius: var(--heo-r-sm);
        background: color-mix(in oklab, var(--heo-warn) 10%, transparent);
        color: var(--heo-text);
        font-size: 11px;
        line-height: 1.45;
      }
      .warn .msg {
        display: flex;
        align-items: flex-start;
        gap: 7px;
      }
      .warn .msg svg {
        flex: none;
        margin-top: 2px;
        color: var(--heo-warn);
      }
      .warn .acts {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .warn button {
        height: 24px;
        padding: 0 10px;
        border: 1px solid var(--heo-line-strong);
        border-radius: var(--heo-r-sm);
        background: var(--heo-raised);
        color: var(--heo-text);
        font-size: 11px;
        cursor: pointer;
      }
      .warn button.go {
        border-color: color-mix(in oklab, var(--heo-warn) 60%, transparent);
      }
      /* The larger map: a dialog, the top layer being the only way out of the dock (the code editor's). */
      dialog.modal {
        width: min(960px, 92vw);
        max-width: none;
        max-height: 88vh;
        padding: 0;
        border: 1px solid var(--heo-line-strong);
        border-radius: var(--heo-r-lg);
        background: var(--heo-bg);
        color: var(--heo-text);
        overflow: hidden;
      }
      dialog.modal::backdrop {
        background: oklch(12% 0.01 265 / 62%);
        backdrop-filter: blur(3px);
      }
      dialog.modal[open] {
        display: flex;
        flex-direction: column;
      }
      dialog.modal > header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 11px 13px;
        border-bottom: 1px solid var(--heo-line);
        font-size: 12px;
      }
      dialog.modal > header .title {
        flex: 1 1 auto;
        min-width: 0;
      }
      dialog.modal > header code {
        font: 11px var(--heo-mono);
      }
      dialog.modal .body {
        display: grid;
        gap: 10px;
        padding: 13px;
        overflow: auto;
      }
    `,
  ];

  @property({ attribute: false }) container: GridContainerView | null = null;
  @property({ attribute: false }) item: GridItemView | null = null;
  /** Keyed by property: grid-auto-rows, row-gap, column-gap, order, and a track's size (grid-template-columns). */
  @property({ attribute: false }) fields: Record<string, FlexFieldSpec> = {};

  /** The parent's map in the larger view. */
  @state() private expanded = false;
  /** A placement past the parent's grid, waiting for "Place it anyway". */
  @state() private pending: {
    changes: GridChange[];
    group: GridChange[][];
    message: string;
    grow: { parent: GridChange[]; label: string } | null;
  } | null = null;
  /** The parent map's cell under the pointer (or focused): where the selection would go is drawn. */
  @state() private hover: { column: number; row: number } | null = null;

  override willUpdate(changed: Map<string, unknown>): void {
    // Another element, or none: what was asked about the last one is no longer the question.
    if (changed.has('item') && !this.item) {
      this.pending = null;
      this.hover = null;
      this.#collapse();
    }
  }

  override updated(): void {
    // showModal, not the open attribute: only the top layer gets out of the dock, which clips.
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>('dialog.modal');
    if (this.expanded && dialog && !dialog.open) dialog.showModal();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#collapse();
  }

  override render(): TemplateResult {
    const both = Boolean(this.container && this.item);
    return html`
      ${this.container ? this.#renderContainer(this.container, both) : nothing}
      ${this.item ? this.#renderItem(this.item, both) : nothing}
    `;
  }

  /* ---- The box ---------------------------------------------------------- */

  #renderContainer(view: GridContainerView, both: boolean): TemplateResult {
    const flow = (view.flow.value || view.flow.computed).toLowerCase();
    const dense = /\bdense\b/.test(flow);
    const along = /\bcolumn\b/.test(flow) ? 'column' : 'row';
    return html`<div class="half" data-half="container">
      ${both ? html`<p class="sub">${icon('grid', 11)} Its children</p>` : nothing}
      ${this.#map(view.columnSizes, view.rowSizes, null, {
        grow: {
          column: this.#addTrack('grid-template-columns', view.columns, view.columnSizes.length, true),
          row: this.#addTrack('grid-template-rows', view.rows, view.rowSizes.length, false),
        },
        select: (axis, index) => this.#selectTrack('self', axis, index),
      })}
      ${this.#renderTracks('grid-template-columns', 'Columns', view.columns, view.columnSizes.length, true)}
      ${this.#renderTracks('grid-template-rows', 'Rows', view.rows, view.rowSizes.length, false)}
      <div>
        <div class="lab">Height of rows made as needed <code>grid-auto-rows</code></div>
        ${this.#field('grid-auto-rows', 'length', view.autoRows, 'Height of rows made as needed')}
      </div>
      <div>
        <div class="lab">
          Children fill it
          ${view.flow.value ? this.#clear('grid-auto-flow', 'the flow') : nothing}
          <code>grid-auto-flow</code>
        </div>
        <div class="line">
          <div class="grow">${this.#segments('grid-auto-flow', 'Children fill it', FLOWS, along, Boolean(view.flow.value), (value) => [
            { property: 'grid-auto-flow', value: dense ? `${value} dense` : value },
          ])}</div>
          <label class="toggle" title="Later children fill holes left earlier (grid-auto-flow: dense)">
            <input
              type="checkbox"
              data-control="dense"
              .checked=${dense}
              @change=${(event: Event) => this.#emit('grid-change', [
                { property: 'grid-auto-flow', value: (event.target as HTMLInputElement).checked ? `${along} dense` : along },
              ])}
            />
            Fill holes
          </label>
        </div>
      </div>
      ${this.#pairSegments('justify-items', 'In each cell, across', view.justifyItems, CELL_ALIGN, true)}
      ${this.#pairSegments('align-items', 'In each cell, down', view.alignItems, [...CELL_ALIGN, { value: 'baseline', label: 'Text baseline' }], false)}
      <div>
        <!-- One label over both: a name and its property each over a half-width field wrapped. -->
        <div class="lab">Gap between rows, and between columns <code>gap</code></div>
        <div class="two">
          ${this.#field('row-gap', 'length', view.rowGap, 'Gap between rows')}
          ${this.#field('column-gap', 'length', view.columnGap, 'Gap between columns')}
        </div>
      </div>
    </div>`;
  }

  /**
   * One more track on a list the editor can count (not as many as fit, named lines, or a shorthand):
   * the last one's size again. From none, as many as the grid draws now plus one, so a first press
   * does not collapse it. Null where the list is not the editor's to grow.
   */
  #addTrack(property: string, part: FlexPart, drawn: number, columns: boolean): (() => void) | null {
    if (part.via) return null;
    const tracks = parseTracks(part.value);
    if (tracks.mode !== 'list') return null;
    const list = tracks.tracks;
    const size = list[list.length - 1] ?? (columns ? '1fr' : 'auto');
    const base = list.length ? list : Array.from({ length: Math.max(0, drawn) }, () => size);
    return () => this.#emit('grid-change', [{ property, value: composeTracks({ mode: 'list', tracks: [...base, size] }) }]);
  }

  /**
   * One track list: how many (a stepper) and each one's size, or for columns "as many as fit" at a
   * minimum width. Written whole, as repeat(n, size) when every track is one size.
   */
  #renderTracks(property: string, label: string, part: FlexPart, drawn: number, columns: boolean): TemplateResult {
    const tracks = parseTracks(part.value);
    const write = (next: Tracks): void => this.#emit('grid-change', [{ property, value: composeTracks(next) }]);
    const head = html`<div class="lab">
      ${label}
      ${part.value ? this.#clear(property, label.toLowerCase()) : nothing}
      <code>${property}</code>
    </div>`;
    if (part.via) {
      return html`<div data-tracks=${property}>
        ${head}
        <p class="hint">Written in <code>${part.via}</code>, with the rest of the grid: edit it in its row below.</p>
      </div>`;
    }
    if (tracks.mode === 'raw') {
      return html`<div data-tracks=${property}>
        ${head}
        <p class="hint">Written as <code>${tracks.text}</code>, which names its lines: edit it in its row below.</p>
      </div>`;
    }
    const fit = tracks.mode === 'fit';
    const list = tracks.mode === 'list' ? tracks.tracks : [];
    // Nothing declared: the tracks the grid makes on its own are what the stepper starts from.
    const count = fit ? 0 : list.length;
    const step = (by: number): void => {
      if (by < 0) write({ mode: 'list', tracks: list.slice(0, -1) });
      else this.#addTrack(property, part, drawn, columns)?.();
    };
    return html`<div data-tracks=${property}>
      ${head}
      <div class="line">
        ${columns
          ? html`<button type="button" class="chip" data-mode="count" aria-pressed=${String(!fit)}
              title="A set number of columns"
              @click=${() => fit && write({ mode: 'list', tracks: ['1fr', '1fr', '1fr'] })}>A number of them</button>
            <button type="button" class="chip" data-mode="fit" aria-pressed=${String(fit)}
              title="As many columns as fit, each at least as wide as the minimum: repeat(auto-fit, minmax(…, 1fr))"
              @click=${() => !fit && write({ mode: 'fit', fill: 'auto-fit', min: '200px', max: '1fr' })}>As many as fit</button>`
          : nothing}
        ${fit
          ? nothing
          : html`<span class="stepper" data-stepper=${property}>
              <button type="button" aria-label=${`One ${columns ? 'column' : 'row'} fewer`} ?disabled=${!count} @click=${() => step(-1)}>−</button>
              <output aria-label=${`${label} declared`}>${count}</output>
              <button type="button" aria-label=${`One more ${columns ? 'column' : 'row'}`} @click=${() => step(1)}>+</button>
            </span>`}
      </div>
      ${fit
        ? html`<div class="tracks">
            <div class="grow">
              <div class="lab">Each at least</div>
              ${this.#field('track-min', 'length', { value: (tracks as { min: string }).min, computed: '' }, 'Minimum column width', (value) => [
                { property, value: composeTracks({ ...(tracks as Extract<Tracks, { mode: 'fit' }>), min: value }) },
              ], property)}
            </div>
          </div>`
        : list.length
          ? html`<div class="tracks">
              ${list.map((size, at) => this.#field(`${property}:${at}`, 'length', { value: size, computed: '' }, `${label} ${at + 1} size`, (value) => [
                { property, value: composeTracks({ mode: 'list', tracks: list.map((one, index) => (index === at ? value || 'auto' : one)) }) },
              ], property))}
            </div>
            <p class="hint">${columns ? 'fr shares what is left: 1fr 2fr gives the second twice the first.' : 'auto is as tall as its content.'}</p>`
          : html`<p class="hint">${drawn
            ? `None declared: the grid makes ${drawn} as its children need them.`
            : 'None declared.'}</p>`}
    </div>`;
  }

  /* ---- The item --------------------------------------------------------- */

  #renderItem(view: GridItemView, both: boolean): TemplateResult {
    const columns = view.parentColumns.length;
    const placed = Boolean(view.columnText || view.rowText);
    const at = view.at;
    const col = view.column;
    // A cell picked keeps the spans the item has now; a full row stays full.
    const span = { column: col?.full ? Math.max(1, columns) : col?.span ?? at?.columnSpan ?? 1, row: view.row?.span ?? at?.rowSpan ?? 1 };
    const group = at ? view.group : [];
    /*
     * Where the item and the others selected go when the item goes to (column, row): all moved by
     * the same offset, so a column moved stays a column, each in its own row. Never before the
     * first line: the offset stops where the first of them would reach it. The item first.
     */
    const layout = (column: number, row: number): GridCell[] => {
      const from = at ?? { column, row, columnSpan: span.column, rowSpan: span.row };
      const all = [from, ...group];
      const byColumn = Math.max(column - from.column, -Math.min(...all.map((one) => one.column)));
      const byRow = Math.max(row - from.row, -Math.min(...all.map((one) => one.row)));
      return all.map((one, index) => ({
        column: index === 0 && col?.full ? 0 : one.column + byColumn,
        row: one.row + byRow,
        columnSpan: index ? one.columnSpan : span.column,
        rowSpan: index ? one.rowSpan : span.row,
      }));
    };
    const changesFor = (one: GridCell, full = false): GridChange[] => [
      { property: 'grid-column', value: full ? '1 / -1' : composePlacement({ start: one.column + 1, span: one.columnSpan, full: false }) },
      { property: 'grid-row', value: composePlacement({ start: one.row + 1, span: one.rowSpan, full: false }) },
    ];
    const place = (column: number, row: number): void => {
      const [me, ...rest] = layout(column, row);
      this.#place(changesFor(me!, Boolean(col?.full)), rest.map((one) => changesFor(one)));
    };
    const big = view.parentColumns.length > MAP_EXPAND || view.parentRows.length > MAP_EXPAND;
    return html`<div class="half" data-half="item">
      <p class="sub">${icon('moveOut', 11)} ${both ? 'Itself, in' : 'In'} its grid parent, <button
        class="parent"
        type="button"
        data-act="select-parent"
        title=${`Select ${view.parentLabel}`}
        @click=${() => this.dispatchEvent(new CustomEvent('select-parent', { bubbles: true, composed: true }))}
        @pointerenter=${() => this.dispatchEvent(new CustomEvent('hover-parent', { detail: { on: true }, bubbles: true, composed: true }))}
        @pointerleave=${() => this.dispatchEvent(new CustomEvent('hover-parent', { detail: { on: false }, bubbles: true, composed: true }))}
      >${view.parentLabel}</button></p>
      ${this.expanded ? nothing : this.#renderWarning()}
      <div>
        <div class="lab">
          ${group.length ? `Their cells: pick where it goes, ${group.length === 1 ? 'the other follows' : `the other ${group.length} follow`}` : 'Its cell: pick one on the map'}
          ${placed ? this.#clear('placement', 'its placement', [{ property: 'grid-column', value: '' }, { property: 'grid-row', value: '' }]) : nothing}
          ${big
            ? html`<button class="icon-btn" type="button" data-act="expand-map"
                title="Pick its cell on a larger map" aria-label="Pick its cell on a larger map"
                @click=${this.#expand}>${icon('expand', 10)}</button>`
            : nothing}
        </div>
        ${this.#cutMap(view, at, place, layout)}
        <p class="hint">${group.length
          ? `${plural(group.length + 1, 'element')} selected here: they move together, each keeping its place from the others.`
          : placed ? 'Placed where you said.' : 'Not placed: it takes the next free cell, in order.'}
          The bars over the columns and beside the rows select every element in one.</p>
      </div>
      ${this.expanded ? this.#renderLargeMap(view, place, layout) : nothing}
      ${this.#renderPlacement('grid-column', 'Column', view.column, view.columnText, columns, true)}
      ${this.#renderPlacement('grid-row', 'Row', view.row, view.rowText, view.parentRows.length, false)}
      ${this.#pairSegments('justify-self', 'In its cell, across', view.justifySelf, SELF_ALIGN, true)}
      ${this.#pairSegments('align-self', 'In its cell, down', view.alignSelf, SELF_ALIGN, false)}
      <div class="two">
        <div>
          <div class="lab">Order <code>order</code></div>
          ${this.#field('order', 'number', view.order, 'Order')}
        </div>
      </div>
    </div>`;
  }

  #selectTrack(of: 'self' | 'parent', axis: GridAxis, index: number): void {
    this.dispatchEvent(new CustomEvent('grid-select-track', { detail: { of, axis, index }, bubbles: true, composed: true }));
  }

  /** One axis of the item's placement: where it starts, and how many tracks it spans. */
  #renderPlacement(property: string, label: string, placement: GridPlacement | null, text: string, tracks: number, columns: boolean): TemplateResult {
    const head = html`<div class="lab">
      ${label}
      ${text ? this.#clear(property, `its ${label.toLowerCase()}`) : nothing}
      <code>${property}</code>
    </div>`;
    if (!placement) {
      return html`<div data-placement=${property}>
        ${head}
        <p class="hint">Placed by name, <code>${property}: ${text}</code>: edit it in its row below.</p>
      </div>`;
    }
    const write = (next: GridPlacement): void => this.#place([{ property, value: composePlacement(next) }]);
    const span = placement.full ? Math.max(1, tracks) : placement.span;
    return html`<div data-placement=${property}>
      ${head}
      <div class="line">
        <span class="lab" style="margin:0">From ${columns ? 'column' : 'row'}</span>
        <span style="width:84px">${this.#field(`${property}:start`, 'number', { value: placement.start === null || placement.full ? '' : String(placement.start), computed: '' }, `From ${columns ? 'column' : 'row'}`, (value) => {
          const start = Number.parseInt(value, 10);
          return [{ property, value: composePlacement({ start: Number.isFinite(start) && start > 0 ? start : null, span: placement.span, full: false }) }];
        }, '', 'auto')}</span>
        <span class="lab" style="margin:0">spanning</span>
        <span class="stepper" data-stepper=${property}>
          <button type="button" aria-label=${`Span one ${columns ? 'column' : 'row'} fewer`} ?disabled=${span <= 1 || placement.full}
            @click=${() => write({ ...placement, span: span - 1 })}>−</button>
          <output aria-label=${`${label} span`}>${span}</output>
          <button type="button" aria-label=${`Span one more ${columns ? 'column' : 'row'}`} ?disabled=${placement.full}
            @click=${() => write({ ...placement, span: span + 1 })}>+</button>
        </span>
        ${columns
          ? html`<button type="button" class="chip" data-act="full" aria-pressed=${String(placement.full)}
              title="From the first column line to the last: grid-column: 1 / -1"
              @click=${() => write(placement.full ? { start: null, span: 1, full: false } : { start: 1, span: 1, full: true })}>Full width</button>`
          : nothing}
      </div>
    </div>`;
  }

  /* ---- Shared pieces ---------------------------------------------------- */

  /**
   * The grid drawn as its tracks, columns in proportion, at most MAP_MAX each way inline (all of
   * them in the larger view). With a pick, every cell is a button that places the item there, one
   * more row and column past the grid are drawn to place it in a new one, the other children are
   * drawn under the cells, and the item over the cells it covers. With a select, a thin bar over
   * each column and beside each row selects every element in it.
   */
  #map(
    columns: number[],
    rows: number[],
    at: GridCell | null,
    options: {
      pick?: (column: number, row: number) => void;
      others?: GridCell[];
      large?: boolean;
      /** The box's own map: a strip past its last column and its last row that adds one. */
      grow?: { column: (() => void) | null; row: (() => void) | null };
      select?: (axis: GridAxis, index: number) => void;
      /** The other selected elements, drawn as selected. */
      selected?: GridCell[];
      /** Where the item and the selected go for a cell: drawn while that cell is hovered. */
      drop?: (column: number, row: number) => GridCell[];
    } = {},
  ): TemplateResult {
    const { pick, others = [], large = false, grow, select, selected = [], drop } = options;
    const cap = large ? Infinity : MAP_MAX;
    const cols = (columns.length ? columns : [1]).slice(0, cap);
    const rws = (rows.length ? rows : [1]).slice(0, cap);
    // One more track past the grid, on each axis that is drawn whole: past a cut there is no next one.
    const ghostColumn = (pick || grow?.column) && cols.length === Math.max(1, columns.length) ? 1 : 0;
    const ghostRow = (pick || grow?.row) && rws.length === Math.max(1, rows.length) ? 1 : 0;
    // The bars take the first row and column of the drawing: every track is one further along.
    const o = select ? 1 : 0;
    const bar = large ? 14 : 10;
    // A target's size at least, whatever the track's: 0px tracks are where an item is most often put.
    const min = large ? 44 : 18;
    const columnsTemplate = [
      ...(o ? [`${bar}px`] : []),
      ...cols.map((size) => `minmax(${min}px, ${Math.max(0.2, size)}fr)`),
      ...(ghostColumn ? [`${min}px`] : []),
    ].join(' ');
    const rowsTemplate = `${o ? `${bar}px ` : ''}repeat(${rws.length + ghostRow}, ${large ? 36 : 18}px)`;
    const cells: TemplateResult[] = [];
    // A track reads as selected when the selection covers it and nothing else in it is left out.
    const mine = [...(at ? [at] : []), ...selected];
    const covered = (list: GridCell[], axis: GridAxis, index: number): boolean => list.some((one) => axis === 'column'
      ? one.column <= index && index < one.column + one.columnSpan
      : one.row <= index && index < one.row + one.rowSpan);
    const whole = (axis: GridAxis, index: number): boolean => covered(mine, axis, index) && !covered(others, axis, index);
    if (select) {
      cols.forEach((_, column) => cells.push(html`<button type="button" class="head" data-select="column,${column}"
        aria-pressed=${String(whole('column', column))}
        style=${`grid-column:${column + 1 + o};grid-row:1`}
        aria-label=${`Select every element in column ${column + 1}`} title=${`Select every element in column ${column + 1}`}
        @click=${() => select('column', column)}></button>`));
      rws.forEach((_, row) => cells.push(html`<button type="button" class="head" data-select="row,${row}"
        aria-pressed=${String(whole('row', row))}
        style=${`grid-column:1;grid-row:${row + 1 + o}`}
        aria-label=${`Select every element in row ${row + 1}`} title=${`Select every element in row ${row + 1}`}
        @click=${() => select('row', row)}></button>`));
    }
    if (!pick) {
      for (let row = 0; row < rws.length; row++) {
        for (let column = 0; column < cols.length; column++) cells.push(html`<span class="cell" style=${`grid-column:${column + 1 + o};grid-row:${row + 1 + o}`}></span>`);
      }
      // One strip per axis, the whole track long: what it adds is a track, not a cell.
      if (ghostColumn) {
        cells.push(html`<button type="button" class="cell ghost" data-grow="column" style=${`grid-column:${cols.length + 1 + o};grid-row:${1 + o} / span ${rws.length}`}
          aria-label="Add a column" title="Add a column" @click=${() => grow!.column!()}>+</button>`);
      }
      if (ghostRow) {
        cells.push(html`<button type="button" class="cell ghost" data-grow="row" style=${`grid-column:${1 + o} / span ${cols.length};grid-row:${rws.length + 1 + o}`}
          aria-label="Add a row" title="Add a row" @click=${() => grow!.row!()}>+</button>`);
      }
    }
    for (let row = 0; pick && row < rws.length + ghostRow; row++) {
      for (let column = 0; column < cols.length + ghostColumn; column++) {
        const where = `grid-column:${column + 1 + o};grid-row:${row + 1 + o}`;
        const isGhost = column === cols.length || row === rws.length;
        const name = column === cols.length && row === rws.length
          ? `a new column and a new row (${column + 1}, ${row + 1})`
          : column === cols.length ? `a new column ${column + 1}, row ${row + 1}`
            : row === rws.length ? `column ${column + 1}, a new row ${row + 1}` : `column ${column + 1}, row ${row + 1}`;
        cells.push(html`<button type="button" class=${isGhost ? 'cell ghost' : 'cell'} style=${where} data-cell=${`${column},${row}`}
          aria-label=${`Place it in ${name}`} title=${`Place it in ${name}`}
          @pointerenter=${() => (this.hover = { column, row })}
          @focus=${() => (this.hover = { column, row })}
          @blur=${() => (this.hover = null)}
          @click=${() => pick(column, row)}>${isGhost ? '+' : nothing}</button>`);
      }
    }
    const area = (one: GridCell): string => {
      const columnSpan = Math.min(one.columnSpan, cols.length - one.column);
      const rowSpan = Math.min(one.rowSpan, rws.length - one.row);
      return `grid-column:${one.column + 1 + o} / span ${columnSpan};grid-row:${one.row + 1 + o} / span ${rowSpan}`;
    };
    const inside = (one: GridCell): boolean => one.column < cols.length && one.row < rws.length;
    const me = at && inside(at) ? html`<span class="me" data-me style=${area(at)}></span>` : nothing;
    const also = selected.filter(inside).map((one) => html`<span class="me also" data-also style=${area(one)}></span>`);
    // Up to the new track past the grid, which a drop can land in.
    const dropArea = (one: GridCell): string | null => {
      const columnsDrawn = cols.length + ghostColumn;
      const rowsDrawn = rws.length + ghostRow;
      if (one.column >= columnsDrawn || one.row >= rowsDrawn) return null;
      return `grid-column:${one.column + 1 + o} / span ${Math.min(one.columnSpan, columnsDrawn - one.column)};` +
        `grid-row:${one.row + 1 + o} / span ${Math.min(one.rowSpan, rowsDrawn - one.row)}`;
    };
    const drops = pick && drop && this.hover ? drop(this.hover.column, this.hover.row) : [];
    const dropped = drops.flatMap((one, index) => {
      const where = dropArea(one);
      return where ? [html`<span class=${index ? 'drop' : 'drop main'} data-drop=${index ? 'other' : 'main'} style=${where}></span>`] : [];
    });
    return html`<div class=${large ? 'map large' : 'map'} data-map=${pick ? (large ? 'large' : 'parent') : 'self'}
      aria-label=${pick ? 'Its parent grid' : 'This grid'}
      role=${pick || ghostColumn || ghostRow || select ? 'group' : 'img'}
      style=${`grid-template-columns:${columnsTemplate};grid-template-rows:${rowsTemplate}${large ? `;min-width:${(cols.length + ghostColumn) * (min + 4) + (o ? bar + 4 : 0)}px` : ''}`}
      @pointerleave=${() => (this.hover = null)}>
      ${others.filter(inside).map((one) => html`<span class="other" style=${area(one)}></span>`)}${cells}${also}${me}${dropped}
    </div>`;
  }

  /**
   * The inline map, and where it is cut short (more than MAP_MAX tracks), a button along the cut
   * edge, the bottom for rows and the right for columns, saying how many more there are and opening
   * the larger map. A note under the map said so before, and read as the whole grid being shown.
   */
  #cutMap(view: GridItemView, at: GridCell | null, place: (column: number, row: number) => void, layout: (column: number, row: number) => GridCell[]): TemplateResult {
    const moreColumns = Math.max(0, view.parentColumns.length - MAP_MAX);
    const moreRows = Math.max(0, view.parentRows.length - MAP_MAX);
    const map = this.#map(view.parentColumns, view.parentRows, at, {
      pick: place,
      others: view.others,
      selected: at ? view.group : [],
      drop: layout,
      select: (axis, index) => this.#selectTrack('parent', axis, index),
    });
    if (!moreColumns && !moreRows) return map;
    const edge = (axis: 'columns' | 'rows', more: number): TemplateResult => html`<button
      type="button"
      class=${`more ${axis}`}
      data-act=${`more-${axis}`}
      title=${`${plural(more, axis === 'columns' ? 'more column' : 'more row')}: pick its cell on the larger map`}
      aria-label=${`Show ${plural(more, axis === 'columns' ? 'more column' : 'more row')} on the larger map`}
      @click=${this.#expand}
    >${icon(axis === 'columns' ? 'chevronRight' : 'chevronDown', 10)}<span>${axis === 'columns' ? `+${more}` : `+${plural(more, 'row')}`}</span></button>`;
    return html`<div class="cut">
      ${map}
      ${moreColumns ? edge('columns', moreColumns) : nothing}
      ${moreRows ? edge('rows', moreRows) : nothing}
    </div>`;
  }

  /** The parent's map at a size where any cell can be aimed at, all its tracks, in a dialog. */
  #renderLargeMap(view: GridItemView, place: (column: number, row: number) => void, layout: (column: number, row: number) => GridCell[]): TemplateResult {
    const at = view.at;
    return html`<dialog
      class="modal"
      aria-label=${`Place ${view.label} in its grid`}
      @cancel=${(event: Event) => {
        event.preventDefault();
        this.#collapse();
      }}
      @close=${() => this.#collapse()}
    >
      <header>
        ${icon('grid', 13)}
        <span class="title">Place <code>${view.label}</code> in <code>${view.parentLabel}</code>,
          ${plural(view.parentColumns.length, 'column')} by ${plural(view.parentRows.length, 'row')}</span>
        <button class="icon-btn" type="button" data-act="close-map" title="Back to the panel" aria-label="Back to the panel"
          @click=${() => this.#collapse()}>${icon('close', 11)}</button>
      </header>
      <div class="body">
        ${this.#renderWarning()}
        ${this.#map(view.parentColumns, view.parentRows, at, {
          pick: place,
          others: view.others,
          selected: at ? view.group : [],
          drop: layout,
          large: true,
          select: (axis, index) => this.#selectTrack('parent', axis, index),
        })}
        <p class="hint">${at
          ? `Now in column ${at.column + 1}, row ${at.row + 1}${at.columnSpan > 1 || at.rowSpan > 1 ? `, spanning ${at.columnSpan} by ${at.rowSpan}` : ''}. `
          : ''}Pick a cell to move it there: it keeps its span. The shaded cells hold the other children; + adds a row or a column.</p>
      </div>
    </dialog>`;
  }

  #expand(): void {
    if (this.expanded) return;
    this.expanded = true;
    enterModal(this);
  }

  #collapse(): void {
    if (!this.expanded) return;
    const dialog = this.renderRoot?.querySelector<HTMLDialogElement>('dialog.modal');
    if (dialog?.open) dialog.close();
    this.expanded = false;
    exitModal(this);
  }

  /**
   * Place the item, or first ask: a placement ending past the parent's grid makes the browser add
   * columns (or rows, where the parent declares them), which every other row or column gets too.
   * That changes the whole grid for one item, so it waits for "Place it anyway".
   */
  #place(changes: GridChange[], group: GridChange[][] = []): void {
    const view = this.item;
    const past: string[] = [];
    // The tracks the parent would need, per list, for "Add a column": null once one cannot be grown.
    let grow: GridChange[] | null = [];
    const added: string[] = [];
    let pastColumns = false;
    for (const columns of [true, false]) {
      const property = columns ? 'grid-column' : 'grid-row';
      const limit = columns ? view?.explicitColumns ?? null : view?.explicitRows ?? null;
      if (!limit) continue;
      // The furthest the item, or any element moved with it, reaches on this axis.
      let far: { last: number; span: number } | null = null;
      for (const change of [changes, ...group].flat()) {
        if (change.property !== property) continue;
        const { start, end } = splitGridLine(change.value || 'auto');
        const placement = parsePlacement(start, end);
        if (!placement || placement.full || placement.start === null) continue;
        const last = placement.start + placement.span - 1;
        if (!far || last > far.last) far = { last, span: placement.span };
      }
      if (!far || far.last <= limit) continue;
      const last = far.last;
      const what = columns ? 'column' : 'row';
      if (columns) pastColumns = true;
      const part = columns ? view!.parentTracks.columns : view!.parentTracks.rows;
      const tracks = part.via ? null : parseTracks(part.value);
      if (grow && tracks?.mode === 'list') {
        const size = tracks.tracks[tracks.tracks.length - 1] ?? (columns ? '1fr' : 'auto');
        const next = tracks.tracks.length ? [...tracks.tracks] : Array.from({ length: limit }, () => size);
        while (next.length < last) next.push(size);
        grow.push({ property: `grid-template-${what}s`, value: composeTracks({ mode: 'list', tracks: next }) });
        added.push(plural(last - limit, what));
      } else grow = null;
      const who = group.length ? 'They' : 'It';
      past.push(far.span > 1 || group.length
        ? `${who} would ${far.span > 1 ? 'span' : 'reach'} to ${what} ${last}, past the ${limit} ${what}s ${view!.parentLabel} ${columns ? 'has' : 'declares'}.`
        : `${what === 'column' ? 'Column' : 'Row'} ${last} is past the ${limit} ${what}s ${view!.parentLabel} ${columns ? 'has' : 'declares'}.`);
    }
    if (!past.length) {
      this.pending = null;
      this.#emitPlace(changes, group);
      return;
    }
    // What was being typed (a start line) previews on the page: it goes back until confirmed.
    this.dispatchEvent(new CustomEvent('grid-revert', { bubbles: true, composed: true }));
    this.pending = {
      changes,
      group,
      grow: grow?.length ? { parent: grow, label: `Add ${added.join(' and ')} to ${view!.parentLabel}` } : null,
      message: `${past.join(' ')} The grid adds tracks to fit ${group.length ? 'them' : 'it'}, and every other ${pastColumns ? 'row gets the new columns' : 'column gets the new rows'}, which changes the layout of all its children.`,
    };
  }

  /** A placement: the item's changes, and one list per other selected element moved with it. */
  #emitPlace(changes: GridChange[], group: GridChange[][]): void {
    this.dispatchEvent(new CustomEvent('grid-change', { detail: { changes, group }, bubbles: true, composed: true }));
  }

  #renderWarning(): TemplateResult | typeof nothing {
    const pending = this.pending;
    if (!pending) return nothing;
    return html`<div class="warn" role="alert" data-warning="past-grid">
      <span class="msg">${icon('alert', 12)}<span>${pending.message}</span></span>
      <span class="acts">
        ${pending.grow
          ? html`<button type="button" class="go" data-act="add-tracks"
              title="Declare the new tracks on the parent, then place it in them: one step"
              @click=${() => {
                this.pending = null;
                this.dispatchEvent(new CustomEvent('grid-grow', {
                  detail: { parent: pending.grow!.parent, changes: pending.changes, group: pending.group, label: pending.grow!.label },
                  bubbles: true,
                  composed: true,
                }));
              }}>${pending.grow.label}</button>`
          : nothing}
        <button type="button" class=${pending.grow ? '' : 'go'} data-act="place-anyway" @click=${() => {
          this.pending = null;
          this.#emitPlace(pending.changes, pending.group);
        }}>Place ${pending.group.length ? 'them' : 'it'} anyway</button>
        <button type="button" data-act="cancel-place" @click=${() => {
          this.pending = null;
        }}>Cancel</button>
      </span>
    </div>`;
  }

  /** An alignment as pictures, the part of a pair it is (the panel writes the pair's shorthand). */
  #pairSegments(property: string, label: string, part: FlexPart, choices: Choice[], turned: boolean): TemplateResult {
    const fallback = property.endsWith('-self') ? 'auto' : 'stretch';
    const current = drawnAs(part.value || part.computed, fallback);
    return html`<div>
      <div class="lab">
        ${label}
        ${part.value ? this.#clear(property, label.toLowerCase()) : nothing}
        <code>${property}</code>
      </div>
      ${this.#segments(property, label, choices.map((one) => ({ ...one, turned })), current, Boolean(part.value), (value) => [{ property, value }])}
    </div>`;
  }

  #segments(control: string, label: string, choices: Choice[], current: string, declared: boolean, changes: (value: string) => GridChange[]): TemplateResult {
    const turned = choices.some((one) => one.turned);
    return html`<div class=${`seg${declared ? ' set' : ''}${turned ? ' turned' : ''}`} role="group" aria-label=${label} data-control=${control}>
      ${choices.map((one) => {
      const pic = ALIGN_PIC[PIC_OF[one.value] ?? ''];
      return html`<button
          type="button"
          data-value=${one.value}
          aria-pressed=${String(current === one.value)}
          title=${`${one.value === 'auto' ? 'As the grid aligns its cells' : one.label} (${control}: ${one.value})`}
          aria-label=${pic ? one.label : nothing}
          @click=${() => this.#emit('grid-change', changes(one.value))}
        >${pic ? svg`<svg viewBox="0 0 24 24" aria-hidden="true"><g>${pic}</g></svg>` : one.label}</button>`;
    })}
    </div>`;
  }

  #clear(id: string, what: string, changes: GridChange[] = [{ property: id, value: '' }]): TemplateResult {
    return html`<button
      class="icon-btn"
      type="button"
      data-clear=${id}
      title=${`Remove ${what}`}
      aria-label=${`Remove ${what}`}
      @click=${() => this.#emit('grid-change', changes)}
    >${icon('close', 9)}</button>`;
  }

  /**
   * A field. Its own property by default; `changes` turns what is typed into what is written (a
   * track's size into the whole track list), and `specOf` names whose suggestions it offers.
   */
  #field(
    id: string,
    kind: ValueKind,
    part: FlexPart,
    label: string,
    changes: (value: string) => GridChange[] = (value) => [{ property: id, value }],
    specOf = id,
    placeholder = part.computed,
  ): TemplateResult {
    return html`<heo-value-field
      data-property=${id}
      field-label=${label}
      .value=${part.value}
      .kind=${kind}
      .property=${specOf.includes(':') ? '' : specOf}
      .computed=${part.computed}
      .suggestions=${this.fields[specOf]?.suggestions ?? []}
      placeholder=${placeholder}
      @value-input=${(event: CustomEvent<{ value: string }>) => this.#emit('grid-input', changes(event.detail.value))}
      @value-change=${(event: CustomEvent<{ value: string }>) => {
        const next = changes(event.detail.value);
        // A placement typed goes through the same question as one picked on the map.
        if (next.some((one) => one.property === 'grid-column' || one.property === 'grid-row')) this.#place(next);
        else this.#emit('grid-change', next);
      }}
      @value-revert=${() => this.dispatchEvent(new CustomEvent('grid-revert', { bubbles: true, composed: true }))}
    ></heo-value-field>`;
  }

  #emit(type: 'grid-input' | 'grid-change', changes: GridChange[]): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { changes }, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heo-grid-editor': HeoGridEditor;
  }
}
