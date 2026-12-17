import type { ViewportEdit } from './viewports.js';
import type { ElementAnchor } from './html-patch.js';
import type { AiTransport } from './ai/transport.js';
import type { AiProviderKey, AiProviderSet } from './ai/types.js';
/**
 * Shared types for the editor overlay.
 *
 * Everything the host page can pass in, and everything the overlay hands back,
 * is declared here so the public surface stays in one readable place.
 */

import type { DropDecision } from './drop-target.js';

export type { DropDecision };

/** Which dock panel is showing. */
export type PanelId =
  | 'styles'
  | 'tokens'
  | 'tree'
  | 'library'
  | 'props'
  | 'media'
  | 'code'
  | 'seo';

/** A design token. `value` is the raw CSS value; `name` excludes the leading `--`. */
export interface DesignToken {
  name: string;
  value: string;
  group: TokenGroup;
  /** Human label shown in pickers. Defaults to a prettified `name`. */
  label?: string;
  /** Where the token came from, for provenance in the save prompt. */
  origin?: 'stylesheet' | 'user' | 'imported' | 'preset';
  description?: string;
}

export type TokenGroup =
  | 'color'
  | 'space'
  | 'size'
  | 'radius'
  | 'shadow'
  | 'font'
  | 'border'
  | 'motion'
  | 'other';

/** A reusable class: a named group of declarations, i.e. a utility/component class. */
export interface DesignClass {
  name: string;
  declarations: Record<string, string>;
  label?: string;
  description?: string;
  origin?: 'stylesheet' | 'user' | 'imported';
}

/**
 * A CSS rule the editor owns: a selector and the declarations it sets.
 *
 * The third kind of vocabulary, and the one the other two cannot express. A token
 * names a value and a class names a group of declarations you have to go and put on
 * an element; neither can say "every `h2` in this page is this size" or "a `p`
 * directly inside `.prose` gets this measure". That is a rule, and until now the only
 * way to write one was to open the CSS panel and type it.
 *
 * Keyed on the selector, because that is what identifies it — two rules with the same
 * selector are one rule with the declarations merged, which is also how a stylesheet
 * behaves. Complex selectors are the point rather than an edge case: `h2 > p`,
 * `.card .title`, `a:hover` and `p::first-line` are all ordinary values here.
 */
export interface DesignRule {
  /** The selector as written, whitespace normalised: `h2`, `h2 > p`, `a:hover`. */
  selector: string;
  declarations: Record<string, string>;
  /** Human label shown in lists. Defaults to the selector itself. */
  label?: string;
  description?: string;
  /**
   * Where the rule came from.
   *
   * `'stylesheet'` means it was read out of the page's own CSS rather than written here,
   * and it is the origin that decides whether the rule is emitted: a scanned rule is
   * already in a file, so re-emitting it would turn a diff into a copy of the theme.
   *
   * Editing one does not change that. The declaration is patched in the rule it was read
   * from, so the rule stays `'stylesheet'` and stays out of what gets emitted — see
   * `RuleRegistry.originRule`. It used to flip to `'user'` and be emitted as an override
   * that won by coming later, which left the file declaring the same selector twice.
   */
  origin?: 'stylesheet' | 'user' | 'imported';
  /**
   * The media condition the rule applies under, without `@media`, as the browser serialises it
   * (`normalizeMedia`). Absent for an unconditional rule.
   *
   * What lets the editor create `.card` at ≤767px beside `.card` itself: the two are separate rules,
   * so a registry key is the selector plus this (`designRuleKey`), never the selector alone.
   */
  media?: string;
}

/** Declared prop on a library component. */
export interface PropSpec {
  type: 'text' | 'number' | 'color' | 'select' | 'url' | 'boolean' | 'token';
  label?: string;
  default?: string | number | boolean;
  options?: Array<string | { label: string; value: string }>;
  /** For `token` props, restrict the picker to one group. */
  tokenGroup?: TokenGroup;
  description?: string;
}

export type BlockKind = 'container' | 'component';

/**
 * A reusable block: an HTML template plus optional CSS. `{{prop}}` placeholders in
 * `html` are replaced with sanitized prop values at insert time.
 */
export interface LibraryBlock {
  id: string;
  name: string;
  kind: BlockKind;
  html: string;
  description?: string;
  /** Group heading in the library panel. */
  category?: string;
  props?: Record<string, PropSpec>;
  /** CSS injected once when the block is first used. */
  css?: string;
  /** Inline SVG or emoji used as the card preview. */
  icon?: string;

