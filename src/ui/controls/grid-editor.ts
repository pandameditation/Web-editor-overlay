import { css, html, LitElement, nothing, svg, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { composePlacement, composeTracks, parseTracks, type GridPlacement, type Tracks } from '../../core/grid.js';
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
  parentLabel: string;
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
 * grid-revert when typing is cancelled.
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
      /* The map: the grid drawn as its tracks, in proportion. */
      .map {
        display: grid;
        gap: 3px;
        height: 64px;
        padding: 4px;
        border: 1px dashed var(--heo-line-strong);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
      }
      .map .cell {
        min-width: 0;
        min-height: 0;
        padding: 0;
        border: 0;
        border-radius: 3px;
        background: color-mix(in oklab, var(--heo-text) 16%, transparent);
      }
      .map button.cell {
        cursor: pointer;
      }
      .map button.cell:hover {
        background: color-mix(in oklab, var(--heo-accent) 30%, transparent);
      }
      .map .me {
        z-index: 1;
        border-radius: 3px;
        background: var(--heo-accent);
        box-shadow: 0 0 0 1px var(--heo-accent-line);
        pointer-events: none;
      }
    `,
  ];

  @property({ attribute: false }) container: GridContainerView | null = null;
  @property({ attribute: false }) item: GridItemView | null = null;
  /** Keyed by property: grid-auto-rows, row-gap, column-gap, order, and a track's size (grid-template-columns). */
  @property({ attribute: false }) fields: Record<string, FlexFieldSpec> = {};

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
      ${this.#map(view.columnSizes, view.rowSizes, null)}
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
      if (by < 0) {
        write({ mode: 'list', tracks: list.slice(0, -1) });
        return;
      }
      const size = list[list.length - 1] ?? (columns ? '1fr' : 'auto');
      // From none, as many as there are now plus one, so a first press does not collapse the grid.
      const base = list.length ? list : Array.from({ length: Math.max(0, drawn) }, () => size);
      write({ mode: 'list', tracks: [...base, size] });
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
    // A cell picked keeps the spans the item has now; a full row stays full.
    const place = (column: number, row: number): void => {
      const col = view.column;
      this.#emit('grid-change', [
        { property: 'grid-column', value: col?.full ? '1 / -1' : composePlacement({ start: column + 1, span: col?.span ?? at?.columnSpan ?? 1, full: false }) },
        { property: 'grid-row', value: composePlacement({ start: row + 1, span: view.row?.span ?? at?.rowSpan ?? 1, full: false }) },
      ]);
    };
    return html`<div class="half" data-half="item">
      <p class="sub">${icon('moveOut', 11)} ${both ? 'Itself, in' : 'In'} its grid parent, <b>${view.parentLabel}</b></p>
      <div>
        <div class="lab">
          Its cell: pick one on the map
          ${placed ? this.#clear('placement', 'its placement', [{ property: 'grid-column', value: '' }, { property: 'grid-row', value: '' }]) : nothing}
        </div>
        ${this.#map(view.parentColumns, view.parentRows, at, place)}
        <p class="hint">${placed ? 'Placed where you said.' : 'Not placed: it takes the next free cell, in order.'}</p>
      </div>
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
    const write = (next: GridPlacement): void => this.#emit('grid-change', [{ property, value: composePlacement(next) }]);
    const span = placement.full ? Math.max(1, tracks) : placement.span;
    return html`<div data-placement=${property}>
      ${head}
      <div class="line">
        <span class="lab" style="margin:0">From line</span>
        <span style="width:64px">${this.#field(`${property}:start`, 'number', { value: placement.start === null || placement.full ? '' : String(placement.start), computed: '' }, `${label} start line`, (value) => {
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
   * The grid drawn as its tracks, in proportion, at most MAP_MAX each way. With `pick`, every cell
   * is a button that places the item there, and the item is drawn over the cells it covers.
   */
  #map(columns: number[], rows: number[], at: GridCell | null, pick?: (column: number, row: number) => void): TemplateResult {
    const cols = (columns.length ? columns : [1]).slice(0, MAP_MAX);
    const rws = (rows.length ? rows : [1]).slice(0, MAP_MAX);
    const fr = (sizes: number[]): string => sizes.map((size) => `${Math.max(0.2, size)}fr`).join(' ');
    const cells: TemplateResult[] = [];
    for (let row = 0; row < rws.length; row++) {
      for (let column = 0; column < cols.length; column++) {
        const where = `grid-column:${column + 1};grid-row:${row + 1}`;
        cells.push(pick
          ? html`<button type="button" class="cell" style=${where} data-cell=${`${column},${row}`}
              aria-label=${`Place it in column ${column + 1}, row ${row + 1}`} title=${`Column ${column + 1}, row ${row + 1}`}
              @click=${() => pick(column, row)}></button>`
          : html`<span class="cell" style=${where}></span>`);
      }
    }
    const me = at && at.column < cols.length && at.row < rws.length
      ? html`<span class="me" data-me style=${`grid-column:${at.column + 1} / span ${Math.min(at.columnSpan, cols.length - at.column)};grid-row:${at.row + 1} / span ${Math.min(at.rowSpan, rws.length - at.row)}`}></span>`
      : nothing;
    return html`<div class="map" data-map=${pick ? 'parent' : 'self'} aria-label=${pick ? 'Its parent grid' : 'This grid'}
      role=${pick ? 'group' : 'img'}
      style=${`grid-template-columns:${fr(cols)};grid-template-rows:${fr(rws)}`}>${cells}${me}</div>`;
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
      @value-change=${(event: CustomEvent<{ value: string }>) => this.#emit('grid-change', changes(event.detail.value))}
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
