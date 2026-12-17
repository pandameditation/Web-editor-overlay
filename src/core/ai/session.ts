/**
 * One run of the agent: edits applied one by one, one entry on the undo stack.
 *
 * The edits arrive as broker verdicts — read off the model's returned code by `code.ts`, or handed
 * in directly through `runAiOperations`. Two requirements settle the shape. A run can stop between
 * any two of them, so a half-finished run has to be a coherent state. And one undo has to take the
 * whole thing back, so a run that changed six things cannot be six entries.
 *
 * The resolution is the pattern this codebase already uses twice — `endTextEdit` and
 * `#applyDrop` both mutate first and commit afterwards with `alreadyApplied`. Each operation is
 * built as a `Command` using the *same* factories the panels use, applied immediately, and kept.
 * When the run ends, one composite command is committed whose `apply` replays them all in order
 * and whose `revert` unwinds them in reverse.
 *
 * Building real commands rather than mutating directly is what makes this cheap. Every record
 * the save path needs, every anchor, every summary in the change list comes out of the existing
 * factories, so an AI edit is indistinguishable downstream from the same edit made by hand.
 *
 * Two details that are easy to get wrong and expensive to debug:
 *
 * `withoutProvenance` wraps every application. Without it the runtime observer sees the agent's
 * writes, decides the page's own code produced them, and the save plan then refuses to write
 * the element to a file — the exact failure the provenance machinery exists to prevent, arriving
 * from the one direction it was not watching.
 *
 * `markUserOwned` follows a text rewrite, for the same reason `endTextEdit` calls it. The
 * served-HTML comparison would otherwise find markup in the page that is not in the file and
 * conclude the page generates it, which quietly makes the change unsaveable.
 */

import { refusalFor } from '../content-model.js';
import { domRecorder, revertOps, shadowRootsOf, type DomOp } from '../dom-journal.js';
import { withoutProvenance, markUserOwned } from '../provenance.js';
import { upsertClassCommand, upsertRuleCommand, type CssRegistries } from '../css-commands.js';
import { nextChangeId, type Command, type History } from '../history.js';
import {
  captureIdentity,
  setAttributes,
  setClassList,
  setInnerHTML,
  setStyleProperties,
  type IdentityMap,
} from '../mutations.js';
import { labelFor } from '../dom.js';
import { describeRule, rememberRuleDeclarations, ruleDeclarations } from '../sheets.js';
import { withValue } from '../declaration-list.js';
import { splitCssPriority } from '../css-paste.js';
import { noteRuleEdited } from '../viewport.js';
import type { ChangeRecord, DesignClass, DesignRule } from '../types.js';
import type { PlannedOperation } from './broker.js';
import type { AddDestination } from '../save-plan.js';
import type { AiScopeClass } from './types.js';

/** What the host has to provide for a run to be able to apply anything. */
export interface SessionHost extends CssRegistries {
  history: History;
  /** Called after every applied operation, so panels redraw as the run progresses. */
  changed: () => void;
  /**
   * One declaration written where the Styles panel writes it, as a command not yet committed:
   * the engine's own writer, so a style edit from the AI is the same edit made by hand.
   */
  styleCommand?: (
    write: { dest: AddDestination; property: string; value: string; remove: boolean },
    element: HTMLElement,
  ) => Command | null;
}

/** One line of the run's own account of itself, for the transcript in the menu. */
export interface RunEntry {
  /**
   * `done` for applied, `refused` when the broker would not allow it.
   *
   * `skipped` remains in the union because an aborted run still reports what it never reached; it
   * no longer means "the user said no", since there is nothing left to say no to.
   */
  outcome: 'done' | 'skipped' | 'refused';
  text: string;
  /** Present on `done` when the change reaches past the selected element. */
  sideEffect?: string;
  /** Present when sanitising or validation dropped part of it. */
  notes?: string[];
  /** Where it was written: the file, and the existing or new rule in it. */
  where?: string;
}

