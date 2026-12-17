import { ManagedStyleSheet } from './stylesheet.js';
import { animationLibraryCss } from './animations.js';
import { isTypewriterName } from './typewriter.js';
import {
  ClassRegistry,
  normalizeClassName,
  planClassMerge,
  prettifyClassName,
  simpleClassName,
  suggestClassName,
  type ClassCollision,
  type ClassMergePlan,
} from './classes.js';
import {
  BLOCK_ATTR,
  BLOCK_PART_ATTR,
  BLOCK_STYLE_ID,
  CLASS_STYLE_ID,
  DRAGGING_ATTR,
  MOVABLE_ATTR,
  MOVING_ATTR,
  DRAG_LEAVE_MARGIN,
  DRAG_TIMING,
  EDITING_ATTR,
  DOCKED_BAR_HEIGHT,
  EDIT_DISCARDED_EVENT,
  HOST_TAG,
  IGNORE_ATTR,
  INJECTED_ATTR,
  PLACEABILITY_DELAY_MS,
  INSERTED_ATTR,
  RULE_STYLE_ID,
  SEED_SCRIPT_SELECTOR,
  TOKEN_STYLE_ID,
  VERSION,
} from './constants.js';
import { sideOf, type PanelSide } from './panels.js';
import {
  appliedRules,
  attributeBeforePreview,
  buildElementModel,
  cascadedDeclarations,
  classFamily,
  inlineDeclarations,
  peelPseudos,
  splitSelectorList,
  targetFor,
  type ElementModel,
  type WriteTarget,
} from './cascade.js';
import { escapeRegExp } from './css.js';
import { contributionLabel, type AddDestination } from './save-plan.js';
import { conditionMedia, defaultPlace, inlineHandOff, placesFor, previewSlot, slotAtWidth, type Place } from './cascade-places.js';
import {
  authoredMediaText,
  authoredPrelude,
  bindViewport,
  collectPageMedia,
  DOCK_GUTTER,
  mediaApplies,
  noteRuleEdited,
  MediaEvaluator,
  pageScale,
  unbindViewport,
  ViewportPreview,
} from './viewport.js';
import {
  catalogueFont,
  catalogueStyles,
  embeddedFontUrl,
  fontCssUrl,
  fontFileName,
  FontRegistry,
  FONT_STYLE_ID,
  isItalicStyle,
  parseGoogleCss,
  type FontStyleKey,
  type ProjectFont,
  type ProjectFontFace,
} from './project-fonts.js';
import {
  effectColorById,
  effectStyle,
  effectWrapperAt,
  rewrap,
  TEXT_EFFECT_ATTR,
  textEffectById,
  tidyEffects,
  unwrapEffect,
  wrapRange,
  wrapsInline,
} from './text-effects.js';
import {
  importedTextStyleName,
  isTextEffectStyle,
  isTextStyle,
  isTextStyleCandidate,
  isTypography,
  sortTextStyles,
  storedTextEffect,
  storedTextStyle,
  TEXT_EFFECT_MARKER,
  TEXT_STYLE_MARKER,
  TEXT_STYLE_ORDER,
  textStyleClass,
  textStyleMarker,
  textStyleName,
  textStyleOrder,
} from './text-styles.js';
import {
  addClassToBlockElements,
  applyBlockInlineRules,
  blockIdsReferencedByCSS,
  vetCapturedCSS,
} from './block-css.js';
import {
  parsePastedCSS,
  pastedDeclarationCount,
  splitCssPriority,
  type CssPasteDestination,
  type ParsedCssPaste,
} from './css-paste.js';
import { planDrag, samePlacement, type DropPlacement } from './drop-target.js';
import { captureRects, neighbourhood, playFlip, settleDrop } from './reflow.js';
import {
  acceptsChildren,
  firstSelectableChild,
  isMutable,
  isNativeInputEvent,
  isOverlayNode,
  queryDeep,
  isSelectable,
  labelFor,
  nearestSourceRef,
  nextInFlow,
  nextSibling,
  previousInFlow,
  previousSibling,
  selectableFromEvent,
  selectableParent,
  selectorFor,
  visualBox,
} from './dom.js';
import {
  copyToClipboard,
  designSystemExtent,
  designSystemParts,
  downloadBlob,
  downloadText,
  exportDesignSystem,
  exportHTML,
  importDesignSystem,
  pickTextFile,
  restoreDesignSystem,
  snapshotDesignSystem,
  WHOLE_DESIGN_SYSTEM,
  type DesignSystemParts,
  type DesignSystemScope,
  type DesignSystemSelection,
  type ImportResult,
} from './design-system.js';
import { containTab } from './focus.js';
import { inexpressibleAt, refusalFor } from './content-model.js';
import { domRecorder, movesOf, revertOps, shadowRootsOf, within, type DomOp } from './dom-journal.js';
import { parseFamilies } from './fonts.js';
import { History, nextChangeId, type Command } from './history.js';
import { handleKeyDown, handleKeyUp, matchesShortcut } from './keymap.js';
import { findBreakRuns, type BreakRun } from './line-breaks.js';
import { applyTurnInto, finishTurnInto, planTurnInto } from './turn-into.js';
import {
  blockPropIssues,
  blockSourceIssues,
  classExtractionIssues,
  htmlPasteIssues,
  sourceEditIssues,
} from './validation.js';
import {
  EDITABLE_STATES,
  MAX_CUSTOM_SIZES,
  MAX_VIEWPORT,
  mediaLabel,
  MIN_VIEWPORT,
  needsGeneratedContent,
  slotForMedia,
  slotsWith,
  type SizeSlot,
} from './breakpoints.js';
import { DEFAULT_SETTINGS, sameSetting, SettingsRegistry, viewportSizesOf } from './settings.js';
import { viewportEditsOf, viewportList, viewportSettingsOf, type Viewport } from './viewports.js';
import {
  applyBlockProps,
  BlockLibrary,
  blockFromSource,
  blockPropRows,
  isLegacyElementBlock,
  LEGACY_BLOCK_MESSAGE,
  mergeInstanceText,
  slugify,
  type BlockPropRow,
} from './library.js';
import {
  captureIdentity,
  cleanMarkup,
  writeChildren,
  type IdentityMap,
  copyOfElement,
  duplicateElement,
  splitAtBreaks,
  insertHTML,
  insertNodes,
  insertNodeRuns,
  INSERT_POSITION_LABELS,
  moveCommandFromOrigin,
  moveElement,
  removeElement,
  removeElements,
  replaceElements,
  mergeElements,
  wrapElements,
  inlineAuthoredText,
  previewInline,
  replaceElement,
  retagElement,
  sameStructure,
  setAttribute,
  setAttributes,
  setClassList,
  setInnerHTML,
  setStyleProperties,
  setStyleProperty,
  tidyStyleAttribute,
  unwrapElement,
  wrapElement,
  type InsertPosition,
  elementKey,
  elementOfRecord,
  anchorFor,
} from './mutations.js';
import { buildPrompt } from './prompt.js';
import { formatHTML, previewMarkup, sanitizeFragment } from './sanitize.js';
import { formatBlockMarkup } from './block-preview.js';
import { leanBlock, type LeanReport } from './lean-block.js';
import { editBlockCSS, leanBlockSelector } from './block-rule-edit.js';
import {
  connectDirectory,
  connectServer,
  hostAvailability,
  openPickerAvailable,
  pickHtmlFile,
  pickSaveTarget,
  restoreDirectory,
  savePickerAvailable,
  writeSaveTarget,
  type FileHost,
  type FileHostKind,
  type HostAvailability,
  type SaveChoice,
  documentPath,
} from './file-host.js';
import {
  sourceTargetOf,
  sourceWindow,
  writeSourceEdit,
  type SourceTarget,
  type SourceWindow,
} from './js-edit.js';
import {
  angleOf,
  declaredRotation,
  linearOf,
  originOf,
  pinnedOffsets,
  pinnedSize,
  readSnapshot,
  resolvesOffsets,
  stepFor,
  untransformedBox,
  TRANSFORM_LABEL,
  type Box,
  type Linear,
  type Point,
  type ResizeHandle,
  type TransformMode,
  type TransformSnapshot,
} from './transform.js';
import { installStyleMirror, releaseStyleMirrors } from './mirror.js';
import { modalOpen } from './modal.js';
import { collectScriptSources, fetchScriptSource } from './scripts.js';
import { AiAgent } from './ai/agent.js';
import { KeyframesRegistry } from './keyframes.js';
import type { DesignToken } from './types.js';
import { buildAiCode, planAiReply, renderAiCodeContext, type AiCodeRequest } from './ai/code.js';
import { planCommand, planStyleWrite, type BrokerVerdict } from './ai/broker.js';
import { collectDefinitions, pageKeyframes, pageProperties, stepKey, type DefinitionChange } from './ai/definitions.js';
import { setCustomAnimations } from './animations.js';
import { parseDeclarations as parseCssDeclarations } from './css.js';
import { definitionsIn, keyframesText, propertyText, type DesignKeyframes, type DesignProperty } from './keyframes.js';
import { aiPlaces, placeName, type AiStyleChange } from './ai/route.js';
import { keyVault } from './ai/keys.js';
import type { RunOutcome } from './ai/session.js';
import { createTransport, requestMessages, type AiSentRequest, type AiTransport } from './ai/transport.js';
import {
  DEFAULT_AI_CONTEXT_SCOPE,
  type AiContextScope,
} from './ai/types.js';
import { upsertClassCommand, upsertRuleCommand } from './css-commands.js';
import {
  describeProvenance,
  establishBaseline,
  markObservedRevert,
  markRelocated,
  markUserOwned,
  onScriptWrite,
  observeRuntimeContent,
  provenanceOf,
  resetProvenance,
  watchEditDurability,
  withoutProvenance,
  type Provenance,
  forgetProvenance,
  originOf as renderOriginOf,
} from './provenance.js';
import { indexSource, type SourceIndex, type SourceRisk } from './source-patch.js';
import type { Placement } from './css-patch.js';
import { startEdgeScroll } from './autoscroll.js';
import {
  longhandsOf,
  sameOrder,
  splitImportant,
  toRecord,
  valueOf,
  afterEdit,
  groupFor,
  withValue,
  type Declaration,
} from './declaration-list.js';
import {
  collectStyleSources,
  describeRule,
  DOCUMENT_TARGET,
  fetchStyleSource,
  readStyleSource,
  rememberRuleDeclarations,
  rememberStyleText,
  ruleDeclarations,
  resetSheetIds,
  writeStyleSource,
  type StyleSource,
} from './sheets.js';
import {
  applyWritePlan,
  buildWritePlan,
  inlineStyleEdits,
  type WritePlan,
  type WriteResult,
  type WriteSubject,
  patchDocumentSource,
  rewriteReason,
} from './writeback.js';
import {
  buildBundle,
  bundleBlob,
  bundleName,
  canArchive,
  copyNameFor,
  DEFAULT_BUNDLE_OPTIONS,
  exportBase,
  extensionOf,
  planCanArchive,
  planIsStale,
  renameBundle,
  surveyBundle,
  type BundleOptions,
  type BundlePackaging,
  type BundlePlan,
  type BundleSubject,
  type BundleSurvey,
} from './bundle.js';
import { designRuleKey, normalizeMedia, RuleRegistry } from './rules.js';
import {
  decodeSeed,
  decodeSeedSync,
  encodeSeed,
  encodeSeedSync,
  isSeed,
  seedStats,
  type SeedStats,
} from './seed.js';
import {
  claimEvent,
  listen,
  setShieldPolicy,
  shieldOwnedEvents,
  unlisten,
  type EventFamily,
} from './shield.js';
import { ruleSelectorFor, safeSelector } from './selectors.js';
import {
  deleteEligibility,
  inDocumentOrder,
  mergeEligibility,
  outermost,
  saveBlockEligibility,
  wrapEligibility,
  type GroupActions,
} from './group.js';
import { Store } from './store.js';
import { inferGroup, prettifyTokenName, TokenRegistry } from './tokens.js';
import { fetchAsset, toDataUrl } from './assets.js';
import { cssUrls, rewriteCssUrls } from './css-urls.js';
import {
  absolute,
  contentHash,
  decodeDataUrl,
  inFilesFolder,
  movedRef,
  normalizeFilesFolder,
  pageFileAttributes,
  rewriteAttributeValue,
  rewriteDesignFiles,
  scanDesignFiles,
  storedPath,
  type DesignFile,
  type DesignFileKind,
  type DesignFileOutcome,
  type DesignFilePlan,
  type DesignFileSources,
  type PageFileAttribute,
  type PageSheetText,
} from './design-files.js';
import type {
  BlockKind,
  ChangeRecord,
  DesignClass,
  DesignRule,
  DesignSystemDocument,
  DragState,
  EditorSnapshotState,
  LibraryBlock,
  MountOptions,
  PanelId,
  SavePayload,
  PropSpec,
} from './types.js';

/** One element on the editor's clipboard: a detached copy, and its block values if it is one. */
type CopiedEntry = {
  node: HTMLElement;
  instance?: { blockId: string; values: Record<string, string>; css: string };
};

/*
 * Refusal wording shared by the engine's toasts and the quick menu's reasons, so the two never
 * describe one state in two ways.
 */
export const NOTHING_TO_PASTE = 'Nothing to paste yet. Select an element and copy it first.';
export const CANNOT_BE_REPLACED = 'This element cannot be replaced.';
export const NOT_ON_THE_BODY = 'Not available on the page body.';

/** Same members in the same order. Both sides are document-ordered, so order is identity here. */
function sameMembers(a: readonly HTMLElement[], b: readonly HTMLElement[]): boolean {
  return a.length === b.length && a.every((el, i) => el === b[i]);
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warn' | 'error';
  /** Optional action rendered as a button on the toast. */
  action?: { label: string; run: () => void };
  /**
   * A heading above the message, which also makes the toast roomy rather than a pill.
   *
   * One field doing both because the two go together: a toast needs a heading exactly when its
   * message is a sentence somebody has to read, and a sentence somebody has to read does not
   * belong in a 999px pill with everything on one line. Absent, and the toast is the pill it
   * always was.
   */
  title?: string;
  /**
   * Which glyph to draw, when the tone's own is not the right one.
   *
   * The tone picks a glyph for the usual case — a tick for success, an alert for a warning — and
   * that is right for "Saved" and wrong for a report from the AI, where the useful mark is the one
   * that says who is talking.
   */
  icon?: string;
}

export interface InsertAnchor {
  reference: HTMLElement;
  position: InsertPosition;
  /**
   * `turn` opens the picker to turn `reference` into the chosen block, carrying its content
   * across, rather than to insert beside it. Always with `position: 'replace'`.
   */
  mode?: 'insert' | 'turn';
}

/**
 * Arbitrary markup on its way into the page.
 *
 * The library offers assembled patterns and the catalogue offers bare tags; between them sits
 * everything else — a snippet from a component library, a block of markup from somewhere else
 * in the project, an embed someone was given. This is that route, and it is the same insert
 * underneath: sanitised, positioned, recorded, undoable.
 */
export interface HtmlPaste {
  /** Where it lands. Changeable from inside the dialog. */
  anchor: InsertAnchor;
  /** What the user has written so far. */
  draft: string;
  /** Why it cannot be inserted yet, when it cannot. */
  error: string;
}

/**
 * A block copied out of another site (a single-block seed on the clipboard), waiting for the
 * user to say whether it goes into the page, into the library, or both.
 */
export interface CapturePaste {
  /** The block as it will be inserted or saved: fresh id, captured origin, vetted CSS. */
  block: LibraryBlock;
  /** Where an insert lands. Changeable from inside the dialog. */
  anchor: InsertAnchor;
  insert: boolean;
  save: boolean;
  /** CSS taken out because it was unsafe, for the dialog to report. */
  removed: string[];
  /** Why it cannot be committed yet, when it cannot. */
  error: string;
  /**
   * The full and lean versions, when a lean one was made and is smaller. `block` is the chosen one,
   * under the name and id the dialog shows; switching keeps both.
   */
  variants?: { full: LibraryBlock; lean: LibraryBlock; report: LeanReport };
  variant?: 'full' | 'lean';
}

/**
 * CSS on its way into a chosen owner.
 *
 * The source stays as text until the dialog is submitted. That keeps the browser's native paste
 * path intact and lets the user change the destination without mutating a class, rule, or block
 * while they are still deciding what the pasted selector means.
 */
export interface CssPaste {
  context: 'inline' | 'class' | 'rule' | 'tokens' | 'block';
  element: HTMLElement | null;
  currentClass: string | null;
  currentSelector: string | null;
  liveRule: CSSStyleRule | null;
  draft: string;
  error: string;
  destination: 'inline' | 'class' | 'rule' | 'block-inline' | 'block-class' | 'block-rule';
  className: string;
  selector: string;
  /** True after the user explicitly chooses a block inline target. */
  selectorExplicit: boolean;
  applyClass: boolean;
  append: boolean;
}

export interface CssPasteOptions {
  context: CssPaste['context'];
  element?: HTMLElement | null;
  className?: string | null;
  selector?: string | null;
  liveRule?: CSSStyleRule | null;
  preferred?: CssPaste['destination'];
}

/**
 * A pending extraction, held in state while the user reviews it.
 *
 * Extraction used to happen silently with a generated name, which produced
 * classes like `.surface-a3f1` holding whatever happened to be on the element.
 * Naming and trimming the declaration set is the part that decides whether the
 * result is reusable, so it happens before anything is committed.
 */
export interface ClassExtraction {
  mode: 'class';
  element: HTMLElement;
  name: string;
  declarations: Record<string, string>;
  /** Which properties to include. Everything starts included. */
  include: Record<string, boolean>;
  /** Remove the absorbed declarations from the element's style attribute. */
  stripInline: boolean;
  /**
   * What to do when `name` already belongs to a class. Ignored when it does not.
   *
   * Naming an existing class is nearly always a request to add to it — "these two
   * declarations belong on `.card` too" — so merging is the default, and the
   * dialog spells out which of the class's values the merge would replace before
   * anything is committed. `replace` is the old, silent behaviour, kept because
   * "this class is now exactly these declarations" is occasionally what is meant.
   */
  collision: ClassCollision;
  error: string;
}

/**
 * A block being authored, wherever it came from.
 *
 * One shape for all three entry points — captured from an element, started empty
 * from the library, or opened to edit an existing block — because they were three
 * different forms for the same job, and the one reached from an element could not
 * express half of what a block can hold. What differs between them is only what this
 * starts out containing.
 */
export interface BlockExtraction {
  mode: 'block';
  /** The element it was captured from, or null when authored from scratch. */
  element: HTMLElement | null;
  /**
   * The elements it was captured from, when it was captured from several at once.
   *
   * Empty otherwise. More than one forces the block to be a component and leaves `element`
   * null, so nothing is linked: see `beginGroupBlockExtraction`.
   */
  group: readonly HTMLElement[];
  /** The block being replaced, or null when this will be a new one. */
  id: string | null;
  name: string;
  kind: BlockKind;
  category: string;
  description: string;
  html: string;
  css: string;
  /** Global classes staged by the block CSS destination until the block is saved. */
  globalClasses: Record<string, Record<string, string>>;
  /**
   * Which pane of the dialog is showing.
   *
   * `props` is only reachable when the markup has `{{placeholders}}`, so a block
   * without any is a single step and never mentions props at all.
   */
  step: 'source' | 'props';
  /** The props step's rows, built on the way into it. */
  props: BlockPropRow[];
  /**
   * Whether saving should also rebuild the copies already placed in the page.
   *
   * Off by default, and that default is a judgement rather than laziness. A placed block is
   * content: it has been written into, restyled, had things added to it. Rebuilding it from
   * the template is exactly the right thing to want and exactly the wrong thing to do without
   * being asked, because everything done to it since goes. So the dialog offers it with the
   * count in view, and leaving it off is answered by a toast that offers it again — which
   * means declining here is not a dead end.
   *
   * Only ever consulted when editing an existing block. A block being created for the first
   * time has nothing in the page to apply to.
   */
  applyToInstances: boolean;
  /**
   * Where the new block goes once it is saved, when it was started from the `+` picker.
   *
   * The picker used to have no way to make a block at all: with nothing matching, the user was
   * sent off to the Library panel, and what they made there only became a card they then had to
   * insert by hand. A draft started from the picker remembers the `+` position so saving puts the
   * block where they asked for one. Null for every other entry point, which only saves.
   */
  insertAt: InsertAnchor | null;
  error: string;
}

export type Extraction = ClassExtraction | BlockExtraction;

/**
 * A question that has to be answered before something irreversible happens.
 *
 * Deliberately not a `window.confirm`, and deliberately not per-feature. The editor already
 * owns a modal layer and a visual language, and a native dialog would be the one surface in
 * the product that looks like 1997 and cannot say which nine elements are about to change.
 *
 * Held on the store like every other dialog, so the same rules apply for free: the page goes
 * inert behind it, Escape cancels, and only one can be open.
 *
 * The bar for using it is narrow on purpose. Almost everything here is undoable, and an undo
 * stack is a better answer than a prompt — a prompt in front of a reversible action is a tax
 * on the ninety-nine times the user meant it. It is for the cases where the cost of being
 * wrong is high enough that the user should look at the number first.
 */
/** A style change from an AI run, held for review because it would reach other elements. */
/** What the AI menu shows for one selection, kept while the menu is closed. */
interface AiSession {
  aiDraft: string;
  aiOutcome: RunOutcome | null;
  aiRequests: readonly AiSentRequest[];
  aiReview: readonly AiReviewItem[];
}

const EMPTY_AI_SESSION: AiSession = { aiDraft: '', aiOutcome: null, aiRequests: [], aiReview: [] };

/**
 * A change from an AI run, held for review because it would reach other elements: a style
 * declaration (placed on the cascade ladder), or a definition the element depends on (a
 * `@keyframes`, a design token), written where it lives once confirmed.
 */
export type AiReviewItem =
  | { kind: 'style'; id: string; element: HTMLElement; change: AiStyleChange }
  | {
    kind: 'definition';
    id: string;
    element: HTMLElement;
    /** What it is: `@keyframes spin`, `--brand`. */
    title: string;
    /** What changes in it, in a sentence. */
    summary: string;
    /** The file, and the existing or new rule it is written to. */
    where: string;
    /** How many elements or places it reaches. */
    reach: number;
    build: () => Command | null;
  };

export interface ConfirmRequest {
  title: string;
  /** The consequence, in a sentence. */
  message: string;
  /** What is at stake, when a count or a list makes it concrete. */
  detail?: string;
  /** Names the action rather than saying "OK", so the button is the answer to the title. */
  confirmLabel: string;
  /**
   * Names the refusal, for a question where "Cancel" is the wrong word.
   *
   * Cancelling a delete abandons an action nobody has started. Declining one change in the
   * middle of a run of them is a decision about that change, and the run carries on — so the
   * button says "Skip this change" rather than implying the whole thing stops.
   */
  dismissLabel?: string;
  /** `danger` for something that destroys, `warn` for something that overwrites. */
  tone: 'danger' | 'warn';
  /** Whether undo will get it back, which is the most useful thing the dialog can say. */
  reversible?: boolean;
  run: () => void;
  /**
   * What to do when the answer is no.
   *
   * Absent for the original callers, and correctly so: a confirmation in front of a
   * destructive action has nothing to do on refusal. A question asked *during* something
   * does — whatever is waiting on the answer has to be told, or it waits for ever.
   */
  onDismiss?: () => void;
}

/**
 * One class or CSS rule, opened in a dialog of its own.
 *
 * The design system panel used to answer "create this" by expanding a card in the list
 * below the composer, which fails in precisely the case the composer is most used in.
 * The panel has a search field over all three registries, and each section's own
 * composer draft doubles as a second filter — so submitting `new` while the panel is
 * filtered to `art` created the class, said so, and showed an empty list. Unfiltered it
 * is not much better: the card lands wherever the registry's order puts it, and for a
 * selector as common as `p` that is behind every other rule whose text mentions one.
 *
 * So what was just asked for is put in front of the user rather than somewhere in a list
 * they now have to go and find it in. Held on the store like every other dialog, which
 * is also the only place it can live: the dock clips its descendants and carries a
 * backdrop filter, making it the containing block for anything fixed inside it, so a
 * dialog rendered by a panel would be trapped in a 320px column.
 */
export interface StyleEdit {
  kind: 'class' | 'rule';
  /** The class name without its dot, or the rule's canonical selector. */
  name: string;
  /**
   * Whether the act that opened this made it, as against opening one already there.
   *
   * Worth saying in the dialog because the two are the same gesture with different
   * consequences, and the toast that used to carry the distinction is now redundant
   * with the dialog that appears beside it.
   */
  created: boolean;
}

/**
 * A handle drag in progress, as the chrome needs to see it.
 *
 * Deliberately not a share of `drag`. That slice means "a reorder is happening", and a great deal
 * hangs off it: the element goes translucent and unclickable, the layer dashes its outline and
 * hides its own controls, a chip follows the pointer, hover is suppressed, Escape cancels a
 * reorder. A resize is none of those things — the element stays solid and where it is, and what
 * the user needs to see is the number they are producing.
 */
/**
 * Where one part of the design system is kept, for the save dialog's status.
 *
 * `state` is deliberately four values rather than a boolean. "Nothing to keep" and "kept nowhere"
 * look the same in a checkbox and mean opposite things to the person reading it: one is fine and
 * the other is work about to be lost.
 */
export interface DesignSystemPart {
  part: 'tokens' | 'classes' | 'rules' | 'library';
  count: number;
  /** A project-relative path, a stylesheet label, or `'this page'`. */
  where: string;
  state: 'filed' | 'unfiled' | 'empty' | 'removing';
}

export interface TransformState {
  element: HTMLElement;
  mode: TransformMode;
  /** Which handle, for a resize. Null for a move or a rotate. */
  handle: ResizeHandle | null;
  /** The values being written, live, for the badge to show while the pointer moves. */
  readout: string;
  /** What a held modifier would do, so the shortcut is discoverable mid-gesture. */
  hint: string;
}

/** An element, and the library block it is an instance of. */
export interface BlockInstance {
  block: LibraryBlock;
  /** The props it was built with, or the block's defaults when the values were lost. */
  values: Record<string, string>;
  /**
   * True when the overlay put this element in the page, rather than the page having
   * come with it and the user having saved it as a block afterwards.
   *
   * Only ever wording: "Inserted as" against "Saved as". Both are instances and both
   * sync the same way.
   */
  placed: boolean;
}

/** Which language the Code panel is showing. */
export type CodeTab = 'html' | 'css' | 'js';

/** Everything a block draft starts as, before an entry point fills in what it knows. */
function emptyBlockDraft(): BlockExtraction {
  return {
    mode: 'block',
    element: null,
    group: [],
    id: null,
    name: '',
    kind: 'component',
    category: '',
    description: '',
    html: '',
    css: '',
    globalClasses: {},
    step: 'source',
    props: [],
    applyToInstances: false,
    insertAt: null,
    error: '',
  };
}

function blockStateSnapshot(block: LibraryBlock | undefined): string | undefined {
  if (!block) return undefined;
  return JSON.stringify({
    id: block.id,
    name: block.name,
    kind: block.kind,
    category: block.category ?? '',
    description: block.description ?? '',
    html: block.html,
    css: block.css ?? '',
    props: block.props ?? null,
    icon: block.icon ?? '',
    slots: Boolean(block.slots),
  });
}

/** The pages of the Settings dialog, in the order its side tabs list them. */
export type SettingsCategory = 'general' | 'design' | 'viewports' | 'ai';

export interface EditorState {
  editing: boolean;
  selected: HTMLElement | null;
  /**
   * Every selected element, in document order. Empty, one element, or a multi-selection.
   *
   * `selected` is always the primary member of this list, or null when it is empty. The primary
   * is kept apart because it is the first element *selected*, which the panels show, not the
   * first in document order, which every group action works from.
   */
  selection: readonly HTMLElement[];
  /** The member whose thumb opened the quick menu. Null means "the primary". */
  quickMenuAnchor: HTMLElement | null;
  /**
   * Where the quick menu opens when it was asked for at a point rather than beside a thumb: the
   * Layers panel's right-click, in viewport pixels. Null means "beside the anchor's thumb".
   */
  quickMenuPoint: { x: number; y: number } | null;
  hovered: HTMLElement | null;
  textEditing: HTMLElement | null;
  /*
   * The selection panel (right): Styles, Props, Media, Code. The names predate the second panel
   * and are kept, because fixtures, the viewport preview and the public snapshot all read them.
   */
  dockOpen: boolean;
  dockTab: PanelId;
  /**
   * Where the user dragged the toolbar to, or null until they do: the bar then centres itself
   * on the window once (see the toolbar) and stays there. Only a drag writes it. A resize used
   * to clamp and write it back, so a narrow window moment lost the place for good.
   */
  toolbar: { x: number; y: number } | null;
  dockWidth: number;
  /**
   * Set once the dock has been dragged away from its edge.
   *
   * `null` keeps it anchored to the right, stretched between the top and bottom
   * margins, which is the right default. Dragging switches it to an explicit box
   * so it can be parked anywhere, including over a wide layout's empty gutter.
   */
  dockFloat: { x: number; y: number; height: number } | null;
  /** The page panel (left): Layers, Blocks, Tokens, SEO. The selection panel's fields, mirrored. */
  pageOpen: boolean;
  pageTab: PanelId;
  pageWidth: number;
  /** As `dockFloat`: null keeps the page panel anchored to the left edge. */
  pageFloat: { x: number; y: number; height: number } | null;
  /** Floating over the page, or pinned to the window edges with the page laid out between. */
  layout: 'float' | 'dock';
  /**
   * Whether the "Previewing…" label shows. Set by a viewport change and by docking, cleared by
   * the label's own close button, which leaves the width alone.
   */
  previewLabel: boolean;
  /** The read-only keyboard shortcuts dialog. */
  shortcutsOpen: boolean;
  drag: DragState | null;
  quickMenuOpen: boolean;
  /**
   * How many elements the editor's clipboard holds, 0 when nothing has been copied.
   *
   * In the store so the menu can watch it: `hasCopiedElement` is a getter nothing observes, so a
   * menu that was open while Mod+C was pressed kept its Paste items disabled.
   */
  clipboardSize: number;
  insertAnchor: InsertAnchor | null;
  /**
   * Whether the AI menu is open on the selected element.
   *
   * Anchored to the selection rather than parked somewhere, so it closes when the selection
   * changes for the same reason the quick menu does: a prompt aimed at one element and a
   * different element highlighted is the worst kind of ambiguity in a direct-manipulation tool.
   */
  aiMenuOpen: boolean;
  /**
   * The member of a multi-selection the AI menu was opened from (its thumb's menu), so it sits
   * beside that one. Null means "the primary".
   */
  aiMenuAnchor: HTMLElement | null;
  /** Whether the Settings dialog is open. */
  aiSettingsOpen: boolean;
  /**
   * Which page of Settings is showing.
   *
   * In the store rather than in the dialog because the opener decides it: the AI menu's buttons
   * are about providers and land there, the toolbar's gear lands on General.
   */
  settingsCategory: SettingsCategory;
  /**
   * The last run's account of itself, kept after the run ends.
   *
   * The transcript is the answer to "what did it just do to my page", which is a question asked
   * *after* the changes land — so it outlives the run that produced it and is cleared by the
   * next prompt or by closing the menu.
   */
  aiOutcome: RunOutcome | null;
  /**
   * What the last request put in front of the model, one entry per element asked about, for the
   * AI menu's debugging view. Recorded as each request is made, so it shows while a run is still
   * waiting for a reply, and forgotten with the transcript.
   */
  aiRequests: readonly AiSentRequest[];
  /**
   * Style changes from the last run that would reach a place other elements use, held for the AI
   * menu's review rather than written: each is written once a place is picked, and a shared one
   * asks first. Forgotten with the transcript.
   */
  aiReview: readonly AiReviewItem[];
  /** What is typed in the AI menu's box, kept with the rest of its session. */
  aiDraft: string;
  /** True while a request is in flight, so the menu can offer Stop instead of Send. */
  aiBusy: boolean;
  /**
   * How much of the element's surroundings the next request describes.
   *
   * In the store rather than in the popover's own state because it survives the popover: it is a
   * preference about requests, and a user who turned the parent on to fix one alignment will want
   * it on for the next one. Not on the provider set, though — it says nothing about trust and has
   * no business travelling in a design-system seed.
   *
   * Starts minimal. See `AiContextScope`.
   */
  aiContextScope: AiContextScope;
  /**
   * A blob of HTML being pasted in, held while the user writes it.
   *
   * Deliberately not part of `insertAnchor`. The insert menu exists only while that is set,
   * and committing clears it — so a dialog owned by the menu would be torn down by its own
   * success. This holds its own copy of where the markup is going, which also lets the
   * position be changed from inside the dialog without reopening anything.
   */
  htmlPaste: HtmlPaste | null;
  /** A captured block pasted from the clipboard, held until the user picks insert and/or save. */
  capturePaste: CapturePaste | null;
  /** A CSS buffer waiting for an explicit destination and an atomic commit. */
  cssPaste: CssPaste | null;
  /**
   * How much of the design system a save writes.
   *
   * Separate from where it goes. An imported system is a vocabulary and a page usually speaks
   * a fraction of it, so writing the lot into a single-file export ships somebody's whole
   * theme alongside a page that used two colours of it.
   */
  designSystemScope: DesignSystemScope;
  /**
   * Whether a saved page carries the block library with it.
   *
   * Separate from `designSystemScope`, which is about CSS: tokens, classes and rules reach a
   * file as stylesheet text, and blocks cannot — a block is markup plus props plus, sometimes,
   * a module, so the only thing that can carry one is the seed format. Different payload,
   * different destination, different question.
   *
   * On by default, and only consequential when there is something to carry: a library of nothing
   * but presets produces no seed and no tag, because the next load rebuilds those for itself.
   */
  saveBlockLibrary: boolean;
  /**
   * Take the library out of the page on the next save, rather than leaving or updating it.
   *
   * The third state the tick cannot hold. Unticking says "do not update it this time", which has
   * to leave a library already in the file alone — otherwise every save with the box clear would
   * quietly delete work. So getting rid of it is a separate, deliberate act, and this is how it
   * is remembered between asking for it and the save that carries it out.
   */
  removeBlockLibrary: boolean;
  /**
   * Whether double line breaks become paragraph splits on their own. Mirrors `engine.settings`
   * so the chrome re-renders when it changes; the registry is the authority.
   */
  splitDoubleBreaks: boolean;
  /** The user's own viewport sizes, mirrored from `engine.settings` like `splitDoubleBreaks`. */
  viewportSizes: readonly number[];
  /**
   * The width the page is previewed at, or null for Actual: the page as it renders in this window.
   * Owned by `engine.viewport`; set through `setPreviewWidth`.
   */
  previewWidth: number | null;
  /**
   * 0 while edits follow the previewed width's size (the Styles panel picks it); bumped each time
   * "Edit for all sizes" is asked, so a second ask after a hand pick is seen as one. Back to 0 at
   * every new width. Set through `editForAllSizes`.
   */
  allSizes: number;
  /**
   * The width the toolbar's size note was shown for, picked from the preview size list: the
   * Styles panel shows its line about the size only then, and only until a pick of its own.
   * Null at any other width. Set through `noteSizePick`.
   */
  sizeNoteWidth: number | null;
  extraction: Extraction | null;
  /** A single class or rule opened for editing on its own, when one is. */
  styleEdit: StyleEdit | null;
  /** A destructive action waiting to be confirmed. */
  confirm: ConfirmRequest | null;
  /** A resize, move or rotate being dragged out on the page. */
  transform: TransformState | null;
  /**
   * Which language the Code panel is showing, in the dock and expanded alike.
   *
   * One value for both, so expanding does not land you somewhere else and collapsing
   * brings you back to what you were reading. It lives here rather than in a panel
   * because the fullscreen view has to outlive the panel that opened it.
   */
  codeTab: CodeTab;
  /** Whether the fullscreen code view is open. */
  codeWorkspace: boolean;
  toast: ToastMessage | null;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  changeCount: number;
  /** Bumped whenever on-screen geometry may have changed. */
  geometry: number;
  /** Bumped whenever tokens, classes or blocks change. */
  registry: number;
  /** Bumped whenever the selected element's own attributes/content change. */
  revision: number;
  theme: 'dark' | 'light';
  accent: string;
  saving: boolean;
  savePreview: string | null;
  /** The connected project, when the editor can reach the page's files. */
  project: ProjectInfo | null;
  /** The files the next save would write, once it has been worked out. */
  writePlan: WritePlan | null;
  /** True while the plan is being built, which needs to read from disk. */
  planning: boolean;
  /**
   * Which step the save dialog should open on.
   *
   * Read once when the dialog mounts, so somewhere else in the UI can send the user
   * straight to the file plan — the CSS and JS panels do, when a file they cannot read
   * is exactly the thing the plan would explain.
   */
  saveView: 'review' | 'files';
  /** The open targeted-source edit, when one is open. */
  sourceEdit: SourceEdit | null;
  /**
   * How the page should be written out when there is no project to write into.
   *
   * Two decisions: which kinds of asset to save, and whether the result is one self-contained
   * file or a folder of them. Held in the store rather than in the dialog so it survives the
   * dialog being closed and reopened — someone who chose not to bring their webfonts once
   * meant it.
   */
  bundleOptions: BundleOptions;
  /** The export the current choices would produce, once it has been built. */
  bundlePlan: BundlePlan | null;
  /** True while it is being built, which means reading every asset. */
  bundling: boolean;
  /**
   * What to call the file, without its extension, when the page's own name is not it.
   *
   * Null means the name comes from `options.fileName`, which is normally the file the page
   * was opened from — the right default, since the usual intent is to write back a copy of
   * the same page. Someone keeping the original alongside a variant needs to say otherwise,
   * and that is what this holds. The extension is not theirs to choose: it follows the
   * shape, and a `.zip` named `.html` would be a file that does not open.
   */
  exportName: string | null;
  /**
   * Whether to ask where the file goes rather than sending it to the download folder.
   *
   * Only meaningful where the browser has a save picker. On by default there, because
   * "where did that go" is a worse first experience than one extra dialog, and because a
   * picker is also the only way to overwrite the file the page was opened from.
   */
  exportPrompt: boolean;
}

/**
 * A targeted edit to the code that renders a piece of the page.
 *
 * Holds the whole file as well as the window, because the window is only meaningful
 * spliced back into it, and re-reading on commit would mean writing against a file
 * that may have moved on since it was shown.
 */
export interface SourceEdit {
  element: HTMLElement;
  provenance: Provenance;
  target: SourceTarget;
  /** The file as read. `null` while the read is in flight. */
  file: string | null;
  window: SourceWindow | null;
  /** The buffer, which starts as the window's own text. */
  draft: string;
  /** What the element showed, so the dialog can say what it went looking for. */
  text: string;
  error: string;
  /** Set once the edit has been recorded, so the dialog can say it landed. */
  recorded: boolean;
  /** True when the file was found by searching for the text rather than named outright. */
  searched: boolean;
  /** How many files the text was found in, when searching. */
  candidates: number;
}

/** What the UI needs to know about a connected project. */
export interface ProjectInfo {
  kind: FileHostKind;
  label: string;
  /**
   * True when a dev server that was connected has stopped answering, or restarted and
   * no longer accepts this page's token. Still the project — the edits are still meant
   * for it — but nothing can be read or written until it is reconnected.
   */
  lost?: boolean;
}


/** `1 file`, `3 files`. */
function filesCount(count: number): string {
  return `${count} file${count === 1 ? '' : 's'}`;
}

/**
 * The editor engine.
 *
 * Everything stateful lives here: what is selected, the undo stack, the design
 * system registries, and the page-level event listeners. The Lit components are
 * a pure projection of `store.value` plus calls back into these methods, which
 * keeps the UI replaceable and the behaviour testable without a DOM harness for
 * every panel.
 */
/**
 * Replay a declaration list onto a live rule, in order.
 *
 * For the one thing a single `setProperty` cannot express: a reorder. When a block holds both a
 * shorthand and one of its longhands, which wins is decided by which comes last — so promoting a
 * side changes the rendered result without changing any value. The CSSOM has no "move this
 * declaration" operation, and re-applying in order is what it does have.
 *
 * Reached only when the order actually changed, which is rare: an ordinary value edit paints with
 * one `setProperty` and never comes through here.
 */
function paintInOrder(rule: CSSStyleRule, declarations: readonly Declaration[]): void {
  for (const one of declarations) {
    rule.style.setProperty(one.property, one.value, one.important ? 'important' : '');
  }
}

/**
 * Every at-rule prelude around a rule, as authored, outermost first.
 *
 * The identity of a rule that has no readable location (a constructed sheet): with the selector, it
 * tells `.card` from `.card` inside `@media`. Authored, so a viewport preview's rewrite of the media
 * text cannot change the key mid-session.
 */
function authoredContext(rule: CSSRule): string {
  const out: string[] = [];
  for (let at = rule.parentRule; at; at = at.parentRule) {
    if (!(at instanceof CSSStyleRule)) out.unshift(authoredPrelude(at));
  }
  return out.join(' ');
}

/**
 * A registry value with its importance decided: the explicit flag, else what was typed, else what
 * the declaration it replaces had. Registries keep `!important` inside the text (`toRecord`).
 */
function keepImportance(value: string, current: string | undefined, important?: boolean): string {
  const { value: text, important: typed } = splitImportant(value);
  if (!text) return '';
  const was = splitImportant(current ?? '').important === true;
  return (important ?? typed ?? was) ? `${text} !important` : text;
}

/** How a person reads a managed rule's name: the selector, and its media condition when it has one. */
function ruleName(rule: Pick<DesignRule, 'selector' | 'media'>): string {
  return rule.media ? `${rule.selector} at @media ${rule.media}` : rule.selector;
}

/** `detail.media` for a record about a media rule, so the prompt can tell the two `.card`s apart. */
function mediaDetail(rule: Pick<DesignRule, 'media'>): { media?: string } {
  return rule.media ? { media: rule.media } : {};
}



/** Whether a selector names `.name` as a class token. */
function mentionsClass(selector: string, name: string): boolean {
  return new RegExp(`\\.${escapeRegExp(CSS.escape(name))}(?![\\w-])`).test(selector);
}

/** Every readable style rule in the document's sheets, with its innermost media condition. */
function eachStyleRule(
  visit: (rule: CSSStyleRule, media: string | null) => boolean | void,
  options: { pageOnly?: boolean } = {},
): void {
  const walk = (container: CSSStyleSheet | CSSGroupingRule, media: string | null): boolean => {
    let rules: CSSRuleList;
    try {
      rules = container.cssRules;
    } catch {
      return false;
    }
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule && visit(rule, media) === true) return true;
      if (rule instanceof CSSGroupingRule && !(rule instanceof CSSStyleRule)) {
        if (walk(rule, rule instanceof CSSMediaRule ? authoredMediaText(rule.media) : media)) return true;
      }
    }
    return false;
  };
  for (const sheet of Array.from(document.styleSheets)) {
    const owner = sheet.ownerNode;
    if (owner instanceof Element && owner.hasAttribute('data-heo-internal')) continue;
    if (options.pageOnly && owner instanceof Element && owner.hasAttribute('data-heo-generated')) continue;
    if (walk(sheet, null)) return;
  }
}

/** Whether any readable selector names `.name`, so an automatic class never collides with one. */
function selectorsMention(name: string): boolean {
  let found = false;
  eachStyleRule((rule) => {
    found = mentionsClass(rule.selectorText, name);
    return found;
  });
  return found;
}

/** A page rule (not the editor's) with exactly this selector in its list, at this media condition. */
function findPageRule(selector: string, media: string | null): CSSStyleRule | null {
  const tidy = (text: string): string => text.replace(/\s+/g, ' ').trim();
  const wanted = tidy(selector);
  const condition = media ? normalizeMedia(media) : null;
  let found: CSSStyleRule | null = null;
  eachStyleRule((rule, at) => {
    if ((at ? normalizeMedia(at) : null) !== condition) return false;
    if (!splitSelectorList(rule.selectorText).some((part) => tidy(part) === wanted)) return false;
    found = rule;
    return true;
  }, { pageOnly: true });
  return found;
}

/** How long after a change the page is compared with its file again. */
const SOURCE_INDEX_DELAY_MS = 250;
/** How old a comparison may be before selecting an element asks for a fresh one. */
const SOURCE_INDEX_MAX_AGE_MS = 1500;

/** A finding from the file comparison, in the vocabulary the rest of the editor speaks. */
function fromSourceRisk(risk: SourceRisk): Provenance {
  switch (risk.kind) {
    case 'not-in-file':
      return { kind: 'file', confidence: 'likely', subtree: true };
    case 'text-differs':
      return { kind: 'changed', confidence: 'likely' };
    case 'attributes-differ':
      return { kind: 'attributes', confidence: 'possible', attributes: risk.attributes };
    case 'uncertain':
      return { kind: 'uncertain', confidence: 'possible' };
    case 'shadow':
      return { kind: 'shadow', confidence: 'likely' };
  }
}

export class EditorEngine {
  readonly store: Store<EditorState>;
  readonly history = new History();
  readonly tokens = new TokenRegistry();
  readonly classes = new ClassRegistry();
  /**
   * CSS rules the editor owns: a selector and the declarations it sets.
   *
   * The vocabulary neither of the other two can express. A class has to be put on an
   * element by hand, so "every `h2` on this page" or "a `p` directly inside `.prose`"
   * had nowhere to live except the CSS panel's raw text.
   */
  readonly rules = new RuleRegistry();
  /** The `@keyframes` the editor owns (an AI run's): saved with the design system. */
  readonly keyframes = new KeyframesRegistry();
  /** The web fonts the page carries: their files kept with it, their `@font-face` rules managed. */
  readonly fonts = new FontRegistry();
  /**
   * The ready-made animations' keyframes, all of them, so any animation the Styles panel writes
   * plays while editing. A save writes only the ones the page refers to (`designSystemParts`).
   */
  readonly #animationSheet = new ManagedStyleSheet('heo-animation-library', { internal: true });
  /** Keyframes named per page (a typewriter's), added to the live library as they are written. */
  readonly #namedAnimations = new Set<string>();
  readonly library: BlockLibrary;
  /**
   * The AI capability: configured providers, what each may change, and the boundary.
   *
   * Empty until the user configures a provider, which is deliberate — see `AiAgent`.
   */
  readonly ai = new AiAgent();
  /** Editor preferences that travel with the page in its seed. */
  readonly settings = new SettingsRegistry();
  readonly options: MountOptions;
  /**
   * Media queries answered at any width, for the cascade model and every legacy reader.
   *
   * Under the overlay host when there is one, so the iframe it uses sits inside the editor's own
   * tree; created lazily, on the first question about a width other than the window's.
   */
  readonly #media = new MediaEvaluator(() => document.querySelector(HOST_TAG));
  /**
   * The viewport preview: page media queries evaluated at a chosen width and rewritten in place.
   * Survives panel renders and selection changes; ends with editing, or with `destroy()`.
   */
  readonly viewport = new ViewportPreview(this.#media, {
    onChange: () => this.#bumpGeometry(),
    /*
     * Floating, a panel at its edge keeps its width and the gutter, and a moved one keeps nothing
     * (the page panel too now, not only the right one). Docked, the panels and the bar keep what
     * they cover, and the page is laid out between them. Nothing while Edit is off, when the panels
     * are hidden: the page goes back to the window then, docked or not.
     */
    insets: () => {
      const s = this.store.value;
      const docked = s.editing && s.layout === 'dock';
      const keeps = (open: boolean, width: number, moved: boolean): number =>
        !s.editing || !open ? 0 : docked ? width : moved ? 0 : width + DOCK_GUTTER;
      return {
        docked,
        left: keeps(s.pageOpen, s.pageWidth, s.pageFloat !== null),
        right: keeps(s.dockOpen, s.dockWidth, s.dockFloat !== null),
        top: docked ? DOCKED_BAR_HEIGHT : 0,
      };
    },
  });

  #listeners: Array<() => void> = [];
  #observers: Array<MutationObserver | ResizeObserver | IntersectionObserver> = [];
  #geometryFrame = 0;
  /** The reflow glide currently on screen, and the loop tracking it. */
  #glides = new Set<Animation>();
  #glideFrame = 0;
  #toastTimer = 0;
  #toastId = 0;
  #textEditSnapshot: string | null = null;
  /** Every DOM operation the current text edit makes, for an exact undo and an exact save. */
  #textEditJournal: { end(): DomOp[]; cancel(): void } | null = null;
  /** Takes off what `beginTextEdit` attached to the element. */
  #textEditCleanup: (() => void) | null = null;
  /** The same for the drag in flight. */
  #dragJournal: { end(): DomOp[]; cancel(): void } | null = null;
  /**
   * What each file received from a save in this session, so the next save knows what is already
   * in it. Keyed by project path.
   */
  #writtenDocuments = new Map<string, { text: string; ops: readonly (readonly DomOp[])[] }>();
  /**
   * The same record for this page's own file, kept apart from its path.
   *
   * The save files it under the host's path for the page, but the live checks — the badge, the
   * "cannot be written" warning, Save as HTML — can be asked with no host, or another one, where
   * the page goes by another path. Looking it up under that path found nothing, so every check
   * after the first save compared the new file against the old journal and called the user's own
   * saved edits the page's code at work.
   */
  #writtenPage: { text: string; ops: readonly (readonly DomOp[])[] } | null = null;
  /** Design-system declarations a save put into each file's own rules, by path. */
  #placements = new Map<string, Placement[]>();
  /** Identity of the descendants the snapshot above was taken with. See `beginTextEdit`. */
  #textEditIdentity: IdentityMap | undefined = undefined;
  /** The edited element's text as the edit began, for `restorePlainSpaces`. */
  #textEditText: string | null = null;
  /**
   * The element pasted into, and its text a moment before, held until the paste lands.
   *
   * A paste is the one edit that arrives as a block, so it is also the one worth cleaning
   * up on its own rather than waiting for the commit: the region it touched is known
   * exactly, which is the narrowest the whitespace fix can ever be scoped.
   */
  #pastedInto: { el: HTMLElement; text: string } | null = null;
  /**
   * Whether the press now in progress landed inside a live text edit.
   *
   * Which is to say: whether a sweep through some words is underway. Recorded on
   * `pointerdown` because that is the only moment it is knowable — by the time the release
   * arrives the pointer may be anywhere, and often is, since selecting to the end of a
   * paragraph means dragging past its edge.
   */
  #pressBeganInTextEdit = false;
  #destroyed = false;
  /** Which export build is the current one, so an overtaken one stays quiet. */
  #bundleRun = 0;
  /** The pending rebuild after an option change, so a burst of clicks builds once. */
  #bundleTimer: ReturnType<typeof setTimeout> | null = null;
  /** The pending save re-plan, for the same reason. See `#replanSave`. */
  #replanTimer: ReturnType<typeof setTimeout> | null = null;
  /** The pending placeability check. See `#checkPlaceability`. */
  #placeTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * The reason the user has already been told this change set forces a rewrite, if any.
   *
   * The reason rather than a flag, because "already said" has to mean "already said *this*".
   * Once per descent into the state is not enough: a change set can be unplaceable for one
   * reason and then acquire a second, independent one — an element the file has never seen, and
   * then a document-wide edit — and the second is news the first does not cover. Keyed on the
   * sentence, each distinct cause is announced once and a run of edits that keeps producing the
   * same one stays quiet.
   *
   * Cleared as soon as the change set can be written as edits again — including by the undo the
   * warning offers — so the same cause returning is announced afresh.
   */
  #warnedAboutRewrite: string | null = null;
  /** Deferred seed and design-system loads, so `whenReady` has something to await. */
  #pending = new Set<Promise<unknown>>();

  /**
   * Which library block produced an element, and with what prop values.
   *
   * Keyed on the node rather than written into an attribute, so nothing leaks into
   * the exported HTML and the record survives moves, undo and redo — all of which
   * re-insert the very same node. A WeakMap also means a deleted element's entry
   * disappears with it.
   */
  #instances = new WeakMap<HTMLElement, { blockId: string; values: Record<string, string>; css: string }>();

  /**
   * The inline value a live preview is painting over.
   *
   * At most one at a time: a preview belongs to the field the user is currently in,
   * and moving to another field commits or abandons the last one.
   */
  /*
   * No `priority` field: `!important` travels inside `before`.
   *
   * The value comes from the style attribute text now, where `!important` is part of what was
   * written. A separate priority read off the CSSOM would have been empty in exactly the case it
   * exists for, which is worse than not having it.
   */
  #preview: { el: HTMLElement; property: string; before: string; attribute: string | null } | null = null;
  /** Declarations a class had before its live preview started. */
  #classPreview: { name: string; declarations: Record<string, string> } | null = null;
  /**
   * Declarations a registry rule had before its live preview started.
   *
   * Its own field rather than a share of `#rulePreview`, which is about a live
   * `CSSStyleRule` in one of the page's sheets. These two are different objects reached
   * from different panels, and a single slot would let the cascade inspector's
   * exploration be reverted by the tokens panel's — putting a value back onto the wrong
   * rule.
   */
  #designRulePreview: {
    key: string;
    selector: string;
    media?: string;
    declarations: Record<string, string>;
  } | null = null;
  /** The rule declaration a live preview is painting over. */
  #rulePreview:
    | { rule: CSSStyleRule; property: string; before: string; priority: string }
    | null = null;

  /* Reorder bookkeeping. Timing, not UI state, so it stays out of the store. */
  #dragPending: { placement: DropPlacement; since: number } | null = null;
  #dragTimer: ReturnType<typeof setTimeout> | null = null;
  #dragSettledAt = 0;
  #dragSettledAtPointer = { x: 0, y: 0 };
  /** When the pointer left the current parent's frame, for the leave gesture. */
  #dragLeftHomeAt: number | null = null;
  /** The container the pointer is resting inside, for the nest gesture. */
  #dragDwell: { host: HTMLElement; since: number } | null = null;

  /**
   * Make these library animation names play live: the fixed presets are in the library sheet from
   * the start, but a typewriter's keyframes depend on its name (its texts and timing), so they are
   * added here as they are written. Saving needs nothing of this: the design system writes the
   * keyframes every name a page uses stands for.
   */
  useAnimationNames(names: Iterable<string>): void {
    const before = this.#namedAnimations.size;
    for (const name of names) if (isTypewriterName(name)) this.#namedAnimations.add(name);
    if (this.#namedAnimations.size === before) return;
    const named = animationLibraryCss(this.#namedAnimations);
    this.#animationSheet.write(`${animationLibraryCss()}\n\n${named}`);
  }

  constructor(options: MountOptions = {}) {
    this.options = options;
    this.#animationSheet.write(animationLibraryCss());
    // `null` width means the width the page renders at: the preview's, else the window's.
    // The rendered width, not the asked one: docked at Actual the page answers at the room.
    bindViewport(this.#media, () => this.viewport.renderWidth);
    this.#sourceAccess = { endpoint: options.sourceEndpoint, token: options.sourceToken };
    // A change to something inside a shadow tree is journaled from inside that tree.
    this.history.observeRootsWith((record) => shadowRootsOf(elementOfRecord(record)));
    /*
     * A change that leaves something HTML cannot express is undone on the spot, with the reason.
     * Said after the command's own message, which would otherwise announce a success.
     */
    this.history.validateWith(refusalFor, (reason) => {
      setTimeout(() => this.notify(`Undone: ${reason}.`, 'warn'), 0);
    });
    this.library = new BlockLibrary({ presets: options.presets !== false });
    this.store = new Store<EditorState>({
      editing: Boolean(options.startInEditMode),
      selected: null,
      selection: [],
      quickMenuAnchor: null,
      quickMenuPoint: null,
      hovered: null,
      textEditing: null,
      dockOpen: false,
      dockTab: 'styles',
      toolbar: null,
      dockWidth: 340,
      dockFloat: null,
      pageOpen: false,
      pageTab: 'tree',
      // Wide enough for its four tabs on one line: at 264px SEO wrapped to a second, and at 320px
      // it still did by a pixel (the strip needs about 322px).
      pageWidth: 328,
      pageFloat: null,
      layout: 'float',
      previewLabel: false,
      shortcutsOpen: false,
      drag: null,
      quickMenuOpen: false,
      clipboardSize: 0,
      insertAnchor: null,
      aiMenuOpen: false,
      aiMenuAnchor: null,
      aiSettingsOpen: false,
      settingsCategory: 'general',
      aiOutcome: null,
      aiRequests: [],
      aiReview: [],
      aiDraft: '',
      aiBusy: false,
      aiContextScope: { ...DEFAULT_AI_CONTEXT_SCOPE },
      htmlPaste: null,
      capturePaste: null,
      cssPaste: null,
      // Everything, by default: leaving something out is the deliberate act, and a save that
      // quietly dropped part of the vocabulary would be the worse surprise.
      designSystemScope: 'all',
      /*
       * On, because a library that does not travel is a library that is lost.
       *
       * It was off, on the principle that adding a tag to someone's markup should be asked for.
       * But the thing being asked about is work the user did in this session — blocks they made —
       * and the alternative to writing them is losing them on reload. Withholding that by default
       * made the safe-looking option the destructive one.
       *
       * It costs nothing when there is nothing to carry: `blockLibrarySeed` returns empty for a
       * library that is all presets, so a page with no blocks of its own gets no tag and the row
       * is not even drawn.
       */
      saveBlockLibrary: true,
      removeBlockLibrary: false,
      splitDoubleBreaks: false,
      viewportSizes: DEFAULT_SETTINGS.viewportSizes,
      previewWidth: null,
      allSizes: 0,
      sizeNoteWidth: null,
      extraction: null,
      styleEdit: null,
      confirm: null,
      transform: null,
      codeTab: 'html',
      codeWorkspace: false,
      toast: null,
      canUndo: false,
      canRedo: false,
      undoLabel: null,
      changeCount: 0,
      geometry: 0,
      registry: 0,
      revision: 0,
      theme: options.theme === 'light' ? 'light' : 'dark',
      accent: options.accent ?? '#6366f1',
      saving: false,
      savePreview: null,
      project: null,
      writePlan: null,
      planning: false,
      saveView: 'review',
      bundleOptions: { ...DEFAULT_BUNDLE_OPTIONS },
      bundlePlan: null,
      bundling: false,
      exportName: null,
      // Nothing to ask with means nothing to ask, and a switch that does nothing is worse
      // than no switch: the dialog reads this to decide whether to offer the choice at all.
      exportPrompt: savePickerAvailable(),
      sourceEdit: null,
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Lifecycle                                                              */
  /* ---------------------------------------------------------------------- */

  start(): void {
    /*
     * Before the scans, not at the library's first write: the scans skip editor-owned sheets, and
     * a saved `#heo-block-styles` read as page CSS here would put the block selectors into the
     * rules registry (probe R7). Only with a seed, the one case in which a save keeps that id.
     */
    if (document.querySelector(SEED_SCRIPT_SELECTOR)) this.library.claimSavedStyle();
    this.tokens.scanDocument();
    this.classes.scanDocument();
    this.rules.scanDocument();
    this.fonts.scanDocument();
    // Not awaited: everything below works without it, and it only ever improves the answers. See
    // the method for what it improves.
    void this.#cacheStylesheetTexts();
    /*
     * The page's own seed first, then whatever this mount was configured with.
     *
     * That order keeps configuration the more specific answer — a `data-seed` attribute or a
     * `designSystem` plugin option still wins a collision — while a library saved into the page
     * survives, because a seed carrying only blocks cannot be overwritten by options carrying
     * only tokens.
     */
    this.#seedFromDocument();
    this.#seedFromOptions();

    this.#listeners.push(
      this.history.onChange(() => {
        // The page's files may have changed with it; see designFiles.
        this.#historyTick += 1;
        // A commit, undo or redo may have moved or replaced what the trail points at, and the
        // user asked that any edit end the Left/Right walk.
        this.#navTrail = [];
        // First, so anything that renders off this change already knows the index predates it.
        this.#pageGeneration += 1;
        // Whether this change set can still be written as edits to the file, said out loud the
        // moment it stops being true rather than only in the save dialog. See `#checkPlaceability`.
        this.#checkPlaceability();
        this.#scheduleSourceIndex();
        this.store.patch({
          canUndo: this.history.canUndo,
          canRedo: this.history.canRedo,
          undoLabel: this.history.undoLabel,
          changeCount: this.history.netSize,
        });
        this.options.onChange?.(this.history.records);
      }),
      this.tokens.onChange(() => this.#bumpRegistry()),
      this.classes.onChange(() => this.#bumpRegistry()),
      this.rules.onChange(() => this.#bumpRegistry()),
      this.fonts.onChange(() => this.#bumpRegistry()),
      this.library.onChange(() => {
        this.#hydrateBlockInstances();
        // Async (deflate) seeds land here, after `start` has returned.
        this.#reportDroppedLegacyBlocks();
        this.#bumpRegistry();
      }),
    );
    // Seeds are imported before listeners are attached, so hydrate the page once after the
    // initial registries exist. Later imports and upserts flow through the listener above.
    this.#hydrateBlockInstances();
    this.#reportDroppedLegacyBlocks();

    /*
     * Providers, then credentials, and providers from three places that must not erase each other.
     *
     * A key is stored against a set's id, so the sets have to exist before the vault is read or
     * every key would look like one belonging to a provider that had been deleted.
     *
     * The seed has already run above, and may have brought a provider list with it. Then the ones
     * this tab configured by hand come back from storage, then the ones the dev server holds a key
     * for. All three merge: `offer` and `restore` add, where `import` — which the seed path uses —
     * replaces. That distinction is the fix for a provider added in the settings panel vanishing
     * on reload, and for a dev server with one discovered key wiping a hand-made list.
     */
    this.ai.restore();
    if (this.options.aiProviders?.length) this.ai.offer(this.options.aiProviders);
    keyVault.hydrate();
    // And how this tab last scoped a request, which is a preference rather than a provider setting.
    const restoredScope = this.ai.restoreScope();
    if (restoredScope) this.store.patch({ aiContextScope: restoredScope });
    this.#listeners.push(this.ai.onChange(() => this.#bumpRegistry()));
    this.#listeners.push(this.keyframes.onChange(() => this.#bumpRegistry()));
    this.#listeners.push(keyVault.onChange(() => this.#bumpRegistry()));
    // The seed may already have set some, synchronously above, or may set them a tick from now.
    const syncSettings = (): void => {
      this.store.patch({
        splitDoubleBreaks: this.settings.value.splitDoubleBreaks,
        viewportSizes: this.settings.value.viewportSizes,
      });
      this.#replanSave();
    };
    syncSettings();
    this.#listeners.push(this.settings.onChange(syncSettings));
    /*
     * The preview frame is centred in the room the panels leave, so it moves with them. With a
     * width previewed only the frame sheet is rewritten; docked at Actual the room is the width,
     * so a panel resized re-walks the media. One relayout per frame: a resize drag patches the
     * width on every pointermove, and walking the sheets that often made the drag stutter.
     */
    let panelTuple = '';
    let relayoutFrame = 0;
    this.#listeners.push(
      this.store.subscribe((state) => {
        const next = [
          state.editing, state.layout,
          state.pageOpen, state.pageWidth, state.pageFloat !== null,
          state.dockOpen, state.dockWidth, state.dockFloat !== null,
        ].join('|');
        if (next === panelTuple) return;
        panelTuple = next;
        if (relayoutFrame) return;
        relayoutFrame = requestAnimationFrame(() => {
          relayoutFrame = 0;
          this.viewport.relayout();
        });
      }),
      () => cancelAnimationFrame(relayoutFrame),
    );
    // The selected element's grab cursor, kept with whatever decides whether it can be moved.
    let movableTuple = '';
    this.#listeners.push(
      this.store.subscribe((state) => {
        const next = `${state.editing}|${state.selection.length}|${state.revision}|${state.geometry}|${Boolean(state.textEditing)}`;
        if (next === movableTuple && state.selected === this.#movable) return;
        movableTuple = next;
        this.#syncMovable();
      }),
      () => this.#markMovable(null),
    );
    if (this.store.value.editing) void this.#sweepOnLoad();

    this.#bindPageEvents();
    this.#observePage();
    /*
     * The floor under the two better provenance signals.
     *
     * Whatever the wrappers missed by being installed late, and whatever leaves no
     * usable stack, is still knowable from the fact that it appeared after the page
     * parsed. Registered here rather than at module load because it costs an observer
     * and only matters once there is an editor to refuse an edit.
     */
    if (this.options.detectScriptContent !== false) {
      this.#listeners.push(observeRuntimeContent());
      this.#listeners.push(
        onScriptWrite((url) => {
          this.#writingScripts.add(url);
        }),
      );
      // Tracked, because it is a fetch and because a test — or a user — asking "is this
      // text mine to edit" before it lands would get the wrong answer.
      this.track(this.establishContentBaseline());
      /*
       * And again once the page has finished loading, which is the pass that catches the common
       * case.
       *
       * Comparing at mount only works for a script that has already run. A script that fills its
       * container on `DOMContentLoaded` or `load` — which is most of them — runs *after* the
       * overlay is up, so the comparison saw the file and the page agreeing and marked nothing.
       * Every later signal for that content is weaker, and the one the export trusts is this one,
       * so its markup went into the file as though someone had typed it.
       *
       * The listener is registered rather than awaited: the page is usable now, and the answer
       * only has to be right before a save.
       */
      if (document.readyState !== 'complete') {
        const onLoad = (): void => {
          void this.establishContentBaseline();
        };
        addEventListener('load', onLoad, { once: true });
        this.#listeners.push(() => removeEventListener('load', onLoad));
      }
    }

    /*
     * Look for a project without asking for one.
     *
     * A dev server that offered a write endpoint has already given consent on the
     * project's behalf — it only exists because someone added the plugin — so
     * connecting to it is not a decision to put to the user. A folder granted earlier
     * in this browser is the same grant, still live. Neither prompts, and both are
     * tracked so `whenReady()` covers them.
     *
     * The picker is the one thing that never happens on its own: it needs a gesture,
     * and a permission dialog nobody asked for is exactly the behaviour this project
     * has avoided everywhere else.
     */
    this.track(
      this.connectProjectServer().then(async (connected) => {
        if (!connected) await this.restoreProjectFolder();
      }),
    );
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#animationSheet.destroy();
    this.endTextEdit(true);
    // Unmounting mid-gesture has to put the page back: an abandoned drag would
    // otherwise leave the element translucent and, worse, permanently unclickable
    // through its inline `pointer-events: none`, on a page the editor no longer
    // owns. Cancelling also drops the pending dwell timer, which would fire
    // against a torn-down engine.
    this.cancelDrag();
    this.#clearDragTimer();
    // A scheduled export rebuild would otherwise fire against a torn-down engine.
    if (this.#bundleTimer !== null) {
      clearTimeout(this.#bundleTimer);
      this.#bundleTimer = null;
    }
    // And so would a scheduled save re-plan.
    if (this.#replanTimer !== null) {
      clearTimeout(this.#replanTimer);
      this.#replanTimer = null;
    }
    if (this.#placeTimer !== null) {
      clearTimeout(this.#placeTimer);
      this.#placeTimer = null;
    }
    for (const off of this.#listeners) off();
    this.#listeners = [];
    for (const observer of this.#observers) observer.disconnect();
    this.#observers = [];
    if (this.#geometryFrame) cancelAnimationFrame(this.#geometryFrame);
    if (this.#glideFrame) cancelAnimationFrame(this.#glideFrame);
    this.#glideFrame = 0;
    this.#glides.clear();
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    this.tokens.destroy();
    this.classes.destroy();
    this.rules.destroy();
    this.keyframes.destroy();
    this.fonts.destroy();
    this.library.destroy();
    this.ai.destroy();
    // Before the evaluator goes: putting the page back needs nothing from it, but the order reads.
    this.viewport.destroy();
    unbindViewport(this.#media);
    this.#media.destroy();
    // Every `<link>` the editor stood in for goes back to loading its own file. A page
    // the editor has left must not be rendering from a `<style>` the editor put there.
    releaseStyleMirrors();
    resetProvenance();
    // The sheet id table holds stylesheets strongly so a change record can name one.
    // Nothing should outlive the editor that handed the names out.
    resetSheetIds();
    this.#project = null;
  }

  /**
   * Apply the seed the page carries in its own markup, if it has one.
   *
   * This is what makes "write the library into the page" mean anything: the save puts a
   * `<script type="application/heo-seed">` into the file, and this reads it back on the next
   * load. Without it the tag sat in the file being ignored, so a library authored in one session
   * still died with it — the save worked and looked like it worked, and the reload silently
   * dropped everything.
   *
   * It belongs to the engine rather than to the script-tag integration, and that is the actual
   * bug being fixed. Reading it there made it conditional on how the overlay was mounted: the
   * loader-tag path found it, while the Vite plugin — which mounts from a virtual module, with no
   * loader tag anywhere — never looked. A seed in the document is a fact about the document, and
   * every mount path shares the document.
   *
   * Reported rather than swallowed. A seed that will not parse is usually one that has been
   * hand-edited, and silence would leave someone staring at a file that plainly contains their
   * library, wondering why it is not there.
   */
  #seedFromDocument(): void {
    const block = document.querySelector(SEED_SCRIPT_SELECTOR);
    const text = block?.textContent?.trim();
    if (!text) return;
    try {
      this.#applySeed(text);
    } catch (error) {
      console.error('[html-editor-overlay] could not read the seed in this page', error);
      this.notify('This page carries a design system the editor could not read.', 'error');
    }
  }

  #seedFromOptions(): void {
    const { options } = this;
    try {
      if (options.seed) this.#applySeed(options.seed);
      if (options.designSystem) {
        importDesignSystem(options.designSystem, this, { overwrite: true });
      }
      if (options.tokens) {
        this.tokens.import(parseArray(options.tokens), { overwrite: true });
      }
      if (options.classes) {
        this.classes.import(parseArray(options.classes), { overwrite: true });
      }
      if (options.blocks) {
        this.library.import(parseArray(options.blocks), { overwrite: true });
      }
    } catch (error) {
      console.error('[html-editor-overlay] failed to load the supplied design system', error);
      this.notify('Could not load the supplied design system.', 'error');
    }
  }

  /**
   * Apply a seed, synchronously when the format allows it.
   *
   * A plain seed and a JSON document both land before the first paint, which is
   * what a page seeded at mount time should look like. A compressed one cannot —
   * the platform's inflate is stream-shaped, so it arrives on the next tick. That
   * is registered as pending work rather than left to chance, so `whenReady()`
   * has something to wait for and a test does not have to guess a delay.
   */
  #applySeed(seed: string): void {
    const immediate = decodeSeedSync(seed);
    if (immediate) {
      importDesignSystem(immediate, this, { overwrite: true });
      return;
    }
    this.track(
      decodeSeed(seed).then((doc) => {
        if (this.#destroyed) return;
        importDesignSystem(doc, this, { overwrite: true });
        this.#bumpRevision();
      }),
    );
  }

  /**
   * Register work `whenReady()` should wait for.
   *
   * Seeds and design-system URLs both resolve after mounting, and until now there
   * was no way to know when — the script-tag test waits out a fixed 400ms for
   * exactly this reason. Failures are reported here rather than left to whoever
   * happens to await, so a page that never calls `whenReady()` still sees the
   * toast.
   */
  track(work: Promise<unknown>): void {
    const settled = work.catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[html-editor-overlay] failed to load the supplied design system', error);
      if (!this.#destroyed) this.notify(`Could not load the design system: ${message}`, 'error');
    });
    this.#pending.add(settled);
    void settled.then(() => this.#pending.delete(settled));
  }

  /**
   * Resolves once every deferred seed and design-system load has been applied.
   *
   * Only compressed seeds and remote documents need this; everything else is in
   * place by the time `mount()` returns. Loops rather than awaiting once, because
   * one load can start another — a URL fetched after mounting, say. Awaiting is
   * always safe.
   */
  async whenReady(): Promise<void> {
    while (this.#pending.size) await Promise.all([...this.#pending]);
  }

  /* ---------------------------------------------------------------------- */
  /* Mode                                                                   */
  /* ---------------------------------------------------------------------- */

  get editing(): boolean {
    return this.store.value.editing;
  }

  setEditing(editing: boolean): void {
    if (this.store.value.editing === editing) return;
    if (!editing) {
      this.endTextEdit(true);
      this.cancelDrag();
      // A preview is an editing view of the page; leaving edit mode shows the page as it is.
      this.setPreviewWidth(null);
    }
    this.store.patch({
      editing,
      hovered: null,
      selected: editing ? this.store.value.selected : null,
      // Leaving edit mode empties the whole set, not only the primary: outlines left on the
      // other members would be chrome over a page that is no longer being edited.
      selection: editing ? this.store.value.selection : [],
      quickMenuOpen: false,
      quickMenuAnchor: null,
      quickMenuPoint: null,
      insertAnchor: null,
      // The panels are left as they are. Clearing dockOpen here meant Edit off and on again lost
      // the open panel, although the user expects the layout, tabs and sizes to come back as left;
      // the overlay root already hides every panel while not editing.
    });
    // Now, not a frame later: docked, Edit off gives the page its window back (and Edit on lays it
    // out between the panels again) in the same task that hides or shows them.
    this.viewport.relayout();
    if (editing) void this.#sweepOnLoad();
  }

  toggleEditing(): void {
    this.setEditing(!this.store.value.editing);
  }

  /**
   * Open or close the panels.
   *
   * With a tab, it acts on the side that owns the tab: opening selects it there, closing closes
   * that side only. Without one, closing closes both panels and opening opens the selection
   * panel, which is what "the dock" meant before there were two.
   */
  setDock(open: boolean, tab?: PanelId): void {
    if (tab) {
      if (open) this.setDockTab(tab);
      else this.setPanelOpen(sideOf(tab), false);
      return;
    }
    if (open) this.store.patch({ dockOpen: true });
    else this.store.patch({ dockOpen: false, pageOpen: false });
  }

  /** Open the side that owns `tab` on it. The other side is left as it is. */
  setDockTab(tab: PanelId): void {
    if (sideOf(tab) === 'page') this.store.patch({ pageTab: tab, pageOpen: true });
    else this.store.patch({ dockTab: tab, dockOpen: true });
  }

  /** A tab's key: opens it, or closes its side when it is already the one showing. */
  togglePanelTab(tab: PanelId): void {
    const state = this.store.value;
    const page = sideOf(tab) === 'page';
    const showing = page ? state.pageOpen && state.pageTab === tab : state.dockOpen && state.dockTab === tab;
    if (showing) this.setPanelOpen(page ? 'page' : 'selection', false);
    else this.setDockTab(tab);
  }

  setPanelOpen(side: PanelSide, open: boolean): void {
    this.store.patch(side === 'page' ? { pageOpen: open } : { dockOpen: open });
  }

  /** Clamped per side: the page panel's lists stay usable narrower than the Styles panel does. */
  setPanelWidth(side: PanelSide, width: number): void {
    const w = Math.round(width);
    if (side === 'page') this.store.patch({ pageWidth: Math.max(220, Math.min(560, w)) });
    else this.store.patch({ dockWidth: Math.max(300, Math.min(560, w)) });
  }

  /** Park a panel at an explicit position. Clamped so it stays reachable. */
  setPanelFloat(side: PanelSide, x: number, y: number, height: number): void {
    const state = this.store.value;
    const width = side === 'page' ? state.pageWidth : state.dockWidth;
    const box = {
      x: Math.min(Math.max(8, Math.round(x)), Math.max(8, innerWidth - width - 8)),
      y: Math.min(Math.max(8, Math.round(y)), Math.max(8, innerHeight - 80)),
      height: Math.max(240, Math.min(Math.round(height), innerHeight - 16)),
    };
    this.store.patch(side === 'page' ? { pageFloat: box } : { dockFloat: box });
  }

  /** Send a panel back to its edge. */
  resetPanelPosition(side: PanelSide): void {
    this.store.patch(side === 'page' ? { pageFloat: null } : { dockFloat: null });
  }

  setDockWidth(width: number): void {
    this.setPanelWidth('selection', width);
  }

  /** The selection panel's `setPanelFloat`. */
  setDockFloat(x: number, y: number, height: number): void {
    this.setPanelFloat('selection', x, y, height);
  }

  /** Send the selection panel back to the right edge. */
  resetDockPosition(): void {
    this.resetPanelPosition('selection');
  }

  /**
   * Float the chrome over the page, or pin it to the window edges.
   *
   * Docking shows the preview label again: the page is now laid out at a width the user did not
   * pick, and the label is what says which.
   */
  setLayout(layout: 'float' | 'dock', options: { animate?: boolean } = {}): void {
    const apply = (): void => {
      if (this.store.value.layout === layout) return;
      this.store.patch(layout === 'dock' ? { layout, previewLabel: true } : { layout });
      // At once: the docked bar and panels draw this frame, and the page has to be between them.
      this.viewport.relayout();
    };
    const transition = options.animate ? this.layoutTransition : null;
    if (!transition) {
      // Programmatic, or no overlay to draw it: now, and a switch still on its way is dropped.
      this.#layoutPending = null;
      apply();
      return;
    }
    if ((this.#layoutPending ?? this.store.value.layout) === layout) return;
    this.#layoutPending = layout;
    const run = transition(() => {
      // Superseded while waiting for its frame (a second D, a programmatic switch): not this one.
      if (this.#layoutPending === layout) apply();
    }).finally(() => {
      if (this.layoutAnimation !== run) return;
      this.layoutAnimation = null;
      this.#layoutPending = null;
    });
    this.layoutAnimation = run;
  }

  /** The other layout, from the one on its way if a switch is still being drawn. */
  toggleLayout(options: { animate?: boolean } = {}): void {
    const current = this.#layoutPending ?? this.store.value.layout;
    this.setLayout(current === 'dock' ? 'float' : 'dock', options);
  }

  /**
   * How a user's switch between layouts is drawn, installed by the overlay (layout-morph.ts).
   * It is handed the change and resolves once the change is drawn and its animation is over. The
   * change waits for the animation's first frame, so the old layout can be captured first.
   */
  layoutTransition: ((apply: () => void) => Promise<void>) | null = null;
  /** The switch being animated, for whoever needs the final geometry (the fixtures). */
  layoutAnimation: Promise<void> | null = null;
  /** Where an animated switch is going, until it has been applied. */
  #layoutPending: 'float' | 'dock' | null = null;

  /** Show or hide the "Previewing…" label. The previewed width is not touched. */
  setPreviewLabel(shown: boolean): void {
    this.store.patch({ previewLabel: shown });
  }

  setShortcuts(open: boolean): void {
    this.store.patch({ shortcutsOpen: open });
  }

  setToolbarPosition(x: number, y: number): void {
    this.store.patch({ toolbar: { x, y } });
  }

  /* ---------------------------------------------------------------------- */
  /* Selection                                                              */
  /* ---------------------------------------------------------------------- */

  get selected(): HTMLElement | null {
    return this.store.value.selected;
  }

  /**
   * Every selected element, in document order, as the rules see it.
   *
   * Read through `#members()`, so a primary written straight into the store by a fixture or an
   * integrator still counts, even though it never went through the writer.
   */
  get selection(): readonly HTMLElement[] {
    return this.#members();
  }

  select(el: HTMLElement | null, options: { reveal?: boolean } = {}): void {
    const current = this.store.value.selected;
    // Selecting the primary of a multi-selection is how a group collapses to one element, so
    // it is only a no-op when nothing else is selected alongside it.
    if (current === el && this.store.value.selection.length <= 1) return;
    // Whatever was being previewed belonged to the old selection's panel, and its
    // fields are about to be replaced; nothing would ever put the page back.
    this.cancelPreview();
    if (this.store.value.textEditing && this.store.value.textEditing !== el) {
      this.endTextEdit(true);
    }
    if (el && !isSelectable(el)) return;
    /*
     * Through the one writer, which also closes the menus: the prompt and the quick menu were
     * aimed at what *was* selected, so they do not survive a new selection. A detached `el` now
     * empties the selection instead of storing a node no renderer can draw and nothing can act on.
     */
    this.#setSelection(el, el ? [el] : []);
    if (el && options.reveal !== false) this.#revealIfNeeded(el);
    // The page may have rendered something since the last comparison; a stale answer about
    // the element just picked is the one that matters most.
    if (el && Date.now() - this.#sourceIndexAt > SOURCE_INDEX_MAX_AGE_MS) this.#scheduleSourceIndex(0);
  }

  /**
   * Add an element to the selection, or take it out (Shift+click, and the engine API).
   *
   * The primary stays the element selected first; dropping it hands over to the first remaining
   * member in document order.
   */
  toggleSelection(el: HTMLElement): void {
    // The same silence as clicking something that cannot be selected.
    if (!el.isConnected || !isSelectable(el) || !isMutable(el)) return;
    /*
     * A live edit is committed before the set changes. The pointer path has already done this on
     * the press, but a direct call would otherwise leave [a, b] with a still being edited, and the
     * page observer relies on a live edit meaning a set of one.
     */
    if (this.store.value.textEditing) this.endTextEdit(true);
    const members = this.#members();
    const { selected } = this.store.value;
    if (members.length === 0) {
      this.select(el);
      return;
    }
    if (members.includes(el)) {
      this.#setSelection(selected, members.filter((member) => member !== el));
      return;
    }
    // A multi-selection never holds something that cannot change (the body, a patched <html>),
    // so a click beside one starts a new selection instead of growing it.
    if (members.length === 1 && !isMutable(members[0])) {
      this.select(el);
      return;
    }
    this.#setSelection(selected, [...members, el]);
  }

  /**
   * Replace the selection with a set of elements (the Layers panel's Shift+click range).
   *
   * The same rules as growing one at a time with `toggleSelection`: members that cannot be
   * selected or cannot change are left out, since a group never holds them, and a set that ends
   * up with one element is a plain `select`. `primary` is kept when it survives; otherwise the
   * first member in document order takes over.
   */
  selectMany(members: readonly HTMLElement[], primary: HTMLElement | null = null): void {
    if (members.length === 0) {
      this.select(null);
      return;
    }
    const usable = [...new Set(members)].filter((el) => el.isConnected && isSelectable(el) && isMutable(el));
    if (usable.length === 0) return;
    if (usable.length === 1) {
      this.select(usable[0]);
      return;
    }
    // As in toggleSelection: a live edit means a set of one, so it is committed first.
    if (this.store.value.textEditing) this.endTextEdit(true);
    this.#setSelection(primary && usable.includes(primary) ? primary : null, usable);
  }

  /** Drop every member but the primary. A no-op for a selection of 0 or 1. */
  collapseSelection(): void {
    const { selected } = this.store.value;
    if (selected && this.#members().length > 1) this.#setSelection(selected, [selected]);
  }

  /*
   * The set as the rules see it.
   *
   * `selection` is written only by `#setSelection`, but `selected` can be patched straight into
   * the store (three fixtures do). A patched primary is the whole set: when it is not one of the
   * stored members it replaces them, because a set that no longer contains its own primary is
   * stale and acting on it would act on elements the user did not pick last.
   */
  #members(): readonly HTMLElement[] {
    const { selected, selection } = this.store.value;
    if (!selected) return selection.length ? [] : selection;
    return selection.includes(selected) ? selection : [selected];
  }

  /*
   * The one writer of `selected` and `selection` in the engine.
   *
   * Holds the invariants together: members connected and in document order, the primary one of
   * them (or the first remaining when it went), and `selected` null exactly when the set is
   * empty. Any change of the set closes what was aimed at the old one: the quick menu and its
   * anchor, the insert anchor and the AI menu.
   */
  #setSelection(primary: HTMLElement | null, members: readonly HTMLElement[]): void {
    const ordered = inDocumentOrder(members.filter((el) => el.isConnected));
    const next = primary && ordered.includes(primary) ? primary : (ordered[0] ?? null);
    const current = this.store.value;
    const primaryChanged = next !== current.selected;
    /*
     * Compared with the normalised view, not the raw field: a primary patched in by a fixture
     * (selection still []) must not count as a change, or the first page mutation afterwards
     * would patch the store and close the menus. A raw set that is non-empty and different is
     * stale, though (a primary was patched over a multi-selection), and is rewritten, or the
     * layer would keep drawing outlines on members the rules no longer count.
     */
    if (
      !primaryChanged &&
      sameMembers(ordered, this.#members()) &&
      (current.selection.length === 0 || sameMembers(ordered, current.selection))
    ) return;
    if (primaryChanged) this.cancelPreview();
    // Any selection change not made by the Left/Right walk ends it: a Right after a click
    // must go to the first child, not back to an element left before the click.
    if (!this.#navigating) this.#navTrail = [];
    // The AI menu's session belongs to the selection it was about: kept for when it comes back.
    this.#stashAiSession();
    this.store.patch({
      selected: next,
      selection: next ? ordered : [],
      quickMenuOpen: false,
      quickMenuAnchor: null,
      quickMenuPoint: null,
      insertAnchor: null,
      aiMenuOpen: false,
      aiMenuAnchor: null,
      ...EMPTY_AI_SESSION,
      ...(primaryChanged ? { revision: current.revision + 1 } : {}),
    });
    this.#observeSelection(next ? ordered : []);
  }

  /*
   * Let go of whatever the page or the history just removed.
   *
   * A command that swaps one node for another, or a framework re-render, leaves members pointing
   * at detached nodes, and every panel then renders against something the user cannot see. The
   * survivors stay selected; a lost primary hands over to the first remaining member, since a
   * detached node has no document position from which to find a "next" one.
   */
  #pruneSelection(): void {
    const { selected } = this.store.value;
    this.#setSelection(selected?.isConnected ? selected : null, this.#members());
  }

  hover(el: HTMLElement | null): void {
    if (this.store.value.drag) return;
    this.store.patch({ hovered: el });
  }

  /*
   * Elements left by a Left (parent) walk, most recent last. A Right that follows pops back to
   * the element the user came from instead of the first child, over any number of levels.
   * Only `navigate(..., { trail: true })` keeps it; every other selection change clears it.
   */
  #navTrail: HTMLElement[] = [];
  #navigating = false;

  #selectAlongTrail(target: HTMLElement): void {
    this.#navigating = true;
    try {
      this.select(target);
    } finally {
      this.#navigating = false;
    }
  }

  /**
   * Move the selection along the tree. Used by keyboard nav and the tree panel.
   * With `trail`, parent/child form a return trail: Right undoes a run of Lefts.
   */
  navigate(
    direction: 'parent' | 'child' | 'previous' | 'next' | 'up' | 'down',
    options: { trail?: boolean } = {},
  ): void {
    const el = this.store.value.selected;
    if (options.trail && el && (direction === 'parent' || direction === 'child')) {
      if (direction === 'parent') {
        const parent = selectableParent(el);
        // No parent at the top: nothing pushed, so no phantom step for a later Right.
        if (!parent) return;
        this.#navTrail.push(el);
        this.#selectAlongTrail(parent);
        return;
      }
      const top = this.#navTrail.at(-1);
      // Still in the page, still selectable and still inside: a deep descendant counts too.
      if (top && top !== el && top.isConnected && isSelectable(top) && el.contains(top)) {
        this.#navTrail.pop();
        this.#selectAlongTrail(top);
        return;
      }
      this.#navTrail = [];
      const child = firstSelectableChild(el);
      if (child) this.#selectAlongTrail(child);
      return;
    }
    // Any other walk ends the trail even when it selects nothing.
    this.#navTrail = [];
    if (!el) {
      const first = firstSelectableChild(document.body);
      if (first) this.select(first);
      return;
    }
    const target = (() => {
      switch (direction) {
        case 'parent':
          return selectableParent(el);
        case 'child':
          return firstSelectableChild(el);
        case 'previous':
          return previousSibling(el);
        case 'next':
          return nextSibling(el);
        case 'up':
          return previousInFlow(el);
        case 'down':
          return nextInFlow(el);
        default:
          return null;
      }
    })();
    if (target) this.select(target);
  }

  #revealIfNeeded(el: HTMLElement): void {
    const box = visualBox(el);
    const margin = 80;
    const start = box.top;
    const end = box.top + box.height;
    const band = innerHeight - margin * 2;

    /*
     * An element too big to fit on screen is left where it is once enough of it is on screen.
     *
     * The test below asks whether the element's *end* is past the fold, which is true of every
     * element taller than the window — so selecting a `<main>` or a section wrapper always
     * counted as off screen, and the answer, centring, means scrolling to the middle of it.
     * Clicking a wrapper around what you were reading therefore threw you into the middle of
     * the page, and arrowing up to a parent did the same. Neither had anything to reveal.
     *
     * Half a screenful is the bar for "enough". Something has to be, because an element can
     * technically intersect the viewport by a single pixel of its final line, and that is a
     * case where scrolling really does help; sitting inside a tall element, which is what this
     * is here for, clears the bar by a wide margin.
     */
    if (box.height > band) {
      const onScreen = Math.min(end, innerHeight) - Math.max(start, 0);
      if (onScreen >= innerHeight / 2) return;
    }

    const offTop = start < margin;
    const offBottom = end > innerHeight - margin;
    if (offTop || offBottom) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Style, class and attribute edits                                       */
  /* ---------------------------------------------------------------------- */

  setStyle(property: string, value: string, el = this.store.value.selected): void {
    if (!el) return;
    this.#endPreview();
    this.#captureBaseline(el, property);

    /*
     * Taking an element out of flow keeps it where it is.
     *
     * Measured before the declaration lands, because afterwards the element has already moved and
     * there is nothing left to measure. Committed as one entry with the position itself, so undo
     * puts back the whole conversion rather than unpinning it and leaving it somewhere new.
     */
    const pin = property === 'position' ? this.#pinOffsets(el, value) : null;
    if (pin) {
      for (const pinned of Object.keys(pin)) this.#captureBaseline(el, pinned);
      this.history.commit(
        setStyleProperties(el, { [property]: value, ...pin }, `Position ${labelFor(el)}`),
      );
    } else {
      this.history.commit(setStyleProperty(el, property, value));
    }
    this.#bumpRevision();
  }

  /**
   * The default edit of a value shown for an element: an inline override that actually wins.
   *
   * `setStyle` writes exactly the text it is given, which is what a primitive should do, and was the
   * whole of the panel's edit path. Against a rule with `!important` that wrote a plain inline value
   * the page ignored, so the panel changed and the page did not (R25.1). Here the text keeps the
   * element's own importance when it does not say, and takes `!important` when an applying rule
   * needs beating; `opts.important === false` (the field's tag) writes without it regardless.
   *
   * An empty value removes the inline declaration. Typing back the value already in effect, with the
   * importance already in effect, writes nothing (I27): it would add an override that changes
   * nothing on the page.
   */
  overrideStyle(
    property: string,
    value: string,
    el = this.store.value.selected,
    opts: { important?: boolean } = {},
  ): void {
    if (!el) return;
    const { value: text } = splitImportant(value);
    if (!text) {
      if (this.#committedInlineText(el, property)) this.setStyle(property, '', el);
      else this.#endPreview();
      return;
    }
    const next = this.#inlineText(el, property, value, opts.important);
    const important = splitImportant(next).important === true;
    // Read with the preview subtracted, so the value being typed is not mistaken for the state.
    const winner = this.elementModel(el).cascade(property).applying[0];
    if (winner && winner.value === text && winner.important === important) {
      this.#endPreview();
      return;
    }
    this.setStyle(property, next, el);
  }

  /**
   * The inline text one value should be written as, `!important` decided.
   *
   * Typed importance wins; otherwise the element's own declaration keeps its importance, and a rule
   * that would beat a plain value makes it important. Shared by `overrideStyle` and every batch
   * written inline, so a box edit against an important rule gets the same treatment as one field.
   */
  #inlineText(el: HTMLElement, property: string, value: string, important?: boolean): string {
    const { value: text, important: typed } = splitImportant(value);
    if (!text) return '';
    const own = splitImportant(this.#committedInlineText(el, property)).important === true;
    const next = important ?? typed ?? (own || this.#ruleNeedsImportant(el, property));
    return next ? `${text} !important` : text;
  }

  /**
   * Whether an applying rule declares this property, or any of its longhands, `!important`.
   *
   * Longhands too (L14): editing `padding` inline has to beat a rule's `padding-top !important`,
   * which a plain `padding` loses to on that side.
   */
  #ruleNeedsImportant(el: HTMLElement, property: string): boolean {
    const model = this.elementModel(el);
    return [property, ...longhandsOf(property)].some((name) =>
      model.cascade(name).applying.some((one) => one.source.kind === 'rule' && one.important));
  }

  /**
   * The offsets and the size to write alongside a switch to `absolute` or `fixed`, if any are
   * needed: where it is (pinnedOffsets) and how big it is (pinnedSize), so it neither moves nor
   * changes shape.
   *
   * Only on the way out of the flow the element is currently in. Re-picking the position it
   * already has changes nothing and should not rewrite its offsets, and `static`, `relative` and
   * `sticky` all leave the element where the flow put it, so none of them need pinning.
   */
  #pinOffsets(el: HTMLElement, value: string): Record<string, string> | null {
    const scheme = splitImportant(value).value.trim();
    if (scheme !== 'absolute' && scheme !== 'fixed') return null;
    const now = getComputedStyle(el).position;
    if (now === scheme || now === 'absolute' || now === 'fixed') return null;

    const cascade = cascadedDeclarations(appliedRules(el));
    const authored = (property: string): string => this.inlineStyle(property, el) || cascade.get(property)?.value || '';
    const pin = { ...pinnedOffsets(el, scheme, authored), ...pinnedSize(el, authored) };
    return Object.keys(pin).length ? pin : null;
  }

  /**
   * Whether a destination styles this element alone: its inline style, its own new class, or a
   * rule or class nothing else matches. The pins a switch to absolute writes are one element's
   * place and size, and written into a rule shared by four cards they would stack all four there.
   */
  #stylesAlone(dest: AddDestination, el: HTMLElement): boolean {
    const count = (selector: string): number => {
      try {
        return document.querySelectorAll(peelPseudos(selector).base || selector).length;
      } catch {
        return Infinity;
      }
    };
    switch (dest.kind) {
      case 'auto-class':
        return true;
      case 'new-rule':
        return count(dest.selector) <= 1;
      case 'target': {
        const target = dest.target;
        if (target.kind === 'inline') return target.element === el;
        if (target.kind === 'class') return document.getElementsByClassName(target.name).length <= 1;
        if (target.kind === 'live' || target.kind === 'block') return count(target.rule.selectorText) <= 1;
        if (target.kind === 'design-rule') return count(this.rules.get(target.key)?.selector ?? '*') <= 1;
        return false;
      }
    }
  }

  /**
   * Show a value on the page without committing it.
   *
   * Editing a colour or a length is a search, not a decision: the whole point is
   * seeing the page respond while dragging in a picker or typing a number. Only the
   * committed value belongs on the undo stack, though, so this writes the DOM
   * directly and remembers what it painted over.
   *
   * Deliberately does not touch history, the change set, or the revision counter —
   * a re-render mid-keystroke would fight the field the user is typing in.
   */
  previewStyle(property: string, value: string, el = this.store.value.selected): void {
    if (!el) return;
    this.#endNewRulePreview();
    if (
      this.#preview &&
      (this.#preview.el !== el || this.#preview.property !== property)
    ) {
      this.#endPreview();
    }
    this.#preview ??= {
      el,
      property,
      // The authored value of this exact name, so a preview of `-webkit-transform` reverts to
      // what that declaration said rather than to whatever `transform` happens to hold.
      before: inlineAuthoredText(el, property),
      // The whole attribute too, so ending the preview puts the declaration back in its place.
      attribute: el.getAttribute('style'),
    };
    // Through the same list the commands edit, so a preview of an aliased name paints under that
    // name instead of adding a second declaration under the canonical one for the drag's duration.
    previewInline(el, property, value.trim());
  }

  /**
   * The inline value of a property, with any in-flight preview looked through.
   *
   * A preview is paint, not state: it exists so the page can answer "what would this
   * look like" while the user is still typing. Reading it back as though it were
   * declared makes the editor lose track of what the user actually has, and three
   * things break at once — a field can no longer tell that it holds an uncommitted
   * edit, committing looks like a no-op because the value "already" matches, and a
   * re-render mid-keystroke adopts the half-typed text as the new baseline.
   *
   * So every read of a declared value goes through here.
   */
  inlineStyle(property: string, el = this.store.value.selected): string {
    if (!el) return '';
    const preview = this.#preview;
    if (preview && preview.el === el && preview.property === property) {
      // `before` carries any `!important`; this reader answers with the value alone, as the CSSOM does.
      return splitImportant(preview.before).value;
    }
    return el.style.getPropertyValue(property);
  }

  /**
   * One inline declaration as committed and as written, `!important` included.
   *
   * Through the preview, like `inlineStyle`, but from the attribute text rather than the CSSOM, so
   * the baseline a reset compares against and goes back to keeps the author's importance.
   */
  #committedInlineText(el: HTMLElement, property: string): string {
    const preview = this.#preview;
    if (preview && preview.el === el && preview.property === property) return preview.before;
    return inlineAuthoredText(el, property);
  }

  /**
   * What an in-flight preview is painting over, for readers that build their own view
   * of the cascade and need to subtract the paint from it.
   */
  get previewTarget(): {
    el: HTMLElement;
    property: string;
    before: string;
    attribute: string | null;
  } | null {
    const preview = this.#preview;
    return preview
      ? { el: preview.el, property: preview.property, before: preview.before, attribute: preview.attribute }
      : null;
  }

  /**
   * The rule declaration an in-flight preview is painting over.
   *
   * The counterpart of `previewTarget` for a stylesheet rule, and needed for the same
   * reason: a preview writes straight into the live `CSSStyleRule`, so any panel that
   * reads its declarations back is reading the exploration rather than the state. A
   * row told that its own half-typed text is already committed cannot tell it holds an
   * uncommitted edit, and the commit that follows compares equal and does nothing —
   * after which looking away reverts the preview and the edit is simply lost.
   */
  get rulePreviewTarget(): {
    rule: CSSStyleRule;
    property: string;
    before: string;
    priority: string;
  } | null {
    const preview = this.#rulePreview;
    return preview
      ? {
        rule: preview.rule,
        property: preview.property,
        before: preview.before,
        priority: preview.priority,
      }
      : null;
  }

  /**
   * The declarations a class had before its live preview started.
   *
   * Same contract as `previewTarget`, for the third place a value can be previewed.
   * A class preview is written into the registry the editor reads from, so the whole
   * pre-preview map is handed back rather than one property: that is the shape the
   * declaration editor needs, and it keeps the substitution a single assignment.
   */
  get classPreviewTarget(): { name: string; declarations: Record<string, string> } | null {
    const preview = this.#classPreview;
    return preview ? { name: preview.name, declarations: { ...preview.declarations } } : null;
  }

  /**
   * Put back whatever the preview painted over.
   *
   * Called before every commit so the command records the value the property had
   * *before* the user started exploring, not the last frame of the exploration.
   */
  #endPreview(): void {
    const preview = this.#preview;
    this.#preview = null;
    if (!preview) return;
    /*
     * The attribute exactly as it was, when nothing but the preview touched it.
     *
     * A value-only restore re-adds a declaration the preview had removed (an emptied field) at the
     * end of the list. For a side that means after its shorthand, so it then won over every later
     * shorthand edit and could not be reached from the family any more.
     */
    const snapshot = attributeBeforePreview(preview.el, preview);
    if (snapshot === undefined) previewInline(preview.el, preview.property, preview.before);
    else if (snapshot === null) preview.el.removeAttribute('style');
    else if (preview.el.getAttribute('style') !== snapshot) preview.el.setAttribute('style', snapshot);
  }

  /**
   * Abandon every in-flight preview.
   *
   * Called when a field is left without committing and when the selection changes,
   * so an exploration that went nowhere leaves no trace — not even an inline
   * property that did not exist before it started.
   */
  cancelPreview(): void {
    this.#endPreview();
    this.#endRulePreview();
    this.#endNewRulePreview();
    this.#restoreBlockPreview();
    const classPreview = this.#classPreview;
    this.#classPreview = null;
    if (classPreview) {
      const entry = this.classes.get(classPreview.name);
      if (entry) this.classes.upsert({ ...entry, declarations: classPreview.declarations });
    }
    const rulePreview = this.#designRulePreview;
    this.#designRulePreview = null;
    if (rulePreview) {
      const entry = this.rules.get(rulePreview.key);
      if (entry) this.rules.upsert({ ...entry, declarations: rulePreview.declarations });
    }
  }

  /**
   * Live preview for a class declaration.
   *
   * Writes straight into the managed sheet rather than through the history-backed
   * setter, so a colour being dragged updates every element wearing the class. The
   * registry holds the authoritative value, so the next commit or a re-scan puts
   * things right; there is nothing to unwind.
   */
  previewClassDeclaration(name: string, property: string, value: string): void {
    const entry = this.classes.get(name);
    if (!entry) return;
    /*
     * Previewed through the same rule the commit will patch.
     *
     * Otherwise the two would disagree: the preview would write into the registry, flipping the
     * class to one the editor owns, and the commit would then find nothing to patch and append a
     * duplicate — so whether a drag or a typed value produced the edit would decide where it
     * landed in the file.
     */
    const origin = this.classes.originRule(entry.name, property);
    if (origin) {
      this.previewRuleDeclaration(origin, property, value);
      return;
    }
    this.#classPreview ??= { name, declarations: { ...entry.declarations } };
    this.classes.setDeclaration(
      name,
      property,
      keepImportance(value, this.#classPreview.declarations[property]),
    );
  }

  setStyles(declarations: Record<string, string>, label?: string, el = this.store.value.selected): void {
    if (!el) return;
    for (const property of Object.keys(declarations)) this.#captureBaseline(el, property);
    this.history.commit(setStyleProperties(el, declarations, label));
    this.#bumpRevision();
  }

  /**
   * `overrideStyle` for a batch: one undo entry, each value written with the same importance rule.
   *
   * The box editor commits several sides at once. Through `setStyles` alone, a side edited against
   * a rule's `!important` was written plain and ignored by the page, the bug `overrideStyle` fixes
   * for one field.
   */
  overrideStyles(declarations: Record<string, string>, label: string, el = this.store.value.selected): void {
    if (!el) return;
    this.setStyles(
      Object.fromEntries(
        Object.entries(declarations).map(([property, value]) => [property, this.#inlineText(el, property, value)]),
      ),
      label,
      el,
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Per-property baselines                                                 */
  /* ---------------------------------------------------------------------- */

  /**
   * The value a property had before this session touched it.
   *
   * Recorded lazily, on the first write to each property, which is the only
   * moment at which the pre-session value is still knowable. `null` means the
   * property was not set at all; `undefined` means it has never been modified,
   * so there is nothing to reset to.
   */
  #styleBaseline = new WeakMap<HTMLElement, Map<string, string | null>>();

  #captureBaseline(el: HTMLElement, property: string): void {
    let map = this.#styleBaseline.get(el);
    if (!map) {
      map = new Map();
      this.#styleBaseline.set(el, map);
    }
    if (!map.has(property)) {
      // The authored text, `!important` included: a reset that went back to the value alone would
      // drop the importance the author wrote (R34).
      map.set(property, this.#committedInlineText(el, property) || null);
    }
  }

  /** `undefined` when the property was never modified in this session. */
  styleBaseline(el: HTMLElement, property: string): string | null | undefined {
    return this.#styleBaseline.get(el)?.get(property);
  }

  /** True when the property has been modified and differs from its baseline. */
  canResetStyle(el: HTMLElement, property: string): boolean {
    const baseline = this.styleBaseline(el, property);
    if (baseline === undefined) return false;
    // Through the preview, so a value being typed does not flicker the reset affordance. Authored
    // text on both sides, so a change of importance alone counts as a change.
    return this.#committedInlineText(el, property) !== (baseline ?? '');
  }

  /**
   * Put a property back to its pre-session value.
   *
   * Committed as a normal edit rather than an undo, so it is itself undoable —
   * and because the change set is reduced to net differences, resetting a
   * property removes it from the count entirely.
   */
  resetStyle(property: string, el = this.store.value.selected): void {
    if (!el) return;
    const baseline = this.styleBaseline(el, property);
    if (baseline === undefined) return;
    this.history.commit(setStyleProperty(el, property, baseline ?? ''));
    this.#bumpRevision();
  }

  setClasses(classes: string[], el = this.store.value.selected): void {
    if (!el) return;
    this.history.commit(setClassList(el, classes));
    this.#bumpRevision();
  }

  toggleClass(name: string, el = this.store.value.selected): void {
    if (!el) return;
    const normalized = normalizeClassName(name);
    if (!normalized) return;
    const current = Array.from(el.classList);
    const next = current.includes(normalized)
      ? current.filter((item) => item !== normalized)
      : [...current, normalized];
    this.setClasses(next, el);
  }

  setAttribute(name: string, value: string | null, el = this.store.value.selected): void {
    if (!el) return;
    this.history.commit(setAttribute(el, name, value));
    this.#bumpRevision();
  }

  /**
   * Several attributes as one change.
   *
   * The attribute counterpart to `setStyles`. Refusals are the caller's job: this is the same
   * unguarded primitive `setAttribute` is, and the props panel screens names and values through
   * `attributeRefusal` before it gets here, exactly as the markup path screens through `sanitize`.
   */
  setAttributes(
    values: Record<string, string | null>,
    label?: string,
    el = this.store.value.selected,
  ): void {
    if (!el || !Object.keys(values).length) return;
    this.history.commit(setAttributes(el, values, label));
    this.#bumpRevision();
  }

  /**
   * Change one declaration on a reusable class. An empty value removes it.
   *
   * Lives on the engine rather than in a panel because the class editor is reached
   * from two places now — the design system panel and the class chips in Styles —
   * and an undoable mutation should not exist twice.
   */
  setClassDeclaration(
    name: string,
    property: string,
    value: string,
    important?: boolean,
    label?: string,
  ): void {
    const live = this.classes.get(name);
    if (!live) return;
    /*
     * A class the project already declares is edited where it is declared.
     *
     * The alternative — and what this used to do unconditionally — is to treat every edit as a new
     * declaration the editor owns, emit the whole class into the managed block, and let the save
     * append that block to the end of the target stylesheet. For a class the editor invented that
     * is right. For one the file already has it is not: the file ends up declaring `.card` twice,
     * the original left behind with the old value, and the reader has to know about cascade order
     * to work out which one is in effect. It also rewrites declarations nobody touched, because the
     * emitted block carries the whole class rather than the one property that changed.
     *
     * `setRuleDeclaration` is the path that already does this correctly for every other declaration
     * in the page — it captures the rule's position at edit time, patches that one line on save,
     * and has its own undo handling. It is also what a token edit already goes through, so the
     * three kinds of vocabulary reach a stylesheet by one mechanism rather than by two that agree
     * until they do not.
     */
    const origin = this.classes.originRule(live.name, property);
    /*
     * Only when there is a value to write. Clearing the field is how a value gets retyped, and
     * `removeClassDeclaration` is the way to actually get rid of one — so an emptied value must not
     * reach into the file and delete the line, which would make backspace destructive. It falls
     * through to the registry instead, which keeps the row and leaves the declaration alone.
     */
    if (origin && value.trim()) {
      // The preview went through the same rule, so `setRuleDeclaration` unwinds it. This slot only
      // holds a preview of a class the editor owns, and cannot be describing this edit.
      this.setRuleDeclaration(origin, property, value, important, label);
      return;
    }
    // A preview may have gone through the origin rule on the way here. Unwind it before the registry
    // path takes over, or the previewed value would stay painted on the page with nothing left to
    // restore it.
    if (origin) this.#endRulePreview();
    // A live preview has already written into the registry, so the pre-edit state
    // has to come from the snapshot taken when the preview began — otherwise undo
    // would return to the last frame of the exploration rather than to the start.
    const preview = this.#classPreview?.name === name ? this.#classPreview : null;
    this.#classPreview = null;
    const before: DesignClass = preview ? { ...live, declarations: preview.declarations } : live;
    const snapshot: DesignClass = { ...before, declarations: { ...before.declarations } };
    // The registry keeps importance inside the text, so it is composed here under the same keep rule
    // as a stylesheet rule: retyping a value never drops `!important` by accident (F11).
    const stored = keepImportance(value, snapshot.declarations[property], important);
    this.history.commit({
      label: label ?? `Set ${property} on .${name}`,
      mergeKey: `class:${name}:${property}`,
      subject: `class-decl:${name}:${property}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Set ${property} to ${stored || '(removed)'} on .${name}`,
        target: `.${name}`,
        before: snapshot.declarations[property],
        after: stored || undefined,
        detail: { class: name, property, value: stored },
        at: Date.now(),
      },
      apply: () => {
        this.classes.setDeclaration(name, property, stored);
      },
      revert: () => this.classes.upsert(snapshot),
    });
    this.#bumpRevision();
  }

  /** Drop a declaration from a class, name and all. */
  removeClassDeclaration(name: string, property: string): void {
    const entry = this.classes.get(name);
    if (!entry) return;
    /*
     * Removing a declaration the file declares has to reach the file, and only this path can.
     *
     * The managed block can add CSS; it cannot take a line out of someone else's rule. So dropping
     * a property used to do nothing at all to a class read out of a stylesheet: the row left the
     * panel, the block simply stopped mentioning the property, and the file's own declaration went
     * on applying. An empty value is how `setRuleDeclaration` spells removal, and it removes the
     * declaration from the rule that holds it.
     */
    const origin = this.classes.originRule(entry.name, property);
    if (origin) {
      this.setRuleDeclaration(origin, property, '');
      return;
    }
    this.#classPreview = null;
    const snapshot: DesignClass = { ...entry, declarations: { ...entry.declarations } };
    this.history.commit({
      label: `Remove ${property} from .${name}`,
      subject: `class-decl:${name}:${property}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Remove ${property} from .${name}`,
        target: `.${name}`,
        before: snapshot.declarations[property],
        detail: { class: name, property },
        at: Date.now(),
      },
      apply: () => {
        this.classes.removeDeclaration(name, property);
      },
      revert: () => this.classes.upsert(snapshot),
    });
    this.#bumpRevision();
  }

  /** Delete a reusable class, keeping it on the undo stack. */
  removeClass(name: string): void {
    const entry = this.classes.get(name);
    if (!entry) return;
    const snapshot: DesignClass = { ...entry, declarations: { ...entry.declarations } };
    this.history.commit({
      label: `Delete .${name}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Remove class .${name}`,
        target: `.${name}`,
        at: Date.now(),
      },
      apply: () => {
        this.classes.remove(name);
      },
      revert: () => this.classes.upsert(snapshot),
    });
    this.#bumpRevision();
  }

  /* ---------------------------------------------------------------------- */
  /* Text styles                                                            */
  /* ---------------------------------------------------------------------- */

  /**
   * The design system's text styles, in their order (`reorderTextStyles`): the Tokens list and the
   * Styles panel's both read this, so a reorder in one is the order in the other.
   */
  textStyles(): Array<{ entry: DesignClass; name: string; used: number }> {
    const usage = this.classes.usage();
    return sortTextStyles(
      this.classes
        .list()
        .filter((entry) => isTextStyle(entry))
        .map((entry) => ({ entry, name: textStyleName(entry), used: usage.get(entry.name) ?? 0 })),
    );
  }

  /**
   * The place a new text style gets: last, once the list has an order. Before one is set — no style
   * placed, or some not — none: it sorts by name with the rest, rather than a first place making it
   * jump ahead of every unplaced style.
   */
  #nextTextStyleOrder(): number | null {
    const places = this.textStyles().map((one) => textStyleOrder(one.entry));
    if (!places.length || places.some((one) => one === null)) return null;
    return Math.max(0, ...(places as number[])) + 1;
  }

  /**
   * A new text style, from Tokens' "find or create": a name and a plain size and leading to start
   * from, last in the list once it has an order (see #nextTextStyleOrder). One undo step. Returns its class, or null for an empty name.
   */
  createTextStyle(name: string, declarations: Record<string, string> = { 'font-size': '16px', 'line-height': '1.5' }): string | null {
    const label = name.trim();
    if (!label) return null;
    const entry: DesignClass = {
      name: this.classes.uniqueName(textStyleClass(label)),
      label,
      declarations: storedTextStyle(label, declarations, this.#nextTextStyleOrder()),
      origin: 'user',
    };
    this.history.commit({
      label: `Create text style ${label}`,
      subject: `text-style:${entry.name}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Create text style .${entry.name}`,
        target: `.${entry.name}`,
        detail: { ...entry.declarations },
        at: Date.now(),
      },
      apply: () => this.classes.upsert(entry),
      revert: () => this.classes.remove(entry.name),
    });
    this.#bumpRevision();
    return entry.name;
  }

  /**
   * An existing class, made a text style as it is (Tokens' "Import as text style"): its marker,
   * named after it, and its place last once the list has one, written where the class is declared
   * like any other declaration. Its typography is left alone, so whatever already wears the class
   * looks the same. One undo step. Returns the style's name, or null for a class that cannot be one
   * (see isTextStyleCandidate).
   */
  importTextStyle(className: string): string | null {
    const entry = this.classes.get(className);
    if (!entry || !isTextStyleCandidate(entry)) return null;
    const name = importedTextStyleName(entry, this.textStyles().map((one) => one.name));
    const order = this.#nextTextStyleOrder();
    const label = `Import .${className} as a text style`;
    this.#asOneEntry(label, () => {
      this.setClassDeclaration(className, TEXT_STYLE_MARKER, textStyleMarker(name), undefined, label);
      if (order !== null) this.setClassDeclaration(className, TEXT_STYLE_ORDER, String(order), undefined, label);
    });
    this.#bumpRevision();
    return name;
  }

  /**
   * Put the text styles in this order, by class: each gets its place (`--heo-text-style-order`),
   * written where the class is declared like any other declaration. One undo step. Styles left
   * out keep their places after the listed ones.
   */
  reorderTextStyles(classNames: readonly string[]): void {
    const known = new Set(this.textStyles().map((one) => one.entry.name));
    const order = classNames.filter((name) => known.has(name));
    const rest = this.textStyles().map((one) => one.entry.name).filter((name) => !order.includes(name));
    const all = [...order, ...rest];
    if (all.every((name, index) => textStyleOrder(this.classes.get(name)!) === index + 1)) return;
    this.#asOneEntry('Reorder text styles', () => {
      all.forEach((name, index) => {
        if (textStyleOrder(this.classes.get(name)!) !== index + 1) {
          this.setClassDeclaration(name, TEXT_STYLE_ORDER, String(index + 1), undefined, 'Reorder text styles');
        }
      });
    });
    this.#bumpRevision();
  }

  /** The text style an element wears: its first class that is one. */
  /**
   * A text style's declarations under a state and/or a size, and where an edit there goes: the
   * class itself for Base at every size; otherwise the rule `.text-x:hover` (at that size's media),
   * the page's own when it has one, a managed one when the editor made it, or one to create with
   * the first value written (`dest`). The Tokens panel's text style editor reads and writes through
   * this, so a style is edited per state and per size as an element is in Styles.
   */
  textStyleBlock(
    className: string,
    state: string,
    media: string | null,
  ): { target: WriteTarget | null; dest: AddDestination; declarations: Record<string, string> } {
    if (!state && !media) {
      const target: WriteTarget = { kind: 'class', name: className };
      return { target, dest: { kind: 'target', target }, declarations: { ...(this.classes.get(className)?.declarations ?? {}) } };
    }
    const selector = `.${CSS.escape(className)}${state}`;
    const page = findPageRule(selector, media);
    if (page) {
      const target = targetFor(page);
      const declarations = Object.fromEntries(ruleDeclarations(page).map((one) => [one.property, one.value]));
      return { target, dest: { kind: 'target', target }, declarations };
    }
    const key = designRuleKey(selector, media);
    const managed = this.rules.get(key);
    if (managed) {
      const target: WriteTarget = { kind: 'design-rule', key };
      return { target, dest: { kind: 'target', target }, declarations: { ...managed.declarations } };
    }
    return { target: null, dest: { kind: 'new-rule', selector, media }, declarations: {} };
  }

  /**
   * The states and sizes a text style already declares something under: `.text-x:hover`,
   * `.text-x` at a size, `.text-x:hover` at a size. Each with how many declarations it holds.
   */
  textStyleConditions(className: string): Array<{ state: string; media: string | null; count: number }> {
    const base = `.${CSS.escape(className)}`;
    const states = EDITABLE_STATES.filter((one) => one.kind === 'state').map((one) => one.name);
    const out = new Map<string, { state: string; media: string | null; count: number }>();
    const take = (selector: string, media: string | null, count: number): void => {
      const text = selector.replace(/\s+/g, ' ').trim();
      if (!text.startsWith(base)) return;
      const state = text.slice(base.length);
      if (state && !states.includes(state)) return;
      if (!state && !media) return;
      if (!count) return;
      const key = `${state}|${media ? normalizeMedia(media) : ''}`;
      const known = out.get(key);
      out.set(key, { state, media: media ? normalizeMedia(media) : null, count: (known?.count ?? 0) + count });
    };
    eachStyleRule((rule, media) => {
      for (const part of splitSelectorList(rule.selectorText)) take(part, media, ruleDeclarations(rule).length);
    }, { pageOnly: true });
    // The editor's own rules only: a scanned one is the page rule counted above.
    for (const rule of this.rules.list()) {
      if (rule.origin === 'stylesheet') continue;
      take(rule.selector, rule.media ?? null, Object.values(rule.declarations).filter((value) => value.trim()).length);
    }
    return [...out.values()];
  }

  /** Open a text style in Tokens › Text styles, from elsewhere (the text toolbar's effects menu). */
  editTextStyle(className: string): void {
    this.textStyleToEdit = className;
    this.endTextEdit(true);
    this.setDockTab('tokens');
    this.#bumpRevision();
  }

  /** The text style the Tokens panel should open next, set by `editTextStyle` and taken by the panel. */
  textStyleToEdit: string | null = null;

  textStyleOf(el: HTMLElement | null = this.store.value.selected): DesignClass | null {
    if (!el) return null;
    for (const name of Array.from(el.classList)) {
      const entry = this.classes.get(name);
      if (isTextStyle(entry)) return entry!;
    }
    return null;
  }

  /**
   * Whether an element's typography is its own: declared in its style attribute.
   *
   * The Typography section writes there, so an edit made through it is what this sees: the element
   * then no longer looks like its text style, and the section says so until the edits are saved as
   * a style or discarded.
   */
  hasOwnTypography(el: HTMLElement | null = this.store.value.selected): boolean {
    if (!el) return false;
    return Object.keys(inlineDeclarations(el)).some((property) => isTypography(property));
  }

  /**
   * Put an element in a text style (or in none, for null): its other text styles' classes come
   * off, this one's goes on, and the typography in its style attribute is dropped, since that is
   * what made it differ. One undo step.
   */
  applyTextStyle(className: string | null, el: HTMLElement | null = this.store.value.selected): void {
    if (!el) return;
    const entry = className ? this.classes.get(className) : undefined;
    if (className && !isTextStyle(entry)) return;
    this.#commitTextStyle(el, null, entry?.name ?? null, entry ? `Use text style ${textStyleName(entry)}` : 'Leave the text style');
  }

  /**
   * Save an element's typography as a text style and put it in it: `declarations` become the
   * style's, under `name`. `replace` names an existing style's class to overwrite (every element
   * using it changes); otherwise a new class is made. Returns the class, or null.
   */
  saveTextStyle(
    name: string,
    declarations: Record<string, string>,
    replace: string | null,
    el: HTMLElement | null = this.store.value.selected,
  ): string | null {
    if (!el || !name.trim()) return null;
    const existing = replace ? this.classes.get(replace) : undefined;
    if (replace && !isTextStyle(existing)) return null;
    const className = existing?.name ?? this.classes.uniqueName(textStyleClass(name));
    const next: DesignClass = {
      ...(existing ?? {}),
      name: className,
      label: name.trim(),
      // Its place in the list: a replaced style keeps it, a new one goes last.
      declarations: storedTextStyle(name, declarations, existing ? textStyleOrder(existing) : this.#nextTextStyleOrder()),
      origin: 'user',
    };
    this.#commitTextStyle(el, next, className, existing ? `Replace text style ${name.trim()}` : `Save text style ${name.trim()}`);
    return className;
  }

  /** The one command both of the above make: a class (maybe), the element's classes, its style. */
  #commitTextStyle(el: HTMLElement, style: DesignClass | null, wear: string | null, label: string): void {
    const previousEntry = style ? this.classes.get(style.name) : undefined;
    const previousClass = el.getAttribute('class');
    const previousStyle = el.getAttribute('style');
    const keep = Array.from(el.classList).filter((name) => name !== wear && !isTextStyle(this.classes.get(name)));
    const nextClass = [...keep, ...(wear ? [wear] : [])].join(' ');
    const remaining = Object.entries(inlineDeclarations(el)).filter(([property]) => !isTypography(property));
    const nextStyle = remaining.map(([property, value]) => `${property}: ${value}`).join('; ');
    this.history.commit({
      label,
      subject: `text-style:${style?.name ?? wear ?? 'none'}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: style
          ? `${previousEntry ? 'Replace' : 'Create'} text style .${style.name} from ${labelFor(el)}`
          : wear
            ? `Put ${labelFor(el)} in text style .${wear}`
            : `Take ${labelFor(el)} out of its text style`,
        target: selectorFor(el),
        source: nearestSourceRef(el),
        after: wear ?? undefined,
        detail: style ? { ...style.declarations } : { class: wear ?? '' },
        at: Date.now(),
      },
      apply: () => {
        if (style) this.classes.upsert(style);
        if (nextClass) el.setAttribute('class', nextClass);
        else el.removeAttribute('class');
        if (nextStyle) el.setAttribute('style', nextStyle);
        else el.removeAttribute('style');
      },
      revert: () => {
        if (style) {
          if (previousEntry) this.classes.upsert(previousEntry);
          else this.classes.remove(style.name);
        }
        if (previousClass === null) el.removeAttribute('class');
        else el.setAttribute('class', previousClass);
        if (previousStyle === null) el.removeAttribute('style');
        else el.setAttribute('style', previousStyle);
      },
    });
    this.#bumpRevision();
  }

  /**
   * Token edits are recorded as undoable commands like any other change, so a
   * mistaken value can be walked back with the same shortcut as everything else.
   */
  setTokenValue(name: string, value: string): void {
    const token = this.tokens.get(name.replace(/^--/, ''));
    if (!token || !value.trim() || value === token.value) return;

    /*
     * A token the project already declares is edited where it is declared.
     *
     * The alternative — and what this used to do unconditionally — is to treat every edit as a new
     * declaration the editor owns, emit it into the managed block, and let the save append that
     * block to the end of the target stylesheet. For a token the editor invented that is right.
     * For one the file already has it is not: the file ends up declaring `--brand` twice, the
     * original left behind with the old value, and the reader has to know about cascade order to
     * work out which one is in effect.
     *
     * `setRuleDeclaration` is the path that already does this correctly for every other
     * declaration in the page — it captures the rule's position at edit time, patches that one
     * line on save, and has its own undo handling. Reusing it means a token edit and a colour
     * edit reach a stylesheet the same way, rather than by two mechanisms that agree until they
     * do not.
     */
    const rule = this.tokens.originRule(token.name);
    if (rule) {
      this.setRuleDeclaration(rule, `--${token.name}`, value);
      return;
    }

    const previous = { ...token };
    this.history.commit({
      label: `Set --${token.name}`,
      mergeKey: `token:${token.name}`,
      subject: `token:${token.name}`,
      record: {
        id: nextChangeId(),
        kind: 'token',
        summary: `Set --${token.name} to ${value}`,
        target: ':root',
        before: token.value,
        after: value,
        detail: { token: `--${token.name}`, group: token.group },
        at: Date.now(),
      },
      /*
       * `origin: 'user'`, and that word is doing the work here.
       *
       * A token read out of the page's stylesheets is `'stylesheet'`, and `toCSS()`
       * leaves those out of the generated sheet on purpose — emitting the page's whole
       * theme back at it would turn a diff into a copy. But that filter also meant a
       * token the user *changed* was left out, so the map held the new colour, the row
       * showed the new colour, and the page went on rendering the old one.
       *
       * Once it has been edited it is this session's value, not the file's, so it is
       * emitted, exported, counted as new and offered in the save prompt — which is
       * what every other `origin` check in the codebase is asking about. Undo restores
       * `previous` verbatim, origin included, so taking the edit back also takes the
       * declaration out of the generated sheet and lets the file's own value show
       * through again.
       */
      apply: () => this.tokens.upsert({ ...token, value, origin: 'user' }),
      revert: () => this.tokens.upsert(previous),
    });
    this.#bumpRevision();
  }

  /* ---------------------------------------------------------------------- */
  /* Project fonts                                                          */
  /* ---------------------------------------------------------------------- */

  /**
   * What a catalogue font is offered in: its styles (whether it has italics, asked of Google) and
   * the character sets it has. Null when Google cannot be reached.
   */
  async fontOffer(family: string): Promise<{ styles: FontStyleKey[]; subsets: string[] } | null> {
    const font = catalogueFont(family);
    if (!font) return null;
    const cached = this.#fontOffers.get(font.name);
    if (cached) return cached;
    const ask = async (styles: FontStyleKey[]) => {
      const response = await fetch(fontCssUrl(font, styles), { credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => null);
      return response?.ok ? parseGoogleCss(await response.text(), font) : null;
    };
    // With italics first; a font without them is refused outright (400), so ask again without.
    const faces = (await ask(catalogueStyles(font, true))) ?? (await ask(catalogueStyles(font, false)));
    if (!faces?.length) return null;
    // Upright before italic, lighter before heavier: the order they are read in.
    const rank = (style: FontStyleKey): number =>
      (style === 'italic' || style.endsWith('i') ? 10000 : 0) + (Number.parseInt(style, 10) || 0);
    const offer = {
      styles: [...new Set(faces.map((face) => face.style))].sort((a, b) => rank(a) - rank(b)),
      subsets: [...new Set(faces.map((face) => face.subset))],
    };
    this.#fontOffers.set(font.name, offer);
    return offer;
  }

  #fontOffers = new Map<string, { styles: FontStyleKey[]; subsets: string[] }>();

  /** Elements, classes, rules and tokens that name a family in `font-family`, for "Used by". */
  fontUsers(family: string): string[] {
    const name = family.trim().toLowerCase();
    const names = (value: string | undefined): boolean =>
      Boolean(value) && parseFamilies(value!).some((one) => one.toLowerCase() === name);
    const out: string[] = [];
    for (const entry of this.classes.list()) if (names(entry.declarations['font-family'])) out.push(`.${entry.name}`);
    for (const entry of this.rules.list()) if (names(entry.declarations['font-family'])) out.push(entry.selector);
    for (const token of this.tokens.list()) if (token.group === 'font' && names(token.value)) out.push(`--${token.name.replace(/^--/, '')}`);
    const inline = Array.from(document.querySelectorAll<HTMLElement>('[style]')).filter((el) => !isEditorOwned(el) && names(el.style.fontFamily)).length;
    if (inline) out.push(inline === 1 ? '1 element' : `${inline} elements`);
    return out;
  }

  /**
   * Give the page a web font, or change one it has: fetch its files for these styles and
   * character sets, keep them where `place` says, and write its `@font-face` rules. One undo step.
   *
   * Embedded faces are data URLs; stored ones are written into the fonts folder and linked by a
   * path relative to the page. Resolves to null on success, or a sentence saying what went wrong;
   * nothing is changed then.
   */
  async saveProjectFont(spec: {
    family: string;
    styles: FontStyleKey[];
    subsets: string[];
    place: 'embedded' | 'stored';
  }): Promise<string | null> {
    const font = catalogueFont(spec.family);
    if (!font) return `${spec.family} is not a font this editor can fetch.`;
    if (!spec.styles.length || !spec.subsets.length) return 'Pick at least one style and one character set.';
    const project = this.#project;
    if (spec.place === 'stored') {
      const blocker = this.storeFilesBlocker();
      if (blocker) return blocker;
      if (project && !(await project.ensureWritable())) return `${project.label} is not accepting writes right now.`;
    }
    const response = await fetch(fontCssUrl(font, spec.styles), { credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => null);
    if (!response?.ok) return `Google Fonts could not be reached for ${font.name}.`;
    // In the order they are picked from: upright before italic, Latin first.
    const order = (face: { style: FontStyleKey; subset: string }): number =>
      (isItalicStyle(face.style) ? 1000 : 0) + (Number.parseInt(face.style, 10) || 0) + (face.subset === 'latin' ? 0 : 1);
    const wanted = parseGoogleCss(await response.text(), font)
      .filter((face) => spec.styles.includes(face.style) && spec.subsets.includes(face.subset))
      .sort((a, b) => order(a) - order(b));
    if (!wanted.length) return `Google Fonts has none of those styles of ${font.name}.`;
    const previous = this.fonts.get(font.name);
    const reuse = new Map((previous?.faces ?? []).map((face) => [`${face.style}|${face.subset}`, face]));
    const faces: ProjectFontFace[] = [];
    for (const face of wanted) {
      const name = fontFileName(font.name, face.style, face.subset);
      const kept = reuse.get(`${face.style}|${face.subset}`);
      // A face it has already, in the place asked for, is kept as it is: no second download.
      if (kept && kept.src.startsWith('data:') === (spec.place === 'embedded')) {
        faces.push({ ...kept });
        continue;
      }
      let bytes: Uint8Array<ArrayBuffer>;
      try {
        const file = kept && !kept.src.startsWith('data:')
          ? await fetchAsset(absolute(kept.src), project)
          : null;
        if (kept?.src.startsWith('data:')) {
          bytes = decodeDataUrl(kept.src)?.bytes ?? new Uint8Array(await (await fetch(face.url)).arrayBuffer());
        } else {
          bytes = file?.bytes ?? new Uint8Array(await (await fetch(face.url, { credentials: 'omit' })).arrayBuffer());
        }
      } catch {
        return `A file of ${font.name} could not be downloaded.`;
      }
      let src: string;
      if (spec.place === 'embedded') {
        src = embeddedFontUrl(bytes, name);
      } else {
        const relative = `${this.settings.value.fileFolders.font}/${name}`;
        const path = project?.resolve(absolute(relative)) ?? null;
        if (path === null || !project?.writeBytes) return `${relative} is outside ${project?.label ?? 'the project'}.`;
        try {
          await project.writeBytes(path, bytes);
        } catch (error) {
          return `${name}: ${error instanceof Error ? error.message : String(error)}`;
        }
        this.#storedBytes.set(absolute(relative), { bytes, mime: 'font/woff2' });
        src = relative;
      }
      faces.push({
        style: face.style,
        subset: face.subset,
        weight: face.weight,
        fontStyle: face.fontStyle,
        unicodeRange: face.unicodeRange,
        src,
      });
    }
    const next: ProjectFont = {
      family: font.name,
      category: font.category,
      styles: [...spec.styles],
      subsets: [...spec.subsets],
      place: spec.place,
      faces,
    };
    this.#commitProjectFont(previous ?? null, next, previous ? `Change the font ${font.name}` : `Add the font ${font.name}`);
    return null;
  }

  /** Take a font out of the page: its rules go, and what used it falls back. One undo step. */
  removeProjectFont(family: string): void {
    const previous = this.fonts.get(family);
    if (previous) this.#commitProjectFont(previous, null, `Remove the font ${previous.family}`);
  }

  #commitProjectFont(before: ProjectFont | null, after: ProjectFont | null, label: string): void {
    const family = (after ?? before)!.family;
    this.history.commit({
      label,
      subject: `font:${family}`,
      record: {
        id: nextChangeId(),
        kind: 'token',
        summary: after
          ? `${before ? 'Change' : 'Add'} the font ${family}: ${after.faces.length} file${after.faces.length === 1 ? '' : 's'}, ${after.place}`
          : `Remove the font ${family}`,
        target: `@font-face ${family}`,
        detail: { font: family, place: after?.place ?? '', files: String(after?.faces.length ?? 0) },
        at: Date.now(),
      },
      apply: () => {
        if (after) this.fonts.upsert(after);
        else this.fonts.remove(family);
      },
      revert: () => {
        if (before) this.fonts.upsert(before);
        else this.fonts.remove(family);
      },
    });
    this.#bumpRevision();
  }

  /* ---------------------------------------------------------------------- */
  /* CSS rules the editor owns                                              */
  /* ---------------------------------------------------------------------- */

  /**
   * The declarations a registry rule had before its live preview started.
   *
   * Same contract as `classPreviewTarget`, and needed for the same reason: a preview is
   * written into the registry the editor renders from, so a field reading the registry
   * back would be told its own draft had already been committed — after which
   * committing compares equal and does nothing, and looking away reverts the preview,
   * losing the edit.
   */
  get designRulePreviewTarget(): {
    key: string;
    selector: string;
    media?: string;
    declarations: Record<string, string>;
  } | null {
    const preview = this.#designRulePreview;
    return preview ? { ...preview, declarations: { ...preview.declarations } } : null;
  }


  /**
   * The cascade model of one element, with every in-flight preview subtracted.
   *
   * The one place a model is built from the engine's state, so the panel, the save planner and
   * the fixtures all subtract the same four previews: a value being typed is paint, not state.
   */
  elementModel(el: HTMLElement): ElementModel {
    return buildElementModel(el, {
      sizes: this.settings.value.viewportSizes,
      previews: {
        inline: this.previewTarget,
        rule: this.rulePreviewTarget,
        cls: this.classPreviewTarget,
        designRule: this.designRulePreviewTarget,
      },
    });
  }

  /**
   * Create a rule, or open the one that already has this selector.
   *
   * Created empty. There is nothing to take declarations from — the point of a rule is
   * that it is written rather than extracted — so the useful next step is the property
   * editor, and the caller expands it.
   *
   * Returns the selector as stored, which is not always the selector passed in:
   * whitespace is normalised so `h2   >  p` and `h2 > p` are one rule. Returns null when
   * the selector is not one the browser accepts, having said so.
   */
  createDesignRule(rawSelector: string, declarations: Record<string, string> = {}): string | null {
    const selector = safeSelector(rawSelector);
    if (!selector) {
      const shown = String(rawSelector ?? '').trim();
      this.notify(
        shown ? `"${shown}" is not a CSS selector the browser accepts.` : 'Type a selector first.',
        'error',
      );
      return null;
    }
    if (this.rules.has(selector)) {
      this.notify(`${selector} already has a rule — opening it.`, 'info');
      return selector;
    }

    const entry: DesignRule = { selector, declarations: { ...declarations }, origin: 'user' };
    this.history.commit({
      label: `Add rule ${selector}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `Add CSS rule ${selector}`,
        target: selector,
        after: Object.entries(entry.declarations)
          .map(([property, value]) => `${property}: ${value}`)
          .join('; '),
        detail: { selector },
        at: Date.now(),
      },
      apply: () => this.rules.upsert(entry),
      revert: () => {
        this.rules.remove(selector);
      },
    });
    this.#bumpRevision();
    return selector;
  }

  /**
   * Live preview for a rule declaration.
   *
   * Writes straight into the managed sheet rather than through the history-backed
   * setter, so dragging a colour on `h2` recolours every heading as it moves. The
   * registry holds the authoritative value, so the next commit or a cancel puts things
   * right; there is nothing to unwind.
   */
  previewDesignRuleDeclaration(ruleKey: string, property: string, value: string): void {
    const entry = this.rules.get(ruleKey);
    if (!entry) return;
    const key = designRuleKey(entry);
    /*
     * Previewed through the same rule the commit will patch.
     *
     * Otherwise the two would disagree: the preview would write into the registry, flipping the rule
     * to one the editor owns, and the commit would then find nothing to patch and append a
     * duplicate — so whether a drag or a typed value produced the edit would decide where it landed
     * in the file.
     */
    // Only an unconditional rule can have a page origin: `originRule` refuses a media rule, so a
    // managed `section p` at ≤767px is never routed into the file's `section p`.
    const origin = this.rules.originRule(key, property);
    if (origin) {
      this.previewRuleDeclaration(origin, property, value);
      return;
    }
    this.#designRulePreview ??= {
      key,
      selector: entry.selector,
      ...(entry.media ? { media: entry.media } : {}),
      declarations: { ...entry.declarations },
    };
    this.rules.setDeclaration(
      key,
      property,
      keepImportance(value, this.#designRulePreview.declarations[property]),
    );
  }

  /** Change one declaration on a rule. An empty value keeps the row and drops the CSS. */
  /* ---------------------------------------------------------------------- */
  /* Block CSS, edited where it shows                                       */
  /* ---------------------------------------------------------------------- */

  /**
   * A block preview in flight. Painted straight into the scoped rule on the page when it can be
   * (`paint`), which costs what a page rule preview costs; through the block's source CSS when the
   * value is one a capture renames (fonts, animations, variables), which re-scopes the block.
   * Either way the commit and the cancel put the rule back from here.
   */
  #blockPreview:
    | { mode: 'paint'; id: string; rule: CSSStyleRule; property: string; before: string; priority: string }
    | { mode: 'source'; id: string; css: string }
    | null = null;
  /** Blocks whose reach has been said once this session, so editing ten values is one notice. */
  #blockReachSaid = new Set<string>();

  /** Who an edit to this block's CSS reaches: its library entry and its instances, or one paste. */
  #blockReach(id: string): { name: string; inLibrary: boolean; instances: number } {
    const block = this.library.get(id);
    const value = id.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const instances = document.querySelectorAll(`[${BLOCK_ATTR}="${value}"]`).length;
    return { name: this.library.nameOf(id) ?? id, inLibrary: Boolean(block), instances };
  }

  /** What the Styles panel says about a block rule's reach, for its rows. */
  blockReachText(id: string): string {
    const { name, inLibrary, instances } = this.#blockReach(id);
    if (inLibrary) {
      return `Edits the ${name} block: its entry in Blocks and ${instances} ${instances === 1 ? 'copy' : 'copies'} on this page.`;
    }
    return instances > 1
      ? `Edits all ${instances} pasted copies of ${name}. It is not in Blocks.`
      : `Edits only this pasted ${name}. It is not in Blocks.`;
  }

  #restoreBlockPreview(): void {
    const preview = this.#blockPreview;
    this.#blockPreview = null;
    if (!preview) return;
    if (preview.mode === 'source') {
      this.library.setSourceCSS(preview.id, preview.css);
      return;
    }
    if (preview.before) preview.rule.style.setProperty(preview.property, preview.before, preview.priority);
    else preview.rule.style.removeProperty(preview.property);
  }

  /** The block's CSS with one declaration set (or, for an empty value, removed); null when it cannot be. */
  #editedBlockCSS(
    target: Extract<WriteTarget, { kind: 'block' }>,
    source: string,
    property: string,
    value: string,
    important: boolean | undefined,
  ): string | null {
    const { value: text, important: typed } = splitImportant(value);
    return editBlockCSS(source, target.locator, this.library.isCaptured(target.locator.blockId), (style) => {
      if (!text.trim()) {
        style.removeProperty(property);
        return;
      }
      const was = style.getPropertyPriority(property) === 'important';
      style.setProperty(property, text, (important ?? typed ?? was) ? 'important' : '');
    });
  }

  /** Paint a value into a block's rule without history; `cancelPreview()` puts it back. */
  previewBlockRuleDeclaration(target: Extract<WriteTarget, { kind: 'block' }>, property: string, value: string): void {
    const id = target.locator.blockId;
    const rule = target.rule;
    // A rule still on the page (the sheet has not been rewritten since), for a property no capture renames.
    const paintable = Boolean(rule.parentStyleSheet?.ownerNode?.isConnected) &&
      !/^(?:font|font-family|animation|animation-name|-webkit-animation(?:-name)?)$|^--/i.test(property);
    const current = this.#blockPreview;
    if (paintable) {
      if (current && !(current.mode === 'paint' && current.rule === rule && current.property === property)) {
        this.#restoreBlockPreview();
      }
      this.#blockPreview ??= {
        mode: 'paint',
        id,
        rule,
        property,
        before: rule.style.getPropertyValue(property),
        priority: rule.style.getPropertyPriority(property),
      };
      const preview = this.#blockPreview as Extract<typeof current, { mode: 'paint' }>;
      const { value: text, important: typed } = splitImportant(value);
      if (text) rule.style.setProperty(property, text, typed ? 'important' : preview.priority);
      else rule.style.removeProperty(property);
      return;
    }
    if (current && !(current.mode === 'source' && current.id === id)) this.#restoreBlockPreview();
    const pending = this.#blockPreview;
    const source = pending?.mode === 'source' ? pending.css : this.library.sourceCSS(id);
    if (source === undefined) return;
    const next = this.#editedBlockCSS(target, source, property, value, undefined);
    if (next === null) return;
    this.#blockPreview ??= { mode: 'source', id, css: source };
    this.library.setSourceCSS(id, next);
  }

  /**
   * Set or remove one declaration of a block's rule, as one undo entry.
   *
   * Written to the block's source CSS: its library entry when it has one (every instance follows),
   * and the CSS of an insert-only paste otherwise. The first edit of a block in a session says
   * which of the two it is, because the panel shows both kinds of rule the same way.
   */
  setBlockRuleDeclaration(
    target: Extract<WriteTarget, { kind: 'block' }>,
    property: string,
    value: string,
    important?: boolean,
    label?: string,
  ): void {
    const id = target.locator.blockId;
    const preview = this.#blockPreview;
    this.#restoreBlockPreview();
    const source = (preview?.mode === 'source' && preview.id === id ? preview.css : undefined) ?? this.library.sourceCSS(id);
    if (source === undefined) {
      this.notify('This block came with the saved page, and its source CSS did not. Paste or insert it again to edit it.', 'info');
      return;
    }
    const next = this.#editedBlockCSS(target, source, property, value, important);
    if (next === null) {
      this.notify('That rule is no longer in the block. Select the element again.', 'error');
      return;
    }
    if (next === source) return;
    const reach = this.#blockReach(id);
    const selector = leanBlockSelector(target.rule.selectorText);
    const removing = !splitImportant(value).value.trim();
    this.history.commit({
      label: label ?? `${removing ? 'Remove' : 'Set'} ${property} on ${selector} in ${reach.name}`,
      mergeKey: `block-css:${id}:${selector}:${property}`,
      subject: `block-css:${id}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `${removing ? 'Remove' : 'Set'} ${property} on ${selector} in the ${reach.name} block`,
        target: `[${BLOCK_ATTR}="${id}"]`,
        group: `block-rule:${id}`,
        before: source || undefined,
        after: next || undefined,
        detail: {
          selector: `[${BLOCK_ATTR}="${id}"]`,
          block: reach.name,
          source: 'block-css-edit',
          css: next,
          property,
        },
        at: Date.now(),
      },
      apply: () => this.library.setSourceCSS(id, next),
      revert: () => this.library.setSourceCSS(id, source),
    });
    this.#bumpRevision();
    if (!this.#blockReachSaid.has(id)) {
      this.#blockReachSaid.add(id);
      this.notify(this.blockReachText(id), reach.inLibrary && reach.instances > 1 ? 'info' : 'success');
    }
  }

  setDesignRuleDeclaration(
    ruleKey: string,
    property: string,
    value: string,
    important?: boolean,
    label?: string,
  ): void {
    const live = this.rules.get(ruleKey);
    if (!live) return;
    const key = designRuleKey(live);
    const named = ruleName(live);
    /*
     * A rule the project already declares is edited where it is declared.
     *
     * The alternative — and what this used to do unconditionally — is to treat every edit as a new
     * declaration the editor owns, emit the whole rule into the managed block, and let the save
     * append that block to the end of the target stylesheet. For a rule the editor invented that is
     * right. For one the file already has it is not: the file ends up declaring `h2` twice, the
     * original left behind with the old value, and the reader has to know about cascade order to
     * work out which one is in effect. It also rewrites declarations nobody touched, because the
     * emitted block carries the whole rule rather than the one property that changed.
     *
     * `setRuleDeclaration` is the path that already does this correctly for every other declaration
     * in the page — it captures the rule's position at edit time, patches that one line on save, and
     * has its own undo handling. It is also what a token edit already goes through, so the three
     * kinds of vocabulary reach a stylesheet by one mechanism rather than by two that agree until
     * they do not.
     */
    const origin = this.rules.originRule(key, property);
    /*
     * Only when there is a value to write. Clearing the field is how a value gets retyped, and
     * `removeDesignRuleDeclaration` is the way to actually get rid of one — so an emptied value must
     * not reach into the file and delete the line, which would make backspace destructive. It falls
     * through to the registry instead, which keeps the row and leaves the declaration alone.
     */
    if (origin && value.trim()) {
      // The preview went through the same rule, so `setRuleDeclaration` unwinds it. This slot only
      // holds a preview of a rule the editor owns, and cannot be describing this edit.
      this.setRuleDeclaration(origin, property, value, important, label);
      return;
    }
    // A preview may have gone through the origin rule on the way here. Unwind it before the registry
    // path takes over, or the previewed value would stay painted on the page with nothing left to
    // restore it.
    if (origin) this.#endRulePreview();
    // A live preview has already written into the registry, so the pre-edit state has to
    // come from the snapshot taken when the preview began — otherwise undo would return
    // to the last frame of the exploration rather than to the start.
    const preview = this.#designRulePreview?.key === key ? this.#designRulePreview : null;
    this.#designRulePreview = null;
    const before: DesignRule = preview ? { ...live, declarations: preview.declarations } : live;
    const snapshot: DesignRule = { ...before, declarations: { ...before.declarations } };
    // As for a class: importance lives in the registry's text and is kept unless asked (F11).
    const stored = keepImportance(value, snapshot.declarations[property], important);

    this.history.commit({
      label: label ?? `Set ${property} on ${named}`,
      // `design-rule:` rather than `rule:`, so a managed rule and a page rule with the same selector
      // can never merge into one undo entry (H2).
      mergeKey: `design-rule:${key}:${property}`,
      subject: `design-rule-decl:${key}:${property}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `Set ${property} to ${stored || '(removed)'} on ${named}`,
        target: live.selector,
        before: snapshot.declarations[property],
        after: stored || undefined,
        detail: { selector: live.selector, property, value: stored, ...mediaDetail(live) },
        at: Date.now(),
      },
      apply: () => {
        this.rules.setDeclaration(key, property, stored);
      },
      revert: () => this.rules.upsert(snapshot),
    });
    this.#bumpRevision();
  }

  /** Drop a declaration from a rule, name and all. */
  removeDesignRuleDeclaration(ruleKey: string, property: string): void {
    const entry = this.rules.get(ruleKey);
    if (!entry) return;
    const key = designRuleKey(entry);
    const named = ruleName(entry);
    /*
     * Removing a declaration the file declares has to reach the file, and only this path can.
     *
     * The managed block can add CSS; it cannot take a line out of someone else's rule. So dropping a
     * property used to do nothing at all to a rule read out of a stylesheet: the row left the panel,
     * the block simply stopped mentioning the property, and the file's own declaration went on
     * applying. An empty value is how `setRuleDeclaration` spells removal, and it removes the
     * declaration from the rule that holds it.
     */
    const origin = this.rules.originRule(key, property);
    if (origin) {
      this.setRuleDeclaration(origin, property, '');
      return;
    }
    this.#designRulePreview = null;
    const snapshot: DesignRule = { ...entry, declarations: { ...entry.declarations } };
    this.history.commit({
      label: `Remove ${property} from ${named}`,
      subject: `design-rule-decl:${key}:${property}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `Remove ${property} from ${named}`,
        target: entry.selector,
        before: snapshot.declarations[property],
        detail: { selector: entry.selector, property, ...mediaDetail(entry) },
        at: Date.now(),
      },
      apply: () => {
        this.rules.removeDeclaration(key, property);
      },
      revert: () => this.rules.upsert(snapshot),
    });
    this.#bumpRevision();
  }

  /**
   * Point a rule at a different selector, keeping its declarations.
   *
   * Its own operation rather than delete-plus-create, because that pair would move the
   * rule to the end of the sheet and silently change which of two equally specific rules
   * wins. Returns the stored selector, or null when the rename was refused.
   */
  renameDesignRule(fromKey: string, to: string): string | null {
    const entry = this.rules.get(fromKey);
    if (!entry) return null;
    const previous = entry.selector;
    const previousKey = designRuleKey(entry);
    const next = safeSelector(to);
    if (!next) {
      this.notify(`"${String(to ?? '').trim()}" is not a CSS selector the browser accepts.`, 'error');
      return null;
    }
    // The media condition stays with the rule, so the new key is the new selector at that condition.
    const nextKey = designRuleKey(next, entry.media);
    if (nextKey === previousKey) return previousKey;
    if (this.rules.has(nextKey)) {
      this.notify(`${ruleName({ selector: next, media: entry.media })} already has a rule.`, 'error');
      return null;
    }
    /*
     * A rule that came out of the page's own CSS cannot be retargeted from here.
     *
     * Editing its declarations produces an override, which is a coherent thing to write.
     * Changing its selector is not: the rule in the file would go on applying and the new
     * selector would apply as well, so one move would leave two rules. Said plainly rather
     * than refused silently, and the way to actually do it is named.
     */
    if (entry.origin === 'stylesheet') {
      this.notify(
        `${previous} comes from ${this.rules.sourceOf(previousKey) ?? 'the page’s CSS'}, so its ` +
        'selector cannot be changed from here — the original would keep applying. Edit that ' +
        'rule in the Styles panel, or add a new rule for the selector you want.',
        'warn',
      );
      return null;
    }

    this.#designRulePreview = null;
    this.history.commit({
      label: `Retarget ${previous}`,
      subject: `design-rule-selector:${previousKey}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `Change the selector ${previous} to ${next}${entry.media ? ` at @media ${entry.media}` : ''}`,
        target: next,
        before: previous,
        after: next,
        detail: { selector: next, previousSelector: previous, ...mediaDetail(entry) },
        at: Date.now(),
      },
      apply: () => {
        this.rules.rename(previousKey, next);
      },
      revert: () => {
        this.rules.rename(nextKey, previous);
      },
    });
    this.#bumpRevision();
    return nextKey;
  }

  /** Delete a rule, keeping it on the undo stack. */
  removeDesignRule(ruleKey: string): void {
    const entry = this.rules.get(ruleKey);
    if (!entry) return;
    const key = designRuleKey(entry);
    const named = ruleName(entry);
    /*
     * Only rules this session owns can be deleted, and that is not a limitation to hide.
     *
     * Taking a scanned rule out of the registry would not take it out of the stylesheet it
     * was read from — it would come straight back on the next scan, and meanwhile the page
     * would look unchanged. A button whose effect is "forget this for a moment" is worse
     * than no button, so the panel does not offer one and this is the backstop.
     */
    if (entry.origin === 'stylesheet') {
      this.notify(
        `${named} is declared in ${this.rules.sourceOf(key) ?? 'the page’s CSS'}, so it cannot be ` +
        'deleted from here. Remove it from that stylesheet, or override what it sets.',
        'warn',
      );
      return;
    }
    const snapshot: DesignRule = { ...entry, declarations: { ...entry.declarations } };
    /*
     * Position is not restored, and that is a knowing trade.
     *
     * `upsert` puts the rule back at the end of the sheet rather than where it was, so
     * undoing a deletion can change which of two equally specific rules wins. Preserving
     * it would mean the registry carrying an index through every command; deleting a
     * rule and taking it straight back is rare, and two rules of identical specificity
     * fighting over the same property is rarer still.
     */
    this.history.commit({
      label: `Delete rule ${named}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `Remove CSS rule ${named}`,
        target: entry.selector,
        before: Object.entries(snapshot.declarations)
          .filter(([, value]) => value.trim())
          .map(([property, value]) => `${property}: ${value}`)
          .join('; '),
        detail: { selector: entry.selector, ...mediaDetail(entry) },
        at: Date.now(),
      },
      apply: () => {
        this.rules.remove(key);
      },
      revert: () => this.rules.upsert(snapshot),
    });
    this.#bumpRevision();
  }

  /**
   * A selector describing the current selection, for seeding a new rule.
   *
   * Deliberately not `selectorFor`, which builds a unique path with `:nth-child` in it.
   * A rule wants to describe a set — `.card`, `h2` — rather than pick one element out
   * of one, so a unique path is the one shape that is always wrong here.
   */
  suggestedRuleSelector(el = this.store.value.selected): string {
    return el ? ruleSelectorFor(el) : '';
  }

  /**
   * Edit a declaration on a live CSS rule.
   *
   * Distinct from `setStyle`, which writes an inline override on one element.
   * Editing the rule changes every element it matches, which is what the user
   * means when they adjust a value shown under a class selector — and it keeps
   * the change expressible as a stylesheet edit rather than a pile of inline
   * styles for the agent to clean up.
   */
  /**
   * Live preview for a stylesheet rule, without touching history.
   *
   * The counterpart of `previewStyle` for the cascade inspector: dragging a colour
   * on a `.card` rule should recolour every card as it moves.
   */
  previewRuleDeclaration(rule: CSSStyleRule, property: string, value: string): void {
    this.#endNewRulePreview();
    if (this.#rulePreview && this.#rulePreview.rule !== rule) this.#endRulePreview();
    this.#rulePreview ??= {
      rule,
      property,
      before: this.#authoredRuleValue(rule, property),
      priority: rule.style.getPropertyPriority(property),
    };
    /*
     * Painted with a priority, never with `!important` inside the value: the CSSOM ignores
     * `setProperty(p, 'v !important')` outright (F10), and a plain `setProperty(p, v)` on an
     * important declaration drops its importance (F11). So the typed flag wins, else the
     * declaration's own priority is kept.
     */
    const { value: next, important: typed } = splitImportant(value);
    if (next) rule.style.setProperty(property, next, typed ? 'important' : this.#rulePreview.priority);
    else rule.style.removeProperty(property);
    // A shorthand's paint writes all its longhands: the sides the block declares after it, painted again.
    const list = ruleDeclarations(rule);
    if (groupFor(list, property)) {
      paintInOrder(rule, withValue(list, property, next, typed ?? this.#rulePreview.priority === 'important'));
    }
    noteRuleEdited(rule);
  }

  #endRulePreview(): void {
    const preview = this.#rulePreview;
    this.#rulePreview = null;
    if (!preview) return;
    if (preview.before) {
      preview.rule.style.setProperty(preview.property, preview.before, preview.priority);
    } else {
      preview.rule.style.removeProperty(preview.property);
    }
    // Putting a shorthand back writes all its longhands again: the block's own sides come back too.
    const list = ruleDeclarations(preview.rule);
    if (groupFor(list, preview.property)) paintInOrder(preview.rule, list);
    noteRuleEdited(preview.rule);
  }

  setRuleDeclaration(
    rule: CSSStyleRule,
    property: string,
    value: string,
    important?: boolean,
    label?: string,
  ): void {
    // Put the previewed value back first, so the command records the rule as it was
    // before the user started exploring.
    this.#endRulePreview();
    const before = this.#authoredRuleValue(rule, property);
    const beforePriority = rule.style.getPropertyPriority(property);
    /*
     * Importance is a flag, kept unless something asks to change it.
     *
     * `!important` typed into the value used to be handed to `setProperty` as part of the value,
     * which the CSSOM ignores (F10); and a value retyped without it was painted with no priority,
     * which silently demoted an important declaration on the page (F11). The explicit argument
     * wins, then what was typed, then what the declaration already had.
     */
    const { value: after, important: typed } = splitImportant(value);
    /*
     * Snapshotted before the write and recomputed rather than re-read, because the CSSOM cannot be
     * asked afterwards what names it was given.
     *
     * `afterEdit` is what makes a side's edit the one that counts. When a block holds both a
     * shorthand and one of its longhands, CSS decides between them by position — so a side the user
     * just touched is moved last, and wins. Without it, adjusting `padding-left` on a block whose
     * `padding` comes after it would change the file and change nothing on the page. A shorthand
     * keeps its place, so its new value does not wipe the sides written after it.
     */
    const beforeList = ruleDeclarations(rule);
    const current =
      [...beforeList].reverse().find((one) => one.property.toLowerCase() === property.toLowerCase())
        ?.important ?? beforePriority === 'important';
    const priority = after && (important ?? typed ?? current) ? 'important' : '';
    const afterList = afterEdit(
      withValue(beforeList, property, after, priority === 'important'),
      property,
      beforeList,
    );
    const reordered = !sameOrder(withValue(beforeList, property, after), afterList);
    const inFamily = Boolean(groupFor(afterList, property) ?? groupFor(beforeList, property));
    const selector = rule.selectorText;
    const target = this.store.value.selected;

    /*
     * Where this rule lives, recorded now rather than worked out later.
     *
     * A CSSOM edit is invisible from outside the CSSOM: mutating `rule.style` changes
     * what renders but leaves the `<style>` element's text and the linked file
     * untouched, so this edit exists nowhere except in the change record. The
     * location is what lets it be replayed against the file's own text — and it has
     * to be captured while the rule is still where it was, because a later edit to
     * the same sheet can renumber everything after it.
     */
    const at = describeRule(rule);
    /*
     * Keyed by where the rule is, not by its selector (H2). `.card` at every size and `.card` inside
     * `@media (max-width: 767px)` are two rules, and a selector key merged an edit to one into an
     * edit to the other inside the merge window, so one undo reverted both.
     */
    const key = at
      ? `live-rule:${at.sheetId}:${at.path.join('.')}:${property}`
      : `live-rule:${selector}|${authoredContext(rule)}:${property}`;

    this.history.commit({
      label: label ?? `Set ${property} on ${selector}`,
      mergeKey: key,
      subject: key,
      record: {
        id: nextChangeId(),
        kind: 'style',
        summary: `Set ${property} to ${after || '(removed)'} in the ${selector} rule`,
        target: selector,
        group: `rule:${selector}`,
        before: before || undefined,
        after: after || undefined,
        detail: {
          property,
          value: after,
          selector,
          scope: 'stylesheet rule',
          priority,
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
      },
      apply: () => {
        if (after) rule.style.setProperty(property, after, priority);
        else rule.style.removeProperty(property);
        // A promotion is a reorder, and the page only shows a reorder if the paint is replayed in
        // the new order. So is a shorthand set before its sides: the CSSOM writes every longhand of
        // it, wiping the sides the block declares after it, so the family is painted again in order.
        if (reordered || inFamily) paintInOrder(rule, afterList);
        /*
         * The declaration list this edit produces, kept beside the rule.
         *
         * The CSSOM write above is the paint and nothing more. It cannot be read back as a record
         * of what was written — it holds longhands and rebuilds shorthands, so a `padding-left`
         * written onto a rule declaring `padding` comes back as neither name the user has seen.
         * This list is what the panel reads and what the save patches, in the order the file will
         * have them.
         */
        rememberRuleDeclarations(rule, afterList);
        this.#resyncRegistries(rule, property);
      },
      revert: () => {
        if (before) rule.style.setProperty(property, before, beforePriority);
        else rule.style.removeProperty(property);
        if (reordered || inFamily) paintInOrder(rule, beforeList);
        // Back to the exact list, not to a per-property undo: only the whole list can restore the
        // position of a declaration this edit appended or removed.
        rememberRuleDeclarations(rule, beforeList);
        this.#resyncRegistries(rule, property);
      },
    });
    if (target) this.#bumpRevision();
  }

  /* ---------------------------------------------------------------------- */
  /* One declaration wherever it lives                                      */
  /* ---------------------------------------------------------------------- */

  /**
   * Write one declaration where it lives, as one undo entry.
   *
   * The one dispatcher the panel's rows, cards and popover lines go through, so "edit this
   * declaration" cannot mean four slightly different things depending on which surface the user is
   * in. Each target keeps its own primitive, and importance follows the same keep rule in all of
   * them: `opts.important`, else typed `!important`, else what the declaration already had.
   *
   * A read-only target says why and writes nothing: no history entry for an edit that did not
   * happen.
   */
  setDeclaration(
    target: WriteTarget,
    property: string,
    value: string,
    opts: { important?: boolean } = {},
  ): void {
    this.#writeDeclaration(target, property, value, opts.important);
  }

  #writeDeclaration(
    target: WriteTarget,
    property: string,
    value: string,
    important: boolean | undefined,
    label?: string,
  ): void {
    switch (target.kind) {
      case 'inline': {
        const el = target.element;
        const { value: text, important: typed } = splitImportant(value);
        const was = splitImportant(this.#committedInlineText(el, property)).important === true;
        const next = text && (important ?? typed ?? was) ? `${text} !important` : text;
        if (label === undefined) {
          this.setStyle(property, next, el);
          return;
        }
        this.#endPreview();
        this.#captureBaseline(el, property);
        this.history.commit({ ...setStyleProperty(el, property, next), label });
        this.#bumpRevision();
        return;
      }
      case 'live':
        this.setRuleDeclaration(target.rule, property, value, important, label);
        return;
      case 'class':
        this.setClassDeclaration(target.name, property, value, important, label);
        return;
      case 'design-rule':
        this.setDesignRuleDeclaration(target.key, property, value, important, label);
        return;
      case 'block':
        this.setBlockRuleDeclaration(target, property, value, important, label);
        return;
      case 'readonly':
        this.notify(target.reason, 'info');
    }
  }

  /** The stand-in a rule not written yet is previewed in, while a value is being explored. */
  #newRulePreview: HTMLStyleElement | null = null;

  /**
   * Paint a value for a rule that does not exist yet, `selector { property: value }`, without
   * history; `cancelPreview()` takes it away.
   *
   * A value typed for a place with no block yet (the element's class under a size picked for the
   * previewed width, a family's first rule at a state) used to show nothing until it was
   * committed, so at a previewed width the page did not follow the field at all. It is painted in
   * an internal sheet, last in the document, which the cascade model, the save and the viewport
   * rewrite all skip. Its media is the caller's to judge: a rule whose media does not apply now
   * would show nothing, so it is not painted.
   */
  previewNewRule(selector: string, property: string, value: string): void {
    this.#endPreview();
    this.#endRulePreview();
    const { value: text, important } = splitImportant(value);
    let sheet = this.#newRulePreview;
    if (!sheet || !sheet.isConnected) {
      sheet = document.createElement('style');
      sheet.setAttribute('data-heo-internal', '');
      sheet.id = 'heo-new-rule-preview';
      (document.head ?? document.documentElement).append(sheet);
      this.#newRulePreview = sheet;
    }
    const declaration = text && CSS.supports(property, text) ? `${property}: ${text}${important ? ' !important' : ''};` : '';
    sheet.textContent = declaration ? `${selector} { ${declaration} }` : '';
  }

  #endNewRulePreview(): void {
    const sheet = this.#newRulePreview;
    this.#newRulePreview = null;
    sheet?.remove();
  }

  /** Paint a value into its declaration without history; `cancelPreview()` puts it back. */
  previewDeclaration(target: WriteTarget, property: string, value: string): void {
    switch (target.kind) {
      case 'inline': {
        const el = target.element;
        const { value: text, important: typed } = splitImportant(value);
        const was = splitImportant(this.#committedInlineText(el, property)).important === true;
        this.previewStyle(property, text && (typed ?? was) ? `${text} !important` : text, el);
        return;
      }
      case 'live':
        this.previewRuleDeclaration(target.rule, property, value);
        return;
      case 'class':
        this.previewClassDeclaration(target.name, property, value);
        return;
      case 'design-rule':
        this.previewDesignRuleDeclaration(target.key, property, value);
        return;
      case 'block':
        this.previewBlockRuleDeclaration(target, property, value);
        return;
      case 'readonly':
    }
  }

  /**
   * Add or remove `!important` on a declaration, keeping its value: the promote toggle.
   *
   * The only way a shared rule ever gains importance. Nothing writes it on the user's behalf.
   */
  setImportance(target: WriteTarget, property: string, important: boolean): void {
    if (target.kind === 'readonly') {
      this.notify(target.reason, 'info');
      return;
    }
    const current = this.#declaredValue(target, property);
    if (!current) return;
    const where =
      target.kind === 'inline'
        ? labelFor(target.element)
        : target.kind === 'live'
          ? target.rule.selectorText
          : target.kind === 'block'
            ? leanBlockSelector(target.rule.selectorText)
            : target.kind === 'class'
              ? `.${target.name}`
              : target.key;
    const label = important
      ? `Add !important to ${property} in ${where}`
      : `Remove !important from ${property} in ${where}`;
    this.#writeDeclaration(target, property, current, important, label);
  }

  /** Remove one declaration from where it lives, as one undo entry: the trash. */
  removeDeclaration(target: WriteTarget, property: string): void {
    switch (target.kind) {
      case 'inline':
        this.setStyle(property, '', target.element);
        return;
      case 'live':
        this.setRuleDeclaration(target.rule, property, '');
        return;
      case 'class':
        this.removeClassDeclaration(target.name, property);
        return;
      case 'design-rule':
        this.removeDesignRuleDeclaration(target.key, property);
        return;
      case 'block':
        this.setBlockRuleDeclaration(target, property, '');
        return;
      case 'readonly':
        this.notify(target.reason, 'info');
    }
  }

  /** What a target declares for a property, as committed and without `!important`. */
  #declaredValue(target: WriteTarget, property: string): string {
    switch (target.kind) {
      case 'inline':
        return splitImportant(this.#committedInlineText(target.element, property)).value;
      case 'live':
        return valueOf(ruleDeclarations(target.rule), property) ?? '';
      case 'class':
        return splitImportant(this.classes.get(target.name)?.declarations[property] ?? '').value;
      case 'design-rule':
        return splitImportant(this.rules.get(target.key)?.declarations[property] ?? '').value;
      case 'block':
        return valueOf(ruleDeclarations(target.rule), property) ?? '';
      case 'readonly':
        return '';
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Automatic classes                                                      */
  /* ---------------------------------------------------------------------- */

  /**
   * Whether a class is one of the editor's automatic classes on this element (L6).
   *
   * Both halves are needed. The registries own it (a class, or a rule whose first compound is the
   * class), so a page class that merely looks like `card-tablet` never qualifies; and it is named
   * after one of the element's other classes or its tag, the way the namer names them.
   */
  isAutomaticClass(name: string, el: HTMLElement): boolean {
    const cls = this.classes.get(name);
    const owned =
      (cls !== undefined && cls.origin !== 'stylesheet') ||
      this.rules.list().some((rule) =>
        rule.origin !== 'stylesheet' && simpleClassName(peelPseudos(rule.selector).base) === name);
    if (!owned) return false;
    const stems = [...Array.from(el.classList).filter((one) => one !== name), el.localName];
    return stems.some((stem) =>
      new RegExp(
        `^${escapeRegExp(stem)}-(?:phone|tablet|laptop|desktop|from-\\d+|media|own|[a-z]+(?:-[a-z]+)*)(?:-\\d+)?$`,
      ).test(name));
  }

  /** The element's first own class that is not an automatic one: what automatic names start from. */
  #stemClass(el: HTMLElement): string | null {
    return (
      Array.from(el.classList).find((one) => !one.startsWith('heo-') && !this.isAutomaticClass(one, el)) ??
      null
    );
  }

  /**
   * The automatic class for this element at `suffix`: the one it already wears, else a free name.
   *
   * Reused first, so a second edit at the same size goes into the same class rather than a
   * `card-tablet-2`. Only a registry-owned class worn by this element alone is reused; anything
   * else would change another element. A new name avoids every class the registries hold, every
   * class token in a readable selector and every class an element wears.
   */
  #autoClass(el: HTMLElement, suffix: string): { name: string; reuse: boolean } {
    const stem = this.#stemClass(el) ?? el.localName;
    const base = normalizeClassName(`${stem}-${suffix}`) || `style-${suffix}`;
    const numbered = new RegExp(`^${escapeRegExp(base)}(?:-\\d+)?$`);
    const worn = Array.from(el.classList).find((one) =>
      numbered.test(one) &&
      this.isAutomaticClass(one, el) &&
      document.querySelectorAll(`.${CSS.escape(one)}`).length === 1);
    if (worn) return { name: worn, reuse: true };
    const taken = (name: string): boolean =>
      this.classes.get(name) !== undefined ||
      this.rules.list().some((rule) => mentionsClass(rule.selector, name)) ||
      document.querySelector(`.${CSS.escape(name)}`) !== null ||
      selectorsMention(name);
    if (!taken(base)) return { name: base, reuse: false };
    for (let n = 2; n < 1000; n += 1) {
      const candidate = `${base}-${n}`;
      if (!taken(candidate)) return { name: candidate, reuse: false };
    }
    return { name: `${base}-${Date.now().toString(36)}`, reuse: false };
  }

  /**
   * Whether a class name is a class already: in the registry, named by a rule, or worn on the page.
   * Naming one on the cascade ladder's "new class" rung is picking that class, not making one.
   */
  isKnownClass(name: string): boolean {
    const typed = normalizeClassName(name);
    if (!typed) return false;
    return this.classes.get(typed) !== undefined ||
      this.rules.list().some((rule) => mentionsClass(rule.selector, typed)) ||
      document.querySelector(`.${CSS.escape(typed)}`) !== null;
  }
  /**
   * The class an `auto-class` destination writes: the name the user typed (normalised), else the
   * automatic one. A typed name is "reused" when it is a class already: its rule is then added to,
   * as naming an existing class anywhere else in the editor does.
   */
  #autoClassOf(dest: Extract<AddDestination, { kind: 'auto-class' }>): { name: string; reuse: boolean } {
    const typed = dest.name ? normalizeClassName(dest.name) : '';
    if (typed) return { name: typed, reuse: this.isKnownClass(typed) };
    return this.#autoClass(dest.element, this.#suffixFor(dest.media, dest.state));
  }

  /**
   * An automatic class on one element, with its declarations, as one command.
   *
   * With a media condition or a state it is a managed rule (`.card-tablet` in `@media …`), since a
   * reusable class models unconditional declarations only; with neither it is a reusable class.
   * The class attribute change rides in the same command, so one undo takes both.
   */
  #autoClassCommand(
    el: HTMLElement,
    name: string,
    state: string,
    media: string | null,
    declarations: Record<string, string>,
    label: string,
  ): Command | null {
    if (!media && !state) {
      const command = upsertClassCommand(this, name, declarations, el, true, { verb: 'Set' });
      return command ? { ...command, label } : null;
    }
    const rule = upsertRuleCommand(this, `.${CSS.escape(name)}${state}`, declarations, {
      media,
      verb: 'Set',
    });
    if (!rule) return null;
    if (el.classList.contains(name)) return { ...rule, label };
    const worn = setClassList(el, [...Array.from(el.classList), name]);
    return {
      label,
      record: worn.record,
      extraRecords: [rule.record, ...(rule.extraRecords ?? [])],
      apply: () => {
        worn.apply();
        rule.apply();
      },
      revert: () => {
        rule.revert();
        worn.revert();
      },
    };
  }

  /**
   * Run several engine writes as one undo entry.
   *
   * Each write still builds its own command, from the state the previous one left, so a batch on
   * one rule composes the way the same edits typed one by one would. They are applied as they are
   * built, then wound back, and committed as one command that replays them in order.
   */
  #asOneEntry(label: string, run: () => void): void {
    // Inside another batch, its writes are already that batch's: one more layer would end it early.
    if (this.#batching) {
      run();
      return;
    }
    this.#batching = true;
    try {
      this.#collectAsOne(label, run);
    } finally {
      this.#batching = false;
    }
  }

  #batching = false;

  /**
   * Several writes, to any elements, as one undo entry: the Grid card adds a parent's tracks and
   * places the item in them, and one undo takes both back.
   */
  asOneEntry(label: string, run: () => void): void {
    this.#asOneEntry(label, run);
  }

  #collectAsOne(label: string, run: () => void): void {
    const commands: Command[] = [];
    const history = this.history;
    const commit = (command: Command): boolean => {
      command.apply();
      commands.push(command);
      return true;
    };
    Object.defineProperty(history, 'commit', { value: commit, configurable: true, writable: true });
    try {
      run();
    } finally {
      Reflect.deleteProperty(history, 'commit');
    }
    if (!commands.length) return;
    for (const command of [...commands].reverse()) command.revert();
    if (commands.length === 1) {
      history.commit({ ...commands[0], label });
    } else {
      history.commit({
        label,
        record: commands[0].record,
        extraRecords: commands.flatMap((command, index) => [
          ...(index ? [command.record] : []),
          ...(command.extraRecords ?? []),
        ]),
        apply: () => {
          for (const command of commands) command.apply();
        },
        revert: () => {
          for (const command of [...commands].reverse()) command.revert();
        },
      });
    }
    this.#bumpRevision();
  }

  /* ---------------------------------------------------------------------- */
  /* Adding declarations, states and pseudo-elements                        */
  /* ---------------------------------------------------------------------- */

  /**
   * Add one declaration where an adder says, creating the rule when needed: one undo entry.
   *
   * A new `::before`/`::after` has no box until it has `content`, so its first other property is
   * written with `content: ""` (§15 M1) — unless the destination already declares something, or an
   * element the rule reaches already renders that pseudo-element from another rule, in which case
   * adding `content` would replace what it shows. Then only the property is written, and `hint`
   * says why there was no `content`.
   */
  addDeclaration(dest: AddDestination, property: string, value: string): { hint: string | null } {
    const name = property.trim();
    if (!name || !value.trim()) return { hint: null };
    const state = this.#stateOf(dest);
    const seed = this.#contentSeed(dest, state, name);
    const declarations: Record<string, string> =
      seed.write ? { content: '""', [name]: value } : { [name]: value };
    const label = `Add ${name}`;
    switch (dest.kind) {
      case 'target':
        if (seed.write) {
          this.#asOneEntry(label, () => {
            for (const [one, text] of Object.entries(declarations)) this.setDeclaration(dest.target, one, text);
          });
        } else {
          this.setDeclaration(dest.target, name, value);
        }
        break;
      case 'new-rule': {
        const command = upsertRuleCommand(this, dest.selector, declarations, {
          media: dest.media,
          verb: 'Add',
        });
        if (command) {
          this.history.commit({ ...command, label });
          this.#bumpRevision();
        }
        break;
      }
      case 'auto-class': {
        const { name: cls } = this.#autoClassOf(dest);
        const command = this.#autoClassCommand(dest.element, cls, dest.state, dest.media, declarations, label);
        if (command) {
          this.history.commit(command);
          this.#bumpRevision();
        }
        break;
      }
    }
    return { hint: seed.hint };
  }

  /**
   * Write one declaration where a row's cascade ladder says, as one undo entry.
   *
   * Only there: a value elsewhere (the element's inline one included) is left as it is, so what
   * the ladder's result line said ("hidden by inline") is what happens.
   *
   * Inline is written even when the value is the one that already applies. `overrideStyle` skips
   * that case, which is right for a field that just shows the winner, but here the place was
   * picked: writing a class's value inline was the point, and it was silently dropped.
   */
  writeDeclarationTo(dest: AddDestination, property: string, value: string): { hint: string | null } {
    /*
     * Out of flow in a class or a rule (a size picked, say), it keeps its place and its size there
     * too, in the same block and the same undo step, as an inline switch does in setStyle. Under a
     * phone size the position went into the element's phone class alone, and the element leapt to
     * its container's corner and spread to the window's width.
     */
    if (property === 'position' && !(dest.kind === 'target' && dest.target.kind === 'inline')) {
      const el = dest.kind === 'auto-class' ? dest.element : this.store.value.selected;
      const pin = el && this.#stylesAlone(dest, el) ? this.#pinOffsets(el, value) : null;
      if (el && pin) {
        // The batch adds the pins (see writeDeclarationsTo).
        this.writeDeclarationsTo([{ dest, property, value }], `Position ${labelFor(el)}`, el);
        return { hint: null };
      }
    }
    if (dest.kind === 'target' && dest.target.kind === 'inline') {
      const el = dest.target.element;
      if (!splitImportant(value).value) this.overrideStyle(property, value, el);
      else this.setStyle(property, this.#inlineText(el, property, value), el);
      return { hint: null };
    }
    if (dest.kind === 'target') {
      this.setDeclaration(dest.target, property, value);
      return { hint: null };
    }
    return { hint: this.addDeclaration(dest, property, value).hint };
  }

  /**
   * Several declarations, each where its own destination says, as one undo entry: a box-editor
   * batch, whose sides can be written in different places. Nothing elsewhere is taken away.
   */
  writeDeclarationsTo(
    given: ReadonlyArray<{ dest: AddDestination; property: string; value: string; remove?: boolean }>,
    label: string,
    el: HTMLElement,
  ): void {
    /*
     * A `position` taking the element out of flow brings its place and size, measured now, into
     * the same block (#pinOffsets), unless the batch already says them or the block styles other
     * elements too. Measured before anything in the batch is written.
     */
    const writes = [...given];
    for (const one of given) {
      if (one.property !== 'position' || one.remove || !this.#stylesAlone(one.dest, el)) continue;
      const pin = this.#pinOffsets(el, one.value);
      for (const [property, value] of Object.entries(pin ?? {})) {
        if (!writes.some((other) => other.property === property)) writes.push({ dest: one.dest, property, value });
      }
    }
    const inline = writes.filter((one) => one.dest.kind === 'target' && one.dest.target.kind === 'inline');
    const others = writes.filter((one) => !inline.includes(one));
    this.#asOneEntry(label, () => {
      if (inline.length) {
        this.overrideStyles(Object.fromEntries(inline.map((one) => [one.property, one.value])), label, el);
      }
      for (const one of others) {
        /*
         * An empty value is skipped, so a cleared box side in a rule does not take a shared rule's
         * declaration away unasked; `remove` says the removal is the point (a longhand folded into
         * the shorthand the Border editor writes beside it in the same block).
         */
        if (one.remove && one.dest.kind === 'target' && !splitImportant(one.value).value) {
          this.removeDeclaration(one.dest.target, one.property);
          continue;
        }
        if (!splitImportant(one.value).value) continue;
        if (one.dest.kind === 'target') this.setDeclaration(one.dest.target, one.property, one.value);
        else this.addDeclaration(one.dest, one.property, one.value);
      }
    });
  }

  /** An automatic class's suffix: its size, else `media`, else its state, else `own`. */
  #suffixFor(media: string | null, state: string): string {
    if (media) {
      return slotForMedia(media, slotsWith(this.settings.value.viewportSizes))?.key ?? 'media';
    }
    const bare = state.replace(/^:+/, '').replace(/[^\w-]+/g, '-').replace(/-+$/, '');
    return bare || 'own';
  }

  /** The state or pseudo-element a destination writes into. */
  #stateOf(dest: AddDestination): string {
    switch (dest.kind) {
      case 'new-rule':
        return peelPseudos(dest.selector).pseudo;
      case 'auto-class':
        return dest.state;
      case 'target': {
        const target = dest.target;
        if (target.kind === 'live') return peelPseudos(target.rule.selectorText).pseudo;
        if (target.kind === 'block') return peelPseudos(leanBlockSelector(target.rule.selectorText)).pseudo;
        if (target.kind === 'design-rule') return peelPseudos(this.rules.get(target.key)?.selector ?? '').pseudo;
        return '';
      }
    }
  }

  /** Whether `content: ""` goes in with this first property (§15 M1), and the hint when it does not. */
  #contentSeed(dest: AddDestination, state: string, property: string): { write: boolean; hint: string | null } {
    const none = { write: false, hint: null };
    if (!needsGeneratedContent(state) || property.toLowerCase() === 'content') return none;
    // An existing rule's declarations are never added to behind the author's back.
    if (this.#destinationDeclares(dest, state)) return none;
    const reached =
      dest.kind === 'auto-class'
        ? [dest.element]
        : (() => {
          const base = dest.kind === 'new-rule'
            ? peelPseudos(dest.selector).base
            : dest.target.kind === 'live'
              ? peelPseudos(dest.target.rule.selectorText).base
              : dest.target.kind === 'design-rule'
                ? peelPseudos(this.rules.get(dest.target.key)?.selector ?? '').base
                : '';
          try {
            return base.trim() ? Array.from(document.querySelectorAll<HTMLElement>(base)) : [];
          } catch {
            return [];
          }
        })();
    const renders = (el: HTMLElement): boolean => {
      const content = getComputedStyle(el, state).content;
      return content !== 'none' && content !== 'normal';
    };
    const renderer = reached.find(renders);
    if (!renderer) return { write: true, hint: null };
    const selected = dest.kind === 'auto-class' ? dest.element : this.store.value.selected;
    const winner = selected === renderer
      ? this.elementModel(renderer).cascade('content', { width: null, state }).applying[0]
      : undefined;
    return {
      write: false,
      hint: `Not adding content: this element already has a ${state}${winner ? ` from ${contributionLabel(winner)}` : ''}.`,
    };
  }

  /** Whether the rule a destination writes into already has a non-empty declaration. */
  #destinationDeclares(dest: AddDestination, state: string): boolean {
    const nonEmpty = (record: Record<string, string> | undefined): boolean =>
      Object.values(record ?? {}).some((value) => value.trim());
    switch (dest.kind) {
      case 'new-rule':
        return nonEmpty(this.rules.get(designRuleKey(dest.selector, dest.media))?.declarations);
      case 'auto-class': {
        const { name, reuse } = this.#autoClassOf({ ...dest, state });
        return reuse && nonEmpty(this.rules.get(designRuleKey(`.${CSS.escape(name)}${state}`, dest.media))?.declarations);
      }
      case 'target': {
        const target = dest.target;
        if (target.kind === 'live' || target.kind === 'block') return ruleDeclarations(target.rule).some((one) => one.value.trim());
        if (target.kind === 'design-rule') return nonEmpty(this.rules.get(target.key)?.declarations);
        if (target.kind === 'class') return nonEmpty(this.classes.get(target.name)?.declarations);
        return true;
      }
    }
  }

  /**
   * Resolve "add this state or pseudo-element to the family at this size". Never writes anything.
   *
   * An empty rule never reaches the page (the registry drops it), and a seed declaration would
   * change the page before the user asked for anything visible (§1.4), so a new block is pending
   * UI state until its first property. An existing non-empty rule is opened instead; an emptied one
   * is reused, so the first property lands in it rather than in a duplicate selector.
   */
  addStateRule(
    family: string,
    state: string,
    /** The size, by its media; a strip's other media query has no preset slot, only this. */
    slot: Pick<SizeSlot, 'media'> | null,
  ):
    | { kind: 'existing'; target: WriteTarget }
    | { kind: 'pending'; dest: AddDestination }
    | { kind: 'refused'; message: string } {
    const typed = state.trim();
    const bare = typed.replace(/^:+/, '');
    const known = EDITABLE_STATES.find((one) =>
      one.name === typed || one.name === `:${bare}` || one.name === `::${bare}`);
    if (!bare || !known) {
      return { kind: 'refused', message: `${typed || 'That'} is not a state or pseudo-element the editor knows.` };
    }
    const selector = `${family}${known.name}`;
    const media = slot?.media ?? null;
    const page = findPageRule(selector, media);
    if (page) {
      return ruleDeclarations(page).some((one) => one.value.trim())
        ? { kind: 'existing', target: targetFor(page) }
        : { kind: 'pending', dest: { kind: 'target', target: { kind: 'live', rule: page } } };
    }
    const key = designRuleKey(selector, media);
    const managed = this.rules.get(key);
    if (managed) {
      return Object.values(managed.declarations).some((value) => value.trim())
        ? { kind: 'existing', target: { kind: 'design-rule', key } }
        : { kind: 'pending', dest: { kind: 'target', target: { kind: 'design-rule', key } } };
    }
    return { kind: 'pending', dest: { kind: 'new-rule', selector, media } };
  }

  /**
   * Remove several rules as one undo entry: what a condition taken off the bar had written under
   * it. A managed rule is deleted, a page rule emptied, a read-only one left alone.
   */
  removeRules(targets: readonly WriteTarget[], label: string): void {
    this.#asOneEntry(label, () => {
      for (const target of targets) {
        if (target.kind === 'design-rule') this.removeDesignRule(target.key);
        else if (target.kind === 'class') this.removeClass(target.name);
        else if (target.kind === 'live') {
          for (const one of ruleDeclarations(target.rule)) this.setRuleDeclaration(target.rule, one.property, '');
        } else if (target.kind === 'block') {
          for (const one of ruleDeclarations(target.rule)) this.setBlockRuleDeclaration(target, one.property, '');
        }
      }
    });
  }
  /**
   * Remove a state or pseudo-element block: a managed rule is deleted, a page rule is emptied.
   *
   * Emptied rather than deleted, because nothing can take a rule out of a file: the save patches
   * declarations, never rules. One undo entry either way.
   */
  removeRule(target: WriteTarget): void {
    switch (target.kind) {
      case 'design-rule':
        this.removeDesignRule(target.key);
        return;
      case 'live': {
        const rule = target.rule;
        const declarations = ruleDeclarations(rule);
        if (!declarations.length) return;
        this.#asOneEntry(`Remove the declarations of ${rule.selectorText}`, () => {
          for (const one of declarations) this.setRuleDeclaration(rule, one.property, '');
        });
        return;
      }
      case 'class':
        this.removeClass(target.name);
        return;
      case 'block': {
        const declarations = ruleDeclarations(target.rule);
        if (!declarations.length) return;
        this.#asOneEntry(`Remove the declarations of ${leanBlockSelector(target.rule.selectorText)}`, () => {
          for (const one of declarations) this.setBlockRuleDeclaration(target, one.property, '');
        });
        return;
      }
      case 'readonly':
        this.notify(target.reason, 'info');
        return;
      case 'inline':
    }
  }

  /**
   * Read each linked stylesheet's own text into the session cache, in the background.
   *
   * Without it, a rule in a `.css` file is the one kind the editor has to describe from the CSSOM,
   * and the CSSOM answers in its own words: an authored `#222` becomes `rgb(34, 34, 34)`, and a
   * `padding` with a `padding-left` after it becomes one merged declaration. A rule in a `<style>`
   * block never had that problem, because its text is right there in the document — so which file
   * a project happened to put its CSS in decided how faithfully the editor could show it.
   *
   * The text was already reachable; nothing but the CSS panel had ever gone and got it, so fidelity
   * arrived only if the user happened to open that panel. Doing it on mount makes the two kinds of
   * stylesheet behave the same.
   *
   * Fire and forget, and deliberately not awaited by `start`. Every reader falls back to the CSSOM
   * while this is in flight and simply gets better answers once it lands, so there is nothing to
   * sequence and no reason to delay the editor becoming usable. The sheets were fetched by the page
   * itself moments ago, so this is a cache read in all but name.
   */
  async #cacheStylesheetTexts(): Promise<void> {
    for (const source of collectStyleSources(this.project)) {
      // A `<style>` needs no help: `readStyleSource` reads its `textContent` directly. What is
      // wanted here is the sheets that have a file behind them.
      if (!source.href || source.readOnly) continue;
      try {
        const text = await fetchStyleSource(source, this.project);
        if (text) rememberStyleText(source.id, text);
      } catch {
        // A sheet that cannot be read stays described by the CSSOM, which is the status quo.
      }
    }
  }

  /**
   * What a rule declares for one property, as the file spells it.
   *
   * Used wherever a rule's current value is captured — the value a preview restores, the `before` a
   * change record carries, the value an undo writes back. All three used to come from
   * `rule.style.getPropertyValue`, which answers in the CSSOM's own words: an authored `#222` comes
   * back `rgb(34, 34, 34)`. That is only a display nuisance until the value is captured, at which
   * point it becomes what gets written — so touching a declaration was enough to rewrite its
   * notation in the file, and reverting an edit did not put back what was there.
   *
   * The text is read, not the rule, so a preview in flight cannot contaminate the answer: the CSSOM
   * has been painted and the file has not, which is exactly the distinction `before` is asking
   * about.
   *
   * The last declaration of the property wins, because that is the one in effect. Falls back to the
   * CSSOM when there is no text to read, and to the empty string when the property is simply not
   * declared — which is how the callers already spell "this is new".
   */
  #authoredRuleValue(rule: CSSStyleRule, property: string): string {
    const authored = valueOf(ruleDeclarations(rule), property);
    if (authored !== null) return authored;
    /*
     * Not declared under this name, but the CSSOM may still answer — a `padding-left` covered by a
     * `padding` shorthand reads back `8px` from the rule while appearing nowhere in the file. That
     * is the right value for a preview to restore, so the fallback stands rather than empty.
     */
    return rule.style.getPropertyValue(property);
  }

  /**
   * Re-read the registries after a declaration is written straight into a rule.
   *
   * A declaration edited in its own stylesheet is applied by mutating the CSSOM, which no registry
   * can observe — so without this the page rendered the new value while the panel went on showing
   * the old one, and undo left them disagreeing the other way round.
   *
   * Three registries can be displaying the declaration that just changed, and they are told in two
   * different ways on purpose. Tokens are rescanned because a custom property can be declared in
   * several places and which one wins is a question only a rescan answers; it is the same read that
   * established the value in the first place, so the two cannot drift. Classes and rules are handed
   * the new value directly, because the rule that changed is the one they read it from — and a full
   * rescan of every sheet on every keystroke is work a page linking a utility framework would feel.
   *
   * Both registries are told regardless of which one owns the selector. Each ignores a selector it
   * does not hold as the file's, and the alternative — working out here which registry claims a
   * selector — would be a third copy of a rule those two already share.
   */
  #resyncRegistries(rule: CSSStyleRule, property: string): void {
    // A live CSSOM write fires no mutation: a viewport preview restating units reads the rule again.
    noteRuleEdited(rule);
    if (property.startsWith('--')) {
      this.tokens.scanDocument();
      /*
       * A token whose last declaration has just gone is no longer a token of this page.
       *
       * The rescan above only adopts what it finds; it has no way to notice a disappearance. So
       * deleting the declaration left the row in the panel showing a value nothing declares any
       * more, and the next rescan kept putting it back.
       *
       * Asked after the rescan, because that is what rebuilds the answer: a token declared in two
       * rules still has one, and removing one of them must not drop it. And asked only of the
       * page's own tokens — one the editor authored lives in the registry and has no declaration
       * to lose.
       */
      const name = property.slice(2);
      if (this.tokens.get(name)?.origin === 'stylesheet' && !this.tokens.originRule(name)) {
        this.tokens.remove(name);
      }
    }
    /*
     * By rule identity, per registry, matching what each one scans (M1). The class registry merges
     * every rule for a class, media variants included, so it is handed the rule object and rebuilds
     * from its members; a rule it never saw means a rescan. The rule registry scans top level only,
     * so a rule inside `@media` or any other at-rule has no record there to note, and noting it by
     * selector would have replaced `section p` with its phone variant.
     */
    if (!this.classes.noteStylesheetRule(rule)) this.classes.scanDocument();
    if (rule.parentRule === null) {
      // The rule's own list, which is the authoritative account of both the values and their order.
      this.rules.noteStylesheetDeclarations(rule.selectorText, ruleDeclarations(rule));
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Extraction                                                             */
  /* ---------------------------------------------------------------------- */

  /** Open the extract-to-class dialog for the selected element. */
  beginClassExtraction(el = this.store.value.selected): void {
    if (!el) return;
    const inline = inlineDeclarations(el);
    const declarations = Object.keys(inline).length ? inline : this.tokens.tokenDeclarationsOf(el);
    if (!Object.keys(declarations).length) {
      this.notify('There are no declarations on this element to turn into a class.', 'error');
      return;
    }
    this.store.patch({
      extraction: {
        mode: 'class',
        element: el,
        name: suggestClassName(declarations),
        declarations,
        include: Object.fromEntries(Object.keys(declarations).map((key) => [key, true])),
        // Only meaningful when the values came from the style attribute; token
        // declarations inherited from a rule are not ours to remove.
        stripInline: Object.keys(inline).length > 0,
        collision: 'merge',
        error: '',
      },
    });
  }

  /** Open the block dialog on an element, pre-filled from what is on the page. */
  beginBlockExtraction(el = this.store.value.selected): void {
    if (!el) return;
    this.store.patch({
      extraction: {
        ...emptyBlockDraft(),
        element: el,
        name: suggestBlockName(el),
        kind: el.children.length > 0 ? 'container' : 'component',
        category: 'Extracted',
        description: `Captured from ${labelFor(el)}.`,
        html: formatHTML(cleanMarkup(el)),
        // Ship the classes the element relies on, so the block still looks right
        // in a project that does not have them yet.
        css: this.#cssForSubtrees([el]),
      },
    });
  }

  /**
   * Open the block dialog on several elements, captured as one block (FR-7, DP-9).
   *
   * Always a component and never linked: the instance model is one element per instance, and
   * drift compares a single root, so a group has no element that could be "the" instance. The
   * description says so, because the single capture does link and the user would expect it.
   */
  beginGroupBlockExtraction(arg?: readonly HTMLElement[]): void {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    if (members.length === 0) return;
    if (members.length === 1) {
      this.beginBlockExtraction(members[0]);
      return;
    }
    const roots = outermost(members);
    if (roots.length === 1) {
      this.beginBlockExtraction(roots[0]);
      return;
    }
    const verdict = saveBlockEligibility(roots);
    if (!verdict.ok) {
      this.notify(verdict.reason, 'info');
      return;
    }
    this.endTextEdit(true);
    this.cancelPreview();
    this.setQuickMenu(false);
    this.store.patch({
      extraction: {
        ...emptyBlockDraft(),
        element: null,
        group: roots,
        name: suggestBlockName(roots[0]),
        kind: 'component',
        category: 'Extracted',
        description: `Captured from ${roots.length} elements: ${roots.map((el) => labelFor(el)).join(', ')}. Not linked to them: a block made of several elements does not track its copies.`,
        html: roots.map((el) => formatHTML(cleanMarkup(el))).join('\n'),
        css: this.#cssForSubtrees(roots),
      },
    });
  }

  /**
   * Open the block dialog empty, for a block written rather than captured.
   *
   * `seed` is whatever the user was searching for when they gave up and decided to
   * build it, which is the best available guess at the name.
   *
   * `insertAt` is the `+` position when the draft comes from the insert picker: saving then
   * inserts the new block there. Like `beginHtmlPaste`, it closes the picker, because the picker
   * re-focuses its search box while `insertAnchor` is set and would steal focus from the dialog.
   */
  beginBlockDraft(seed = '', kind: BlockKind = 'component', insertAt: InsertAnchor | null = null): void {
    if (insertAt) {
      this.endTextEdit(true);
      this.store.patch({
        extraction: { ...emptyBlockDraft(), name: seed.trim(), kind, insertAt },
        insertAnchor: null,
        quickMenuOpen: false,
      });
      return;
    }
    this.store.patch({
      extraction: { ...emptyBlockDraft(), name: seed.trim(), kind },
    });
  }

  /** Open the block dialog on a block already in the library. */
  beginBlockEdit(id: string): void {
    const block = this.library.get(id);
    if (!block) return;
    this.store.patch({
      extraction: {
        ...emptyBlockDraft(),
        id: block.id,
        name: block.name,
        kind: block.kind,
        category: block.category ?? '',
        description: block.description ?? '',
        html: block.html,
        css: block.css ?? '',
        globalClasses: {},
      },
    });
  }

  /**
   * Change the open extraction. Any edit clears the last error, except an edit that *is* an error.
   *
   * The error used to be cleared unconditionally — after the patch was spread — so every message
   * the dialog was asked to show was erased in the same write. Save looked like it did nothing.
   */
  updateExtraction(patch: Partial<ClassExtraction> & Partial<BlockExtraction>): void {
    const current = this.store.value.extraction;
    if (!current) return;
    this.store.patch({ extraction: { ...current, ...patch, error: patch.error ?? '' } as Extraction });
  }

  cancelExtraction(): void {
    this.store.patch({ extraction: null });
  }

  /* ---------------------------------------------------------------------- */
  /* One class or rule, on its own                                          */
  /* ---------------------------------------------------------------------- */

  /**
   * Open one class or rule in its own dialog.
   *
   * Refuses a name the registry does not hold rather than opening an editor for nothing.
   * The callers create first and open second, so an empty dialog here would mean the
   * create had silently failed — and a dialog is a poor place to find that out.
   */
  openStyleEditor(kind: StyleEdit['kind'], name: string, created = false): void {
    const key = String(name ?? '').trim();
    if (!key) return;
    const exists = kind === 'class' ? this.classes.get(key) : this.rules.get(key);
    if (!exists) return;
    this.endTextEdit(true);
    this.store.patch({ styleEdit: { kind, name: key, created } });
  }

  /** Point an open dialog at a different name, for a rule that has just been retargeted. */
  retargetStyleEditor(name: string): void {
    const open = this.store.value.styleEdit;
    if (!open) return;
    this.store.patch({ styleEdit: { ...open, name } });
  }

  closeStyleEditor(): void {
    if (!this.store.value.styleEdit) return;
    /*
     * Any in-flight preview is given up on the way out.
     *
     * A value field previews as it is typed and commits on focus-out, and taking the
     * dialog away with the caret still in one removes the field without either
     * happening — leaving the preview painted into the registry with nothing left that
     * knows how to take it back.
     */
    this.cancelPreview();
    this.store.patch({ styleEdit: null });
  }

  /* ---------------------------------------------------------------------- */
  /* Asking first                                                           */
  /* ---------------------------------------------------------------------- */

  /**
   * Hold an action until the user says yes.
   *
   * The callback is kept rather than the arguments, so the caller states its intent once and
   * this has no opinion about what is being confirmed. A second request replaces the first:
   * two questions at once is a stack of modals, and the answer to the buried one would be
   * given blind.
   */
  askToConfirm(request: ConfirmRequest): void {
    this.endTextEdit(true);
    this.store.patch({ confirm: request });
  }

  /**
   * Answer yes. Clears the question first, so the action runs against a settled UI.
   */
  resolveConfirm(): void {
    const pending = this.store.value.confirm;
    if (!pending) return;
    this.store.patch({ confirm: null });
    pending.run();
  }

  /**
   * Answer no.
   *
   * Tells the caller, which the original callers had no need of: a confirmation in front of a
   * destructive action has nothing to do on refusal, while a question asked in the middle of
   * something has something waiting on the answer either way.
   */
  cancelConfirm(): void {
    const pending = this.store.value.confirm;
    if (!pending) return;
    this.store.patch({ confirm: null });
    pending.onDismiss?.();
  }

  /* ---------------------------------------------------------------------- */
  /* Editing with words                                                     */
  /* ---------------------------------------------------------------------- */

  /**
   * Run one AI edit against an element, from a stream of operations.
   *
   * The engine's part of the feature is small on purpose: it supplies the three things only it
   * can — the undo stack, a redraw, and a way to ask the user something — and `AiAgent` does the
   * rest. Everything about *what* may happen lives in the broker, and everything about how a run
   * behaves lives in the session.
   *
   * Takes already-parsed operations rather than a prompt, so the transport is somebody else's
   * problem and a test can script an exact sequence. See `AiAgent.run`.
   */
  /**
   * Edit the selected element from a sentence.
   *
   * The whole feature, from the outside. Builds the context, asks the active provider, and hands
   * the reply to the run — which applies what the broker permits and leaves one entry on the undo
   * stack.
   *
   * Refuses early and says why rather than starting a run that cannot finish. "Add a provider
   * first" and "that provider needs a key" are both fixable in one click from here, and finding
   * out after watching a spinner is the version of this that feels broken.
   */
  async promptAi(
    prompt: string,
    /**
     * What to edit: one element, or several. Defaults to the selection, so a multi-selection gets
     * the request once per member, as one run and one undo step. See `AiAgent.runEach`.
     */
    target: HTMLElement | readonly HTMLElement[] | null = this.store.value.selection.length > 1
      ? this.store.value.selection
      : this.store.value.selected,
  ): Promise<RunOutcome | null> {
    const asked = prompt.trim();
    if (!asked) return null;
    const members = target instanceof HTMLElement ? [target] : target ? [...target] : [];
    const editable = members.filter((one) => isMutable(one));
    const el = editable[0] ?? null;
    if (!isMutable(el)) {
      this.notify('Select an element first.', 'info');
      return null;
    }
    const set = this.ai.active;
    if (!set) {
      this.notify('Connect a model first, in Settings.', 'info');
      return null;
    }
    if (set.transport === 'in-page' && !keyVault.ready(set)) {
      this.notify(`${set.label} needs an API key. Add one in Settings.`, 'error');
      return null;
    }

    const controller = new AbortController();
    this.#aiAbort = controller;
    /*
     * One scope, read once, used for both halves of the request.
     *
     * It decides what goes in the style block, and the broker holds the reply to it. The same
     * object, so what the model was shown and what it may change cannot disagree.
     */
    const scope = this.store.value.aiContextScope;
    /*
     * The code each element is sent, kept so its reply can be compared with it. Built when the
     * run reaches the element: in a group, an earlier member's change can be part of what a later
     * one is shown (a shared class).
     */
    const requests = new Map<HTMLElement, AiCodeRequest>();
    const transport = this.options.aiTransport ?? this.#aiTransport();
    const custom = Boolean(this.options.aiTransport);
    /*
     * Each request, recorded as it is made: the messages come from the function the transport
     * builds its body with, so what is shown is what was sent. In a group, a member is recorded
     * when the run reaches it, so the list grows as the run goes.
     */
    const send = (one: HTMLElement): AsyncIterable<string> => {
      // The value being dragged in a field is paint, not state: the model is shown what is declared.
      const preview = this.previewTarget?.el === one ? this.previewTarget : null;
      const request = buildAiCode(one, scope, preview, collectDefinitions(one, { tokens: this.tokens, keyframes: this.keyframes }));
      requests.set(one, request);
      const context = renderAiCodeContext(request);
      this.store.patch({
        aiRequests: [
          ...this.store.value.aiRequests,
          {
            target: labelFor(one),
            provider: set.label,
            model: set.model,
            ...requestMessages(set, asked, context),
            custom,
          },
        ],
      });
      return transport({ set, prompt: asked, context, signal: controller.signal });
    };
    // Cleared before the run rather than after: the previous run's account of itself is not an
    // account of this one, and leaving it up while the new one streams reads as its result.
    this.store.patch({ aiBusy: true, aiOutcome: null, aiRequests: [], aiReview: [] });
    const review: AiReviewItem[] = [];
    // The elements the run is about, which is the session its account belongs to.
    const runKey = this.#aiSessionKey(editable);
    try {
      const outcome = await this.#runAiEach(editable, asked, send, (one, reply) => {
        const request = requests.get(one);
        if (!request) throw new Error('The request for this element was lost, so nothing was changed.');
        const usage = this.tokens.usage();
        const { verdicts, styles, definitions } = planAiReply(request, reply, scope, (name) => {
          const token = this.tokens.get(name);
          return token ? { value: token.value, reach: usage.get(name) ?? 0 } : null;
        });
        return [
          ...this.#annotateWhere(verdicts, one),
          ...this.#routeAiStyles(one, styles, scope, review),
          ...this.#routeAiDefinitions(one, definitions, review),
        ];
      });
      if (outcome && review.length) {
        outcome.warnings.push(
          `${review.length} change${review.length === 1 ? '' : 's'} would reach elements besides this one, so ${review.length === 1 ? 'it waits' : 'they wait'} below for your review.`,
        );
      }
      /*
       * Where the account goes: the menu, when it is still showing this run's selection; otherwise
       * that selection's kept session, so reopening the menu there shows how the run ended.
       */
      if (this.store.value.aiMenuOpen && this.#aiSessionKey() === runKey) {
        this.store.patch({ aiOutcome: outcome, aiReview: review });
      } else {
        const kept = this.#aiSessions.get(runKey);
        this.#aiSessions.set(runKey, {
          aiDraft: kept?.aiDraft ?? asked,
          aiRequests: kept?.aiRequests ?? this.store.value.aiRequests,
          aiOutcome: outcome,
          aiReview: review,
        });
      }
      if (outcome) this.#announceAiOutcome(outcome);
      return outcome;
    } finally {
      this.#aiAbort = null;
      this.store.patch({ aiBusy: false });
    }
  }

  /**
   * Say what the run did, somewhere it can actually be seen.
   *
   * The transcript in the popover is the full account and stays the full account. The problem it
   * has is placement: it renders inside the popover's scroll area, below the prompt box and the
   * chips, so on anything but a short reply the model's closing sentence — the one line that says
   * what it thinks it did — sits below the fold of a 460px panel and is missed entirely.
   *
   * So the summary is also announced. The heading counts what landed, because that is the fact the
   * summary tends not to state; and Undo rides along, because the whole run is one step and the
   * moment somebody wants that step back is the moment they read what it was.
   */
  #announceAiOutcome(outcome: RunOutcome): void {
    const applied = outcome.applied;
    const failed = Boolean(outcome.failure);
    this.announce({
      // The glyph says who is talking, which the tone's own tick would not.
      icon: 'sparkle',
      tone: failed ? 'error' : applied ? 'success' : 'info',
      title: failed
        ? 'The AI could not finish'
        : outcome.aborted
          ? applied
            ? `Stopped after ${applied} change${applied === 1 ? '' : 's'}`
            : 'Stopped before anything changed'
          : applied
            ? `${applied} change${applied === 1 ? '' : 's'} applied`
            : 'Nothing was changed',
      message: outcome.summary,
      ...(applied
        ? {
          action: {
            label: `Undo ${applied === 1 ? 'it' : 'all'}`,
            run: () => this.undo(),
          },
        }
        : {}),
    });
  }

  /**
   * Open or close the AI menu on the selection: one element, or every member of a group.
   *
   * Closing clears the transcript, which is the whole reason this is a method rather than a
   * `patch` from the component: the account of the last run is only meaningful beside the
   * element it changed, so putting the menu away is also the moment to forget it.
   *
   * `anchor` is the member it opens beside, when it was opened from that member's thumb menu.
   */
  setAiMenu(open: boolean, anchor?: HTMLElement): void {
    if (open && !this.store.value.selected) {
      this.notify('Select an element first.', 'info');
      return;
    }
    this.endTextEdit(true);
    /*
     * Closing keeps the session — the draft, the transcript, what was sent and what waits for
     * review — with the selection it was about, and opening on that selection brings it back.
     * Closing used to forget all of it, so a click away lost a run's account and its review.
     */
    if (!open) this.#stashAiSession();
    const restored = open && !this.store.value.aiMenuOpen ? this.#aiSessions.get(this.#aiSessionKey()) : undefined;
    this.store.patch({
      aiMenuOpen: open,
      aiMenuAnchor: open ? (anchor ?? null) : null,
      quickMenuOpen: false,
      ...(open ? (restored ? { ...restored } : {}) : { ...EMPTY_AI_SESSION, aiSettingsOpen: false }),
    });
  }

  /** What the AI menu holds for the current selection, kept per selection while the page is open. */
  readonly #aiSessions = new Map<string, AiSession>();

  /** The selection a session is about: its members, by their stable keys. */
  #aiSessionKey(members: readonly HTMLElement[] = this.store.value.selection): string {
    return members.map((one) => elementKey(one)).join('|');
  }

  /** Keep the current session under its selection, the most recent last; at most 30 are kept. */
  #stashAiSession(key = this.#aiSessionKey()): void {
    // Only an open menu holds the live session; a closed one's is already kept.
    if (!key || !this.store.value.aiMenuOpen) return;
    const s = this.store.value;
    const session: AiSession = { aiDraft: s.aiDraft, aiOutcome: s.aiOutcome, aiRequests: s.aiRequests, aiReview: s.aiReview };
    this.#aiSessions.delete(key);
    if (!session.aiDraft && !session.aiOutcome && !session.aiRequests.length && !session.aiReview.length) return;
    this.#aiSessions.set(key, session);
    while (this.#aiSessions.size > 30) this.#aiSessions.delete(this.#aiSessions.keys().next().value!);
  }

  /** Type into the AI menu's box. */
  setAiDraft(text: string): void {
    if (text !== this.store.value.aiDraft) this.store.patch({ aiDraft: text });
  }

  /**
   * Open or close Settings, on a given page.
   *
   * The page defaults to the AI providers because that is what every opener but the toolbar
   * means by it — the AI menu's "Set up a model", "Add one" and gear all ask about providers.
   */
  setAiSettings(open: boolean, category: SettingsCategory = 'ai'): void {
    this.store.patch(open ? { aiSettingsOpen: true, settingsCategory: category } : { aiSettingsOpen: false });
  }

  /** Switch the page Settings is showing, without closing or reopening it. */
  setSettingsCategory(category: SettingsCategory): void {
    this.store.patch({ settingsCategory: category });
  }

  /**
   * Widen or narrow what the next request describes.
   *
   * Deliberately not merged with `ai.widen`, which grants a *permission*. This changes what the
   * model is shown; that changes what it may change. Wiring one control to both would mean asking
   * for the parent's layout in order to reason about spacing also granted the right to restyle it.
   */
  setAiContextScope(scope: keyof AiContextScope, on: boolean): void {
    const current = this.store.value.aiContextScope;
    if (current[scope] === on) return;
    const next = { ...current, [scope]: on };
    this.store.patch({ aiContextScope: next });
    // Kept for the tab, so a reload does not quietly reset what the next request may change.
    this.ai.rememberScope(next);
  }

  /** In-flight request, so Stop can cancel the network as well as the run. */
  #aiAbort: AbortController | null = null;

  /**
   * Stop the run and the request behind it.
   *
   * Both halves matter. Stopping the run keeps what has landed and commits it; aborting the
   * fetch is what stops the tokens being billed for a reply nobody will read.
   */
  stopAi(): void {
    this.ai.abort();
    this.#aiAbort?.abort();
  }

  /**
   * The default transport, told where the proxy lives when a dev server is attached.
   *
   * Built per call rather than cached because the project can be connected and disconnected
   * mid-session, and a transport holding a stale endpoint would send a prompt to a server that
   * has gone away.
   */
  #aiTransport(): AiTransport {
    const project = this.#project;
    const proxy = project?.aiEndpoint?.() ?? null;
    return createTransport(proxy);
  }

  async runAiOperations(
    operations: AsyncIterable<unknown>,
    prompt: string,
    el = this.store.value.selected,
    /**
     * What this run may see and change.
     *
     * Defaults to what the popover currently says, which is what `promptAi` passes. A caller
     * feeding operations in directly can name its own, which is how the boundary is driven in a
     * fixture without a provider or a network.
     */
    scope: AiContextScope = this.store.value.aiContextScope,
  ): Promise<RunOutcome | null> {
    if (!isMutable(el)) {
      this.notify('Select an element first.', 'info');
      return null;
    }
    // A caret sitting in the element while its markup is rewritten is a caret in a node that
    // stops existing, so the edit is closed first — the same reason every dialog does it.
    this.endTextEdit(true);
    const outcome = await this.ai.run({
      element: el,
      prompt,
      operations,
      scope,
      host: {
        classes: this.classes,
        rules: this.rules,
        history: this.history,
        changed: () => this.#bumpRevision(),
      },
    });
    return outcome;
  }

  /**
   * The reply's style changes, placed as the Styles panel places them (`route.ts`): those reaching
   * this element alone become edits of the run, and those that would reach a shared place go to
   * `review`, unwritten.
   */
  #routeAiStyles(
    element: HTMLElement,
    styles: readonly AiStyleChange[],
    scope: AiContextScope,
    review: AiReviewItem[],
  ): BrokerVerdict[] {
    const model = this.elementModel(element);
    const out: BrokerVerdict[] = [];
    for (const change of styles) {
      const { picked } = aiPlaces(model, element, change, scope, this.#placeOptions);
      if (!picked) {
        out.push({
          ok: false,
          reason: change.value
            ? `${change.property}: nothing this request may write to can hold it, so it was not set.`
            : `${change.property} was not removed: the place it was in cannot be edited here.`,
        });
        continue;
      }
      if (picked.reach > 1) {
        review.push({ kind: 'style', id: `ai-style-${(this.#reviewSeq += 1)}`, element, change });
        continue;
      }
      out.push(planStyleWrite(picked.dest, change.property, change.value, placeName(picked), 'element', picked.reach, this.placeWhere(picked)));
    }
    return out;
  }

  #reviewSeq = 0;

  /**
   * Where a value at `place` is written, for the transcript and the review: the file, then the
   * existing rule it goes into or the new one it makes. The same words the save dialog uses for a
   * file: the page's own `<style>`, a stylesheet by name, or the design system's destination.
   */
  placeWhere(place: Place): string {
    if (place.key === 'inline') return 'this page · style attribute';
    const target = place.target;
    if (target?.kind === 'live') return `${this.#ruleFile(target.rule)} · existing rule ${placeName(place)}`;
    const fresh = !target || place.dest.kind !== 'target';
    return `${this.#designSystemFile()} · ${fresh ? 'new rule' : 'existing rule'} ${placeName(place)}`;
  }

  /** Say where each markup and rule edit read off a reply is written, as the style writes do. */
  #annotateWhere(verdicts: BrokerVerdict[], element: HTMLElement): BrokerVerdict[] {
    for (const verdict of verdicts) {
      if (!verdict.ok || verdict.plan.where) continue;
      const op = verdict.plan.op;
      if (op.op === 'setText' || op.op === 'setAttributes' || op.op === 'setClasses') {
        verdict.plan.where = `this page · markup of ${labelFor(element)}`;
      } else if (op.op === 'upsertClass') {
        verdict.plan.where = `${this.#designSystemFile()} · ${this.classes.get(op.name) ? 'existing' : 'new'} rule .${op.name}`;
      } else if (op.op === 'upsertRule') {
        const where = op.media ? `${op.selector} at @media ${op.media}` : op.selector;
        verdict.plan.where = verdict.plan.liveRule
          ? `${this.#ruleFile(verdict.plan.liveRule)} · existing rule ${where}`
          : `${this.#designSystemFile()} · ${this.rules.get(designRuleKey(op.selector, op.media ?? null)) ? 'existing' : 'new'} rule ${where}`;
      }
    }
    return verdicts;
  }

  /** The file a page rule is in: a stylesheet by name, or this page's own `<style>`. */
  #ruleFile(rule: CSSRule): string {
    const at = describeRule(rule);
    if (!at) return 'a stylesheet';
    return at.writeTo === DOCUMENT_TARGET ? `this page, ${at.label}` : at.label;
  }

  /** Where the editor's own classes, rules, tokens and keyframes are saved. */
  #designSystemFile(): string {
    const target = this.designSystemTarget;
    if (target === DOCUMENT_TARGET) return 'this page, design system';
    const label = this.styleTargets().find((one) => one.value === target)?.label ?? target;
    return `${label}, design system`;
  }

  /**
   * The keyframes and tokens a reply changed, as edits of the run, or held for review when they
   * are used elsewhere. A new one is written; an edit to one other elements use asks first.
   */
  #routeAiDefinitions(element: HTMLElement, changes: readonly DefinitionChange[], review: AiReviewItem[]): BrokerVerdict[] {
    const out: BrokerVerdict[] = [];
    for (const change of changes) {
      const plan = change.kind === 'keyframes'
        ? this.#keyframesPlan(change)
        : change.kind === 'property' ? this.#propertyPlan(change) : this.#tokenPlan(change);
      if (plan.reach > 1) {
        review.push({
          kind: 'definition',
          id: `ai-def-${(this.#reviewSeq += 1)}`,
          element,
          title: plan.title,
          summary: plan.summary,
          where: plan.where,
          reach: plan.reach,
          build: plan.build,
        });
        continue;
      }
      out.push(planCommand(plan.summary, plan.build, plan.where));
    }
    return out;
  }

  /**
   * A `@keyframes` from the reply. The page's own block, its steps kept, is patched in place, value
   * by value, so the save writes those lines of the file. Otherwise the editor's own block of that
   * name is written: a new animation, or one whose steps changed, which replaces the page's (a
   * later `@keyframes` of a name is the one that plays).
   */
  #keyframesPlan(change: Extract<DefinitionChange, { kind: 'keyframes' }>): {
    title: string; summary: string; where: string; reach: number; build: () => Command | null;
  } {
    const { name, steps, sent } = change;
    const title = `@keyframes ${name}`;
    const reach = sent?.reach ?? 0;
    if (change.inPlace && sent?.rule) {
      const rule = sent.rule;
      return {
        title,
        summary: `Set ${steps.length === 1 ? 'a step' : 'its steps'} of ${title}`,
        where: `${this.#ruleFile(rule)} · existing rule ${title}`,
        reach,
        build: () => this.#keyframeStepsCommand(rule, steps),
      };
    }
    const fresh = !sent;
    const replaces = Boolean(sent?.rule);
    return {
      title,
      summary: fresh ? `Add ${title}` : replaces ? `Replace ${title}, its steps changed` : `Set ${title}`,
      where: `${this.#designSystemFile()} · ${this.keyframes.get(name) ? 'existing' : 'new'} rule ${title}${replaces ? ' (replaces the page’s)' : ''}`,
      reach,
      build: () => this.definitionCommand({ kind: 'keyframes', entry: { name, steps, replaces } }),
    };
  }

  /**
   * Every `@keyframes` and `@property` the page has, for Tokens → Keyframes & properties: the
   * editor's own (editable) and the page stylesheets' (read where they are), each with where it
   * lives and how many elements play or read it.
   */
  definitionsOverview(options: { uses?: boolean } = {}): {
    keyframes: { name: string; steps: { selector: string; declarations: Record<string, string> }[]; owned: boolean; where: string; uses: number }[];
    properties: { entry: DesignProperty; owned: boolean; where: string; uses: number }[];
  } {
    /*
     * The places that read a custom property, counted now: rules (keyframe steps included) and
     * style attributes. The token registry's own count is cached until a token changes, so a
     * property read by a style attribute written a moment ago showed 0×.
     */
    const reads = (name: string): number => {
      const pattern = new RegExp(`var\\(\\s*${name.replace(/[-]/g, '\\-')}(?![\\w-])`, 'g');
      let count = 0;
      const visit = (list: CSSRuleList): void => {
        for (const rule of Array.from(list)) {
          if (rule instanceof CSSStyleRule || rule instanceof CSSKeyframeRule) count += (rule.style.cssText.match(pattern) ?? []).length;
          else if (rule instanceof CSSGroupingRule || rule instanceof CSSKeyframesRule) visit(rule.cssRules);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) {
        if (sheet.ownerNode instanceof Element && sheet.ownerNode.hasAttribute('data-heo-internal')) continue;
        try {
          visit(sheet.cssRules);
        } catch {
          /* cross-origin */
        }
      }
      for (const node of queryDeep('[style]')) count += ((node.getAttribute('style') ?? '').match(pattern) ?? []).length;
      return count;
    };
    const playing = new Map<string, number>();
    // Counting what plays reads every element's computed style: only for the panel that shows it.
    if (options.uses !== false) for (const node of Array.from(document.body?.querySelectorAll('*') ?? [])) {
      if (isOverlayNode(node)) continue;
      for (const name of getComputedStyle(node).animationName.split(',').map((one) => one.trim())) {
        if (name && name !== 'none') playing.set(name, (playing.get(name) ?? 0) + 1);
      }
    }
    const keyframes = pageKeyframes()
      .filter((rule, index, all) => !/^heo-/.test(rule.name) && all.findIndex((one) => one.name === rule.name) === index)
      .map((rule) => {
        const owned = Boolean(this.keyframes.get(rule.name));
        return {
          name: rule.name,
          steps: Array.from(rule.cssRules)
            .filter((step): step is CSSKeyframeRule => step instanceof CSSKeyframeRule)
            .map((step) => ({ selector: stepKey(step.keyText), declarations: parseCssDeclarations(step.style.cssText) })),
          owned,
          where: owned ? this.#designSystemFile() : this.#ruleFile(rule),
          uses: playing.get(rule.name) ?? 0,
        };
      });
    const properties = pageProperties()
      .filter((entry, index, all) => !/^--heo-/.test(entry.name) && all.findIndex((one) => one.name === entry.name) === index)
      .map((entry) => {
        const owned = Boolean(this.keyframes.getProperty(entry.name));
        return { entry, owned, where: owned ? this.#designSystemFile() : 'a page stylesheet', uses: options.uses === false ? 0 : reads(entry.name) };
      });
    return { keyframes, properties };
  }

  /**
   * Write the `@keyframes` and `@property` blocks in `css` as the editor's own, one undo step:
   * Tokens → Keyframes & properties' editor, and a CSS paste. `replacing` names the block being
   * edited, which goes when it is renamed. Returns why nothing was written, or null.
   */
  writeDefinitions(css: string, replacing?: { kind: 'keyframes' | 'property'; name: string }, source = 'tokens'): string | null {
    const found = definitionsIn(css);
    if (!found.keyframes.length && !found.properties.length) {
      return 'Nothing here is a @keyframes or @property block the browser accepts.';
    }
    const invalid = found.properties.find((one) => !/^--[\w-]+$/.test(one.name));
    if (invalid) return `${invalid.name} is not a custom property name: it starts with two dashes.`;
    this.#asOneEntry(found.keyframes.length + found.properties.length === 1
      ? `${replacing ? 'Edit' : 'Add'} ${found.keyframes[0] ? `@keyframes ${found.keyframes[0].name}` : `@property ${found.properties[0].name}`}`
      : `Add ${found.keyframes.length + found.properties.length} definitions`, () => {
      if (replacing) {
        const kept = replacing.kind === 'keyframes'
          ? found.keyframes.some((one) => one.name === replacing.name)
          : found.properties.some((one) => one.name === replacing.name);
        const old = replacing.kind === 'keyframes' ? this.keyframes.get(replacing.name) : this.keyframes.getProperty(replacing.name);
        if (!kept && old) {
          this.history.commit(replacing.kind === 'keyframes'
            ? this.definitionCommand({ kind: 'keyframes', entry: old as DesignKeyframes, remove: true }, source)
            : this.definitionCommand({ kind: 'property', entry: old as DesignProperty, remove: true }, source));
        }
      }
      for (const entry of found.properties) this.history.commit(this.definitionCommand({ kind: 'property', entry }, source));
      for (const entry of found.keyframes) this.history.commit(this.definitionCommand({ kind: 'keyframes', entry }, source));
    });
    this.#bumpRevision();
    return null;
  }

  /** Take one of the editor's own `@keyframes` or `@property` out, one undo step. */
  removeDefinition(kind: 'keyframes' | 'property', name: string): void {
    const old = kind === 'keyframes' ? this.keyframes.get(name) : this.keyframes.getProperty(name);
    if (!old) return;
    this.history.commit(kind === 'keyframes'
      ? this.definitionCommand({ kind: 'keyframes', entry: old as DesignKeyframes, remove: true }, 'tokens')
      : this.definitionCommand({ kind: 'property', entry: old as DesignProperty, remove: true }, 'tokens'));
    this.#bumpRevision();
  }

  /**
   * Give the Animation section the page's own `@keyframes`, so it edits a custom animation as it
   * edits a ready-made one. Read each time the section draws: a stylesheet can gain one at any time.
   */
  refreshCustomAnimations(): void {
    setCustomAnimations(this.definitionsOverview({ uses: false }).keyframes.map((one) => ({
      name: one.name,
      source: one.owned ? 'Tokens → Keyframes' : one.where,
      keyframes: one.steps.map((step) => ({ at: step.selector, declarations: step.declarations })),
    })));
  }

  /**
   * A `@property` from the reply: written as the editor's own registration, which replaces the
   * page's of the same name (the last registration is the one in effect). What makes a custom
   * property animate, so a keyframe of `--angle` moves instead of standing still.
   */
  #propertyPlan(change: Extract<DefinitionChange, { kind: 'property' }>): {
    title: string; summary: string; where: string; reach: number; build: () => Command | null;
  } {
    const { entry, sent } = change;
    const title = `@property ${entry.name}`;
    const replaces = Boolean(sent && !sent.owned);
    return {
      title,
      summary: sent ? `Register ${entry.name} as ${entry.syntax} again` : `Register ${entry.name} as ${entry.syntax}`,
      where: `${this.#designSystemFile()} · ${this.keyframes.getProperty(entry.name) ? 'existing' : 'new'} rule ${title}${replaces ? ' (replaces the page’s)' : ''}`,
      reach: sent?.reach ?? 0,
      build: () => this.definitionCommand({ kind: 'property', entry }),
    };
  }

  /**
   * Write one `@keyframes` or `@property` the editor owns, as a command: the AI's, a CSS paste's,
   * or one defined under Tokens → Keyframes & properties. `remove` takes the editor's own out.
   */
  definitionCommand(
    change:
      | { kind: 'keyframes'; entry: DesignKeyframes; remove?: boolean }
      | { kind: 'property'; entry: DesignProperty; remove?: boolean },
    source = 'ai',
  ): Command {
    const registry = this.keyframes;
    const title = change.kind === 'keyframes' ? `@keyframes ${change.entry.name}` : `@property ${change.entry.name}`;
    const before = change.kind === 'keyframes' ? registry.get(change.entry.name) ?? null : registry.getProperty(change.entry.name) ?? null;
    const text = (one: DesignKeyframes | DesignProperty): string =>
      change.kind === 'keyframes' ? keyframesText(one as DesignKeyframes) : propertyText(one as DesignProperty);
    const put = (one: DesignKeyframes | DesignProperty | null): void => {
      if (change.kind === 'keyframes') {
        if (one) registry.upsert(one as DesignKeyframes);
        else registry.remove(change.entry.name);
      } else if (one) registry.upsertProperty(one as DesignProperty);
      else registry.removeProperty(change.entry.name);
    };
    const verb = change.remove ? 'Remove' : before ? 'Set' : 'Add';
    return {
      label: `${verb} ${title}`,
      record: {
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `${verb} ${title}`,
        target: title,
        before: before ? text(before) : undefined,
        after: change.remove ? undefined : text(change.entry),
        detail: { selector: title, source },
        at: Date.now(),
      },
      apply: () => put(change.remove ? null : change.entry),
      revert: () => put(before),
    };
  }

  /** Value edits to the steps of a page `@keyframes`, recorded as rule edits so the save patches them. */
  #keyframeStepsCommand(
    rule: CSSKeyframesRule,
    steps: readonly { selector: string; declarations: Record<string, string> }[],
  ): Command | null {
    const writes: { step: CSSKeyframeRule; property: string; value: string; priority: string; before: string; beforePriority: string }[] = [];
    const live = Array.from(rule.cssRules).filter((one): one is CSSKeyframeRule => one instanceof CSSKeyframeRule);
    steps.forEach((wanted, index) => {
      const step = live[index];
      if (!step) return;
      const now: Record<string, string> = {};
      for (let i = 0; i < step.style.length; i += 1) now[step.style.item(i)] = step.style.getPropertyValue(step.style.item(i)).trim();
      const names = new Set([...Object.keys(now), ...Object.keys(wanted.declarations).map((one) => one.toLowerCase())]);
      for (const property of names) {
        const raw = Object.entries(wanted.declarations).find(([key]) => key.toLowerCase() === property)?.[1] ?? '';
        const { value, priority } = splitCssPriority(raw);
        if ((now[property] ?? '') === value) continue;
        writes.push({
          step,
          property,
          value,
          priority,
          before: step.style.getPropertyValue(property),
          beforePriority: step.style.getPropertyPriority(property),
        });
      }
    });
    if (!writes.length) return null;
    const records: ChangeRecord[] = writes.map((one) => {
      const at = describeRule(one.step);
      return {
        id: nextChangeId(),
        kind: 'style',
        summary: `Set ${one.property} to ${one.value || '(removed)'} in ${one.step.keyText} of @keyframes ${rule.name}`,
        target: `@keyframes ${rule.name}`,
        group: `rule:@keyframes ${rule.name}`,
        before: one.before || undefined,
        after: one.value || undefined,
        detail: {
          property: one.property,
          value: one.value,
          selector: one.step.keyText,
          scope: 'stylesheet rule',
          priority: one.priority,
          source: 'ai',
          ...(at ? { file: at.label, writeTo: at.writeTo, sheet: at.sheetId, rulePath: at.path.join('.'), ruleContext: JSON.stringify(at.context) } : {}),
        },
        at: Date.now(),
      };
    });
    const paint = (forward: boolean): void => {
      for (const one of forward ? writes : [...writes].reverse()) {
        const value = forward ? one.value : one.before;
        const priority = forward ? one.priority : one.beforePriority;
        if (value) one.step.style.setProperty(one.property, value, priority);
        else one.step.style.removeProperty(one.property);
      }
      noteRuleEdited(rule);
    };
    return {
      label: `Set @keyframes ${rule.name}`,
      record: records[0],
      extraRecords: records.slice(1),
      apply: () => paint(true),
      revert: () => paint(false),
    };
  }

  /** A design token from the reply: a new one added, an existing one set where it is declared. */
  #tokenPlan(change: Extract<DefinitionChange, { kind: 'token' }>): {
    title: string; summary: string; where: string; reach: number; build: () => Command | null;
  } {
    const { name, value, sent } = change;
    const title = `--${name}`;
    const existing = this.tokens.get(name);
    const origin = existing ? this.tokens.originRule(name) : null;
    const where = origin
      ? `${this.#ruleFile(origin)} · existing rule :root`
      : `${this.#designSystemFile()} · ${existing ? 'existing' : 'new'} token ${title}`;
    if (!existing) {
      return {
        title,
        summary: `Add the design token ${title}: ${value}`,
        where,
        reach: 0,
        build: () => {
          const token: DesignToken = { name, value, group: inferGroup(name, value), label: prettifyTokenName(name), origin: 'user' };
          return {
            label: `Add ${title}`,
            record: {
              id: nextChangeId(),
              kind: 'token',
              summary: `Add design token ${title}: ${value}`,
              target: ':root',
              after: value,
              detail: { token: title, group: token.group, source: 'ai' },
              at: Date.now(),
            },
            apply: () => this.tokens.upsert(token),
            revert: () => {
              this.tokens.remove(name);
            },
          };
        },
      };
    }
    return {
      title,
      summary: `Set the design token ${title} to ${value}`,
      where,
      reach: sent?.reach ?? 0,
      build: () => this.#captureCommand(() => this.setTokenValue(name, value)),
    };
  }
  readonly #placeOptions = { ownedClass: (name: string) => this.classes.get(name) ?? null };

  /** The places a held style change can go, and the one it goes to unless another is picked. */
  aiReviewPlaces(item: Extract<AiReviewItem, { kind: 'style' }>): ReturnType<typeof aiPlaces> {
    return aiPlaces(this.elementModel(item.element), item.element, item.change, this.store.value.aiContextScope, this.#placeOptions);
  }

  /**
   * Write a held style change at the place picked for it, its own undo step. A place that styles
   * other elements asks first, saying how many; declining keeps the change waiting.
   */
  applyAiReview(id: string, placeKey = ''): void {
    const item = this.store.value.aiReview.find((one) => one.id === id);
    if (!item || !item.element.isConnected) return;
    const done = (): void => {
      this.store.patch({ aiReview: this.store.value.aiReview.filter((one) => one.id !== id) });
    };
    if (item.kind === 'definition') {
      const write = (): void => {
        const command = item.build();
        if (command) {
          this.history.commit({ ...command, label: `AI: ${command.label}` });
          this.#bumpRevision();
        }
        done();
      };
      if (item.reach <= 1) {
        write();
        return;
      }
      this.askToConfirm({
        title: `Change ${item.title} for ${item.reach} uses?`,
        message: `${item.summary}. It is used ${item.reach} times on this page, and every use changes. Written to ${item.where}.`,
        confirmLabel: `Change ${item.reach} uses`,
        tone: 'warn',
        reversible: true,
        run: write,
      });
      return;
    }
    const { places } = this.aiReviewPlaces(item);
    const place = places.find((one) => one.key === placeKey);
    if (!place) return;
    const { property, value } = item.change;
    const write = (): void => {
      this.writeDeclarationsTo(
        [{ dest: place.dest, property, value, remove: !value }],
        `AI: ${value ? 'set' : 'remove'} ${property} ${placeName(place) === 'inline' ? 'inline' : `on ${placeName(place)}`}`,
        item.element,
      );
      done();
    };
    if (place.reach <= 1) {
      write();
      return;
    }
    this.askToConfirm({
      title: `Change ${placeName(place)} for ${place.reach} elements?`,
      message: value
        ? `${property}: ${value} is written to ${placeName(place)}, which ${place.reach} elements on this page use. All of them change.`
        : `${property} is removed from ${placeName(place)}, which ${place.reach} elements on this page use. All of them change.`,
      confirmLabel: `Change ${place.reach} elements`,
      tone: 'warn',
      reversible: true,
      run: write,
    });
  }

  /** Drop a held style change without writing it. */
  skipAiReview(id: string): void {
    this.store.patch({ aiReview: this.store.value.aiReview.filter((one) => one.id !== id) });
  }

  /**
   * One declaration written where `dest` says, as a command not yet committed: the engine's own
   * writer, run with its commits collected and taken back, so the run can apply and commit it.
   */
  #styleCommand(
    write: { dest: AddDestination; property: string; value: string; remove: boolean },
    element: HTMLElement,
  ): Command | null {
    return this.#captureCommand(() => this.writeDeclarationsTo([write], 'AI edit', element));
  }

  /** What `run` would commit, as one command not yet committed: its commits collected, then taken back. */
  #captureCommand(run: () => void): Command | null {
    const commands: Command[] = [];
    const history = this.history;
    const wasBatching = this.#batching;
    // A batch the writer opens itself just runs: its commits are this capture's.
    this.#batching = true;
    Object.defineProperty(history, 'commit', {
      value: (command: Command): boolean => {
        command.apply();
        commands.push(command);
        return true;
      },
      configurable: true,
      writable: true,
    });
    try {
      run();
    } finally {
      Reflect.deleteProperty(history, 'commit');
      this.#batching = wasBatching;
    }
    if (!commands.length) return null;
    for (const command of [...commands].reverse()) command.revert();
    const records = commands.flatMap((command) => [command.record, ...(command.extraRecords ?? [])]);
    return {
      label: commands[0].label,
      record: records[0],
      extraRecords: records.slice(1),
      apply: () => {
        for (const command of commands) command.apply();
      },
      revert: () => {
        for (const command of [...commands].reverse()) command.revert();
      },
    };
  }

  /** A run over one element or several: a request each, one transcript, one undo step. */
  async #runAiEach(
    members: readonly HTMLElement[],
    prompt: string,
    replyFor: (element: HTMLElement) => AsyncIterable<string>,
    plan: (element: HTMLElement, reply: string) => BrokerVerdict[],
  ): Promise<RunOutcome> {
    // A caret in the element while its markup is rewritten is a caret in a node that stops existing.
    this.endTextEdit(true);
    return this.ai.runEach({
      elements: members,
      prompt,
      replyFor,
      plan,
      editable: (one) => isMutable(one),
      host: {
        classes: this.classes,
        rules: this.rules,
        history: this.history,
        changed: () => this.#bumpRevision(),
        styleCommand: (write, element) => this.#styleCommand(write, element),
      },
    });
  }

  /**
   * Apply the pending extraction. Returns false, and sets an error, if it cannot be applied.
   *
   * The checks are the ones in `validation.ts`, which the dialog runs first and shows field by
   * field; here they only stop a caller of the public API that skipped the dialog.
   */
  commitExtraction(): boolean {
    const pending = this.store.value.extraction;
    if (!pending) return false;

    if (pending.mode === 'class') {
      const refused = classExtractionIssues(pending)[0];
      if (refused) {
        this.updateExtraction({ error: refused.message });
        return false;
      }
      const name = normalizeClassName(pending.name);
      const declarations = Object.fromEntries(
        Object.entries(pending.declarations).filter(
          ([property, value]) => pending.include[property] !== false && value.trim() !== '',
        ),
      );
      this.#commitClass(
        pending.element,
        name,
        declarations,
        pending.stripInline,
        pending.collision,
      );
      this.store.patch({ extraction: null });
      return true;
    }

    const name = pending.name.trim();
    const sourceRefused = blockSourceIssues(pending)[0];
    if (sourceRefused) {
      this.updateExtraction({ error: sourceRefused.message });
      return false;
    }

    // The markup is settled, so if it declares props there is one thing left that only
    // the author knows: what each one is for. Asking here rather than on the way in
    // means the question arrives once the answer is knowable, and never at all for a
    // block without placeholders.
    if (pending.step === 'source') {
      const rows = blockPropRows(pending.html, this.#existingProps(pending.id));
      if (rows.length) {
        this.store.patch({
          extraction: { ...pending, step: 'props', props: rows, error: '' },
        });
        return false;
      }
    }

    const propRefused = pending.step === 'props' ? blockPropIssues(pending.props)[0] : undefined;
    if (propRefused) {
      this.updateExtraction({ error: propRefused.message });
      return false;
    }
    const applied = applyBlockProps(pending.html, pending.props);
    if (applied.error) {
      this.updateExtraction({ error: applied.error });
      return false;
    }

    try {
      const existing = pending.id ? this.library.get(pending.id) : undefined;
      const built = blockFromSource({
        id: pending.id ?? this.library.uniqueId(name),
        name,
        /*
         * A block made of several elements is a component whatever the draft says. The dialog
         * disables the Container option, but `updateExtraction` can set any kind, and a container
         * built from several roots has no one root for its slot to sit in.
         */
        kind: pending.group.length > 1 ? 'component' : pending.kind,
        category: pending.category,
        description: pending.description,
        html: applied.html,
        css: pending.css,
      });
      // Props replace rather than merge: the review step is the whole truth about
      // them, so one deleted from the markup has to disappear with it.
      //
      // Through `upsertBlock` rather than straight into the library, so authoring a block is a
      // change like any other: undoable, and visible to a save.
      const block = this.upsertBlock({
        ...existing,
        ...built,
        props: Object.keys(applied.props).length ? applied.props : undefined,
      }, { globalClasses: pending.globalClasses });
      this.store.patch({ extraction: null });

      /*
       * The element it was captured from is now one of these.
       *
       * "Save as a reusable block" used to be a one-way trip: it read the element, wrote a
       * library entry, and left the two strangers. So the thing the user had just turned into a
       * component did not know it was one — no Component section when it was selected again,
       * and nothing to sync it back to. It is the first instance of what it produced, and
       * saying so is what closes that loop.
       *
       * Values come from the block's own defaults, which is the honest answer: the placeholders
       * were typed into the dialog by hand, so nothing here knows which part of the element
       * each one stood for. Where they disagree, `blockDrift` reports the element as differing
       * from its template, which is true and is the user's to resolve.
       */
      if (pending.element?.isConnected) this.#linkCaptured(pending.element, block);

      // Counted rather than checked for drift: an instance count is a selector, while drift is
      // a markup comparison per element, and this runs on the way out of a dialog.
      const placed = pending.id ? this.blockInstances(block.id).length : 0;
      if (!pending.id && pending.insertAt) {
        // Started from the `+` picker: put it where the user asked. The insert's own toast
        // ("Inserted …", with Undo) takes the single toast slot instead of "Saved …".
        if (pending.insertAt.reference.isConnected) {
          void this.insertBlock(block, this.library.defaultProps(block), pending.insertAt);
        } else {
          this.notify(
            `Saved ${block.name} to Blocks. The element it was going next to is no longer in the page, so it was not inserted.`,
            'info',
          );
        }
      } else if (!pending.id) {
        this.notify(`Saved ${block.name} to Blocks.`, 'success');
      } else if (!placed) {
        this.notify(`Updated ${block.name}.`, 'success');
      } else if (pending.applyToInstances) {
        // It reports what it did, including having found nothing to do.
        void this.syncBlockInstances(block.id);
      } else {
        this.notify(
          `Updated ${block.name}. ${placed === 1 ? 'One copy is' : `${placed} copies are`} in the page, still on the old version.`,
          'info',
          { label: placed === 1 ? 'Update it' : 'Update them', run: () => void this.syncBlockInstances(block.id) },
        );
      }
      return true;
    } catch (error) {
      this.updateExtraction({ error: error instanceof Error ? error.message : String(error) });
      return false;
    }
  }

  /**
   * Link the element a block was captured from, as a change rather than a side effect.
   *
   * The link has to be *recorded*, not merely set, and that is the difference between the
   * component surviving a save and quietly not. An element captured from the page is already in
   * the file, so the patch path copies its bytes across verbatim — it only serializes children
   * the file has never seen. Setting `data-heo-block` on the live node produced no record, so
   * there was nothing for the patcher to place, and the attribute never reached the file. The
   * library came back on the next load with nothing in the page claiming to be an instance of
   * it, and the only way to get the link written was to sync the block by hand, because a sync
   * replaces the element and *that* makes it new markup.
   *
   * Skipped for an element the user just inserted: it is not in the file yet, so its container's
   * rebuild serializes it whole and carries the attribute with it.
   */
  #linkCaptured(el: HTMLElement, block: LibraryBlock): void {
    const fresh = el.closest(`[${INSERTED_ATTR}]`);
    if (!fresh && el.getAttribute(BLOCK_ATTR) !== block.id) {
      this.history.commit(setAttribute(el, BLOCK_ATTR, block.id));
    }
    this.#linkInstance(el, block);
  }

  /** Props a block already declares, so editing one keeps its descriptions. */
  #existingProps(id: string | null): Record<string, PropSpec> | undefined {
    return id ? this.library.get(id)?.props : undefined;
  }

  /* ---------------------------------------------------------------------- */
  /* The library, as changes rather than as side effects                    */
  /* ---------------------------------------------------------------------- */

  /**
   * Add a block, or replace the one that has its id, undoably.
   *
   * Authoring a block used to be the one thing in the editor that simply happened. It wrote
   * into the library and returned, which cost two separate things:
   *
   * Undo could not reach it. Half an hour of work on a template, one wrong Save, and the
   * previous version was gone — while every trivial nudge to a margin was on the stack.
   *
   * And a save could not see it. The write plan is built from records, so a change that
   * produced none was invisible to it; the library existed for exactly as long as the tab did.
   * That is the half this shares with `importDesignSystemText`, which had the same problem and
   * the same fix.
   *
   * Validation stays outside the command. `library.upsert` throws on a block with no id and no
   * name, and a throw from inside `apply` would leave the stack holding a command that did
   * nothing — so the caller checks first and this trusts what it is given.
   */
  upsertBlock(
    block: LibraryBlock,
    options: { globalClasses?: Record<string, Record<string, string>> } = {},
  ): LibraryBlock {
    // Checked before any record exists, so a refused block never leaves a half-applied command.
    if (isLegacyElementBlock(block)) throw new Error(LEGACY_BLOCK_MESSAGE);
    const id = block.id;
    /*
     * Deep enough to put back.
     *
     * `props` is a nested object, and `upsert` replaces the map slot while sharing
     * it — so a snapshot holding the references would be mutated by the very edit it exists to
     * undo. The same care `setClassDeclaration` takes over one class's declarations.
     */
    const live = id ? this.library.get(id) : undefined;
    const previous: LibraryBlock | undefined = live
      ? {
        ...live,
        props: live.props ? { ...live.props } : undefined,
      }
      : undefined;
    const classEntries = Object.entries(options.globalClasses ?? {}).filter(
      ([, declarations]) => Object.keys(declarations).length > 0,
    );
    const previousClasses = new Map<string, DesignClass | undefined>();
    for (const [name] of classEntries) {
      const entry = this.classes.get(name);
      previousClasses.set(
        name,
        entry ? { ...entry, declarations: { ...entry.declarations } } : undefined,
      );
    }
    const next: LibraryBlock = { ...block };
    let stored = next;
    const classRecords = classEntries.flatMap(([name, declarations]) => {
      const previousDeclarations = previousClasses.get(name)?.declarations ?? {};
      return Object.entries(declarations)
        .filter(([property, value]) => previousDeclarations[property] !== value)
        .map(([property, value]) => ({
          id: nextChangeId(),
          kind: 'token-class' as const,
          summary: `Paste ${property} into .${name}`,
          target: `.${name}`,
          group: `block-class:${name}:${property}`,
          before: previousDeclarations[property],
          after: value,
          detail: { class: name, property, value, source: 'block-css-paste' },
          at: Date.now(),
        }));
    });
    const beforeCSS = previous?.css ?? '';
    const afterCSS = next.css ?? '';
    const ruleRecords = beforeCSS.trim() === afterCSS.trim()
      ? []
      : [{
        id: nextChangeId(),
        kind: 'token-rule' as const,
        summary: `${previous?.css?.trim() ? 'Update' : 'Add'} scoped CSS for ${next.name}`,
        target: `[data-heo-block="${next.id}"]`,
        group: `block-rule:${next.id}`,
        before: beforeCSS || undefined,
        after: afterCSS || undefined,
        detail: {
          selector: `[data-heo-block="${next.id}"]`,
          block: next.name,
          source: 'block-css-paste',
          css: afterCSS,
        },
        at: Date.now(),
      }];
    const extraRecords = [...classRecords, ...ruleRecords];

    this.history.commit({
      label: previous ? `Edit ${next.name}` : `Add ${next.name}`,
      /*
       * Keyed on the block, so a template edited four times in a row is one pending change
       * reading "as it was before" to "as it is now" rather than four.
       */
      subject: `block:${id || next.name}`,
      record: {
        id: nextChangeId(),
        kind: 'block',
        summary: previous
          ? `Update the ${next.name} block in Blocks`
          : `Add a reusable ${next.name} block to Blocks`,
        target: next.name,
        before: previous?.html,
        after: next.html,
        markupBefore: blockStateSnapshot(previous),
        markupAfter: blockStateSnapshot(next),
        detail: {
          block: next.name,
          html: next.html,
          css: next.css ?? '',
          ...(next.props ? { props: Object.keys(next.props).join(', ') } : {}),
          ...(classEntries.length ? { classes: classEntries.map(([name]) => name).join(', ') } : {}),
        },
        at: Date.now(),
      },
      extraRecords: extraRecords.length ? extraRecords : undefined,
      apply: () => {
        stored = this.library.upsert(next);
        for (const [name, declarations] of classEntries) {
          const before = previousClasses.get(name);
          this.classes.upsert({
            ...(before ?? { name, origin: 'user' as const }),
            name,
            declarations: { ...(before?.declarations ?? {}), ...declarations },
            origin: 'user',
          });
        }
      },
      revert: () => {
        if (previous) this.library.upsert(previous);
        else this.library.remove(stored.id);
        for (const [name] of classEntries) {
          const before = previousClasses.get(name);
          if (before) this.classes.upsert(before);
          else this.classes.remove(name);
        }
      },
    });
    this.#bumpRevision();
    return stored;
  }

  /**
   * Take a block out of the library, undoably.
   *
   * Deleting one used to be immediate and final. What makes that worse than it sounds is that a
   * block is the most expensive thing in here to recreate — markup, props, CSS and possibly a
   * module — and the button that did it sat two pixels from the one that edits it.
   *
   * The instances stay. They are markup in the page and deleting a template is not a statement
   * about the copies already placed; what they lose is the Component section, because nothing
   * answers for their `data-heo-block` any more. Undo brings that back with the block.
   */
  removeBlock(id: string): LibraryBlock | undefined {
    const live = this.library.get(id);
    if (!live) return undefined;
    const snapshot: LibraryBlock = {
      ...live,
      props: live.props ? { ...live.props } : undefined,
    };

    this.history.commit({
      label: `Delete ${snapshot.name}`,
      subject: `block:${id}`,
      record: {
        id: nextChangeId(),
        kind: 'block',
        summary: `Remove the ${snapshot.name} block from Blocks`,
        target: snapshot.name,
        before: snapshot.html,
        detail: { block: snapshot.name },
        at: Date.now(),
      },
      apply: () => {
        this.library.remove(id);
      },
      revert: () => {
        this.library.upsert(snapshot);
      },
    });
    this.#bumpRevision();
    this.notify(`Removed ${snapshot.name} from Blocks.`, 'info', {
      label: 'Undo',
      run: () => this.undo(),
    });
    return snapshot;
  }

  /**
   * The library as a seed, or empty when it is not travelling with this save.
   *
   * Read by both save routes so what the plan describes and what gets written cannot disagree.
   * Empty when the box is unticked, and empty when there is nothing to carry — a page whose
   * library is entirely presets has nothing the next load could not rebuild for itself.
   */
  blockLibrarySeed(): string {
    if (!this.store.value.saveBlockLibrary) return '';
    const blocks = this.library.export();
    // The page's editor settings ride along: they are the other thing only a seed can carry.
    const settings = this.settings.export();
    if (!blocks.length && !Object.keys(settings).length) return '';
    /*
     * Only the blocks, deliberately.
     *
     * Tokens, classes and rules have their own route and their own extent choice, and putting
     * them in here as well would write the design system twice over — once as CSS where the user
     * sent it, once as a seed nobody asked for.
     */
    return encodeSeedSync({
      name: 'Block library',
      version: 1,
      tokens: [],
      classes: [],
      blocks,
      ...(Object.keys(settings).length ? { settings } : {}),
    });
  }

  /** How many blocks a save would carry, for the tick to put a number on itself. */
  blockLibrarySize(): number {
    return this.library.export().length;
  }

  setSaveBlockLibrary(save: boolean): void {
    if (this.store.value.saveBlockLibrary === save) return;
    // Ticking it back on cancels a pending removal: the two are opposite answers to one question,
    // and leaving both set would write the library and then delete it.
    this.store.patch({ saveBlockLibrary: save, removeBlockLibrary: save ? false : this.store.value.removeBlockLibrary });
    // Both routes describe what they will write before writing it, so both descriptions are now
    // out of date.
    this.#replanSave();
  }

  /**
   * Whether a save should take the library out of the page.
   *
   * Asked for outright, or implied. The implied case is deleting the last custom block with the
   * box still ticked: there is nothing left to write, so the seed would have been left exactly as
   * the previous save wrote it — the library gone from the session and still in the markup, which
   * is the one outcome nobody chose.
   */
  #removingLibrary(): boolean {
    if (this.store.value.removeBlockLibrary) return true;
    return (
      this.store.value.saveBlockLibrary &&
      this.blockLibrarySize() === 0 &&
      this.settings.isDefault &&
      // The seed alone: links kept for styling (an unticked save keeps them while CSS targets
      // them) are not a library to remove.
      Boolean(document.querySelector(SEED_SCRIPT_SELECTOR))
    );
  }
  /**
   * The design-system parts a save writes: the live ones, minus the block CSS when the library is
   * being removed. The links and the block CSS go together, or the CSS would be written dead.
   */
  #savedDesignSystemParts(): DesignSystemParts {
    const parts = this.designSystemParts();
    return this.#removingLibrary() ? { ...parts, blockCSS: '' } : parts;
  }
  /**
   * Blocks some CSS the page carries refers to: what this save writes for blocks, and the page's
   * own CSS, which after an unticked save and a reload holds the earlier session's block CSS.
   */
  #styledBlockIds(): Set<string> {
    const texts = [this.#savedDesignSystemParts().blockCSS];
    for (const sheet of Array.from(document.styleSheets)) {
      const owner = sheet.ownerNode;
      if (owner instanceof Element && owner.matches('[data-heo-generated], [data-heo-internal]')) continue;
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        // Cross-origin: unreadable, and not something an editor save wrote.
        continue;
      }
      // A grouping or nested rule's text includes its children, so the top level is enough.
      for (const rule of Array.from(rules)) texts.push(rule.cssText);
    }
    return blockIdsReferencedByCSS(texts);
  }

  /** Whether the page is carrying a library that could be taken out of it. */
  blockLibraryInPage(): boolean {
    return (
      Boolean(document.querySelector(SEED_SCRIPT_SELECTOR)) ||
      Boolean(document.querySelector(`[${BLOCK_ATTR}]`))
    );
  }

  /**
   * Take the block library out of the page, as a change like any other.
   *
   * Distinct from unticking, and the distinction is the whole reason this exists. Unticking means
   * "do not update it this time", which must leave a library already in the file where it is —
   * otherwise a save with the box clear would silently delete it. Getting rid of it is a separate
   * intention and it needs a separate action.
   *
   * Both halves go, because either on its own is worse than neither. A seed with no links is a
   * library nothing in the page claims to use; links with no seed name a template that is not
   * there. So the instance attributes are removed here as real recorded changes — which is what
   * lets the patch path write them into the file, and what makes the whole thing undoable — and
   * the flag tells the save to delete the seed region as well.
   */
  removeBlockLibraryFromPage(): number {
    const links = Array.from(document.querySelectorAll(`[${BLOCK_ATTR}]`)).filter(
      (node): node is HTMLElement => node instanceof HTMLElement && !node.closest(`[${IGNORE_ATTR}]`),
    );
    const parts = Array.from(document.querySelectorAll(`[${BLOCK_PART_ATTR}]`)).filter(
      (node): node is HTMLElement => node instanceof HTMLElement && !node.closest(`[${IGNORE_ATTR}]`),
    );
    const seeds = Array.from(document.querySelectorAll(SEED_SCRIPT_SELECTOR));
    if (!links.length && !parts.length && !seeds.length) {
      this.notify('This page is not carrying Blocks.', 'info');
      return 0;
    }

    const commands = [
      ...links.map((el) => setAttribute(el, BLOCK_ATTR, null)),
      ...parts.map((el) => setAttribute(el, BLOCK_PART_ATTR, null)),
    ];
    /*
     * The seed tag is put back by `revert` rather than recorded as a deletion.
     *
     * A `<script>` in `<head>` is not an element the structural patcher should be asked to place,
     * and it does not need to be: the file's copy is removed by the marker-region delete, and the
     * live node only has to stop being serialized. Restoring it on undo keeps the page and the
     * file agreeing about what the next save would write.
     */
    const parents = seeds.map((tag) => ({ tag, parent: tag.parentNode, next: tag.nextSibling }));

    this.history.commit({
      label: 'Remove Blocks from the page',
      record: {
        id: nextChangeId(),
        kind: 'block',
        summary: `Remove Blocks from the page${links.length ? ` and its ${links.length} instance link${links.length === 1 ? '' : 's'}` : ''}`,
        target: 'Blocks',
        detail: { block: 'library' },
        at: Date.now(),
      },
      extraRecords: commands.map((command) => command.record),
      apply: () => {
        for (const command of commands) command.apply();
        for (const { tag } of parents) tag.remove();
        this.store.patch({ removeBlockLibrary: true, saveBlockLibrary: false });
      },
      revert: () => {
        for (const { tag, parent, next } of parents) parent?.insertBefore(tag, next);
        for (const command of [...commands].reverse()) command.revert();
        this.store.patch({ removeBlockLibrary: false });
      },
    });

    this.#bumpRevision();
    this.#replanSave();
    this.notify(
      `Blocks will be removed from the page on the next save.`,
      'info',
      { label: 'Undo', run: () => this.undo() },
    );
    return links.length;
  }

  /**
   * Rebuild whichever save description is currently on screen.
   *
   * Debounced, because every caller is a gesture that repeats: unticking six rows in the
   * change list is one decision, not six, and each rebuild reads the project's files.
   *
   * `planning` goes up straight away all the same, and that half is the point. From the first
   * click the plan on screen describes a change set that no longer exists — which is how
   * unticking a change left its warning on the screen, saying the whole file had to be
   * rewritten for something that was no longer being written at all. A list that says it is
   * working is honest; a settled-looking list about the wrong changes is not.
   */
  #replanSave(): void {
    const files = this.store.value.writePlan !== null && this.#project !== null;
    const bundle = this.store.value.bundlePlan !== null;
    if (!files && !bundle) return;
    if (files) this.store.patch({ planning: true });
    if (this.#replanTimer !== null) clearTimeout(this.#replanTimer);
    this.#replanTimer = setTimeout(() => {
      this.#replanTimer = null;
      if (this.#destroyed) return;
      if (this.store.value.writePlan) void this.previewWritePlan();
      if (this.store.value.bundlePlan) void this.previewBundle();
    }, 160);
  }

  /** Show a language, wherever the Code panel currently is. */
  setCodeTab(tab: CodeTab): void {
    if (this.store.value.codeTab !== tab) this.store.patch({ codeTab: tab });
  }

  /** Open the Code panel in the dock, on a given language. */
  openCode(tab: CodeTab = 'html'): void {
    this.store.patch({ codeTab: tab, dockTab: 'code', dockOpen: true });
  }

  /** Open the fullscreen code view. The language carries over both ways. */
  openCodeWorkspace(tab: CodeTab = this.store.value.codeTab): void {
    this.store.patch({ codeTab: tab, codeWorkspace: true, dockTab: 'code', dockOpen: true });
  }

  closeCodeWorkspace(): void {
    if (this.store.value.codeWorkspace) this.store.patch({ codeWorkspace: false });
  }

  /** Step back to the markup without losing the props reviewed so far. */
  backToBlockSource(): void {
    const pending = this.store.value.extraction;
    if (pending?.mode !== 'block') return;
    this.store.patch({ extraction: { ...pending, step: 'source', error: '' } });
  }

  /**
   * CSS for the registry classes used anywhere in a subtree.
   *
   * Makes an extracted block portable: the markup references classes, and this is
   * what those classes mean. Several roots share one set of names, so a class two captured
   * elements both use is emitted once rather than once per element.
   */
  #cssForSubtrees(els: readonly HTMLElement[]): string {
    const names = new Set<string>();
    for (const el of els) {
      for (const node of [el, ...Array.from(el.querySelectorAll('*'))]) {
        for (const name of Array.from(node.classList)) {
          if (!name.startsWith('heo-') && this.classes.get(name)) names.add(name);
        }
      }
    }
    return [...names]
      .map((name) => {
        const entry = this.classes.get(name)!;
        const body = Object.entries(entry.declarations)
          .map(([property, value]) => `  ${property}: ${value};`)
          .join('\n');
        return `.${name} {\n${body}\n}`;
      })
      .join('\n\n');
  }

  /**
   * Promote the element's token-based declarations into a named class.
   *
   * This is the "groups of tokens used in a component become a class" path: it
   * reads the declarations that already reference tokens, registers them as a
   * class, applies that class, and strips the now-redundant inline styles.
   */
  extractClassFromSelection(name?: string, el = this.store.value.selected): string | null {
    if (!el) return null;
    const inline = inlineDeclarations(el);
    const declarations = Object.keys(inline).length ? inline : this.tokens.tokenDeclarationsOf(el);
    if (!Object.keys(declarations).length) {
      this.notify('There are no declarations on this element to turn into a class.', 'error');
      return null;
    }
    const className = normalizeClassName(name ?? suggestClassName(declarations));
    if (!className) {
      this.notify('That is not a valid class name.', 'error');
      return null;
    }
    this.#commitClass(el, className, declarations, Object.keys(inline).length > 0);
    return className;
  }

  /**
   * Register a class, apply it, and drop the declarations it absorbed.
   *
   * One command so undo restores the element's `class` and `style` attributes
   * together — leaving one of the two behind would be worse than not undoing at
   * all. The registry write is inside the command too, so undo also removes the
   * class definition.
   *
   * An existing name is folded into rather than overwritten, unless `collision`
   * says otherwise: the incoming declarations win where they clash and everything
   * else the class holds survives. The alternative — what this did before — quietly
   * discarded the rest of a shared class, which is a large change to make on the
   * strength of a name someone typed.
   */
  #commitClass(
    el: HTMLElement,
    className: string,
    declarations: Record<string, string>,
    stripInline: boolean,
    collision: ClassCollision = 'merge',
  ): void {
    const previousEntry = this.classes.get(className);
    const plan = planClassMerge(previousEntry, declarations, collision);
    const previousStyle = el.getAttribute('style');
    const previousClass = el.getAttribute('class');
    const nextClass = [...new Set([...Array.from(el.classList), className])].join(' ');
    const count = Object.keys(declarations).length;

    // Only remove the declarations the class now carries; anything the user chose
    // to leave behind stays on the element.
    const remaining = { ...inlineDeclarations(el) };
    for (const property of Object.keys(declarations)) delete remaining[property];
    const remainingCss = Object.entries(remaining)
      .map(([property, value]) => `${property}: ${value}`)
      .join('; ');

    const verb = !previousEntry ? 'Extract' : collision === 'replace' ? 'Replace' : 'Merge into';
    this.history.commit({
      label: `${verb} .${className}`,
      subject: `class-extract:${className}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: previousEntry
          ? `${collision === 'replace' ? 'Replace' : 'Merge'} ${count} declarations from ${labelFor(el)} into the existing .${className}`
          : `Extract ${count} declarations from ${labelFor(el)} into .${className}`,
        target: selectorFor(el),
        source: nearestSourceRef(el),
        after: className,
        detail: Object.fromEntries(Object.entries(plan.result)),
        at: Date.now(),
      },
      apply: () => {
        // Spread the previous entry so a class that already had a label or a
        // description keeps them; only the declarations are being decided here.
        this.classes.upsert({
          ...previousEntry,
          name: className,
          declarations: plan.result,
          origin: 'user',
        });
        el.setAttribute('class', nextClass);
        if (!stripInline) return;
        if (remainingCss) el.setAttribute('style', remainingCss);
        else el.removeAttribute('style');
      },
      revert: () => {
        if (previousEntry) this.classes.upsert(previousEntry);
        else this.classes.remove(className);
        if (previousClass === null) el.removeAttribute('class');
        else el.setAttribute('class', previousClass);
        if (previousStyle === null) el.removeAttribute('style');
        else el.setAttribute('style', previousStyle);
      },
    });
    this.#bumpRevision();
    this.notify(this.#extractionToast(className, plan, collision), 'success', {
      label: 'Undo',
      run: () => this.undo(),
    });
  }

  /** What actually happened, in one line: created, merged, or replaced. */
  #extractionToast(
    className: string,
    plan: ClassMergePlan,
    collision: ClassCollision,
  ): string {
    if (!plan.existing) return `Created .${className} and applied it.`;
    if (collision === 'replace') {
      return `.${className} now holds only these ${Object.keys(plan.result).length} declarations.`;
    }
    const parts = [
      plan.added.length ? `added ${plan.added.length}` : '',
      plan.replaced.length ? `replaced ${plan.replaced.length}` : '',
    ].filter(Boolean);
    return parts.length
      ? `Merged into .${className}: ${parts.join(', ')}.`
      : `.${className} already set all of these, so only the class was applied.`;
  }

  /* ---------------------------------------------------------------------- */
  /* Un-extraction                                                          */
  /* ---------------------------------------------------------------------- */

  /**
   * Pull a class's declarations back onto one element and take the class off it.
   *
   * The exact inverse of extract-to-class, and the honest answer to "I only want to
   * change this one". Sharing a class is the right default, but it is a commitment
   * made at extraction time, and until now there was no way out of it other than
   * retyping every declaration by hand and remembering to remove the class.
   *
   * The element's own inline values stay on top of what is copied down, because they
   * already beat the class in the cascade — inlining must not change how the element
   * looks. A definition the overlay owns and nothing else wears is dropped with it,
   * so the export does not carry a rule with no users.
   */
  inlineClass(name: string, el = this.store.value.selected): boolean {
    if (!el) return false;
    const entry = this.classes.get(name);
    if (!entry || !Object.keys(entry.declarations).length) {
      this.notify(
        `No readable rule defines .${name}, so there is nothing to bring onto this element.`,
        'error',
      );
      return false;
    }
    if (!el.classList.contains(entry.name)) {
      this.notify(`${labelFor(el)} does not have .${entry.name}.`, 'error');
      return false;
    }

    const className = entry.name;
    /*
     * The class's unconditional declarations only, read from its rules rather than from the
     * registry's record, which merges every media variant into one (F4) and would have written the
     * phone padding inline at every size. Its sizes and states cannot be written inline; the panel
     * says so before this runs.
     */
    const family = classFamily(className);
    const declarations = family.base.length ? toRecord(family.base) : { ...entry.declarations };
    const count = Object.keys(declarations).length;
    const previousClass = el.getAttribute('class');
    const previousStyle = el.getAttribute('style');
    const nextClass = Array.from(el.classList)
      .filter((item) => item !== className)
      .join(' ');
    const merged = { ...declarations, ...inlineDeclarations(el) };
    const nextStyle = Object.entries(merged)
      .filter(([, value]) => value.trim() !== '')
      .map(([property, value]) => `${property}: ${value}`)
      .join('; ');
    // Counted before the command runs: applying it invalidates the usage cache, and
    // the answer that matters is how many elements wear the class right now.
    const orphaned =
      entry.origin !== 'stylesheet' && (this.classes.usage().get(className) ?? 0) <= 1;
    const snapshot: DesignClass = { ...entry, declarations: { ...entry.declarations } };

    this.history.commit({
      label: `Inline .${className}`,
      subject: `class-inline:${className}:${selectorFor(el)}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Move ${count} declarations from .${className} onto ${labelFor(el)}${orphaned ? ', and drop the now-unused class' : ''}`,
        target: selectorFor(el),
        source: nearestSourceRef(el),
        before: className,
        detail: { ...declarations },
        at: Date.now(),
      },
      apply: () => {
        if (nextClass) el.setAttribute('class', nextClass);
        else el.removeAttribute('class');
        if (nextStyle) el.setAttribute('style', nextStyle);
        else el.removeAttribute('style');
        if (orphaned) this.classes.remove(className);
      },
      revert: () => {
        if (orphaned) this.classes.upsert(snapshot);
        if (previousClass === null) el.removeAttribute('class');
        else el.setAttribute('class', previousClass);
        if (previousStyle === null) el.removeAttribute('style');
        else el.setAttribute('style', previousStyle);
      },
    });
    this.#bumpRevision();
    this.notify(
      orphaned
        ? `Moved ${count} declarations onto ${labelFor(el)} and removed .${className}.`
        : `Moved ${count} declarations onto ${labelFor(el)}. .${className} still applies elsewhere.`,
      'success',
      { label: 'Undo', run: () => this.undo() },
    );
    return true;
  }

  /**
   * Copy a shared class under a new name and swap it in on one element.
   *
   * The other half of "stop sharing this". Inlining gives up the class entirely;
   * forking keeps a named, reusable rule but makes it this element's own, which is
   * what you want when the declarations are still a coherent thing — a variant —
   * rather than a handful of one-off values.
   *
   * Returns the new name so a panel showing the old one can follow it.
   */
  forkClass(name: string, el = this.store.value.selected, requested?: string): string | null {
    if (!el) return null;
    const entry = this.classes.get(name);
    if (!entry) {
      this.notify(`No readable rule defines .${name}, so there is nothing to copy.`, 'error');
      return null;
    }
    if (!el.classList.contains(entry.name)) {
      this.notify(`${labelFor(el)} does not have .${entry.name}.`, 'error');
      return null;
    }

    const className = entry.name;
    const asked = requested === undefined ? '' : normalizeClassName(requested);
    if (requested !== undefined && requested.trim() && !asked) {
      this.notify(`"${requested}" is not a valid class name.`, 'error');
      return null;
    }
    const forkName = asked || this.classes.uniqueName(className);
    if (forkName === className) {
      this.notify('The copy needs a different name.', 'error');
      return null;
    }
    if (this.classes.get(forkName)) {
      this.notify(`.${forkName} already exists. Pick another name.`, 'error');
      return null;
    }

    const previousClass = el.getAttribute('class');
    // In place of the original rather than appended, so the order of the element's
    // classes — and with it any specificity the author relied on — is preserved.
    const nextClass = Array.from(el.classList)
      .map((item) => (item === className ? forkName : item))
      .join(' ');
    /*
     * The class as its rules write it: the unconditional base, plus one rule per state and media
     * variant. The registry's record merges the variants into one (F4), so a copy made from it put
     * the phone padding on every size and lost every `:hover`.
     */
    const family = classFamily(className);
    const copy: DesignClass = {
      name: forkName,
      declarations: family.base.length ? toRecord(family.base) : { ...entry.declarations },
      label: prettifyClassName(forkName),
      description: entry.description,
      origin: 'user',
    };
    const variants = new Map<string, DesignRule>();
    for (const member of family.members) {
      const rule: DesignRule = {
        selector: `.${forkName}${member.state}`,
        declarations: toRecord(member.declarations),
        origin: 'user',
        ...(member.media ? { media: normalizeMedia(member.media) } : {}),
      };
      const key = designRuleKey(rule);
      const known = variants.get(key);
      variants.set(key, known
        ? { ...known, declarations: { ...known.declarations, ...rule.declarations } }
        : rule);
    }
    const variantRecords: ChangeRecord[] = [...variants.values()].map((rule) => ({
      id: nextChangeId(),
      kind: 'token-rule',
      summary: `Copy ${ruleName({ selector: rule.selector.replace(forkName, className), media: rule.media })} to ${ruleName(rule)}`,
      target: rule.selector,
      after: Object.entries(rule.declarations).map(([property, value]) => `${property}: ${value}`).join('; '),
      detail: { selector: rule.selector, ...mediaDetail(rule) },
      at: Date.now(),
    }));
    // Rules written for the class in combination stop reaching the element once it wears the copy.
    const elsewhere = [...new Set(
      this.elementModel(el).entries
        .map((one) => one.family)
        .filter((one) => one !== `.${className}` && mentionsClass(one, className)),
    )];
    const others = Math.max(0, (this.classes.usage().get(className) ?? 1) - 1);

    this.history.commit({
      label: `Fork .${className} as .${forkName}`,
      // A subject reduces a run to its net change, which is meaningless beside extra records.
      ...(variantRecords.length ? {} : { subject: `class-fork:${forkName}` }),
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Copy .${className} to .${forkName} and use it on ${labelFor(el)} alone`,
        target: selectorFor(el),
        source: nearestSourceRef(el),
        before: className,
        after: forkName,
        detail: Object.fromEntries(Object.entries(copy.declarations)),
        at: Date.now(),
      },
      ...(variantRecords.length ? { extraRecords: variantRecords } : {}),
      apply: () => {
        this.classes.upsert(copy);
        for (const rule of variants.values()) this.rules.upsert(rule);
        el.setAttribute('class', nextClass);
      },
      revert: () => {
        for (const key of variants.keys()) this.rules.remove(key);
        this.classes.remove(forkName);
        if (previousClass === null) el.removeAttribute('class');
        else el.setAttribute('class', previousClass);
      },
    });
    this.#bumpRevision();
    const done = others
      ? `Now on .${forkName}. Editing it no longer touches the ${others} other element${others === 1 ? '' : 's'} using .${className}.`
      : `Now on .${forkName}, a copy of .${className}.`;
    this.notify(
      elsewhere.length
        ? `${done} Rules written for .${className} elsewhere (${elsewhere.join(', ')}) stop applying here.`
        : done,
      elsewhere.length ? 'warn' : 'success',
      { label: 'Undo', run: () => this.undo() },
    );
    return forkName;
  }

  /* ---------------------------------------------------------------------- */
  /* Structure                                                              */
  /* ---------------------------------------------------------------------- */

  duplicate(el = this.store.value.selected): void {
    if (!isMutable(el)) return;
    const result = duplicateElement(el);
    if (!result) return;
    this.history.commit(result.command);
    // A clone is a new node, so it needs its own values; without this the copy of a
    // configured block would lose its editable props. The block *identity* needs no help —
    // it is an attribute, so `cloneNode` brought it along.
    const instance = this.#instances.get(el);
    if (instance) this.#instances.set(result.node, { ...instance, values: { ...instance.values } });
    this.select(result.node);
    this.notify('Duplicated.', 'success');
  }

  /**
   * Duplicate every selected element, one run of side-by-side members at a time (D8).
   *
   * A run is members that are each other's next element sibling; its copies go, in order, right
   * after the run's last member. Every copy therefore stays in its original's container. Putting
   * every copy after the last member moved the copy of a member in one container into another
   * one, and one copy after each original interleaved a contiguous selection (a a' b b').
   * One command for every run, so one undo step.
   */
  duplicateSelection(arg?: readonly HTMLElement[]): void {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    const roots = outermost(members).filter((el) => isMutable(el));
    if (roots.length === 0) return;
    if (roots.length === 1) {
      this.duplicate(roots[0]);
      return;
    }
    const runs = this.#runsOf(roots);
    const copies = runs.map((run) => run.map((el) => copyOfElement(el)));
    const command = insertNodeRuns(
      runs.map((run, i) => ({ reference: run.at(-1)!, nodes: copies[i] })),
      `Duplicate ${roots.length} elements`,
    );
    if (!command) return;
    // A refusal has already put the page back and said why.
    if (!this.history.commit(command)) return;
    const clones = copies.flat();
    roots.forEach((root, i) => this.#carryInstance(root, clones[i]));
    this.#selectNodes(clones);
    this.notify(`Duplicated ${roots.length} elements.`, 'success', {
      label: 'Undo',
      run: () => this.undo(),
    });
  }

  /** Elements in runs of next element siblings, in document order (the shape a duplicate keeps). */
  #runsOf(roots: readonly HTMLElement[]): HTMLElement[][] {
    const runs: HTMLElement[][] = [];
    for (const root of roots) {
      const run = runs.at(-1);
      if (run && run.at(-1)!.nextElementSibling === root) run.push(root);
      else runs.push([root]);
    }
    return runs;
  }

  /**
   * Select these elements, all of them, the first as the primary (the Grid card selects a row or
   * a column of a grid this way). Only selectable, changeable elements join a set of several.
   */
  selectElements(els: readonly HTMLElement[]): void {
    const nodes = inDocumentOrder([...new Set(els)].filter((el) => el.isConnected && isSelectable(el)));
    if (!nodes.length) return;
    this.#selectNodes(nodes);
  }

  /**
   * What Mod+C or Mod+X last took, held as detached copies rather than references.
   *
   * Taken at the moment of copying, the way any clipboard works: editing or deleting the
   * originals afterwards does not change what the next paste puts down. Kept on the engine and
   * not the system clipboard, so a paste rebuilds the elements exactly — markup through the
   * system clipboard would be re-parsed and sanitised on the way back in, and would lose the
   * block bookkeeping that `duplicate` carries across. In document order, one entry per copied
   * element; a new copy replaces the whole list.
   */
  #copied: CopiedEntry[] | null = null;

  /** Whether an element is waiting to be pasted. */
  get hasCopiedElement(): boolean {
    return this.#copied !== null;
  }

  /*
   * Take the copies, and tell the store how many there are.
   *
   * The one writer of the clipboard. Copy and cut both come here, and the store field is what
   * the menu watches: without it a menu open while Mod+C was pressed kept Paste disabled.
   */
  #snapshot(roots: readonly HTMLElement[]): void {
    this.#copied = roots.map((el) => {
      const instance = this.#instances.get(el);
      return {
        node: copyOfElement(el),
        instance: instance && { ...instance, values: { ...instance.values } },
      };
    });
    this.store.patch({ clipboardSize: roots.length });
  }

  /** A clone is a new node, so a configured block's values have to be carried across to it. */
  #carryInstance(from: HTMLElement, to: HTMLElement): void {
    const instance = this.#instances.get(from);
    if (instance) this.#instances.set(to, { ...instance, values: { ...instance.values } });
  }

  /*
   * Select what a paste or a duplicate just put down, all of it.
   *
   * Through `select` first, which ends a text edit and reveals the element, and then the whole
   * set through the one writer. Only selectable, mutable nodes join a set of several, which is
   * the selection's own invariant.
   */
  #selectNodes(nodes: readonly HTMLElement[]): void {
    if (!nodes.length) return;
    this.select(nodes[0]);
    if (nodes.length > 1) {
      this.#setSelection(
        nodes[0],
        nodes.filter((node) => isSelectable(node) && isMutable(node)),
      );
    }
  }

  /** Copy an element so `pasteElement` can put it down after any other. */
  copyElement(el = this.store.value.selected): boolean {
    if (!el || !el.isConnected || el === document.body || el === document.documentElement) return false;
    this.#snapshot([el]);
    this.notify(`Copied ${labelFor(el)}.`, 'success');
    return true;
  }

  /**
   * Copy every selected element, outermost first, and keep the selection.
   *
   * A member inside another member travels with it, so it is not copied twice. The page itself
   * is never copied. The selection stays as it was: copying changes nothing on the page, and a
   * collapse here closed the menu the user had just used.
   */
  copySelection(arg?: readonly HTMLElement[]): boolean {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    const roots = outermost(members).filter(
      (el) => el !== document.body && el !== document.documentElement,
    );
    if (roots.length === 0) return false;
    if (roots.length === 1) return this.copyElement(roots[0]);
    this.#snapshot(roots);
    this.notify(`Copied ${roots.length} elements.`, 'success');
    return true;
  }

  /**
   * Put fresh copies of the copied elements right after `el`, and select them.
   *
   * After, because that is where Mod+D puts a duplicate and where the next thing in reading
   * order goes. `<body>` has no "after", so there they go in last. Each paste is its own copy,
   * so pasting twice gives independent elements. Returns the first of them.
   */
  pasteElement(el = this.store.value.selected): HTMLElement | null {
    const copied = this.#copied;
    if (!copied) {
      this.notify(NOTHING_TO_PASTE, 'info');
      return null;
    }
    if (!el || !el.isConnected) return null;
    const nodes = copied.map((entry) => entry.node.cloneNode(true) as HTMLElement);
    const position = el === document.body || el === document.documentElement ? 'lastChild' : 'after';
    const reference = el === document.documentElement ? document.body : el;
    const label = nodes.length === 1 ? `Paste ${labelFor(nodes[0])}` : `Paste ${nodes.length} elements`;
    const command = insertNodes(reference, position, nodes, label);
    // A refused commit has already said why, and taken the nodes back out.
    if (!command || !this.history.commit(command)) return null;
    this.#restoreInstances(copied, nodes);
    this.#selectNodes(nodes);
    if (nodes.length === 1) this.notify(`Pasted ${labelFor(nodes[0])}.`, 'success');
    else {
      this.notify(`Pasted ${nodes.length} elements.`, 'success', {
        label: 'Undo',
        run: () => this.undo(),
      });
    }
    return nodes[0];
  }

  #restoreInstances(
    copied: readonly CopiedEntry[],
    nodes: readonly HTMLElement[],
  ): void {
    copied.forEach((entry, i) => {
      if (entry.instance) {
        this.#instances.set(nodes[i], { ...entry.instance, values: { ...entry.instance.values } });
      }
    });
  }

  /**
   * Paste after the selection (Mod+V, and the menu's Paste below).
   *
   * With several members the target is the last of the outermost ones in document order (D1):
   * after a nested last member would land inside its parent, which is also selected.
   */
  pasteBelow(arg?: readonly HTMLElement[]): HTMLElement | null {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    if (members.length === 0) return null;
    return this.pasteElement(outermost(members).at(-1)!);
  }

  /**
   * Replace the selection with fresh copies of the copied elements (Mod+Shift+R, as in Figma).
   *
   * The copies go in once, where the first outermost member was, and every outermost member is
   * removed (D2): "replace each" would put down every copy at every member. One undo step, and
   * the copies become the selection.
   *
   * The page-body refusal is checked before the clipboard, because copying something does not
   * make the body replaceable, so that is the reason that lasts. The menu says the same.
   */
  pasteReplace(arg?: readonly HTMLElement[]): HTMLElement | null {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    const roots = outermost(members);
    if (roots.length === 0) return null;
    if (roots.some((root) => !isMutable(root))) {
      this.notify(CANNOT_BE_REPLACED, 'info');
      return null;
    }
    const copied = this.#copied;
    if (!copied) {
      this.notify(NOTHING_TO_PASTE, 'info');
      return null;
    }
    this.endTextEdit(true);
    this.cancelPreview();
    const nodes = copied.map((entry) => entry.node.cloneNode(true) as HTMLElement);
    const command =
      roots.length === 1
        ? insertNodes(roots[0], 'replace', nodes, `Replace ${labelFor(roots[0])}`)
        : replaceElements(roots, nodes, `Replace ${roots.length} elements`);
    // A refused commit has already put the page back and said why.
    if (!command || !this.history.commit(command)) return null;
    this.#restoreInstances(copied, nodes);
    this.#selectNodes(nodes);
    this.notify(
      roots.length === 1 ? `Replaced ${labelFor(roots[0])}.` : `Replaced ${roots.length} elements.`,
      'success',
      { label: 'Undo', run: () => this.undo() },
    );
    return nodes[0];
  }

  /**
   * Copy the selection and delete it, as one undo step (Mod+X).
   *
   * Eligibility is checked first, so a refusal leaves the clipboard alone. The clipboard is not
   * part of history, so the copy and the delete are one step, and the file sees a deletion,
   * which is what the records say. A delete the history refuses puts the earlier clipboard back:
   * a cut that removed nothing must not have replaced what the user copied before.
   */
  cutSelection(arg?: readonly HTMLElement[]): boolean {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    const roots = outermost(members);
    if (roots.length === 0) return false;
    if (roots.length === 1) {
      if (!isMutable(roots[0])) {
        this.notify(NOT_ON_THE_BODY, 'info');
        return false;
      }
    } else {
      const verdict = deleteEligibility(roots);
      if (!verdict.ok) {
        this.notify(verdict.reason, 'info');
        return false;
      }
    }
    const previous = this.#copied;
    const previousSize = this.store.value.clipboardSize;
    this.#snapshot(roots);
    if (this.#removeMembers(roots, 'Cut')) return true;
    this.#copied = previous;
    this.store.patch({ clipboardSize: previousSize });
    return false;
  }

  /* ---------------------------------------------------------------------- */
  /* Splitting at double line breaks                                        */
  /* ---------------------------------------------------------------------- */

  /**
   * Every run of double breaks under `root` the editor may reshape.
   *
   * The block is looked for all the way up to `<body>`, not only inside `root`: when the element
   * being edited is an inline one, the paragraph around it is what a blank line splits.
   */
  breakRuns(root: HTMLElement = document.body, options: { allowTrailing?: boolean } = {}): BreakRun[] {
    if (!root?.isConnected) return [];
    return findBreakRuns(root, {
      limit: document.body,
      allowTrailing: options.allowTrailing,
      accept: (block) => this.#mayReshape(block),
    });
  }

  /**
   * Whether a split may touch this element.
   *
   * Content the page's own code renders is left alone: the file does not hold it, so a split could
   * not be saved and the next render would put the breaks back anyway.
   */
  #mayReshape(block: HTMLElement): boolean {
    if (!isMutable(block)) return false;
    const rendered = this.provenanceOf(block);
    return !rendered || rendered.confidence === 'possible';
  }

  /**
   * Split at the double break that `br` belongs to, from the divider's Split button.
   *
   * Inside a text edit the edit is committed first and picked up again where the caret was, so the
   * typing so far and the split are two undo steps, in the order they happened.
   */
  splitAtBreak(br: HTMLBRElement): HTMLElement | null {
    const editing = this.store.value.textEditing;
    const inEdit = Boolean(editing?.contains(br));
    const root = inEdit ? editing! : (br.parentElement ?? document.body);
    const run = this.breakRuns(root, { allowTrailing: inEdit }).find((one) => one.breaks.includes(br));
    if (!run) return null;
    const created = inEdit ? this.#splitDuringEdit([run]) : this.#commitSplit([run]);
    if (!created?.length) return null;
    if (!inEdit) this.select(run.block);
    return created[0];
  }

  /** Split every run in the page. Returns how many elements were split. */
  splitAllBreaks(label = 'Split at double line breaks'): number {
    this.endTextEdit(true);
    const runs = this.breakRuns(document.body);
    return this.#commitSplit(runs, label)?.length ?? 0;
  }

  /**
   * Turn automatic splitting on or off, as one undoable change.
   *
   * Turning it on also splits every double break already in the page, in the same undo step: the
   * setting is a promise about the page, and it should be true the moment it is made. Undo takes
   * the splits back and the setting with them.
   */
  /**
   * Preview the page at `width` CSS px, or at the window's own with null ("Actual").
   *
   * Null or an integer in 200–4000; anything else returns false and changes nothing, as does a page
   * that refuses the evaluator. Touches no history, change set or revision: a preview is a view.
   */
  setPreviewWidth(width: number | null): boolean {
    if (width !== null && (!Number.isInteger(width) || width < MIN_VIEWPORT || width > MAX_VIEWPORT)) {
      return false;
    }
    const before = this.store.value.previewWidth;
    if (!this.viewport.set(width)) return false;
    const now = this.viewport.width;
    // A new width brings the label back even after it was closed: it is the only thing on screen
    // saying the page is not shown at the window's own width.
    if (now !== before) {
      // A new width's size is picked again: what the panel was told at the old one goes with it.
      this.#editCondition = null;
      this.store.patch({ previewWidth: now, previewLabel: true, allSizes: 0, sizeNoteWidth: null });
    } else this.store.patch({ previewWidth: now });
    return true;
  }

  /**
   * The size a preview at the current width edits by default: the one the Styles panel picks and
   * a gesture on the page writes at. Null at Actual, or a width no size covers.
   */
  previewSize(): SizeSlot | null {
    return slotAtWidth(slotsWith(this.settings.value.viewportSizes), this.viewport.width);
  }

  /** The toolbar said where edits go at the current width (see `sizeNoteWidth`). */
  noteSizePick(): void {
    this.store.patch({ sizeNoteWidth: this.viewport.width });
  }

  /**
   * "Edit for all sizes": edits go to Base while the preview stays where it is, until the next
   * width or a size picked by hand. Touches no history: it is where the next edit goes.
   */
  editForAllSizes(): void {
    this.#editCondition = 'base';
    this.store.patch({ allSizes: this.store.value.allSizes + 1 });
  }

  /**
   * Scale a preview wider than the room beside the dock down to fit (the default), or show it at
   * 100% with the page scrolling sideways. Kept across widths; no history, nothing saved.
   */
  setPreviewFit(fit: boolean): void {
    this.viewport.setFit(fit);
  }

  /**
   * Add a viewport size of the user's own, as one undoable change that travels in the seed.
   *
   * The `setSplitDoubleBreaks` pattern: a `block` record for the settings, so the page counts as
   * changed and the save writes it. False for an invalid width, a preset's width, one already
   * listed, or a full list.
   */
  addViewportSize(width: number): boolean {
    const current = this.settings.value.viewportSizes;
    if (current.length >= MAX_CUSTOM_SIZES || current.includes(width)) return false;
    const next = viewportSizesOf([...current, width]);
    if (!next?.includes(width)) return false;
    this.#commitViewportSizes(next, `Add the ${width}px viewport size`);
    return true;
  }

  /**
   * The preview bar's sizes, from the page's media queries and the settings: every size, shown or
   * hidden, by width. See `core/viewports.ts`.
   */
  viewports(): Viewport[] {
    return viewportList(
      this.settings.value.viewportSizes,
      this.settings.value.viewportEdits,
      collectPageMedia().map((one) => one.media),
    );
  }
  /**
   * Keep an edited list of sizes (the viewport sizes panel, as it is edited), as one undoable change
   * that travels in the seed: the user's own sizes, and which sizes are shown at which width. Changes
   * under one `mergeKey` in a row are one undo step: a width dragged through many values. False when
   * it changes nothing.
   */
  applyViewports(list: readonly Viewport[], mergeKey?: string): boolean {
    const { viewportSizes, viewportEdits } = viewportSettingsOf(list);
    const sizes = viewportSizesOf(viewportSizes) ?? [];
    const edits = viewportEditsOf(viewportEdits) ?? [];
    const before = this.settings.value;
    if (sameSetting(sizes, before.viewportSizes) && sameSetting(edits, before.viewportEdits)) return false;
    const previous = { viewportSizes: before.viewportSizes, viewportEdits: before.viewportEdits };
    const label = 'Change the viewport sizes';
    this.history.commit({
      label,
      ...(mergeKey ? { mergeKey } : {}),
      record: {
        id: nextChangeId(),
        kind: 'block',
        summary: label,
        target: 'settings',
        detail: { block: 'settings', setting: 'viewports', value: JSON.stringify({ viewportSizes: sizes, viewportEdits: edits }) },
        at: Date.now(),
      },
      apply: () => {
        this.settings.set({ viewportSizes: sizes, viewportEdits: edits });
      },
      revert: () => {
        this.settings.set(previous);
      },
    });
    this.#bumpRevision();
    return true;
  }
  #commitViewportSizes(next: readonly number[], label: string): void {
    const previous = this.settings.value.viewportSizes;
    this.history.commit({
      label,
      record: {
        id: nextChangeId(),
        kind: 'block',
        summary: label,
        target: 'settings',
        detail: { block: 'settings', setting: 'viewportSizes', value: JSON.stringify(next) },
        at: Date.now(),
      },
      apply: () => {
        this.settings.set({ viewportSizes: next });
      },
      revert: () => {
        this.settings.set({ viewportSizes: previous });
      },
    });
    this.#bumpRevision();
  }

  setSplitDoubleBreaks(on: boolean): void {
    const previous = this.settings.value.splitDoubleBreaks;
    if (previous === on) return;
    this.endTextEdit(true);
    const sweep = on ? splitAtBreaks(this.breakRuns(document.body), 'Split at double line breaks') : null;
    const record: ChangeRecord = {
      id: nextChangeId(),
      // `block`, because the seed is where it is written, beside the library.
      kind: 'block',
      summary: on
        ? 'Turn on splitting automatically at double line breaks'
        : 'Turn off splitting automatically at double line breaks',
      target: 'settings',
      detail: { block: 'settings', setting: 'splitDoubleBreaks', value: String(on) },
      at: Date.now(),
    };
    const sweepRecords = sweep ? [sweep.command.record, ...(sweep.command.extraRecords ?? [])] : [];
    this.history.commit({
      label: on ? 'Split automatically' : 'Stop splitting automatically',
      record,
      extraRecords: sweepRecords,
      apply: () => {
        this.settings.set({ splitDoubleBreaks: on });
        sweep?.command.apply();
      },
      revert: () => {
        this.settings.set({ splitDoubleBreaks: previous });
      },
    });
    this.#bumpRevision();
    const split = sweep?.created.length ?? 0;
    this.notify(
      on
        ? `Double line breaks now split automatically${split ? `. Split ${split} element${split === 1 ? '' : 's'} already in the page` : ''}.`
        : 'Double line breaks are no longer split automatically.',
      'success',
      { label: 'Undo', run: () => this.undo() },
    );
  }

  /** Whether the page has been checked for double breaks since the setting was found on. */
  #sweptOnLoad = false;

  /**
   * Split what the page arrived with, once, when automatic splitting came with its seed.
   *
   * Run when editing starts rather than at mount: the editor does not reshape a page nobody is
   * editing, and by then a compressed seed has had time to land. One undo step, announced.
   */
  async #sweepOnLoad(): Promise<void> {
    await this.whenReady();
    if (this.#sweptOnLoad || this.#destroyed || !this.store.value.editing) return;
    this.#sweptOnLoad = true;
    if (!this.settings.value.splitDoubleBreaks) return;
    const count = this.splitAllBreaks('Split at double line breaks');
    if (!count) return;
    this.notify(
      `Split ${count} element${count === 1 ? '' : 's'} at double line breaks, because “Split automatically” is on.`,
      'info',
      { label: 'Undo', run: () => this.undo() },
    );
  }

  #commitSplit(runs: readonly BreakRun[], label?: string): HTMLElement[] | null {
    const result = splitAtBreaks(runs, label);
    if (!result || !this.history.commit(result.command)) return null;
    this.#bumpRevision();
    return result.created;
  }

  /**
   * Split inside the live text edit, and carry on editing where the caret was.
   *
   * The caret is held as a node and an offset rather than as a live `Range`: a live range snaps
   * to the parent of any node moved out from under it, and the split moves exactly the text the
   * caret is usually in. Text nodes keep their identity through the move, so the plain pair still
   * points at the right place afterwards.
   */
  #splitDuringEdit(runs: readonly BreakRun[]): HTMLElement[] | null {
    const host = this.store.value.textEditing;
    if (!host) return null;
    const selection = getSelection();
    const node = selection?.rangeCount ? selection.focusNode : null;
    const offset = selection?.focusOffset ?? 0;
    // Which piece the caret will be in, read before the split moves anything.
    const pieceIndex = node
      ? runs.reduce((found, run, index) => {
        const cut = document.createRange();
        cut.setStartAfter(run.breaks[run.breaks.length - 1]);
        return run.block.contains(node) && cut.comparePoint(node, offset) >= 0 ? index : found;
      }, -1)
      : -1;

    this.endTextEdit(true);
    const created = this.#commitSplit(runs);
    if (!created) {
      if (host.isConnected) this.beginTextEdit(host);
      return null;
    }

    const piece = pieceIndex >= 0 ? created[pieceIndex] : null;
    const target =
      piece && !host.contains(piece) ? piece : host.isConnected ? host : (created[0] ?? null);
    if (!target) return created;
    this.beginTextEdit(target, 'leave-selection');
    target.focus({ preventScroll: true });
    const caret = document.createRange();
    if (node instanceof Text && node.isConnected && target.contains(node)) {
      caret.setStart(node, Math.min(offset, node.length));
    } else if (piece && target.contains(piece)) {
      caret.setStart(piece, 0);
    } else if (piece === target) {
      caret.setStart(target, 0);
    } else {
      caret.selectNodeContents(target);
      caret.collapse(false);
    }
    caret.collapse(true);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(caret);
    return created;
  }

  remove(el = this.store.value.selected): void {
    if (!isMutable(el)) return;
    this.#removeMembers([el], 'Delete');
  }

  /*
   * Delete the roots as one undo step, select the survivor, and say so. Shared by delete and cut.
   *
   * One root is the single-element path: the next sibling, else the previous, else the
   * container, and no text-edit or preview handling, as `remove` always had it. Several walk the
   * survivor past every root first, because afterwards the siblings are gone and there is nothing
   * left to measure from. A cut is the same deletion relabelled: the records stay `delete`
   * records, because a deletion is what the file sees. The selection moves and the toast shows
   * only when the history accepted the command: `remove` used to ignore a refusal, and still
   * moved the selection and said "Deleted" for an element that was back on the page.
   */
  #removeMembers(roots: readonly HTMLElement[], verb: 'Delete' | 'Cut'): boolean {
    const done = verb === 'Cut' ? 'Cut' : 'Deleted';
    const relabel = (command: Command): Command =>
      verb === 'Cut' ? { ...command, label: command.label.replace(/^Delete/, 'Cut') } : command;
    if (roots.length === 1) {
      const el = roots[0];
      const next = nextSibling(el) ?? previousSibling(el) ?? selectableParent(el);
      const command = removeElement(el);
      if (!command) return false;
      if (!this.history.commit(relabel(command))) return false;
      this.select(next);
      this.notify(`${done} ${labelFor(el)}.`, 'info', {
        label: 'Undo',
        run: () => this.undo(),
      });
      return true;
    }
    this.endTextEdit(true);
    this.cancelPreview();
    const gone = (el: HTMLElement): boolean => roots.some((r) => r === el || r.contains(el));
    const last = roots.at(-1)!;
    const walk = (step: (el: HTMLElement) => HTMLElement | null): HTMLElement | null => {
      let r = step(last);
      while (r && gone(r)) r = step(r);
      return r;
    };
    const next = walk(nextSibling) ?? walk(previousSibling) ?? walk(selectableParent);
    const command = removeElements(roots);
    if (!command) return false;
    if (!this.history.commit(relabel(command))) return false;
    this.select(next);
    this.notify(`${done} ${roots.length} elements.`, 'info', {
      label: 'Undo',
      run: () => this.undo(),
    });
    return true;
  }

  wrap(wrapperHTML: string, el = this.store.value.selected): void {
    if (!isMutable(el)) return;
    const result = wrapElement(el, wrapperHTML);
    if (!result) {
      this.notify('That wrapper markup could not be used.', 'error');
      return;
    }
    this.history.commit(result.command);
    this.select(result.wrapper);
    this.notify('Wrapped in a new container.', 'success');
  }

  /*
   * Group actions.
   *
   * Every one starts from the same member list: deduplicated, connected, in document order. The
   * dedupe is not tidiness. A repeated element counted twice, so [t1, t1] read "Deleted 2
   * elements" for one paragraph, and [m1, m1] moved m1's children into itself and then removed
   * it. One member falls through to the single-element method with that element passed
   * explicitly, because `wrap` and `remove` default a missing element to the primary, and none
   * means nothing, never "whatever is selected".
   */

  /** What the members may do, for the menu to show and explain. The engine checks again. */
  groupActions(arg?: readonly HTMLElement[]): GroupActions {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    return {
      wrap: wrapEligibility(members),
      merge: mergeEligibility(members, (el) => this.#mayReshape(el)),
      delete: deleteEligibility(members),
      saveBlock: saveBlockEligibility(outermost(members)),
    };
  }

  /** Wrap the members in one new container where the first of them is, and select it (DP-1c). */
  wrapSelection(wrapperHTML: string, arg?: readonly HTMLElement[]): HTMLElement | null {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    if (members.length === 0) return null;
    if (members.length === 1) {
      this.wrap(wrapperHTML, members[0]);
      return this.store.value.selected;
    }
    const verdict = wrapEligibility(members);
    if (!verdict.ok) {
      this.notify(verdict.reason, 'info');
      return null;
    }
    this.endTextEdit(true);
    this.cancelPreview();
    const result = wrapElements(members, wrapperHTML);
    if (!result) {
      this.notify('That wrapper markup could not be used.', 'error');
      return null;
    }
    // A refusal has already put the page back and said why; the set was never touched.
    if (!this.history.commit(result.command)) return null;
    this.select(result.wrapper);
    this.notify(`Wrapped ${members.length} elements in a new container.`, 'success');
    return result.wrapper;
  }

  /** Fold the later members' contents into the first, remove them, and select the first. */
  mergeSelection(arg?: readonly HTMLElement[]): HTMLElement | null {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    // Nothing to merge with one member; the menu never offers it, so no toast either.
    if (members.length < 2) return null;
    const verdict = mergeEligibility(members, (el) => this.#mayReshape(el));
    if (!verdict.ok) {
      this.notify(verdict.reason, 'info');
      return null;
    }
    this.endTextEdit(true);
    this.cancelPreview();
    const result = mergeElements(members);
    if (!result) return null;
    if (!this.history.commit(result.command)) return null;
    this.select(result.element);
    this.notify(
      `Merged ${members.length} elements.${result.droppedAttributes ? " Kept the first element's attributes." : ''}`,
      'success',
      { label: 'Undo', run: () => this.undo() },
    );
    return result.element;
  }

  /** Delete the members as one undo step, then select the nearest survivor, as `remove` does. */
  removeSelection(arg?: readonly HTMLElement[]): void {
    const members = inDocumentOrder([...new Set(arg ?? this.selection)].filter((el) => el.isConnected));
    if (members.length === 0) return;
    if (members.length === 1) {
      this.remove(members[0]);
      return;
    }
    // A child goes with its parent, so [parent, child] is one deletion and reads as one (DP-8).
    const roots = outermost(members);
    if (roots.length === 1) {
      this.remove(roots[0]);
      return;
    }
    const verdict = deleteEligibility(roots);
    if (!verdict.ok) {
      this.notify(verdict.reason, 'info');
      return;
    }
    this.#removeMembers(roots, 'Delete');
  }

  unwrap(el = this.store.value.selected): void {
    if (!isMutable(el)) return;
    const command = unwrapElement(el);
    if (!command) {
      /*
       * Empty, not childless. Text counts as something to keep, so the only element this
       * refuses now is one with nothing inside it at all — and for that the honest suggestion
       * is deleting it, because unwrapping and deleting are the same operation on an empty tag.
       */
      this.notify('This element is empty, so unwrapping it would just delete it.', 'info');
      return;
    }
    const parent = selectableParent(el);
    this.history.commit(command);
    this.select(parent);
  }

  move(direction: 'up' | 'down' | 'out' | 'in', el = this.store.value.selected): void {
    if (!isMutable(el)) return;
    const command = this.#buildMove(el, direction);
    if (!command) {
      this.notify('There is nowhere to move this element.', 'info');
      return;
    }
    // Animate the reorder the same way dragging does. Holding ⇧↑ to walk an
    // element up a list is otherwise a series of jumps with nothing to show which
    // element actually moved.
    const rects = captureRects(neighbourhood(el.parentNode, el.parentNode?.parentNode));
    this.history.commit(command);
    // The selection outline has to ride the glide rather than jump to where the
    // element will end up, so the chrome is re-measured for its whole duration.
    this.#followReflow(playFlip(rects));
    this.#bumpGeometry();
  }

  #buildMove(el: HTMLElement, direction: 'up' | 'down' | 'out' | 'in'): Command | null {
    const parent = el.parentNode;
    if (!parent) return null;
    switch (direction) {
      case 'up': {
        const previous = el.previousElementSibling;
        return previous ? moveElement(el, parent, previous, 'Move up') : null;
      }
      case 'down': {
        const next = el.nextElementSibling;
        return next ? moveElement(el, parent, next.nextSibling, 'Move down') : null;
      }
      case 'out': {
        if (parent instanceof ShadowRoot) {
          const host = parent.host;
          return host.parentNode ? moveElement(el, host.parentNode, host, 'Move out') : null;
        }
        const grandparent = (parent as Element).parentNode;
        return grandparent ? moveElement(el, grandparent, parent as Element, 'Move out') : null;
      }
      case 'in': {
        const target = el.nextElementSibling ?? el.previousElementSibling;
        if (!(target instanceof HTMLElement) || !acceptsChildren(target)) return null;
        return moveElement(el, target, target.firstChild, 'Move into');
      }
      default:
        return null;
    }
  }

  async insertBlock(
    block: LibraryBlock,
    props: Record<string, unknown>,
    anchor?: InsertAnchor,
  ): Promise<HTMLElement | null> {
    const target = anchor ?? this.store.value.insertAnchor ?? this.#defaultAnchor();
    if (!target) {
      this.notify('Select an element first, then choose where to insert.', 'error');
      return null;
    }
    if (target.position === 'replace' && !isMutable(target.reference)) {
      this.notify(`${labelFor(target.reference)} cannot be replaced.`, 'error');
      return null;
    }
    try {
      const cssBefore = this.library.css;
      const { nodes } = await this.library.instantiate(block, props);
      if (!nodes.length) {
        this.notify('That block produced no markup.', 'error');
        return null;
      }
      const replacing = target.position === 'replace' ? labelFor(target.reference) : null;
      return this.#commitBlockNodes(block, nodes, props, target, cssBefore, {
        label: replacing ? `Replace with ${block.name}` : `Insert ${block.name}`,
        message: replacing ? `Replaced ${replacing} with ${block.name}.` : `Inserted ${block.name}.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[html-editor-overlay] insert failed', error);
      this.notify(`Could not insert ${block.name}: ${message}`, 'error');
      return null;
    }
  }

  /**
   * Turn an element into a block, carrying its content into the block's places for it.
   *
   * Headings go to the block's heading, paragraphs to its paragraphs, links and images to its
   * links and images — by tag, then by kind, then by order — and where the block declares a prop
   * for a place the words become that prop's value, so the result is a real instance of the block.
   * Content with no place of its own is added beside a place of the same kind, or joined to the
   * last one that took text. A block with no places at all receives the old content whole.
   *
   * One undo step, like any replacement.
   */
  async turnInto(block: LibraryBlock, el = this.store.value.selected): Promise<HTMLElement | null> {
    if (!isMutable(el)) {
      if (el) this.notify(`${labelFor(el)} cannot be replaced.`, 'error');
      return null;
    }
    const from = labelFor(el);
    try {
      const cssBefore = this.library.css;
      const plan = planTurnInto(
        el,
        block,
        (one, values) => this.library.expand(one, values),
        this.library.defaultProps(block),
      );
      const { nodes } = await this.library.instantiate(block, plan.values);
      if (!nodes.length) {
        this.notify('That block produced no markup.', 'error');
        return null;
      }
      const dropped = applyTurnInto(plan, nodes);
      finishTurnInto(nodes);
      return this.#commitBlockNodes(block, nodes, plan.values, { reference: el, position: 'replace' }, cssBefore, {
        label: `Turn ${from} into ${block.name}`,
        message: dropped
          ? `Turned ${from} into ${block.name}. ${dropped} piece${dropped === 1 ? '' : 's'} of content had nowhere to go — Undo brings ${dropped === 1 ? 'it' : 'them'} back.`
          : `Turned ${from} into ${block.name}.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[html-editor-overlay] turn into failed', error);
      this.notify(`Could not turn ${from} into ${block.name}: ${message}`, 'error');
      return null;
    }
  }

  /** Put built block nodes into the page as one undoable change, and tie them to their block. */
  #commitBlockNodes(
    block: LibraryBlock,
    nodes: HTMLElement[],
    props: Record<string, unknown>,
    target: InsertAnchor,
    cssBefore: string,
    words: { label: string; message: string },
  ): HTMLElement | null {
    // Before the insertion, like `BLOCK_ATTR`: a fresh insertion is serialized whole.
    this.#markParts(nodes, block);
    const command = insertNodes(target.reference, target.position, nodes, words.label);
    if (!command) return null;

    /*
     * Instantiating a block can add one new managed stylesheet segment. Keep that CSS side effect
     * in the same undo step as the insertion, but expose it with the existing token-rule
     * vocabulary so the Save modal describes it alongside authored CSS rules.
     */
    const generatedBlockCSS = this.library.css.startsWith(cssBefore)
      ? this.library.css.slice(cssBefore.length).trim()
      : '';
    if (generatedBlockCSS) {
      const selector = `[data-heo-block="${block.id}"]`;
      command.extraRecords = [{
        id: nextChangeId(),
        kind: 'token-rule',
        summary: `Add CSS rule ${selector}`,
        target: selector,
        after: generatedBlockCSS,
        detail: { selector, block: block.name },
        at: Date.now(),
      }];
    }
    // A refused change has already said why and put the page back.
    if (!this.history.commit(command)) return null;
    // Remember what the block was configured with, so the props panel can offer
    // the same form again instead of leaving the values write-once — and so this
    // element can be found again when the template it came from changes.
    this.#linkInstance(nodes[0], block, props);
    this.store.patch({ insertAnchor: null });
    this.select(nodes[0]);
    this.notify(words.message, 'success', { label: 'Undo', run: () => this.undo() });
    return nodes[0];
  }

  insertMarkup(html: string, anchor?: InsertAnchor): HTMLElement | null {
    const target = anchor ?? this.store.value.insertAnchor ?? this.#defaultAnchor();
    if (!target) return null;
    if (target.position === 'replace' && !isMutable(target.reference)) {
      this.notify(`${labelFor(target.reference)} cannot be replaced.`, 'error');
      return null;
    }
    const result = insertHTML(target.reference, target.position, html);
    if (!result) {
      this.notify('That markup could not be inserted.', 'error');
      return null;
    }
    this.history.commit(result.command);
    this.store.patch({ insertAnchor: null });
    this.select(result.nodes[0]);
    return result.nodes[0];
  }

  replaceMarkup(html: string, el = this.store.value.selected): boolean {
    if (!isMutable(el)) return false;
    const result = replaceElement(el, html);
    if (!result) {
      this.notify('That markup has no root element.', 'error');
      return false;
    }
    this.history.commit(result.command);
    this.select(result.node);
    this.notify('Markup replaced.', 'success');
    return true;
  }

  retag(tagName: string, el = this.store.value.selected): boolean {
    if (!isMutable(el)) return false;
    const result = retagElement(el, tagName);
    if (!result) {
      this.notify(`Cannot change this element to <${tagName}>.`, 'error');
      return false;
    }
    this.history.commit(result.command);
    this.select(result.node);
    return true;
  }

  /* ---------------------------------------------------------------------- */
  /* Block instances                                                        */
  /* ---------------------------------------------------------------------- */

  /**
   * Tie an element to the block it came from.
   *
   * Two halves, in two places, for two different reasons. The block's *identity* goes into
   * the markup, because it has to be findable — both across the page, so every instance of a
   * template can be updated at once, and across a node being replaced, so selecting the
   * element again still knows what it is. The prop *values* stay in a `WeakMap`, because they
   * are the editor's private notes about this one node and nobody's markup should carry them.
   *
   * Unconditional, which it did not used to be. This returned early for a block that declared
   * no props, on the reasonable-looking grounds that there was nothing to remember — but the
   * record is what makes an element *a block* as far as the rest of the editor is concerned,
   * so a block with no props was inserted and then immediately forgotten. Its Component
   * section never appeared, and there was nothing to sync it back to. An instance with no
   * values is a perfectly ordinary thing; it is `{}`, not absent.
   */
  /**
   * Restore the non-serialized bookkeeping for blocks that arrived with the page or a seed.
   *
   * The data attribute makes an instance discoverable, but the WeakMap carries the CSS version
   * that sync uses to tell an old rendered page from an acknowledged one. Register both without
   * rebuilding markup: the page already owns these nodes and their text.
   */
  #hydrateBlockInstances(): void {
    /*
     * Part hooks too. A part is styling, not an instance, so it adds no `#instances` entry — but a
     * part whose first root was deleted still needs its block's CSS, or the next library write
     * would regenerate the sheet without it. `ensureCSS` is idempotent per block.
     */
    for (const node of Array.from(document.querySelectorAll(`[${BLOCK_PART_ATTR}]`))) {
      if (!(node instanceof HTMLElement) || !node.isConnected || node.closest(`[${IGNORE_ATTR}]`)) {
        continue;
      }
      const block = this.library.get(node.getAttribute(BLOCK_PART_ATTR) ?? '');
      if (block) this.library.ensureCSS(block);
    }
    for (const node of Array.from(document.querySelectorAll(`[${BLOCK_ATTR}]`))) {
      if (!(node instanceof HTMLElement) || !node.isConnected || node.closest(`[${IGNORE_ATTR}]`)) {
        continue;
      }
      const id = node.getAttribute(BLOCK_ATTR);
      if (!id) continue;
      const block = this.library.get(id);
      if (!block) continue;

      this.library.ensureCSS(block);
      if (this.#instances.has(node)) continue;
      this.#instances.set(node, {
        blockId: block.id,
        values: this.library.defaultProps(block),
        css: block.css ?? '',
      });
    }
  }

  /**
   * Tell the user, once, about web component blocks an earlier version stored.
   *
   * They are dropped by the library on load; their page markup is left alone.
   */
  #reportDroppedLegacyBlocks(): void {
    const names = this.library.takeDroppedLegacy();
    if (!names.length) return;
    const n = names.length;
    console.warn('[html-editor-overlay] dropped web component blocks', names);
    this.notify(
      `${n} web component block${n === 1 ? '' : 's'} from an earlier version ${n === 1 ? 'was' : 'were'} not loaded (${names.join(', ')}). Blocks are HTML and CSS only now.`,
      'info',
    );
  }
  /**
   * Hook an instance's second and later top-level elements to its block, before they enter the
   * page, so the block's CSS reaches every root. The first keeps `BLOCK_ATTR`, the identity.
   */
  #markParts(nodes: readonly HTMLElement[], block: LibraryBlock): void {
    nodes.forEach((node, index) => {
      if (index === 0) node.removeAttribute(BLOCK_PART_ATTR);
      else node.setAttribute(BLOCK_PART_ATTR, block.id);
    });
  }
  #linkInstance(
    el: HTMLElement,
    block: LibraryBlock,
    props: Record<string, unknown> = {},
  ): void {
    const values: Record<string, string> = {};
    for (const [name, spec] of Object.entries(block.props ?? {})) {
      values[name] = String(props[name] ?? spec.default ?? '');
    }
    el.setAttribute(BLOCK_ATTR, block.id);
    this.#instances.set(el, { blockId: block.id, values, css: block.css ?? '' });
  }

  /**
   * The block an element came from, with the props it was built with.
   *
   * Returns nothing for elements that never came from one, which is most of the page — the
   * props panel falls back to attributes there.
   *
   * The attribute is consulted when the map has nothing, and that is what makes the answer
   * durable rather than merely usual. Rewriting an ancestor's markup reparses this element
   * into a new node, and a map keyed on the old one has no idea; the attribute rode along in
   * the markup. What is lost in that case is the values, so they fall back to the block's own
   * defaults — the honest answer, and the same one the insert form would have offered.
   */
  blockInstance(el: HTMLElement | null): BlockInstance | null {
    if (!el) return null;
    const entry = this.#instances.get(el);
    const id = entry?.blockId ?? el.getAttribute(BLOCK_ATTR);
    if (!id) return null;
    const block = this.library.get(id);
    if (!block) return null;
    return {
      block,
      values: entry ? { ...entry.values } : this.library.defaultProps(block),
      // How it got here, which is the difference between "Inserted as" and "Saved as". Read
      // off the insertion marker rather than remembered separately, so it survives everything
      // the marker survives.
      placed: el.hasAttribute(INSERTED_ATTR),
    };
  }

  /**
   * Every element in the page that came from this block.
   *
   * The whole reason the link lives in the markup. A `WeakMap` can answer "what is this
   * element?" and can never answer "where are all of them?", and the second question is the
   * one that has to be answerable for a template edit to reach the page.
   *
   * Regions the editor was told to leave alone are left alone here too — an instance inside
   * one is not the editor's to update.
   */
  blockInstances(blockId: string): HTMLElement[] {
    if (!blockId) return [];
    const selector = `[${BLOCK_ATTR}="${CSS.escape(blockId)}"]`;
    return Array.from(document.querySelectorAll(selector)).filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement && node.isConnected && !node.closest(`[${IGNORE_ATTR}]`),
    );
  }

  /**
   * How many instances of each block are in the page, in one pass.
   *
   * For the library panel, which draws a count on every card. Asking `blockInstances` per card
   * would be a DOM query per block per render — and the panel redraws on every page revision,
   * which is every style nudge and every frame of a drag. One query answers for the whole
   * library however large it grows.
   */
  blockUsage(): Map<string, number> {
    const counts = new Map<string, number>();
    for (const node of Array.from(document.querySelectorAll(`[${BLOCK_ATTR}]`))) {
      if (!(node instanceof HTMLElement) || node.closest(`[${IGNORE_ATTR}]`)) continue;
      const id = node.getAttribute(BLOCK_ATTR);
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }

  /**
   * What this element would become if it were updated from its block, without updating it.
   *
   * The template as it now stands, with this copy's own words carried into it. Used for the
   * update itself and for deciding whether to offer one, which is what keeps those two from
   * ever disagreeing.
   *
   * Synchronous, so a render pass can ask: `library.expand` renders the template without
   * registering elements or writing stylesheets, which `instantiate` would do as a side effect
   * of merely looking.
   */
  #mergedInstance(
    el: HTMLElement,
    block: LibraryBlock,
    values: Record<string, string>,
  ): HTMLElement | null {
    const rendered = sanitizeFragment(this.library.expand(block, values)).firstElementChild;
    if (!(rendered instanceof HTMLElement)) return null;
    return mergeInstanceText(rendered, el);
  }

  /**
   * Whether updating this instance from its block would actually change it.
   *
   * Phrased that way deliberately, because the button says "Update" and a button that says
   * Update has to mean it. The obvious reading — "does this element differ from the template?"
   * — is the wrong one now that an update keeps the words already here: every copy differs from
   * the template the moment somebody types into it, so every copy would sit there offering an
   * update that would do nothing at all.
   *
   * So the comparison is against the merge, not against the template. If the two are the same
   * there is nothing to bring across, and the control says so instead.
   *
   * A block *is* its markup, so markup is compared, both sides through the same
   * clone-and-strip so attribute order and quoting cannot manufacture a difference.
   */
  /** Whether the live markup would change if this instance were rebuilt. */
  #blockMarkupDrift(
    el: HTMLElement,
    block: LibraryBlock,
    values: Record<string, string>,
  ): boolean {

    const merged = this.#mergedInstance(el, block, values);
    // Nothing to compare against. Reported as "nothing to do" rather than as stale, because
    // the alternative is offering an update that would replace the element with nothing.
    if (!merged) return false;
    return !sameStructure(cleanMarkup(el), cleanMarkup(merged));
  }

  /** Whether this live instance has acknowledged the block's latest CSS. */
  #blockCssDrift(el: HTMLElement, block: LibraryBlock): boolean {
    const tracked = this.#instances.get(el);
    return Boolean(tracked && tracked.blockId === block.id && tracked.css !== (block.css ?? ''));
  }

  /**
   * Whether updating this instance from its block would actually change it.
   *
   * Markup drift still controls whether a node is rebuilt. CSS drift is tracked separately:
   * the managed block stylesheet is global, so acknowledging a CSS-only update must not replace
   * the live element and lose text, attributes, or authored state.
   */
  blockDrift(el: HTMLElement | null): boolean {
    const instance = this.blockInstance(el);
    if (!el || !instance) return false;
    return this.#blockMarkupDrift(el, instance.block, instance.values) ||
      this.#blockCssDrift(el, instance.block);
  }

  /**
   * Bring one instance's markup up to date with its block, keeping what is written in it.
   *
   * The other half of the library round trip. Inserting a block copies a template into the
   * page and the two then have nothing more to do with each other — which is right, because a
   * placed block is content and content gets edited. But it left the template edit with
   * nowhere to go: fixing a card's markup in the library changed what the *next* card would
   * look like and nothing about the nine already on the page.
   */
  syncBlockInstance(el = this.store.value.selected): Promise<number> {
    const instance = this.blockInstance(el);
    if (!el || !instance) return Promise.resolve(0);
    return this.syncBlockInstances(instance.block.id, [el]);
  }

  /**
   * Bring instances of a block up to date with its template, as one undoable step.
   *
   * Structure only. Every copy keeps the words that were written into it — see
   * `mergeInstanceText`, which is the whole reason this is usable on more than one element at
   * a time. Rebuilding from the template outright would arrive as nine identical placeholders.
   *
   * One step, and that is the part worth the machinery. Twenty elements change, so twenty
   * records are needed — a record carries one anchor, which is one place in one file, so
   * twenty of them is the only way a save can write twenty elements. But the user did one
   * thing, and one thing has to come back with one undo. So the per-element commands are
   * built with the same builder an insert uses, then composed: one command, one label, one
   * step, carrying every record.
   *
   * `only` narrows it to the instances the caller means, which is how the per-instance button
   * shares this code path rather than approximating it.
   */
  async syncBlockInstances(
    blockId: string,
    only?: readonly HTMLElement[],
  ): Promise<number> {
    const block = this.library.get(blockId);
    if (!block) return 0;

    const candidates = (only ?? this.blockInstances(blockId)).filter(
      (el) => el.isConnected && isMutable(el) && this.blockDrift(el),
    );
    const markupCandidates = candidates.filter((el) => {
      const instance = this.blockInstance(el);
      return Boolean(
        instance && this.#blockMarkupDrift(el, instance.block, instance.values),
      );
    });
    const cssOnlyCandidates = candidates.filter((el) => {
      const instance = this.blockInstance(el);
      return Boolean(
        instance &&
        !this.#blockMarkupDrift(el, instance.block, instance.values) &&
        this.#blockCssDrift(el, instance.block),
      );
    });
    /*
     * An instance inside another instance is left to its parent for markup changes.
     * CSS acknowledgement is different: it does not detach anything, so nested instances can
     * all acknowledge the same managed stylesheet without being lost behind an outer rebuild.
     */
    const markupTargets = markupCandidates.filter(
      (el) => !markupCandidates.some((other) => other !== el && other.contains(el)),
    );
    if (!markupTargets.length && !cssOnlyCandidates.length) {
      const one = only?.[0];
      this.notify(
        one
          ? `${labelFor(one)} already matches ${block.name}.`
          : `Every ${block.name} in the page already matches Blocks.`,
        'info',
      );
      return 0;
    }

    const cssUpdates = candidates.flatMap((el) => {
      const tracked = this.#instances.get(el);
      if (!tracked || tracked.blockId !== block.id || tracked.css === (block.css ?? '')) return [];
      return [{ element: el, before: tracked.css, after: block.css ?? '' }];
    });
    const parts: Array<{
      command: Command;
      node: HTMLElement;
      replaced: HTMLElement;
      values: Record<string, string>;
    }> = [];

    for (const el of markupTargets) {
      const instance = this.blockInstance(el);
      if (!instance) continue;
      let nodes: HTMLElement[];
      try {
        ({ nodes } = await this.library.instantiate(block, instance.values));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.notify(`Could not rebuild ${block.name}: ${message}`, 'error');
        return 0;
      }
      // Awaiting let the page move on. An element deleted while the template was rendering is
      // no longer anything this operation is about.
      if (!nodes[0] || !el.isConnected) continue;

      /*
       * The template's markup, this copy's words.
       *
       * Instantiating gives the template as the library now holds it, which is the structure
       * that has to arrive — and, on its own, the placeholder text that has to not. The merge
       * is what separates those: tags, classes and newly added elements come from the
       * template, while everything written into this copy stays written.
       *
       * `instantiate` rather than `expand` even though the merge only needs markup, because
       * it is also what injects the block's CSS. A structural update that arrived without the
       * stylesheet it depends on would look like a broken one.
       */
      nodes[0] = mergeInstanceText(nodes[0], el);

      const root = nodes[0];
      root.setAttribute(BLOCK_ATTR, block.id);
      this.#markParts(nodes, block);
      // After the merge, so the insertion marker lands on the node that is actually going in.
      const command = insertNodes(el, 'replace', nodes, `Update ${block.name}`);
      if (!command) continue;
      parts.push({ command, node: root, replaced: el, values: instance.values });
    }
    if (!parts.length && !cssUpdates.length) return 0;

    const selected = this.store.value.selected;
    const reselect = parts.find((part) => part.replaced === selected)?.node ?? null;
    const updated = parts.length + cssOnlyCandidates.length;
    const cssRecord = !parts.length
      ? {
        id: nextChangeId(),
        kind: 'block' as const,
        summary: `Acknowledge the ${block.name} block styles`,
        target: block.name,
        before: block.css ?? '',
        after: block.css ?? '',
        detail: { block: block.name, css: block.css ?? '' },
        at: Date.now(),
      }
      : null;

    this.history.commit({
      label: parts.length
        ? parts.length === 1
          ? `Update ${block.name}`
          : `Update ${parts.length} × ${block.name}`
        : `Update ${block.name} styles`,
      subject: parts.length === 1
        ? parts[0].command.subject
        : !parts.length
          ? `block-css-sync:${block.id}`
          : undefined,
      record: parts[0]?.command.record ?? cssRecord!,
      extraRecords: parts.length > 1
        ? parts.slice(1).map((part) => part.command.record)
        : undefined,
      apply: () => {
        for (const part of parts) part.command.apply();
        for (const update of cssUpdates) {
          const tracked = this.#instances.get(update.element);
          if (tracked) this.#instances.set(update.element, { ...tracked, css: update.after });
        }
      },
      revert: () => {
        /*
         * Newest first, and each one guarded.
         *
         * History.undo logs a throw and advances the stack regardless, so an element that
         * cannot be put back — its parent has since been deleted, say — must not take the rest
         * of the batch down with it and leave half the page updated with no way back.
         */
        for (const part of [...parts].reverse()) {
          try {
            part.command.revert();
          } catch (error) {
            console.error('[html-editor-overlay] block sync could not be reverted', error);
          }
        }
        for (const update of [...cssUpdates].reverse()) {
          const tracked = this.#instances.get(update.element);
          if (tracked) this.#instances.set(update.element, { ...tracked, css: update.before });
        }
      },
    });

    for (const part of parts) {
      this.#instances.set(part.node, {
        blockId: block.id,
        values: { ...part.values },
        css: block.css ?? '',
      });
    }
    if (reselect) this.select(reselect);
    this.#bumpRevision();

    this.notify(this.#syncToast(block, updated), 'success', {
      label: 'Undo',
      run: () => this.undo(),
    });
    return updated;
  }

  /** What a sync did, for its toast. */
  #syncToast(block: LibraryBlock, count: number): string {
    const what = count === 1 ? `1 ${block.name}` : `${count} × ${block.name}`;
    return `Updated ${what} from Blocks.`;
  }

  /**
   * Change a prop on an inserted block.
   *
   * A block's props were substituted into markup at insert time, so the only honest
   * way to change one is to re-render the template and swap the element out — which is
   * why this goes through the same replace command the code panel uses, and why the new
   * node inherits the instance record.
   */
  async setBlockProp(el: HTMLElement, name: string, value: string): Promise<void> {
    const instance = this.blockInstance(el);
    if (!instance) return;
    const { block } = instance;
    const values = { ...instance.values, [name]: value };


    try {
      const { nodes } = await this.library.instantiate(block, values);
      const replacement = nodes[0];
      if (!replacement) return;
      /*
       * The replacement is marked as this block before the swap, not after.
       *
       * `instantiate` renders the template, and the template knows nothing about the marker —
       * it is applied when an instance is linked. So the node coming back from here is an
       * anonymous piece of markup, and swapping it in used to leave the element still resolving
       * through the `WeakMap` while no longer carrying the attribute. That combination is the
       * worst of both: the props panel goes on working, so nothing looks wrong, but the element
       * has dropped out of every answer that comes from the DOM — `blockInstances` cannot find
       * it, the library's usage count stops seeing it, and a later template change skips it.
       * Editing one prop quietly excluded an instance from "apply to all".
       *
       * Written into the markup rather than onto the node afterwards, because the markup is what
       * the replace command records and what the export serialises. Set after the fact, the
       * marker would be absent from both.
       */
      replacement.setAttribute(BLOCK_ATTR, block.id);
      const command = replaceElement(el, replacement.outerHTML);
      if (!command) return;
      this.history.commit(command.command);
      this.#instances.set(command.node, {
        blockId: block.id,
        values,
        css: this.#instances.get(el)?.css ?? block.css ?? '',
      });
      this.select(command.node);
      this.#bumpRevision();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.notify(`Could not update ${name}: ${message}`, 'error');
    }
  }

  #defaultAnchor(): InsertAnchor | null {
    const selected = this.store.value.selected;
    if (selected && isMutable(selected)) return { reference: selected, position: 'after' };
    return { reference: document.body, position: 'lastChild' };
  }

  setInsertAnchor(anchor: InsertAnchor | null): void {
    this.store.patch({ insertAnchor: anchor });
  }

  /* ---------------------------------------------------------------------- */
  /* Pasting arbitrary markup                                               */
  /* ---------------------------------------------------------------------- */

  /**
   * Open the paste route for a blob of HTML.
   *
   * Takes its own copy of the anchor and closes the insert menu, because the menu is only
   * alive while `insertAnchor` is set and this dialog has to outlive it.
   *
   * `seed` is what the user had already typed into the menu's search box when it looked like
   * markup. Carrying it over means typing `<figure>` and reaching for this route does not
   * throw the typing away.
   */
  beginHtmlPaste(anchor?: InsertAnchor, seed = ''): boolean {
    const target = anchor ?? this.store.value.insertAnchor ?? this.#defaultAnchor();
    if (!target) return false;
    this.endTextEdit(true);
    this.store.patch({
      htmlPaste: { anchor: target, draft: seed, error: '' },
      insertAnchor: null,
      quickMenuOpen: false,
    });
    return true;
  }

  updateHtmlPaste(patch: Partial<Omit<HtmlPaste, 'anchor'>> & { anchor?: InsertAnchor }): void {
    const open = this.store.value.htmlPaste;
    if (!open) return;
    this.store.patch({ htmlPaste: { ...open, ...patch } });
  }

  cancelHtmlPaste(): void {
    if (!this.store.value.htmlPaste) return;
    this.store.patch({ htmlPaste: null });
  }

  /* ---------------------------------------------------------------------- */
  /* Pasting a captured block                                               */
  /* ---------------------------------------------------------------------- */

  /**
   * Open the capture paste dialog for one block that arrived on the clipboard.
   *
   * The block gets a fresh id every time. A capture's keyframes and font faces are renamed
   * after its id, so two pastes of the same capture sharing one id would also share one
   * `fade--hero`, and editing one would restyle the other. "Taken" includes ids the library
   * does not know: an insert-only paste never joins the library, but it owns a CSS chunk and
   * elements on the page.
   *
   * The CSS is vetted here, because a clipboard is untrusted whatever produced it, and the
   * dialog reports what was removed.
   */
  /**
   * An id for a pasted block: its name slugged and kept short, unique among library entries, CSS
   * chunks and instances on the page. Short, because the id is written six times into every
   * scoped selector of the block; `except` is the id the block already holds.
   */
  #freshBlockId(name: string, except?: string): string {
    const base = slugify(name).slice(0, 24).replace(/-+$/, '') || 'block';
    return this.library.uniqueId(base, (candidate) => {
      if (candidate === except) return false;
      if (this.library.hasCSS(candidate)) return true;
      const value = candidate.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return Boolean(document.querySelector(`[${BLOCK_ATTR}="${value}"], [${BLOCK_PART_ATTR}="${value}"]`));
    });
  }

  beginCapturePaste(
    block: LibraryBlock,
    anchor?: InsertAnchor,
    options: { lean?: { block: LibraryBlock; report: LeanReport } } = {},
  ): boolean {
    const target = anchor ?? this.store.value.insertAnchor ?? this.#defaultAnchor();
    if (!target) return false;
    const id = this.#freshBlockId(block.name || block.id || 'captured');
    const prepare = (one: LibraryBlock): { block: LibraryBlock; removed: string[] } => {
      const vetted = vetCapturedCSS(one.css ?? '');
      return {
        block: {
          ...one,
          id,
          name: block.name,
          css: vetted.css.trim() ? vetted.css : undefined,
          ...(block.capture ? { origin: 'captured' as const, category: 'Captured' } : {}),
        },
        removed: vetted.removed,
      };
    };
    const full = prepare(block);
    const lean = options.lean ? prepare(options.lean.block) : null;
    this.endTextEdit(true);
    this.store.patch({
      capturePaste: {
        block: lean ? lean.block : full.block,
        anchor: target,
        insert: true,
        save: false,
        removed: full.removed,
        error: '',
        ...(lean && options.lean
          ? { variants: { full: full.block, lean: lean.block, report: options.lean.report }, variant: 'lean' as const }
          : {}),
      },
      insertAnchor: null,
      quickMenuOpen: false,
    });
    return true;
  }

  /** Switch the import screen between the full block and the lean one, keeping its name and id. */
  chooseCaptureVariant(variant: 'full' | 'lean'): void {
    const open = this.store.value.capturePaste;
    if (!open?.variants || open.variant === variant) return;
    const chosen = open.variants[variant];
    this.store.patch({
      capturePaste: { ...open, variant, block: { ...chosen, name: open.block.name, id: open.block.id }, error: '' },
    });
  }

  updateCapturePaste(
    patch: Partial<Pick<CapturePaste, 'insert' | 'save' | 'error' | 'anchor'>>,
  ): void {
    const open = this.store.value.capturePaste;
    if (!open) return;
    this.store.patch({ capturePaste: { ...open, ...patch } });
  }

  cancelCapturePaste(): void {
    if (!this.store.value.capturePaste) return;
    this.store.patch({ capturePaste: null });
  }

  /**
   * Insert the captured block, save it to the library, or both.
   *
   * Saving goes through `upsertBlock`, so it is undoable and a save can see it. Inserting
   * inserts the saved block when there is one, so the instance links to the library entry.
   */
  async commitCapturePaste(): Promise<{ inserted: HTMLElement | null; saved: LibraryBlock | null } | null> {
    const open = this.store.value.capturePaste;
    if (!open) return null;
    if (!open.insert && !open.save) {
      this.updateCapturePaste({ error: 'Choose insert, save, or both.' });
      return null;
    }
    if (!open.block.name.trim()) {
      this.updateCapturePaste({ error: 'Give the block a name.' });
      return null;
    }
    if (open.block.name !== open.block.name.trim()) {
      this.store.patch({ capturePaste: { ...open, block: { ...open.block, name: open.block.name.trim() } } });
      return this.commitCapturePaste();
    }
    if (open.insert && !open.anchor.reference.isConnected) {
      this.updateCapturePaste({ error: 'The element this was going next to is no longer in the page.' });
      return null;
    }
    let saved: LibraryBlock | null = null;
    if (open.save) {
      try {
        saved = this.upsertBlock(open.block);
      } catch (error) {
        this.updateCapturePaste({ error: error instanceof Error ? error.message : String(error) });
        return null;
      }
    }
    let inserted: HTMLElement | null = null;
    if (open.insert) {
      const block = saved ?? open.block;
      inserted = await this.insertBlock(block, this.library.defaultProps(block), open.anchor);
      if (!inserted) {
        // Saved already, when asked; untick it so a retry does not save it a second time.
        this.updateCapturePaste({ save: false, error: 'That block could not be inserted.' });
        return null;
      }
    }
    this.store.patch({ capturePaste: null });
    if (saved && !inserted) {
      this.notify(`Saved ${saved.name} to Blocks.`, 'success', { label: 'Undo', run: () => this.undo() });
    }
    return { inserted, saved };
  }

  /**
   * A seed pasted onto the canvas: a single block opens the capture dialog.
   *
   * Only exactly one block and nothing else. A seed with tokens, classes or rules is a design
   * system, and importing one is a decision for the transfer panel, so it stays a no-op here
   * as it always was.
   */
  async #pasteSeed(text: string): Promise<void> {
    await this.openSeedImport(text);
  }

  /**
   * Open the import screen for a seed that holds exactly one block, from wherever it was pasted.
   *
   * The canvas and the transfer panel's import field both come here, so a block seed gets the
   * same screen either way: a preview on a neutral canvas, a name to change, insert and/or save.
   * Before this, the transfer panel imported it straight into the library under whatever name and
   * id it carried. The markup is indented on the way in (see `formatBlockMarkup`), so the block's
   * HTML is readable in the code panel without a single change to how it renders.
   *
   * Returns false, opening nothing, for anything else: a seed with tokens, classes or rules is a
   * design system and stays with the transfer panel.
   */
  async openSeedImport(text: string): Promise<boolean> {
    let doc: DesignSystemDocument | null = null;
    try {
      doc = await this.decodeSeedText(text);
    } catch {
      return false;
    }
    if (!doc || doc.blocks.length !== 1) return false;
    if (doc.tokens.length || doc.classes.length || doc.rules?.length) return false;
    if (this.store.value.capturePaste) return false;
    const incoming = doc.blocks[0];
    const width = incoming.capture?.viewport;
    // Made from the markup as it came, then both are indented; offered only when it saves something.
    let lean: { block: LibraryBlock; report: LeanReport } | null = null;
    try {
      lean = await leanBlock(incoming, width);
    } catch {
      lean = null;
    }
    const html = await formatBlockMarkup(incoming, width);
    const leanOffer = lean && lean.report.leanBytes < lean.report.fullBytes
      ? { block: { ...lean.block, html: await formatBlockMarkup(lean.block, width) }, report: lean.report }
      : undefined;
    if (this.store.value.capturePaste) return false;
    return this.beginCapturePaste({ ...incoming, html }, undefined, leanOffer ? { lean: leanOffer } : {});
  }

  /**
   * Rename the block on the import screen. Its id follows the name, kept unique, because the id is
   * what the library lists and what the block's CSS is scoped and its keyframes renamed by.
   */
  renameCapturePaste(name: string): void {
    const open = this.store.value.capturePaste;
    if (!open) return;
    const trimmed = name.trim();
    const current = open.block.id;
    const id = trimmed ? this.#freshBlockId(trimmed, current) : current;
    this.store.patch({ capturePaste: { ...open, block: { ...open.block, name, id }, error: '' } });
  }

  /* ---------------------------------------------------------------------- */
  /* Pasting CSS                                                            */
  /* ---------------------------------------------------------------------- */

  /** Open the shared CSS paste decision dialog. */
  beginCssPaste(options: CssPasteOptions): boolean {
    if (options.context === 'block' && this.store.value.extraction?.mode !== 'block') {
      this.notify('Open a block CSS tab before pasting block CSS.', 'info');
      return false;
    }
    const element = options.element ?? this.store.value.selected;
    const currentClass = options.className?.replace(/^\./, '') || null;
    const currentSelector = options.selector?.trim() || null;
    const destination = options.preferred ??
      (options.context === 'inline'
        ? 'inline'
        : options.context === 'rule'
          ? 'rule'
          : options.context === 'block'
            ? 'block-rule'
            : 'class');
    const suggestedClass = currentClass ?? this.classes.uniqueName('pasted-style');
    const suggestedSelector =
      currentSelector ||
      (options.context === 'block' ? ':scope' : this.suggestedRuleSelector(element) || `.${suggestedClass}`);

    this.endTextEdit(true);
    this.store.patch({
      cssPaste: {
        context: options.context,
        element,
        currentClass,
        currentSelector,
        liveRule: options.liveRule ?? null,
        draft: '',
        error: '',
        destination,
        className: suggestedClass,
        selector: suggestedSelector,
        selectorExplicit: Boolean(currentSelector),
        // Off for a class the element already wears: there is nothing to apply. Block
        // paste no longer reads this — the class always lands on the resolved target.
        applyClass: options.context === 'class' && Boolean(element) &&
          !(currentClass && element?.classList.contains(currentClass)),
        append: true,
      },
    });
    return true;
  }

  updateCssPaste(patch: Partial<CssPaste>): void {
    const open = this.store.value.cssPaste;
    if (!open) return;
    this.store.patch({ cssPaste: { ...open, ...patch } });
  }

  cancelCssPaste(): void {
    if (!this.store.value.cssPaste) return;
    this.store.patch({ cssPaste: null });
  }

  /**
   * Apply recognised declarations to one explicit owner.
   *
   * Every destination is one history command, even when the paste contains many properties.
   * The source text never decides its own destination, which is what keeps a class copied from
   * somewhere else from quietly becoming an inline override on one selected element.
   */
  applyCssPaste(parsed: ParsedCssPaste, destination: CssPasteDestination): boolean {
    const definitions = parsed.definitions;
    if (!definitions) return this.#applyCssPasteDeclarations(parsed, destination);
    // The paste's @keyframes and @property with its declarations, as one undo step.
    let applied = false;
    this.#asOneEntry('Paste CSS', () => {
      const wrote = this.writeDefinitions(definitions, undefined, 'css-paste') === null;
      applied = this.#applyCssPasteDeclarations(parsed, destination) || wrote;
    });
    return applied;
  }

  #applyCssPasteDeclarations(parsed: ParsedCssPaste, destination: CssPasteDestination): boolean {
    const entries = Object.entries(parsed.declarations);
    if (!entries.length) return false;

    // A selector-only owner cannot safely represent two pasted selectors. Keeping the paste raw
    // is better than silently applying `.card:hover` to the selected `.card` as a plain override.
    if (parsed.mode === 'rules' && parsed.rules.length > 1) {
      this.notify('This paste contains multiple CSS rules. Choose Block CSS to keep every selector.', 'error');
      return false;
    }

    if (destination.kind === 'inline') {
      for (const [property] of entries) this.#captureBaseline(destination.element, property);
      // CSS paste is a deliberate boundary, not a keystroke or slider update. Reuse the
      // mutation's exact style snapshot, but omit its merge keys so an adjacent style-panel edit
      // cannot disappear into this paste's undo step.
      const command = setStyleProperties(
        destination.element,
        parsed.declarations,
        `Paste ${entries.length} CSS ${entries.length === 1 ? 'declaration' : 'declarations'}`,
      );
      this.history.commit({
        label: command.label,
        record: command.record,
        apply: command.apply,
        revert: command.revert,
      });
      this.#bumpRevision();
      return true;
    }

    if (destination.kind === 'class') {
      // Built by the shared factory, so a paste and an AI edit produce the same records and the
      // same undo. See `css-commands.ts`.
      const command = upsertClassCommand(
        this,
        destination.name,
        parsed.declarations,
        destination.element,
        destination.applyToElement,
        { verb: 'Paste', source: 'css-paste' },
      );
      if (!command) {
        this.notify('Choose a class name beginning with a letter.', 'error');
        return false;
      }
      this.history.commit(command);
      this.#bumpRevision();
      return true;
    }

    const selector = safeSelector(destination.selector);
    if (!selector) {
      this.notify('Choose a CSS selector the browser accepts.', 'error');
      return false;
    }

    const liveRule = destination.liveRule;
    if (liveRule && safeSelector(liveRule.selectorText) === selector) {
      this.#endRulePreview();
      const pasted = entries.map(([property, rawValue]) => ({
        property,
        ...splitCssPriority(rawValue),
      }));
      const before = pasted.map(({ property }) => ({
        property,
        value: liveRule.style.getPropertyValue(property),
        priority: liveRule.style.getPropertyPriority(property),
      }));
      const at = describeRule(liveRule);
      const records = pasted.map((entry, index) => {
        const old = before[index];
        return {
          id: nextChangeId(),
          kind: 'style' as const,
          summary: `Paste ${entry.property} into the ${selector} rule`,
          target: selector,
          group: `rule:${selector}`,
          before: old.value || undefined,
          after: entry.value || undefined,
          detail: {
            property: entry.property,
            value: entry.value,
            selector,
            scope: 'stylesheet rule',
            priority: entry.priority,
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
        };
      });
      this.history.commit({
        label: `Paste CSS into ${selector}`,
        record: records[0],
        extraRecords: records.slice(1),
        apply: () => {
          for (const entry of pasted) {
            liveRule.style.setProperty(entry.property, entry.value, entry.priority);
            this.#resyncRegistries(liveRule, entry.property);
          }
        },
        revert: () => {
          for (const old of before) {
            if (old.value) liveRule.style.setProperty(old.property, old.value, old.priority);
            else liveRule.style.removeProperty(old.property);
            this.#resyncRegistries(liveRule, old.property);
          }
        },
      });
      if (this.store.value.selected) this.#bumpRevision();
      return true;
    }

    const command = upsertRuleCommand(this, selector, parsed.declarations, {
      verb: 'Paste',
      source: 'css-paste',
    });
    if (!command) return false;
    this.history.commit(command);
    this.#bumpRevision();
    return true;
  }

  /** Apply selector-based inline declarations to the block template, without committing it yet. */
  applyBlockInlineCssPaste(parsed: ParsedCssPaste, selector = ''): number {
    const pending = this.store.value.extraction;
    if (!pending || pending.mode !== 'block' || !pastedDeclarationCount(parsed)) return 0;

    const target = safeSelector(selector) ||
      (parsed.rules.length === 1 ? safeSelector(parsed.rules[0].selector) : '');
    const rules = parsed.rules.length === 1
      ? target
        ? [{ selector: target, declarations: parsed.rules[0].declarations }]
        : []
      : parsed.rules.length
        ? parsed.rules
        : target
          ? [{ selector: target, declarations: parsed.declarations }]
          : [];
    if (!rules.length) return 0;

    const result = applyBlockInlineRules(pending.html, rules);
    if (!result.matched) return 0;
    this.updateExtraction({ html: result.html });
    return result.matched;
  }

  /** Stage a global class definition and, optionally, add it to selected block elements. */
  applyBlockClassCssPaste(
    parsed: ParsedCssPaste,
    name: string,
    applyToMarkup: boolean,
    selector = ':scope',
  ): boolean {
    const pending = this.store.value.extraction;
    const normalized = normalizeClassName(name);
    if (!pending || pending.mode !== 'block' || !normalized || !Object.keys(parsed.declarations).length) {
      return false;
    }

    const existing = this.classes.get(normalized);
    const staged = pending.globalClasses?.[normalized] ?? {};
    let html = pending.html;
    if (applyToMarkup) {
      const result = addClassToBlockElements(html, normalized, selector);
      if (!result.matched) return false;
      html = result.html;
    }
    this.updateExtraction({
      html,
      globalClasses: {
        ...(pending.globalClasses ?? {}),
        [normalized]: {
          ...(existing?.declarations ?? {}),
          ...staged,
          ...parsed.declarations,
        },
      },
    });
    return true;
  }

  /** Keep authored selectors in the block source, generating one when the paste was declarations only. */
  applyBlockScopedCssPaste(source: string, parsed: ParsedCssPaste, selector = ''): boolean {
    const pending = this.store.value.extraction;
    const target = safeSelector(selector);
    const declarations = Object.entries(parsed.rules[0]?.declarations ?? parsed.declarations)
      .map(([property, value]) => `  ${property}: ${value};`)
      .join('\n');
    const replaceSingleRule = parsed.rules.length === 1 &&
      target && target !== safeSelector(parsed.rules[0].selector);
    const incoming = replaceSingleRule
      ? `${target} {\n${declarations}\n}`
      : parsed.rules.length
        ? String(source ?? '').trim()
        : target && declarations
          ? `${target} {\n${declarations}\n}`
          : '';
    if (!pending || pending.mode !== 'block' || !incoming) return false;
    const css = pending.css.trim() ? `${pending.css.trim()}\n\n${incoming}` : incoming;
    this.updateExtraction({ css });
    return true;
  }

  /**
   * Insert what was written, and say what became of it.
   *
   * Refuses ahead of the insert rather than after, because `insertHTML` returning null covers
   * two very different situations — nothing was written, and what was written had no element
   * at its root — and "that markup could not be inserted" is unhelpful for either. Text with
   * no tags around it is the common mistake and gets its own sentence.
   *
   * The toast names what was stripped. A pasted `onclick` that silently vanishes is a button
   * that silently does nothing, and the report exists so that is never the outcome.
   */
  commitHtmlPaste(): HTMLElement | null {
    const open = this.store.value.htmlPaste;
    if (!open) return null;

    // The dialog shows these on their fields first; this only stops an API caller.
    const refused = htmlPasteIssues(open)[0];
    if (refused) {
      this.updateHtmlPaste({ error: refused.message });
      return null;
    }
    const draft = open.draft.trim();
    const preview = previewMarkup(draft);
    if (!open.anchor.reference.isConnected) {
      this.updateHtmlPaste({
        error: 'The element this was going next to is no longer in the page.',
      });
      return null;
    }

    const inserted = this.insertMarkup(draft, open.anchor);
    if (!inserted) {
      this.updateHtmlPaste({ error: 'That markup could not be inserted.' });
      return null;
    }

    this.store.patch({ htmlPaste: null });

    const { report } = preview;
    const stripped = [
      report.scripts && `${report.scripts} script${report.scripts === 1 ? '' : 's'}`,
      report.handlers &&
      `${report.handlers} event handler${report.handlers === 1 ? '' : 's'}`,
      report.urls && `${report.urls} unsafe URL${report.urls === 1 ? '' : 's'}`,
      report.styles && `${report.styles} inline style${report.styles === 1 ? '' : 's'}`,
    ].filter((entry): entry is string => Boolean(entry));

    const what =
      preview.elements === 1
        ? `<${preview.tags[0]}>`
        : `${preview.elements} elements`;
    const where = `${INSERT_POSITION_LABELS[open.anchor.position]} ${labelFor(open.anchor.reference)}`;

    if (stripped.length) {
      this.notify(
        `Inserted ${what} ${where}, without ${stripped.join(', ')} — the page cannot run code the editor put in it.`,
        'warn',
        { label: 'Undo', run: () => this.undo() },
      );
    } else {
      this.notify(`Inserted ${what} ${where}.`, 'success', {
        label: 'Undo',
        run: () => this.undo(),
      });
    }
    return inserted;
  }

  /**
   * Open or close the quick menu. `anchor` is the member whose thumb opened it, so the menu sits
   * beside that thumb; without one it sits by the primary. `point` opens it there instead, as a
   * context menu does (the Layers panel's right-click). Closing forgets both.
   */
  setQuickMenu(open: boolean, anchor?: HTMLElement, point?: { x: number; y: number }): void {
    this.store.patch({
      quickMenuOpen: open,
      quickMenuAnchor: open ? (anchor ?? null) : null,
      quickMenuPoint: open && point ? { x: point.x, y: point.y } : null,
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Inline text editing                                                    */
  /* ---------------------------------------------------------------------- */

  /**
   * Start editing text in place.
   *
   * `caret` places the insertion point under the pointer instead of at the end,
   * which is what makes clicking into a paragraph behave the way it does in every
   * other editor: you land where you clicked.
   *
   * `'leave-selection'` is for the case where the browser is already doing that job: editing
   * began on `pointerdown`, so by the time this runs the user may be mid-sweep through the
   * text. Placing a caret then would wipe what they are selecting.
   */
  beginTextEdit(
    el = this.store.value.selected,
    caret?: { x: number; y: number } | 'leave-selection',
  ): void {
    if (!el || this.store.value.textEditing === el) return;
    if (!acceptsChildren(el)) return;
    // Text editing is another action; a later Right must not jump back along an old walk.
    this.#navTrail = [];
    /*
     * Warned, and allowed anyway.
     *
     * This used to refuse, and refusing was the wrong trade. The evidence behind it is
     * good but not conclusive, and it cannot be made conclusive: a build step that
     * rewrites the HTML looks identical to hand-authored markup from inside the page,
     * and an attribute read back on the next interaction looks identical to text nobody
     * touches. So a block turns every wrong guess into a capability the user has lost,
     * with no way to overrule it — and the guesses that matter most are exactly the ones
     * nothing here can verify.
     *
     * Saying so and standing aside inverts the cost. A wrong warning is a sentence to
     * disregard; a right one arrives before the work is done rather than after it is
     * lost, and carries the edit that would actually hold. What the edit *does* is then
     * watched, which is how a guess becomes a fact.
     */
    if (this.options.detectScriptContent !== false) this.#warnScriptOwned(el);
    this.endTextEdit(true);
    /*
     * Stop watching this element for as long as the user is the one changing it.
     *
     * The durability watcher left armed by the previous commit cannot tell typing from a
     * re-render — both arrive as character-data mutations it did not make — so editing the
     * same text a second time was reported as the page having replaced the first edit. The
     * `depth` guard does not help here: nothing wraps a keystroke.
     *
     * It is re-armed by `endTextEdit` against the text the user ends up with, which is the
     * only value worth watching anyway.
     */
    this.#editWatchers.get(el)?.();
    this.#editWatchers.delete(el);
    this.#textEditSnapshot = el.innerHTML;
    /*
     * Which of the element's descendants are already named by a command, and where.
     *
     * Taken now, because this is the only moment the snapshot above is what the element holds.
     * Restoring the markup on undo reparses the subtree, and without this every command
     * referring to something inside it was left pointing at a destroyed node — which is how
     * undoing a text edit and then a move put the same element in two places at once.
     */
    this.#textEditIdentity = captureIdentity(el);
    // The same moment, as characters rather than markup. What the editing spaces are
    // measured against — see `restorePlainSpaces`.
    this.#textEditText = el.textContent ?? '';
    el.setAttribute('contenteditable', 'true');
    el.setAttribute(EDITING_ATTR, '');
    el.setAttribute('spellcheck', 'true');
    // From here on, every change inside the element is the user's edit, recorded exactly.
    this.#textEditJournal = domRecorder.begin(
      within(el, ['contenteditable', 'spellcheck']),
      shadowRootsOf(el),
    );
    /*
     * Enter in an element that cannot hold a paragraph is a line break.
     *
     * The browser cannot split the element being edited, so for a paragraph break it nests a
     * `<div>` inside it instead — a `<p>` holding a `<div>`, which no HTML file can express and the
     * save would have to refuse. A `<br>` is what a line break inside a paragraph really is.
     */
    const onBeforeInput = (event: Event): void => {
      if (!(event instanceof InputEvent) || event.inputType !== 'insertParagraph') return;
      if (!event.composedPath().includes(el)) return;
      if (!inexpressibleAt(el, document.createElement('div'))) return;
      event.preventDefault();
      document.execCommand('insertLineBreak');
    };
    // On `document` in the capture phase, through the shield's own `listen`: the shield stops
    // page-bound input events there, and only the editor's listeners on that target still run.
    listen(document, 'beforeinput', onBeforeInput, true);
    /*
     * With automatic splitting on, a blank line becomes a new paragraph as soon as it is typed.
     *
     * After the browser has finished its own work on the keystroke, not during it: `input` fires
     * once the DOM holds the new break, and the split waits a microtask beyond that so it never
     * reshapes the tree under an editing command still unwinding.
     */
    const onInput = (event: Event): void => {
      if (!this.settings.value.splitDoubleBreaks) return;
      if (!event.composedPath().includes(el)) return;
      if (event instanceof InputEvent && event.isComposing) return;
      queueMicrotask(() => {
        if (this.store.value.textEditing !== el || !this.settings.value.splitDoubleBreaks) return;
        const runs = this.breakRuns(el, { allowTrailing: true });
        if (runs.length) this.#splitDuringEdit(runs);
      });
    };
    listen(document, 'input', onInput, true);
    this.#textEditCleanup = () => {
      unlisten(document, 'beforeinput', onBeforeInput, true);
      unlisten(document, 'input', onInput, true);
    };
    // A text edit always collapses the set: the edit is of one element, and the page observer
    // relies on a live edit meaning a set of one.
    this.#setSelection(el, [el]);
    this.store.patch({ textEditing: el, selected: el });

    // Focus on the next frame so the attribute has taken effect before the
    // caret is placed, otherwise Safari drops the selection.
    requestAnimationFrame(() => {
      if (this.store.value.textEditing !== el) return;
      /*
       * Nothing to place: the gesture that started this is placing it.
       *
       * A press on an already-selected element turns editing on straight away so that the
       * browser's own selection drag can run, and the browser has had the element as editable
       * since before `mousedown`. Reaching in a frame later to clear the ranges and re-place a
       * caret would undo the sweep in progress, which is the whole point of starting early.
       */
      if (caret === 'leave-selection') return;
      el.focus({ preventScroll: true });
      const selection = getSelection();
      if (!selection) return;
      selection.removeAllRanges();

      const atPointer = caret ? rangeFromPoint(caret.x, caret.y) : null;
      if (atPointer && el.contains(atPointer.startContainer)) {
        selection.addRange(atPointer);
        return;
      }
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      selection.addRange(range);
    });
  }

  /**
   * Work out which content is not in the page's own HTML file.
   *
   * The signal that does not care when the editor arrived, and therefore the one that
   * catches the common case: a script in `<body>` that fills a container while the
   * document is still parsing has finished before any wrapper or observer could have
   * been installed. Comparing against the file is the only way back.
   *
   * Read through a connected project first and fetched otherwise, the same order the
   * stylesheets use and for the same reasons: over `file://` a fetch of the page is
   * refused, and behind a dev server a request can return something other than the
   * file. Silent when neither works — this sharpens the answer where it can and the
   * other tiers still stand on their own.
   */
  async establishContentBaseline(): Promise<number> {
    if (this.options.detectScriptContent === false) return 0;
    const source = await this.#ownDocumentSource();
    if (source === null || this.#destroyed) return 0;
    const marked = establishBaseline(source);
    if (marked) this.#bumpRevision();
    this.#scheduleSourceIndex(0);
    return marked;
  }

  /* ---------------------------------------------------------------------- */
  /* What the HTML file says about the page                                 */
  /* ---------------------------------------------------------------------- */

  /**
   * The page bound to its HTML file, the same way the save binds it.
   *
   * Rebuilt in the background a moment after anything that could change the answer — an edit,
   * a save, the page loading — and when an element is selected against an old one. Null while
   * the file cannot be read.
   */
  #sourceIndex: SourceIndex | null = null;
  #sourceIndexAt = 0;
  #sourceIndexTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * Bumped by every committed change, undo and redo, and recorded by the index when it is built.
   *
   * The index is rebuilt a moment after a change rather than at it, and in that moment it was
   * still being asked — by the selection badge, which redraws the instant a split or an edit
   * lands. It compared the page as it now is with the journal from before the change, so for a
   * fraction of a second a freshly split paragraph read as "not in the page's HTML file" and the
   * half it was cut from as "rewritten by the page". While the two differ, only what the index
   * had already concluded is used. See `SourceIndex.peek`.
   */
  #pageGeneration = 0;
  #sourceIndexGeneration = 0;

  #scheduleSourceIndex(delay = SOURCE_INDEX_DELAY_MS): void {
    if (this.options.detectScriptContent === false || this.#destroyed) return;
    if (this.#sourceIndexTimer !== null) clearTimeout(this.#sourceIndexTimer);
    this.#sourceIndexTimer = setTimeout(() => {
      this.#sourceIndexTimer = null;
      void this.#refreshSourceIndex();
    }, delay);
  }

  async #refreshSourceIndex(): Promise<void> {
    const source = await this.#ownDocumentSource();
    if (this.#destroyed) return;
    // Read after the wait, alongside the journal and the page it is built from, which are as of now.
    this.#sourceIndexGeneration = this.#pageGeneration;
    this.#sourceIndex =
      source === null
        ? null
        : indexSource(source, {
          ...this.history.journal,
          written: this.#writtenPage,
        });
    this.#sourceIndexAt = Date.now();
    this.#bumpRevision();
  }

  /** Bring the comparison up to date now, for a caller that is about to ask. */
  async refreshRenderRisks(): Promise<void> {
    if (this.#sourceIndexTimer !== null) clearTimeout(this.#sourceIndexTimer);
    this.#sourceIndexTimer = null;
    await this.#refreshSourceIndex();
  }

  /**
   * Whether an edit to this element may not be saved, or not hold once saved — and why.
   *
   * What the selection badge shows as "rendered" or "rendered?". Two kinds of evidence, the
   * stronger first: what was seen happening — a write caught with its stack, a template marker
   * from the build, an edit the page took back — and what the HTML file says when the page is
   * bound to it, which catches content built before the editor arrived, text the page rewrote,
   * attributes it changed, siblings it added, and shadow trees no file holds.
   *
   * Informs and never blocks: the save decides what it can write on its own.
   */
  renderRiskOf(el = this.store.value.selected): Provenance | undefined {
    if (!el || this.options.detectScriptContent === false) return undefined;
    const seen = provenanceOf(el);
    const strong = seen && (seen.kind === 'observed' || seen.kind === 'template' || seen.kind === 'script');
    const index = this.#sourceIndex;
    const current = this.#sourceIndexGeneration === this.#pageGeneration;
    const risk = (index && (current ? index.riskOf(el) : index.peek(el))) ?? null;
    const found = strong ? seen : (risk ? fromSourceRisk(risk) : seen);
    if (!found) return undefined;
    const origin = renderOriginOf(el, found);
    return origin ? { ...found, origin } : found;
  }

  /* ---------------------------------------------------------------------- */
  /* Whether this change set can still be written as edits                  */
  /* ---------------------------------------------------------------------- */

  /**
   * Ask whether the change set can still reach the file as edits, and say so if it cannot.
   *
   * The news the save dialog used to break far too late. "This change cannot be written into
   * the file because …" arrives in the Files step several steps after the change that caused it,
   * and Undo is only obviously the answer while that change is still the last thing they did.
   *
   * So this runs on every commit, undo and redo — debounced, because a slider scrub is one
   * decision and reading the file once per frame of it would be absurd — and the moment the
   * answer turns from yes to no it says which change did it and offers to take it back.
   *
   * Deliberately not restricted to any one kind of edit: one check, asked of the same function
   * the save itself asks.
   */
  #checkPlaceability(): void {
    if (this.#placeTimer !== null) clearTimeout(this.#placeTimer);
    this.#placeTimer = setTimeout(() => {
      this.#placeTimer = null;
      void this.#reportPlaceability();
    }, PLACEABILITY_DELAY_MS);
  }

  async #reportPlaceability(): Promise<void> {
    if (this.#destroyed) return;
    /*
     * An empty change set has nothing to warn about, and clearing the flag here is what makes
     * the warning repeatable: undoing back to nothing, or saving, arms it again.
     */
    if (!this.handoffRecords.length) {
      this.#warnedAboutRewrite = null;
      return;
    }
    const path = this.#documentKey();
    if (!path) return;
    const source = await this.#ownDocumentSource();
    if (source === null || this.#destroyed) return;

    const reason = rewriteReason(source, this.#writeSubject(), path);
    if (!reason) {
      // Placeable again — by an undo, or by a later edit that gave the patcher what it needed.
      this.#warnedAboutRewrite = null;
      return;
    }
    if (this.#warnedAboutRewrite === reason) return;
    this.#warnedAboutRewrite = reason;
    this.notify(
      `This change cannot be written into the HTML file, because ${reason}.`,
      'warn',
      { label: 'Undo', run: () => this.undo() },
    );
  }

  /**
   * The page's own source, read once.
   *
   * Cached because the placeability check asks for it after every change, and dropped by the
   * three things that change the answer: a save, because the file now says something else, and
   * a project connecting or disconnecting, because *which text this is* changes with it. Without
   * a host the only route is fetching the page, and a dev server does not serve the file
   * verbatim — so a cache kept across a connect answers file questions with the served copy.
   * `null` is cached the same way: a page that could not fetch itself will not start being able
   * to twice a second, but connecting a folder is exactly the thing that makes it readable.
   */
  #ownSource: string | null | undefined = undefined;

  async #ownDocumentSource(): Promise<string | null> {
    if (this.#ownSource !== undefined) return this.#ownSource;
    const source = await this.#readOwnDocument();
    this.#ownSource = source;
    return source;
  }

  /**
   * The page's own HTML: the file when a host can read it, and the served page otherwise.
   *
   * The two are not interchangeable, which is why the order matters rather than being a
   * preference. A dev server transforms the document on its way out — Vite puts its client
   * script at the top of `<head>` and replaces inline module scripts with requests — so the
   * served copy answers "what does this page contain" but not "what is on line 113".
   */
  async #readOwnDocument(): Promise<string | null> {
    const host = this.#project;
    if (host) {
      const path = host.resolve(location.href);
      if (path) {
        const text = await host.read(path).catch(() => null);
        if (text !== null) return text;
      }
    }
    try {
      const response = await fetch(location.href, { credentials: 'same-origin' });
      if (response.ok) return await response.text();
    } catch {
      // An opaque origin, which is every local file opened directly. The folder is the
      // way through, and connecting one runs this again.
    }
    // The file the user picked for this page, when nothing else can read it.
    return this.#handedSource;
  }

  /**
   * The page's HTML as handed over through a file picker.
   *
   * Over `file://` without a folder this is the only copy of the source the editor can
   * have. Without it a saved copy is rebuilt from the live page, which carries whatever the
   * page's scripts built after loading: a slide deck's navigation dots were written into the
   * copy, and opening it ran the script again on top of them.
   */
  #handedSource: string | null = null;

  /**
   * What is known about who renders this element's content, if anything.
   *
   * `undefined` means the content was authored in the markup as far as the editor can
   * tell, which is the answer that lets it be edited in place.
   */
  provenanceOf(el = this.store.value.selected): Provenance | undefined {
    if (!el || this.options.detectScriptContent === false) return undefined;
    // Straight through: the overlay's own insertions and the user's own edits are
    // exempted inside `provenanceOf` itself, so there is nothing to filter here.
    return provenanceOf(el);
  }

  /**
   * Say what is known before the work is done, once per element per session.
   *
   * Once, because a warning that reappears on every click is a warning that gets
   * dismissed without reading — and the user has been told, and has chosen to continue,
   * which is their call to make. The action matters more than the sentence: the intent
   * was "change this text", so the useful reply is the edit that would hold rather than
   * an explanation with a dead end after it.
   *
   * Offered whenever there is anywhere to look, which is more often than there is a
   * recorded location: searching the page's scripts can find code that a comparison
   * against the HTML could only tell us exists. A dependency is the one case worth
   * declining — nobody wants to be sent into `node_modules`.
   */
  #warnScriptOwned(el: HTMLElement): void {
    if (this.#warnedAbout.has(el)) return;
    const provenance = this.renderRiskOf(el);
    if (!provenance) return;
    this.#warnedAbout.add(el);
    this.notify(
      describeProvenance(provenance),
      provenance.confidence === 'certain' ? 'warn' : 'info',
      provenance.vendor
        ? undefined
        : { label: 'Edit the code', run: () => void this.openSourceEdit(el) },
    );
  }

  /** Elements already warned about, so the notice is information and not nagging. */
  #warnedAbout = new WeakSet<HTMLElement>();

  /**
   * Watch an edit, and speak up if the page takes it back.
   *
   * The one signal that is evidence rather than inference, and the only one that catches
   * code reading its own DOM back to re-render from an attribute or a data store. When
   * it fires, the guess is settled: the element is recorded at full confidence, the user
   * is told what happened in the past tense, and the code route is offered — this time
   * on the strength of something that actually occurred.
   */
  #watchEdit(el: HTMLElement, expected: string): void {
    if (this.options.detectScriptContent === false) return;
    this.#editWatchers.get(el)?.();
    const stop = watchEditDurability(el, expected, (found) => {
      this.#editWatchers.delete(el);
      if (this.#destroyed) return;
      const provenance = markObservedRevert(el);
      this.#warnedAbout.add(el);
      this.#bumpRevision();
      this.notify(
        found
          ? `The page replaced your edit with “${clip(found)}”. ${describeProvenance(provenance)}`
          : `The page rebuilt this element and your edit went with it. ${describeProvenance(provenance)}`,
        'warn',
        provenance.vendor
          ? undefined
          : { label: 'Edit the code', run: () => void this.openSourceEdit(el) },
      );
    });
    this.#editWatchers.set(el, stop);
    this.#listeners.push(stop);
  }

  #editWatchers = new Map<HTMLElement, () => void>();

  /* ---------------------------------------------------------------------- */
  /* Editing the code behind rendered content                               */
  /* ---------------------------------------------------------------------- */

  /**
   * Open the code that renders this element, focused on the part that produces it.
   *
   * The dialog opens before the file has been read, holding what is already known —
   * which file, which element, what it says. A disk read is not instant and an empty
   * modal that fills in is far better than a button that appears to do nothing for a
   * beat and then produces a window.
   */
  async openSourceEdit(el = this.store.value.selected): Promise<boolean> {
    if (!el) return false;
    const provenance = provenanceOf(el);
    if (!provenance) {
      this.notify('This content is not rendered by the page’s code, so it can be edited in place.', 'info');
      return false;
    }
    const host = this.#project;
    const text = (el.textContent ?? '').trim();
    const fromProvenance = sourceTargetOf(provenance, (url) => host?.resolve(url) ?? null);

    this.store.patch({
      sourceEdit: {
        element: el,
        provenance,
        target: fromProvenance ?? { label: 'the page’s JavaScript' },
        file: null,
        window: null,
        draft: '',
        text,
        error: '',
        recorded: false,
        searched: false,
        candidates: 0,
      },
    });

    let target = fromProvenance;
    let file = target ? await this.#readSource(target) : null;
    /*
     * Whether the file was named by evidence or found by looking for the text, and how
     * many other files the text also appeared in. Both go to the dialog: a match that was
     * chosen from four is a different claim from one the build pointed at, and the reader
     * is the only one who can tell whether the pick is right.
     */
    let searched = false;
    let candidates = 0;

    /*
     * No location, so go and look for one.
     *
     * The baseline comparison knows content is generated without knowing what generated
     * it — it works by noticing an absence in the HTML, which names no script. But the
     * text on screen usually appears verbatim in whichever file builds it, so searching
     * the page's own scripts for it finds the file *and* the line, and does so however
     * long ago the render happened. This is what makes the offer real for a page that
     * had finished rendering before the editor loaded.
     */
    if (file === null) {
      const found = await this.#findTextInScripts(text, el);
      if (found) {
        target = found.target;
        file = found.file;
        candidates = found.candidates;
        searched = true;
      }
    }

    // Closed, or moved to another element, while the reads were in flight.
    const open = this.store.value.sourceEdit;
    if (!open || open.element !== el) return false;

    if (!target || file === null) {
      this.updateSourceEdit({
        error: host
          ? `Could not find the code that renders this in ${host.label}. Its text may be built from data, translated, or fetched.`
          : 'Connect the project folder so the page’s scripts can be read, and this can point at the code that renders it.',
      });
      return false;
    }

    const window = sourceWindow(file, text, target.line);
    this.updateSourceEdit({ target, file, window, draft: window.code, searched, candidates });
    return true;
  }

  /**
   * Find the page's text in one of the page's own scripts.
   *
   * First match wins, in document order, and only an exact literal counts — a script
   * that merely happens to be readable is not evidence of anything. The scripts are
   * read in parallel because they are small and a serial walk of half a dozen files is
   * a visible pause on a button press.
   */
  async #findTextInScripts(
    text: string,
    el: HTMLElement,
  ): Promise<{ target: SourceTarget; file: string; candidates: number } | null> {
    if (text.length < 4) return null;
    const sources = collectScriptSources(this.#project).filter(
      (source) => !source.readOnly && source.kind !== 'json',
    );
    if (!sources.length) return null;

    const read = await Promise.all(
      sources.map(async (source) => ({
        source,
        file: await fetchScriptSource(source, this.#project).catch(() => ''),
      })),
    );

    /*
     * Every file the string appears in, ranked — because "it appears here" is a
     * coincidence until something corroborates it.
     *
     * Taking the first match and calling it the source was the bug worth fixing: a
     * string can live in a copy of the data, a test, a translation table or a comment,
     * and the dialog then asserted the wrong file with total confidence. Scoring is what
     * turns that into a defensible pick, and the count is what lets the dialog admit
     * there were others.
     */
    const hits: Array<{ target: SourceTarget; file: string; score: number }> = [];
    const identifiers = [el.id, ...Array.from(el.classList)]
      .filter((name) => name && !name.startsWith('heo-'))
      .map((name) => name.toLowerCase());

    for (const { source, file } of read) {
      if (!file) continue;
      const window = sourceWindow(file, text);
      if (window.anchorKind !== 'literal') continue;

      let score = 1;
      const line = file.split('\n')[window.anchor - 1] ?? '';
      // A quoted occurrence is a value the code uses. An unquoted one is prose about it.
      if (/['"`]/.test(line)) score += 3;
      if (/^\s*(?:\/\/|\/\*|\*)/.test(line)) score -= 3;
      // The file also talks about this element, which is the corroboration that matters.
      const haystack = file.toLowerCase();
      if (identifiers.some((name) => haystack.includes(name))) score += 4;
      // And we already caught this script writing to the page at some point.
      if (source.href && this.#writingScripts.has(source.href)) score += 6;

      hits.push({
        file,
        score,
        target: { path: source.path, url: source.href, label: source.label, line: window.anchor },
      });
    }

    if (!hits.length) return null;
    hits.sort((a, b) => b.score - a.score);
    return { ...hits[0], candidates: hits.length };
  }

  /**
   * Scripts seen writing to the page, by URL.
   *
   * Kept so a text search can prefer a file that has demonstrably rendered something
   * over one that merely mentions the string. Fed by the wrappers, which means it is
   * only populated when the overlay loaded early enough to install them — so it sharpens
   * the ranking when available and costs nothing when not.
   */
  #writingScripts = new Set<string>();

  /**
   * The file's text, from disk when a project is connected and from the network when
   * the page can reach it.
   *
   * Disk first, and for the same reason the stylesheets read that way: a dev server can
   * hand back a transformed copy, and whatever is shown here is what gets written back
   * over the source.
   */
  async #readSource(target: SourceTarget): Promise<string | null> {
    const host = this.#project;
    if (host && target.path) {
      const text = await host.read(target.path).catch(() => null);
      if (text !== null) return text;
    }
    if (!target.url) return null;
    try {
      const response = await fetch(target.url, { credentials: 'same-origin' });
      return response.ok ? await response.text() : null;
    } catch {
      return null;
    }
  }

  updateSourceEdit(patch: Partial<SourceEdit>): void {
    const current = this.store.value.sourceEdit;
    if (!current) return;
    this.store.patch({ sourceEdit: { ...current, ...patch } });
  }

  closeSourceEdit(): void {
    if (this.store.value.sourceEdit) this.store.patch({ sourceEdit: null });
  }

  /**
   * Record the edit. Returns false and sets an error when there is nothing to record.
   *
   * Nothing happens to the page, and the dialog says so rather than pretending: the
   * file is what renders this content, so the screen keeps showing the old result until
   * the file is written and the page reloads. Recording it is what puts it in the save
   * plan and in the prompt, which is where it can actually take effect.
   */
  commitSourceEdit(): boolean {
    const pending = this.store.value.sourceEdit;
    if (!pending || !pending.file || !pending.window) return false;
    const refused = sourceEditIssues(pending)[0];
    const command = refused ? null : writeSourceEdit(pending.target, pending.file, pending.window, pending.draft);
    if (!command) {
      this.updateSourceEdit({ error: refused?.message ?? 'Nothing has changed in this window yet.' });
      return false;
    }
    this.history.commit(command, { alreadyApplied: true, journal: [] });
    this.updateSourceEdit({ recorded: true, error: '' });
    this.notify(
      `Recorded an edit to ${pending.target.label}. It reaches the page when the file is saved.`,
      'success',
      { label: 'Undo', run: () => this.undo() },
    );
    return true;
  }

  /** Finish editing. `commit` false discards the edit. */
  endTextEdit(commit = true): void {
    const el = this.store.value.textEditing;
    if (!el) return;
    const before = this.#textEditSnapshot;
    const beforeText = this.#textEditText;
    const beforeIdentity = this.#textEditIdentity;
    this.#textEditSnapshot = null;
    this.#textEditText = null;
    this.#textEditIdentity = undefined;
    // Belongs to the edit that is ending, and there is nothing left to tidy up in it.
    this.#pastedInto = null;
    el.removeAttribute('contenteditable');
    el.removeAttribute(EDITING_ATTR);
    el.removeAttribute('spellcheck');
    // Belongs to the edit that is ending; keeping it would let a later command act on a range
    // into text that has since been replaced.
    this.#textEditRange = null;
    this.store.patch({ textEditing: null });
    this.#textEditCleanup?.();
    this.#textEditCleanup = null;
    const session = this.#textEditJournal;
    this.#textEditJournal = null;
    /*
     * Put the element back node for node, not just markup for markup.
     *
     * Typing splits and merges text nodes, and the commands below this one on the stack name the
     * nodes they left behind. An edit that is discarded, or that ends where it began, still has
     * to hand those exact nodes back or undoing the earlier commands finds strangers.
     */
    const rollBack = (): void => {
      const ops = session?.end() ?? [];
      withoutProvenance(() => domRecorder.ignore(() => revertOps(ops)));
    };

    if (before == null) {
      session?.cancel();
      return;
    }
    if (!commit) {
      // Not attributed: this is the editor putting the element back, not the page
      // rendering it, and counting it would make a discarded edit the last one allowed.
      if (session) rollBack();
      else withoutProvenance(() => writeChildren(el, before, beforeIdentity));
      return;
    }
    /*
     * The browser's editing spaces go back to being spaces before the markup is read.
     *
     * Last chance to do it: the next line serialises the element, and `innerHTML` writes
     * U+00A0 out as `&nbsp;` — so anything still in the DOM at this point is in the file
     * from here on. Typing a space at the end of a paragraph is enough to produce one,
     * which is how `&nbsp;` was turning up in markup nobody had asked to change.
     */
    restorePlainSpaces(el, beforeText ?? el.textContent ?? '');
    // An effect picked with only a caret and never typed into leaves nothing behind.
    tidyEffects(el);
    const after = el.innerHTML;
    if (after === before) {
      rollBack();
      return;
    }
    const journal = session?.end();
    /*
     * Stamped before the element is claimed, because claiming it hides the answer.
     *
     * An edit to content the page renders has nowhere to go in the HTML: the element it
     * changes is not in that file, so writing the document cannot carry it and the next
     * render replaces it regardless. Recording *that* on the change is what lets the save
     * plan list it as unable to reach a file — which is honest — instead of quietly
     * folding it into the markup, which is how it used to be lost.
     *
     * Now that these edits are allowed rather than refused, this is the thing that keeps
     * the plan and the page from disagreeing about what a save will do.
     */
    const command = setInnerHTML(el, before, after, { before: beforeIdentity });
    /*
     * A revert observed earlier does not get to outlive being contradicted.
     *
     * `markObservedRevert` promotes a guess to `certain` and takes the element's user-owned
     * exemption away, and from then on every edit to it is listed as unable to reach a file.
     * That is the right answer when the page really does re-render — and an inescapable dead
     * end when it does not, which is what a single observation cannot distinguish. So editing
     * the same text again clears the verdict and lets the watcher settle it afresh: if the page
     * does take this edit back, the observation repeats within moments and the mark returns; if
     * it does not, the element goes back to being writable, as it should always have been.
     */
    if (provenanceOf(el)?.kind === 'observed') {
      forgetProvenance(el);
      this.#clearRenderedNotes(el);
    }
    const rendered = this.provenanceOf(el);
    /*
     * Only evidence stops a change reaching a file. A guess says so and stands aside.
     *
     * `possible` is the confidence for "this content changed after the page loaded" and for a
     * value that happens to match an attribute — inferences about what *might* be going on,
     * and the same inferences the editor's own activity can provoke. Stamping the note for
     * those made the plan refuse to write an ordinary paragraph on a suspicion, with no way for
     * the user to overrule it: the element stayed editable and stopped being saveable, which is
     * the worst of both. `certain` and `likely` are different — a template, a script literal, a
     * revert that was watched happening, or content absent from the served HTML — and those
     * still keep the change out of a file it genuinely cannot reach.
     *
     * The warning is unchanged either way. What changes is that a warning is all a guess gets.
     */
    if (rendered && rendered.confidence !== 'possible') {
      command.record.detail = {
        ...command.record.detail,
        rendered: describeProvenance(rendered),
      };
    }

    // The user has taken this element over. Said once, here, so no later signal can
    // decide the page generates content the user has just written by hand.
    markUserOwned(el);
    // Typing is never thrown away. A shape the file cannot hold is said now, with the way back.
    this.history.commit(command, { alreadyApplied: true, journal, validate: false });
    const unsavable = journal ? refusalFor(journal) : null;
    if (unsavable) {
      this.notify(`This edit cannot be saved as it is: ${unsavable}.`, 'warn', {
        label: 'Undo',
        run: () => this.undo(),
      });
    }
    // And now find out whether that was true. Every other signal predicts what will
    // happen to this edit; this one waits for it.
    this.#watchEdit(el, el.textContent ?? '');
    this.#bumpRevision();
  }

  /**
   * Drop the "cannot reach a file" note from changes already recorded for this element.
   *
   * Clearing the verdict is not enough on its own. The note is stamped onto each record when it
   * is made, and the save plan reads it from there — so a change recorded while the wrong
   * verdict stood went on being listed as unwritable no matter what was learned afterwards.
   * That is the state the user hit: an element they could edit freely and never save.
   *
   * Only ever called just after the verdict behind those notes has been withdrawn.
   */
  #clearRenderedNotes(el: HTMLElement): void {
    const key = elementKey(el);
    for (const record of this.history.records) {
      if (record.elementRef !== key || !record.detail?.rendered) continue;
      const { rendered: _dropped, ...rest } = record.detail;
      record.detail = rest;
    }
  }

  /**
   * Apply a rich-text command inside the active text edit.
   *
   * `document.execCommand` is deprecated but remains the only cross-browser way
   * to apply formatting to a live selection while preserving the caret. The
   * alternative — hand-rolled range surgery — is far more code and breaks
   * undo inside the contenteditable region.
   */
  formatText(command: 'bold' | 'italic' | 'underline' | 'strikeThrough' | 'removeFormat'): void {
    if (!this.store.value.textEditing) return;
    this.#restoreTextSelection();
    document.execCommand(command);
  }

  /**
   * Put the caret back where the user left it in the page before running a command.
   *
   * `execCommand` acts on whatever is selected right now, and the toolbar's own controls can
   * take that away. The format buttons dodge it by cancelling `pointerdown` so focus never
   * moves — but the link field cannot: it is an input, it has to be focused to be typed into,
   * and focusing it collapses the page selection. By the time Apply was pressed there was
   * nothing selected in the page, so `createLink` had nothing to wrap and the button looked
   * broken. Restoring the remembered range is what gives it something to act on.
   */
  #restoreTextSelection(): void {
    const el = this.store.value.textEditing;
    const range = this.#textEditRange;
    if (!el) return;
    const selection = getSelection();
    if (!selection) return;

    // Already in the right place: leave it exactly as it is rather than re-anchoring it.
    const current = selection.rangeCount ? selection.getRangeAt(0) : null;
    if (current && el.contains(current.commonAncestorContainer)) {
      el.focus({ preventScroll: true });
      return;
    }
    if (!range || !el.contains(range.commonAncestorContainer)) return;
    el.focus({ preventScroll: true });
    selection.removeAllRanges();
    selection.addRange(range);
  }

  /**
   * The last selection the user made inside the element being edited.
   *
   * Tracked continuously rather than captured by whoever needs it, so any control can act on
   * the selection without each one having to remember to save it first.
   */
  #textEditRange: Range | null = null;

  /**
   * The link the toolbar acts on: the one around the edited element, or the first one the
   * selection touches inside it. The same answer `insertLink` works from, so the field shows
   * the state of the link Apply is about to change.
   */
  linkAtSelection(): HTMLAnchorElement | null {
    const el = this.store.value.textEditing;
    if (!el) return null;
    const host = el.closest('a[href]');
    if (host instanceof HTMLAnchorElement) return host;
    return linksInSelection(el)[0] ?? null;
  }

  /**
   * Link the current selection, or change the link it is in. Empty `href` removes the link.
   *
   * A link the selection touches is always acted on as a whole: a caret in it, a word of it, or
   * a sweep that runs past its end all mean "this link". Leaving that to `createLink` and
   * `unlink` acted on the selected characters only — a caret did nothing at all, a word split
   * the link in two, and New tab landed on a fragment while the rest of the link kept its old
   * target. Only a selection that touches no link makes a new one.
   */
  insertLink(href: string, target?: '_blank' | null): void {
    const el = this.store.value.textEditing;
    if (!el) return;
    // The URL field had the focus a moment ago, so the page's selection has to come back first.
    this.#restoreTextSelection();
    const url = href.trim();
    const newTab = target === '_blank';

    /*
     * The link is the element being edited, or wraps it.
     *
     * Clicking a link selects the `<a>` itself, so that is usually the case. Nothing inside the
     * edit can change it: `unlink` cannot remove the editing host, and the edit is committed as
     * the element's inner markup, which carries none of its own attributes — so whatever was
     * done to it was rolled back and nothing reached the save. The edit is closed first, and
     * the change is made with the same commands the rest of the editor uses.
     */
    const host = el.closest('a[href]');
    if (host instanceof HTMLElement) {
      this.endTextEdit(true);
      if (!url) {
        this.unwrap(host);
        return;
      }
      const changed = Object.fromEntries(
        Object.entries(linkAttributes(host, url, newTab)).filter(
          ([name, value]) => host.getAttribute(name) !== value,
        ),
      );
      this.setAttributes(changed, 'Edit link', host);
      return;
    }

    const anchors = linksInSelection(el);
    if (anchors.length) {
      if (!url) {
        unwrapLinks(anchors);
      } else {
        for (const anchor of anchors) {
          for (const [name, value] of Object.entries(linkAttributes(anchor, url, newTab))) {
            if (value === null) anchor.removeAttribute(name);
            else anchor.setAttribute(name, value);
          }
        }
      }
      this.#bumpRevision();
      return;
    }
    if (!url) return;

    const selection = getSelection();
    if (!selection || selection.rangeCount === 0) return;
    if (selection.isCollapsed) {
      document.execCommand('insertHTML', false, `<a href="${escapeAttribute(url)}">${escapeAttribute(url)}</a>`);
    } else {
      document.execCommand('createLink', false, url);
    }
    /*
     * Found through the selection rather than by matching the href: `execCommand` does not
     * always keep the href verbatim, so a URL typed without a scheme could match nothing and
     * the New tab choice was silently dropped.
     */
    for (const anchor of selectedAnchors(el, url)) {
      for (const [name, value] of Object.entries(linkAttributes(anchor, url, newTab))) {
        if (name === 'href') continue;
        if (value === null) anchor.removeAttribute(name);
        else anchor.setAttribute(name, value);
      }
    }
    this.#bumpRevision();
  }

  /**
   * Whether a new link should open in a new tab, remembered between links.
   *
   * Held here rather than on the toolbar because the toolbar comes and goes: it renders nothing
   * between text edits, and anything kept in its own state is one re-render away from being
   * forgotten. The preference belongs to the session, so the session holds it.
   */
  linkOpensInNewTab = false;

  /* ---------------------------------------------------------------------- */
  /* Text effects (the text toolbar's menu)                                 */
  /* ---------------------------------------------------------------------- */

  /**
   * The effect the selection in the text edit sits in: its wrapper, which effect, and the text
   * style it wears if it was saved as one. Null outside an effect.
   */
  /**
   * Whether the text edit's selection is only a caret: the live one while it is in the text, else
   * the one kept for it (the focus is in a menu's field, which has a selection of its own).
   */
  textEditSelectionCollapsed(): boolean {
    const host = this.store.value.textEditing;
    const selection = getSelection();
    const current = selection?.rangeCount ? selection.getRangeAt(0) : null;
    const range = host && current && host.contains(current.commonAncestorContainer) ? current : this.#textEditRange;
    return range?.collapsed ?? true;
  }

  textEffectAtSelection(): { el: HTMLElement; effect: string; style: string | null } | null {
    const host = this.store.value.textEditing;
    if (!host) return null;
    const selection = getSelection();
    const current = selection?.rangeCount ? selection.getRangeAt(0) : null;
    const range = current && host.contains(current.commonAncestorContainer) ? current : this.#textEditRange;
    const el = effectWrapperAt(range, host);
    if (!el) return null;
    const style = Array.from(el.classList).find((name) => isTextStyle(this.classes.get(name))) ?? null;
    return { el, effect: el.getAttribute(TEXT_EFFECT_ATTR) ?? '', style };
  }

  /**
   * Put a text effect on the selection, as Bold does: the selected text is wrapped in a <span>
   * (a <mark> for a highlight) carrying the effect's styles; with only a caret, an empty one is
   * put there and what is typed next goes in it. The same effect again on its own text takes it
   * off; another one replaces it. Part of the text edit, committed with it.
   */
  applyTextEffect(id: string, colorId: string): void {
    const host = this.store.value.textEditing;
    const effect = textEffectById(id);
    if (!host || !effect) return;
    this.#restoreTextSelection();
    const selection = getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !host.contains(range.commonAncestorContainer)) return;
    const make = (): HTMLElement => {
      const el = document.createElement(effect.mark ? 'mark' : 'span');
      el.setAttribute(TEXT_EFFECT_ATTR, effect.id);
      el.setAttribute('style', effectStyle(effect, effectColorById(colorId)));
      return el;
    };
    const current = this.textEffectAtSelection();
    if (current && current.effect === id && !current.style) {
      unwrapEffect(current.el);
    } else if (current) {
      rewrap(current.el, make);
    } else if (!wrapsInline(range)) {
      this.notify('Text effects go on words within one paragraph. Select less, then try again.', 'warn');
      return;
    } else {
      wrapRange(range, make);
    }
    this.#rememberTextSelection();
  }

  /** The effect under the selection in another colour. A saved style is left as it is: it is shared. */
  recolorTextEffect(colorId: string): void {
    const current = this.textEffectAtSelection();
    const effect = current ? textEffectById(current.effect) : undefined;
    if (!current || !effect || current.style) return;
    current.el.setAttribute('style', effectStyle(effect, effectColorById(colorId)));
  }

  /** Take the effect under the selection off, its words left as they were. */
  removeTextEffect(): void {
    const current = this.textEffectAtSelection();
    if (!current) return;
    unwrapEffect(current.el);
    this.#rememberTextSelection();
  }

  /** The text styles saved from text effects, in the list's order. */
  textEffectStyles(): Array<{ entry: DesignClass; name: string; effect: string }> {
    return this.textStyles()
      .filter((one) => isTextEffectStyle(one.entry))
      .map((one) => ({ entry: one.entry, name: one.name, effect: one.entry.declarations[TEXT_EFFECT_MARKER]?.trim() ?? '' }));
  }

  /**
   * "Save as text style": the effect under the selection becomes a text style (a class in the
   * design system, listed with the others), and its wrapper wears the class instead of the
   * inline styles. The class is one undo step; the wrapper's change goes with the text edit.
   */
  saveTextEffectStyle(name: string): string | null {
    const current = this.textEffectAtSelection();
    const label = name.trim();
    if (!current || current.style || !label) return null;
    const declarations = inlineDeclarations(current.el);
    const entry: DesignClass = {
      name: this.classes.uniqueName(textStyleClass(label)),
      label,
      declarations: storedTextEffect(label, current.effect, declarations, this.#nextTextStyleOrder()),
      origin: 'user',
    };
    this.history.commit({
      label: `Save text style ${label}`,
      subject: `text-style:${entry.name}`,
      record: {
        id: nextChangeId(),
        kind: 'token-class',
        summary: `Create text style .${entry.name} from a text effect`,
        target: `.${entry.name}`,
        detail: { ...entry.declarations },
        at: Date.now(),
      },
      apply: () => this.classes.upsert(entry),
      revert: () => this.classes.remove(entry.name),
    });
    current.el.removeAttribute('style');
    current.el.classList.add(entry.name);
    this.#bumpRevision();
    this.#restoreTextSelection();
    return entry.name;
  }

  /**
   * Put a text style on the selected words (or on what is typed next), as `applyTextEffect` does:
   * any of the page's text styles, the ones saved from an effect and the others (Heading 1, Lede).
   * Again on its own text, it comes off.
   */
  applyTextEffectStyle(className: string): void {
    const host = this.store.value.textEditing;
    const entry = this.classes.get(className);
    if (!host || !entry || !isTextStyle(entry)) return;
    const effect = textEffectById(entry.declarations[TEXT_EFFECT_MARKER]?.trim() ?? '');
    this.#restoreTextSelection();
    const selection = getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !host.contains(range.commonAncestorContainer)) return;
    const make = (): HTMLElement => {
      const el = document.createElement(effect?.mark ? 'mark' : 'span');
      el.setAttribute(TEXT_EFFECT_ATTR, effect?.id ?? 'style');
      el.className = entry.name;
      return el;
    };
    const current = this.textEffectAtSelection();
    if (current && current.style === className) unwrapEffect(current.el);
    else if (current) rewrap(current.el, make);
    else if (!wrapsInline(range)) {
      this.notify('Text effects go on words within one paragraph. Select less, then try again.', 'warn');
      return;
    } else wrapRange(range, make);
    this.#rememberTextSelection();
  }

  /** The selection as it is now is what the next command acts on. */
  #rememberTextSelection(): void {
    const host = this.store.value.textEditing;
    const selection = getSelection();
    if (!host || !selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (host.contains(range.commonAncestorContainer)) this.#textEditRange = range.cloneRange();
  }

  /* ---------------------------------------------------------------------- */
  /* Drag reordering                                                        */
  /* ---------------------------------------------------------------------- */

  startDrag(el: HTMLElement, x: number, y: number): void {
    if (!isMutable(el) || !el.parentNode) return;
    // A gesture already in flight has to be resolved first. This is reachable
    // through the public engine, and starting a second drag without releasing the
    // first would leave that element translucent and unclickable for good.
    if (this.store.value.drag) this.cancelDrag();
    this.endTextEdit(true);
    this.#clearDragTimer();
    // The move itself is journaled; the preview styling on the element is not part of it.
    this.#dragJournal?.cancel();
    this.#dragJournal = domRecorder.begin(movesOf(el), shadowRootsOf(el));
    // The preview treatment lives in the page stylesheet, keyed on this attribute.
    el.setAttribute(DRAGGING_ATTR, '');
    el.style.setProperty('pointer-events', 'none', 'important');
    this.#dragPending = null;
    this.#dragLeftHomeAt = null;
    this.#dragDwell = null;
    this.#dragSettledAt = performance.now();
    this.#dragSettledAtPointer = { x, y };
    this.store.patch({
      drag: {
        element: el,
        origin: {
          parent: el.parentNode,
          nextSibling: el.nextSibling,
          // Read now, while nothing has moved yet. See `DragState.origin`.
          parentAnchor: el.parentElement ? anchorFor(el.parentElement) : undefined,
        },
        pointer: { x, y },
        willCancel: false,
        hint: 'Drag to reorder',
        // A drag starts scoped to where the element already lives.
        home: el.parentNode,
        decision: null,
        waiting: null,
        pending: false,
      },
      hovered: null,
      quickMenuOpen: false,
      insertAnchor: null,
    });

    /*
     * The pointer is holding something, so it cannot also reach for a scrollbar: pushing towards
     * the edge of the screen is how the rest of the page is reached during a drag.
     *
     * Fed from the store rather than from pointer events, because the whole point is that it
     * keeps working while the pointer is held still — and `moved` replays the last known pointer
     * through `updateDrag` so the drop target follows the content sliding underneath it.
     */
    this.#stopEdgeScroll?.();
    this.#stopEdgeScroll = startEdgeScroll({
      pointer: () => this.store.value.drag?.pointer ?? null,
      moved: (at) => {
        if (this.store.value.drag) this.updateDrag(at.x, at.y);
      },
      // Held, not stopped: coming back inside the window resumes the drag, so it must also be
      // able to resume scrolling.
      suspended: () => this.store.value.drag?.willCancel === true,
    });
  }

  /** Cancels the edge-scroll loop belonging to the drag in flight. */
  #stopEdgeScroll: (() => void) | null = null;

  /**
   * Update the in-flight drag.
   *
   * The dragged element is physically moved to the candidate position rather than
   * previewed with a placeholder line, so what the user sees during the drag is
   * the real layout they will get on release: neighbours shift to open the gap,
   * and the element itself renders translucent to say it is not committed yet.
   *
   * The gesture is scoped to one parent at a time — see `planDrag` — which is what
   * makes the preview stable: only the parent's own children can move, so the
   * ground under the pointer stays where it was. Three further guards keep the
   * reordering itself honest. A slot must persist for `dwell` before the DOM is
   * touched, so grazing a boundary announces the move without performing it. After
   * a move, `settle` ignores fresh candidates while the reflow animates, otherwise
   * the siblings that just shifted land under the pointer and propose moving
   * straight back. And the before/after choice is sticky around an element's
   * midpoint, so sub-pixel pointer noise cannot flip it.
   */
  updateDrag(x: number, y: number): void {
    const drag = this.store.value.drag;
    if (!drag) return;
    this.#clearDragTimer();

    /*
     * Outside means outside, now that the edge is where scrolling is asked for.
     *
     * This used to count the outer four pixels of the viewport as having left it. That was
     * harmless while the edge meant nothing, and wrong the moment it became the way to reach the
     * rest of the page: pushing right up to the edge to keep scrolling — which is exactly what
     * the last stretch of the band invites — announced the move was about to be abandoned.
     * Pointer capture reports coordinates beyond the window, so the real thing is detectable.
     *
     * And a little past the edge is still the edge. A mouse pushed to it overshoots by a few
     * pixels, and counting those as having left put the drag into "release to cancel", which
     * pauses the scrolling and, after a moment, throws its warm-up and gears away: pushing harder
     * at the edge slowed the page down. Leaving takes a deliberate move out, past the margin.
     */
    const margin = DRAG_LEAVE_MARGIN;
    const outside = x < -margin || y < -margin || x > innerWidth + margin || y > innerHeight + margin;
    if (outside) {
      if (!drag.willCancel) this.#applyDrop(drag.origin.parent, drag.origin.nextSibling, drag.element);
      this.#dragPending = null;
      this.#dragLeftHomeAt = null;
      this.#dragDwell = null;
      this.store.patch({
        drag: {
          ...drag,
          pointer: { x, y },
          willCancel: true,
          hint: 'Release outside to cancel',
          // Back at the origin, so the last conclusion no longer describes
          // anything; keeping it would make the sticky band replay a decision
          // about an element the pointer has long since left.
          home: drag.origin.parent,
          decision: null,
          waiting: null,
          pending: false,
        },
      });
      return;
    }

    const now = performance.now();
    const plan = planDrag(
      drag.element,
      {
        home: drag.home,
        decision: drag.decision,
        leftHomeAt: this.#dragLeftHomeAt,
        dwell: this.#dragDwell,
      },
      x,
      y,
      now,
      DRAG_TIMING.reparent,
    );
    this.#dragLeftHomeAt = plan.leftHomeAt;
    this.#dragDwell = plan.dwell;

    const base = {
      ...drag,
      pointer: { x, y },
      willCancel: false,
      home: plan.home,
      hint: plan.hint,
      waiting: plan.waiting,
    };

    // A re-parent countdown owns the gesture, so reordering stops for its duration.
    // Two reasons, and the second is the one that matters: the pointer is aiming
    // into another container or out of this one, so shuffling siblings underneath
    // it is not what was asked — and doing it moves the target out from under the
    // pointer, which meant the hold could never finish. The countdown also has to
    // tick itself along, because holding still is the whole gesture.
    if (plan.waiting) {
      this.#dragPending = null;
      this.store.patch({ drag: { ...base, pending: false } });
      this.#scheduleDragTick(x, y, DRAG_TIMING.tick);
      return;
    }

    // Already in the proposed slot: nothing to schedule, but the decision is worth
    // recording so the next sample stays on this side of the midpoint.
    if (
      drag.element.parentNode === plan.placement.parent &&
      drag.element.nextSibling === plan.placement.before
    ) {
      this.#dragPending = null;
      this.store.patch({ drag: { ...base, decision: plan.decision, pending: false } });
      return;
    }

    const travelled = Math.hypot(x - this.#dragSettledAtPointer.x, y - this.#dragSettledAtPointer.y);
    const settling = now - this.#dragSettledAt < DRAG_TIMING.settle;
    if (settling && travelled < DRAG_TIMING.escape) {
      this.store.patch({ drag: { ...base, hint: drag.hint } });
      this.#scheduleDragTick(x, y, DRAG_TIMING.settle - (now - this.#dragSettledAt));
      return;
    }

    if (!this.#dragPending || !samePlacement(this.#dragPending.placement, plan.placement)) {
      this.#dragPending = { placement: plan.placement, since: now };
    }
    const waited = now - this.#dragPending.since;
    if (waited < DRAG_TIMING.dwell) {
      // Announce the destination now, move later. The chip is instant feedback;
      // the page only reflows once the intent has held.
      this.store.patch({ drag: { ...base, pending: true } });
      this.#scheduleDragTick(x, y, DRAG_TIMING.dwell - waited);
      return;
    }

    const moved = this.#applyDrop(plan.placement.parent, plan.placement.before, drag.element);
    this.#dragPending = null;
    this.store.patch({ drag: { ...base, decision: plan.decision, pending: false } });
    if (moved) {
      this.#dragSettledAt = performance.now();
      this.#dragSettledAtPointer = { x, y };
      this.#bumpGeometry();
    }
  }

  endDrag(): void {
    const drag = this.store.value.drag;
    if (!drag) return;
    if (drag.element === this.#blockDrag?.placeholder) {
      void this.endBlockDrag();
      return;
    }
    this.#clearDragTimer();
    // The gesture is over, so nothing should still be scrolling on its behalf.
    this.#stopEdgeScroll?.();
    this.#stopEdgeScroll = null;
    this.#dragPending = null;
    this.#dragLeftHomeAt = null;
    this.#dragDwell = null;
    drag.element.style.removeProperty('pointer-events');
    tidyStyleAttribute(drag.element);

    if (drag.willCancel) {
      this.#dragJournal?.cancel();
      this.#dragJournal = null;
      this.#applyDrop(drag.origin.parent, drag.origin.nextSibling, drag.element);
      settleDrop(drag.element);
      this.store.patch({ drag: null });
      this.notify('Move cancelled.', 'info');
      this.#bumpGeometry();
      return;
    }

    const command = moveCommandFromOrigin(drag.element, drag.origin, 'Move');
    this.store.patch({ drag: null });
    // The element is already where it belongs — it went there as the preview — so
    // committing is only about turning that preview solid.
    settleDrop(drag.element);
    const journal = this.#dragJournal?.end();
    this.#dragJournal = null;
    if (command) {
      this.history.commit(command, { alreadyApplied: true, journal });
      this.notify('Moved.', 'success', { label: 'Undo', run: () => this.undo() });
    } else if (journal?.length) {
      // Moved and moved back: the place is the same, the path there is not undoable, so undo it now.
      withoutProvenance(() => domRecorder.ignore(() => revertOps(journal)));
    }
    this.#bumpGeometry();
  }

  cancelDrag(): void {
    const drag = this.store.value.drag;
    if (!drag) return;
    if (drag.element === this.#blockDrag?.placeholder) {
      this.cancelBlockDrag();
      return;
    }
    this.#clearDragTimer();
    // The gesture is over, so nothing should still be scrolling on its behalf.
    this.#stopEdgeScroll?.();
    this.#stopEdgeScroll = null;
    this.#dragPending = null;
    this.#dragLeftHomeAt = null;
    this.#dragDwell = null;
    drag.element.style.removeProperty('pointer-events');
    tidyStyleAttribute(drag.element);
    this.#dragJournal?.cancel();
    this.#dragJournal = null;
    this.#applyDrop(drag.origin.parent, drag.origin.nextSibling, drag.element);
    settleDrop(drag.element);
    this.store.patch({ drag: null });
    this.#bumpGeometry();
  }

  /* ---------------------------------------------------------------------- */
  /* Dragging a block in from the library                                   */
  /* ---------------------------------------------------------------------- */
  /**
   * A block being dragged from the library, and the stand-in that rides the drag for it.
   *
   * The stand-in is what the reorder drag moves: an element the size of a short block, named
   * for it, put into the page where the pointer first lands. So a block finds its place exactly
   * as an element being moved does — the same planning, the same dwell, the same neighbours
   * stepping aside, the same edge scrolling — and on release the real block is inserted where
   * the stand-in ended up, as one undo step, and the stand-in goes. It is never recorded: it is
   * put in and taken out with the page's observers and the journal looking away.
   */
  #blockDrag: { block: LibraryBlock; props: Record<string, unknown>; placeholder: HTMLElement | null } | null = null;

  /** Whether the drag in flight is a block coming in from the library, rather than a move. */
  get draggingBlock(): boolean {
    return Boolean(this.#blockDrag);
  }

  /** Begin dragging `block` from the library. Nothing changes until the pointer is over the page. */
  startBlockDrag(block: LibraryBlock, props: Record<string, unknown> = this.library.defaultProps(block)): void {
    if (this.store.value.drag) this.cancelDrag();
    this.#blockDrag = { block, props, placeholder: null };
  }

  /**
   * The block's drag moved. Over the overlay, or before it has reached the page, nothing happens;
   * the first time it is over the page, the stand-in goes in beside what is under the pointer and
   * the reorder drag takes over from there.
   */
  updateBlockDrag(x: number, y: number): void {
    const pending = this.#blockDrag;
    if (!pending) return;
    if (pending.placeholder && this.store.value.drag?.element === pending.placeholder) {
      this.updateDrag(x, y);
      return;
    }
    const at = this.#pageElementAt(x, y);
    if (!at) return;
    const placeholder = blockStandIn(pending.block);
    const box = at.getBoundingClientRect();
    // Beside what is under the pointer, on the side the pointer is on; at the end of the body
    // when that is all there is.
    const parent = at === document.body ? document.body : at.parentNode;
    const before = at === document.body ? null : y < box.top + box.height / 2 ? at : at.nextSibling;
    if (!parent) return;
    withoutProvenance(() => domRecorder.ignore(() => parent.insertBefore(placeholder, before)));
    pending.placeholder = placeholder;
    this.startDrag(placeholder, x, y);
    if (this.store.value.drag?.element !== placeholder) {
      withoutProvenance(() => domRecorder.ignore(() => placeholder.remove()));
      pending.placeholder = null;
      return;
    }
    // The chip names the block, not its stand-in; where it goes is the drag's own hint.
    const started = this.store.value.drag;
    if (started) this.store.patch({ drag: { ...started, label: pending.block.name } });
    this.updateDrag(x, y);
  }

  /** Released: insert the block where the stand-in is, or nothing when the drag was abandoned. */
  async endBlockDrag(): Promise<HTMLElement | null> {
    const pending = this.#blockDrag;
    if (!pending) return null;
    const placeholder = pending.placeholder;
    const drag = this.store.value.drag;
    if (!placeholder || !drag || drag.element !== placeholder) {
      // Released before it ever reached the page: there is nothing to insert, or to undo.
      this.#blockDrag = null;
      return null;
    }
    if (drag.willCancel) {
      this.cancelBlockDrag();
      this.notify('Insert cancelled.', 'info');
      return null;
    }
    const anchor = standInAnchor(placeholder);
    this.#finishBlockDrag();
    return anchor ? this.insertBlock(pending.block, pending.props, anchor) : null;
  }

  /** Abandon the block's drag: the stand-in goes, and nothing was ever written. */
  cancelBlockDrag(): void {
    if (!this.#blockDrag) return;
    this.#finishBlockDrag();
  }

  /** The drag's own cleanup, then the stand-in out of the page, unrecorded. */
  #finishBlockDrag(): void {
    const pending = this.#blockDrag;
    this.#blockDrag = null;
    this.#clearDragTimer();
    this.#stopEdgeScroll?.();
    this.#stopEdgeScroll = null;
    this.#dragPending = null;
    this.#dragLeftHomeAt = null;
    this.#dragDwell = null;
    this.#dragJournal?.cancel();
    this.#dragJournal = null;
    const placeholder = pending?.placeholder;
    if (placeholder) withoutProvenance(() => domRecorder.ignore(() => placeholder.remove()));
    if (this.store.value.drag) this.store.patch({ drag: null });
    this.#bumpGeometry();
  }

  /** The page element under a point: none over the overlay, or outside the window. */
  #pageElementAt(x: number, y: number): HTMLElement | null {
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return null;
    const top = document.elementFromPoint(x, y);
    if (!top || isOverlayNode(top)) return null;
    for (let el: Element | null = top; el; el = el.parentElement) {
      /*
       * The body's own margin is a gap between things, not a place: crossing it on the way from
       * the panel put the block at the top level of the page, before everything, when the
       * pointer was on its way into the content. Only an empty page lands there.
       */
      if (el === document.body) {
        const empty = !Array.from(document.body.children).some((one) => one instanceof HTMLElement && !isOverlayNode(one) && isMutable(one));
        return empty ? document.body : null;
      }
      if (!(el instanceof HTMLElement) || !isMutable(el)) continue;
      // A block goes beside a block, never into a run of text: a word or a link inside a
      // paragraph stands for the paragraph.
      const parent = el.parentElement;
      if (parent && parent !== document.body && TEXT_FLOW.test(parent.localName)) continue;
      if (getComputedStyle(el).display.startsWith('inline') && parent && parent !== document.body) continue;
      return el;
    }
    return null;
  }

  /**
   * Move the element, animating everything the move displaced.
   *
   * Measuring both parents before the insertion and replaying the difference
   * afterwards is what turns a hundred-pixel jump into a glide, and it is why the
   * neighbours appear to step aside to make room rather than teleport.
   *
   * Not attributed to the page, and this is the one structural mutation that had to say so
   * for itself.
   *
   * Everywhere else the editor changes the DOM it goes through `History.commit`, which wraps
   * `apply()` in `withoutProvenance`. A drag is the exception: the element is moved as the
   * preview, so the commit arrives with `alreadyApplied` and there is no `apply()` to wrap.
   * That left the real mutation running with attribution on, and both observers took it for
   * the page's work — the runtime observer marked the moved element as generated, and the
   * durability watcher on a previously edited element saw its subtree change and announced
   * that "the page replaced your edit". Neither was true, and the second one is worse than
   * noise: it promotes a guess to `certain` and withdraws the element's user-owned exemption,
   * so an element the user had just written by hand stopped being saveable.
   *
   * Every call to this is inside a gesture the user is performing, including the ones that
   * put the element back on cancel, so all of them belong in here.
   */
  #applyDrop(parent: Node, before: Node | null, el: HTMLElement): boolean {
    if (el.parentNode === parent && el.nextSibling === before) return false;
    const rects = captureRects(neighbourhood(el.parentNode, parent));
    /*
     * The drag is the one move that never runs a command's `apply`, so it has to say this
     * for itself — the same reason `withoutProvenance` is here rather than in `commit`.
     * `withoutProvenance` covers the observers that watch the mutation happen; this covers
     * the comparison against the file, which happens later and cannot be suppressed.
     */
    markRelocated(el);
    const placed = withoutProvenance(() => {
      try {
        parent.insertBefore(el, before);
        return true;
      } catch {
        // A node that cannot accept this element; leave the placement alone and
        // wait for the pointer to reach somewhere valid.
        return false;
      }
    });
    if (!placed) return false;
    this.#followReflow(playFlip(rects));
    return true;
  }

  /**
   * Re-evaluate at the last pointer position once a delay has elapsed.
   *
   * Both the dwell and settle windows are time-based, and the pointer may well
   * have stopped moving inside one of them. Without this the pending move would
   * sit there unapplied until the user jiggled the mouse.
   */
  #scheduleDragTick(x: number, y: number, delay: number): void {
    this.#clearDragTimer();
    this.#dragTimer = setTimeout(() => {
      this.#dragTimer = null;
      if (this.store.value.drag) this.updateDrag(x, y);
    }, Math.max(8, delay));
  }

  #clearDragTimer(): void {
    if (this.#dragTimer === null) return;
    clearTimeout(this.#dragTimer);
    this.#dragTimer = null;
  }

  /* ---------------------------------------------------------------------- */
  /* Resizing, moving and rotating by hand                                  */
  /* ---------------------------------------------------------------------- */

  #transform: TransformSnapshot | null = null;
  /** The condition the Styles panel's strip has picked, by its key (`base`, `tablet`, `state::hover@tablet`). */
  #editCondition: string | null = null;
  #stopTransformScroll: (() => void) | null = null;
  #transformPointer: Point | null = null;
  #transformModifiers = { shift: false, alt: false };
  /** The furthest the pointer has been from where it started, for the autoscroll gate. */
  #transformTravel = 0;

  /**
   * Begin a handle drag. Returns false when this element cannot be manipulated that way.
   *
   * The Offsets panel and these handles are two ways into the same four properties, which is the
   * point: a number is right when you know the number, and a corner is right when what you know
   * is "a bit further left". Neither is a substitute for the other and both write the same CSS.
   */
  startTransform(
    el: HTMLElement,
    mode: TransformMode,
    handle: ResizeHandle | null,
    x: number,
    y: number,
  ): boolean {
    if (!el.isConnected || this.store.value.drag) return false;
    if (this.store.value.transform) this.cancelTransform();
    // A live text edit and a handle drag both want the pointer, and the text edit was there
    // first — so it is committed rather than fought with.
    this.endTextEdit(true);

    /*
     * Two readings of the same properties, and the gesture needs both.
     *
     * `inline` is what to put back, and goes through the preview so a value someone is halfway
     * through typing in the panel is not adopted as the state this gesture started from.
     * `authored` is what the cascade actually settled on, as written — which is where the unit and
     * the starting number come from.
     */
    const cascade = cascadedDeclarations(appliedRules(el));
    // The gesture's arithmetic is in page CSS px; the pointer is in screen px (a fitted preview).
    const scale = pageScale();
    const gesture = readSnapshot(el, mode, handle, x / scale, y / scale, {
      inline: (property) => this.inlineStyle(property, el),
      authored: (property) =>
        this.inlineStyle(property, el) || cascade.get(property)?.value || '',
    });
    if (!gesture) return false;
    this.#transform = gesture;
    this.#transformPointer = { x, y };
    this.#transformModifiers = { shift: false, alt: false };
    this.#transformTravel = 0;

    this.store.patch({
      transform: { element: el, mode, handle, readout: '', hint: '' },
      hovered: null,
      quickMenuOpen: false,
      insertAnchor: null,
    });

    /*
     * The pointer is holding a handle, so it cannot also reach for a scrollbar — pushing towards
     * the edge is how the rest of the page is reached. The same loop the reorder drag uses, fed
     * from the last known pointer so it keeps working while the hand is held still.
     */
    this.#stopTransformScroll?.();
    this.#stopTransformScroll = startEdgeScroll({
      pointer: () => this.#transformPointer,
      moved: (at) => {
        if (this.#transform) this.updateTransform(at.x, at.y, this.#transformModifiers);
      },
      /*
       * Held until the gesture has actually gone somewhere.
       *
       * A handle sits *on* the element's edge, so an element near the top of the page has its
       * north handle inside the edge-scroll band before the pointer has moved at all. Engaging
       * immediately would scroll the page out from under a user who only wanted to nudge a border
       * by two pixels — the affordance would fight the very adjustment it is for. A deliberate
       * drag towards the edge travels much further than this, so nothing is lost.
       */
      suspended: () => this.#transformTravel < TRANSFORM_SCROLL_TRAVEL,
    });
    return true;
  }

  /**
   * Follow the pointer.
   *
   * Written straight onto the style attribute rather than through `previewStyle`, which holds one
   * property at a time — and a corner drag writes four. The snapshot taken at the start is what
   * makes that safe to do repeatedly: whatever this paints, `#restoreTransform` puts back
   * exactly, which is what lets the release record one honest before-and-after.
   */
  updateTransform(x: number, y: number, modifiers: { shift: boolean; alt: boolean }): void {
    const gesture = this.#transform;
    if (!gesture) return;
    this.#transformPointer = { x, y };
    this.#transformModifiers = modifiers;
    const scale = pageScale();
    // In page CSS px, as `gesture.start` is.
    this.#transformTravel = Math.max(
      this.#transformTravel,
      Math.hypot(x / scale - gesture.start.x, y / scale - gesture.start.y),
    );

    const step = stepFor(gesture, x / scale, y / scale, modifiers);
    gesture.written = step.declarations;
    for (const [property, value] of Object.entries(step.declarations)) {
      if (value) gesture.el.style.setProperty(property, value);
      else gesture.el.style.removeProperty(property);
    }

    const state = this.store.value.transform;
    if (state && (state.readout !== step.readout || state.hint !== step.hint)) {
      this.store.patch({ transform: { ...state, readout: step.readout, hint: step.hint } });
    }
    // Geometry only: `#bumpRevision` would re-render the styles panel on every frame, and the
    // panel is not what the user is looking at.
    this.#bumpGeometry();
  }

  /**
   * Put the element back exactly as the gesture found it.
   *
   * Run before committing, not instead of it. The command records the element's `before` at the
   * moment it is built, so building it while the drag's own paint is still on the attribute would
   * record the last frame of the gesture as the state to undo to — and undo would then appear to
   * do nothing at all.
   */
  #restoreTransform(gesture: TransformSnapshot): void {
    for (const [property, value] of Object.entries(gesture.inline)) {
      if (value) gesture.el.style.setProperty(property, value);
      else gesture.el.style.removeProperty(property);
    }
    tidyStyleAttribute(gesture.el);
  }

  #releaseTransform(): TransformSnapshot | null {
    const gesture = this.#transform;
    this.#transform = null;
    this.#stopTransformScroll?.();
    this.#stopTransformScroll = null;
    this.#transformPointer = null;
    if (gesture) this.store.patch({ transform: null });
    return gesture;
  }

  /**
   * What the Styles panel's strip has picked, so a gesture on the page writes where the panel
   * would: set by the panel as it draws. Only its size is used (see #gestureSize).
   */
  setEditCondition(key: string): void {
    this.#editCondition = key || 'base';
  }

  /**
   * The size a gesture on the page writes at: the size picked on the strip when it is on screen,
   * else the size the previewed width shows; `base` (the element's inline style, as ever) at
   * Actual, or a width no size covers. Never a state: a :hover is not what is being looked at while
   * the element is dragged.
   */
  #gestureSize(model: ElementModel): string {
    const key = this.#editCondition;
    // Nothing said since the width changed (the panel is not drawn): the width's size, unless
    // "Edit for all sizes" was asked from the toolbar.
    if (key === null) return this.store.value.allSizes ? 'base' : previewSlot(model, this.viewport.width);
    const media = !key.startsWith('state:') ? key : key.includes('@') ? key.slice(key.indexOf('@') + 1) : 'base';
    // Base picked while a size is previewed is a choice now, the panel picking the size itself.
    if (media === 'base') return 'base';
    const query = conditionMedia(model, media);
    if (query !== null && mediaApplies(query, null)) return media;
    return previewSlot(model, this.viewport.width);
  }

  /**
   * A gesture's values at a size: each where a value typed in the panel at that size goes (the
   * element's own class there, else its new class; cascade-places.ts), with an inline value that
   * would hide it moved to the same class at Base in the same step, as the panel's rows do. One
   * undo entry, and where it went; null when nothing could be written there, for the caller to fall
   * back on inline.
   *
   * Without this a drag while previewing a phone wrote `left` inline, which is every size at once:
   * the phone layout was fixed and the desktop one moved with it.
   */
  #writeTransformAt(gesture: TransformSnapshot, size: string, label: string): string | null {
    const el = gesture.el;
    const model = this.elementModel(el);
    const cond = { media: size, state: '' };
    const atBase = { media: 'base', state: '' };
    const options = { ownedClass: (name: string) => this.classes.get(name) ?? null };
    const inline: AddDestination = { kind: 'target', target: { kind: 'inline', element: el } };
    const writes: Array<{ dest: AddDestination; property: string; value: string }> = [];
    const handedOff: string[] = [];
    let where = '';
    for (const [property, value] of Object.entries(gesture.written)) {
      if (!value) continue;
      const places = placesFor(model, property, cond, el, options);
      const picked = places.length ? defaultPlace(model, el, cond, places) : undefined;
      if (!picked || picked.target?.kind === 'readonly') return null;
      /*
       * The element's own inline value would hide the one written at the size: the usual case
       * right after it was made absolute, which pins its offsets inline. It moves to Base in the
       * picked place's family (the element's own class, else its new class), so every other size
       * keeps it. The panel's hand-off is tried first; it declines when it cannot prove the order of
       * two rules not written yet, which is this case, so the base place is then taken directly and
       * the result checked on the page below.
       */
      const own = model.inline.find((one) => one.property.toLowerCase() === property.toLowerCase());
      const handOff = inlineHandOff(model, property, cond, picked, el, options);
      const base = handOff?.base.dest ?? (own && !own.important ? this.#baseOf(picked, property, el, model, atBase, options) : null);
      if (own && !own.important && base) {
        writes.push({ dest: base, property, value: handOff?.value ?? own.value }, { dest: inline, property, value: '' });
        handedOff.push(property);
      }
      writes.push({ dest: picked.dest, property, value });
      where ||= `${picked.label}${picked.media ? ` ${mediaLabel(picked.media)}` : ''}`;
    }
    if (!writes.length) return null;
    // Its own step, so taking it back below takes back this write alone.
    this.history.sealStep();
    const before = this.history.size;
    this.writeDeclarationsTo(writes, label, el);
    /*
     * Landed where the hand let go, or not at all. A size's rule that something still beats (the
     * inline value it could not be moved past, a stronger rule) would leave the element drawn
     * where it started: the drag "came back". Then it is taken back, and the caller writes inline.
     */
    const computed = getComputedStyle(el);
    const landed = Object.entries(gesture.written).every(([property, value]) => {
      const want = /^(-?[\d.]+)px$/.exec(value.trim());
      if (!want) return true;
      return Math.abs(Number.parseFloat(computed.getPropertyValue(property)) - Number(want[1])) < 0.75;
    });
    if (!landed) {
      if (this.history.size > before) this.history.undo();
      return null;
    }
    if (handedOff.length) {
      this.notify(`Moved the element's inline ${handedOff.join(', ')} to Base, so the values at this size can apply.`, 'info');
    }
    return where;
  }

  /** The Base place of a picked place's family: its own class's rule at Base, or its new class at Base. */
  #baseOf(
    picked: { key: string; family: string | null },
    property: string,
    el: HTMLElement,
    model: ElementModel,
    atBase: { media: string; state: string },
    options: { ownedClass: (name: string) => DesignClass | null },
  ): AddDestination | null {
    if (picked.key.startsWith('new-class|')) return { kind: 'auto-class', element: el, media: null, state: '' };
    if (!picked.family) return null;
    const found = placesFor(model, property, atBase, el, options).find((one) => one.key === `${picked.family}|base`);
    if (found && found.target?.kind !== 'readonly') return found.dest;
    return { kind: 'new-rule', selector: picked.family, media: null };
  }

  /** Land the gesture as one undoable change. */
  endTransform(): void {
    const gesture = this.#releaseTransform();
    if (!gesture) return;

    /*
     * A press that never travelled is not an edit.
     *
     * Without this, every accidental click on a handle would put a no-op on the undo stack and in
     * the change set — and a change set that lists edits nobody made is one nobody reads.
     */
    const changed = Object.entries(gesture.written).some(
      ([property, value]) => (value || '') !== (gesture.inline[property] || ''),
    );
    this.#restoreTransform(gesture);
    if (!changed) {
      this.#bumpGeometry();
      return;
    }

    // Previewing a size (or with one picked on the strip), the gesture is about that size alone.
    const size = this.#gestureSize(this.elementModel(gesture.el));
    const at = size === 'base' ? null : this.#writeTransformAt(gesture, size, TRANSFORM_LABEL[gesture.mode]);
    if (at === null) this.setStyles(gesture.written, TRANSFORM_LABEL[gesture.mode], gesture.el);
    this.#bumpGeometry();
    // Fallen back to inline at a size: said, since it now applies at every size.
    const fell = size !== 'base' && at === null ? ' inline, at every size: nothing at this size could hold it' : '';
    this.notify(`${TRANSFORM_LABEL[gesture.mode]} ${labelFor(gesture.el)}${at ? ` in ${at}` : fell}.`, 'success', {
      label: 'Undo',
      run: () => this.undo(),
    });
  }

  /**
   * Where the pointer was last seen during a gesture, or null when none is running.
   *
   * Exposed so a modifier key can re-evaluate the gesture at the position it is already at. Shift
   * and Alt change what the same pointer means, and a user who has stopped moving before pressing
   * one expects it to take effect where their hand is — not on the next twitch.
   */
  get transformPointer(): Point | null {
    return this.#transform ? this.#transformPointer : null;
  }

  /** Abandon the gesture, leaving the element as it was. */
  cancelTransform(): void {
    const gesture = this.#releaseTransform();
    if (!gesture) return;
    this.#restoreTransform(gesture);
    this.#bumpGeometry();
  }

  /**
   * Arm a move on a positioned element, and start it if the pointer travels.
   *
   * Returns true once the press has been claimed, which is the signal for the page handler to
   * stand down. Claimed on the press rather than on the first move, because the alternative is
   * letting `beginTextEdit` run and then trying to take the gesture back off the browser's own
   * selection machinery mid-sweep, which cannot be done cleanly.
   *
   * Nothing is written until the threshold is crossed. A press that never travels leaves no
   * gesture, no history entry and no trace — and the click that follows it still lands, so a
   * plain click on a positioned element goes on selecting and editing exactly as before.
   */
  #startMoveGesture(el: HTMLElement, event: PointerEvent): boolean {
    if (getComputedStyle(el).position === 'static') return false;

    const from = { x: event.clientX, y: event.clientY };
    let started = false;
    const modifiers = (source: PointerEvent | KeyboardEvent): { shift: boolean; alt: boolean } => ({
      shift: source.shiftKey,
      alt: source.altKey,
    });

    const move = (moveEvent: PointerEvent): void => {
      if (!started) {
        if (Math.hypot(moveEvent.clientX - from.x, moveEvent.clientY - from.y) < MOVE_THRESHOLD) {
          return;
        }
        // From the original press, so the element does not jump by the threshold on the first frame.
        started = this.startTransform(el, 'move', null, from.x, from.y);
        if (!started) {
          stop();
          return;
        }
        document.documentElement.setAttribute(MOVING_ATTR, '');
      }
      this.updateTransform(moveEvent.clientX, moveEvent.clientY, modifiers(moveEvent));
    };
    const up = (upEvent: PointerEvent): void => {
      stop();
      if (!started) return;
      this.endTransform();
      /*
       * The click that follows a completed drag is not a click on anything.
       *
       * Same problem the text sweep has, and the same answer: suppressing it here stops the
       * release from being read as "select whatever is under the pointer", which after a move
       * across the page is something else entirely.
       */
      this.#pressBeganInTextEdit = true;
      upEvent.preventDefault();
    };
    const cancel = (): void => {
      stop();
      if (started) this.cancelTransform();
    };
    const key = (keyEvent: KeyboardEvent): void => {
      if (!started) return;
      // Held modifiers change what the same pointer position means, so the gesture has to be
      // re-evaluated when one goes down or comes up rather than waiting for the next movement.
      const at = this.#transformPointer;
      if (at) this.updateTransform(at.x, at.y, modifiers(keyEvent));
    };
    /*
     * An image (or a link) in a positioned element starts the browser's own drag as the pointer
     * moves, which cancels the pointer stream and with it the move: the image was dragged and the
     * element stayed. Refused while the press is armed; -webkit-user-drag in the page stylesheet
     * does the same where it is supported, and this covers Firefox.
     */
    const noNativeDrag = (dragEvent: DragEvent): void => dragEvent.preventDefault();
    const stop = (): void => {
      document.documentElement.removeAttribute(MOVING_ATTR);
      unlisten(document, 'dragstart', noNativeDrag as EventListener, true);
      unlisten(document, 'pointermove', move as EventListener, true);
      unlisten(document, 'pointerup', up as EventListener, true);
      unlisten(document, 'pointercancel', cancel as EventListener, true);
      unlisten(document, 'keydown', key as EventListener, true);
      unlisten(document, 'keyup', key as EventListener, true);
    };

    // Through `listen`, so the shield cannot gate the editor's own gesture wiring.
    listen(document, 'dragstart', noNativeDrag as EventListener, true);
    listen(document, 'pointermove', move as EventListener, true);
    listen(document, 'pointerup', up as EventListener, true);
    listen(document, 'pointercancel', cancel as EventListener, true);
    listen(document, 'keydown', key as EventListener, true);
    listen(document, 'keyup', key as EventListener, true);
    return true;
  }

  /** The element marked movable (MOVABLE_ATTR), if any. */
  #movable: HTMLElement | null = null;

  /**
   * Mark the selected element movable when a press on it would move it (#startMoveGesture's own
   * test: positioned, alone in the selection, not being typed into), and unmark the one before.
   */
  #syncMovable(): void {
    const state = this.store.value;
    const el = state.selected;
    const movable = state.editing && el && el.isConnected && state.selection.length <= 1 &&
      state.textEditing !== el && el !== document.body && el !== document.documentElement &&
      getComputedStyle(el).position !== 'static'
      ? el
      : null;
    this.#markMovable(movable);
  }

  #markMovable(el: HTMLElement | null): void {
    if (this.#movable === el) return;
    this.#movable?.removeAttribute(MOVABLE_ATTR);
    this.#movable = el;
    el?.setAttribute(MOVABLE_ATTR, '');
  }

  /**
   * Which handles this element should offer, and the geometry to draw them on.
   *
   * Answered here rather than in the layer so the decision and the arithmetic behind it stay
   * together — and because the layer asks on every render, which makes it the wrong place to be
   * re-deriving a transform matrix.
   *
   * Null means no handles at all: an inline element has no box worth grabbing, and `<body>` is
   * not something to resize.
   */
  transformAffordances(el: HTMLElement | null): {
    resize: boolean;
    angle: number;
    box: Box;
    linear: Linear;
    origin: Point;
  } | null {
    if (!el || !el.isConnected) return null;
    if (el === document.body || el === document.documentElement) return null;
    const computed = getComputedStyle(el);
    if (computed.display === 'inline' || computed.display === 'none') return null;
    const linear = linearOf(computed.transform);
    // Measured in page CSS px and drawn on the screen, so scaled back by a fitted preview's zoom.
    const scale = pageScale();
    const page = untransformedBox(el, linear, computed);
    if (page.width <= 0 || page.height <= 0) return null;
    const box = { left: page.left * scale, top: page.top * scale, width: page.width * scale, height: page.height * scale };
    const pivot = originOf(computed, page);
    return {
      /*
       * The resize and move handles are the page-side half of the panel's Offsets section, so they
       * appear on exactly the elements that section appears for. An element in normal flow is
       * sized and placed by its neighbours: dragging it is the reorder gesture, which lives on the
       * thumb, and its offsets would be ignored if the handles wrote any.
       */
      resize: resolvesOffsets(computed),
      angle: declaredRotation(computed.transform) ?? angleOf(linear),
      box,
      linear,
      origin: { x: pivot.x * scale, y: pivot.y * scale },
    };
  }

  /* ---------------------------------------------------------------------- */
  /* History                                                                */
  /* ---------------------------------------------------------------------- */

  /**
   * Take back an edit that is still being typed, if there is one.
   *
   * This is the first thing undo and redo do, and when it finds something it is the
   * whole step — history is left alone. Both used to discard the preview *and* move
   * through history, which made one press change two things while the press back
   * could only restore one of them. Undo and redo have to be mirrors, so an
   * unfinished edit is a step of its own: one press, one thing.
   *
   * Returns true when a step was spent here.
   */
  #takeBackUnfinishedEdit(): boolean {
    if (
      !this.#preview &&
      !this.#rulePreview &&
      !this.#classPreview &&
      !this.#designRulePreview
    ) {
      return false;
    }
    this.cancelPreview();
    // Let the field that owns the draft drop it, so its box agrees with the page.
    document.dispatchEvent(new CustomEvent(EDIT_DISCARDED_EVENT));
    this.notify('Discarded the unfinished edit', 'info');
    this.#bumpGeometry();
    this.#bumpRevision();
    return true;
  }

  undo(): void {
    this.endTextEdit(true);
    if (this.#takeBackUnfinishedEdit()) return;
    const command = this.history.undo();
    if (!command) return;
    this.#pruneSelection();
    this.notify(`Undid: ${command.label}`, 'info');
    this.#bumpGeometry();
    this.#bumpRevision();
  }

  redo(): void {
    this.endTextEdit(true);
    if (this.#takeBackUnfinishedEdit()) return;
    const command = this.history.redo();
    if (!command) return;
    this.#pruneSelection();
    this.notify(`Redid: ${command.label}`, 'info');
    this.#bumpGeometry();
    this.#bumpRevision();
  }

  resetAll(): void {
    this.endTextEdit(false);
    this.history.reset();
    // The ids they referred to are gone; keeping them would silently exclude a later
    // change that happened to reuse one.
    this.#excludedChanges.clear();
    // Keep whatever survived the revert; losing the selection after an undo-all is
    // disorienting and there is no reason for it. Hover is cleared so its outline cannot point
    // at a node the revert removed.
    this.#pruneSelection();
    this.store.patch({ hovered: null });
    this.notify('All changes reverted.', 'info');
    this.#bumpGeometry();
  }

  get records(): ChangeRecord[] {
    return this.history.records;
  }

  /**
   * Changes the user has unchecked in the save dialog.
   *
   * Held here rather than in the dialog because three consumers have to agree about
   * it: the prompt preview, the clipboard copy and the payload handed to `onSave`.
   *
   * Unchecking leaves the edit on the page. That asymmetry is deliberate — reverting
   * one command from the middle of the stack is not safe, since the commands after it
   * hold live references to what it produced, and re-applying them without it would
   * quietly aim at a detached node. So this excludes the change from the hand-off and
   * says so; taking it off the page is what undo is for.
   */
  #excludedChanges = new Set<string>();

  get excludedChanges(): ReadonlySet<string> {
    return this.#excludedChanges;
  }

  /** The change set that will actually be handed off, in order. */
  get handoffRecords(): ChangeRecord[] {
    if (!this.#excludedChanges.size) return this.history.records;
    return this.history.records.filter((record) => !this.#excludedChanges.has(record.id));
  }

  setChangeIncluded(id: string, included: boolean): void {
    if (included) this.#excludedChanges.delete(id);
    else this.#excludedChanges.add(id);
    // The preview is the text that will be handed over, so it cannot lag behind the
    // checkbox that decides what goes into it.
    if (this.store.value.savePreview != null) {
      this.store.patch({ savePreview: this.buildSavePrompt() });
    }
    this.#bumpRegistry();
    // And neither can the list of files, which is the answer to "so what will this write?".
    this.#replanSave();
  }

  /** Put every change back in the hand-off. */
  includeAllChanges(): void {
    if (!this.#excludedChanges.size) return;
    this.#excludedChanges.clear();
    if (this.store.value.savePreview != null) {
      this.store.patch({ savePreview: this.buildSavePrompt() });
    }
    this.#bumpRegistry();
    this.#replanSave();
  }

  /* ---------------------------------------------------------------------- */
  /* The project: reaching the page's own files                              */
  /* ---------------------------------------------------------------------- */

  /**
   * A writable view of the files behind the page, when one has been connected.
   *
   * Null is the normal state and the default. The overlay was built on the premise
   * that it cannot reach your source, and that premise is worth keeping as the
   * default even now that it can: writing files is something the user asks for, once,
   * out loud, by handing over a folder or by running a dev server that offers to do
   * it. Everything else about saving stays exactly as it was.
   */
  #project: FileHost | null = null;

  /**
   * The dev server's endpoint and token, as last handed over.
   *
   * Kept apart from `options` because they can change under a running page: a restart
   * mints a new token, and `renewSourceAccess` is how the page learns it.
   */
  #sourceAccess: { endpoint?: string; token?: string } = {};

  get project(): FileHost | null {
    return this.#project;
  }

  /**
   * Whether this page has a dev server it can connect back to.
   *
   * True for any page the Vite plugin set up, whether or not it is connected right now —
   * which is the point: after a disconnect, or with the server restarting, the way back
   * has to stay on offer rather than disappear with the connection.
   */
  get canReconnectServer(): boolean {
    const { endpoint, token } = this.#sourceAccess;
    return Boolean(endpoint && token) || Boolean(this.options.renewSourceAccess);
  }

  /**
   * Where new tokens and reusable classes should be written.
   *
   * `'document'` leaves them in the `<style>` block the page already renders them
   * from, which is right for a single-file page and wrong for a project that keeps
   * its CSS in files — nobody wants their design tokens in the markup. So it is a
   * choice, defaulting to the page's first writable stylesheet when there is one.
   *
   * Null means nobody has chosen, not "the document". The difference matters: the default
   * depends on whether a project is attached, and attaching one is something that happens
   * after this is first read.
   */
  #designSystemTarget: string | null = null;

  get designSystemTarget(): string {
    return this.#designSystemTarget ?? this.#defaultDesignSystemTarget();
  }

  /**
   * Where the design system goes when nobody has said.
   *
   * **A stylesheet is only offered when something can write one.** This used to default to
   * the page's first readable stylesheet regardless, and that quietly destroyed imported
   * design systems: `exportHTML` removes the generated `<style>` block whenever the target is
   * not the document, on the grounds that the CSS is being written to a file instead — but
   * only `planWrites` writes stylesheets, and that needs a `FileHost`. With a readable
   * stylesheet and no folder connected, the tokens were addressed to a file nothing would
   * ever write and deleted from the one place they were.
   *
   * Not memoised, so connecting a folder re-evaluates it. An explicit choice is remembered;
   * an assumption is not the same thing as a choice.
   */
  #defaultDesignSystemTarget(): string {
    if (!this.#project) return DOCUMENT_TARGET;
    return this.styleTargets()[1]?.value ?? DOCUMENT_TARGET;
  }

  setDesignSystemTarget(target: string): void {
    if (this.#designSystemTarget === target) return;
    this.#designSystemTarget = target;
    // The plan named a file; it has to be rebuilt before it can name a different one.
    if (this.store.value.writePlan) void this.previewWritePlan();
    else this.#bumpRegistry();
  }

  /** How much of the design system a save writes: everything, only what is used, or none. */
  setDesignSystemScope(scope: DesignSystemScope): void {
    if (this.store.value.designSystemScope === scope) return;
    this.store.patch({ designSystemScope: scope });
    // Both routes describe what they will write before writing it, so both descriptions are
    // now out of date.
    if (this.store.value.writePlan) void this.previewWritePlan();
    if (this.store.value.bundlePlan) void this.previewBundle();
  }

  /**
   * The design system as CSS, at the requested extent.
   *
   * One source for both save routes and the dialog's preview, so what is described and what is
   * written cannot disagree about how much of it there is. The optional extent is used by the
   * dialog to describe all three choices without mutating the user's selection.
   */
  designSystemParts(scope: DesignSystemScope = this.store.value.designSystemScope): DesignSystemParts {
    return designSystemParts(this, scope);
  }

  /**
   * Where each part of the design system is kept, part by part.
   *
   * The status the save dialog was missing. "Is my design system persisted, and where" is not a
   * question the dialog could answer: it offered a destination `<select>` and an extent choice and
   * a library tick, three controls describing one thing, and nothing said what the current answer
   * was. So the seed looked like the only way to keep a design system, when for three of its four
   * parts it is the manual fallback.
   *
   * Facts only — counts, a destination and whether that destination is a file a save can write.
   * The sentences belong to the dialog, which is where the reader is.
   *
   * Read from the same getters the save uses, so this cannot describe a destination the save
   * would not use. That consistency is the point of putting it here rather than in the UI.
   */
  designSystemPersistence(): DesignSystemPart[] {
    const extent = this.designSystemExtent(this.store.value.designSystemScope);
    const target = this.designSystemTarget;
    const inDocument = target === DOCUMENT_TARGET;
    const connected = Boolean(this.store.value.project);
    const label = this.styleTargets().find((entry) => entry.value === target)?.label ?? target;

    /*
     * The document is a file too, and forgetting that is what made the old UI read as though
     * "Keep in the page" meant "not saved". It is saved — by the write that saves the page.
     */
    const cssWhere = inDocument ? 'this page' : label;
    const cssFiled = inDocument || connected;
    const css = (count: number): DesignSystemPart['state'] =>
      count === 0 ? 'empty' : cssFiled ? 'filed' : 'unfiled';

    const carrying = this.blockLibraryInPage();
    const blocks = this.blockLibrarySize();
    const willWrite = this.store.value.saveBlockLibrary && !this.#removingLibrary();

    return [
      { part: 'tokens', count: extent.tokens, where: cssWhere, state: css(extent.tokens) },
      { part: 'classes', count: extent.classes, where: cssWhere, state: css(extent.classes) },
      { part: 'rules', count: extent.rules, where: cssWhere, state: css(extent.rules) },
      {
        part: 'library',
        count: blocks,
        // Its only possible home, so there is no destination to name — only whether it has one.
        where: 'this page',
        state:
          blocks === 0 && !carrying
            ? 'empty'
            : this.#removingLibrary()
              ? 'removing'
              : willWrite || carrying
                ? 'filed'
                : 'unfiled',
      },
    ];
  }

  /** How many entries each extent would write, for putting numbers on the choice. */
  designSystemExtent(scope: DesignSystemScope): {
    tokens: number;
    classes: number;
    rules: number;
  } {
    return designSystemExtent(this, scope);
  }

  /**
   * Places the design system could be written, the page itself included.
   *
   * Asked with the project in hand, so a stylesheet the browser refuses to read still
   * counts when its file can be reached — which on a page opened from disk is every
   * stylesheet it has.
   */
  styleTargets(): Array<{ value: string; label: string }> {
    const out = [{ value: DOCUMENT_TARGET, label: 'Keep in the page' }];
    for (const source of collectStyleSources(this.#project)) {
      if (source.kind !== 'link' || source.readOnly || !source.href) continue;
      out.push({ value: source.href, label: source.label });
    }
    return out;
  }

  /** What this browser and page can offer, for the UI to explain itself. */
  hostOptions(): Promise<HostAvailability> {
    return hostAvailability(this.#sourceAccess.endpoint, this.#sourceAccess.token);
  }

  /**
   * Ask the user for the folder holding this page. Must run from a user gesture.
   *
   * The picker is the grant, so there is nothing to configure and nothing to trust:
   * the page can reach exactly the folder it was handed, and only until the tab is
   * closed.
   */
  async connectProjectFolder(): Promise<boolean> {
    try {
      const host = await connectDirectory();
      // A cancelled picker is not a failure. It is also how someone backs out.
      if (!host) return false;
      return await this.attachProject(host);
    } catch (error) {
      this.notify(error instanceof Error ? error.message : String(error), 'error');
      return false;
    }
  }

  /**
   * Connect to a dev server that offered to write files, if one did.
   *
   * Silent when there is none: this runs on mount, and a page served statically
   * should not report the absence of something it never asked for.
   */
  async connectProjectServer(): Promise<boolean> {
    const host = await connectServer(this.#sourceAccess.endpoint, this.#sourceAccess.token);
    return host ? this.attachProject(host, { quiet: true }) : false;
  }

  /**
   * Connect to the dev server again, after a restart or a Disconnect.
   *
   * The token held so far is tried first, since a Disconnect leaves it perfectly good. When
   * the server turns it down — a restart minted a new one — the page asks for the current
   * pair through `renewSourceAccess` and tries that. Either way this is a deliberate click,
   * so it says how it went.
   */
  async reconnectProjectServer(): Promise<boolean> {
    let host = await connectServer(this.#sourceAccess.endpoint, this.#sourceAccess.token);
    const renew = this.options.renewSourceAccess;
    if (!host && renew) {
      const fresh = await renew().catch(() => null);
      if (fresh?.sourceEndpoint && fresh.sourceToken) {
        this.#sourceAccess = { endpoint: fresh.sourceEndpoint, token: fresh.sourceToken };
        host = await connectServer(fresh.sourceEndpoint, fresh.sourceToken);
      }
    }
    if (this.#destroyed) return false;
    if (!host) {
      this.notify('The dev server is still not answering. Start it again, then reconnect.', 'error');
      return false;
    }
    return this.attachProject(host);
  }

  /**
   * Find out whether a connected dev server still answers, and say so in the store.
   *
   * Asked when the save dialog opens, when Vite reports its socket closed, and whenever a
   * read or write against the server fails — so the dialog can warn that the connection is
   * gone before someone presses Write, and stop warning if it comes back by itself.
   * A folder is not asked: re-checking its grant can mean a permission prompt.
   */
  async checkProjectConnection(): Promise<boolean> {
    const host = this.#project;
    if (!host || host.kind !== 'server') return true;
    const ok = await host.ensureWritable();
    if (this.#project === host) this.#setProjectLost(host, !ok);
    return ok;
  }

  #setProjectLost(host: FileHost, lost: boolean): void {
    const current = this.store.value.project;
    if (!current || Boolean(current.lost) === lost) return;
    this.store.patch({
      project: lost ? { kind: host.kind, label: host.label, lost } : { kind: host.kind, label: host.label },
      // A plan read from a server that has gone is not a plan of anything.
      ...(lost ? { writePlan: null } : {}),
    });
  }

  #notifyLost(host: FileHost): void {
    this.notify(
      `Lost the connection to the dev server for ${host.label}. Your edits are still here — ` +
      'keep this page open, start the server again, then reconnect from the save dialog.',
      'error',
    );
  }

  /**
   * Pick up a folder granted earlier in this browser, if the grant survived.
   *
   * Quiet for the same reason: a reload should not announce what it found, and a
   * grant that lapsed should leave the UI offering to reconnect rather than
   * explaining itself.
   */
  async restoreProjectFolder(): Promise<boolean> {
    const host = await restoreDirectory();
    return host ? this.attachProject(host, { quiet: true }) : false;
  }

  /**
   * Adopt any file host, including one the page brings itself.
   *
   * Public because the two built-in transports are not the only ones that make
   * sense — a project with its own dev server, or its own idea of where files live,
   * can implement `FileHost` and hand it over. It is also how this gets tested
   * without a file picker.
   */
  async attachProject(host: FileHost, options: { quiet?: boolean } = {}): Promise<boolean> {
    if (!(await host.ensureWritable())) {
      if (!options.quiet) {
        this.notify(`Cannot write to ${host.label}. The permission was refused.`, 'error');
      }
      return false;
    }
    this.#project = host;
    this.store.patch({ project: { kind: host.kind, label: host.label } });
    if (!options.quiet) {
      this.notify(`Connected to ${host.label}. Saving will write these files.`, 'success');
    }
    /*
     * And the page's own source has to be read again, because until now it was not the file.
     *
     * With no host there is one way to read it — fetching the page — and what comes back is
     * what the *server* served, which under a dev server is not what is on disk: Vite adds its
     * client script to `<head>` and hoists inline module scripts out into separate requests, so
     * every line below them sits at a different number than the file has it. `data-heo-src`
     * counts lines in the file, so resolving one against the served copy lands a line or two
     * off — on a neighbouring tag of the same name, if there is one.
     *
     * That is how a save that patched three lines cleanly was preceded by a warning saying it
     * could not be patched at all: the warning had read the served page, the save read the
     * file, and only one of them could find the element. `null` is dropped for the same
     * reason — a page on an opaque origin could not fetch itself, and now it does not need to.
     */
    this.#ownSource = undefined;
    // Connecting changed what the editor can read, so what it has read is out of date.
    // Stylesheets the browser refused are now files on disk, and the design system in
    // them is the whole reason someone hands a folder over.
    await this.rescanStyles();
    // A plan already on screen is now answerable, so answer it.
    if (this.store.value.savePreview != null) void this.previewWritePlan();
    return true;
  }

  /**
   * Re-read the design system from every stylesheet the editor can reach.
   *
   * `scanDocument` covers the sheets the CSSOM exposes. It cannot cover the rest, and
   * "the rest" is not an edge case: open a page from disk and *every* linked
   * stylesheet is its own opaque origin, so the entire design system is invisible
   * until a folder is connected. Those files are then read here and scanned as text,
   * which is the step that was missing — the folder became readable and nothing went
   * back to look.
   *
   * Also the manual refresh in the tokens panel, so that button means the same thing
   * everywhere: re-read everything, from wherever it can be read.
   */
  async rescanStyles(): Promise<void> {
    const project = this.#project;
    if (project) await this.#mirrorUnreadableSheets(project);
    this.tokens.scanDocument();
    this.classes.scanDocument();
    this.rules.scanDocument();
    this.fonts.scanDocument();
    /*
     * A folder makes the page's own HTML readable, and over `file://` that is the only
     * way it ever becomes readable — a fetch of the document is refused there for the
     * same origin reason the stylesheets hit. So the content baseline is worth another
     * go now: until this succeeds, script-rendered text on a page opened from disk looks
     * like ordinary text.
     */
    if (project) await this.establishContentBaseline();
  }

  /**
   * Give the page back its own CSS through a channel the editor can read.
   *
   * The files are read from disk and stood in for by `installStyleMirror`, after which
   * the sheets are ordinary readable ones: `appliedRules` finds `.sec h2`, the token
   * and class scans see the whole file, and an edit to any of it shows on screen. That
   * last part is why this is worth doing rather than just parsing the text on the side
   * — a scan can be done from text, a preview cannot.
   *
   * A sheet that could not be stood in for is still scanned from its text, so the
   * design system is picked up either way. It keeps `unpreviewable`, which is then a
   * true statement about that sheet rather than about the whole feature.
   */
  async #mirrorUnreadableSheets(project: FileHost): Promise<void> {
    // `unpreviewable` is precisely the condition worth a disk read: the CSSOM refused
    // this sheet *and* the connected project can resolve its href to a file.
    const wanted: Array<{ id: string; path: string; href: string }> = [];
    for (const source of collectStyleSources(project)) {
      if (source.unpreviewable && source.path && source.href) {
        wanted.push({ id: source.id, path: source.path, href: source.href });
      }
    }
    if (!wanted.length) return;

    // A failed read is one file the design system will not know about, not a reason to
    // abandon the others: a folder can be handed over with a stylesheet missing from it.
    const files = await Promise.all(
      wanted.map(async (file) => ({
        ...file,
        text: await project.read(file.path).catch(() => null),
      })),
    );
    // Unmounted while the reads were in flight. The text cache went with it.
    if (this.#destroyed) return;

    let changed = false;
    let unmirrored = 0;
    for (const file of files) {
      if (file.text === null) continue;
      rememberStyleText(file.id, file.text);
      changed = true;

      const link = linkElementFor(file.href);
      const mirror = link ? installStyleMirror(link, file.text) : null;
      if (mirror) continue;

      // No stand-in, so the registries have to read the text directly — there is no
      // readable sheet for `scanDocument` to walk.
      unmirrored += 1;
      this.tokens.scanCSS(file.text);
      this.classes.scanCSS(file.text);
      this.rules.scanCSS(file.text, file.path);
    }

    if (unmirrored) {
      this.notify(
        `${unmirrored} stylesheet${unmirrored === 1 ? '' : 's'} could not be shown live. Edits to ` +
        `${unmirrored === 1 ? 'it' : 'them'} will still be written to file.`,
        'info',
      );
    }
    // The CSS panel's rule counts come off the remembered text, so it has to redraw
    // even when the files held no tokens or classes at all.
    if (changed) this.#bumpRegistry();
  }

  async disconnectProject(): Promise<void> {
    const host = this.#project;
    this.#project = null;
    // The file is out of reach again, so the source read from it must not be answered with.
    this.#ownSource = undefined;
    this.store.patch({ project: null, writePlan: null });
    await host?.release();
    if (host) this.notify(`Disconnected from ${host.label}.`, 'info');
  }

  /**
   * Work out which files a save would write, without writing any of them.
   *
   * Reads from disk, so it is asynchronous and worth showing progress for. Doing it
   * as a separate step is the whole safety story: the user sees the list of files and
   * the size of each change while it is still a proposal.
   */
  async previewWritePlan(): Promise<WritePlan | null> {
    const host = this.#project;
    if (!host) return null;
    /*
     * Asked one more time before anything is described, because this is the last moment it can
     * change the answer. A script that renders on a timer, on an interaction, or after a fetch
     * has run by now even if it had not at load, and what the plan says about generated content
     * is only as good as the most recent comparison.
     *
     * Cheap to repeat: the source is cached and `establishBaseline` never overwrites what it has
     * already accounted for, so a second pass only adds what the first could not have seen.
     */
    await this.establishContentBaseline();
    if (this.#destroyed) return null;
    // A plan asked for directly supersedes one merely scheduled, so pressing Save or Recheck
    // is not followed by a second pass a moment later — and cannot race one.
    if (this.#replanTimer !== null) {
      clearTimeout(this.#replanTimer);
      this.#replanTimer = null;
    }
    this.store.patch({ planning: true });
    try {
      const plan = await buildWritePlan(host, this.#writeSubject());
      this.store.patch({ writePlan: plan });
      return plan;
    } catch (error) {
      console.error('[html-editor-overlay] could not work out what to write', error);
      this.store.patch({ writePlan: null });
      // Most often the dev server restarting. Said as that, so it reads as something to wait
      // out and reconnect from rather than as a broken project.
      if (host.kind === 'server' && !(await this.checkProjectConnection())) {
        this.#notifyLost(host);
      } else {
        this.notify('Could not read the project files. See the console for details.', 'error');
      }
      return null;
    } finally {
      this.store.patch({ planning: false });
    }
  }

  #writeSubject(): WriteSubject {
    const target = this.designSystemTarget;
    return {
      records: this.handoffRecords,
      html: this.exportHTML(),
      fileName: this.options.fileName ?? 'edited-page.html',
      // Only the vocabulary this session authored. Tokens read out of the page's own
      // stylesheets are already in a file, and writing them back would turn a diff
      // into a copy of the theme.
      //
      // Handed over as four parts rather than one block: the plan uses them to say
      // which kinds a file is about to receive, and joining them is its decision because
      // the join order is the cascade order.
      designSystemCSS: this.#savedDesignSystemParts(),
      designSystemScope: this.store.value.designSystemScope,
      designSystemTarget: target,
      blockLibrarySeed: this.blockLibrarySeed(),
      removeBlockLibrary: this.#removingLibrary(),
      generatedRegions: this.#generatedRegions(),
      journal: {
        ...this.history.journal,
        pending: this.history.records,
        written: this.#writtenByPath(),
      },
      placements: this.#placements,
    };
  }

  /**
   * The path this page's own file goes by right now.
   *
   * The connected host's path for it, which is what the save plan uses, and the URL's path with
   * no host. The two differ whenever the project root is not the server root — a folder handed
   * over for a page served from a sub-path, or a Vite `base`.
   */
  #documentKey(): string | null {
    return this.#project?.resolve(location.href) ?? documentPath();
  }

  /** What saves wrote, by path, with this page's own file findable under its current path. */
  #writtenByPath(): ReadonlyMap<string, { text: string; ops: readonly (readonly DomOp[])[] }> {
    const key = this.#documentKey();
    if (!key || !this.#writtenPage) return this.#writtenDocuments;
    return new Map(this.#writtenDocuments).set(key, this.#writtenPage);
  }

  /**
   * How many elements on the page its own code built rather than the file declaring.
   *
   * Counted from the top of each generated region rather than per element: one write of
   * `innerHTML` produces a card, a heading and three spans, and reporting five would
   * describe the DOM rather than the thing about to be written into the markup. Only
   * regions the file comparison found — that signal comes from the file itself, which is
   * exactly the question being asked here, and it is the only one that does not depend on
   * having been watching when the render happened.
   */
  #generatedRegions(): HTMLElement[] {
    if (this.options.detectScriptContent === false) return [];
    const out: HTMLElement[] = [];
    for (const el of Array.from(document.body?.querySelectorAll('*') ?? [])) {
      if (!(el instanceof HTMLElement)) continue;
      const provenance = provenanceOf(el);
      if (provenance?.kind !== 'file' || !provenance.subtree) continue;
      // The outermost element of each region: a parent already listed covers this one.
      const parent = el.parentElement;
      if (parent && provenanceOf(parent)?.kind === 'file') continue;
      /*
       * Unless the user's own element is the region, is inside it, or contains it.
       *
       * Dropping the region would take their element with it, and an edit vanishing from the
       * file is a far worse outcome than some generated markup arriving in it. So the region
       * stays whole and the plan's warning covers it.
       *
       * `closest` as well as `querySelector`, because an element the user just inserted looks
       * exactly like one a script built — it has no build marker and it appeared after load.
       * Testing descendants alone left the inserted element itself classified as generated, and
       * it was then left out of its container's rebuild: the insert reached the file only for
       * as long as the file was being rewritten wholesale, which hid it.
       */
      if (el.closest(`[${INSERTED_ATTR}]`) || el.querySelector(`[${INSERTED_ATTR}]`)) continue;
      out.push(el);
    }
    return out;
  }

  /**
   * Write the files. Returns null when there is no project to write to.
   *
   * Rebuilds the plan first rather than trusting the one on screen: between showing
   * it and pressing the button the user may have unticked a change, and the file that
   * gets written has to be the file that was described.
   */
  async writeToProject(): Promise<WriteResult | null> {
    const host = this.#project;
    if (!host) return null;
    if (!(await host.ensureWritable())) {
      if (host.kind === 'server') {
        if (this.#project === host) this.#setProjectLost(host, true);
        this.#notifyLost(host);
      } else {
        this.notify(`Lost write access to ${host.label}. Connect it again.`, 'error');
      }
      return null;
    }
    const plan = await this.previewWritePlan();
    if (!plan) return null;
    // A refused document patch leaves its changes pending: they are not in the file.
    const blocked = plan.unwritable.find((entry) => entry.blocking);
    if (!plan.writes.length) {
      if (blocked) {
        this.notify(`Nothing was written. ${blocked.reason}`, 'error');
        return { written: [], failed: [], unplaced: [] };
      }
      // Nothing to do, and nothing to correct: the files already say what the page
      // says, which is exactly the state a save is trying to reach.
      this.#markSaved();
      this.notify('Every change is already in the files.', 'info');
      return { written: [], failed: [], unplaced: [] };
    }

    const result = await applyWritePlan(host, plan);
    // What each file now holds, so the next save starts from it rather than from load time.
    const pagePath = host.resolve(location.href);
    for (const write of plan.writes) {
      if (!result.written.includes(write.path)) continue;
      if (write.placements) this.#placements.set(write.path, write.placements);
      if (write.kind !== 'document' || !write.journalOps) continue;
      const entry = { text: write.after, ops: write.journalOps };
      this.#writtenDocuments.set(write.path, entry);
      if (write.path === pagePath) this.#writtenPage = entry;
    }
    if (!result.failed.length && !blocked) this.#markSaved();
    // A write that failed part-way may be the server going away mid-save.
    else if (result.failed.length) void this.checkProjectConnection();
    this.#reportWrite(result, plan);
    return result;
  }

  /**
   * The page and the files now agree, so the pending count starts again from here.
   *
   * Undo history is deliberately left alone. Writing a file is not a reason to lose
   * the ability to take it back — and taking it back is itself an unsaved change,
   * which is why the count is measured from this point rather than reset to a
   * permanent zero.
   *
   * Changes the plan could not file are folded in too. They are not on disk, but they
   * never can be — a cross-origin stylesheet does not become writable by being counted
   * forever — and the Files step names them every time it opens. Leaving them on the
   * counter would mean it never rests, which makes it useless as a signal.
   */
  #markSaved(): void {
    this.history.markSaved();
    this.#scheduleSourceIndex();
    // The file on disk is not what was read any more, so the placeability check has to re-read
    // it: everything just written is now *in* the file, which is exactly what changes the answer.
    this.#ownSource = undefined;
    // The ids these referred to are no longer in the pending set.
    this.#excludedChanges.clear();
    this.store.patch({ writePlan: null });
    if (this.store.value.savePreview != null) {
      this.store.patch({ savePreview: this.buildSavePrompt() });
    }
  }

  #reportWrite(result: WriteResult, plan: WritePlan): void {
    const wrote = result.written.length;
    if (result.failed.length) {
      const first = result.failed[0];
      this.notify(
        `Wrote ${wrote} of ${plan.writes.length} files. ${first.path} failed: ${first.reason}`,
        'error',
      );
      return;
    }
    // Named rather than counted when there is something left over, because "3 files
    // written" beside a change that was not is the sentence that gets misread.
    const blocked = plan.unwritable.find((entry) => entry.blocking);
    if (blocked) {
      this.notify(
        `Wrote ${wrote} file${wrote === 1 ? '' : 's'}, but not the page's HTML. ${blocked.reason}`,
        'error',
      );
      return;
    }
    const leftOver = plan.unwritable.length + result.unplaced.length;
    if (leftOver) {
      this.notify(
        `Wrote ${wrote} file${wrote === 1 ? '' : 's'}. ${leftOver} change${leftOver === 1 ? '' : 's'
        } could not be filed and stayed in the prompt.`,
        'info',
      );
      return;
    }
    // A dev server watches what it serves, so writing the page is about to reload it.
    // Said out loud because the session is what disappears, and a reload nobody
    // predicted reads as a crash rather than as the save having worked.
    const reloads =
      this.#project?.kind === 'server' && plan.writes.some((entry) => entry.kind === 'document');
    this.notify(
      `Wrote ${wrote} file${wrote === 1 ? '' : 's'} to ${this.#project?.label ?? 'the project'}.${reloads ? ' The dev server will reload the page.' : ''
      }`,
      'success',
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Writing the page out, with no project to write into                    */
  /* ---------------------------------------------------------------------- */

  /**
   * What the page is made of, for the choices in the export step.
   *
   * Cheap enough to call on every render — it parses the export and resolves URLs, and
   * reads nothing — which is what lets the checkboxes say how many assets each of them
   * covers and whether inlining them is possible here at all.
   */
  bundleSurvey(): BundleSurvey {
    return surveyBundle(this.#bundleSubject(null));
  }

  /**
   * The shape the current choices would produce: one file, or an archive.
   *
   * A built plan wins over the prediction, and the two really can differ. The prediction
   * resolves URLs without reading them, so for a local file it has to be optimistic — see
   * `assetReach` — and a page whose assets all turn out to be unreadable produces no files
   * to put beside the HTML however they were marked. Without this the button offered a
   * `.zip` and the download was an `.html`.
   */
  bundleShape(): BundlePackaging {
    const plan = this.store.value.bundlePlan;
    // Only while it still describes the current choices. A plan is now kept on screen after
    // a box is ticked, so trusting it blindly would offer a `.zip` for choices that no longer
    // produce one — and that offer becomes the extension in the save picker.
    if (plan && !planIsStale(plan, this.store.value.bundleOptions)) return plan.shape;
    /*
     * No plan, so the choice is taken at its word.
     *
     * Deliberately not surveyed. Answering properly means cloning and serializing the whole
     * document to find out whether an archive could hold anything, and this is read from the
     * footer on every render of every step — so the accurate answer cost a full document copy
     * per keystroke, and the page froze. Callers that already hold a survey can have the
     * accurate answer from `bundleShape(survey, options)`; everyone else gets the intent,
     * which a built plan then corrects.
     */
    return this.store.value.bundleOptions.packaging;
  }

  /**
   * Change what gets saved, and how.
   *
   * The plan on screen is deliberately *not* cleared. It was, and one click then produced four
   * layouts in a row — the file list, an empty placeholder, a progress line, then the new list
   * — which read as the panel flashing. It stays put instead, marked stale through
   * `planIsStale`, until the replacement is ready.
   *
   * The rebuild is also debounced. Ticking three boxes is one intention, and each rebuild
   * reads every asset the page refers to, so running one per click means two wasted passes
   * over the network and two intermediate states nobody wanted to see.
   */
  setBundleOptions(next: Partial<BundleOptions>): void {
    this.store.patch({ bundleOptions: { ...this.store.value.bundleOptions, ...next } });
    if (this.#bundleTimer !== null) clearTimeout(this.#bundleTimer);
    this.#bundleTimer = setTimeout(() => {
      this.#bundleTimer = null;
      void this.previewBundle();
    }, 140);
  }

  /**
   * Rename the export.
   *
   * Applied to the plan in place rather than rebuilding it. The name has no bearing on the
   * bytes, and re-reading every asset on each keystroke would make a text field feel like a
   * network operation.
   *
   * Stored as typed, and narrowed only where it becomes a file name — `exportBase` runs in
   * `bundleName`, `renameBundle` and `buildBundle`. Sanitising on the way in instead would
   * mean a field that rewrites itself under the caret every time someone types a character
   * it does not like. Empty goes back to the page's own name rather than becoming a file
   * called nothing.
   */
  setExportName(name: string | null): void {
    const next = name === null || name.trim() === '' ? null : name;
    const plan = this.store.value.bundlePlan;
    this.store.patch({
      exportName: next,
      bundlePlan: plan ? renameBundle(plan, next ?? this.#pageFileName) : null,
    });
  }

  /** Whether pressing Write asks where the file goes. */
  setExportPrompt(on: boolean): void {
    // Refused rather than stored where there is no picker, so the state cannot claim an
    // ability the browser does not have.
    this.store.patch({ exportPrompt: on && savePickerAvailable() });
  }

  /** True when this browser can ask where to put a file. */
  exportPickerAvailable(): boolean {
    return savePickerAvailable();
  }

  /**
   * Whether an archive is worth offering, given what is set to be saved.
   *
   * The packaging choice appears only when this is true, which is what keeps the one broken
   * combination out of reach: a zip is offered only when there is a file to put beside the
   * page. A built plan answers from what it placed, which is the only way to know about
   * assets that live inside a linked stylesheet.
   */
  canArchiveBundle(): boolean {
    const plan = this.store.value.bundlePlan;
    const options = this.store.value.bundleOptions;
    return plan ? planCanArchive(plan, options) : canArchive(this.bundleSurvey(), options);
  }

  /**
   * Build the export without handing it over.
   *
   * The counterpart to `previewWritePlan`, and a step for the same reason: this is the one
   * place the overlay can say what a download will actually contain — which files, how
   * big, and which assets it could not reach — while it is still a proposal. Reading every
   * asset is what makes that answer real rather than a guess, and also what makes it slow
   * enough to be worth a progress state.
   */
  async previewBundle(): Promise<BundlePlan | null> {
    /*
     * Only the newest build gets to speak.
     *
     * Ticking a checkbox starts one, so a few quick clicks put several in flight at once,
     * each reading the options as they were when it started. Without this the slowest one
     * lands last and the panel ends up describing a set of choices nobody has selected —
     * and the footer would offer to write it.
     */
    const run = (this.#bundleRun += 1);
    const stale = (): boolean => this.#destroyed || run !== this.#bundleRun;
    // A build asked for directly supersedes one merely scheduled, so pressing Write or Recheck
    // does not get followed by a second pass a moment later.
    if (this.#bundleTimer !== null) {
      clearTimeout(this.#bundleTimer);
      this.#bundleTimer = null;
    }

    const source = await this.#readOwnDocument();
    if (stale()) return null;
    this.store.patch({ bundling: true });
    try {
      const plan = await buildBundle(
        this.#bundleSubject(source),
        this.store.value.bundleOptions,
      );
      if (stale()) return null;
      this.store.patch({ bundlePlan: plan });
      return plan;
    } catch (error) {
      if (stale()) return null;
      console.error('[html-editor-overlay] could not build the export', error);
      this.notify('Could not build the export. See the console for details.', 'error');
      this.store.patch({ bundlePlan: null });
      return null;
    } finally {
      // Left alone when a newer build owns it, or the spinner would stop while one is
      // still running.
      if (!stale()) this.store.patch({ bundling: false });
    }
  }

  /**
   * Write the page out and hand it over.
   *
   * Rebuilds rather than trusting the plan on screen, for the same reason the project
   * write does: between showing it and pressing the button a checkbox may have moved, and
   * what gets downloaded has to be what was described.
   *
   * **Where it goes is asked first, and that ordering is not a preference.** A save picker
   * needs transient activation, which expires a few seconds after the click, and building
   * the export means reading every asset the page refers to. Ask afterwards and the picker
   * is refused on any page with more than a handful of images. So the destination is settled
   * while the click is still warm, and the extension offered comes from the plan already on
   * screen — which is why changing a checkbox rebuilds it rather than leaving it empty.
   *
   * Counts as a save. The page's own file is what changed, so the pending count starts
   * again from here — the same thing writing to a project means, reached a different way.
   * That is the whole point of this route existing: a download is not a lesser save.
   */
  /** The page's own folder inside a connected project, for the save picker to open in. */
  async #pageFolderHandle(): Promise<FileSystemDirectoryHandle | null> {
    const project = this.#project;
    const path = project?.resolve(location.href);
    if (!project?.folderOf || !path) return null;
    return project.folderOf(path).catch(() => null);
  }

  async writeBundle(): Promise<BundlePlan | null> {
    const target = this.store.value.exportPrompt
      ? await pickSaveTarget(
        bundleName(this.exportFileName, this.bundleShape()),
        await this.#pageFolderHandle(),
      )
      : ({ kind: 'unavailable' } as const);
    // Backing out of the picker is backing out of the save. Writing to the download folder
    // instead would put the file exactly where they declined to put it.
    if (target.kind === 'cancelled') return null;

    const plan = await this.previewBundle();
    if (!plan) return null;

    const name = await this.#handOver(plan, target);
    if (name === null) return null;
    this.#markSaved();
    this.store.patch({ savePreview: null });

    const files = plan.files.length;
    const detail =
      plan.shape === 'single'
        ? plan.patched
          ? 'patched from your file, so only the lines you changed changed'
          : 'rebuilt from the page, so quoting and formatting are normalised'
        : `${files} file${files === 1 ? '' : 's'}, at the paths the page already uses`;
    /*
     * Anything that could not travel is named, not counted.
     *
     * A self-contained file that quietly is not self-contained is the worst thing this
     * could produce, so the assets left behind are the headline when there are any — with
     * the reason, which on a page opened from disk is the same for all of them.
     */
    if (plan.omitted.length) {
      const first = plan.omitted[0];
      const rest = plan.omitted.length - 1;
      this.notify(
        `Wrote ${name}. ${first.label}${rest ? ` and ${rest} other asset${rest === 1 ? '' : 's'}` : ''} ` +
        `stayed as ${rest ? 'references' : 'a reference'}: ${first.reason}`,
        'warn',
      );
      return plan;
    }
    this.notify(`Wrote ${name} — ${detail}.`, 'success');
    return plan;
  }

  /**
   * Put the bytes where the user said.
   *
   * A chosen handle wins, with one guard: the extension the picker was offered came from
   * the shape predicted before the build, and the build is what settles it. When the two
   * disagree — a page whose assets all turned out unreadable produces one file where an
   * archive was expected — writing zip bytes into a `.html`, or the reverse, would hand over
   * a file that does not open. So the handle is dropped in favour of a plain download under
   * the right name, and the reason is said out loud rather than silently swallowed.
   *
   * Returns the name written, or null when nothing was.
   */
  async #handOver(plan: BundlePlan, target: SaveChoice): Promise<string | null> {
    const blob = await bundleBlob(plan);

    if (target.kind === 'chosen') {
      if (extensionOf(target.name) === extensionOf(plan.fileName)) {
        try {
          await writeSaveTarget(target.handle, blob);
          return target.name;
        } catch (error) {
          console.error('[html-editor-overlay] could not write the chosen file', error);
          this.notify(
            `Could not write ${target.name}. The file may be open elsewhere, or permission was withdrawn.`,
            'error',
          );
          return null;
        }
      }
      this.notify(
        `Saved as ${plan.fileName} instead of ${target.name}: reading the page's files ` +
        `turned out ${plan.shape === 'single' ? 'one file' : 'more than one file'}, so the ` +
        'extension changed.',
        'warn',
      );
    }

    downloadBlob(plan.fileName, blob);
    return plan.fileName;
  }

  /**
   * The name a download is offered under, before its extension is settled.
   *
   * The typed name wins over the page's own, and the page's own is the default rather than
   * something generic: writing back a copy of the file you opened is the common case, and
   * having to retype its name every time would be the tax on it.
   */
  get exportFileName(): string {
    return this.store.value.exportName ?? this.#pageFileName;
  }

  /**
   * The name the page itself suggests, with nothing typed over it and no extension.
   *
   * What the name field shows as its placeholder, so an empty field still says what
   * pressing Write would produce.
   */
  get exportDefaultName(): string {
    return exportBase(this.#pageFileName);
  }

  /** The name the page itself suggests, ignoring anything typed over it. */
  get #pageFileName(): string {
    return this.options.fileName ?? copyNameFor(location.href);
  }

  /**
   * What the bundler needs, with the document patched from source where it could be.
   *
   * The design system is forced into the HTML here, because this route cannot put it anywhere
   * else. Writing a stylesheet is `planWrites`' job and needs a connected project; a bundle is
   * a copy of the page plus whatever assets travel with it, and there is no third place for
   * tokens to live. Left to the stylesheet target, an imported design system was removed from
   * the export and written nowhere.
   */
  #bundleSubject(source: string | null): BundleSubject {
    const result = this.exportPatchedHTML(source, { designSystemInDocument: true });
    return {
      html: result.html,
      patched: result.patched,
      why: result.why,
      fileName: this.exportFileName,
      project: this.#project,
    };
  }

  /* ---------------------------------------------------------------------- */
  /* Save and export                                                        */
  /* ---------------------------------------------------------------------- */

  buildSavePrompt(): string {
    return buildPrompt({
      records: this.handoffRecords,
      tokens: this.tokens.export(),
      classes: this.classes.export(),
      cssRules: this.rules.export(),
      blocks: this.library.list(),
      tokenCSS: this.tokens.toCSS(),
      classCSS: this.classes.toCSS(),
      cssRuleCSS: this.rules.toCSS(),
      pageURL: location.href,
    });
  }

  /**
   * Open the save dialog. Always opens, even with nothing to save.
   *
   * It used to refuse and show a toast instead, which was the wrong trade: the dialog
   * is not only a commit button. It is where the change list lives, where the design
   * system travels from, where the file plan and its destination control are, and where
   * you go to find out that a folder can be connected at all. Refusing to open it
   * because the count is zero withholds all of that to prevent a no-op, and a dialog
   * saying "nothing to save" is clearer than a toast saying the same thing anyway.
   */
  previewSave(view: EditorState['saveView'] = 'review'): void {
    this.endTextEdit(true);
    this.store.patch({ savePreview: this.buildSavePrompt(), saveView: view });
    // Work out the files while the user is reading the change list, so the primary
    // button can say how many it will write rather than finding out afterwards.
    if (this.#project) void this.previewWritePlan();
  }

  closeSavePreview(): void {
    this.store.patch({ savePreview: null });
  }

  /**
   * The page, serialized, with the overlay stripped and rule edits folded in.
   *
   * The only place `exportHTML` should be reached from. Editing a rule from the
   * cascade inspector changes the CSSOM and not the `<style>` element's text, so an
   * export that skips the reconciliation carries the value the page had before the
   * session while the screen shows the one after it. Routing every caller through
   * here is what stops that being something to remember.
   *
   * Built from what is *applied*, not from what is pending. A `<style>` element's text
   * is still the text the session started with however many times the page has been
   * saved, so the reconciliation has to replay every rule edit still in effect. Using
   * the pending set would make the first save after a rule edit write the file
   * correctly and the second one put the stale value back.
   */
  /**
   * @param options.designSystemInDocument Overrides where the design system is assumed to be
   *   going. The bundle export passes true because it has no way to write a stylesheet, so
   *   the HTML is the only place the design system can travel.
   */
  exportHTML(options: { designSystemInDocument?: boolean } = {}): string {
    return exportHTML(inlineStyleEdits(this.history.appliedRecords), {
      generated: this.#generatedRegions(),
      // The one thing the target decides: whether the tokens and classes live in this file
      // or in the stylesheet the save is about to write them to.
      designSystemInDocument:
        options.designSystemInDocument ?? this.designSystemTarget === DOCUMENT_TARGET,
      designSystemBlocks: this.#designSystemBlocks(),
      // The library, when it was asked to travel. Serializing the page cannot pick this up on
      // its own: the seed describes the library, and the library is not in the DOM.
      seedScript: this.blockLibrarySeed(),
      removeBlockLibrary: this.#removingLibrary(),
      styledBlockIds: this.#styledBlockIds(),
    });
  }

  /**
   * The generated blocks' contents at the chosen extent, or nothing to leave them alone.
   *
   * The live blocks hold the whole design system because that is what the page renders from,
   * so narrowing what gets written means substituting their text as the export goes past.
   * `all` returns undefined rather than the same CSS it already has, which keeps that path
   * producing exactly the bytes it did before this existed.
   */
  #designSystemBlocks(): Record<string, string> | undefined {
    const scope = this.store.value.designSystemScope;
    // Removing the library drops its block CSS; for `all` that is the only substitution, so the
    // token, class and rule blocks stay byte-identical.
    const removal = this.#removingLibrary() ? { [BLOCK_STYLE_ID]: '' } : undefined;
    if (scope === 'all') return removal;
    const parts = this.designSystemParts();
    return {
      [TOKEN_STYLE_ID]: parts.tokens,
      [CLASS_STYLE_ID]: parts.classes,
      [RULE_STYLE_ID]: parts.rules,
      [FONT_STYLE_ID]: parts.fonts ?? '',
      [BLOCK_STYLE_ID]: parts.blockCSS,
      ...removal,
    };
  }

  async save(): Promise<boolean> {
    const handoff = this.handoffRecords;
    if (!handoff.length) {
      this.notify(
        this.history.netSize
          ? 'Every change is unchecked, so there is nothing to hand off.'
          : 'Nothing has changed since the last save.',
        'info',
      );
      return false;
    }
    this.endTextEdit(true);
    this.store.patch({ saving: true });
    const payload: SavePayload = {
      prompt: this.buildSavePrompt(),
      records: handoff,
      designSystem: this.designSystem(),
      html: this.exportHTML(),
      fileName: this.options.fileName ?? 'edited-page.html',
    };

    try {
      /*
       * A connected project is what "save" means.
       *
       * It takes precedence over `onSave` deliberately, and the dialog says so —
       * its primary button reads "Write 3 files" rather than "Save changes" once a
       * project is attached. Two things have claimed to own persistence, and the one
       * the user chose in this session, by handing over a folder, is the more
       * specific answer than the one the page was configured with.
       */
      if (this.#project) {
        const result = await this.writeToProject();
        if (!result || result.failed.length) return false;
        this.store.patch({ savePreview: null, writePlan: null });
        return true;
      }

      if (this.options.onSave) {
        const result = await this.options.onSave(payload);
        if (result === false) {
          this.notify('Save was rejected by the host page.', 'error');
          return false;
        }
        this.store.patch({ savePreview: null });
        return true;
      }

      /*
       * With nowhere to write, a save writes the page out.
       *
       * It used to produce a prompt — instructions for someone else to apply the changes to
       * a codebase — and that is the right answer only when there *is* a codebase. Someone
       * editing a page they opened from disk has the file; what they want back is the file,
       * with their edits in it. Handing them a Markdown description of their own edits was
       * an answer to a question they had not asked.
       *
       * The prompt has not gone anywhere: it is a tab in the review step and a button
       * beside this one, because on a page that *is* part of a project it remains the more
       * useful of the two. It is no longer what pressing Save does.
       */
      const plan = await this.writeBundle();
      return plan !== null;
    } catch (error) {
      console.error('[html-editor-overlay] save failed', error);
      this.notify('Save failed. See the console for details.', 'error');
      return false;
    } finally {
      this.store.patch({ saving: false });
    }
  }

  async copyPrompt(): Promise<void> {
    const ok = await copyToClipboard(this.buildSavePrompt());
    this.notify(ok ? 'Prompt copied.' : 'Could not access the clipboard.', ok ? 'success' : 'error');
  }

  downloadPrompt(): void {
    downloadText('apply-visual-edits.md', this.buildSavePrompt(), 'text/markdown');
  }

  /**
   * The download, patched from the file when the file can be had.
   *
   * A download is the save route for a page with no folder behind it — every local file opened
   * straight from disk in a browser without the directory picker. It used to be the one path
   * that always serialized, which is the destructive outcome the whole patching effort exists
   * to avoid: the user opens the downloaded file expecting three changed attributes and finds
   * every quote, void tag and letter case in the document rewritten around them.
   *
   * So the same patch pipeline runs here, against whatever copy of the source can be reached.
   * When none can, the export still happens — a button that sometimes produces nothing is
   * worse than one that explains what it produced — and the offer to do better comes with it.
   */
  async exportPageHTML(): Promise<void> {
    const name = this.options.fileName ?? 'edited-page.html';
    const source = await this.#readOwnDocument();
    const result = this.exportPatchedHTML(source);
    downloadText(name, result.html, 'text/html');

    if (result.patched) {
      this.notify(`Exported ${name}, patched in place. The rest of the file is untouched.`, 'success');
      return;
    }
    /*
     * Rewritten, and the reason decides whether there is anything to offer.
     *
     * No source at all is worth an offer: the file is on the user's disk and they can hand it
     * over. A source that was read but could not be patched is not — the offer would fail the
     * same way a second time, so the honest thing is to name the cause.
     */
    if (source === null) {
      this.notify(
        'Exported the page as HTML, rewritten from the DOM, so quoting and formatting are ' +
        'normalised throughout. Hand over the original file and the export keeps it.',
        'warn',
        { label: 'Use the original file', run: () => void this.exportFromPickedFile() },
      );
      return;
    }
    this.notify(
      `Exported the page as HTML, rewritten because ${result.why[0] ?? 'a change could not be placed in the file'}.`,
      'warn',
    );
  }

  /**
   * Export again, this time from a file the user hands over.
   *
   * The picker is the only way to read the page's own source on a `file://` URL: its origin is
   * opaque, so fetching itself is refused, and Firefox has no directory picker to offer
   * instead. A file the user chooses in a dialog arrives with none of that in the way.
   */
  async exportFromPickedFile(): Promise<void> {
    const picked = openPickerAvailable()
      ? await pickHtmlFile(await this.#pageFolderHandle())
      : await pickTextFile('text/html,.html,.htm');
    if (picked === null) return;
    await this.useOriginalFile(picked);
  }

  /**
   * Take this text as the page's own HTML file for the rest of the session.
   *
   * The export step's "Use the original file" lands here. Rather than downloading on the
   * spot, the file becomes the source every later read uses: the saved copy is patched from
   * it, and the comparison that tells authored content from script output runs against it.
   * Returns false, having said why, when the text cannot be this page's file.
   */
  async useOriginalFile(picked: string): Promise<boolean> {
    const expected = documentPath()?.split('/').pop();
    if (!/<html|<body|<!doctype/i.test(picked)) {
      this.notify('That file is not an HTML document.', 'error');
      return false;
    }
    // Every edit has to land in it, and it has to look like this page: a patch alone accepts
    // any file once there are no markup edits to place.
    const result = this.exportPatchedHTML(picked);
    if (!result.patched || !resemblesThisPage(picked)) {
      this.notify(
        `That file does not match this page${expected ? `. Pick ${expected}` : ''}.`,
        'error',
      );
      return false;
    }
    this.#handedSource = picked;
    this.#ownSource = undefined;
    await this.establishContentBaseline();
    if (this.store.value.savePreview != null) void this.previewBundle();
    this.notify('Using your original file. The copy keeps its formatting.', 'success');
    return true;
  }

  /**
   * The export's text: the source with this session's edits patched into it, or the DOM.
   *
   * Split out from the download so the decision is testable without a file dialog in the way.
   */
  /**
   * @param options.designSystemInDocument Forces the design system into this HTML rather than
   *   letting the chosen stylesheet target decide. Both routes out of here have to honour it —
   *   the patched one through the write subject's target, since `isDocumentChange` reads that
   *   to decide whether a token edit belongs in the document at all.
   */
  exportPatchedHTML(
    source: string | null,
    options: { designSystemInDocument?: boolean } = {},
  ): { html: string; patched: boolean; why: string[] } {
    const path = this.#documentKey();
    const inDocument = options.designSystemInDocument;
    const serialized = (): string => this.exportHTML({ designSystemInDocument: inDocument });

    if (source !== null && path) {
      const subject =
        inDocument === true
          ? { ...this.#writeSubject(), designSystemTarget: DOCUMENT_TARGET }
          : this.#writeSubject();
      const attempt = patchDocumentSource(source, subject, path);
      if ('html' in attempt) return { html: attempt.html, patched: true, why: attempt.why };
      return { html: serialized(), patched: false, why: attempt.why };
    }
    return {
      html: serialized(),
      patched: false,
      why: [path ? 'the page could not read its own file' : 'this page has no file path'],
    };
  }

  /**
   * The design system as a portable document.
   *
   * `selection` defaults to the whole thing and no credentials, so every caller that does not
   * care reads exactly as it always did. Only the transfer surface passes one, because it is the
   * only place a user gets to say what travels.
   */
  designSystem(selection: DesignSystemSelection = WHOLE_DESIGN_SYSTEM): DesignSystemDocument {
    /*
     * `this`, not a hand-built object of registries.
     *
     * It used to name the four it knew about, which is exactly the hazard `DesignRegistries`
     * warns of in its own doc comment: adding a fifth meant editing every call site, and this
     * was the one that got missed. AI provider sets were then absent from every export and
     * every seed — silently, because an empty list looks like a page with no providers. The
     * engine satisfies the whole interface, so passing it cannot go out of date.
     */
    return exportDesignSystem(this, document.title || 'Design system', selection);
  }

  exportDesignSystemFile(selection?: DesignSystemSelection): void {
    const doc = this.designSystem(selection);
    downloadText(
      `${slug(doc.name)}-design-system.json`,
      JSON.stringify(doc, null, 2),
      'application/json',
    );
    /*
     * Said out loud when the file holds a credential, because a download is the artefact most
     * likely to be committed by reflex. The user ticked a box a moment ago; this is the reminder
     * at the point the thing actually exists on disk.
     */
    this.notify(
      doc.aiKeys?.length
        ? `Design system exported, including ${doc.aiKeys.length} API key${doc.aiKeys.length === 1 ? '' : 's'}. Do not commit this file.`
        : 'Design system exported.',
      doc.aiKeys?.length ? 'info' : 'success',
    );
  }

  /** This session's tokens, classes and blocks as one copy-pasteable string. */
  /**
   * Read a seed back into a document, without importing it.
   *
   * For anything that wants to describe a seed rather than apply one — the transfer panel's
   * tally, and a test asserting what does and does not travel in it.
   */
  async decodeSeedText(text: string): Promise<DesignSystemDocument | null> {
    try {
      return await decodeSeed(text);
    } catch {
      return null;
    }
  }

  /** What the current design system would weigh as a seed, and what is in it. */
  async seedStatsNow(selection?: DesignSystemSelection): Promise<SeedStats | null> {
    try {
      const doc = this.designSystem(selection);
      return seedStats(doc, await encodeSeed(doc));
    } catch {
      return null;
    }
  }

  /**
   * Import a parsed document directly, as one undoable change.
   *
   * The counterpart of `importDesignSystemText` for a caller that already has the object. Both
   * go through the same commit so an import is one entry on the undo stack either way.
   */
  importDesignSystem(document_: unknown, options: { overwrite?: boolean } = {}): ImportResult {
    const before = snapshotDesignSystem(this);
    let result: ImportResult = { tokens: 0, classes: 0, rules: 0, blocks: 0, aiSets: 0, aiKeys: 0 };
    this.history.commit({
      label: 'Import design system',
      record: {
        id: nextChangeId(),
        kind: 'token',
        summary: 'Import a design system',
        target: 'design system',
        at: Date.now(),
      },
      apply: () => {
        result = importDesignSystem(document_, this, options);
      },
      revert: () => restoreDesignSystem(this, before),
    });
    this.#bumpRevision();
    return result;
  }

  designSystemSeed(selection?: DesignSystemSelection): Promise<string> {
    return encodeSeed(this.designSystem(selection));
  }

  /* ---------------------------------------------------------------------- */
  /* Design system files: embedded or stored beside the page                */
  /* ---------------------------------------------------------------------- */

  /**
   * The entries a stored or embedded file can sit in: the ones the design system owns.
   *
   * Not stylesheet-origin entries, whose CSS lives in a file this would be contradicting, and not
   * preset blocks, which are rebuilt on every load. See `core/design-files.ts`.
   */
  #fileSources(): DesignFileSources {
    const owned = <T extends { origin?: string }>(list: T[]): T[] =>
      list.filter((entry) => entry.origin !== 'stylesheet');
    return {
      tokens: owned(this.tokens.list()),
      classes: owned(this.classes.list()),
      rules: owned(this.rules.list()),
      blocks: this.library.list().filter((block) => block.origin !== 'preset'),
    };
  }

  /**
   * The bytes of every file stored this session, by resolved URL.
   *
   * Embedding one back needs its bytes, and the file was written a moment ago — reading it back
   * over the network asks a dev server for something it may not serve yet, or serve stale.
   */
  #storedBytes = new Map<string, { bytes: Uint8Array<ArrayBuffer>; mime: string }>();

  /** Counts history changes, so a cache of what the page holds knows when to look again. */
  #historyTick = 0;
  #filesCache: { key: string; files: DesignFile[] } | null = null;

  /**
   * The page's own stylesheets the editor can rewrite: linked and inline, not its own.
   *
   * `readOnly` already says "another origin" and "the editor owns this one", which are exactly the
   * sheets a file cannot be stored out of.
   */
  #pageSheets(): StyleSource[] {
    return collectStyleSources(this.#project).filter((source) => !source.readOnly);
  }

  /** Each sheet's text for the scan: the file's own when it has been read, else the CSSOM's. */
  #pageSheetTexts(): PageSheetText[] {
    return this.#pageSheets().map((source) => ({
      key: source.id,
      label: source.label,
      text: source.pendingBefore ?? readStyleSource(source),
    }));
  }

  /** The page's own attributes that hold files: everything outside the editor's own elements. */
  #pageFiles(): PageFileAttribute[] {
    return pageFileAttributes(
      document,
      (el) => isOverlayNode(el) || el.hasAttribute(INJECTED_ATTR),
      (el) => (el instanceof HTMLElement ? labelFor(el) : el.tagName.toLowerCase()),
    );
  }

  /**
   * Every font, image, sound and video the design system refers to, embedded or linked.
   *
   * Cached per registry revision: an embedded font is a long string, and the Settings dialog
   * re-renders on every keystroke.
   */
  designFiles(): DesignFile[] {
    // Per design-system revision and per page change: an embedded font is a long string, and the
    // Settings dialog re-renders on every keystroke.
    const key = `${this.store.value.registry}:${this.#historyTick}`;
    if (this.#filesCache?.key === key) return this.#filesCache.files;
    // What the page already downloaded is the only size worth knowing without fetching anything.
    const sizeOf = (url: string): number | null => {
      const entry = performance.getEntriesByName(url).at(-1) as PerformanceResourceTiming | undefined;
      return entry?.decodedBodySize || null;
    };
    const files = scanDesignFiles(this.#fileSources(), sizeOf, this.#pageFiles(), this.#pageSheetTexts());
    this.#filesCache = { key, files };
    return files;
  }

  /** Where stored files go, one folder per kind, relative to the page. */
  get fileFolders(): Readonly<Record<DesignFileKind, string>> {
    return this.settings.value.fileFolders;
  }

  /** True when files can be stored right now: a project is connected and can write bytes. */
  canStoreFiles(): boolean {
    return this.storeFilesBlocker() === null;
  }

  /**
   * Why files cannot be stored right now, in one sentence, or null when they can.
   *
   * The dev server's case is worth its own sentence. A server started before the endpoint learnt
   * to write bytes still answers, still writes source — and refused every font and picture with
   * "not a file this endpoint will touch", which read as a path problem. The probe now says
   * whether bytes are accepted, so the remedy can be named instead: restart it.
   */
  storeFilesBlocker(): string | null {
    const project = this.#project;
    const info = this.store.value.project;
    if (!project) return 'Storing a file writes it beside the page, so it needs the page\'s folder connected.';
    if (info?.lost) return `The connection to ${project.label} was lost. Reconnect it to store files.`;
    if ((project as { needsRestartForBytes?: boolean }).needsRestartForBytes) {
      return `The dev server for ${project.label} was started before it could store files. Restart it (stop and run it again), then reconnect.`;
    }
    if (typeof project.writeBytes !== 'function') return `${project.label} cannot store files.`;
    return null;
  }

  /**
   * Store embedded files beside the page, embed linked ones, and move the files folder.
   *
   * The I/O happens first and the rewrite second, as one undoable change. A file that could not
   * be written or read is reported and its references are left as they were, so a failure never
   * leaves a reference pointing at nothing. Undo puts the references back; the files already
   * written stay on disk, since deleting from a project is not something this editor does.
   */
  async applyDesignFiles(plan: DesignFilePlan): Promise<DesignFileOutcome> {
    const outcome: DesignFileOutcome = { stored: 0, embedded: 0, moved: 0, failed: [], leftovers: [] };
    const before = this.settings.value.fileFolders;
    const after: Record<DesignFileKind, string> = { ...before };
    for (const [kind, typed] of Object.entries(plan.folders ?? {}) as Array<[DesignFileKind, string]>) {
      const clean = normalizeFilesFolder(typed ?? '');
      if (!clean) {
        outcome.failed.push(`"${typed}" is not a folder inside this page's folder.`);
        return outcome;
      }
      after[kind] = clean;
    }
    const changedKinds = (Object.keys(after) as DesignFileKind[]).filter((kind) => after[kind] !== before[kind]);
    const files = new Map(this.designFiles().map((file) => [file.ref, file]));
    const storing = (plan.store ?? []).map((ref) => files.get(ref)).filter(
      (file): file is DesignFile => file?.place === 'embedded',
    );
    const embedding = (plan.embed ?? []).map((ref) => files.get(ref)).filter(
      (file): file is DesignFile => Boolean(file && file.place !== 'embedded'),
    );
    const embeddingRefs = new Set(embedding.map((file) => file.ref));
    const moving = [...files.values()].filter((file) =>
      file.place === 'linked' &&
      !embeddingRefs.has(file.ref) &&
      changedKinds.includes(file.kind) &&
      movedRef(file.ref, before[file.kind], after[file.kind]));

    const project = this.#project;
    const needsProject = storing.length > 0 || moving.length > 0;
    const blocker = this.storeFilesBlocker();
    if (needsProject && blocker) {
      outcome.failed.push(blocker);
      return outcome;
    }
    if (needsProject && project && !(await project.ensureWritable())) {
      outcome.failed.push(`${project.label} is not accepting writes right now.`);
      return outcome;
    }

    const replacements = new Map<string, string>();
    const write = async (relative: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> => {
      const path = project?.resolve(absolute(relative)) ?? null;
      if (path === null || !project?.writeBytes) {
        throw new Error(`${relative} is outside ${project?.label ?? 'the project'}.`);
      }
      await project.writeBytes(path, bytes);
    };

    for (const file of storing) {
      const decoded = decodeDataUrl(file.ref);
      if (!decoded) {
        outcome.failed.push(`${file.name} could not be decoded.`);
        continue;
      }
      try {
        const relative = storedPath(file, after[file.kind], contentHash(decoded.bytes));
        await write(relative, decoded.bytes);
        this.#storedBytes.set(absolute(relative), decoded);
        replacements.set(file.ref, relative);
        outcome.stored += 1;
      } catch (error) {
        outcome.failed.push(`${file.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    for (const file of embedding) {
      const asset = this.#storedBytes.get(absolute(file.ref)) ?? (await fetchAsset(absolute(file.ref), project));
      if (!asset) {
        outcome.failed.push(
          file.place === 'remote'
            ? `${file.name} is on another site that does not let this page read it.`
            : `${file.name} could not be read.`,
        );
        continue;
      }
      const mime = asset.mime === 'application/octet-stream' ? file.mime : asset.mime;
      replacements.set(file.ref, toDataUrl({ bytes: asset.bytes, mime }));
      outcome.embedded += 1;
    }

    const movedKinds = new Set<DesignFileKind>();
    const failedKinds = new Set<DesignFileKind>();
    for (const file of moving) {
      const next = movedRef(file.ref, before[file.kind], after[file.kind])!;
      const asset = await fetchAsset(absolute(file.ref), null);
      if (!asset) {
        outcome.failed.push(`${file.name} could not be read from ${before[file.kind]}/, so it stays there.`);
        failedKinds.add(file.kind);
        continue;
      }
      try {
        await write(decodeURI(next), asset.bytes);
        replacements.set(file.ref, next);
        outcome.moved += 1;
        movedKinds.add(file.kind);
      } catch (error) {
        outcome.failed.push(`${file.name}: ${error instanceof Error ? error.message : String(error)}`);
        failedKinds.add(file.kind);
      }
    }
    /*
     * A kind's folder changes when nothing in it failed to move, or when something did move.
     * Every file it held failing is the one case worth keeping the old folder for: the links all
     * still point there.
     */
    const folderKinds = changedKinds.filter((kind) => movedKinds.has(kind) || !failedKinds.has(kind));
    const nextFolders = { ...before };
    for (const kind of folderKinds) nextFolders[kind] = after[kind];

    const sources = this.#fileSources();
    const changed = rewriteDesignFiles(sources, replacements);
    // Copies of what each changed entry was, so undo puts back exactly that.
    const previous: DesignFileSources = {
      tokens: changed.tokens.map((entry) => ({ ...sources.tokens.find((one) => one.name === entry.name)! })),
      classes: changed.classes.map((entry) => {
        const was = sources.classes.find((one) => one.name === entry.name)!;
        return { ...was, declarations: { ...was.declarations } };
      }),
      rules: changed.rules.map((entry) => {
        const was = sources.rules.find((one) => designRuleKey(one) === designRuleKey(entry))!;
        return { ...was, declarations: { ...was.declarations } };
      }),
      blocks: changed.blocks.map((entry) => ({ ...sources.blocks.find((one) => one.id === entry.id)! })),
    };
    const put = (entries: DesignFileSources): void => {
      for (const entry of entries.tokens) this.tokens.upsert(entry);
      for (const entry of entries.classes) this.classes.upsert(entry);
      for (const entry of entries.rules) this.rules.upsert(entry);
      for (const entry of entries.blocks) this.library.upsert(entry);
    };
    /*
     * The page's own attributes, through the same command every other attribute edit uses, so
     * the save writes them back like any edit — one record per attribute, as it needs.
     */
    const swap = (raw: string): string | null => replacements.get(raw.trim()) ?? null;
    const byElement = new Map<HTMLElement, Record<string, string>>();
    for (const entry of replacements.size ? this.#pageFiles() : []) {
      if (!(entry.el instanceof HTMLElement)) continue;
      const next = rewriteAttributeValue(entry.attribute, entry.el.getAttribute(entry.attribute) ?? '', swap);
      if (next === null) continue;
      byElement.set(entry.el, { ...(byElement.get(entry.el) ?? {}), [entry.attribute]: next });
    }
    const pageCommands = [...byElement].map(([el, values]) => setAttributes(el, values, 'Relink files'));
    /*
     * The page's stylesheets, through the CSS panel's own write: the live sheet is repainted at
     * once, and the record names the file, so Save writes a linked sheet back to disk and an
     * inline one with the page. Rewritten from the file's text rather than the CSSOM's, so the
     * rest of the file — comments, formatting — stays as its author wrote it.
     */
    const sheetCommands: Command[] = [];
    for (const source of replacements.size ? this.#pageSheets() : []) {
      const seen = source.pendingBefore ?? readStyleSource(source);
      if (!cssUrls(seen).some((url) => replacements.has(url.trim()))) continue;
      /*
       * The text as it stands now, which is the remembered one once an edit has landed: the file
       * on disk is only rewritten on Save. Reading the disk here put back the version from before
       * a store, so embedding a file just stored found no path to replace and quietly did nothing.
       */
      const text = source.pendingBefore ?? (await fetchStyleSource(source, project));
      const next = rewriteCssUrls(text, swap);
      if (next === text) continue;
      rememberStyleText(source.id, text);
      const command = writeStyleSource({ ...source, pendingBefore: text }, next);
      if (command) sheetCommands.push(command);
    }
    // A stylesheet token read from a rewritten sheet reads again, so the registry agrees with it.
    const rescan = (): void => {
      if (!sheetCommands.length) return;
      this.tokens.scanDocument();
      this.classes.scanDocument();
      this.rules.scanDocument();
    };
    const touched =
      changed.tokens.length + changed.classes.length + changed.rules.length + changed.blocks.length +
      pageCommands.length + sheetCommands.length;
    // A folder moves even when nothing was in it: it is where the next stored file of its kind goes.
    const folderChanged = folderKinds.length > 0;
    if (!touched && !folderChanged) return outcome;
    // A folder change worth naming on its own: one nothing was stored or moved into.
    const folderOnly = folderKinds.filter((kind) =>
      !movedKinds.has(kind) && !storing.some((file) => file.kind === kind && replacements.has(file.ref)));
    const where = (kinds: Iterable<DesignFileKind>): string =>
      [...new Set([...kinds].map((kind) => `${after[kind]}/`))].join(', ');
    const parts = [
      outcome.stored ? `store ${filesCount(outcome.stored)} in ${where(storing.map((file) => file.kind))}` : '',
      outcome.embedded ? `embed ${filesCount(outcome.embedded)}` : '',
      outcome.moved ? `move ${filesCount(outcome.moved)} to ${where(movedKinds)}` : '',
      folderOnly.length ? `${folderOnly.map((kind) => `${kind} folder`).join(', ')} ${where(folderOnly)}` : '',
    ].filter(Boolean);
    const summary = parts.join(', ').replace(/^./, (first) => first.toUpperCase());
    const pageRecords = [...pageCommands, ...sheetCommands].flatMap((command) => [
      command.record,
      ...(command.extraRecords ?? []),
    ]);
    this.history.commit({
      label: summary,
      record: {
        id: nextChangeId(),
        kind: 'token',
        summary,
        target: 'design system',
        at: Date.now(),
      },
      extraRecords: pageRecords,
      apply: () => {
        put(changed);
        for (const command of pageCommands) command.apply();
        for (const command of sheetCommands) command.apply();
        rescan();
        if (folderChanged) this.settings.set({ fileFolders: nextFolders });
      },
      revert: () => {
        put(previous);
        for (const command of [...pageCommands].reverse()) command.revert();
        for (const command of [...sheetCommands].reverse()) command.revert();
        rescan();
        if (folderChanged) this.settings.set({ fileFolders: before });
      },
    });
    this.#bumpRegistry();
    /*
     * Checked rather than assumed: a reference that is still there after the rewrite was not
     * replaced, and saying "embedded" about it is how the list and the toast came to disagree.
     */
    const left = new Set(this.designFiles().map((file) => file.ref));
    for (const [ref] of replacements) {
      if (!left.has(ref)) continue;
      const file = files.get(ref);
      if (!file) continue;
      if (embeddingRefs.has(ref)) outcome.embedded -= 1;
      else if (file.place === 'embedded') outcome.stored -= 1;
      else outcome.moved -= 1;
      outcome.failed.push(`${file.name} is still referenced somewhere this could not rewrite, so that place was left as it was.`);
    }
    /*
     * What embedding left behind: the local file it was read from, now linked by nothing here.
     * Offered for deletion rather than deleted, because another page may still link it — and a
     * file the user did not ask to lose is the one thing this feature must never take.
     */
    for (const file of embedding) {
      if (file.place !== 'linked' || left.has(file.ref) || !replacements.has(file.ref)) continue;
      const path = project?.resolve(absolute(file.ref)) ?? null;
      if (path) {
        outcome.leftovers!.push({
          name: file.name,
          ref: file.ref,
          path,
          deletable: inFilesFolder(file.ref, this.settings.value.fileFolders),
        });
      }
    }
    return outcome;
  }

  /** True when the connected project can delete a stored file. */
  canRemoveFiles(): boolean {
    return Boolean(this.#project?.remove && !this.store.value.project?.lost);
  }

  /**
   * Delete a stored file the user chose to delete: a font, picture, sound or video, inside one of
   * the Files folders, and nowhere else.
   *
   * Taken by the reference as the page writes it, not by a project path, so the folder rule is
   * checked on the thing the user was shown. The dev server and the folder picker each refuse
   * anything but media on their own side; the Files folders are this editor's setting, so this is
   * where they are enforced.
   *
   * Not an undoable change: nothing on the page refers to the file any more, so there is no edit
   * to take back, and the bytes are gone from disk. The Files list says so before asking. Returns
   * a sentence when it could not, null when it did.
   */
  async removeStoredFile(ref: string): Promise<string | null> {
    const project = this.#project;
    if (!project?.remove) return 'This project cannot delete files, so the file stays where it is.';
    const folders = this.settings.value.fileFolders;
    if (!inFilesFolder(ref, folders)) {
      return `${ref} is outside the Files folders, and the editor only deletes files inside them. It stays where it is.`;
    }
    const path = project.resolve(absolute(ref));
    if (path === null) return `${ref} is not inside ${project.label}, so it stays where it is.`;
    try {
      // The bytes stay remembered: an undo of the embed links the path again, and embedding it a
      // second time must still work although the file is gone.
      await project.remove(path);
      return null;
    } catch (error) {
      return `${path} could not be deleted: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  /**
   * Adopt a design system from anything the user might have in hand.
   *
   * One entry point for a seed, a JSON document and the contents of a file,
   * because from the user's side they are the same act — "use this system here" —
   * and asking them to know which one they are holding is a question with no
   * useful answer. `decodeSeed` sorts it out.
   */
  /**
   * Bring a design system in, as a change like any other.
   *
   * Committed to history rather than applied straight to the registries, for two reasons that
   * turn out to be the same reason. It is undoable, which someone who has just imported the
   * wrong system very much wants. And it is a *record*, which is what makes a save notice it at
   * all: the write plan builds the document write from records, so an import that left none was
   * invisible to it — the tokens rendered on screen, the save reported success, and the file it
   * wrote had no design system in it.
   *
   * Mount-time seeds are deliberately not routed through here. A seed given as an option is the
   * page's configuration, not something the user did, and making it a change would open every
   * session dirty with an edit nobody made.
   */
  async importDesignSystemText(text: string, overwrite = false): Promise<boolean> {
    try {
      const doc = await decodeSeed(text);
      const before = snapshotDesignSystem(this);
      let result: ImportResult = { tokens: 0, classes: 0, rules: 0, blocks: 0, aiSets: 0, aiKeys: 0 };
      const name = doc.name?.trim() || 'design system';

      this.history.commit({
        label: `Import ${name}`,
        record: {
          id: nextChangeId(),
          kind: 'token',
          summary: `Import ${name}`,
          target: 'design system',
          detail: { imported: name },
          at: Date.now(),
        },
        apply: () => {
          result = importDesignSystem(doc, this, { overwrite });
        },
        revert: () => restoreDesignSystem(this, before),
      });

      this.#bumpRevision();
      this.notify(describeImport(result), 'success', {
        label: 'Undo',
        run: () => this.undo(),
      });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.notify(`Import failed: ${message}`, 'error');
      return false;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Notifications                                                          */
  /* ---------------------------------------------------------------------- */

  notify(message: string, tone: ToastMessage['tone'] = 'info', action?: ToastMessage['action']): void {
    this.#toastId += 1;
    this.store.patch({ toast: { id: this.#toastId, message, tone, action } });
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    this.#toastTimer = window.setTimeout(
      () => this.store.patch({ toast: null }),
      action ? 6000 : 3200,
    );
  }

  /**
   * A toast with a heading, a glyph of its own, and longer to read it.
   *
   * The positional `notify` covers the ninety per cent case in one line and should stay that
   * shape. This is for the report that is a sentence rather than a status: it takes the fields by
   * name, and the dwell scales with how much there is to read rather than with whether a button
   * happens to be attached.
   */
  announce(toast: Omit<ToastMessage, 'id'>, dwell?: number): void {
    this.#toastId += 1;
    this.store.patch({ toast: { ...toast, id: this.#toastId } });
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    /*
     * Roughly reading speed, floored and capped.
     *
     * A three-word summary does not need eight seconds and a two-line one does not fit in three.
     * ~55ms a character is a slow-reading estimate; the floor keeps a terse reply on screen long
     * enough to notice, and the cap stops a rambling one outstaying its welcome. An attached
     * action adds time, because deciding whether to press Undo is its own beat.
     */
    const read = 1800 + toast.message.length * 55 + (toast.action ? 1800 : 0);
    this.#toastTimer = window.setTimeout(
      () => this.store.patch({ toast: null }),
      dwell ?? Math.min(11_000, Math.max(4000, read)),
    );
  }

  dismissToast(): void {
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    this.store.patch({ toast: null });
  }

  snapshot(): EditorSnapshotState {
    const state = this.store.value;
    return {
      mounted: !this.#destroyed,
      version: VERSION,
      editing: state.editing,
      dirty: this.history.netSize > 0,
      selected: state.selected
        ? {
          tag: state.selected.tagName.toLowerCase(),
          label: labelFor(state.selected),
          selector: selectorFor(state.selected),
        }
        : null,
      canUndo: state.canUndo,
      canRedo: state.canRedo,
      changes: this.history.netSize,
      dockOpen: state.dockOpen,
      dockTab: state.dockTab,
      pageOpen: state.pageOpen,
      pageTab: state.pageTab,
      layout: state.layout,
    };
  }

  /* ---------------------------------------------------------------------- */
  /* Page event wiring                                                      */
  /* ---------------------------------------------------------------------- */

  #bindPageEvents(): void {
    /*
     * Through `listen`, not `addEventListener`, and that is load-bearing.
     *
     * The event shield gates page handlers on `document` and `window` for exactly the
     * types this method registers. `listen` reaches the saved native method, so the
     * editor's own wiring is never a candidate for gating — otherwise opening a modal
     * would suppress the editor's own `pointerdown` and `keydown` along with the page's.
     */
    const on = <K extends keyof DocumentEventMap>(
      target: Document | Window,
      type: K,
      handler: (event: DocumentEventMap[K]) => void,
      capture = true,
    ): void => {
      const listener = handler as EventListener;
      listen(target, type, listener, capture);
      this.#listeners.push(() => unlisten(target, type, listener, capture));
    };

    on(document, 'pointerover', (event) => {
      if (!this.editing || this.store.value.drag) return;
      this.hover(selectableFromEvent(event));
    });

    on(document, 'pointerdown', (event) => {
      if (!this.editing) return;
      /*
       * A pointerdown outside the active text edit ends it, matching how every other
       * inline editor behaves — and that includes a press inside the panel.
       *
       * Exempting the whole of the chrome, as this used to, left the page and the
       * panel both live: clicking into a code editor moved focus and the caret into
       * the textarea while the page element kept its `contenteditable` and the engine
       * kept treating a text edit as in progress, so Escape and Mod+Z went to the page
       * instead of to the editor under the cursor. Only the text toolbar is genuinely
       * part of the edit it acts on, so only the text toolbar is exempt.
       */
      /*
       * Every press decides afresh whether a text sweep is starting under it.
       *
       * Cleared here rather than only where it is read, so the flag describes the press that
       * is happening now and can never be left over from one whose release went somewhere
       * this handler does not see.
       */
      this.#pressBeganInTextEdit = false;

      const editing = this.store.value.textEditing;
      if (editing) {
        const path = event.composedPath();
        if (!path.includes(editing) && !path.some(isTextEditChrome)) {
          this.endTextEdit(true);
          /*
           * The committed edit leaves a caret behind, and a Shift press would extend it into a
           * highlight across the page. Measured with trusted input: cancelling the press is the
           * only cancel that prevents it, and the click that toggles still fires.
           */
          if (
            event.shiftKey &&
            event.button === 0 &&
            !isOverlayEvent(event) &&
            !isNativeInputEvent(event) &&
            selectableFromEvent(event)
          ) event.preventDefault();
        }
        // A press inside the live edit is the start of a sweep through its words.
        else if (path.includes(editing)) this.#pressBeganInTextEdit = true;
        return;
      }

      /*
       * Pressing on an element that is already selected starts editing it now, not on release.
       *
       * Selecting text is a press-move-release gesture, and the browser only performs it on an
       * element that is editable when the press lands. Waiting for the `click` meant the sweep
       * happened over a non-editable element — nothing was selected — and editing then began at
       * the release point with a bare caret. The words the user had just swept over were the one
       * thing they had asked for, and they were gone. So the element becomes editable during
       * `pointerdown`, before `mousedown`, and the browser does the rest.
       *
       * A plain click through this same path lands the caret where it was clicked, which is what
       * it did before, so the click handler no longer has to place one: it sees the element is
       * already being edited and stands down.
       *
       * Only the primary button, and only the element that is already selected — pressing on
       * anything else is how the selection moves, and that has to keep working.
       */
      if (event.button !== 0) return;
      if (isOverlayEvent(event) || isNativeInputEvent(event)) return;
      /*
       * A press on the page dismisses words highlighted in the panels. The keymap lets Mod+C and
       * Mod+X copy a highlight natively instead of the selected element, so one left over from
       * before this press — a Shift press below is cancelled, which keeps the old highlight
       * alive — would have made the next Mod+C copy hint text instead of the element just picked.
       */
      const highlight = document.getSelection();
      if (highlight && !highlight.isCollapsed) highlight.removeAllRanges();
      const el = selectableFromEvent(event);
      /*
       * A Shift press is a toggle, never a text edit or a move gesture. The toggle itself happens
       * on click. The press is cancelled because that is the only cancel that stops the native
       * highlight between the old caret and the pointer; click still fires after it.
       */
      if (event.shiftKey) {
        if (el) event.preventDefault();
        return;
      }
      if (!el || el !== this.store.value.selected) return;
      // A press on the primary of a multi-selection collapses the group on click; it neither
      // edits nor moves, since neither has one unambiguous target until the group is gone.
      if (this.store.value.selection.length > 1) return;

      /*
       * A positioned element is dragged, not swept.
       *
       * This is the one place the two gestures genuinely compete, and the tie has to be broken
       * somewhere. An element with `position: absolute` sits where its offsets put it, and the
       * expected thing to do with it — in this editor and in every design tool — is to pick it up
       * and move it. An element in normal flow cannot be moved that way at all, so there it stays
       * a text sweep and nothing changes.
       *
       * A threshold decides, not the press: below it nothing has happened, the handler below still
       * runs on the release, and clicking into a positioned element to edit its words works
       * exactly as it did. Past it, the press was a drag all along. What is given up is sweeping
       * text in one motion on a *freshly selected* positioned element — click once to enter the
       * text edit and the sweep is available again, because from then on the press lands inside a
       * live edit and takes the branch above.
       */
      if (this.#startMoveGesture(el, event)) return;

      this.#pressBeganInTextEdit = true;
      this.beginTextEdit(el, 'leave-selection');
    });

    /**
     * One click selects; the next click on the same element starts editing.
     *
     * This replaces a separate double-click path. Two single clicks and a
     * double-click now do the same thing, which is what people expect, and it
     * removes the guesswork about which gesture the editor was waiting for. The
     * caret lands where the pointer was, not at the end of the text.
     */
    on(document, 'click', (event) => {
      /*
       * Read and cleared first, before any early return can strand it.
       *
       * A sweep that releases over the overlay's chrome, or after edit mode has been turned
       * off, still has to leave this flag describing nothing — otherwise the next ordinary
       * click on the page would be mistaken for the tail of that gesture and swallowed.
       */
      const endedASweep = this.#pressBeganInTextEdit;
      this.#pressBeganInTextEdit = false;

      if (!this.editing) return;
      if (isOverlayEvent(event)) return;

      /*
       * In edit mode a link is content, so it never navigates. Settled before anything else.
       *
       * The rest of this handler is about selecting and text editing, and it returns early once
       * the element is already being edited — which is exactly when clicking inside a link took
       * the user off the page. So the first click was safe, and every click after it, made while
       * placing the caret to edit the link's words, followed the href. Placing this above the
       * early returns is the whole fix: navigation is off for as long as edit mode is on,
       * whatever is selected and whatever is being edited.
       */
      const anchor = eventAnchor(event);
      if (anchor) event.preventDefault();

      const native = isNativeInputEvent(event);

      /*
       * The release that ends a text sweep is not a click on whatever is under the pointer.
       *
       * Selecting to the end of a paragraph means dragging past its last line, and reaching
       * its final word means dragging past its right edge — so the pointer leaving the box
       * mid-sweep is the normal case, not an edge one. When it does, the release lands on
       * something else and the browser reports the click against the nearest common ancestor,
       * which is usually `<body>`.
       *
       * Read as a fresh click, that ended the edit and selected `<body>`, and removing
       * `contenteditable` collapsed the selection — so the words the user had just swept
       * disappeared at the exact moment they let go. Which reads as "moving outside the box
       * cancels my selection", because letting go is when it becomes visible.
       *
       * The press is what says which gesture this is. It began inside the element being
       * edited, so this click belongs to that element however far the pointer travelled. The
       * default is still suppressed — in edit mode the page does not act on clicks — but
       * nothing about the selection or the edit changes.
       */
      if (endedASweep) {
        if (!native) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      const el = selectableFromEvent(event);
      if (!el) return;
      if (this.store.value.textEditing === el) return;

      if (!native) {
        event.preventDefault();
        event.stopPropagation();
      }

      // Shift+click adds to the selection or takes out. A page form field skips it and selects
      // as before, because Shift+click inside a field is how text is extended there.
      if (event.shiftKey && !native) {
        this.toggleSelection(el);
        return;
      }
      // A plain click with several selected collapses the group to the clicked element, and
      // does not start an edit: that takes a second click, as it does from a fresh selection.
      if (this.store.value.selection.length > 1) {
        this.select(el);
        return;
      }
      if (this.store.value.selected === el && !native) {
        this.beginTextEdit(el, { x: event.clientX, y: event.clientY });
        return;
      }
      this.select(el);
    });

    /*
     * Dragging from inside a link selects its text rather than picking the link up.
     *
     * Anchors are draggable by default, so a press-and-sweep over a link's words — the ordinary
     * way anyone selects text — started a native link drag instead, and the words could not be
     * selected at all. Cancelling the drag at `dragstart` hands the gesture back to the
     * selection, which is what it was for.
     *
     * Scoped to links, and to edit mode. A drag that begins anywhere else is left alone.
     */
    on(document, 'dragstart', (event) => {
      if (!this.editing) return;
      if (isOverlayEvent(event)) return;
      if (eventAnchor(event)) event.preventDefault();
    });

    /*
     * A paste is measured on the way in, and tidied up on the way out.
     *
     * What arrives from a clipboard is full of U+00A0 — the source page's own hard spaces,
     * plus the ones the browser substitutes wherever a plain space would collapse — and
     * `innerHTML` serialises every one of them as `&nbsp;`. Left alone, copying a sentence
     * from one page into another turns every gap between its words into an entity in the
     * user's source file, which is not what anyone pasting text is asking for.
     *
     * The paste is not intercepted. Cancelling it and re-inserting the clipboard by hand
     * would mean reimplementing what the browser does with a fragment — merging, caret
     * placement, its own undo stack — and getting any of that subtly wrong costs more than
     * the entity does. Instead the text is noted here, before the DOM changes, and compared
     * against afterwards; the difference is the pasted region, and only that region is
     * touched. Everything the author wrote around it, `10&nbsp;km` included, is untouched
     * because it is outside the span that changed.
     */
    on(document, 'paste', (event) => {
      const editing = this.store.value.textEditing;
      if (editing) {
        if (!event.composedPath().includes(editing)) return;
        this.#pastedInto = { el: editing, text: editing.textContent ?? '' };
        return;
      }

      /*
       * A page-level paste is a useful CSS shortcut, but only when the page itself is the
       * destination. Native fields and the overlay's own editors must keep their browser paste
       * semantics. Parsing before opening the modal also means ordinary text pasted on the canvas
       * is left entirely alone.
       */
      if (this.store.value.cssPaste || this.store.value.capturePaste) return;
      if (isNativeInputEvent(event)) return;
      const text = event.clipboardData?.getData('text/plain') ?? '';
      /*
       * A seed on the clipboard is a block copied by the capture extension (or the transfer
       * panel). Claimed before the CSS parse, which would otherwise read the base64 as nothing
       * and leave the paste to the browser. Over the editor's own panels as well as the page, and
       * outside edit mode too: a seed means nothing to the page, and wherever the user pasted it,
       * the import screen is what they were after. Text fields keep their own paste; the transfer
       * panel's field claims block seeds itself.
       */
      if (isSeed(text.trim())) {
        event.preventDefault();
        event.stopPropagation();
        void this.#pasteSeed(text.trim());
        return;
      }
      if (!this.editing || isOverlayEvent(event)) return;
      const parsed = parsePastedCSS(text);
      if (!pastedDeclarationCount(parsed)) return;

      event.preventDefault();
      event.stopPropagation();
      const element = this.store.value.selected;
      this.beginCssPaste({
        context: element ? 'inline' : 'class',
        element,
        preferred: element ? 'inline' : 'class',
      });
      this.updateCssPaste({ draft: text });
    });

    /*
     * The paste has landed by the time an `input` fires, so this is where it gets cleaned.
     *
     * Keyed off the note rather than off `inputType`, because browsers disagree about how
     * many events one paste is: Chrome sends a single `insertFromPaste`, others split the
     * replaced selection into a delete and an insert. Whichever it is, the first `input`
     * after the paste is the one that follows the DOM change, and one pass over the region
     * is all it takes.
     */
    on(document, 'input', (event) => {
      const pending = this.#pastedInto;
      if (!pending) return;
      if (!event.composedPath().includes(pending.el)) return;
      this.#pastedInto = null;
      if (pending.el !== this.store.value.textEditing || !pending.el.isConnected) return;
      restorePlainSpaces(pending.el, pending.text);
    });

    // Remembered as it happens, because the toolbar's link field destroys it when focused.
    on(document, 'selectionchange', () => {
      const el = this.store.value.textEditing;
      if (!el) return;
      const selection = getSelection();
      if (!selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      if (!el.contains(range.commonAncestorContainer)) return;
      this.#textEditRange = range.cloneRange();
    });

    on(document, 'keydown', (event) => {
      const state = this.store.value;
      const insideNativeModal = event.composedPath().some(
        (node) => node instanceof HTMLDialogElement && node.open,
      );
      if (state.cssPaste && event.key === 'Escape' && !insideNativeModal) {
        const valueField = event.composedPath().find(
          (node): node is HTMLElement & { listIsOpen?: boolean } =>
            node instanceof HTMLElement && node.tagName.toLowerCase() === 'heo-value-field',
        );
        // Let an open class suggestion list consume its first Escape. Every other Escape
        // belongs to the CSS-paste modal, including one whose focus has leaked to the page.
        if (!valueField?.listIsOpen) {
          event.preventDefault();
          event.stopPropagation();
          this.cancelCssPaste();
          return;
        }
      }

      /*
       * Whether the editor consumed this keystroke, measured rather than assumed.
       *
       * The keymap says so by calling `preventDefault`, and that is the set the page must
       * not also act on — an arrow that moved the selected element should not additionally
       * advance the page's carousel. Compared before and after because the page may have
       * prevented the default itself, in a capture handler that ran first, and one page
       * handler silencing another would be a bug this feature invented.
       */
      const prevented = event.defaultPrevented;
      // Tab first, and only while editing: it decides *where* the next keystroke
      // will land, which every other binding then depends on.
      if (this.store.value.editing && containTab(event)) {
        this.#claimKey(event, prevented);
        return;
      }
      handleKeyDown(this, event);
      this.#claimKey(event, prevented);
    });

    on(document, 'keyup', (event) => {
      const prevented = event.defaultPrevented;
      handleKeyUp(this, event);
      this.#claimKey(event, prevented);
    });

    const geometry = (): void => this.#bumpGeometry();
    on(window, 'scroll', geometry as (event: Event) => void);
    // Through the preview, which keeps its frame centred and re-reads height queries; at Actual
    // it is the same geometry bump as scrolling.
    on(window, 'resize', () => this.viewport.onWindowResize());

    const beforeUnload = (event: BeforeUnloadEvent): void => {
      if (!this.history.netSize) return;
      event.preventDefault();
      event.returnValue = '';
    };
    listen(window, 'beforeunload', beforeUnload as EventListener);
    this.#listeners.push(() => unlisten(window, 'beforeunload', beforeUnload as EventListener));

    /*
     * And the page stops hearing about interactions the editor owns.
     *
     * Installed here rather than at mount so it is torn down with everything else: the
     * patch itself stays, but the policy is what gives it an opinion, and an unmounted
     * editor has none.
     */
    if (this.options.shieldPageEvents !== false) {
      setShieldPolicy(this.#ownsInteraction);
      this.#listeners.push(() => setShieldPolicy(null));
      // The layer that covers page-targeted events during a gesture the editor owns —
      // an arrow key inside a `contenteditable` being the case that needed it.
      this.#listeners.push(shieldOwnedEvents());
    }
  }

  /**
   * Record that the keymap consumed this keystroke, and stop it there.
   *
   * `preventDefault` is how the keymap says it acted, so comparing before and after is how
   * that is measured — and comparing rather than reading is what stops a page handler that
   * cancelled the default itself from being mistaken for the editor.
   *
   * Then it stops propagating. An arrow that moved the selected element should not also
   * advance the page's carousel, and this is the only layer that can say so: the keystroke
   * targets a page element, so nothing about its path identifies it as the editor's.
   * Because this runs in the capture phase on `document`, stopping here skips every page
   * handler below and every bubble handler above, while leaving the editor's own
   * same-target listeners untouched.
   *
   * Overlay-origin keys are left alone deliberately. They are layer 2's job — stopped on
   * the way *out*, once the control they were aimed at has had them — and stopping one here
   * would take it away from that control.
   */
  #claimKey(event: KeyboardEvent, preventedBefore: boolean): void {
    if (preventedBefore || !event.defaultPrevented) return;
    claimEvent(event);
    if (this.options.shieldPageEvents === false) return;
    if (!isOverlayEvent(event)) event.stopPropagation();
  }

  /**
   * Whether the editor owns the interaction an event belongs to.
   *
   * The second half of the event shield: the first half is geometric — anything that
   * happened inside the overlay is the overlay's — and this is the half that has to reason
   * about state, because the interactions that matter most happen on *page* elements.
   * Typing into a paragraph and dragging an element to reorder it both target the page and
   * never pass through the overlay at all.
   *
   * Deliberately narrow. Edit mode on its own is not ownership: the user still clicks
   * around a page that is still a page, and a wholesale block would break the very site
   * they are editing. What counts is a gesture in flight — a live text edit, a reorder, an
   * open modal — where a second listener acting on the same input can only interfere.
   */
  #ownsInteraction = (_event: Event, family: EventFamily): boolean => {
    /*
     * A modal owns everything, which is what the word means.
     *
     * `modalOpen` already locks page scrolling through CSS for the same reason; this is
     * the other half of it. The user's own example lives here: a wheel over a full-screen
     * dialog is not a request to scroll whatever the page does with wheels.
     */
    if (modalOpen()) return true;

    const state = this.store.value;

    /*
     * A live text edit owns the keys, the caret and the sweep that selects with it.
     *
     * `wheel` is left out on purpose. Scrolling while the caret is somewhere is an
     * ordinary thing to do, and the page moving its own furniture in response is not
     * interference — it is the page working. The keys are the opposite: an arrow inside a
     * paragraph is the caret's, and nothing else's.
     */
    if (state.textEditing) {
      return (
        family === 'keyboard' ||
        family === 'text' ||
        family === 'selection' ||
        family === 'pointer' ||
        family === 'drag'
      );
    }

    /*
     * A reorder in flight owns the pointer, and Escape, which cancels it.
     *
     * The gesture moves the real element as the pointer travels, so the page sees a stream
     * of pointer events over content that is rearranging itself — the worst possible input
     * for a handler that assumes the layout is standing still.
     */
    if (state.drag) {
      return family === 'pointer' || family === 'keyboard' || family === 'drag';
    }

    /*
     * A handle drag owns the same three, for the same reasons and one more.
     *
     * The element's own geometry is changing under the pointer, so any page handler watching for
     * pointer movement is being fed a layout that will not hold still. `keyboard` matters here in
     * its own right: Shift and Alt are part of the gesture — they lock the ratio and move the
     * anchor — so those keystrokes belong to the drag and not to whatever the page binds them to.
     */
    if (state.transform) {
      return family === 'pointer' || family === 'keyboard' || family === 'drag';
    }

    return false;
  };

  /**
   * Watch the page for changes that invalidate what the overlay is showing.
   *
   * A framework re-render can replace the selected node entirely; without this
   * the outline would sit over a detached element. Geometry is also re-measured
   * on any layout-affecting mutation, since scroll and resize alone do not catch
   * an animation or a font finishing loading.
   */
  #observePage(): void {
    const mutation = new MutationObserver((records) => {
      if (!this.editing) return;

      // Ignore anything the overlay itself caused. Without this, a render that
      // writes to the page — even just the host's own style attribute — feeds
      // back into a store update and re-renders, forever. MutationObserver
      // callbacks are microtasks, so such a loop never yields and the tab locks
      // up rather than merely running hot.
      const relevant = records.filter((entry) => !isSelfInflicted(entry));
      if (!relevant.length) return;

      const had = this.store.value.selected;
      this.#pruneSelection();
      const selected = this.store.value.selected;
      if (had && !selected) {
        // Kept from before the selection became a set: when the selection has gone, so do hover
        // and a live edit, and nothing is left to measure. Only when one existed and was lost:
        // with nothing selected to begin with, a page mutation must leave the hover outline
        // alone and still re-measure.
        this.store.patch({ hovered: null, textEditing: null });
        return;
      }
      const touchesSelection =
        selected != null &&
        relevant.some(
          (entry) =>
            entry.target === selected ||
            selected.contains(entry.target) ||
            entry.target.contains(selected),
        );
      if (touchesSelection) this.#bumpRevision();
      this.#bumpGeometry();
    });
    mutation.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
      attributeFilter: ['class', 'style', 'id', 'src', 'href', 'alt', 'hidden'],
    });
    this.#observers.push(mutation);

    if (typeof ResizeObserver !== 'undefined') {
      const resize = new ResizeObserver(() => this.#bumpGeometry());
      resize.observe(document.documentElement);
      this.#observers.push(resize);
      this.#selectionResize = new ResizeObserver(() => this.#bumpGeometry());
      this.#observers.push(this.#selectionResize);
    }
  }

  #selectionResize?: ResizeObserver;

  // Every member, so any one of them reflowing re-measures every outline.
  #observeSelection(members: readonly HTMLElement[]): void {
    if (!this.#selectionResize) return;
    this.#selectionResize.disconnect();
    for (const el of members) this.#selectionResize.observe(el);
  }

  /** Coalesce geometry invalidation to one store write per frame. */
  #bumpGeometry(): void {
    if (this.#geometryFrame) return;
    this.#geometryFrame = requestAnimationFrame(() => {
      this.#geometryFrame = 0;
      this.store.patch({ geometry: this.store.value.geometry + 1 });
    });
  }

  /**
   * Re-measure on every frame of a reflow glide.
   *
   * A structural edit is instant in the DOM but takes the length of a FLIP to
   * land on screen: the moved element is already in its new place, drawn back at
   * its old one under a transform that unwinds over ~190ms. Every piece of chrome
   * is positioned from `getBoundingClientRect`, which reports that transformed
   * box — so one invalidation after the edit measures the *start* of the glide and
   * pins the outline there. During a drag the pointer hid this, because each
   * pointer move re-rendered the layer anyway; on ⇧-arrow nothing else was moving,
   * so the outline stayed behind until an unrelated scroll or mouse twitch
   * happened to refresh it.
   *
   * Following the animations rather than a timer means the loop lasts exactly as
   * long as the motion, ends on the resting position, and stops dead when the page
   * is still. A second move mid-glide joins the loop already running instead of
   * starting a competing one.
   */
  #followReflow(animations: Animation[]): void {
    for (const animation of animations) this.#glides.add(animation);
    if (!this.#glides.size || this.#glideFrame) return;

    const tick = (): void => {
      // Animations are advanced before rAF callbacks run, so anything no longer
      // running has already painted its final frame. Cancelled ones — which is
      // what chaining moves does to the previous glide — report `idle` and drop
      // out here too.
      for (const animation of this.#glides) {
        if (animation.playState !== 'running') this.#glides.delete(animation);
      }
      this.store.patch({ geometry: this.store.value.geometry + 1 });
      this.#glideFrame = this.#glides.size ? requestAnimationFrame(tick) : 0;
    };
    this.#glideFrame = requestAnimationFrame(tick);
  }

  #bumpRevision(): void {
    // A committed change: the stand-in a rule not written yet was previewed in has done its job.
    this.#endNewRulePreview();
    this.store.patch({ revision: this.store.value.revision + 1 });
    this.#bumpGeometry();
  }

  #bumpRegistry(): void {
    this.store.patch({ registry: this.store.value.registry + 1 });
  }
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The `<link>` that loaded a stylesheet, found by the URL it resolved to.
 *
 * Matched on `link.href` rather than the attribute, because that is the property the
 * browser resolved and the same value `sheet.href` reports — comparing the raw
 * attribute would miss `./theme.css` against the absolute URL the sheet carries.
 */
function linkElementFor(href: string): HTMLLinkElement | null {
  for (const link of Array.from(document.querySelectorAll('link[rel~="stylesheet"]'))) {
    if (link instanceof HTMLLinkElement && link.href === href) return link;
  }
  return null;
}

/**
 * How far the pointer has to travel before a press on a positioned element becomes a move.
 *
 * The same four pixels the drag thumb uses, and for the same reason: a deliberate click must
 * never be read as a drag, and a fast drag must never be read as a click. Distance rather than
 * time, because time makes a slow, careful click into a gesture the user did not ask for.
 */
const MOVE_THRESHOLD = 4;

/** How far a handle drag must travel before it is allowed to scroll the page towards an edge. */
const TRANSFORM_SCROLL_TRAVEL = 28;

/** The editing space: a real character in the DOM, and `&nbsp;` once serialised. */
const NBSP = '\u00a0';

/**
 * Turn the browser's editing spaces back into plain ones, where the two mean the same thing.
 *
 * A `contenteditable` region does not hold the characters you typed. Wherever a plain space
 * would collapse to nothing — beside another space, or at the edge of the content — the
 * browser stores U+00A0 instead, because that is the only way HTML can keep the gap on
 * screen. `innerHTML` then serialises U+00A0 as `&nbsp;`, so every one of them that survives
 * the edit is an entity in the user's source file. Pasting a sentence copied from another
 * page is the loudest case: the clipboard carries the source page's own hard spaces, so
 * every gap between its words arrives as one.
 *
 * Two conditions, and both are necessary.
 *
 * **It must render identically.** A lone hard space with real characters either side takes
 * exactly the width a plain space would, so swapping it changes nothing anyone can see. Every
 * other position is load-bearing: in `one<nbsp> two` or `one two<nbsp>` the hard space *is*
 * the second space and the trailing space, and turning those into plain ones would collapse
 * them away. Multiple spaces are something a user is entitled to type, and this must never be
 * what takes them back out. Whitespace-preserving elements are the exception in the other
 * direction — under `pre` a plain space run survives on its own, so there every hard space is
 * interchangeable.
 *
 * **It must be part of what changed.** A hard space an author wrote deliberately, in
 * `10&nbsp;km` or `Mr.&nbsp;Smith`, is indistinguishable from one the browser invented — the
 * only thing separating them is that the author's was already there. So the text is compared
 * against how it started and only the span between the first and last difference is
 * considered. Everything either side keeps exactly what it had.
 *
 * The substitution is one character for one character, which is what makes it safe to run
 * under a live caret: every offset in every text node still means what it meant, so the
 * insertion point does not move and no selection is lost.
 *
 * Unattributed, because writing to a text node goes through a setter `provenance` watches,
 * and an element marked script-rendered for having had its spaces tidied is an element the
 * editor then refuses to trust.
 */
function restorePlainSpaces(el: HTMLElement, before: string): boolean {
  const after = el.textContent ?? '';
  if (!after.includes(NBSP)) return false;

  const span = changedSpan(before, after);
  if (!span) return false;

  return withoutProvenance(() => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const preserving = new Map<Element, boolean>();
    let changed = false;
    let offset = 0;

    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const data = node.nodeValue ?? '';
      // The walker visits text nodes in the order `textContent` concatenates them, so a
      // running count lines the node up with the offsets `changedSpan` reported.
      const start = offset;
      offset += data.length;
      if (!data.includes(NBSP)) continue;

      const parent = node.parentElement;
      const keepsRuns = parent != null && preservesSpaceRuns(parent, preserving);
      let next = '';

      for (let i = 0; i < data.length; i += 1) {
        const character = data[i];
        const at = start + i;
        const swappable =
          character === NBSP &&
          at >= span.start &&
          at < span.end &&
          (keepsRuns || standsForASpace(after, at));
        next += swappable ? ' ' : character;
      }

      if (next === data) continue;
      node.nodeValue = next;
      changed = true;
    }
    return changed;
  });
}

/**
 * Whether a plain space at this offset would render the way the hard space there does.
 *
 * True only for a hard space with a non-space character on each side. Anything else is
 * holding a gap open that a plain space cannot hold: a neighbouring space means this one is
 * the second of a run, and a missing neighbour means it is at the edge of the content, where
 * plain whitespace is dropped.
 *
 * `\s` covers U+00A0 in JavaScript, so a run of hard spaces stops itself — which is the
 * conservative answer and the right one. Rewriting one of a pair would happen to preserve
 * the width, but only until the next pass looked at the other.
 */
function standsForASpace(text: string, at: number): boolean {
  const before = text[at - 1];
  const after = text[at + 1];
  if (before === undefined || after === undefined) return false;
  return !/\s/.test(before) && !/\s/.test(after);
}

/**
 * Whether this element renders a run of plain spaces as a run.
 *
 * Inside one, the hard space has no job to do — `pre` and its relatives keep every space
 * that is written — so all of them can go back to being spaces. Read from the computed
 * style because the mode inherits, and cached per element because a paste into a list of
 * `<code>` spans would otherwise ask the same question of each of them.
 *
 * `pre-line` is deliberately absent: it keeps newlines and collapses spaces, so a run there
 * still needs the hard spaces to survive.
 */
function preservesSpaceRuns(el: Element, cache: Map<Element, boolean>): boolean {
  const known = cache.get(el);
  if (known !== undefined) return known;
  const mode = getComputedStyle(el).whiteSpace;
  const preserved = mode === 'pre' || mode === 'pre-wrap' || mode === 'break-spaces';
  cache.set(el, preserved);
  return preserved;
}

/**
 * The span of `after` that `before` does not account for, or null when nothing was added.
 *
 * A common prefix and a common suffix, which is all that is needed: an edit is a contiguous
 * replacement, so whatever sits between the first and the last difference is what arrived.
 * Cheap enough to run on every paste and every commit, and it needs no diff algorithm to be
 * right about the case it is used for.
 */
function changedSpan(before: string, after: string): { start: number; end: number } | null {
  const shortest = Math.min(before.length, after.length);
  let start = 0;
  while (start < shortest && before[start] === after[start]) start += 1;

  let tail = 0;
  while (
    tail < shortest - start &&
    before[before.length - 1 - tail] === after[after.length - 1 - tail]
  ) {
    tail += 1;
  }

  const end = after.length - tail;
  return end > start ? { start, end } : null;
}

/** Enough of a string to recognise in a sentence, and no more. */
function clip(value: string, limit = 48): string {
  const collapsed = value.replace(/\s+/g, ' ').trim();
  return collapsed.length > limit ? `${collapsed.slice(0, limit - 1)}…` : collapsed;
}

function isOverlayChrome(node: EventTarget): boolean {
  return node instanceof Element && node.tagName.toLowerCase() === 'html-editor-overlay';
}

/**
 * True for the chrome that belongs to an inline text edit rather than sitting beside
 * it.
 *
 * The formatting toolbar operates on the live selection, so pressing Bold cannot be
 * allowed to end the edit it is formatting. Everything else in the overlay is a
 * different place to be working, and pressing there means the text edit is over.
 */
function isTextEditChrome(node: EventTarget): boolean {
  if (!(node instanceof Element)) return false;
  const tag = node.tagName.toLowerCase();
  return tag === 'heo-text-toolbar' || tag === 'heo-break-splitter';
}

/**
 * True when a mutation record describes a change the overlay made to the page.
 *
 * Three sources: the overlay host and its subtree, the stylesheets the token and
 * class editors generate, and the `contenteditable` bookkeeping around inline
 * text editing.
 */
function isSelfInflicted(record: MutationRecord): boolean {
  if (isEditorOwned(record.target)) return true;
  if (record.type === 'attributes') {
    const name = record.attributeName ?? '';
    if (name.startsWith('data-heo-') || name === 'contenteditable') return true;
  }

  if (record.type === 'childList') {
    const touched = [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)];
    return touched.length > 0 && touched.every(isEditorOwned);
  }
  return false;
}

function isEditorOwned(node: Node | null): boolean {
  let current: Node | null = node;
  while (current) {
    if (current instanceof Element) {
      const tag = current.tagName.toLowerCase();
      if (tag === HOST_TAG) return true;
      if (current.hasAttribute(IGNORE_ATTR)) return true;
      if (current.hasAttribute('data-heo-generated')) return true;
      // The throwaway `<style>` the CSS parsing helpers put in the head and take back
      // out. It is in the document for less than a tick and belongs to the editor, so
      // counting it as a page change would invalidate geometry on every keystroke in
      // the CSS panel and on every stylesheet the design system reads.
      if (current.hasAttribute('data-heo-internal')) return true;
    }
    current = current.parentNode;
  }
  return false;
}

function isOverlayEvent(event: Event): boolean {
  return event.composedPath().some(isOverlayChrome);
}

/**
 * The link an event happened inside, if any.
 *
 * Read from the composed path rather than with `closest` on the target, because a click can land
 * on a text node or inside a shadow tree, and the path is the one list that crosses both.
 */
function eventAnchor(event: Event): HTMLAnchorElement | null {
  for (const node of event.composedPath()) {
    if (node instanceof HTMLAnchorElement && node.hasAttribute('href')) return node;
  }
  return null;
}

function parseArray<T>(value: T[] | string): T[] {
  if (typeof value !== 'string') return Array.isArray(value) ? value : [];
  const parsed: unknown = JSON.parse(value);
  return Array.isArray(parsed) ? (parsed as T[]) : [];
}

/**
 * The links the current selection sits in, or failing that the ones matching a URL.
 *
 * `intersectsNode` rather than a string comparison, so a link counts because the selection is
 * in it and not because its href happens to read the same as what was typed. The URL fallback
 * covers the collapsed case, where a link was inserted at a caret and there is no span to test.
 */
function selectedAnchors(el: HTMLElement, url?: string): HTMLAnchorElement[] {
  const anchors = Array.from(el.querySelectorAll('a[href]')).filter(
    (node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement,
  );
  const selection = getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  if (range && !range.collapsed) {
    const touched = anchors.filter((anchor) => range.intersectsNode(anchor));
    if (touched.length) return touched;
  }
  return url === undefined ? [] : anchors.filter((anchor) => anchor.getAttribute('href') === url);
}

/**
 * The links inside `el` that the selection touches, a bare caret included.
 *
 * `intersectsNode` counts a link the range only partly covers, and a collapsed range inside
 * one, which is the point: any part of a link stands for all of it.
 */
function linksInSelection(el: HTMLElement): HTMLAnchorElement[] {
  const selection = getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  if (!range || !el.contains(range.commonAncestorContainer)) return [];
  return Array.from(el.querySelectorAll('a[href]')).filter(
    (node): node is HTMLAnchorElement =>
      node instanceof HTMLAnchorElement && range.intersectsNode(node),
  );
}

/** Replace each link with what it holds, and leave what it held selected. */
function unwrapLinks(anchors: HTMLAnchorElement[]): void {
  let first: Node | null = null;
  let last: Node | null = null;
  for (const anchor of anchors) {
    const parent = anchor.parentNode;
    if (!parent) continue;
    first ??= anchor.firstChild;
    last = anchor.lastChild ?? last;
    while (anchor.firstChild) parent.insertBefore(anchor.firstChild, anchor);
    anchor.remove();
  }
  const selection = getSelection();
  if (!selection || !first?.parentNode || !last?.parentNode) return;
  const range = document.createRange();
  range.setStartBefore(first);
  range.setEndAfter(last);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * What a link's attributes become for `url` and the New tab choice. `null` removes one.
 *
 * Every other attribute the link carries is left as it is, and so are the author's own `rel`
 * tokens: only the new-tab ones are ours to add or take away.
 */
function linkAttributes(anchor: Element, url: string, newTab: boolean): Record<string, string | null> {
  const rel = withRel(anchor.getAttribute('rel'), newTab);
  return { href: url, target: newTab ? '_blank' : null, rel: rel || null };
}

/** `rel` with the new-tab tokens added or removed, leaving the author's own tokens in place. */
function withRel(rel: string | null, newTab: boolean): string {
  const ours = new Set(['noopener', 'noreferrer']);
  const tokens = (rel ?? '').split(/\s+/).filter((token) => token && !ours.has(token.toLowerCase()));
  if (newTab) tokens.push('noopener', 'noreferrer');
  return tokens.join(' ');
}

function escapeAttribute(value: string): string {
  return value.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^\w-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'design'
  );
}

/** Re-exported so consumers importing from the engine keep working. */
export { matchesShortcut };

/**
 * A block name derived from the element, so the dialog opens with something
 * recognisable rather than an empty field.
 */
function suggestBlockName(el: HTMLElement): string {
  const fromClass = Array.from(el.classList).find((name) => !name.startsWith('heo-'));
  const base = fromClass ?? el.id ?? el.tagName.toLowerCase();
  const words = base.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * A collapsed range at a viewport point.
 *
 * Two APIs do this: the standard `caretPositionFromPoint` and the older
 * `caretRangeFromPoint`. Browsers are split, so both are attempted.
 */
function rangeFromPoint(x: number, y: number): Range | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  try {
    const position = doc.caretPositionFromPoint?.(x, y);
    if (position?.offsetNode) {
      const range = document.createRange();
      range.setStart(position.offsetNode, position.offset);
      range.collapse(true);
      return range;
    }
  } catch {
    /* fall through to the legacy API */
  }
  try {
    return doc.caretRangeFromPoint?.(x, y) ?? null;
  } catch {
    return null;
  }
}

/**
 * What an import actually brought in, as a sentence.
 *
 * Named counts rather than a fixed list, because a fixed list is how the old version of this
 * came to omit rules entirely — it said "tokens, classes and blocks" from before rules existed
 * and nobody noticed, so importing a system of forty rules reported three zeroes and no rules.
 * Building the sentence from what arrived means a new kind of thing cannot be silently left out.
 *
 * Zeroes are dropped for the same reason the seed tally drops them: a list of nothings tells the
 * user less than a shorter list of somethings.
 */
function describeImport(result: ImportResult): string {
  const parts: string[] = [];
  const add = (count: number, one: string, many: string): void => {
    if (count) parts.push(`${count} ${count === 1 ? one : many}`);
  };
  add(result.tokens, 'token', 'tokens');
  add(result.classes, 'class', 'classes');
  add(result.rules, 'rule', 'rules');
  add(result.blocks, 'block', 'blocks');
  add(result.aiSets, 'AI provider', 'AI providers');
  add(result.aiKeys, 'API key', 'API keys');
  if (!parts.length) return 'Nothing new in that design system — everything was already here.';
  const listed =
    parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
  /*
   * The credential caveat, only when a provider arrived without one.
   *
   * A seed carries a key only when whoever exported it deliberately said so, which is rare, so
   * the usual case is a provider that is configured and not yet usable. Saying which of the two
   * happened is the difference between a user who adds a key and one who concludes the feature is
   * broken — and, in the other direction, a user who does not realise a credential just arrived on
   * this machine.
   */
  if (result.aiKeys) {
    return `Imported ${listed}. The key is held for this page only — save it in Settings to keep it.`;
  }
  return result.aiSets
    ? `Imported ${listed}. Providers arrive without their API keys, so add one to use them.`
    : `Imported ${listed}.`;
}

/** Elements whose children are a run of text: a block dropped there goes beside them instead. */
const TEXT_FLOW = /^(p|h[1-6]|a|span|em|strong|b|i|u|small|label|button|code|q|cite|figcaption|blockquote|dt|dd)$/;

/**
 * The stand-in a library block's drag moves around the page: as wide as its slot, short, and
 * named for the block, so the gap the neighbours open says what is coming. Never saved: it is in
 * the page only for the length of the gesture, unrecorded.
 */
function blockStandIn(block: LibraryBlock): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('data-heo-block-stand-in', block.id);
  el.textContent = block.name;
  el.style.cssText = [
    'box-sizing: border-box',
    'display: flex',
    'align-items: center',
    'justify-content: center',
    'min-height: 44px',
    'margin: 4px 0',
    'padding: 6px 10px',
    'border: 2px dashed #6366f1',
    'border-radius: 8px',
    'background: rgba(99, 102, 241, 0.08)',
    'color: #4338ca',
    'font: 600 12px/1.3 system-ui, sans-serif',
  ].join('; ');
  return el;
}

/** Where a stand-in sits, as an insert anchor: before the next element, else after the last, else inside. */
function standInAnchor(placeholder: HTMLElement): InsertAnchor | null {
  // The overlay's own host sits at the end of the body, and is not somewhere to insert beside.
  const usable = (el: Element | null): el is HTMLElement => el instanceof HTMLElement && !isOverlayNode(el) && isMutable(el);
  let next = placeholder.nextElementSibling;
  while (next && !usable(next)) next = next.nextElementSibling;
  if (usable(next)) return { reference: next, position: 'before' };
  let previous = placeholder.previousElementSibling;
  while (previous && !usable(previous)) previous = previous.previousElementSibling;
  if (usable(previous)) return { reference: previous, position: 'after' };
  const parent = placeholder.parentElement;
  return parent ? { reference: parent, position: 'lastChild' } : null;
}

/**
 * Whether an HTML file plausibly is the one this page was opened from.
 *
 * Same title, and nearly every element the file declares (by tag and classes) still on the
 * page. Script output only ever adds to the page, so the file's elements are a subset of what
 * is live; a different page fails both tests long before it fails a patch.
 */
function resemblesThisPage(html: string): boolean {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  if (parsed.title.trim() !== document.title.trim()) return false;
  // By tag and by each class on its own, since scripts add classes (a deck marks slides
  // `visible`) and the file's element has to be recognised under them.
  const shapes = new Set<string>();
  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    shapes.add(el.tagName);
    for (const name of Array.from(el.classList)) shapes.add(`${el.tagName}.${name}`);
  }
  const declared = Array.from(parsed.body.querySelectorAll('*')).filter(
    (el) => !['SCRIPT', 'STYLE', 'LINK'].includes(el.tagName),
  );
  if (!declared.length) return document.body.children.length === 0;
  const found = declared.filter(
    (el) =>
      shapes.has(el.tagName) &&
      Array.from(el.classList).every((name) => shapes.has(`${el.tagName}.${name}`)),
  ).length;
  return found / declared.length >= 0.8;
}