  /** Blocks that accept children get `+` affordances inside them. */
  slots?: boolean;
  /**
   * `captured` marks a block copied out of another site by the capture extension. Its CSS
   * is scoped harder than an authored block's (keyframes and font faces renamed, `body`
   * rules mapped to the block root), because it was written for a whole page, not a block.
   */
  origin?: 'preset' | 'user' | 'imported' | 'captured';
  /** Where a captured block came from. Present only on captured blocks. */
  capture?: CaptureInfo;
}

/** Provenance of a block copied out of a live page by the capture extension. */
export interface CaptureInfo {
  /** The page the element was copied from. */
  url: string;
  /** The viewport width at capture time, in CSS pixels. */
  viewport: number;
  /** ISO timestamp of the capture. */
  capturedAt: string;
  /** What the capture could not carry over (remote assets, unreadable sheets, rem drift). */
  warnings?: string[];
}

/** A portable design system: tokens, classes, rules and blocks in one document. */
export interface DesignSystemDocument {
  $schema?: string;
  name: string;
  version: number;
  createdAt?: string;
  tokens: DesignToken[];
  classes: DesignClass[];
  blocks: LibraryBlock[];
  /**
   * Optional so a document written before rules existed still type-checks, and so a
   * caller handing one in by hand does not have to supply an empty array. Everything
   * the editor produces sets it.
   */
  rules?: DesignRule[];
  /**
   * Configured AI providers, credentials excluded.
   *
   * They belong here for the same reason tokens do: a provider set is part of how a team works,
   * and re-typing the model name and the scope rules on every machine is the kind of friction a
   * seed exists to remove.
   *
   * What is emphatically *not* here is any key. A document is written to disk, pasted into chat
   * and embedded in page markup, so a secret in one is a secret with no way back. Everything on
   * the way out goes through `portableProviderSet`, which is an allow-list — so a field added to
   * `AiProviderSet` later cannot start travelling by accident.
   *
   * A set arriving without a credential is configured but not usable, and the settings panel says
   * `Needs a key` rather than failing at the moment somebody tries to use it.
   */
  ai?: AiProviderSet[];
  /**
   * In-page API keys, and only when somebody explicitly asked for them.
   *
   * Absent from everything the editor produces by default, which is the difference between this
   * and every other field here. Nothing infers it, nothing defaults it on, and the one surface
   * that can set it says in the same breath what it costs.
   *
   * Beside `ai` rather than inside it on purpose — see `AiProviderKey`. A set is rebuilt from an
   * allow-list on the way out and on the way in, so a credential could not have been smuggled
   * onto one even deliberately; putting it here keeps that gate intact and keeps the claim above
   * true, which matters because that claim is what a reader relies on when deciding whether a
   * seed is safe to paste into a message.
   *
   * A document carrying one of these is as sensitive as the key itself. It should not be
   * committed, and the surface that offers it says so.
   */
  aiKeys?: AiProviderKey[];
  /**
   * Editor preferences that belong to the page, such as splitting at double line breaks.
   *
   * Only values that differ from the defaults are carried, and an absent key leaves the receiving
   * session's own value alone. Rebuilt from an allow-list on the way in; see `portableSettings`.
   */
  settings?: PortableSettings;
}

/** Editor preferences carried by the seed. See `DEFAULT_SETTINGS` for what each one starts as. */
export interface EditorSettings {
  /**
   * Turn every run of two or more line breaks inside a paragraph (or any text block) into two
   * sibling elements, as soon as one appears and across the page when it is switched on.
   */
  splitDoubleBreaks: boolean;
  /**
   * The user's own viewport sizes, beside the four presets: integers 200–4000, unique, ascending,
   * at most `MAX_CUSTOM_SIZES`. Each adds a preview size and a `from-W` slot.
   */
  viewportSizes: readonly number[];
  /**
   * The preview bar's other sizes, changed: a preset or a page size at another width, or any size
   * hidden from the bar. One per size, keyed by the width it started at. See `core/viewports.ts`.
   */
  viewportEdits: readonly ViewportEdit[];
  /**
   * Where stored files go, one folder per kind, relative to the page: `{ image: 'img', … }`.
   * Changing one moves the files already in it. See `core/design-files.ts`.
   */
  fileFolders: Readonly<Record<'font' | 'image' | 'audio' | 'video' | 'other', string>>;
}

/** The subset of settings a document carries: only the ones that differ from the defaults. */
export type PortableSettings = Partial<EditorSettings>;

/** Source location injected by the Vite plugin (or by hand) as `data-heo-src`. */
export interface SourceRef {
  file: string;
  line: number;
  column: number;
}

