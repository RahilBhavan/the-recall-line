// Scoring keys are authored here, independently of the replay graph walk.
// Each tuple lists [on-site affected left free, unaffected held, affected already shipped].
const observation = (output, slot, inputs, confirmed = true) => ({ output, slot, inputs, confirmed });
const edge = (parent, output, slot = 'part') => observation(output, slot, [parent]);
const gap = (candidates, output, slot = 'part') => observation(output, slot, candidates, false);
const stock = (id, onSite = true) => ({ id, onSite });
const caseRecord = (id, units, updates, truth, snapshots) => ({
  id,
  incident: { suspect: 'S', units, updates: updates.map(observations => ({ observations })) },
  truth,
  snapshots,
});

// Each row gives the expected triples for blanket, trace only and trace + uncertainty.
export const cases = [
  caseRecord('three-way informal split', [stock('A'), stock('B'), stock('C'), stock('D')], [
    [edge('S', 'bin'), edge('bin', 'A'), gap(['bin', 'clean'], 'B'), gap(['bin', 'clean'], 'C'), edge('clean', 'D')],
  ], ['A', 'C'], [
    [[0, 2, 0], [1, 0, 0], [0, 1, 0]],
  ]),
  caseRecord('late branch on a kit merge', [stock('A'), stock('B'), stock('C', false)], [
    [edge('clean', 'merge', 'frame'), gap(['S', 'clean'], 'merge', 'seal'), edge('merge', 'A'), edge('clean', 'B'), edge('S', 'C')],
    [edge('S', 'merge', 'seal')],
  ], ['A', 'C'], [
    [[0, 1, 1], [1, 0, 1], [0, 0, 1]],
    [[0, 1, 1], [0, 0, 1], [0, 0, 1]],
  ]),
  caseRecord('incorrect initial scan corrected', [stock('A'), stock('B')], [
    [edge('S', 'A'), edge('clean', 'B')],
    [edge('clean', 'A'), edge('S', 'B')],
  ], ['B'], [
    [[0, 1, 0], [1, 1, 0], [1, 1, 0]],
    [[0, 1, 0], [0, 0, 0], [0, 0, 0]],
  ]),
  caseRecord('unrecorded input', [stock('A'), stock('B'), stock('C')], [
    [edge('S', 'A'), edge('clean', 'C')],
  ], ['A', 'B'], [
    [[0, 1, 0], [1, 0, 0], [1, 0, 0]],
  ]),
  caseRecord('rework with two unknown stages', [stock('A'), stock('B'), stock('C')], [
    [gap(['S', 'clean'], 'prework'), gap(['prework', 'clean'], 'A'), edge('clean', 'B'), gap(['prework', 'clean'], 'C')],
    [edge('clean', 'C')],
  ], ['A'], [
    [[0, 2, 0], [1, 0, 0], [0, 1, 0]],
    [[0, 2, 0], [1, 0, 0], [0, 0, 0]],
  ]),
  caseRecord('fully dispatched suspect stock', [stock('A', false), stock('B', false), stock('C')], [
    [edge('S', 'A'), edge('S', 'B'), edge('clean', 'C')],
  ], ['A', 'B'], [
    [[0, 1, 2], [0, 0, 2], [0, 0, 2]],
  ]),
];
