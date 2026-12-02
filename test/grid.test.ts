/**
 * Unit tests for `src/core/grid.ts`: track lists, an item's placement and the pair shorthands, read
 * for the Grid card's editor and written back. Run with:
 *
 *     npm run test:grid
 */
import assert from 'node:assert/strict';
import {
  composePair,
  composePlacement,
  composeTracks,
  parsePlacement,
  parseTracks,
  splitGridLine,
} from '../src/core/grid.ts';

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

test('a count of tracks is read from a repeat or a list', () => {
  assert.deepEqual(parseTracks('repeat(3, 1fr)'), { mode: 'list', tracks: ['1fr', '1fr', '1fr'] });
  assert.deepEqual(parseTracks('200px 1fr minmax(0, 2fr)'), { mode: 'list', tracks: ['200px', '1fr', 'minmax(0, 2fr)'] });
  assert.deepEqual(parseTracks('repeat(2, 1fr 2fr)'), { mode: 'list', tracks: ['1fr', '2fr', '1fr', '2fr'] });
  assert.deepEqual(parseTracks('none'), { mode: 'list', tracks: [] });
  assert.deepEqual(parseTracks(''), { mode: 'list', tracks: [] });
});

test('"as many as fit" is its own mode', () => {
  assert.deepEqual(parseTracks('repeat(auto-fit, minmax(200px, 1fr))'), { mode: 'fit', fill: 'auto-fit', min: '200px', max: '1fr' });
  assert.deepEqual(parseTracks('repeat(auto-fill, minmax(12rem, 1fr))'), { mode: 'fit', fill: 'auto-fill', min: '12rem', max: '1fr' });
});

// Rewriting these from a count would drop the names the page's items are placed by.
test('line names, subgrid and variables are kept as written', () => {
  for (const text of ['[full] 1fr [content] 2fr', 'subgrid', 'var(--cols)', 'repeat(auto-fit, 100px)']) {
    assert.deepEqual(parseTracks(text), { mode: 'raw', text });
  }
});

test('tracks compose as a repeat when they are all one size', () => {
  assert.equal(composeTracks({ mode: 'list', tracks: ['1fr', '1fr', '1fr'] }), 'repeat(3, 1fr)');
  assert.equal(composeTracks({ mode: 'list', tracks: ['200px', '1fr'] }), '200px 1fr');
  assert.equal(composeTracks({ mode: 'list', tracks: ['1fr'] }), '1fr');
  assert.equal(composeTracks({ mode: 'list', tracks: [] }), '');
  assert.equal(composeTracks({ mode: 'fit', fill: 'auto-fit', min: '180px', max: '' }), 'repeat(auto-fit, minmax(180px, 1fr))');
});

test('grid-column splits into its lines as the browser expands it', () => {
  assert.deepEqual(splitGridLine('2 / span 3'), { start: '2', end: 'span 3' });
  assert.deepEqual(splitGridLine('span 2'), { start: 'span 2', end: 'auto' });
  assert.deepEqual(splitGridLine('3'), { start: '3', end: 'auto' });
  assert.deepEqual(splitGridLine('header'), { start: 'header', end: 'header' });
});

test('a placement is a start line and a span', () => {
  assert.deepEqual(parsePlacement('2', 'span 3'), { start: 2, span: 3, full: false });
  assert.deepEqual(parsePlacement('2', '5'), { start: 2, span: 3, full: false });
  assert.deepEqual(parsePlacement('span 2', 'auto'), { start: null, span: 2, full: false });
  assert.deepEqual(parsePlacement('auto', 'auto'), { start: null, span: 1, full: false });
  assert.deepEqual(parsePlacement('1', '-1'), { start: 1, span: 1, full: true });
  assert.equal(parsePlacement('header', 'header'), null);
  assert.equal(parsePlacement('3', '2'), null);
});

test('a placement composes to the shortest value that says it', () => {
  assert.equal(composePlacement({ start: 2, span: 3, full: false }), '2 / span 3');
  assert.equal(composePlacement({ start: 2, span: 1, full: false }), '2');
  assert.equal(composePlacement({ start: null, span: 2, full: false }), 'span 2');
  assert.equal(composePlacement({ start: null, span: 1, full: false }), '');
  assert.equal(composePlacement({ start: 1, span: 1, full: true }), '1 / -1');
});

test('a pair is one value when both say the same', () => {
  assert.equal(composePair('12px', '12px'), '12px');
  assert.equal(composePair('12px', '24px'), '12px 24px');
  assert.equal(composePair('center', ''), 'center');
  assert.equal(composePair('', ''), '');
});

if (failures.length) {
  console.error(`grid: ${failures.length} failed, ${passed} passed\n\n${failures.join('\n\n')}`);
  process.exit(1);
}
console.log(`grid: ${passed} passed`);
