import { css, html, nothing, type TemplateResult } from 'lit';
import { customElement, query, state } from 'lit/decorators.js';
import { labelFor, visualBox } from '../../core/dom.js';
import type { RunOutcome } from '../../core/ai/session.js';
import type { AiSentRequest } from '../../core/ai/transport.js';
import { copyToClipboard } from '../../core/design-system.js';
import { placeOutcome } from '../../core/cascade-places.js';
import { mediaLabel } from '../../core/breakpoints.js';
import type { AiReviewItem } from '../../core/editor.js';
import { cardHeaderStyles, renderUses } from '../panels/class-editor.js';
import { ladderStyles, renderLadder, renderResult } from '../panels/styles/ladder.js';
import { AI_CONTEXT_LABELS, AI_QUICK_ACTIONS, describeTransport } from '../../core/ai/types.js';
import { listen, unlisten } from '../../core/shield.js';
import { shallowArrayEquals, StoreController } from '../../core/store.js';
import { HeoElement } from '../context.js';
import { icon } from '../icons.js';
import { anchoredStyle, PopoverPlacer } from '../place.js';
import { baseStyles, surfaceStyles } from '../theme.js';
import { field, FormErrors } from '../form-errors.js';

/**
 * Editing one element by describing the change.
 *
 * Anchored to the element rather than parked in the dock, and that placement is the feature: the
 * thing being changed and the sentence describing it are in the same glance, so "make this
 * quieter" has an unambiguous *this*. A prompt box in a side panel would need the user to hold
 * the selection in their head.
 *
 * Three states, and the transitions between them are most of the design.
 *
 * **Nothing configured.** The default, and it stays the default: an editor that shipped with a
 * model attached would send somebody's page somewhere without being asked. So the empty state
 * explains what the feature does and offers the one action that turns it on.
 *
 * **Ready.** A title row naming the model (a pill that cycles through the providers, beside the
 * settings gear), the input, the suggestions (which fill the box) and Send under it, then the Context section:
 * what the request may see and touch. All of it one click from the prompt, because all of it
 * changes the answer. With several elements selected, the request is made for each of them.
 *
 * **Afterwards.** The run's own account of itself: what it did, what it declined, and what
 * reached past this element. That last part is why the transcript exists rather than a toast —
 * "`.card` changed, 12 elements use it" is a thing to read and decide about, and a toast is a
 * thing that disappears.
 */
