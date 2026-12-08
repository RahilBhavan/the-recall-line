import { isDeepStrictEqual } from 'node:util';
import { cases } from './benchmark/cases.mjs';
import { policies, replay, score } from './site/engine.mjs';

const totals = Object.fromEntries(
  policies.map(({ id }) => [id, { escapes: 0, unaffectedHeld: 0, shippedAffected: 0 }]),
);
let checks = 0;
let passed = 0;
const mismatches = [];
for (const scenario of cases) {
  for (const [index, expected] of scenario.snapshots.entries()) {
    for (const [policy, row] of score(replay(scenario.incident, index), scenario.truth).entries()) {
      const result = [row.escapes.length, row.unaffectedHeld.length, row.shippedAffected.length];
      totals[row.id].escapes += result[0];
      totals[row.id].unaffectedHeld += result[1];
      totals[row.id].shippedAffected += result[2];
      checks += 1;
      if (isDeepStrictEqual(result, expected[policy])) {
        passed += 1;
      } else {
        mismatches.push({ scenario: scenario.id, index, policy: row.id, result, expected: expected[policy] });
      }
    }
  }
}

console.log(JSON.stringify({ cases: cases.length, checks, passed, totals, mismatches }, null, 2));
if (mismatches.length) process.exitCode = 1;
