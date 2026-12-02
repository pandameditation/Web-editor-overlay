import { css, html, LitElement, nothing, svg, type SVGTemplateResult, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { icon } from '../icons.js';
import { baseStyles } from '../theme.js';
import type { ValueKind, ValueSuggestion } from './value-field.js';
import './value-field.js';

/** One part as the editor shows it: what this element declares for it, and what it gets. */
export interface FlexPart {
  /** Declared for the element under the condition, directly or through its shorthand; '' when not. */
  value: string;
  /** What the browser uses, set or not. */
  computed: string;
  /** Declared through this shorthand, which the editor does not take apart (grid-template). */
  via?: string;
}

/** The container's parts: what `display: flex` arranges the children by. */
export interface FlexContainerView {
  direction: FlexPart;
  wrap: FlexPart;
  justify: FlexPart;
  align: FlexPart;
  alignContent: FlexPart;
  gap: FlexPart;
}

/** The item's parts: how this element sits in its flex parent's line. */
export interface FlexItemView {
  grow: FlexPart;
  shrink: FlexPart;
  basis: FlexPart;
  alignSelf: FlexPart;
  order: FlexPart;
  /** The parent's direction, which the item's "along" and "across" follow. */
  parentDirection: string;
  /** The parent, as the panel names it. */
  parentLabel: string;
}

export interface FlexFieldSpec {
  suggestions: ValueSuggestion[];
}

interface Choice {
  value: string;
  label: string;
  /** Drawn instead of the label, which is then the tooltip and the accessible name. */
  pic?: SVGTemplateResult;
}

/*
 * The pictures, drawn for a row: three items in a box, and for the cross axis the line they meet.
 * A column turns them a quarter, so a picture always shows the axis it acts on as it looks.
 */
const bar = (x: number, y: number, h: number, w = 4): SVGTemplateResult =>
  svg`<rect x=${x} y=${y} width=${w} height=${h} rx="1" fill="currentColor"></rect>`;
const JUSTIFY_PIC: Record<string, SVGTemplateResult> = {
  'flex-start': svg`${bar(2, 7, 10)}${bar(7, 7, 10)}${bar(12, 7, 10)}`,
  center: svg`${bar(5, 7, 10)}${bar(10, 7, 10)}${bar(15, 7, 10)}`,
  'flex-end': svg`${bar(8, 7, 10)}${bar(13, 7, 10)}${bar(18, 7, 10)}`,
  'space-between': svg`${bar(2, 7, 10)}${bar(10, 7, 10)}${bar(18, 7, 10)}`,
  'space-around': svg`${bar(3.5, 7, 10)}${bar(10, 7, 10)}${bar(16.5, 7, 10)}`,
  'space-evenly': svg`${bar(4.5, 7, 10)}${bar(10, 7, 10)}${bar(15.5, 7, 10)}`,
};
const line = (d: string, dashed = false): SVGTemplateResult =>
  svg`<path d=${d} stroke="currentColor" stroke-width="1.5" opacity=${dashed ? '1' : '.5'} stroke-dasharray=${dashed ? '2 2' : 'none'}></path>`;
export const ALIGN_PIC: Record<string, SVGTemplateResult> = {
  'flex-start': svg`${line('M3 3h18')}${bar(5, 4, 8)}${bar(10, 4, 12)}${bar(15, 4, 6)}`,
  center: svg`${line('M3 12h18')}${bar(5, 8, 8)}${bar(10, 6, 12)}${bar(15, 9, 6)}`,
  'flex-end': svg`${line('M3 21h18')}${bar(5, 12, 8)}${bar(10, 8, 12)}${bar(15, 14, 6)}`,
  stretch: svg`${line('M3 3h18M3 21h18')}${bar(5, 4, 16)}${bar(10, 4, 16)}${bar(15, 4, 16)}`,
  baseline: svg`${line('M3 13h18', true)}${bar(5, 6, 9)}${bar(10, 3, 12)}${bar(15, 9, 6)}`,
};
const ARROW: Record<string, string> = {
  row: 'M4 12h15M14 7l5 5-5 5',
  column: 'M12 4v15M7 14l5 5 5-5',
  'row-reverse': 'M20 12H5M10 7l-5 5 5 5',
  'column-reverse': 'M12 20V5M7 10l5-5 5 5',
};

const DIRECTIONS: Choice[] = [
  { value: 'row', label: 'Row' },
  { value: 'column', label: 'Column' },
  { value: 'row-reverse', label: 'Row, reversed' },
  { value: 'column-reverse', label: 'Column, reversed' },
].map((one) => ({ ...one, pic: svg`<path d=${ARROW[one.value]!} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>` }));
const WRAPS: Choice[] = [
  { value: 'nowrap', label: 'One line' },
  { value: 'wrap', label: 'Wrap' },
  { value: 'wrap-reverse', label: 'Wrap upward' },
];
const JUSTIFIES: Choice[] = [
  { value: 'flex-start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'End' },
  { value: 'space-between', label: 'Space between' },
  { value: 'space-around', label: 'Space around' },
  { value: 'space-evenly', label: 'Space evenly' },
].map((one) => ({ ...one, pic: JUSTIFY_PIC[one.value] }));
const ALIGNS: Choice[] = [
  { value: 'stretch', label: 'Stretch' },
  { value: 'flex-start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'End' },
  { value: 'baseline', label: 'Text baseline' },
].map((one) => ({ ...one, pic: ALIGN_PIC[one.value] }));
const LINES: Choice[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'flex-start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'End' },
  { value: 'space-between', label: 'Between' },
  { value: 'stretch', label: 'Stretch' },
];
const SELF: Choice[] = [
  // Short: a longer label clipped in a bar of six. The tooltip says what auto means.
  { value: 'auto', label: 'Auto' },
  ...ALIGNS.map((one) => one),
];

/**
 * The size presets of an item, the four things `flex` is mostly used to say. Each is a value of
 * the shorthand, so picking one writes `flex` and the fields below show the parts it stands for.
 */
export const FLEX_PRESETS: Array<{ id: string; label: string; flex: string; parts: [string, string, string]; hint: string }> = [
  { id: 'content', label: 'Content', flex: '0 1 auto', parts: ['0', '1', 'auto'], hint: 'As big as its content, shrinking if the line is too short (the default).' },
  { id: 'fill', label: 'Fill', flex: 'auto', parts: ['1', '1', 'auto'], hint: 'Its content size, plus a share of the room left over.' },
  { id: 'equal', label: 'Equal', flex: '1 1 0', parts: ['1', '1', '0'], hint: 'The same size as every other item set to Equal, whatever their content.' },
  { id: 'fixed', label: 'Fixed', flex: 'none', parts: ['0', '0', 'auto'], hint: 'Never grows or shrinks: its own width, always.' },
];

/** Whether two flex values mean the same: numbers by value, a zero basis in any unit. */
function sameNumber(a: string, b: string): boolean {
  return a.trim() !== '' && b.trim() !== '' && Number(a) === Number(b);
}
function sameBasis(a: string, b: string): boolean {
  const zero = (text: string): boolean => /^0(?:\.0+)?(?:px|%|em|rem)?$/i.test(text.trim());
  return a.trim().toLowerCase() === b.trim().toLowerCase() || (zero(a) && zero(b));
}

/** The keyword a computed value is drawn as: the browser's normal and start are the flex ones. */
function drawnAs(value: string, fallback: string): string {
  const text = value.trim().toLowerCase();
  if (!text || text === 'normal') return fallback;
  if (text === 'start' || text === 'self-start' || text === 'left') return 'flex-start';
  if (text === 'end' || text === 'self-end' || text === 'right') return 'flex-end';
  return text;
}

/**
 * The Flex card's editor: how a flex box lays out its children, and how this element sits in its
 * own flex parent. Either half, or both for an element that is a flex box inside a flex box.
 *
 * Every control is one longhand's (direction, wrap, grow…); the panel decides what each writes,
 * the shorthand (flex-flow, flex) where one is written or nothing is yet, the longhand where the
 * author wrote longhands. That is the rule Border and Background follow, and it is why this
 * editor fires parts, not composed values: the size presets are the one exception, a whole flex
 * value, since a preset is one.
 *
 * Fires flex-input (typing in a field, to preview) and flex-change (a commit) with
 * { property, value }, '' to remove, and flex-revert when typing is cancelled.
 */
@customElement('heo-flex-editor')
export class HeoFlexEditor extends LitElement {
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
      .lab .clear {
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
      .lab .clear:hover {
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
      /* Declared for this element: the accent. What it gets without saying so: raised, no accent. */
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
      .parts {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
      }
      .parts .lab {
        margin-bottom: 2px;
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
    `,
  ];

  @property({ attribute: false }) container: FlexContainerView | null = null;
  @property({ attribute: false }) item: FlexItemView | null = null;
  /** Keyed by longhand: gap, flex-basis. */
  @property({ attribute: false }) fields: Record<string, FlexFieldSpec> = {};

  override render(): TemplateResult {
    const both = Boolean(this.container && this.item);
    return html`
      ${this.container ? this.#renderContainer(this.container, both) : nothing}
      ${this.item ? this.#renderItem(this.item, both) : nothing}
    `;
  }

  #renderContainer(view: FlexContainerView, both: boolean): TemplateResult {
    const direction = drawnAs(view.direction.value || view.direction.computed, 'row');
    const column = direction.startsWith('column');
    const wraps = drawnAs(view.wrap.value || view.wrap.computed, 'nowrap') !== 'nowrap';
    return html`<div class="half" data-half="container">
      ${both ? html`<p class="sub">${icon('columns', 11)} Its children</p>` : nothing}
      ${this.#segments('flex-direction', 'Direction', DIRECTIONS, view.direction, 'row')}
      ${this.#segments('justify-content', column ? 'Along the column' : 'Along the row', JUSTIFIES, view.justify, 'flex-start', column)}
      ${this.#segments('align-items', column ? 'Across the column' : 'Across the row', ALIGNS, view.align, 'stretch', column)}
      ${this.#segments('flex-wrap', "When they don't fit", WRAPS, view.wrap, 'nowrap')}
      ${wraps ? this.#segments('align-content', 'The lines', LINES, view.alignContent, 'normal') : nothing}
      <div>
        <div class="lab">Gap between them <code>gap</code></div>
        ${this.#field('gap', 'length', view.gap, 'Gap')}
      </div>
    </div>`;
  }

  #renderItem(view: FlexItemView, both: boolean): TemplateResult {
    const column = drawnAs(view.parentDirection, 'row').startsWith('column');
    const grow = view.grow.value || view.grow.computed;
    const shrink = view.shrink.value || view.shrink.computed;
    const basis = view.basis.value || view.basis.computed;
    const declared = Boolean(view.grow.value || view.shrink.value || view.basis.value);
    const preset = FLEX_PRESETS.find((one) =>
      sameNumber(grow, one.parts[0]) && sameNumber(shrink, one.parts[1]) && sameBasis(basis, one.parts[2]));
    const along = column ? 'height' : 'width';
    return html`<div class="half" data-half="item">
      <p class="sub">${icon('moveOut', 11)} ${both ? 'Itself, in' : 'In'} its flex parent, <button
        class="parent"
        type="button"
        data-act="select-parent"
        title=${`Select ${view.parentLabel}`}
        @click=${() => this.dispatchEvent(new CustomEvent('select-parent', { bubbles: true, composed: true }))}
        @pointerenter=${() => this.dispatchEvent(new CustomEvent('hover-parent', { detail: { on: true }, bubbles: true, composed: true }))}
        @pointerleave=${() => this.dispatchEvent(new CustomEvent('hover-parent', { detail: { on: false }, bubbles: true, composed: true }))}
      >${view.parentLabel}</button></p>
      <div>
        <div class="lab">
          Its ${along} in the ${column ? 'column' : 'row'}
          ${declared ? this.#clear('flex', 'its flex size') : nothing}
          <code>flex</code>
        </div>
        <div class=${`seg${declared ? ' set' : ''}`} role="group" aria-label=${`Its ${along}`} data-control="flex">
          ${FLEX_PRESETS.map((one) => html`<button
            type="button"
            data-value=${one.id}
            aria-pressed=${String(preset === one)}
            title=${`${one.label}: flex: ${one.flex}. ${one.hint}`}
            @click=${() => this.#emit('flex-change', 'flex', one.flex)}
          >${one.label}</button>`)}
        </div>
        <p class="hint">${preset ? preset.hint : 'Its own mix of grow, shrink and basis.'}</p>
      </div>
      <div class="parts">
        <div><div class="lab">Grow</div>${this.#field('flex-grow', 'number', view.grow, 'Grow')}</div>
        <div><div class="lab">Shrink</div>${this.#field('flex-shrink', 'number', view.shrink, 'Shrink')}</div>
        <div><div class="lab">Basis</div>${this.#field('flex-basis', 'length', view.basis, 'Basis')}</div>
      </div>
      ${this.#segments('align-self', column ? 'Across the column, itself' : 'Across the row, itself', SELF, view.alignSelf, 'auto', column)}
      <div class="two">
        <div>
          <div class="lab">Order <code>order</code></div>
          ${this.#field('order', 'number', view.order, 'Order')}
        </div>
      </div>
    </div>`;
  }

  /** One property as segments, with a ✕ when it is declared, and the picture turned for a column. */
  #segments(property: string, label: string, choices: Choice[], part: FlexPart, fallback: string, turned = false): TemplateResult {
    const declared = part.value.trim();
    const current = drawnAs(declared || part.computed, fallback);
    return html`<div>
      <div class="lab">
        ${label}
        ${declared ? this.#clear(property, label.toLowerCase()) : nothing}
        <code>${property}</code>
      </div>
      <div class=${`seg${declared ? ' set' : ''}${turned ? ' turned' : ''}`} role="group" aria-label=${label} data-control=${property}>
        ${choices.map((one) => html`<button
          type="button"
          data-value=${one.value}
          aria-pressed=${String(current === one.value)}
          title=${`${one.value === 'auto' ? 'As its parent aligns it' : one.label} (${property}: ${one.value})`}
          aria-label=${one.pic ? one.label : nothing}
          @click=${() => this.#emit('flex-change', property, one.value)}
        >${one.pic ? svg`<svg viewBox="0 0 24 24" aria-hidden="true"><g>${one.pic}</g></svg>` : one.label}</button>`)}
      </div>
    </div>`;
  }

  #clear(property: string, what: string): TemplateResult {
    return html`<button
      class="clear"
      type="button"
      data-clear=${property}
      title=${`Remove ${what}`}
      aria-label=${`Remove ${what}`}
      @click=${() => this.#emit('flex-change', property, '')}
    >${icon('close', 9)}</button>`;
  }

  #field(property: string, kind: ValueKind, part: FlexPart, label: string): TemplateResult {
    return html`<heo-value-field
      data-property=${property}
      field-label=${label}
      .value=${part.value}
      .kind=${kind}
      .property=${property}
      .computed=${part.computed}
      .suggestions=${this.fields[property]?.suggestions ?? []}
      placeholder=${part.computed}
      @value-input=${(event: CustomEvent<{ value: string }>) => this.#emit('flex-input', property, event.detail.value)}
      @value-change=${(event: CustomEvent<{ value: string }>) => this.#emit('flex-change', property, event.detail.value)}
      @value-revert=${() => this.dispatchEvent(new CustomEvent('flex-revert', { bubbles: true, composed: true }))}
    ></heo-value-field>`;
  }

  #emit(type: 'flex-input' | 'flex-change', property: string, value: string): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { property, value }, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heo-flex-editor': HeoFlexEditor;
  }
}