/** What a finished run produced, for the UI to show and for a test to assert on. */
export interface RunOutcome {
  /** The model's closing message, or a stand-in when it did not send one. */
  summary: string;
  entries: RunEntry[];
  /** Facts about what was changed beyond the element, derived from what was applied. */
  warnings: string[];
  applied: number;
  refused: number;
  skipped: number;
  /** True when the user stopped it, or when it broke. */
  aborted: boolean;
  /** Why it broke, or null when it did not. */
  failure: string | null;
  /** True when nothing was applied, so nothing was committed either. */
  empty: boolean;
  /** The undo step's label, so a menu reopened later offers Undo only while it is that step. */
  label?: string;
}

/**
 * A run in progress.
 *
 * Holds the element, the commands applied so far, and the transcript. Created per request and
 * discarded when it finishes: nothing about one run is worth carrying into the next, and a
 * long-lived object holding a detached element is how the editor would leak a page.
 *
 * A run over a multi-selection is still one run: the same request is answered once per member,
 * each answer applied to its own member (see `focus`), and the whole of it is one transcript and
 * one entry on the undo stack, as every other group action is.
 */
export class AiRun {
  /** The first element the run edits; `current` is the one it is editing now. */
  readonly element: HTMLElement;
  readonly prompt: string;
  /** Every element the run will edit, in order. One for a single element. */
  readonly members: readonly HTMLElement[];
  #current: HTMLElement;

  #host: SessionHost;
  #commands: Command[] = [];
  /** Every DOM operation the run's commands made, in order, for an exact undo. */
  #journal: DomOp[] = [];
  #entries: RunEntry[] = [];
  #warnings: string[] = [];
  #summary = '';
  #aborted = false;
  #settled = false;
  /** Why the request stopped, when it stopped by breaking rather than by finishing. */
  #failure: string | null = null;
  /**
   * Text rewritten during this run, per element, so each identity snapshot is taken exactly once.
   * Per element because a group run rewrites several, each against its own markup.
   */
  #textBefore = new Map<HTMLElement, { html: string; identity: IdentityMap }>();
  /** Each member's closing message, for a group's summary. */
  #summaries: { element: HTMLElement; text: string }[] = [];

  constructor(
    element: HTMLElement,
    prompt: string,
    host: SessionHost,
    members: readonly HTMLElement[] = [element],
  ) {
    this.element = element;
    this.prompt = prompt;
    this.#host = host;
    this.members = members.length ? members : [element];
    this.#current = element;
  }

  /** The element operations apply to now. */
  get current(): HTMLElement {
    return this.#current;
  }

  /** True when the run edits more than one element, so its transcript says which. */
  get grouped(): boolean {
    return this.members.length > 1;
  }

  /** Move on to the next member of a group run: what is offered from here applies to it. */
  focus(element: HTMLElement): void {
    this.#current = element;
  }

  /**
   * A member the run could not reach, and why: removed by an earlier member's change (a parent's
   * text rewritten over it), or not editable. Said rather than skipped silently, so a group run
   * accounts for every member it was given.
   */
  skip(element: HTMLElement, reason: string): void {
    this.#entries.push({ outcome: 'skipped', text: `${labelFor(element)}: ${reason}` });
  }

  get applied(): number {
    return this.#commands.length;
  }

  get aborted(): boolean {
    return this.#aborted;
  }

  /** Stop accepting operations. What has landed stays; see `finish`. */
  abort(): void {
    this.#aborted = true;
  }

  /**
   * The request broke. Record why, and stop.
   *
   * Whatever already landed still gets committed — it is on screen, so it has to be undoable —
   * but the transcript has to carry the reason or the run reads as a model that did nothing.
   * A failure and a refusal to act are very different things to the person looking at it.
   */
  fail(error: unknown): void {
    this.#aborted = true;
    const message = error instanceof Error ? error.message : String(error);
    this.#failure = message.trim() || 'The request failed.';
    this.#entries.push({ outcome: 'refused', text: this.#failure });
  }

