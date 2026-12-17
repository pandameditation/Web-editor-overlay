import { unlistedOrigin, type ElementModel } from '../../../core/cascade.js';
import { mediaLabel } from '../../../core/breakpoints.js';
import { shortLabel } from '../../../core/save-plan.js';

/**
 * Where an undeclared value comes from, as the parts of one sentence: inherited from an ancestor's
 * declaration, written to a rule or the style attribute where only the browser sees it, one of the
 * editor's own sheets, a sheet that cannot be read, or the browser's default. The last only when
 * nothing anywhere declares it: saying "the browser's default" for a value a rule sets was false.
 */
export function undeclaredOrigin(
  element: HTMLElement,
  model: ElementModel,
  property: string,
): { code: string; text: string } {
  const from = model.inheritedFrom(property);
  if (from) {
    const tag = `${from.element.localName}${Array.from(from.element.classList)
      .filter((name) => !name.startsWith('heo-'))
      .map((name) => `.${name}`)
      .join('')}`;
    return { code: tag, text: `inherited from ${tag} (${shortLabel(from.contribution)})` };
  }
  const origin = unlistedOrigin(element, property);
  switch (origin.kind) {
    case 'rule': {
      const where = `${origin.selector}${origin.media ? ` ${mediaLabel(origin.media)}` : ''}`;
      return {
        code: where,
        text: `set by ${where} in ${origin.sheet}, written to the page's CSS without passing through the editor`,
      };
    }
    case 'inline':
      return { code: 'inline', text: "set by the element's style, through a shorthand or a script" };
    case 'editor':
      return { code: origin.selector, text: `set by ${origin.selector} in the editor's own CSS` };
    case 'unreadable':
      return {
        code: origin.sheets.join(', '),
        text: `not from any stylesheet the editor can read; ${origin.sheets.join(', ')} cannot be read, so it may come from there`,
      };
    default:
      return { code: '', text: "the browser's default" };
  }
}

