import { css, html, LitElement, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import {
  angleIn,
  degreesOf,
  depthAdvice,
  editPart,
  formatTransform,
  functionName,
  inUnit,
  neutralPart,
  ORIGIN_MATTERS,
  ORIGIN_POINTS,
  parseTransform,
  reachOf,
  shownAxes,
  stepOf,
  TRANSFORM_AXES,
  TRANSFORM_FUNCTIONS,
  type Amount,
  type TransformAxis,
  type TransformFn,
  type TransformPart,
} from '../../core/transform-functions.js';
import { firstFocusable } from '../../core/modal.js';
import { icon } from '../icons.js';
import { baseStyles } from '../theme.js';
import './segmented.js';

type Key = 'x' | 'y' | 'z';
type Kind = 'length' | 'angle' | 'factor';

const LENGTH_UNITS = ['px', '%', 'rem', 'em'];
const ANGLE_UNITS = ['deg', 'turn'];
const SNAPS = [-90, -45, 0, 45, 90, 180];
/** The scale pad: 1× is a 32px square in its middle, so a factor is the distance out over 16px. */
const SCALE_UNIT = 16;
const SCALE_MAX = 3;
const SKEW_MAX = 60;
/** The share of the pad's half the reach takes, as on the shadow editor's pad: the dot stays inside. */
const PAD_SPAN = 0.45;

const NUMBER_TEXT = /^-?(?:\d+\.?\d*|\.\d+)$/;
const kindOf = (fn: TransformFn | null): Kind => (fn === 'scale' ? 'factor' : fn === 'rotate' || fn === 'skew' ? 'angle' : 'length');
const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(max, n));
const roundTo = (n: number, step: number): number => Math.round(Math.round(n / step) * step * 1000) / 1000;

/**
 * The transform editor, for `transform`: its functions, built and previewed live.
 *
 * Built as the filter editor is, in the same popup (head, grip, ✕ are the field's):
 * - the functions set, as chips in the order they apply, with their values as written. A chip is
 *   picked by clicking it, moved by dragging it (or Alt and an arrow), removed by its ✕. Order is
 *   part of a transform: translate then rotate is not rotate then translate;
 * - the picked function's editor, right under its chips. Its head names the function written and
 *   holds the axis switch, which decides it: translateX / translateY / translate / translate3d,
 *   rotate / rotateX / rotateY, scale / scaleX / scaleY, skewX / skewY / skew. Then a spatial control:
 *   a pad to drag the element's offset on, a dial with snaps for an angle, a box with a corner to
 *   pull for a scale (linked or not, and mirrored), a square to slant for a skew; a slider for
 *   perspective. Each has its numbers beside it, in a unit that can be changed;
 * - under rotate, scale and skew, "Around": the nine points of transform-origin, which is what those
 *   turn, grow and slant around. It writes transform-origin, through `transform-origin-change`, and
 *   is left out where the host does not say what the origin is (`origin` null);
 * - 3D advice: a rotateX/Y or translate3d with no perspective() before it looks flat, and a
 *   perspective() that is not first leaves what is before it flat; each with its one-click fix;
 * - Add, every function, always: a function can repeat. Added at its neutral value, which moves
 *   nothing until its control does, and picked.
 *
 * A part this cannot model (matrix(), rotate3d(), a var(), a calc() inside) is kept as written, and
 * can still be moved, removed, or edited in the field.
 *
 * Writes as it goes, as the filter editor does: `transform-input` while something is dragged or
 * typed, for the host's live preview, `transform-change` when it settles, and `transform-select` to
 * ask the field to select one part of its text.
 */