/** One semantic edit, recorded for the save prompt. */
export interface ChangeRecord {
  id: string;
  kind:
  | 'text'
  | 'style'
  | 'class'
  | 'attribute'
  | 'insert'
  | 'delete'
  | 'move'
  | 'wrap'
  | 'duplicate'
  | 'replace'
  | 'token'
  | 'token-class'
  | 'token-rule'
  /**
   * A block added to, changed in, or removed from the library.
   *
   * Its own kind rather than folded into `token`, because it is the one part of the design
   * system that is not CSS: a block is markup plus props plus, sometimes, a module, so it
   * reaches a file as a seed rather than as a rule. Sharing a kind with tokens would have the
   * write plan offer it to a stylesheet, which cannot hold one.
   */
  | 'block';
  /** Short human summary, e.g. `Set padding to var(--space-lg)`. */
  summary: string;
  /** CSS selector path to the target, resolved at record time. */
  target: string;
  /** Source location when the page was instrumented. */
  source?: SourceRef;
  /**
   * Opaque identity of the thing this change is about.
   *
   * Records sharing it describe successive edits to one element, stylesheet or
   * class, and the save prompt reports them as a single ordered unit. Without it,
   * duplicating a block and then moving the copy came out as two unrelated entries
   * that could sit pages apart — and `target` cannot stand in, because the
   * duplicate is recorded against the original's selector while the move is
   * recorded against the copy's.
   */
  group?: string;
  before?: string;
  after?: string;
  /**
   * Extra structured detail, read by the prompt and by the write plan.
   *
   * Most keys are prose the prompt interpolates. A few are a contract, because a
   * change that has to be written to a file needs to say which file and where in it:
   *
   * - `writeTo` — `'document'` when serializing the page already carries this
   *   change, or the URL of the file that has to be written on its own. Absent means
   *   `'document'`. This is the field that separates an edit the exported HTML
   *   captures from one it cannot.
   * - `scope` — what kind of thing was edited: `'stylesheet'`, `'stylesheet rule'`,
   *   `'inline script'`, `'external script'`, `'document head'`.
   * - `css` / `script` — the complete new contents, for a whole-file replacement.
   * - `rulePath` — a dotted index chain locating a rule in its sheet, e.g. `'4.1'`.
   *   Position rather than selector, so replaying an edit into a file does not
   *   depend on the file and the CSSOM spelling a selector the same way.
   * - `ruleContext` — JSON array of enclosing at-rule preludes, outermost first.
   * - `property`, `value`, `priority`, `selector` — one declaration, for a rule edit.
   * - `forcesRewrite` — why this change cannot be patched into the file, as a clause that reads
   *   after "cannot be written into the HTML file, because…". Its presence keeps the document
   *   out of the save, stated at the moment the change is made so the user hears it while Undo
   *   is still one click away. Nothing in the editor sets it: every DOM change is journaled and
   *   patched. It remains for records built elsewhere.
   *
   * Carried on the record rather than in a side table so an `onSave` handler gets
   * the same description the built-in write path works from.
   */
  detail?: Record<string, string>;
  /**
   * How to find this change's element in the HTML file.
   *
   * Captured when the edit is made, because by save time the DOM has moved on and nothing
   * positional means what it meant. Absent when the element offered nothing durable to
   * anchor to, which is what makes the save fall back to writing the whole file.
   */
  anchor?: ElementAnchor;
  /**
   * Every container whose children this change rearranged.
   *
   * A structural change is written by rebuilding a container's children against the file,
   * and `anchor.parent` names one container — which is enough for an insert or a delete,
   * and one short for a move between two of them. Worse, *which* one it names depends on
   * when the record was built: a keyboard move records before the element goes, so it
   * names the origin, and a drag records after, so it names the destination. Either way
   * the other end went unrebuilt, and the file came out with the element still in its old
   * place as well as its new one, or with it in neither.
   *
   * Absent for changes with a single container, which fall back to `anchor.parent`.
   */
  containers?: ElementAnchor[];
  /**
   * Key of the element this change was made to.
   *
   * For reading the finished value back out of the page at save time: a style record holds one
   * declaration rather than the whole `style` attribute, so the element has to be consulted.
   * A key rather than the node, because records are copied and serialized as plain data.
   */
  elementRef?: string;
  /**
   * The element's markup either side of a text edit, tags and all.
   *
   * `before` and `after` carry the *text*, because that is what the change list and the prompt
   * show, and tags in there would be noise. But it means a change that only alters markup —
   * wrapping a word in a link is the plain example — reads as identical either side, and the
   * step that discards changes whose net effect is nothing then discarded it: the link appeared
   * on screen and no record of it existed, so nothing carried it to a file. This is what that
   * comparison uses instead.
   */
  markupBefore?: string;
  markupAfter?: string;
  at: number;
}