@customElement('heo-ai-menu')
export class HeoAiMenu extends HeoElement {
  static override styles = [
    baseStyles,
    surfaceStyles,
    // The review reuses the Styles panel's cascade ladder, its result line and its reach pills.
    ladderStyles,
    cardHeaderStyles,
    css`
      :host {
        position: fixed;
        z-index: 16;
        pointer-events: auto;
      }
      /*
       * Positioned itself, because the placement is written onto it.
       *
       * The host is fixed with no offsets, so it collapses to a zero-size box at its static
       * position at the top of the overlay. Without a position here the top and left the placer
       * computes have nothing to apply to, and the popover renders in the corner of the page —
       * which is exactly what it did.
       */
      .pop {
        position: fixed;
        display: flex;
        flex-direction: column;
        width: 320px;
        max-height: min(70vh, 460px);
        border-radius: var(--heo-r-md);
        overflow: hidden;
        animation: in var(--heo-fast);
      }
      @keyframes in {
        from {
          opacity: 0;
          transform: translateY(-3px);
        }
      }

      /*
       * The title row: what this is, what it edits, and which model answers. Stays put while the
       * body scrolls, so the model and its settings are always one click away.
       */
      header {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 6px 6px 6px 10px;
        border-bottom: 1px solid var(--heo-line);
      }
      header .title {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 6px;
        color: var(--heo-text);
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }
      header .title svg {
        color: var(--heo-accent);
      }
      /* What it edits, in the quick menu's head ink: the element's label, or how many. */
      header .target {
        flex: 0 1 auto;
        min-width: 0;
        overflow: hidden;
        color: var(--heo-text-dim);
        font-family: var(--heo-mono);
        font-size: 10.5px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      header .spacer {
        flex: 1 1 auto;
      }
      /*
       * The model, as a pill that cycles: the unit chip of a length field, the same size, fill and
       * ink, and the same gesture (a click for the next, Shift+click for the previous). With one
       * provider there is nothing to cycle, so it is the same pill as a plain label.
       */
      .model {
        flex: 0 1 auto;
        min-width: 0;
        max-width: 150px;
        height: 20px;
        padding: 0 6px;
        overflow: hidden;
        border: 0;
        border-radius: 5px;
        background: var(--heo-hover);
        color: var(--heo-text-dim);
        font-family: var(--heo-mono);
        font-size: 10px;
        line-height: 20px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      button.model {
        cursor: pointer;
      }
      button.model:hover:not(:disabled) {
        background: var(--heo-active);
        color: var(--heo-text);
      }
      button.model:disabled {
        cursor: not-allowed;
      }

      /*
       * The body scrolls, not the popover: with the title fixed above it, a long transcript or an
       * error from the network is scrolled to rather than cut off at the popover's edge.
       */
      .body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
      }

      form {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 10px 10px 10px;
      }
      textarea {
        width: 100%;
        min-height: 56px;
        max-height: 160px;
        padding: 7px 8px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
        color: var(--heo-text);
        font: inherit;
        font-size: 11.5px;
        line-height: 1.5;
        resize: vertical;
      }
      textarea:focus-visible {
        border-color: var(--heo-accent-line);
        outline: none;
      }
      textarea::placeholder {
        color: var(--heo-text-faint);
      }

      /* The row under the input: the suggestions, and Send at the end of it. */
      .row {
        display: flex;
        align-items: flex-start;
        gap: 6px;
      }
      .row .quick {
        flex: 1 1 auto;
        min-width: 0;
      }
      .row .send {
        flex: 0 0 auto;
        margin-left: auto;
      }

      /*
       * The section heading, in the quick menu's: this popover opens from that menu, and the two
       * label their sections alike.
       */
      .context {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin: 3px -10px 0;
        padding: 8px 10px 0;
        border-top: 1px solid var(--heo-line);
      }
      .group {
        color: var(--heo-text-dim);
        font-size: 9.5px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      /*
       * The suggestions, which fill the box rather than send.
       *
       * Squarer and slightly larger than the scope chips below, because they do something rather
       * than describe something — two rows of identical pills either side of the box would read
       * as one control with eight settings.
       */
      .quick {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .chip {
        padding: 3px 8px;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-raised);
        box-shadow: var(--heo-inset);
        color: var(--heo-text-dim);
        font: inherit;
        font-size: 10.5px;
        white-space: nowrap;
        cursor: pointer;
        transition:
          background var(--heo-fast),
          color var(--heo-fast),
          border-color var(--heo-fast);
      }
      .chip:hover:not(:disabled) {
        border-color: var(--heo-accent-line);
        background: var(--heo-hover);
        color: var(--heo-text);
      }
      .chip:disabled {
        border-style: dashed;
        background: transparent;
        color: var(--heo-text-disabled);
        cursor: not-allowed;
      }

      .scopes {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        align-items: center;
      }
      /*
       * What the request describes, as switches over the bundle.
       *
       * A button rather than a checkbox and a label, because at this size a native control plus
       * its text is three times the ink for the same one-bit answer — and these have to sit four
       * to a 320px row without becoming a second paragraph.
       */
      .scope {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px 2px 5px;
        border: 1px solid var(--heo-line);
        border-radius: 999px;
        background: transparent;
        color: var(--heo-text-faint);
        font: inherit;
        font-size: 9.5px;
        white-space: nowrap;
        cursor: pointer;
        transition:
          background var(--heo-fast),
          border-color var(--heo-fast),
          color var(--heo-fast);
      }
      .scope:hover:not(:disabled):not(.fixed) {
        border-color: var(--heo-line-strong);
        color: var(--heo-text);
      }
      .scope:disabled {
        border-style: dashed;
        color: var(--heo-text-disabled);
        cursor: not-allowed;
      }
      .scope.on {
        border-color: var(--heo-accent-line);
        background: var(--heo-accent-soft);
        color: var(--heo-accent);
      }
      /* The element is always sent, so its chip is a statement and does not invite a press. */
      .scope.fixed {
        cursor: default;
      }

      /* The empty state. Deliberately the largest thing in the popover when it applies. */
      .intro {
        padding: 4px 10px 12px;
      }
      .intro p {
        margin: 8px 0 10px;
        color: var(--heo-text-dim);
        font-size: 11px;
        line-height: 1.55;
      }

      .log {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 0 10px 10px;
      }
      .said {
        margin: 0 0 3px;
        color: var(--heo-text);
        font-size: 11.5px;
        line-height: 1.5;
      }
      .entry {
        display: flex;
        align-items: flex-start;
        gap: 5px;
        color: var(--heo-text-dim);
        font-size: 10.5px;
        line-height: 1.5;
      }
      .entry .g {
        flex: 0 0 auto;
        margin-top: 2px;
      }
      .entry.done .g {
        color: var(--heo-ok, var(--heo-accent));
      }
      .entry.skipped .g,
      .entry.refused .g {
        color: var(--heo-text-faint);
      }
      /* A side effect is the one line here somebody has to act on, so it is the one line
         that does not look like the others. */
      .caveat {
        display: flex;
        align-items: flex-start;
        gap: 5px;
        padding: 5px 7px;
        border: 1px solid color-mix(in oklab, var(--heo-warn) 40%, transparent);
        border-radius: var(--heo-r-sm);
        background: color-mix(in oklab, var(--heo-warn) 9%, transparent);
        color: var(--heo-text);
        font-size: 10.5px;
        line-height: 1.5;
      }
      .caveat .g {
        flex: 0 0 auto;
        margin-top: 1px;
        color: var(--heo-warn);
      }
      .note {
        color: var(--heo-text-faint);
        font-size: 10px;
        line-height: 1.5;
      }
      /*
       * What was sent, behind a disclosure: the Styles panel's fine-tuning toggle (accent ink, a
       * chevron, no chrome), since it is extra detail and not part of the run's account.
       */
      .more {
        display: inline-flex;
        align-self: flex-start;
        align-items: center;
        gap: 4px;
        margin: 2px 0 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--heo-accent-text);
        font: inherit;
        font-size: 11.5px;
        cursor: pointer;
      }
      .sent {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .request {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .request-head {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .request-head .src {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* The messages as text, in the box the prompt is typed in: sunken, ruled, monospace. */
      pre.sent-text {
        max-height: 180px;
        margin: 0 0 4px;
        padding: 7px 8px;
        overflow: auto;
        border: 1px solid var(--heo-line);
        border-radius: var(--heo-r-sm);
        background: var(--heo-sunken);
        color: var(--heo-text-dim);
        font-family: var(--heo-mono);
        font-size: 10.5px;
        line-height: 1.5;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      pre.sent-text:focus-visible {
        border-color: var(--heo-accent-line);
      }
      /* The held style changes: each a property and the ladder of where it goes. */
      .review {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 2px -10px 0;
        padding: 8px 10px 0;
        border-top: 1px solid var(--heo-line);
      }
      .pending {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .pending .change {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        color: var(--heo-text);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* Where a change is written: the file, then the existing or new rule. The source line of a
         Styles panel row, on a line of its own. */
      .src.where {
        display: block;
        overflow-wrap: anywhere;
      }
      .pending .acts {
        display: flex;
        gap: 6px;
        margin-top: 4px;
      }
      .undo {
        align-self: flex-start;
      }
    `,
  ];

