import { css, html, svg, unsafeCSS, type CSSResult, type TemplateResult } from 'lit';
import type { TokenGroup } from '../../../core/types.js';

/**
 * The pictures that name a section: one small drawing per Styles card and per Tokens section, in
 * its hue, each with a move of its own while its head is hovered (Layout's tiles re-stack,
 * Spacing's padding grows, Size's corners pull out, Shadow's card lifts, Motion's ball plays).
 *
 * Two places draw them. A Styles card's tile shows its picture full size on the card's hued well.
 * A section head (Styles › Applied, every Tokens section, an open card) shows it small, in a quiet
 * sunken tile beside the section's name: the picture and the word say which section it is, so the
 * heads need neither a small glyph nor a tinted background. The small glyphs these replaced read as
 * a second, smaller name for the same thing, and the tints turned a page of sections into a page of
 * colour.
 *
 * Drawn the same whether the card is set or not: the tile is recognised by its picture, and its
 * set or empty state is said by the card itself (heo-section's empty look).
 *
 * Slotted into heo-section's art slot, or drawn straight into a panel's own head (Applied), so they
 * are styled here, in the panel, where they render; the hue comes from the --h set on the section.
 */

/** Shadow & effects' floor: light, so a shadow can be seen on it in either theme. */
export const SHADOW_FLOOR = 'radial-gradient(120% 130% at 30% 0%, oklch(92% 0.035 70), oklch(76% 0.06 70))';

