import assert from 'node:assert/strict';
import test from 'node:test';
import { incident, affectedIds } from '../site/incident.mjs';
import { replay, score } from '../site/engine.mjs';

const byId = (rows, id) => rows.find(row => row.id === id);

test('initial alert separates on-site escapes and affected units already shipped', () => {
  const [blanket, targeted, expanded] = score(replay(incident, 0), affectedIds);
  assert.deepEqual(blanket.unaffectedHeld, ['PU-104', 'PU-105', 'PU-107']);
  assert.deepEqual(targeted.escapes, ['PU-103', 'PU-106']);
  assert.deepEqual(expanded.escapes, []);
  assert.deepEqual(expanded.unaffectedHeld, ['PU-104']);
  for (const policy of [blanket, targeted, expanded]) {
    assert.deepEqual(policy.shippedAffected, ['PU-108']);
    assert.ok(!policy.held.includes('PU-108'));
  }
});

test('future records stay hidden and update only their input slot', () => {
  const early = byId(replay(incident, 0), 'PU-106');
  const late = byId(replay(incident, 2), 'PU-106');
  assert.equal(early.evidence, 'Possible link');
  assert.equal(late.evidence, 'Confirmed link');
  assert.equal(early.trace.some(record => record.note.includes('signed seal')), false);
  assert.ok(late.trace.some(record => record.slot === 'frame' && record.inputs.includes('FR-02')));
  assert.deepEqual(late.path.map(record => record.parent), ['S-17', 'T-02', 'KT-06']);
});

test('rework reconciliation releases clean stock and confirms the affected unit', () => {
  const middle = replay(incident, 1);
  assert.equal(byId(middle, 'PU-103').evidence, 'Confirmed link');
  assert.equal(byId(middle, 'PU-104').evidence, 'No known link');
  assert.deepEqual(score(middle, affectedIds)[1].escapes, ['PU-106']);
  assert.deepEqual(score(middle, affectedIds)[2].unaffectedHeld, []);
});

test('cutoffs outside the authored evidence sequence are rejected', () => {
  for (const cutoff of [-1, 3, 1.5]) assert.throws(() => replay(incident, cutoff), RangeError);
});

test('cycle does not consume stack or hide a separate route to the suspect', () => {
  const record = {
    suspect: 'S',
    units: [{ id: 'U', onSite: true }],
    updates: [{ observations: [
      { output: 'U', slot: '1', inputs: ['C'], confirmed: true },
      { output: 'C', slot: '1', inputs: ['U'], confirmed: true },
      { output: 'C', slot: '2', inputs: ['S'], confirmed: true },
    ] }],
  };
  assert.deepEqual(replay(record, 0)[0].path.map(link => link.parent), ['S', 'C']);
});