  protected state = new StoreController(
    this,
    this.editor.store,
    (s) =>
      [
        s.selected,
        // A group's menu says how many it edits, and sits by the member it was opened from.
        s.selection,
        s.aiMenuAnchor,
        s.aiMenuOpen,
        s.aiSettingsOpen,
        s.aiOutcome,
        s.aiRequests,
        s.aiReview,
        s.aiDraft,
        // The run's Undo is offered only while its step is the one undo takes back.
        s.canUndo,
        s.revision,
        // The confirmation a shared place asks: the menu stays open beneath it.
        s.confirm,
        s.aiBusy,
        // A fresh object per change, so reference comparison in the slice is enough. Omitting it
        // is the bug that made the menu render stale — see the note on the overlay root's slice.
        s.aiContextScope,
        s.geometry,
        s.registry,
      ] as const,
    shallowArrayEquals,
  );

  /**
   * What is typed, in the store with the rest of the session, so closing the menu and opening it
   * again on the same selection finds it where it was left.
   */
  private get draft(): string {
    return this.state.value.aiDraft;
  }
  private set draft(text: string) {
    this.editor.setAiDraft(text);
  }
  /** Where the popover sits, written from `updated` once its real height is known. */
  @state() private popStyle = '';
  /** Whether "Sent to the model" is expanded. Kept across runs while the menu stays open. */
  @state() private sentOpen = false;
  /** The place picked for each held style change, by its id; unpicked ones go to their default. */
  @state() private reviewPicks = new Map<string, string>();

  @query('textarea') private field?: HTMLTextAreaElement;

  /**
   * Placed from a measurement, not an estimate.
   *
   * The first version placed once during render with an assumed height, and the assumption was
   * wrong in the case that matters: an element low on the page has no room below it, so the
   * popover flips above — and flipping above from a guessed height put it off the top of the
   * viewport. The shared placer measures the content once per change and repositions without
   * re-reading, which is what keeps this out of the read-write-read loop that shape invites.
   */
  readonly #placer = new PopoverPlacer();

