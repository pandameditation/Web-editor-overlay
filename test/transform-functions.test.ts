/**
 * Unit tests for `src/core/transform-functions.ts`: reading and writing `transform` as a list of
 * functions, for the transform editor. Run with:
 *
 *     npm run test:transformfns
 */
import assert from 'node:assert/strict';
import {
  angleIn,
  degreesOf,
  depthAdvice,
  editPart,
  formatTransform,
  functionName,
  inUnit,
  neutralPart,
  originPoint,
  parseTransform,
  shownAxes,
  transformPreview,
} from '../src/core/transform-functions.ts';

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

test('a transform reads as its functions, in order, and writes back exactly as written', () => {
  const value = 'translate(-50%, -50%) rotate(-8deg) scale(1.02) skewX(-10deg) perspective(800px) rotateY(0.1turn)';
  const parts = parseTransform(value);
  assert.deepEqual(parts.map((one) => one.fn), ['translate', 'rotate', 'scale', 'skew', 'perspective', 'rotate']);
  assert.deepEqual(parts.map((one) => one.axis), ['xy', 'z', 'xy', 'x', 'z', 'y']);
  assert.equal(formatTransform(parts), value);
});

test('none and empty are no functions; written back, nothing is none', () => {
  assert.deepEqual(parseTransform('none'), []);
  assert.deepEqual(parseTransform(' '), []);
  assert.equal(formatTransform([]), 'none');
});

test('amounts keep their units; a bare zero is a zero length or angle', () => {
  const [t, r, s, k] = parseTransform('translateY(-4px) rotate(0) scale(110%) skew(5deg)');
  assert.deepEqual(t.y, { value: -4, unit: 'px' });
  assert.deepEqual(r.x, { value: 0, unit: 'deg' });
  // A percentage scale is its factor, remembered as a percentage.
  assert.deepEqual(s.x, { value: 1.1, unit: '%' });
  assert.equal(s.linked, true);
  // skew(x) alone is skew(x, 0).
  assert.deepEqual(k.y, { value: 0, unit: 'deg' });
});

test('what it cannot model is kept, as written, in place', () => {
  const parts = parseTransform('matrix(1, 0.2, 0, 1, 0, 0) translateX(12px) rotate3d(1, 1, 0, 45deg) translate(calc(1px + 2px)) var(--lift) rotate(45)');
  assert.deepEqual(parts.map((one) => one.fn), [null, 'translate', null, null, null, null]);
  assert.equal(formatTransform(parts), 'matrix(1, 0.2, 0, 1, 0, 0) translateX(12px) rotate3d(1, 1, 0, 45deg) translate(calc(1px + 2px)) var(--lift) rotate(45)');
  // And an edit leaves an opaque part alone.
  assert.equal(editPart(parts[0], { axis: 'x' }).text, 'matrix(1, 0.2, 0, 1, 0, 0)');
});

test('the axis decides the function written', () => {
  const [t] = parseTransform('translate(10px, -4px)');
  assert.equal(editPart(t, { axis: 'x' }).text, 'translateX(10px)');
  assert.equal(editPart(t, { axis: 'y' }).text, 'translateY(-4px)');
  assert.equal(editPart(t, { axis: '3d', z: { value: 20, unit: 'px' } }).text, 'translate3d(10px, -4px, 20px)');
  const [r] = parseTransform('rotate(45deg)');
  assert.equal(editPart(r, { axis: 'x' }).text, 'rotateX(45deg)');
  assert.equal(functionName(editPart(r, { axis: 'y' })), 'rotateY');
  const [k] = parseTransform('skewX(10deg)');
  assert.equal(editPart(k, { axis: 'xy', y: { value: 5, unit: 'deg' } }).text, 'skew(10deg, 5deg)');
});

test('a linked scale is one number, an unlinked one two; a percentage stays one', () => {
  const [s] = parseTransform('scale(1.2, 0.8)');
  assert.equal(s.linked, false);
  assert.deepEqual(shownAxes(s), ['x', 'y']);
  const linked = editPart(s, { linked: true });
  assert.equal(linked.text, 'scale(1.2)');
  assert.deepEqual(shownAxes(linked), ['x']);
  assert.equal(editPart(linked, { x: { value: -1.2, unit: '' } }).text, 'scale(-1.2)');
  const [pct] = parseTransform('scale(110%)');
  assert.equal(editPart(pct, { x: { value: 1.25, unit: '%' } }).text, 'scale(125%)');
});

test('a function is added at the value that moves nothing', () => {
  assert.equal(neutralPart('translate').text, 'translate(0, 0)');
  assert.equal(neutralPart('rotate').text, 'rotate(0deg)');
  assert.equal(neutralPart('scale').text, 'scale(1)');
  assert.equal(neutralPart('skew').text, 'skewX(0deg)');
  assert.equal(neutralPart('perspective').text, 'perspective(800px)');
});

test('units convert where they can, and keep the number where they cannot', () => {
  assert.deepEqual(inUnit({ value: 90, unit: 'deg' }, 'turn'), { value: 0.25, unit: 'turn' });
  assert.deepEqual(inUnit({ value: 32, unit: 'px' }, 'rem'), { value: 2, unit: 'rem' });
  assert.deepEqual(inUnit({ value: 20, unit: 'px' }, '%'), { value: 20, unit: '%' });
  assert.equal(degreesOf({ value: 0.5, unit: 'turn' }), 180);
  assert.deepEqual(angleIn(45, 'deg'), { value: 45, unit: 'deg' });
});

test('3D advice: a depth turn with no perspective before it, and a perspective not first', () => {
  assert.equal(depthAdvice(parseTransform('rotateY(20deg)'), 0), 'add-perspective');
  assert.equal(depthAdvice(parseTransform('perspective(800px) rotateY(20deg)'), 1), null);
  assert.equal(depthAdvice(parseTransform('rotateY(20deg) perspective(800px)'), 1), 'move-first');
  // A flat rotate needs none; a perspective anywhere but first is offered the move, whatever is before it.
  assert.equal(depthAdvice(parseTransform('rotate(20deg)'), 0), null);
  assert.equal(depthAdvice(parseTransform('scale(2) perspective(800px)'), 1), 'move-first');
  assert.equal(depthAdvice(parseTransform('perspective(800px) scale(2)'), 0), null);
});

test('the origin picker reads its nine points from the computed origin', () => {
  assert.equal(originPoint('110px 60px 0px', 220, 120), 'center');
  assert.equal(originPoint('0px 0px', 220, 120), 'left top');
  assert.equal(originPoint('220px 60px', 220, 120), 'right center');
  assert.equal(originPoint('10px 60px', 220, 120), null);
});

test('the opener draws the turns and squashes, not the moves', () => {
  assert.equal(transformPreview('translate(-50%, -50%) rotate(-8deg) scale(3) matrix(1, 0, 0, 1, 0, 0)'), 'rotate(-8deg) scale(1.25)');
  assert.equal(transformPreview('translateY(-4px)'), 'none');
});

if (failures.length) {
  console.error(`transform functions: ${failures.length} failed, ${passed} passed\n\n${failures.join('\n\n')}`);
  process.exit(1);
}
console.log(`transform functions: ${passed} passed`);
