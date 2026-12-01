/**
 * Unit tests for `src/core/flex.ts`: the `flex` and `flex-flow` shorthands read into parts and
 * written back. The Flex card's editor writes the shorthand from its parts, so a value the author
 * wrote has to read as the parts the browser gives it. Run with:
 *
 *     npm run test:flex
 */
import assert from 'node:assert/strict';
import { composeFlex, composeFlexFlow, parseFlex, parseFlexFlow } from '../src/core/flex.ts';

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
  } catch (error) {
    failures.push(`${name}\n    ${error instanceof Error ? error.message : String(error)}`);
  }
}

test('the keywords expand as the spec says', () => {
  assert.deepEqual(parseFlex('none'), { grow: '0', shrink: '0', basis: 'auto' });
  assert.deepEqual(parseFlex('auto'), { grow: '1', shrink: '1', basis: 'auto' });
  assert.deepEqual(parseFlex('initial'), { grow: '0', shrink: '1', basis: 'auto' });
});

// The one that surprises: flex: 1 is a zero basis, which is why "1" and "auto" share differently.
test('a single number is that grow, shrink 1 and a zero basis', () => {
  assert.deepEqual(parseFlex('1'), { grow: '1', shrink: '1', basis: '0%' });
  assert.deepEqual(parseFlex('2 3'), { grow: '2', shrink: '3', basis: '0%' });
});

test('a basis alone grows and shrinks, and a basis may come first', () => {
  assert.deepEqual(parseFlex('200px'), { grow: '1', shrink: '1', basis: '200px' });
  assert.deepEqual(parseFlex('auto 2'), { grow: '2', shrink: '1', basis: 'auto' });
  assert.deepEqual(parseFlex('0 auto'), { grow: '0', shrink: '1', basis: 'auto' });
});

test('three values, a unitless zero basis and calc() are read', () => {
  assert.deepEqual(parseFlex('1 1 0'), { grow: '1', shrink: '1', basis: '0' });
  assert.deepEqual(parseFlex('0 0 calc(100% - 2px)'), { grow: '0', shrink: '0', basis: 'calc(100% - 2px)' });
});

test('what cannot be taken apart is left to the caller', () => {
  assert.equal(parseFlex('var(--grow)'), null);
  assert.equal(parseFlex('inherit'), null);
  assert.equal(parseFlex('1 2 3 4'), null);
  assert.equal(parseFlex('10px 20px'), null);
});

test('composing uses a keyword only where it says exactly the parts', () => {
  assert.equal(composeFlex({ grow: '0', shrink: '0', basis: 'auto' }), 'none');
  assert.equal(composeFlex({ grow: '1', shrink: '1', basis: 'auto' }), 'auto');
  assert.equal(composeFlex({ grow: '1', shrink: '1', basis: '0' }), '1 1 0');
  assert.equal(composeFlex({ grow: '0', shrink: '1', basis: 'auto' }), '0 1 auto');
  // A part left empty is its initial value, never an invalid two-token value.
  assert.equal(composeFlex({ grow: '2', shrink: '', basis: '' }), '2 1 auto');
});

test('every composed value reads back as its parts', () => {
  for (const parts of [
    { grow: '0', shrink: '0', basis: 'auto' },
    { grow: '3', shrink: '0', basis: '120px' },
    { grow: '1', shrink: '1', basis: '0' },
  ]) assert.deepEqual(parseFlex(composeFlex(parts)), parts);
});

test('flex-flow reads either part in either order', () => {
  assert.deepEqual(parseFlexFlow('column wrap'), { direction: 'column', wrap: 'wrap' });
  assert.deepEqual(parseFlexFlow('wrap-reverse row'), { direction: 'row', wrap: 'wrap-reverse' });
  assert.deepEqual(parseFlexFlow('wrap'), { direction: '', wrap: 'wrap' });
  assert.equal(parseFlexFlow('sideways'), null);
  assert.equal(parseFlexFlow('var(--flow)'), null);
});

test('flex-flow composes only the parts it is given', () => {
  assert.equal(composeFlexFlow({ direction: 'column', wrap: '' }), 'column');
  assert.equal(composeFlexFlow({ direction: '', wrap: 'wrap' }), 'wrap');
  assert.equal(composeFlexFlow({ direction: 'row', wrap: 'nowrap' }), 'row nowrap');
  assert.equal(composeFlexFlow({ direction: '', wrap: '' }), '');
});

if (failures.length) {
  console.error(`flex: ${failures.length} failed, ${passed} passed\n\n${failures.join('\n\n')}`);
  process.exit(1);
}
console.log(`flex: ${passed} passed`);