  /**
   * Take one verdict from the broker and, if it may go ahead, apply it.
   *
   * Every path records a transcript line. A run that refused four operations and applied one
   * has to be able to say so — the alternative is a summary claiming success over a page that
   * barely changed, which is the failure mode this whole feature is most likely to have.
   */
  async offer(verdict: { ok: true; plan: PlannedOperation } | { ok: false; reason: string }): Promise<void> {
    if (this.#settled || this.#aborted) return;
    if (!verdict.ok) {
      this.#entries.push({ outcome: 'refused', text: `${this.#who()}${verdict.reason}` });
      return;
    }
    const { plan } = verdict;

    if (plan.op.op === 'summary') {
      this.#summary = plan.op.text;
      this.#summaries = this.#summaries.filter((one) => one.element !== this.#current);
      this.#summaries.push({ element: this.#current, text: plan.op.text });
      return;
    }

    /*
     * Nothing to ask.
     *
     * There used to be a consent dialog here, for a scope a provider was configured to "ask" about.
     * The question has moved to the moment before the request instead: the popover's switches say
     * what this request may touch, and they are one click from being changed — so interrupting to
     * ask about a permission granted five seconds ago was worse than not asking. What reaches past
     * the element is still reported, in the transcript and the closing toast, through
     * `plan.sideEffect`.
     */
    const command = this.#build(plan);
    if (!command) {
      this.#entries.push({
        outcome: 'refused',
        text: `${this.#who()}${plan.describe} — the editor could not apply that.`,
      });
      return;
    }

