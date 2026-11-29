import test from 'node:test';
import assert from 'node:assert/strict';
import { nextGuidedWalkStep } from '../rpg/engine/quest-guidance.mjs';

const fixture = () => ({
  state: { world: { currentMapId: 'room' }, player: { embodiment: null, position: { x: 1, y: 2 } }, hosts: {} },
  map: { mapId: 'room', width: 6, height: 5, layers: [{ name: 'Collision', data: Array(30).fill(0) }] },
  target: { mapId: 'room', x: 4, y: 2, kind: 'object' },
});
test('guided walking re-plans real steps around collision and stops within interaction range', () => {
  const { state, map, target } = fixture();
  assert.equal(nextGuidedWalkStep(state, map, target).direction, 'right');
  map.layers[0].data[2 * 6 + 2] = 1;
  assert.notEqual(nextGuidedWalkStep(state, map, target).direction, 'right');
  state.player.position = { x: 3, y: 2 };
  assert.deepEqual(nextGuidedWalkStep(state, map, target), { status: 'ARRIVED', direction: null });
});
test('guided walking refuses an obsolete map target and sealed destination', () => {
  const { state, map, target } = fixture();
  assert.equal(nextGuidedWalkStep(state, map, { ...target, mapId: 'other' }).status, 'UNAVAILABLE');
  map.layers[0].data.fill(1);
  assert.equal(nextGuidedWalkStep(state, map, target).status, 'BLOCKED');
});