@customElement('heo-transform-editor')
export class HeoTransformEditor extends LitElement {
  static override styles = [
    baseStyles,
    css`
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
        width: 100%;
        min-width: 0;
        font-size: 11.5px;
      }
      .group {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 6px;
        color: var(--heo-text-faint);
        font-size: 9.5px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }
      .group::after {
        content: '';
        flex: 1;
        border-top: 1px solid var(--heo-line);
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .fchip {
        display: inline-flex;
        align-items: center;
        min-width: 0;
        max-width: 100%;
        height: 22px;
        border: 1px solid var(--heo-line-strong);
        border-radius: 999px;
        background: var(--heo-sunken);
        color: var(--heo-text);
      }
      .fchip.over {
        box-shadow: -2px 0 0 var(--heo-accent);
      }
      .fchip[data-picked='true'] {
        border-color: var(--heo-accent-line);
        background: var(--heo-accent-soft);
      }
      .fchip .pick {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        height: 100%;
        padding: 0 2px 0 6px;
        border: 0;
        border-radius: 999px 0 0 999px;
        background: transparent;
        color: inherit;
        font-family: var(--heo-mono);
        font-size: 10.5px;
        cursor: pointer;
      }
      .fchip[data-picked='true'] .pick {
        font-weight: 600;
      }
      .fchip .pick .t {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .fchip .pick .g {
        display: grid;
        color: var(--heo-text-faint);
        cursor: grab;
      }
      .fchip .x {
        flex: none;
        display: grid;
        place-items: center;
        width: 18px;
        height: 18px;
        margin-right: 2px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--heo-text-dim);
        cursor: pointer;
      }
      .fchip .x:hover {
        background: var(--heo-hover);
        color: var(--heo-danger);
      }
      .fchip.opaque .pick {
        color: var(--heo-text-dim);
        font-style: italic;
      }
      button:focus-visible,
      select:focus-visible,
      .pad:focus-visible,
      .dial:focus-visible {
        outline: 2px solid var(--heo-focus-ring);
        outline-offset: 1px;
      }
      .add {
        display: inline-flex;
        align-items: center;
        height: 22px;
        padding: 0 8px;
        border: 1px dashed var(--heo-line-strong);
        border-radius: 999px;
        background: transparent;
        color: var(--heo-text-faint);
        font-family: var(--heo-mono);
        font-size: 10.5px;
        cursor: pointer;
      }
      .add:hover {
        border-color: var(--heo-accent-line);
        color: var(--heo-text);
      }
      /* The picked function's editor. */
      .ed {
        display: grid;
        gap: 8px;
        min-width: 0;
        padding: 8px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
      }
      .ed code {
        color: var(--heo-text);
        font-family: var(--heo-mono);
        font-size: 11px;
        font-weight: 600;
      }
      .eh {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .eh code {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .eh heo-segmented {
        flex: none;
      }
      /* A spatial control and its numbers beside it. */
      .padrow {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        gap: 10px;
      }
      .nums {
        display: grid;
        gap: 5px;
        min-width: 0;
      }
      .nums label {
        display: grid;
        grid-template-columns: 12px minmax(0, 1fr);
        align-items: center;
        gap: 6px;
        color: var(--heo-text-faint);
        font-family: var(--heo-mono);
        font-size: 10px;
        font-weight: 600;
      }
      .pad {
        position: relative;
        width: 120px;
        height: 84px;
        border: 1px solid var(--heo-line-strong);
        border-radius: var(--heo-r-sm);
        background:
          linear-gradient(var(--heo-line), var(--heo-line)) center / 1px 100% no-repeat,
          linear-gradient(var(--heo-line), var(--heo-line)) center / 100% 1px no-repeat,
          var(--heo-raised);
        cursor: crosshair;
        touch-action: none;
        overflow: hidden;
      }
      /* One axis: the other's line goes, and the pad is a track. */
      .pad.only-x {
        background: linear-gradient(var(--heo-line), var(--heo-line)) center / 100% 1px no-repeat, var(--heo-raised);
      }
      .pad.only-y {
        background: linear-gradient(var(--heo-line), var(--heo-line)) center / 1px 100% no-repeat, var(--heo-raised);
      }
      .pad.square {
        width: 96px;
        height: 96px;
        background: var(--heo-raised);
      }
      .pad .dot {
        position: absolute;
        width: 12px;
        height: 12px;
        margin: -6px;
        border-radius: 50%;
        background: var(--heo-accent);
        box-shadow: 0 0 0 3px var(--heo-raised), 0 1px 4px rgb(0 0 0 / 30%);
        pointer-events: none;
      }
      /* The element as it is (1×, unslanted), dashed; what the function makes of it, in the accent. */
      .pad .unit,
      .pad .shape {
        position: absolute;
        left: 50%;
        top: 50%;
        border-radius: 3px;
        pointer-events: none;
      }
      .pad .unit {
        width: 32px;
        height: 32px;
        margin: -16px;
        border: 1px dashed var(--heo-text-faint);
      }
      .pad .shape {
        border: 1.5px solid var(--heo-accent);
        background: var(--heo-accent-soft);
      }
      .pad .handle {
        position: absolute;
        width: 10px;
        height: 10px;
        margin: -5px;
        border: 1.5px solid var(--heo-accent);
        background: var(--heo-raised);
        pointer-events: none;
      }
      .num {
        display: flex;
        align-items: center;
        min-width: 0;
        height: 26px;
        padding: 0 2px 0 7px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-raised);
      }
      .num:focus-within {
        border-color: var(--heo-accent-line);
      }
      .num input {
        flex: 1 1 auto;
        min-width: 0;
        border: 0;
        background: transparent;
        color: var(--heo-text);
        font-family: var(--heo-mono);
        font-size: 11.5px;
        outline: none;
      }
      .num span,
      .num select {
        color: var(--heo-text-faint);
        font-family: var(--heo-mono);
        font-size: 10.5px;
      }
      .num span {
        padding-right: 5px;
      }
      .num select {
        flex: none;
        border: 0;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
      }
      .line {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 96px;
        align-items: center;
        gap: 8px;
      }
      input[type='range'] {
        width: 100%;
        margin: 0;
        accent-color: var(--heo-accent);
      }
      .scale {
        display: flex;
        justify-content: space-between;
        margin-top: -4px;
        color: var(--heo-text-faint);
        font-family: var(--heo-mono);
        font-size: 9.5px;
      }
      /* The angle dial, the background editor's, larger, with a tick every 45 degrees. */
      .dial {
        position: relative;
        width: 76px;
        height: 76px;
        border-radius: 50%;
        background: repeating-conic-gradient(from -1deg, var(--heo-line-strong) 0 2deg, transparent 2deg 45deg), var(--heo-raised);
        box-shadow: inset 0 0 0 1px var(--heo-line-strong);
        cursor: grab;
        touch-action: none;
      }
      .dial::before {
        content: '';
        position: absolute;
        inset: 7px;
        border-radius: 50%;
        background: var(--heo-raised);
        box-shadow: inset 0 0 0 1px var(--heo-line);
      }
      .dial i {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 2px;
        height: 30px;
        margin-left: -1px;
        border-radius: 2px;
        background: var(--heo-accent);
        transform-origin: 50% 0;
      }
      .dial b {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 6px;
        height: 6px;
        margin: -3px;
        border-radius: 50%;
        background: var(--heo-accent);
      }
      .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .buttons .btn[aria-pressed='true'] {
        border-color: var(--heo-accent-line);
        background: var(--heo-accent-soft);
        color: var(--heo-text);
      }
      .note {
        margin: 0;
        color: var(--heo-text-hint);
        font-size: 10.5px;
        line-height: 1.45;
      }
      .advice {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: 0;
        padding: 6px 8px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-raised);
        color: var(--heo-text-dim);
        font-size: 10.5px;
        line-height: 1.4;
      }
      .advice .btn {
        flex: none;
      }
      /* Around: transform-origin's nine points. */
      .origin {
        display: grid;
        grid-template-columns: auto auto minmax(0, 1fr);
        align-items: center;
        gap: 8px;
        padding-top: 8px;
        border-top: 1px solid var(--heo-line);
      }
      .origin .lbl {
        color: var(--heo-text-dim);
        font-size: 10.5px;
      }
      .points {
        display: grid;
        grid-template-columns: repeat(3, 14px);
        gap: 2px;
        padding: 3px;
        border: 1px solid var(--heo-line-strong);
        border-radius: 5px;
        background: var(--heo-raised);
      }
      .points button {
        display: grid;
        place-items: center;
        width: 14px;
        height: 14px;
        padding: 0;
        border: 0;
        border-radius: 3px;
        background: transparent;
        cursor: pointer;
      }
      .points button::after {
        content: '';
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: var(--heo-line-strong);
      }
      .points button:hover::after {
        background: var(--heo-text-dim);
      }
      .points button[aria-pressed='true']::after {
        width: 7px;
        height: 7px;
        background: var(--heo-accent);
      }
      .origin code {
        overflow: hidden;
        color: var(--heo-text-dim);
        font-size: 10.5px;
        font-weight: 400;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .linkish {
        justify-self: start;
      }
    `,
  ];