/** Options accepted by `mount()`. */
export interface MountOptions {
  /** Start with edit mode already on. Default `false`. */
  startInEditMode?: boolean;
  /** File name suggested when exporting HTML. */
  fileName?: string;
  /** Seed blocks, merged with the built-in presets unless `presets: false`. */
  blocks?: LibraryBlock[] | string;
  /** Seed tokens. Merged with tokens scanned from the page's stylesheets. */
  tokens?: DesignToken[] | string;
  /** Seed classes. */
  classes?: DesignClass[] | string;
  /** Load a whole design system in one object, or as JSON text. */
  designSystem?: DesignSystemDocument | string;
  /**
   * A design system as a single copy-pasteable string.
   *
   * What `designSystem` is for a file, this is for a message: the same tokens,
   * classes and blocks compacted and compressed into one URL-safe token that goes
   * anywhere a string goes. Produced by the Tokens panel or `api.exportSeed()`.
   *
   * A compressed seed decodes a tick after mounting, so `whenReady()` is the way
   * to wait for one; a page is usable before its vocabulary lands.
   */
  seed?: string;
  /** Include the built-in container/component presets. Default `true`. */
  presets?: boolean;
  /** Element the overlay attaches to. Defaults to `document.body`. */
  container?: HTMLElement;
  /**
   * Called when the user saves. Receives the generated prompt plus the full
   * change set. Return `false` (or a rejecting promise) to signal failure.
   */
  onSave?: (payload: SavePayload) => boolean | void | Promise<boolean | void>;
  /** Called on every committed change. */
  onChange?: (records: ChangeRecord[]) => void;
  /** Keyboard shortcut that toggles edit mode. Default `'mod+e'`. */
  toggleShortcut?: string;
  /** Override the accent colour of the overlay chrome. */
  accent?: string;
  /** `'dark'` (default) or `'light'` overlay chrome. */
  theme?: 'dark' | 'light';
  /**
   * URL of a dev-server endpoint that can read and write the project's files.
   *
   * Set by the Vite plugin, which knows the project root and can therefore offer
   * this safely; it is confined to that root on the server side, because a page is
   * not in a position to decide where it may write. Given one, the editor connects on
   * mount and saving writes files instead of producing a prompt.
   *
   * Without it — and without a folder handed over through the picker — nothing is
   * ever written, which is the default and the historical behaviour.
   *
   * The endpoint answers `GET` with `{ ok, root, base }`, `GET ?path=` with a file's
   * text, and `PUT ?path=` by writing the body to that file.
   */
  sourceEndpoint?: string;
  /**
   * Shared secret for `sourceEndpoint`, sent as `x-heo-token` on every request.
   *
   * A dev server is sometimes reachable from the network, and a `PUT` carrying a
   * plain-text body is a request a browser will send cross-origin without asking
   * first — so an endpoint that writes files cannot be left open to whoever finds it.
   * The token is generated per server start and inlined into a same-origin module,
   * which is somewhere another origin cannot read from. Requiring it in a header
   * rather than the URL also makes such a request non-simple, so it is stopped by the
   * preflight before it reaches the handler.
   */
  sourceToken?: string;
  /**
   * Ask for the endpoint and token again, after the dev server has restarted.
   *
   * The token is per server start, so a restart leaves an open page holding one the
   * server no longer accepts, and until now the only way to get the new one was to
   * reload — which throws away every unsaved edit. The Vite plugin sets this to
   * re-import a small same-origin module holding the current pair, so the token
   * travels the same way it did the first time. Called when the user presses
   * Reconnect in the save dialog; resolving null means there is nothing to reconnect to.
   */
  renewSourceAccess?: () => Promise<{ sourceEndpoint?: string; sourceToken?: string } | null>;
  /**
   * Keep the page's own event listeners out of the editor's interactions. Defaults on.
   *
   * The overlay is a second application layered over the page, and the page is still
   * listening: a `wheel` handler that hijacks scrolling fires while a dock panel is being
   * scrolled, and arrow keys bound to a carousel fire while the caret is being moved
   * through a paragraph. Neither page is misbehaving — it has no way to know the editor
   * exists — so the editor is what has to draw the line.
   *
   * Two things are suppressed, and only for the page's handlers on `window`, `document`,
   * `<html>` and `<body>`: events that happened inside the overlay's own chrome, and
   * events belonging to a gesture the editor owns — a live text edit, a reorder in
   * flight, an open modal. Lifecycle and navigation events always get through.
   *
   * Worth turning off in one situation: a page whose own behaviour is the thing being
   * edited and has to keep running exactly as it does normally. Doing so brings back the
   * interference, which is the trade.
   */
  shieldPageEvents?: boolean;