/** The cursor Interaction's picture moves onto its button, and the one pointing at "this element". */
const POINTER = svg`<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l7 17 2.5-7.4L21 10z" fill="currentColor" stroke="oklch(0% 0 0 / 45%)" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

/** Where a picture goes: a card's art slot, or a head drawn by the panel itself. */
export interface ArtOptions {
  /** In heo-section's art slot (the default), or loose in the panel's own markup. */
  slot?: boolean;
}

/** A picture's outer span: in the art slot or not, with its drawing class. */
function pic(kind: string, body: TemplateResult | readonly TemplateResult[] | string, options: ArtOptions): TemplateResult {
  return options.slot === false
    ? html`<span class="pic ${kind}" aria-hidden="true">${body}</span>`
    : html`<span slot="art" class="pic ${kind}" aria-hidden="true">${body}</span>`;
}

/** Two of the same picture: spacing is spacing, in Styles and in Tokens. */
const SPACING = html`<i></i>`;
const TEXT = html`<b>Aa</b><span><i></i><i></i><i></i></span>`;
const BRACES = '{ … }';

/** A card's picture, by card id; Other's braces for an id with none of its own. */
export function cardArt(id: string, options: ArtOptions = {}): TemplateResult {
  switch (id) {
    case 'layout':
      // Masonry, like the small layout glyph: three columns of uneven tiles that re-stack. The
      // bars it replaced read as a chart.
      return pic('p-layout', html`<span><i></i><i></i></span><span><i></i><i></i></span><span><i></i><i></i></span>`, options);
    case 'flex':
      return pic('p-flex', html`<i></i><i></i><i></i>`, options);
    case 'grid':
      return pic('p-grid', html`<i></i><i></i><i></i><i></i>`, options);
    case 'spacing':
      return pic('p-spacing', SPACING, options);
    case 'size':
      /*
       * Its small glyph (two corner arrows) drawn large: a box between two corners that pull out.
       * The eight resize handles it replaced read as "selected", which every element on the page
       * already is when this panel shows it.
       */
      return pic('p-size', svg`<svg width="56" height="38" viewBox="0 0 56 38">
        <rect class="bx" x="16" y="11" width="24" height="16" rx="2.5"/>
        <path class="ar ne" d="M44 8 53 1M47 1h6v6"/><path class="ar sw" d="M12 30 3 37M3 31v6h6"/></svg>`, options);
    case 'typography':
      return pic('p-text', TEXT, options);
    case 'surface':
      return pic('p-bg', '', options);
    case 'border':
      return pic('p-border', '', options);
    case 'effects':
      return pic('p-fx', html`<i></i>`, options);
    case 'motion':
      return pic('p-motion', html`<em></em><i></i>`, options);
    case 'interaction':
      return pic('p-int', html`<b>Hover</b>${POINTER}`, options);
    case 'child':
      /*
       * A family tree: the parent above, its children on one branch, the element the solid one.
       * Says "a child of" without a frame: the dashed frame it replaced read as Spacing's or
       * Border's picture at head size.
       */
      return pic('p-parent', svg`<svg width="56" height="38" viewBox="0 0 56 38">
        <rect class="up" x="19" y="1" width="18" height="10" rx="2.5"/>
        <path class="ln" d="M28 11v5M9 16h38M9 16v5M28 16v5M47 16v5"/>
        <rect class="sib" x="2" y="22" width="14" height="13" rx="2.5"/><rect class="me" x="21" y="22" width="14" height="13" rx="2.5"/><rect class="sib" x="40" y="22" width="14" height="13" rx="2.5"/></svg>`, options);
    case 'content':
      return pic('p-content', '“New”', options);
    default:
      return pic('p-other', BRACES, options);
  }
}

/** The Tokens panel's sections that are not a token group. */
export type TokensSection = 'component' | 'text-styles' | 'fonts' | 'keyframes' | 'classes' | 'rules' | 'transfer';

/** Each Tokens section's hue: a token group shares its Styles card's where there is one. */
export const TOKENS_HUE: Record<TokenGroup | TokensSection, number> = {
  component: 265,
  color: 330,
  space: 160,
  size: 200,
  radius: 30,
  shadow: 70,
  font: 285,
  border: 30,
  motion: 305,
  other: 240,
  'text-styles': 285,
  fonts: 285,
  // Motion's hue: what plays is defined here and timed in the Styles panel's Motion card.
  keyframes: 305,
  classes: 228,
  rules: 240,
  transfer: 200,
};

/** A Tokens section's picture: a token group by what its tokens are, or the section's own. */
export function tokensArt(id: TokenGroup | TokensSection, options: ArtOptions = {}): TemplateResult {
  switch (id) {
    case 'component':
      // The element: a dashed box, the pointer on it.
      return pic('p-el', POINTER, options);
    case 'color':
      return pic('p-color', html`<i></i><i></i><i></i>`, options);
    case 'space':
      return pic('p-spacing', SPACING, options);
    case 'size':
      return cardArt('size', options);
    case 'radius':
      return pic('p-radius', '', options);
    case 'shadow':
      return pic('p-fx', html`<i></i>`, options);
    case 'font':
      // A type scale: three sizes of one letter.
      return pic('p-font', html`<b>A</b><b>A</b><b>A</b>`, options);
    case 'border':
      return pic('p-border', '', options);
    case 'motion':
    case 'keyframes':
      return pic('p-motion', html`<em></em><i></i>`, options);
    case 'text-styles':
      return pic('p-text', TEXT, options);
    case 'fonts':
      return pic('p-fonts', 'Ag', options);
    case 'classes':
      return pic('p-cls', '.cls', options);
    case 'rules':
      return pic('p-rules', html`{<span><i></i><i></i></span>}`, options);
    case 'transfer':
      // A tray, a page leaving it and one coming in: what Share & import carries.
      return pic('p-share', svg`<svg width="44" height="34" viewBox="0 0 44 34">
        <path class="tray" d="M3 20v8a3 3 0 0 0 3 3h32a3 3 0 0 0 3-3v-8"/>
        <path class="ar up" d="M15 22V5M9 10l6-6 6 6"/><path class="ar dn" d="M29 4v17M23 16l6 6 6-6"/></svg>`, options);
    default:
      return pic('p-other', BRACES, options);
  }
}

/**
 * While a picture moves: its head hovered or focused. A section marks itself `hot` while its head
 * or tile is (the head is in its shadow, out of reach of a selector here); a head the panel draws
 * itself is the phead class. Not the whole open section: a picture moving at the top of a long
 * section while its rows were being edited pulled the eye off them.
 */
const HOT = unsafeCSS(':is(heo-section[hot], .phead:hover, .phead:focus-visible)');

const MOVE = css`0.35s var(--heo-ease)`;

export const cardArtStyles: CSSResult = css`
  .pic {
    --ink: oklch(var(--heo-card-ink) var(--h, 265));
    position: relative;
    display: block;
    color: var(--ink);
    /* One line, always: "{ … }" wrapped onto two in the open card's 56px thumb, which scales the
       picture after laying it out at full size. */
    white-space: nowrap;
  }
  .pic i,
  .pic b,
  .pic em {
    display: block;
    font-style: normal;
  }
  .pic svg {
    display: block;
    overflow: visible;
  }
  .pic svg * {
    transition: transform ${MOVE}, opacity ${MOVE};
    transform-box: fill-box;
    transform-origin: center;
  }

  /* Layout: masonry, three columns of uneven tiles that re-stack. */
  .p-layout {
    display: flex;
    gap: 4px;
    height: 38px;
  }
  .p-layout > span {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 13px;
  }
  .p-layout i {
    flex: 1 1 0;
    border-radius: 3px;
    background: var(--ink);
    transition: flex-grow 0.4s var(--heo-ease);
  }
  .p-layout > span:nth-child(2) i { opacity: 0.8; }
  .p-layout > span:nth-child(3) i { opacity: 0.6; }
  .p-layout > span:nth-child(1) i:nth-child(1) { flex-grow: 3; }
  .p-layout > span:nth-child(1) i:nth-child(2) { flex-grow: 1.4; }
  .p-layout > span:nth-child(2) i:nth-child(1) { flex-grow: 1.2; }
  .p-layout > span:nth-child(2) i:nth-child(2) { flex-grow: 2.6; }
  .p-layout > span:nth-child(3) i:nth-child(1) { flex-grow: 2.2; }
  .p-layout > span:nth-child(3) i:nth-child(2) { flex-grow: 1.6; }
  ${HOT} .p-layout > span:nth-child(1) i:nth-child(1) { flex-grow: 1.3; }
  ${HOT} .p-layout > span:nth-child(1) i:nth-child(2) { flex-grow: 2.8; }
  ${HOT} .p-layout > span:nth-child(2) i:nth-child(1) { flex-grow: 2.8; }
  ${HOT} .p-layout > span:nth-child(2) i:nth-child(2) { flex-grow: 1.1; }
  ${HOT} .p-layout > span:nth-child(3) i:nth-child(1) { flex-grow: 1.2; }
  ${HOT} .p-layout > span:nth-child(3) i:nth-child(2) { flex-grow: 2.6; }

  /* Flex: a row whose gap opens. Grid: four cells whose tracks change. */
  .p-flex {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px;
    border-radius: 6px;
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--ink) 45%, transparent);
    transition: gap ${MOVE};
  }
  .p-flex i { width: 13px; height: 18px; border-radius: 3px; background: var(--ink); }
  .p-flex i:nth-child(2) { height: 24px; opacity: 0.8; }
  .p-flex i:nth-child(3) { opacity: 0.6; }
  ${HOT} .p-flex { gap: 11px; }
  .p-grid {
    display: grid;
    grid-template-columns: 18px 26px;
    grid-template-rows: 12px 12px;
    gap: 4px;
    transition: grid-template-columns ${MOVE};
  }
  .p-grid i { border-radius: 3px; background: var(--ink); }
  .p-grid i:nth-child(2), .p-grid i:nth-child(3) { opacity: 0.65; }
  ${HOT} .p-grid { grid-template-columns: 28px 16px; }

  /* Spacing: a box whose padding grows. */
  .p-spacing {
    padding: 8px 12px;
    border: 1px dashed var(--ink);
    border-radius: 5px;
    background: color-mix(in oklab, var(--ink) 12%, transparent);
    transition: padding ${MOVE};
  }
  .p-spacing i { width: 32px; height: 16px; border-radius: 3px; background: var(--ink); }
  ${HOT} .p-spacing { padding: 13px 19px; }

  /* Size: the expand glyph drawn large. The box grows, the two corners pull out. */
  .p-size .bx {
    fill: color-mix(in oklab, var(--ink) 22%, transparent);
    stroke: var(--ink);
    stroke-width: 1.6;
  }
  .p-size .ar {
    fill: none;
    stroke: var(--ink);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  ${HOT} .p-size .bx { transform: scale(1.22, 1.3); }
  ${HOT} .p-size .ne { transform: translate(3px, -3px); }
  ${HOT} .p-size .sw { transform: translate(-3px, 3px); }

  /* Text style: a specimen that leans in, and its lines re-set. */
  .p-text { display: flex; align-items: center; gap: 8px; }
  .p-text b {
    font: 700 30px/1 Georgia, 'Times New Roman', serif;
    transition: transform ${MOVE}, letter-spacing ${MOVE};
  }
  .p-text span { display: grid; gap: 4px; }
  .p-text i { width: 30px; height: 3px; border-radius: 2px; background: color-mix(in oklab, var(--ink) 75%, transparent); transition: width ${MOVE}; }
  .p-text i:nth-child(2) { width: 22px; }
  .p-text i:nth-child(3) { width: 26px; }
  ${HOT} .p-text b { transform: scale(1.1) rotate(-4deg); letter-spacing: 0.04em; }
  ${HOT} .p-text i:nth-child(1) { width: 20px; }
  ${HOT} .p-text i:nth-child(2) { width: 32px; }

  /* Background: a gradient that drifts. */
  .p-bg {
    width: 62px;
    height: 40px;
    border-radius: 7px;
    background: linear-gradient(135deg, oklch(75% 0.17 var(--h, 265)), oklch(70% 0.15 calc(var(--h, 265) + 70)), oklch(75% 0.17 var(--h, 265))) 0 0 / 220% 220%;
    box-shadow: 0 0 0 3px oklch(100% 0 0 / 12%);
    transition: background-position 0.6s var(--heo-ease);
  }
  ${HOT} .p-bg { background-position: 100% 100%; }

  /* Border: a frame whose corners round, its outline stepping out. */
  .p-border {
    width: 54px;
    height: 36px;
    border: 3px solid var(--ink);
    border-radius: 10px;
    outline: 1px dashed color-mix(in oklab, var(--ink) 50%, transparent);
    outline-offset: 4px;
    transition: border-radius 0.4s var(--heo-ease), outline-offset 0.4s var(--heo-ease);
  }
  ${HOT} .p-border { border-radius: 18px; outline-offset: 7px; }

  /* Shadow & effects: a white card on a light floor, lifting, its shadow spreading under it. */
  .p-fx { width: 46px; height: 28px; }
  .p-fx i {
    width: 100%;
    height: 100%;
    border-radius: 6px;
    background: #fff;
    transform: translateY(-2px);
    box-shadow:
      0 10px 14px -6px oklch(25% 0.08 70 / 75%),
      0 3px 5px -2px oklch(25% 0.08 70 / 45%);
    transition: transform ${MOVE}, box-shadow ${MOVE};
  }
  .p-fx::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -9px;
    width: 40px;
    height: 6px;
    margin-left: -20px;
    border-radius: 50%;
    background: oklch(25% 0.08 70 / 35%);
    filter: blur(3px);
    transition: transform ${MOVE}, opacity ${MOVE};
  }
  ${HOT} .p-fx i {
    transform: translateY(-8px);
    box-shadow:
      0 20px 22px -8px oklch(25% 0.08 70 / 80%),
      0 6px 8px -4px oklch(25% 0.08 70 / 45%);
  }
  ${HOT} .p-fx::after { transform: scale(1.3); opacity: 0.6; }

  /*
   * Motion: a ball that plays three round trips when a card's tile is drawn, and while hovered;
   * never on its own for ever, which pulled the eye from whatever was being edited. In a head it
   * plays only while hovered: a list of heads is drawn on every selection.
   */
  .p-motion { width: 74px; height: 20px; }
  .p-motion::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 2px;
    margin-top: -1px;
    border-radius: 2px;
    background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--ink) 50%, transparent));
  }
  .p-motion i,
  .p-motion em {
    position: absolute;
    top: 2px;
    left: 0;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--ink);
    animation: heo-art-slide 0.8s cubic-bezier(0.5, 0, 0.2, 1) 6 alternate;
  }
  .p-motion em {
    opacity: 0;
    filter: blur(2px);
    animation:
      heo-art-slide 0.8s cubic-bezier(0.5, 0, 0.2, 1) 60ms 6 alternate,
      heo-art-ghost 0.8s 60ms 6 alternate;
  }
  :is(.phead, heo-section[pictured], heo-section[card][open]) .p-motion :is(i, em) {
    animation: none;
  }
  ${HOT} .p-motion i {
    animation: heo-art-play 0.8s cubic-bezier(0.5, 0, 0.2, 1) infinite alternate;
  }
  ${HOT} .p-motion em {
    animation:
      heo-art-play 0.8s cubic-bezier(0.5, 0, 0.2, 1) 60ms infinite alternate,
      heo-art-ghost 0.8s 60ms infinite alternate;
  }
  @keyframes heo-art-slide { to { left: 58px; } }
  @keyframes heo-art-play { to { left: 58px; } }
  @keyframes heo-art-ghost { 0%, 100% { opacity: 0; } 50% { opacity: 0.45; } }

  /* Interaction: the pointer moves onto a button, which presses. */
  .p-int b {
    padding: 6px 12px;
    border-radius: 6px;
    background: var(--ink);
    color: oklch(var(--heo-card-count-ink) var(--h, 265));
    font: 700 10.5px/1.2 var(--heo-font);
    transition: transform 0.15s 0.25s, filter 0.15s 0.25s;
  }
  .p-int svg {
    position: absolute;
    left: calc(100% + 2px);
    top: 14px;
    color: #fff;
    filter: drop-shadow(0 1px 1px oklch(0% 0 0 / 50%));
    transition: transform ${MOVE};
  }
  ${HOT} .p-int svg { transform: translate(-22px, -8px); }
  ${HOT} .p-int b { transform: scale(0.93); filter: brightness(1.12); }

  /* In its parent: a family tree, the element the solid child, rising toward its parent. */
  .p-parent .sib { fill: color-mix(in oklab, var(--ink) 35%, transparent); }
  .p-parent .me { fill: var(--ink); }
  .p-parent .up { fill: color-mix(in oklab, var(--ink) 55%, transparent); }
  .p-parent .ln {
    fill: none;
    stroke: color-mix(in oklab, var(--ink) 55%, transparent);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  ${HOT} .p-parent .me { transform: translateY(-3px) scale(1.12); }
  ${HOT} .p-parent .up { transform: scale(1.12); }

  /* Content and Other: a word and a pair of braces. */
  .p-content {
    padding: 3px 8px;
    border: 1px dashed var(--ink);
    border-radius: 4px;
    font: 600 11px var(--heo-mono);
    transition: letter-spacing ${MOVE};
  }
  .p-other { font: 700 20px var(--heo-mono); transition: letter-spacing ${MOVE}; }
  ${HOT} .p-content { letter-spacing: 0.08em; }
  ${HOT} .p-other { letter-spacing: 0.18em; }

  /* Tokens' own pictures. The element: a dashed box, a pointer moving onto it. */
  .p-el {
    width: 40px;
    height: 26px;
    border: 1.5px dashed var(--ink);
    border-radius: 4px;
    background: color-mix(in oklab, var(--ink) 12%, transparent);
  }
  .p-el svg {
    position: absolute;
    right: -9px;
    bottom: -9px;
    color: var(--ink);
    transition: transform ${MOVE};
  }
  ${HOT} .p-el svg { transform: translate(-6px, -5px); }

  /* Color: three swatches that fan out. */
  .p-color { display: flex; }
  .p-color i {
    width: 22px;
    height: 22px;
    margin-left: -8px;
    border-radius: 50%;
    background: var(--ink);
    box-shadow: 0 0 0 2px var(--heo-sunken);
    transition: margin ${MOVE};
  }
  .p-color i:first-child { margin-left: 0; }
  .p-color i:nth-child(2) { background: oklch(var(--heo-card-ink) calc(var(--h, 265) + 60)); }
  .p-color i:nth-child(3) { background: oklch(var(--heo-card-ink) calc(var(--h, 265) + 150)); }
  ${HOT} .p-color i { margin-left: -2px; }
  ${HOT} .p-color i:first-child { margin-left: 0; }

  /* Radius: a corner that rounds. */
  .p-radius {
    width: 34px;
    height: 28px;
    border-top: 4px solid var(--ink);
    border-left: 4px solid var(--ink);
    border-top-left-radius: 10px;
    transition: border-top-left-radius 0.4s var(--heo-ease);
  }
  ${HOT} .p-radius { border-top-left-radius: 24px; }

  /* Typography: a scale of one letter, its steps trading places. */
  .p-font {
    display: flex;
    align-items: baseline;
    gap: 2px;
    font: 700 12px/1 var(--heo-font);
  }
  .p-font b { transition: transform ${MOVE}; transform-origin: bottom; }
  .p-font b:nth-child(2) { font-size: 19px; opacity: 0.8; }
  .p-font b:nth-child(3) { font-size: 28px; opacity: 0.6; }
  ${HOT} .p-font b:nth-child(1) { transform: scale(1.3); }
  ${HOT} .p-font b:nth-child(3) { transform: scale(0.85); }

  /* Fonts, Classes, CSS rules: a specimen, a class name, a rule's braces. */
  .p-fonts {
    font: italic 700 30px/1 Georgia, 'Times New Roman', serif;
    transition: letter-spacing ${MOVE};
  }
  ${HOT} .p-fonts { letter-spacing: 0.08em; }
  .p-cls {
    padding: 3px 9px;
    border: 1.5px solid var(--ink);
    border-radius: 999px;
    font: 700 12px var(--heo-mono);
    transition: padding ${MOVE};
  }
  ${HOT} .p-cls { padding: 3px 14px; }
  .p-rules {
    display: flex;
    align-items: center;
    gap: 4px;
    font: 700 22px/1 var(--heo-mono);
  }
  .p-rules span { display: grid; gap: 4px; }
  .p-rules i {
    width: 18px;
    height: 3px;
    border-radius: 2px;
    background: color-mix(in oklab, var(--ink) 70%, transparent);
    transition: width ${MOVE};
  }
  .p-rules i:nth-child(2) { width: 12px; }
  ${HOT} .p-rules i:nth-child(1) { width: 10px; }
  ${HOT} .p-rules i:nth-child(2) { width: 18px; }

  /* Share & import: a tray, one arrow leaving it and one coming in. */
  .p-share .tray,
  .p-share .ar {
    fill: none;
    stroke: var(--ink);
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .p-share .tray { stroke: color-mix(in oklab, var(--ink) 60%, transparent); }
  ${HOT} .p-share .up { transform: translateY(-3px); }
  ${HOT} .p-share .dn { transform: translateY(3px); }

  /*
   * In a head's tile: the drawing alone, in its hue. Shadow's white card and floor are for a card's
   * light well; on the sunken tile the card is drawn in its hue, its shadow too.
   */
  :is(.phead, heo-section[pictured]) .p-fx i {
    background: var(--ink);
    box-shadow: none;
  }
  :is(.phead, heo-section[pictured]) .p-fx::after {
    background: color-mix(in oklab, var(--ink) 55%, transparent);
  }
  :is(.phead, heo-section[pictured]) .p-int svg { color: var(--heo-text); }
  :is(.phead, heo-section[pictured]) .p-bg { box-shadow: none; }

  /* Less motion asked for: still pictures. The overlay's own rule shortens animations to 1ms,
     which would make the hovered ball flicker rather than stop. */
  @media (prefers-reduced-motion: reduce) {
    .pic,
    .pic *,
    .pic::before,
    .pic::after {
      animation: none !important;
      transition: none !important;
    }
  }
`;