  /** The value the property holds as written. */
  @property({ type: String }) value = '';
  /**
   * Which of the nine points transform-origin is (`center`, `left top`), `''` for another one, or
   * null where the host cannot write it: then "Around" is not offered.
   */
  @property({ attribute: false }) origin: string | null = null;

  @state() private parts: TransformPart[] = [];
  /** The picked part, by position; -1 for none. */
  @state() private picked = -1;
  /** The values this editor sent, recent first, so its own echoes are not read as another change. */
  #sent: string[] = [];

  override willUpdate(changed: Map<string, unknown>): void {
    if (!changed.has('value')) return;
    const value = this.value.trim();
    if (this.#sent.includes(value) || value === formatTransform(this.parts)) return;
    this.parts = parseTransform(this.value);
    this.picked = this.parts.length ? 0 : -1;
    this.#sent = [];
  }

  #emit(kind: 'transform-input' | 'transform-change'): void {
    const value = formatTransform(this.parts);
    this.#sent = [value, ...this.#sent.filter((one) => one !== value)].slice(0, 12);
    this.dispatchEvent(new CustomEvent(kind, { detail: { value }, bubbles: true, composed: true }));
  }

  /** Change a part. `settle` commits; without it the change is only previewed. */
  #edit(index: number, changes: Partial<Omit<TransformPart, 'fn' | 'text'>>, settle: boolean): void {
    const current = this.parts[index];
    if (!current?.fn) return;
    const next = editPart(current, changes);
    this.parts = this.parts.map((one, at) => (at === index ? next : one));
    this.#emit(settle ? 'transform-change' : 'transform-input');
  }

  #add(fn: TransformFn, at = this.parts.length, pick = true): void {
    const keep = this.parts[this.picked];
    const next = [...this.parts];
    next.splice(at, 0, neutralPart(fn));
    this.parts = next;
    this.picked = pick ? at : keep ? next.indexOf(keep) : at;
    this.#emit('transform-change');
    if (!pick) return;
    // The dashed chip pressed stays, but the work is in the editor: focus goes to its control.
    void this.updateComplete.then(() => {
      const ed = this.renderRoot.querySelector<HTMLElement>('.ed');
      const target = ed?.querySelector<HTMLElement>('[data-primary]') ?? (ed ? firstFocusable(ed) : null);
      target?.focus({ preventScroll: true });
    });
  }

  /** Remove a part, and keep the keyboard in the chips: on the next, else on Add. */
  #remove(index: number): void {
    this.parts = this.parts.filter((_one, at) => at !== index);
    if (this.picked >= this.parts.length) this.picked = this.parts.length - 1;
    else if (this.picked > index) this.picked -= 1;
    this.#emit('transform-change');
    void this.updateComplete.then(() => {
      const next = this.#chip(Math.min(index, this.parts.length - 1)) ?? this.renderRoot.querySelector<HTMLElement>('.add');
      next?.focus({ preventScroll: true });
    });
  }

  #move(from: number, to: number, focus = true): void {
    if (from === to || !this.parts[from] || !this.parts[to]) return;
    const next = [...this.parts];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const pickedPart = this.parts[this.picked];
    this.parts = next;
    this.picked = pickedPart ? next.indexOf(pickedPart) : -1;
    this.#emit('transform-change');
    if (focus) void this.updateComplete.then(() => this.#chip(to)?.focus({ preventScroll: true }));
  }

  #chip(index: number): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`.fchip[data-part="${index}"] .pick`);
  }

  override render(): TemplateResult {
    const picked = this.parts[this.picked];
    return html`
      ${this.parts.length
        ? html`<div>
            <div class="group">Applied, in order</div>
            <div class="chips" role="list" aria-label="Transform functions, in the order they apply">
              ${this.parts.map((part, index) => this.#renderChip(part, index))}
            </div>
          </div>`
        : nothing}
      ${picked ? this.#renderEditor(picked, this.picked) : nothing}
      <div>
        <div class="group">Add</div>
        <div class="chips" role="group" aria-label="Add a function">
          ${TRANSFORM_FUNCTIONS.map((fn) => html`<button
            class="add"
            type="button"
            data-add=${fn}
            title=${`Add ${fn}() at a value that moves nothing. A function can be added more than once.`}
            @click=${() => this.#add(fn)}
          >+ ${fn}</button>`)}
        </div>
      </div>
    `;
  }

  #renderChip(part: TransformPart, index: number): TemplateResult {
    return html`<div
      class=${part.fn ? 'fchip' : 'fchip opaque'}
      role="listitem"
      draggable="true"
      data-part=${index}
      data-picked=${index === this.picked ? 'true' : 'false'}
      @dragstart=${(event: DragEvent) => this.#dragStart(event, index)}
      @dragover=${(event: DragEvent) => this.#dragOver(event)}
      @dragleave=${(event: DragEvent) => (event.currentTarget as HTMLElement).classList.remove('over')}
      @drop=${(event: DragEvent) => this.#drop(event, index)}
      @dragend=${() => {
        this.#dragFrom = null;
      }}
    >
      <button
        class="pick"
        type="button"
        aria-pressed=${index === this.picked ? 'true' : 'false'}
        title=${part.fn ? `Edit ${functionName(part)}(). Drag to reorder; Alt and an arrow move it.` : 'Kept as written. Drag to reorder.'}
        @click=${() => {
        this.picked = index;
      }}
        @keydown=${(event: KeyboardEvent) => this.#chipKey(event, index)}
      >
        <span class="g" aria-hidden="true">${icon('grip', 10)}</span>
        <span class="t">${part.text}</span>
      </button>
      <button
        class="x"
        type="button"
        aria-label=${`Remove ${part.text}`}
        title=${`Remove ${part.text}`}
        @click=${() => this.#remove(index)}
      >${icon('close', 9)}</button>
    </div>`;
  }

  #chipKey(event: KeyboardEvent, index: number): void {
    if (!event.altKey) return;
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    this.#move(index, clamp(index + step, 0, this.parts.length - 1));
  }

  #dragFrom: number | null = null;

  #dragStart(event: DragEvent, index: number): void {
    if ((event.composedPath()[0] as HTMLElement).closest?.('.x')) {
      event.preventDefault();
      return;
    }
    this.#dragFrom = index;
    event.dataTransfer?.setData('text/plain', `transform:${index}`);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  #dragOver(event: DragEvent): void {
    if (this.#dragFrom === null) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).classList.add('over');
  }

  #drop(event: DragEvent, index: number): void {
    (event.currentTarget as HTMLElement).classList.remove('over');
    const from = this.#dragFrom;
    this.#dragFrom = null;
    if (from === null || from === index) return;
    event.preventDefault();
    this.#move(from, index);
  }

  /* ---------------------------------------------------------------------- */
  /* The picked function's editor                                           */
  /* ---------------------------------------------------------------------- */

  #renderEditor(part: TransformPart, index: number): TemplateResult {
    if (!part.fn) {
      return html`<div class="ed">
        <code>${part.text}</code>
        <p class="note">Not a function this editor can model (a matrix(), a rotate3d(), a var(), a calc() inside), so it is kept exactly as written. It still moves and is removed like the others.</p>
        <button class="btn sm linkish" type="button" @click=${() => this.#selectInField(part.text)}>Edit in the field</button>
      </div>`;
    }
    const axes = TRANSFORM_AXES[part.fn];
    const body =
      part.fn === 'translate' ? this.#renderTranslate(part, index)
        : part.fn === 'rotate' ? this.#renderRotate(part, index)
          : part.fn === 'scale' ? this.#renderScale(part, index)
            : part.fn === 'skew' ? this.#renderSkew(part, index)
              : this.#renderPerspective(part, index);
    return html`<div class="ed">
      <div class="eh">
        <code>${functionName(part)}()</code>
        ${axes
        ? html`<heo-segmented
              label=${`${part.fn}: axis`}
              .options=${axes.map((one) => ({ value: one.axis, label: one.label, title: `Writes ${one.writes}()` }))}
              .value=${part.axis}
              @segment-change=${(event: CustomEvent<{ value: string }>) => {
            event.stopPropagation();
            if (event.detail.value) this.#setAxis(index, event.detail.value as TransformAxis);
          }}
            ></heo-segmented>`
        : nothing}
      </div>
      ${body}
      ${this.#renderAdvice(index)}
      ${ORIGIN_MATTERS.has(part.fn) && this.origin !== null ? this.#renderOrigin(part.fn) : nothing}
    </div>`;
  }

  #setAxis(index: number, axis: TransformAxis): void {
    const part = this.parts[index];
    if (!part) return;
    // Both axes of a scale start linked when they are equal: scale(1.1) rather than scale(1.1, 1.1).
    const linked = part.fn === 'scale' && axis === 'xy' ? part.x.value === part.y.value : part.linked;
    this.#edit(index, { axis, linked }, true);
  }

  /** A number box: an amount and its unit, or a scale's factor (shown as a percentage when written as one). */
  #numberBox(part: TransformPart, index: number, key: Key): TemplateResult {
    const amount = part[key];
    const kind = kindOf(part.fn);
    const percentFactor = kind === 'factor' && amount.unit === '%';
    const shown = percentFactor ? Math.round(amount.value * 100000) / 1000 : amount.value;
    const step = kind === 'factor' ? (percentFactor ? 1 : 0.01) : stepOf(amount.unit);
    const name = `${functionName(part)} ${key.toUpperCase()}`;
    const write = (n: number, settle: boolean): void => {
      if (!Number.isFinite(n)) return;
      this.#setAmount(index, key, { value: percentFactor ? n / 100 : n, unit: amount.unit }, settle);
    };
    const units = kind === 'length' ? LENGTH_UNITS : kind === 'angle' ? ANGLE_UNITS : null;
    const offered = units && !units.includes(amount.unit) ? [...units, amount.unit] : units;
    return html`<span class="num">
      <input
        aria-label=${name}
        inputmode="decimal"
        .value=${String(shown)}
        @input=${(event: Event) => {
        // Previewed only once it is a number: drawn back half-typed, "0." would lose its point.
        const text = (event.target as HTMLInputElement).value.trim();
        if (NUMBER_TEXT.test(text)) write(Number(text), false);
      }}
        @change=${(event: Event) => write(Number.parseFloat((event.target as HTMLInputElement).value), true)}
        @keydown=${(event: KeyboardEvent) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        write(roundTo(shown + (event.shiftKey ? 10 : 1) * step * (event.key === 'ArrowUp' ? 1 : -1), step), true);
      }}
      />
      ${offered
        ? html`<select
            aria-label=${`${name}, unit`}
            .value=${amount.unit}
            @change=${(event: Event) => this.#setAmount(index, key, inUnit(amount, (event.target as HTMLSelectElement).value), true)}
          >${offered.map((unit) => html`<option value=${unit} ?selected=${unit === amount.unit}>${unit}</option>`)}</select>`
        : html`<span>${percentFactor ? '%' : '×'}</span>`}
    </span>`;
  }

  #numbers(part: TransformPart, index: number): TemplateResult {
    const linked = part.fn === 'scale' && part.axis === 'xy' && part.linked;
    // Always a label cell, empty or not: without one the number box fell into the label's 12px column.
    const name = (key: Key): string => (linked ? '' : part.fn === 'rotate' ? '∠' : key.toUpperCase());
    return html`${shownAxes(part).map((key) => html`<label><span aria-hidden="true">${name(key)}</span>${this.#numberBox(part, index, key)}</label>`)}`;
  }

  #setAmount(index: number, key: Key, amount: Amount, settle: boolean): void {
    this.#edit(index, { [key]: amount }, settle);
  }

  /* translate: the offset, on a pad. */
  #renderTranslate(part: TransformPart, index: number): TemplateResult {
    const at = (amount: Amount): number => 50 + clamp(amount.value / reachOf(amount.unit), -1, 1) * PAD_SPAN * 100;
    const left = part.axis === 'y' ? 50 : at(part.x);
    const top = part.axis === 'x' ? 50 : at(part.y);
    const only = part.axis === 'x' ? ' only-x' : part.axis === 'y' ? ' only-y' : '';
    return html`<div class="padrow">
        <div
          class=${`pad${only}`}
          data-primary
          tabindex="0"
          role="slider"
          aria-label=${`${functionName(part)}: drag, or use the arrow keys`}
          aria-valuetext=${part.text}
          title="Drag to move it; Shift keeps to one axis. Arrow keys nudge it; Shift for 10."
          @pointerdown=${(event: PointerEvent) => this.#dragPad(event, index, 'translate')}
          @keydown=${(event: KeyboardEvent) => this.#nudge(event, index)}
        ><span class="dot" style=${`left:${left}%;top:${top}%`}></span></div>
        <div class="nums">${this.#numbers(part, index)}</div>
      </div>
      <p class="note">0 = unchanged. A percentage is of the element's own size, not its parent's.${part.axis === '3d' ? ' Z, toward the viewer, is typed: a flat pad has no depth.' : ''}</p>`;
  }

  /* rotate: the angle, on a dial, with the usual angles one click away. */
  #renderRotate(part: TransformPart, index: number): TemplateResult {
    const deg = degreesOf(part.x);
    return html`<div class="padrow">
      <span
        class="dial"
        data-primary
        role="slider"
        tabindex="0"
        aria-label=${`${functionName(part)} angle`}
        aria-valuemin="-180"
        aria-valuemax="180"
        aria-valuenow=${Math.round(deg)}
        title="Drag to turn; Shift snaps to 15°. The arrow keys turn it by 1°, with Shift by 15°."
        @pointerdown=${(event: PointerEvent) => this.#dragDial(event, index)}
        @keydown=${(event: KeyboardEvent) => {
        const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        this.#setAmount(index, 'x', angleIn(deg + step * (event.shiftKey ? 15 : 1), part.x.unit), true);
      }}
      ><i style=${`transform:rotate(${deg + 180}deg)`}></i><b></b></span>
      <div class="nums">
        ${this.#numbers(part, index)}
        <div class="buttons" role="group" aria-label="Common angles">
          ${SNAPS.map((snap) => html`<button
            class="btn sm"
            type="button"
            aria-pressed=${Math.abs(deg - snap) < 0.001 ? 'true' : 'false'}
            @click=${() => this.#setAmount(index, 'x', angleIn(snap, part.x.unit), true)}
          >${snap}°</button>`)}
        </div>
      </div>
    </div>`;
  }

  /* scale: a box with a corner to pull; dashed, the element at 1×. */
  #renderScale(part: TransformPart, index: number): TemplateResult {
    const sx = part.axis === 'y' ? 1 : part.x.value;
    const sy = part.axis === 'x' ? 1 : part.y.value;
    const w = Math.min(92, 2 * SCALE_UNIT * Math.abs(sx));
    const h = Math.min(92, 2 * SCALE_UNIT * Math.abs(sy));
    const both = part.axis === 'xy';
    return html`<div class="padrow">
      <div
        class="pad square"
        data-primary
        tabindex="0"
        role="slider"
        aria-label=${`${functionName(part)}: drag the corner, or use the arrow keys`}
        aria-valuetext=${part.text}
        title="Drag the corner out to grow it, in to shrink it. Arrow keys by 0.05; Shift by 0.25."
        @pointerdown=${(event: PointerEvent) => this.#dragPad(event, index, 'scale')}
        @keydown=${(event: KeyboardEvent) => this.#nudge(event, index)}
      >
        <span class="unit"></span>
        <span class="shape" style=${`width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`}></span>
        <span class="handle" style=${`left:${48 + w / 2}px;top:${48 + h / 2}px`}></span>
      </div>
      <div class="nums">
        ${this.#numbers(part, index)}
        <div class="buttons">
          ${both
        ? html`<button
                class="btn sm"
                type="button"
                aria-pressed=${part.linked ? 'true' : 'false'}
                title="The same on both axes, written scale(s)"
                @click=${() => this.#edit(index, { linked: !part.linked }, true)}
              >${icon('link', 11)} Linked</button>`
        : nothing}
          <button
            class="btn sm"
            type="button"
            title="Mirror it: a negative scale flips it over"
            @click=${() => this.#mirror(index)}
          >Mirror</button>
        </div>
        <p class="note">1 = unchanged.</p>
      </div>
    </div>`;
  }

  #mirror(index: number): void {
    const part = this.parts[index];
    if (!part) return;
    const flip = (a: Amount): Amount => ({ ...a, value: -a.value });
    if (part.axis === 'y') this.#edit(index, { y: flip(part.y) }, true);
    else if (part.axis === 'x' || part.linked) this.#edit(index, { x: flip(part.x) }, true);
    // Both axes, unlinked: mirrored left to right, as a picture is.
    else this.#edit(index, { x: flip(part.x) }, true);
  }

  /* skew: a square to slant; dashed, the element unslanted. */
  #renderSkew(part: TransformPart, index: number): TemplateResult {
    const sx = part.axis === 'y' ? 0 : degreesOf(part.x);
    const sy = part.axis === 'x' ? 0 : degreesOf(part.y);
    const hint = part.axis === 'x' ? 'Drag sideways to slant it.' : part.axis === 'y' ? 'Drag up or down to slant it.' : 'Drag sideways for X, up or down for Y.';
    return html`<div class="padrow">
      <div
        class="pad square"
        data-primary
        tabindex="0"
        role="slider"
        aria-label=${`${functionName(part)}: drag, or use the arrow keys`}
        aria-valuetext=${part.text}
        title=${`${hint} Arrow keys by 1°; Shift by 10°.`}
        @pointerdown=${(event: PointerEvent) => this.#dragPad(event, index, 'skew')}
        @keydown=${(event: KeyboardEvent) => this.#nudge(event, index)}
      >
        <span class="unit"></span>
        <span class="shape" style=${`width:40px;height:40px;margin:-20px;transform:skew(${sx}deg, ${sy}deg)`}></span>
      </div>
      <div class="nums">
        ${this.#numbers(part, index)}
        <p class="note">${hint} 0 = unchanged.</p>
      </div>
    </div>`;
  }

  /* perspective: how far the viewer is, on a slider. */
  #renderPerspective(part: TransformPart, index: number): TemplateResult {
    const px = part.x.unit === 'px' ? part.x.value : part.x.value * 16;
    return html`<div class="line">
        <input
          type="range"
          data-primary
          aria-label="perspective distance"
          min="100"
          max="2000"
          step="10"
          .value=${String(clamp(px, 100, 2000))}
          @input=${(event: Event) => this.#setAmount(index, 'x', inUnit({ value: Number((event.target as HTMLInputElement).value), unit: 'px' }, part.x.unit), false)}
          @change=${(event: Event) => this.#setAmount(index, 'x', inUnit({ value: Number((event.target as HTMLInputElement).value), unit: 'px' }, part.x.unit), true)}
        />
        ${this.#numberBox(part, index, 'x')}
      </div>
      <div class="scale" aria-hidden="true"><span>100px · strong</span><span>subtle · 2000px</span></div>
      <p class="note">How far the viewer is: nearer is a stronger 3D effect, on the 3D functions after it. Flat ones it leaves as they are.</p>`;
  }

  #renderAdvice(index: number): TemplateResult | typeof nothing {
    const advice = depthAdvice(this.parts, index);
    if (advice === 'add-perspective') {
      return html`<p class="advice">
        <span>Looks flat with no perspective() before it.</span>
        <button class="btn sm" type="button" @click=${() => this.#add('perspective', 0, false)}>+ perspective() first</button>
      </p>`;
    }
    if (advice === 'move-first') {
      return html`<p class="advice">
        <span>perspective() only deepens the functions after it.</span>
        <button class="btn sm" type="button" @click=${() => this.#move(index, 0, false)}>Move to first</button>
      </p>`;
    }
    return nothing;
  }

  #renderOrigin(fn: TransformFn): TemplateResult {
    const current = this.origin ?? '';
    const verb = fn === 'rotate' ? 'turns' : fn === 'scale' ? 'grows' : 'slants';
    return html`<div class="origin">
      <span class="lbl" title=${`The point it ${verb} around: transform-origin, for the whole transform`}>Around</span>
      <span class="points" role="group" aria-label="transform-origin">
        ${ORIGIN_POINTS.map((point) => html`<button
          type="button"
          aria-label=${point}
          title=${point}
          aria-pressed=${point === current ? 'true' : 'false'}
          @click=${() => this.dispatchEvent(new CustomEvent('transform-origin-change', { detail: { value: point }, bubbles: true, composed: true }))}
        ></button>`)}
      </span>
      <code>${current ? `transform-origin: ${current}` : 'transform-origin: custom'}</code>
    </div>`;
  }

  #selectInField(text: string): void {
    this.dispatchEvent(new CustomEvent('transform-select', { detail: { fn: text }, bubbles: true, composed: true }));
  }

  /* ---------------------------------------------------------------------- */
  /* Dragging and nudging                                                   */
  /* ---------------------------------------------------------------------- */

  /** A pointer gesture on a control: previewed as it moves, settled on release. */
  #follow(event: PointerEvent, place: (at: PointerEvent, settle: boolean) => void): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.focus({ preventScroll: true });
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      // A synthetic pointer: the listeners below still follow it.
    }
    place(event, false);
    const move = (at: PointerEvent): void => place(at, false);
    const up = (at: PointerEvent): void => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      place(at, true);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  }

  #dragPad(event: PointerEvent, index: number, pad: 'translate' | 'scale' | 'skew'): void {
    const pad0 = event.currentTarget as HTMLElement;
    const start = this.parts[index];
    if (!start?.fn) return;
    const from = { x: event.clientX, y: event.clientY };
    this.#follow(event, (at, settle) => {
      const part = this.parts[index];
      if (!part) return;
      const box = pad0.getBoundingClientRect();
      const dx = at.clientX - (box.left + box.width / 2);
      const dy = at.clientY - (box.top + box.height / 2);
      const changes: Partial<TransformPart> = {};
      if (pad === 'translate') {
        // Shift keeps to the axis the pointer has moved further along since the press.
        const lock = at.shiftKey ? (Math.abs(at.clientX - from.x) >= Math.abs(at.clientY - from.y) ? 'y' : 'x') : null;
        const toAmount = (offset: number, size: number, a: Amount): Amount => {
          const reach = reachOf(a.unit);
          return { value: roundTo(clamp(offset / (size * PAD_SPAN), -1, 1) * reach, stepOf(a.unit)), unit: a.unit };
        };
        if (part.axis !== 'y' && lock !== 'x') changes.x = toAmount(dx, box.width, part.x);
        else if (lock === 'x') changes.x = start.x;
        if (part.axis !== 'x' && lock !== 'y') changes.y = toAmount(dy, box.height, part.y);
        else if (lock === 'y') changes.y = start.y;
      } else if (pad === 'scale') {
        const factor = (offset: number): number => roundTo(clamp(Math.abs(offset) / SCALE_UNIT, 0, SCALE_MAX), 0.01);
        // A mirrored scale stays mirrored: the corner sets how much, not which way.
        const signed = (n: number, a: Amount): Amount => ({ value: (a.value < 0 ? -1 : 1) * n, unit: a.unit });
        if (part.axis === 'x') changes.x = signed(factor(dx), part.x);
        else if (part.axis === 'y') changes.y = signed(factor(dy), part.y);
        else if (part.linked) changes.x = signed(Math.max(factor(dx), factor(dy)), part.x);
        else {
          changes.x = signed(factor(dx), part.x);
          changes.y = signed(factor(dy), part.y);
        }
      } else {
        const angle = (offset: number, size: number, a: Amount): Amount =>
          angleIn(Math.round(clamp(offset / (size / 2), -1, 1) * SKEW_MAX), a.unit);
        if (part.axis !== 'y') changes.x = angle(dx, box.width, part.x);
        if (part.axis !== 'x') changes.y = angle(dy, box.height, part.y);
      }
      this.#edit(index, changes, settle);
    });
  }

  /** The arrow keys on a pad: translate by a step, scale by 0.05, skew by a degree; Shift for more. */
  #nudge(event: KeyboardEvent, index: number): void {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const part = this.parts[index];
    if (!dir || !part?.fn) return;
    event.preventDefault();
    const [h, v] = dir;
    const changes: Partial<TransformPart> = {};
    if (part.fn === 'translate') {
      const by = (a: Amount, d: number): Amount => ({ value: roundTo(a.value + d * stepOf(a.unit) * (event.shiftKey ? 10 : 1), stepOf(a.unit)), unit: a.unit });
      if (h && part.axis !== 'y') changes.x = by(part.x, h);
      if (v && part.axis !== 'x') changes.y = by(part.y, v);
    } else if (part.fn === 'scale') {
      const step = event.shiftKey ? 0.25 : 0.05;
      // Right and up grow it; left and down shrink it.
      const by = (a: Amount, d: number): Amount => ({ value: roundTo(a.value + d * step * (a.value < 0 ? -1 : 1), 0.01), unit: a.unit });
      const grow = h || -v;
      if (part.axis === 'y') changes.y = by(part.y, grow);
      else if (part.axis === 'x' || part.linked) changes.x = by(part.x, grow);
      else if (h) changes.x = by(part.x, h);
      else changes.y = by(part.y, -v);
    } else if (part.fn === 'skew') {
      const by = (a: Amount, d: number): Amount => angleIn(degreesOf(a) + d * (event.shiftKey ? 10 : 1), a.unit);
      if (h && part.axis !== 'y') changes.x = by(part.x, h);
      if (v && part.axis !== 'x') changes.y = by(part.y, v);
    }
    if (Object.keys(changes).length) this.#edit(index, changes, true);
  }

  /** Turn the dial: the angle from its middle to the pointer, between -180° and 180°. */
  #dragDial(event: PointerEvent, index: number): void {
    const dial = event.currentTarget as HTMLElement;
    this.#follow(event, (at, settle) => {
      const part = this.parts[index];
      if (!part) return;
      const rect = dial.getBoundingClientRect();
      let angle = (Math.atan2(at.clientY - (rect.top + rect.height / 2), at.clientX - (rect.left + rect.width / 2)) * 180) / Math.PI + 90;
      angle = ((((angle + 180) % 360) + 360) % 360) - 180;
      angle = at.shiftKey ? Math.round(angle / 15) * 15 : Math.round(angle);
      this.#setAmount(index, 'x', angleIn(angle, part.x.unit), settle);
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'heo-transform-editor': HeoTransformEditor;
  }
}