  override connectedCallback(): void {
    super.connectedCallback();
    // Anywhere outside puts it away, which is what a popover anchored to a page element has to
    // do — there is no scrim to click, and the page behind it is still live.
    listen(document, 'pointerdown', this.#outside, true);
    listen(document, 'keydown', this.#key, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    unlisten(document, 'pointerdown', this.#outside, true);
    unlisten(document, 'keydown', this.#key, true);
  }

  override firstUpdated(): void {
    // Focus lands in the input, because there is exactly one thing to do here and it is typing.
    this.field?.focus({ preventScroll: true });
  }

  /** What the content was last measured with, so a change to any of it is measured again. */
  #measuredFor: readonly unknown[] = [];

  override updated(changed: Map<string, unknown>): void {
    /*
     * The transcript arriving changes the height, so the measurement has to be retaken — a run
     * that adds four lines to the popover would otherwise overflow the box it was placed in.
     *
     * By the fields that change the content, compared here. This used to test changed.has('state'),
     * which never holds: the store controller is not a reactive property, so only the draft ever
     * re-measured, and an error arriving after Send was cut off at the height measured before it.
     */
    const s = this.state.value;
    const content = [s.aiDraft, s.aiOutcome, s.aiRequests, s.aiReview, this.reviewPicks, s.aiBusy, s.aiContextScope, s.registry, s.selection, s.aiMenuAnchor];
    if (changed.has('sentOpen') || !shallowArrayEquals(content, this.#measuredFor)) {
      this.#measuredFor = content;
      this.#placer.invalidate();
    }
    this.#position();
  }

  /** The element the popover sits by: the member it was opened from, or the primary. */
  #anchor(): HTMLElement | null {
    const { selected, selection, aiMenuAnchor } = this.state.value;
    return aiMenuAnchor && aiMenuAnchor.isConnected && selection.includes(aiMenuAnchor) ? aiMenuAnchor : selected;
  }

  #position(): void {
    const anchor = this.#anchor();
    if (!anchor?.isConnected) return;
    const box = visualBox(anchor);
    const style = this.#placer.style(
      this.renderRoot.querySelector<HTMLElement>('.pop'),
      {
        anchor: new DOMRect(box.left, box.top, box.width, box.height),
        minWidth: 320,
        estimate: 220,
      },
      // The title and the body's full height: the body scrolls, so the popover never overflows.
      (pop) => {
        const head = pop.querySelector('header')?.offsetHeight ?? 0;
        const body = pop.querySelector<HTMLElement>('.body')?.scrollHeight ?? 0;
        // The 1px border, top and bottom.
        return head + body + 2;
      },
    );
    if (style !== null) this.popStyle = style;
  }

  #outside = (event: Event): void => {
    if (event.composedPath().includes(this)) return;
    // The confirmation a held change asks for is answered over this menu, not away from it.
    if (this.state.value.confirm) return;
    // The settings dialog is modal and lives elsewhere in the tree; a click in it must not be
    // read as a click away from this.
    if (this.state.value.aiSettingsOpen) return;
    this.editor.setAiMenu(false);
  };