    const ops = domRecorder.capture(
      () => withoutProvenance(() => command.apply()),
      shadowRootsOf(this.#current),
    );
    // An operation that leaves a shape no HTML file can hold is taken back and reported.
    const refusal = refusalFor(ops);
    if (refusal) {
      withoutProvenance(() => domRecorder.ignore(() => revertOps(ops)));
      this.#entries.push({ outcome: 'refused', text: `${this.#who()}${plan.describe} — ${refusal}` });
      return;
    }
    this.#journal.push(...ops);
    this.#commands.push(command);
    this.#entries.push({
      outcome: 'done',
      text: `${this.#who()}${plan.describe}`,
      ...(plan.where ? { where: plan.where } : {}),
      sideEffect: plan.sideEffect,
      notes: [...(plan.removed ?? []), ...(plan.rejected ?? [])].length
        ? [...(plan.removed ?? []), ...(plan.rejected ?? [])]
        : undefined,
    });
    if (plan.sideEffect) this.#warnings.push(plan.sideEffect);
    this.#host.changed();
  }

  /**
   * End the run and put one entry on the undo stack.
   *
   * `sealStep` first, so a slider scrub or a keystroke from a moment ago cannot be absorbed
   * into this by the merge window. Neither `mergeKey` nor `subject` is set on the composite:
   * a subject reduces a run of commands to the net difference between their first and last
   * state, which is meaningful for one value changing repeatedly and meaningless for six
   * different things changing at once — and `extraRecords` documents that they must not be
   * combined.
   *
   * Committed with `alreadyApplied`, because the page has been showing these changes since
   * they arrived. `apply` still has to work: redo calls it.
   */
  finish(): RunOutcome {
    if (this.#settled) return this.outcome();
    this.#settled = true;

    if (this.#commands.length) {
      const commands = [...this.#commands];
      const records = commands.flatMap((command) => [
        command.record,
        ...(command.extraRecords ?? []),
      ]);
      this.#host.history.sealStep();
      this.#host.history.commit(
        {
          label: this.#label(),
          record: records[0],
          extraRecords: records.slice(1),
          apply: () => {
            for (const command of commands) command.apply();
          },
          revert: () => {
            // Reverse order, because a later command may have been built against the state a
            // earlier one produced.
            for (const command of [...commands].reverse()) command.revert();
          },
        },
        { alreadyApplied: true, journal: this.#journal, validate: false },
      );
      this.#host.changed();
    }
    return this.outcome();
  }

  outcome(): RunOutcome {
    const applied = this.#entries.filter((entry) => entry.outcome === 'done').length;
    return {
      summary: this.#groupSummary() || this.#summary || this.#standInSummary(applied),
      entries: [...this.#entries],
      warnings: [...this.#warnings],
      applied,
      refused: this.#entries.filter((entry) => entry.outcome === 'refused').length,
      skipped: this.#entries.filter((entry) => entry.outcome === 'skipped').length,
      aborted: this.#aborted,
      failure: this.#failure,
      empty: this.#commands.length === 0,
      label: this.#commands.length ? this.#label() : undefined,
    };
  }

  /* ---------------------------------------------------------------------- */

  /**
   * Turn one validated operation into a command, through the same factories a panel uses.
   *
   * Nothing here validates. By this point the broker has settled what may happen and to what;
   * repeating any of that would put a second opinion in the codebase about the boundary, and
   * the boundary is the one thing that must have exactly one.
   */
  #build(plan: PlannedOperation): Command | null {
    const el = this.#current;
    switch (plan.op.op) {
      case 'setText': {
        /*
         * The identity snapshot is taken once, on the first rewrite of the run.
         *
         * `setInnerHTML` needs the identity the markup had *before* the edit so undo hands
         * element keys back to the same nodes. A run that rewrites the text twice must undo to
         * the state before the first rewrite, not the second, so the first snapshot is the one
         * that survives — and `#textBefore` is what makes the pair consistent.
         */
        let before = this.#textBefore.get(el);
        if (!before) {
          before = { html: el.innerHTML, identity: captureIdentity(el) };
          this.#textBefore.set(el, before);
        }
        const command = setInnerHTML(el, before.html, plan.op.html, {
          before: before.identity,
        });
        command.label = `Rewrite ${labelFor(el)}`;
        // The element is the user's now, whatever the page does next. Said here for the same
        // reason `endTextEdit` says it: without this the file comparison decides markup it
        // cannot find in the HTML was generated, and the change stops being saveable.
        markUserOwned(el);
        // Merge keys would let two rewrites in one run collapse and lose the middle state, and
        // a subject is wrong on anything folded into a composite.
        delete command.mergeKey;
        delete command.subject;
        return command;
      }
      case 'setStyles':
        return this.#styleCommand(el, plan.op.declarations);
      case 'setParentStyles': {
        const parent = el.parentElement;
        return parent ? this.#styleCommand(parent, plan.op.declarations) : null;
      }
      case 'setClasses': {
        const current = Array.from(el.classList);
        const remove = new Set(plan.op.remove ?? []);
        const next = current.filter((name) => !remove.has(name));
        for (const name of plan.op.add ?? []) if (!next.includes(name)) next.push(name);
        if (next.join(' ') === current.join(' ')) return null;
        const command = setClassList(el, next);
        delete command.mergeKey;
        delete command.subject;
        return command;
      }
      case 'upsertClass':
        return upsertClassCommand(
          this.#host,
          plan.op.name,
          plan.op.declarations,
          el,
          // Defining a class the element does not wear and not putting it on would be a
          // definition nobody asked for. Adding it is what makes the request take effect.
          true,
          { verb: 'Set', source: 'ai' },
        );
      case 'upsertRule':
        return plan.liveRule
          ? this.#liveRuleCommand(plan.liveRule, plan.op.selector, plan.op.declarations)
          : upsertRuleCommand(this.#host, plan.op.selector, plan.op.declarations, {
            verb: 'Set',
            source: 'ai',
            media: plan.op.media ?? null,
          });
      case 'setAttributes': {
        const command = setAttributes(el, plan.op.values, `Set attributes on ${labelFor(el)}`);
        delete command.mergeKey;
        delete command.subject;
        return command;
      }
      case 'command':
        return plan.op.build();
      case 'writeStyle': {
        const { dest, property, value, remove } = plan.op;
        return this.#host.styleCommand?.({ dest, property, value, remove }, el) ?? null;
      }
      case 'editRule': {
        const { rule, declarations } = plan.op;
        const target = rule.target;
        if (target.kind === 'live') return this.#liveRuleCommand(target.rule, rule.selector, declarations);
        if (target.kind === 'class') return this.#registryClassCommand(target.name, declarations);
        if (target.kind === 'design-rule') return this.#registryRuleCommand(target.key, declarations);
        return null;
      }
      default:
        return null;
    }
  }

  #styleCommand(el: HTMLElement, declarations: Record<string, string>): Command {
    const command = setStyleProperties(
      el,
      declarations,
      `Set ${Object.keys(declarations).length} ${Object.keys(declarations).length === 1 ? 'style' : 'styles'} on ${labelFor(el)}`,
    );
    delete command.mergeKey;
    delete command.subject;
    return command;
  }

  /**
   * Edit a rule that lives in one of the page's own stylesheets.
   *
   * The reason this is worth a separate path: writing to the live `CSSStyleRule` changes the
   * rule the author wrote, so the save patches their stylesheet in place. Adding a registry
   * rule with the same selector would render identically and write a *second* rule that wins
   * by coming later, which is a growing pile of overrides instead of a one-line diff.
   *
   * `describeRule` captures where the rule sits while it is still there, because a CSSOM edit
   * is invisible from outside the CSSOM and the location is the only thing that lets it be
   * replayed against the file's text.
   */
  #liveRuleCommand(
    rule: CSSStyleRule,
    selector: string,
    declarations: Record<string, string>,
  ): Command {
    const pending = Object.entries(declarations).map(([property, raw]) => ({
      property,
      ...splitCssPriority(raw),
    }));
    const before = pending.map(({ property }) => ({
      property,
      value: rule.style.getPropertyValue(property),
      priority: rule.style.getPropertyPriority(property),
    }));
    const at = describeRule(rule);
    /*
     * The declaration list the edit produces, kept beside the rule as the Styles panel's own edits
     * keep it. The CSSOM write is paint only: the panel and the save read this list, and without
     * it a declaration the AI added rendered on the page while the cascade menu, reading the
     * authored text, said nothing declared it and called the value the browser's default.
     */
    const beforeList = ruleDeclarations(rule);
    const afterList = pending.reduce(
      (list, entry) => withValue(list, entry.property, entry.value, entry.priority === 'important'),
      beforeList,
    );

    const records: ChangeRecord[] = pending.map((entry, index) => ({
      id: nextChangeId(),
      kind: 'style',
      summary: `Set ${entry.property} to ${entry.value || '(removed)'} in the ${selector} rule`,
      target: selector,
      group: `rule:${selector}`,
      before: before[index].value || undefined,
      after: entry.value || undefined,
      detail: {
        property: entry.property,
        value: entry.value,
        selector,
        scope: 'stylesheet rule',
        priority: entry.priority,
        source: 'ai',
        ...(at
          ? {
            file: at.label,
            writeTo: at.writeTo,
            sheet: at.sheetId,
            rulePath: at.path.join('.'),
            ruleContext: JSON.stringify(at.context),
          }
          : {}),
      },
      at: Date.now(),
    }));

    return {
      label: `Set CSS on ${selector}`,
      record: records[0],
      extraRecords: records.slice(1),
      apply: () => {
        for (const entry of pending) {
          if (entry.value) rule.style.setProperty(entry.property, entry.value, entry.priority);
          else rule.style.removeProperty(entry.property);
        }
        rememberRuleDeclarations(rule, afterList);
        noteRuleEdited(rule);
      },
      revert: () => {
        for (const old of before) {
          if (old.value) rule.style.setProperty(old.property, old.value, old.priority);
          else rule.style.removeProperty(old.property);
        }
        rememberRuleDeclarations(rule, beforeList);
        noteRuleEdited(rule);
      },
    };
  }

  /**
   * Set and remove declarations of a class the editor owns, as one command.
   *
   * `upsertClassCommand` merges, so it cannot take a declaration out; a reply that drops one from
   * the style block means it to go. The records match the ones the Styles panel writes for the
   * same edits, so the save path and the change list read them the same way.
   */
  #registryClassCommand(name: string, declarations: Record<string, string>): Command | null {
    const classes = this.#host.classes;
    const existing = classes.get(name);
    if (!existing) return null;
    const previous: DesignClass = { ...existing, declarations: { ...existing.declarations } };
    const next: DesignClass = { ...existing, declarations: applyDeclarations(existing.declarations, declarations) };
    const records: ChangeRecord[] = Object.entries(declarations).map(([property, value]) => ({
      id: nextChangeId(),
      kind: 'token-class',
      summary: value ? `Set ${property} to ${value} on .${name}` : `Remove ${property} from .${name}`,
      target: `.${name}`,
      before: previous.declarations[property],
      after: value || undefined,
      detail: { class: name, property, ...(value ? { value } : {}), source: 'ai' },
      at: Date.now(),
    }));
    if (!records.length) return null;
    return {
      label: `Set CSS on .${name}`,
      record: records[0],
      extraRecords: records.slice(1),
      apply: () => {
        classes.upsert(next);
      },
      revert: () => {
        classes.upsert(previous);
      },
    };
  }

  /** The same, for a rule the editor owns, by its registry key. */
  #registryRuleCommand(key: string, declarations: Record<string, string>): Command | null {
    const rules = this.#host.rules;
    const existing = rules.get(key);
    if (!existing) return null;
    const previous: DesignRule = { ...existing, declarations: { ...existing.declarations } };
    const next: DesignRule = { ...existing, declarations: applyDeclarations(existing.declarations, declarations) };
    const where = existing.media ? `${existing.selector} at @media ${existing.media}` : existing.selector;
    const records: ChangeRecord[] = Object.entries(declarations).map(([property, value]) => ({
      id: nextChangeId(),
      kind: 'token-rule',
      summary: value ? `Set ${property} to ${value} on ${where}` : `Remove ${property} from ${where}`,
      target: existing.selector,
      before: previous.declarations[property],
      after: value || undefined,
      detail: {
        selector: existing.selector,
        property,
        ...(value ? { value } : {}),
        ...(existing.media ? { media: existing.media } : {}),
        source: 'ai',
      },
      at: Date.now(),
    }));
    if (!records.length) return null;
    return {
      label: `Set CSS on ${where}`,
      record: records[0],
      extraRecords: records.slice(1),
      apply: () => {
        rules.upsert(next);
      },
      revert: () => {
        rules.upsert(previous);
      },
    };
  }

  /** The undo label, which is the user's own words back at them, trimmed to fit a tooltip. */
  #label(): string {
    const asked = this.prompt.trim().replace(/\s+/g, ' ');
    if (!asked) {
      return this.grouped ? `AI edit of ${this.members.length} elements` : `AI edit of ${labelFor(this.element)}`;
    }
    return asked.length > 48 ? `AI: ${asked.slice(0, 47)}…` : `AI: ${asked}`;
  }

  /** In a group run, which member a transcript line is about. Nothing for one element. */
  #who(): string {
    return this.grouped ? `${labelFor(this.#current)}: ` : '';
  }

  /**
   * A group run's summary: each member's closing message, said once per member that sent one.
   * One element keeps the model's own sentence as it was.
   */
  #groupSummary(): string {
    if (!this.grouped || !this.#summaries.length) return '';
    if (this.#failure) return '';
    return this.#summaries.map((one) => `${labelFor(one.element)}: ${one.text}`).join(' ');
  }

  /**
   * What to say when the model applied changes and never sent a summary.
   *
   * Which happens, and saying nothing would leave the user looking at a changed page with no
   * account of it. Counted rather than described, because the only honest thing available here
   * is the count.
   */
  #standInSummary(applied: number): string {
    if (this.#failure) {
      return applied
        ? `${this.#failure} ${applied} change${applied === 1 ? '' : 's'} had already been made, and can be undone.`
        : this.#failure;
    }
    if (this.#aborted) {
      return applied
        ? `Stopped after ${applied} change${applied === 1 ? '' : 's'}.`
        : 'Stopped before anything changed.';
    }
    if (!applied) return 'Nothing was changed.';
    return `Made ${applied} change${applied === 1 ? '' : 's'}.`;
  }
}

/** A declaration map with these set, and the empty ones taken out. */
function applyDeclarations(
  current: Record<string, string>,
  changes: Record<string, string>,
): Record<string, string> {
  const next = { ...current };
  for (const [property, value] of Object.entries(changes)) {
    if (value) next[property] = value;
    else delete next[property];
  }
  return next;
}

/** The scope classes a finished run actually reached, for a caller that wants to report them. */
export function scopesTouched(outcome: RunOutcome): AiScopeClass[] {
  const out: AiScopeClass[] = [];
  for (const entry of outcome.entries) {
    if (entry.outcome !== 'done' || !entry.sideEffect) continue;
    const scope: AiScopeClass | null = entry.sideEffect.startsWith('.')
      ? 'classes'
      : entry.sideEffect.includes('the parent')
        ? 'parent'
        : 'rules';
    if (!out.includes(scope)) out.push(scope);
  }
  return out;
}