  /**
   * Whether to work out which content the page's JavaScript renders. Defaults on.
   *
   * When it does, inline text editing is refused on that content and the code
   * responsible is offered instead — because an edit there is thrown away by the next
   * render, silently and much later, which is the least helpful moment to find out.
   *
   * Worth turning off in one situation: a page whose JavaScript rebuilds the DOM
   * constantly, where the extra `MutationObserver` is measurable and the answer would
   * be "all of it" anyway.
   */
  detectScriptContent?: boolean;

  /**
   * Where AI requests go, replacing the editor's own three-tier transport.
   *
   * The seam for an embedder who wants the feature without any of the built-in credential
   * handling: route through your own gateway, authenticate it however your product already
   * does, and none of `keys.ts` is involved. It is also how the fixtures script an exact
   * sequence of operations with no network and no timing.
   *
   * A transport takes the instructions and the element's code and yields the reply's text as it
   * arrives. It has no say in what the reply may change — `code.ts` reads it back into edits and
   * `broker.ts` decides which land, against the request's
   * scope — so a replacement transport widens no permission.
   */
  aiTransport?: AiTransport;

  /**
   * Provider sets to start with, for a host that configures them itself.
   *
   * Merged with anything a design-system seed carries. Credentials are deliberately not
   * accepted here: a set names a provider and a model, and the key is supplied through the
   * settings UI or held by the dev-server proxy. See `keys.ts` for why.
   */
  aiProviders?: AiProviderSet[];
}

export interface SavePayload {
  /** Ready-to-paste instructions for an agent working in the codebase. */
  prompt: string;
  /** The change set the prompt was generated from. */
  records: ChangeRecord[];
  /** Current design system, so tokens/classes/blocks travel with the change. */
  designSystem: DesignSystemDocument;
  /** Full serialized document with the overlay stripped out. */
  html: string;
  fileName: string;
}

/** Live drag state while a reorder is in flight. */
export interface DragState {
  element: HTMLElement;
  /** What the drag chip names, when it is not the element: a library block being placed. */
  label?: string;
  /**
   * Where the element started, so cancelling can put it back exactly.
   *
   * `parentAnchor` is that container as the *file* has it, read before the first preview
   * move. A drag repositions the real element to show true layout, so by the time the drop
   * is committed the origin container's position among its own siblings may already count
   * the moved element — and an anchor describing a position the file does not have is worse
   * than none, because the save would rebuild the wrong container's children.
   */
  origin: { parent: Node; nextSibling: Node | null; parentAnchor?: ElementAnchor };
  pointer: { x: number; y: number };
  /** Set when the pointer has left the viewport: release cancels. */
  willCancel: boolean;
  /** Human description of the pending drop, shown in the drag chip. */
  hint: string;
  /**
   * The parent whose children are being reordered.
   *
   * A drag only ever moves the element among this parent's children; becoming a
   * child of something else is a separate, dwell-gated gesture that changes this.
   */
  home: Node;
  /**
   * The hit test's last conclusion, fed back in on the next one so the
   * before/after choice stays stable around an element's midpoint.
   */
  decision: DropDecision | null;
  /** A re-parent being counted down: the chip says so, the DOM waits. */
  waiting: 'nest' | 'leave' | null;
  /**
   * True while a new position has been announced but not yet applied.
   *
   * The chip says where the element is heading immediately; the DOM waits out the
   * dwell delay. That split is what makes the gesture feel responsive without
   * letting a graze reflow the page.
   */
  pending: boolean;
}

export interface EditorSnapshotState {
  mounted: boolean;
  version: string;
  editing: boolean;
  dirty: boolean;
  selected: { tag: string; label: string; selector: string } | null;
  canUndo: boolean;
  canRedo: boolean;
  changes: number;
  /** The selection panel (right): Styles, Props, Media, Code. */
  dockOpen: boolean;
  dockTab: PanelId;
  /** The page panel (left): Layers, Blocks, Tokens, SEO. */
  pageOpen: boolean;
  pageTab: PanelId;
  layout: 'float' | 'dock';
}
