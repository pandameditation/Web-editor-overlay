import { css, html, nothing, type TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { INSERTED_ATTR, SOURCE_ATTR } from '../../core/constants.js';
import {
  ancestors,
  isVisible,
  queryDeep,
  selectableChildren,
  sourceRefOf,
} from '../../core/dom.js';
import { shallowArrayEquals, StoreController } from '../../core/store.js';
import { HeoElement } from '../context.js';
import { icon } from '../icons.js';
import { baseStyles } from '../theme.js';
import { modLabel } from '../chrome/toolbar.js';
import '../controls/search-field.js';

interface Row {
  el: HTMLElement;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

/** Expansion survives selection changes and panel switches. */
const expanded = new Set<HTMLElement>();

/**
 * The DOM tree.
 *
 * A real expandable tree rather than a fixed window around the selection, so the
 * page structure can be read as a whole. Three things make it usable on a real
 * page: the path to the selection expands and scrolls itself into view, shadow
 * roots and slots are traversed as the flattened tree the user actually sees, and
 * a filter turns it into a flat search result when you know what you are looking
 * for but not where it is.
 *
 * The arrow keys walk the selection here as they do on the page, the pad at the bottom says
 * which does what. The page's keymap leaves every key typed in the overlay to the overlay's own
 * controls, so with focus on a row (a click on one puts it there) the arrows did nothing at all
 * and the pad's promise held only once focus went back to the page. This panel handles them
 * itself, and focus follows the selection to its row so the next press carries on from there.
 */
@customElement('heo-tree-panel')
export class HeoTreePanel extends HeoElement {
  static override styles = [
    baseStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }

      /* The same band as the other panels' search: 10px by 12px, ruled off below. */
      .filter {
        padding: 10px 12px;
        border-bottom: 1px solid var(--heo-line);
      }

      .crumbs {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 7px 12px;
        border-bottom: 1px solid var(--heo-line);
        overflow-x: auto;
        scrollbar-width: none;
      }
      .crumbs::-webkit-scrollbar {
        display: none;
      }
      .crumb {
        flex: 0 0 auto;
        height: 21px;
        padding: 0 6px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        /* Dim, not faint: faint read 2.5:1 on the glass over a white page. */
        color: var(--heo-text-dim);
        font-family: var(--heo-mono);
        font-size: 10.5px;
        cursor: pointer;
      }
      .crumb:hover {
        background: var(--heo-hover);
        color: var(--heo-text);
      }
      .crumb.current {
        background: var(--heo-accent-soft);
        color: var(--heo-text);
      }
      .sepc {
        flex: 0 0 auto;
        color: var(--heo-text-faint);
        font-size: 9px;
      }

      .list {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 5px 6px 10px;
      }

      .row {
        display: flex;
        align-items: center;
        gap: 4px;
        width: 100%;
        height: 24px;
        padding: 0 5px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--heo-text-dim);
        font-family: var(--heo-mono);
        font-size: 11px;
        text-align: left;
        white-space: nowrap;
        cursor: pointer;
      }
      .row:hover {
        background: var(--heo-hover);
        color: var(--heo-text);
      }
      .row[aria-selected='true'] {
        background: var(--heo-accent-soft);
        box-shadow: inset 0 0 0 1px var(--heo-accent-line);
        color: var(--heo-text);
      }
      /* Lifted with the row on hover and selection: dim on the selected row's accent tint read
         4.9:1 on the glass over a white page. Still a step below the tag name. */
      .row:hover .text,
      .row[aria-selected='true'] .text {
        color: color-mix(in oklab, var(--heo-text) 50%, var(--heo-text-dim));
      }
      .row.hidden {
        opacity: 0.45;
      }

      .twisty {
        display: grid;
        place-items: center;
        width: 15px;
        height: 15px;
        flex: 0 0 auto;
        border: 0;
        border-radius: 3px;
        background: transparent;
        color: var(--heo-text-faint);
        cursor: pointer;
        padding: 0;
      }
      .twisty:hover {
        background: var(--heo-line-strong);
        color: var(--heo-text);
      }
      .twisty.leaf {
        cursor: default;
        opacity: 0;
      }

      .tag {
        color: oklch(76% 0.14 20);
      }
      :host-context([data-theme='light']) .tag {
        color: oklch(50% 0.17 20);
      }
      .id {
        color: oklch(80% 0.12 250);
      }
      .cls {
        color: var(--heo-text-faint);
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .text {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        /* Dim at full opacity: faint at 75% opacity read 2.0:1 on the glass over a white page. */
        color: var(--heo-text-dim);
        font-family: var(--heo-font);
        font-size: 10.5px;
        text-overflow: ellipsis;
      }
      .marks {
        display: flex;
        gap: 3px;
        flex: 0 0 auto;
      }
      .mark {
        display: grid;
        place-items: center;
        width: 14px;
        height: 14px;
        border-radius: 3px;
        color: var(--heo-text-faint);
      }
      .mark.cmp {
        color: var(--heo-accent);
      }
      .mark.new {
        color: var(--heo-success);
      }

      .pad {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 5px;
        padding: 9px 12px;
        border-top: 1px solid var(--heo-line);
      }
      .pad .btn {
        justify-content: flex-start;
      }
      .pad kbd {
        margin-left: auto;
        padding: 1px 4px;
        border: 1px solid var(--heo-line);
        border-radius: 4px;
        color: var(--heo-text-faint);
        font-family: var(--heo-mono);
        font-size: 9.5px;
      }
      .keys {
        padding: 0 12px 10px;
        color: var(--heo-text-faint);
        font-size: 10px;
        line-height: 1.6;
      }
    `,
  ];

  protected state = new StoreController(
    this,
    this.editor.store,
    // The set as well as the primary: a Ctrl+click that adds a member changes neither of the others.
    (s) => [s.selected, s.selection, s.revision, s.geometry] as const,
    shallowArrayEquals,
  );

  @state() private query = '';
  @state() private version = 0;

  /** The rows as last drawn, in order: the list a Shift+click range is taken from. */
  #rows: Row[] = [];

  /**
   * Where a Shift+click range starts: the row last clicked without Shift. Used only while it is
   * still selected; after a click on the page, or a removal, the range starts from the primary.
   */
  #anchor: HTMLElement | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
  }

  override updated(): void {
    this.#scrollSelectionIntoView();
  }

  /**
   * The arrows, from anywhere in the panel but its filter field (where they move the caret):
   * the same moves as on the page. Up and down go to the previous and next element, left to the
   * parent and right back down the way it came; Alt with up or down walks to the parent or the
   * first child; Shift moves the element itself. While filtering, up and down step through the
   * results instead, the one list there is.
   */
  #onKeydown = (event: KeyboardEvent): void => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    if (event.metaKey || event.ctrlKey || event.defaultPrevented) return;
    const from = event.composedPath()[0];
    if (from instanceof HTMLInputElement || from instanceof HTMLTextAreaElement) return;
    const engine = this.editor;
    if (!engine.selected && !this.query.trim()) return;
    const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    if (this.query.trim()) {
      if (!vertical || event.shiftKey || event.altKey) return;
      const results = this.#searchRows().map((row) => row.el);
      if (!results.length) return;
      const at = engine.selected ? results.indexOf(engine.selected) : -1;
      const next = event.key === 'ArrowDown'
        ? results[Math.min(results.length - 1, at + 1)]
        : results[Math.max(0, at === -1 ? 0 : at - 1)];
      event.preventDefault();
      event.stopPropagation();
      if (next) engine.select(next);
      this.#focusSelectedRow();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    engine.collapseSelection();
    switch (event.key) {
      case 'ArrowUp':
        if (event.shiftKey) engine.move('up');
        else if (event.altKey) engine.navigate('parent');
        else engine.navigate('previous');
        break;
      case 'ArrowDown':
        if (event.shiftKey) engine.move('down');
        else if (event.altKey) engine.navigate('child');
        else engine.navigate('next');
        break;
      case 'ArrowLeft':
        if (event.shiftKey) engine.move('out');
        else engine.navigate('parent', { trail: true });
        break;
      case 'ArrowRight':
        if (event.shiftKey) engine.move('in');
        else engine.navigate('child', { trail: true });
        break;
    }
    // Focus was on a row: it moves to the newly selected one. A pad button keeps it.
    if (from instanceof HTMLElement && from.classList.contains('row')) this.#focusSelectedRow();
  };

  /** Once the new selection is drawn, focus its row, so the next arrow starts from there. */
  #focusSelectedRow(): void {
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLElement>('.row[data-primary]')?.focus({ preventScroll: true }));
  }

  override render(): TemplateResult {
    const selected = this.editor.selected;
    const rows = this.query.trim() ? this.#searchRows() : this.#treeRows(selected);
    this.#rows = rows;
    const members = new Set(this.editor.selection);

    return html`
      <div class="filter">
        <!--
          The shared search field, as in the Styles, Elements, Library and Tokens panels: this bar
          was the last hand-rolled one, a bare input with no ring, so it read as a different kind
          of control. Filter mode with no action: the results are the tree, and there is nothing to
          create from here. Escape and the clear button come with the field.
        -->
        <heo-search-field
          label="Filter elements"
          placeholder="Filter by tag, #id or .class"
          .value=${this.query}
          @search-input=${(event: CustomEvent<{ value: string }>) => {
        this.query = event.detail.value;
      }}
        ></heo-search-field>
      </div>

      ${selected && !this.query ? this.#renderCrumbs(selected) : nothing}

      <div class="list" role="tree" aria-multiselectable="true">
        ${rows.length === 0
        ? html`<div class="empty">
              ${this.query ? `Nothing matches “${this.query}”.` : 'This page has no editable elements.'}
            </div>`
        : repeat(
          rows,
          (row) => row.el,
          (row) => this.#renderRow(row, selected, members),
        )}
      </div>

      ${this.#renderPad()}
    `;
  }

  /* ---------------------------------------------------------------------- */

  #treeRows(selected: HTMLElement | null): Row[] {
    // Auto-expand the path to the selection so it is always reachable.
    if (selected) {
      for (const ancestor of ancestors(selected)) expanded.add(ancestor);
      expanded.add(document.body);
    }

    const rows: Row[] = [];
    const walk = (el: HTMLElement, depth: number): void => {
      const children = selectableChildren(el);
      const isOpen = expanded.has(el);
      rows.push({ el, depth, hasChildren: children.length > 0, expanded: isOpen });
      if (!isOpen) return;
      for (const child of children) walk(child, depth + 1);
    };

    for (const child of selectableChildren(document.body)) walk(child, 0);
    return rows;
  }

  #searchRows(): Row[] {
    const needle = this.query.trim().toLowerCase();
    const selector = needle.startsWith('#') || needle.startsWith('.') ? needle : '*';
    let candidates: HTMLElement[] = [];
    try {
      candidates = queryDeep(selector, document.body);
    } catch {
      candidates = queryDeep('*', document.body);
    }
    const matches =
      selector === '*'
        ? candidates.filter((el) => describe(el).toLowerCase().includes(needle))
        : candidates;
    return matches.slice(0, 300).map((el) => ({ el, depth: 0, hasChildren: false, expanded: false }));
  }

  #renderCrumbs(selected: HTMLElement): TemplateResult {
    const chain = [...ancestors(selected)].reverse();
    return html`<div class="crumbs" aria-label="Ancestors">
      ${chain.map(
      (el) => html`<button
          class="crumb"
          type="button"
          title="Select this ancestor"
          @pointerenter=${() => this.editor.hover(el)}
          @pointerleave=${() => this.editor.hover(null)}
          @click=${() => this.editor.select(el)}
        >
          ${el.tagName.toLowerCase()}
        </button>
        <span class="sepc">${icon('chevronRight', 9)}</span>`,
    )}
      <button class="crumb current" type="button" disabled>
        ${selected.tagName.toLowerCase()}
      </button>
    </div>`;
  }

  /**
   * The standard list gestures: a plain click selects the row alone, Ctrl+click (Cmd+click on a
   * Mac) adds it to the selection or takes it out, Shift+click selects every row from the anchor
   * to this one, and Ctrl+Shift+click adds that range to what is already selected. Ranges follow
   * the rows as drawn, so a collapsed branch contributes its own row and none of its children.
   */
  #onRowClick(event: MouseEvent, el: HTMLElement): void {
    const engine = this.editor;
    const additive = event.metaKey || event.ctrlKey;
    if (!event.shiftKey) {
      this.#anchor = el;
      if (additive) engine.toggleSelection(el);
      else engine.select(el);
      return;
    }
    const current = engine.selection;
    const anchor = this.#anchor && current.includes(this.#anchor) ? this.#anchor : engine.selected;
    const order = this.#rows.map((row) => row.el);
    const from = anchor ? order.indexOf(anchor) : -1;
    const to = order.indexOf(el);
    if (from === -1 || to === -1) {
      // Nothing to range from: the click starts the selection, as a plain one would.
      this.#anchor = el;
      engine.select(el);
      return;
    }
    const range = order.slice(Math.min(from, to), Math.max(from, to) + 1);
    // The primary is what the panels show; a range drawn from it should not change their subject.
    const primary = engine.selected && (additive ? true : range.includes(engine.selected)) ? engine.selected : anchor;
    engine.selectMany(additive ? [...current, ...range] : range, primary);
  }

  /**
   * Right-click on a selected row opens the element menu, the one the thumb on the page opens:
   * for that element alone, or for the whole group when several are selected, whichever member's
   * row it was. It opens at the pointer, as a context menu does, since beside the element's thumb
   * may be far from the row. The menu key and Shift+F10 arrive here too, with no pointer position,
   * so those open it under the row.
   *
   * A row that is not selected keeps the browser's own menu: the request was for the selection's
   * actions, and selecting on a right-click would change the panels' subject as a side effect.
   */
  #onRowContextMenu(event: MouseEvent, el: HTMLElement): void {
    const engine = this.editor;
    if (!engine.selection.includes(el) && engine.selected !== el) return;
    event.preventDefault();
    event.stopPropagation();
    const fromKeyboard = event.button !== 2 && event.clientX === 0 && event.clientY === 0;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const point = fromKeyboard
      ? { x: box.left + 24, y: box.bottom }
      : { x: event.clientX, y: event.clientY };
    engine.setQuickMenu(true, el, point);
  }

  #renderRow(row: Row, selected: HTMLElement | null, members: ReadonlySet<HTMLElement>): TemplateResult {
    const el = row.el;
    const tag = el.tagName.toLowerCase();
    const isComponent = tag.includes('-');
    const isNew = el.hasAttribute(INSERTED_ATTR);
    const hasSource = el.hasAttribute(SOURCE_ATTR);
    const classes = Array.from(el.classList)
      .filter((name) => !name.startsWith('heo-'))
      .slice(0, 2);
    const preview = directTextPreview(el);
    const hidden = !isVisible(el);

    return html`<button
      class=${`row${hidden ? ' hidden' : ''}`}
      type="button"
      role="treeitem"
      aria-selected=${members.has(el) || el === selected}
      ?data-primary=${el === selected}
      aria-expanded=${row.hasChildren ? row.expanded : nothing}
      style=${`padding-left:${5 + row.depth * 13}px`}
      title=${hidden ? `${describe(el)} — not visible` : describe(el)}
      @pointerenter=${() => this.editor.hover(el)}
      @pointerleave=${() => this.editor.hover(null)}
      @click=${(event: MouseEvent) => this.#onRowClick(event, el)}
      @contextmenu=${(event: MouseEvent) => this.#onRowContextMenu(event, el)}
      @dblclick=${() => {
        // Expand as well as edit. A double click on a row that has children is
        // just as likely to mean "show me what is in here" as "let me retype the
        // label", and doing both costs nothing: the twisty state is independent
        // of whether a text edit started.
        this.editor.select(el);
        if (row.hasChildren && !row.expanded) this.#toggle(el);
        this.editor.beginTextEdit(el);
      }}
    >
      <span
        class=${`twisty${row.hasChildren ? '' : ' leaf'}`}
        role="presentation"
        @click=${(event: Event) => {
        if (!row.hasChildren) return;
        event.stopPropagation();
        this.#toggle(el);
      }}
      >
        ${icon(row.expanded ? 'chevronDown' : 'chevronRight', 10)}
      </span>
      <span class="tag">${tag}</span>
      ${el.id ? html`<span class="id">#${el.id}</span>` : nothing}
      ${classes.length ? html`<span class="cls">.${classes.join('.')}</span>` : nothing}
      ${preview ? html`<span class="text">${preview}</span>` : html`<span class="text"></span>`}
      <span class="marks">
        ${isComponent
        ? html`<span class="mark cmp" title="Custom element">${icon('component', 11)}</span>`
        : nothing}
        ${isNew
        ? html`<span class="mark new" title="Added in this session">${icon('plus', 11)}</span>`
        : nothing}
        ${hasSource
        ? html`<span class="mark" title=${`Source: ${formatSource(el)}`}>${icon('code', 11)}</span>`
        : nothing}
      </span>
    </button>`;
  }

  #renderPad(): TemplateResult {
    const has = Boolean(this.editor.selected);
    return html`
      <div class="pad">
        <button
          class="btn sm"
          type="button"
          ?disabled=${!has}
          @click=${() => this.editor.navigate('parent', { trail: true })}
        >
          ${icon('arrowUp', 12)} Parent <kbd>←</kbd>
        </button>
        <button
          class="btn sm"
          type="button"
          ?disabled=${!has}
          @click=${() => this.editor.navigate('child', { trail: true })}
        >
          ${icon('arrowDown', 12)} Child <kbd>→</kbd>
        </button>
        <button
          class="btn sm"
          type="button"
          ?disabled=${!has}
          @click=${() => this.editor.navigate('previous')}
        >
          ${icon('chevronUp', 12)} Previous <kbd>↑</kbd>
        </button>
        <button
          class="btn sm"
          type="button"
          ?disabled=${!has}
          @click=${() => this.editor.navigate('next')}
        >
          ${icon('chevronDown', 12)} Next <kbd>↓</kbd>
        </button>
      </div>
      <div class="keys">
        ${modLabel()}+click adds to the selection · Shift+click selects a range · Shift + arrows
        moves the element · Enter edits text · ${modLabel()}+D duplicates · Delete
        removes · Alt+↑ selects the parent
      </div>
    `;
  }

  #toggle(el: HTMLElement): void {
    if (expanded.has(el)) expanded.delete(el);
    else expanded.add(el);
    this.version += 1;
  }

  /** Keep the selected row visible without yanking the panel on every keystroke. */
  #scrollSelectionIntoView(): void {
    const row = this.renderRoot.querySelector('.row[data-primary]');
    if (!(row instanceof HTMLElement)) return;
    const list = this.renderRoot.querySelector('.list');
    if (!(list instanceof HTMLElement)) return;
    const rowBox = row.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    if (rowBox.top >= listBox.top && rowBox.bottom <= listBox.bottom) return;
    row.scrollIntoView({ block: 'nearest' });
  }
}

function describe(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id}` : '';
  const classes = Array.from(el.classList)
    .filter((name) => !name.startsWith('heo-'))
    .map((name) => `.${name}`)
    .join('');
  return `${tag}${id}${classes}`;
}

function directTextPreview(el: HTMLElement): string {
  let text = '';
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue ?? '';
  }
  const trimmed = text.replace(/\s+/g, ' ').trim();
  return trimmed.length > 42 ? `${trimmed.slice(0, 41)}…` : trimmed;
}

function formatSource(el: HTMLElement): string {
  const ref = sourceRefOf(el);
  return ref ? `${ref.file}:${ref.line}:${ref.column}` : '';
}

declare global {
  interface HTMLElementTagNameMap {
    'heo-tree-panel': HeoTreePanel;
  }
}