  #key = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || this.state.value.aiSettingsOpen || this.state.value.confirm) return;
    /*
     * Escape stops a run before it closes the menu.
     *
     * Two things to cancel and one key, so the more urgent wins: a request in flight is
     * spending money and changing the page, and closing the popover would leave it doing both
     * with nothing on screen to stop it.
     */
    event.stopPropagation();
    event.preventDefault();
    if (this.state.value.aiBusy) this.editor.stopAi();
    else this.editor.setAiMenu(false);
  };

  /** The request box: something has to be asked. See `form-errors.ts`. */
  protected promptForm = new FormErrors(this, () =>
    this.draft.trim() ? [] : [{ field: 'ai-prompt', message: 'Describe the change you want.' }],
  );

  /** Send what is in the box. */
  #send(): void {
    if (this.state.value.aiBusy) return;
    if (!this.promptForm.submit()) return;
    const asked = this.draft.trim();
    // Kept, not cleared: a request that comes back with nothing useful is one the user wants to
    // rephrase rather than retype.
    void this.editor.promptAi(asked);
  }

  /**
   * A suggestion fills the box and stops there: nothing is sent until Send or Enter.
   *
   * It used to send at once, so one click spent a request (once per member, in a group) on a
   * sentence the user had not read. Now it is a starting point to read, adjust or send as is. Focus
   * goes to the box with the caret at the end, so Enter sends it and typing extends it.
   */
  #prefill(prompt: string): void {
    if (this.state.value.aiBusy) return;
    this.draft = prompt;
    void this.updateComplete.then(() => {
      const box = this.field;
      if (!box) return;
      box.focus({ preventScroll: true });
      box.setSelectionRange(box.value.length, box.value.length);
    });
  }

  override render(): TemplateResult | typeof nothing {
    const { selected, aiMenuOpen } = this.state.value;
    if (!aiMenuOpen || !selected?.isConnected) return nothing;

    /*
     * The first paint uses an estimate; `updated` replaces it with a measurement.
     *
     * Two passes rather than one because the popover does not exist until it renders, which is
     * the same reason every other popover here places twice.
     */
    const box = visualBox(this.#anchor() ?? selected);
    const style =
      this.popStyle ||
      anchoredStyle({
        anchor: new DOMRect(box.left, box.top, box.width, box.height),
        minWidth: 320,
        estimate: 220,
      });

    /*
     * The settings are deliberately *not* rendered here.
     *
     * They were, and it was wrong twice over. This popover is a fixed box with
     * `overflow: hidden`, so a full-screen dialog nested inside it is clipped to 320px and
     * positioned against the popover rather than the viewport — which is exactly what it looked
     * like: a modal squeezed into the corner of a popover. And it is the wrong relationship
     * anyway. Configuring a provider is a task of its own, not a step inside this prompt, so it
     * belongs at the overlay root beside every other dialog. See `overlay-root`.
     */
    const configured = this.editor.ai.configured;
    return html`<div class="pop surface" style=${style} @pointerdown=${(e: Event) => e.stopPropagation()}>
      ${this.#renderHeader(configured)}
      <div class="body">${configured ? this.#renderReady() : this.#renderIntro()}</div>
    </div>`;
  }

  /** What this popover edits: the element, or how many when it edits a group. */
  #targetLabel(): string {
    const { selected, selection } = this.state.value;
    const members = selection.filter((one) => one.isConnected);
    if (members.length > 1) return `${members.length} elements`;
    return selected ? labelFor(selected) : '';
  }

  /**
   * The title, what it edits, the model and its settings. The model and the gear only once there
   * is a provider: before that the body's own button is the way in.
   */
  #renderHeader(configured: boolean): TemplateResult {
    const busy = this.state.value.aiBusy;
    const set = this.editor.ai.active;
    const sets = this.editor.ai.list();
    const status = set ? this.editor.ai.keyStatus(set.id) : null;
    // Where the key lives was the header's whole text; it is the pill's tooltip now, beside the
    // model it is about.
    const where = set ? describeTransport(set, status?.persistence ?? 'none').detail : '';
    const cycles = sets.length > 1;
    const tip = set
      ? `${set.label}: ${set.model}. ${where}${cycles ? ' Click for the next provider, Shift+click for the previous.' : ''}`
      : '';
    return html`<header>
      <span class="title">${icon('sparkle', 12)} Edit with AI</span>
      <span class="target" title=${this.#targetLabel()}>${this.#targetLabel()}</span>
      <span class="spacer"></span>
      ${configured && set
        ? cycles
          ? html`<button
              class="model"
              type="button"
              aria-label=${`Model: ${set.model}, from ${set.label}. Switch provider`}
              title=${tip}
              ?disabled=${busy}
              @click=${(event: MouseEvent) => this.#cycleProvider(event.shiftKey ? -1 : 1)}
            >
              ${set.model}
            </button>`
          : html`<span class="model" title=${tip}>${set.model}</span>`
        : nothing}
      ${configured
        ? html`<button
            class="btn icon ghost sm"
            type="button"
            aria-label="Settings"
            title="Providers, keys and what the AI may change"
            @click=${() => this.editor.setAiSettings(true)}
          >
            ${icon('settings', 12)}
          </button>`
        : nothing}
    </header>`;
  }

  /** The next provider in the user's order (or the previous), wrapping at either end. */
  #cycleProvider(step: 1 | -1): void {
    const sets = this.editor.ai.list();
    if (sets.length < 2) return;
    const at = Math.max(0, sets.findIndex((one) => one.id === this.editor.ai.active?.id));
    const next = sets[(at + step + sets.length) % sets.length];
    this.editor.ai.activate(next.id);
  }

  /**
   * Before a model is connected.
   *
   * Says what the feature does and what it costs, then offers the single next step. The sentence
   * about nothing being sent is there because "AI" in a page editor raises that question
   * immediately, and answering it unprompted is cheaper than being asked.
   */
  #renderIntro(): TemplateResult {
    const many = this.state.value.selection.length > 1;
    return html`<div class="intro">
      <p>
        Describe a change and it edits ${many ? 'each selected element\'s' : 'this element\'s'} text and styles. Bring your own model —
        nothing is sent anywhere until you set one up.
      </p>
      <button
        class="btn primary sm"
        type="button"
        @click=${() => this.editor.setAiSettings(true)}
      >
        ${icon('settings', 12)} Set up a model
      </button>
    </div>`;
  }

  #renderReady(): TemplateResult {
    const busy = this.state.value.aiBusy;
    const outcome = this.state.value.aiOutcome;
    const set = this.editor.ai.active;
    const missing = Boolean(set && !this.editor.ai.ready(set));
    const many = this.state.value.selection.length > 1;

    return html`
      <form
        @submit=${(event: Event) => {
        event.preventDefault();
        this.#send();
      }}
      >
        <textarea
          ${field(this.promptForm, 'ai-prompt', { required: true })}
          .value=${this.draft}
          placeholder=${many ? 'Describe a change for each of them' : 'Describe a change in text or style'}
          aria-label=${many ? 'Describe a change for each selected element' : 'Describe a change in text or style'}
          ?disabled=${busy}
          @input=${(event: Event) => {
        this.draft = (event.target as HTMLTextAreaElement).value;
      }}
          @keydown=${(event: KeyboardEvent) => {
        // Enter sends, Shift+Enter breaks the line. A prompt is usually one sentence, so
        // the common case is the one that costs no modifier.
        if (event.key !== 'Enter' || event.shiftKey) return;
        event.preventDefault();
        this.#send();
      }}
        ></textarea>
        ${this.promptForm.error('ai-prompt')}

        ${missing
        ? html`<p class="note">
              ${set?.label} needs an API key before it can be used.
              <button
                class="btn link sm"
                type="button"
                @click=${() => this.editor.setAiSettings(true)}
              >
                Add one
              </button>
            </p>`
        : nothing}

        <!--
          Below the box, with Send at the end of the row: the box is where the eye lands first,
          since focus is there, and a suggestion fills it for the user to read before sending.
        -->
        <div class="row">
          <div class="quick" role="group" aria-label="Common requests">
            ${AI_QUICK_ACTIONS.map(
          (action) => html`<button
                class="chip"
                type="button"
                ?disabled=${busy || missing}
                title=${action.prompt}
                @click=${() => this.#prefill(action.prompt)}
              >
                ${action.label}
              </button>`,
        )}
          </div>
          ${busy
        ? html`<button class="btn sm send" type="button" @click=${() => this.editor.stopAi()}>
                ${icon('close', 11)} Stop
              </button>`
        : html`<button
                class="btn primary sm send"
                type="submit"
                ?disabled=${missing}
                title=${missing ? 'This provider needs an API key first' : 'Send'}
              >
                ${icon('sparkle', 11)} Send
              </button>`}
        </div>

        ${this.#renderScopes()}
      </form>

      ${outcome
        ? this.#renderOutcome(outcome)
        // While it waits for a reply, what was sent is already known, and is the thing to check.
        : this.state.value.aiRequests.length
          ? html`<div class="log">${this.#renderSent()}</div>`
          : nothing}
    `;
  }

  /**
   * What this request may reach — the whole permission model, on four chips.
   *
   * On means the model is shown it and may change it. Off means neither. One switch rather than
   * two, and no third "ask me" state, because both of those were tried: permission used to be a
   * standing per-provider setting that travelled in the design-system seed, with a separate
   * per-request control over the payload. They could disagree — a user unticked CSS rules and the
   * AI wrote one anyway — and the standing half needed an "ask" state that then interrupted to ask
   * about something set moments earlier.
   *
   * Here, beside the box, is where it belongs: the answer is about the sentence being typed, and
   * changing it costs one click. Minimal by default, because rewording a heading needs none of the
   * cascade and sending it anyway pays for tokens nobody wanted while granting edit rights over
   * the result.
   */
  #renderScopes(): TemplateResult | typeof nothing {
    if (!this.editor.ai.active) return nothing;
    const include = this.state.value.aiContextScope;
    const busy = this.state.value.aiBusy;

    return html`<div class="context">
      <div class="group">Context</div>
      <div class="scopes" role="group" aria-label="What this request may change">
      ${AI_CONTEXT_LABELS.map((entry) => {
      if (entry.key === 'element') {
        // A group request describes each member to the model in turn, so the chip says so.
        const many = this.state.value.selection.length > 1;
        return html`<span class="scope on fixed" title=${entry.hint}>
            ${icon('check', 9)} ${many ? 'Each element' : entry.label}
          </span>`;
      }
      const key = entry.key;
      const on = include[key];
      // One sentence, because there is one thing to say: it is either in scope or it is not.
      // The parent is context only: shown when on, never changed either way.
      const reach = key === 'parent'
        ? on ? ' On: shown to the model.' : ' Off: not shown.'
        : on
          ? ' On: in the style block, and the reply may change them.'
          : ' Off: not sent, and not changeable. Everything inside the element still is.';
      return html`<button
          class=${`scope${on ? ' on' : ''}`}
          type="button"
          role="switch"
          aria-checked=${on ? 'true' : 'false'}
          ?disabled=${busy}
          title=${`${entry.hint}${reach}`}
          @click=${() => this.editor.setAiContextScope(key, !on)}
        >
          ${on ? icon('check', 9) : icon('plus', 9)} ${entry.label}
        </button>`;
    })}
      </div>
    </div>`;
  }

  /**
   * Exactly what the model was given, for debugging a request: the system prompt and the message
   * (the request, then the element's context), one block per element asked about. Collapsed by
   * default, under the transcript, because it is long and most runs need none of it.
   */
  #renderSent(): TemplateResult | typeof nothing {
    const requests = this.state.value.aiRequests;
    if (!requests.length) return nothing;
    const many = requests.length > 1;
    const open = this.sentOpen;
    return html`
      <button
        class="more"
        type="button"
        aria-expanded=${open ? 'true' : 'false'}
        aria-controls="sent"
        @click=${() => {
        this.sentOpen = !open;
      }}
      >
        ${many ? `Sent to the model (${requests.length} requests)` : 'Sent to the model'}
        ${icon(open ? 'chevronUp' : 'chevronDown', 10)}
      </button>
      ${open
        ? html`<div class="sent" id="sent">
            ${requests.map((request, index) => this.#renderRequest(request, many ? index + 1 : 0))}
          </div>`
        : nothing}
    `;
  }

  #renderRequest(request: AiSentRequest, number: number): TemplateResult {
    const name = number ? `Request ${number}, ${request.target}` : 'Request';
    return html`<div class="request" data-target=${request.target}>
      <div class="request-head">
        <span class="group">${number ? `Request ${number} · ${request.target}` : 'Request'}</span>
        <span class="src" title=${`${request.provider}: ${request.model}`}>${request.provider} · ${request.model}</span>
        <button
          class="btn ghost sm"
          type="button"
          aria-label=${`Copy ${name}`}
          title="Copy the system prompt and the message"
          @click=${async () => {
        const ok = await copyToClipboard(sentAsText(request));
        this.editor.notify(ok ? 'Request copied.' : 'Could not copy.', ok ? 'success' : 'error');
      }}
        >
          ${icon('copy', 11)} Copy
        </button>
      </div>
      ${request.custom
        ? html`<p class="note">
            This page uses its own transport. It was given this prompt and context, and may send
            them differently; these are the messages the built-in one sends.
          </p>`
        : nothing}
      <span class="group">System</span>
      <pre class="sent-text" tabindex="0" aria-label=${`${name}: system prompt`}>${request.system}</pre>
      <span class="group">Message</span>
      <pre class="sent-text" tabindex="0" aria-label=${`${name}: message`}>${request.user}</pre>
    </div>`;
  }

  /**
   * The run's account of itself.
   *
   * Ordered by what the reader needs: the summary, then anything that reached past this element,
   * then the itemised list. Side effects come before the detail because they are the part that
   * might need undoing, and burying them under six lines of "set padding" is how a shared class
   * gets changed without anybody noticing.
   */
  #renderOutcome(outcome: RunOutcome): TemplateResult {
    const glyph = { done: 'check', skipped: 'minus', refused: 'alert' } as const;
    return html`<div class="log">
      <p class="said">${outcome.summary}</p>

      ${outcome.warnings.map(
      (warning) => html`<span class="caveat">${icon('alert', 11)}<span>${warning}</span></span>`,
    )}

      ${outcome.entries
        // A failure is the run's summary and also its last line; said once, as the summary.
        .filter((entry) => !(outcome.failure && entry.outcome === 'refused' && entry.text === outcome.failure
          && outcome.summary.startsWith(outcome.failure)))
        .map(
          (entry) => html`<span class=${`entry ${entry.outcome}`}>
          <span class="g">${icon(glyph[entry.outcome], 10)}</span>
          <span>
            ${entry.text}
            ${(entry.notes ?? []).length
              ? html`<span class="note"> — ${(entry.notes ?? []).join('; ')}</span>`
              : nothing}
            ${entry.where ? html`<span class="src where" data-where>${entry.where}</span>` : nothing}
          </span>
        </span>`,
        )}

      ${outcome.applied && (!outcome.label || this.editor.history.undoLabel === outcome.label)
        ? html`<button
            class="btn sm undo"
            type="button"
            title="Take the whole run back in one step"
            @click=${() => {
            this.editor.undo();
            this.editor.setAiMenu(false);
          }}
          >
            ${icon('undo', 11)} Undo ${outcome.applied}
            change${outcome.applied === 1 ? '' : 's'}
          </button>`
        : nothing}
      ${this.#renderReview()}
      ${this.#renderSent()}
    </div>`;
  }

  /**
   * The style changes held back because they would reach other elements: one per property, each
   * with the Styles panel's cascade ladder for where it goes, the place it would go to picked, and
   * the ladder's own result line under the pick (whether it applies there, what it beats, how many
   * elements it changes). Apply writes it there, asking first when the place is shared; Skip drops
   * it. The ladder is the same component the panel's cascade menu draws, so the two read alike.
   */
  #renderReview(): TemplateResult | typeof nothing {
    const items = this.state.value.aiReview.filter((item) => item.element.isConnected);
    if (!items.length) return nothing;
    const many = new Set(items.map((item) => item.element)).size > 1;
    return html`<div class="review" role="group" aria-labelledby="review-heading">
      <div class="group" id="review-heading">Review changes</div>
      <p class="note">
        These would change other elements too. Pick where each style goes; anything shared asks first.
      </p>
      ${items.map((item) => this.#renderReviewItem(item, many))}
    </div>`;
  }

  /**
   * A definition the element depends on (a `@keyframes`, a design token): it lives in one place,
   * so there is no ladder, only what changes, where it is written and how widely it is used.
   */
  #renderDefinitionItem(item: Extract<AiReviewItem, { kind: 'definition' }>, many: boolean): TemplateResult {
    return html`<div class="pending" data-review=${item.id} data-definition=${item.title}>
      <div class="request-head">
        <span class="mono change" title=${item.title}>${item.title}</span>
        ${renderUses(item.reach)}
        ${many ? html`<span class="src">${labelFor(item.element)}</span>` : nothing}
      </div>
      <p class="note">${item.summary}.</p>
      <span class="src where" data-where>${item.where}</span>
      <div class="acts">
        <button
          class="btn sm"
          type="button"
          data-apply
          title=${`Asks first: used ${item.reach} times`}
          @click=${() => this.editor.applyAiReview(item.id)}
        >
          Apply to ${item.reach} uses…
        </button>
        <button class="btn ghost sm" type="button" data-skip @click=${() => this.editor.skipAiReview(item.id)}>
          Skip
        </button>
      </div>
    </div>`;
  }

  #renderReviewItem(item: AiReviewItem, many: boolean): TemplateResult {
    if (item.kind === 'definition') return this.#renderDefinitionItem(item, many);
    const { places, picked, cond } = this.editor.aiReviewPlaces(item);
    const { property, value } = item.change;
    const key = this.reviewPicks.get(item.id) ?? picked?.key ?? places[0]?.key ?? '';
    const model = this.editor.elementModel(item.element);
    const condition = [item.change.media ? mediaLabel(item.change.media) : '', item.change.state].filter(Boolean).join(' ');
    const pick = (next: string): void => {
      const picks = new Map(this.reviewPicks);
      picks.set(item.id, next);
      this.reviewPicks = picks;
    };
    return html`<div class="pending" data-review=${item.id} data-property=${property}>
      <div class="request-head">
        <span class="mono change" title=${`${property}: ${value || '(removed)'}`}>${property}: ${value || html`<i>removed</i>`}</span>
        ${condition ? html`<span class="src">${condition}</span>` : nothing}
        ${many ? html`<span class="src">${labelFor(item.element)}</span>` : nothing}
      </div>
      ${places.length
        ? renderLadder({
          property,
          label: 'Where it goes',
          places,
          picked: key,
          onPick: (place) => pick(place.key),
          inactive: [],
          open: (place) => html`${renderResult({
            place,
            outcome: placeOutcome(model, property, cond, place, /!\s*important\s*$/i.test(value)),
            wouldApplyImportant: false,
            important: /!\s*important\s*$/i.test(value),
            onMakeImportant: () => undefined,
          })}
            <span class="src where" data-where>${this.editor.placeWhere(place)}</span>
            <div class="acts">
              <button
                class=${`btn sm ${place.reach > 1 ? '' : 'primary'}`}
                type="button"
                data-apply
                title=${place.reach > 1 ? `Asks first: ${place.reach} elements change` : 'Only this element changes'}
                @click=${() => this.editor.applyAiReview(item.id, place.key)}
              >
                ${place.reach > 1 ? `Apply to ${place.reach} elements…` : 'Apply'}
              </button>
              <button class="btn ghost sm" type="button" data-skip @click=${() => this.editor.skipAiReview(item.id)}>
                Skip
              </button>
            </div>`,
        })
        : html`<p class="note">Nowhere this request may write can hold it.
            <button class="btn ghost sm" type="button" data-skip @click=${() => this.editor.skipAiReview(item.id)}>Skip</button></p>`}
    </div>`;
  }
}

/** One request's messages as plain text, for the clipboard. */
function sentAsText(request: AiSentRequest): string {
  return `System:\n${request.system}\n\nMessage:\n${request.user}`;
}

declare global {
  interface HTMLElementTagNameMap {
    'heo-ai-menu': HeoAiMenu;
  }
}
