export const policies = [
  { id: 'blanket', name: 'Blanket', description: 'Hold all units still on site.' },
  { id: 'targeted', name: 'Trace only', description: 'Hold units with a confirmed path to the suspect lot.' },
  { id: 'expanded', name: 'Trace + uncertainty', description: 'Also hold units whose recorded candidate inputs could link them to the suspect lot.' },
];

function readEvidence(incident, cutoff) {
  if (!Number.isInteger(cutoff) || cutoff < 0 || cutoff >= incident.updates.length) {
    throw new RangeError('Choose an available evidence update.');
  }

  const incoming = new Map();
  for (const update of incident.updates.slice(0, cutoff + 1)) {
    for (const observation of update.observations) {
      const inputs = incoming.get(observation.output) ?? new Map();
      // An update replaces the evidence for one input slot, preserving the other branches of a merge.
      inputs.set(observation.slot, observation);
      incoming.set(observation.output, inputs);
    }
  }
  return incoming;
}

function findPath(incoming, suspect, output, allowCandidates, visited = new Set()) {
  if (output === suspect) return [];
  if (visited.has(output)) return null;

  visited.add(output);
  for (const record of incoming.get(output)?.values() ?? []) {
    if (!record.confirmed && !allowCandidates) continue;
    for (const parent of record.inputs) {
      const prior = findPath(incoming, suspect, parent, allowCandidates, visited);
      if (prior) return [...prior, { parent, ...record }];
    }
  }
  visited.delete(output);
  return null;
}

function collectTrace(incoming, output, visited = new Set()) {
  if (visited.has(output)) return [];
  visited.add(output);
  const records = [...(incoming.get(output)?.values() ?? [])];
  return records.flatMap(record => [
    record,
    ...record.inputs.flatMap(input => collectTrace(incoming, input, visited)),
  ]);
}

export function replay(incident, cutoff) {
  const incoming = readEvidence(incident, cutoff);
  return incident.units.map(unit => {
    const confirmedPath = findPath(incoming, incident.suspect, unit.id, false);
    const possiblePath = confirmedPath ?? findPath(incoming, incident.suspect, unit.id, true);
    const evidence = confirmedPath ? 'Confirmed link' : possiblePath ? 'Possible link' : 'No known link';

    return {
      ...unit,
      evidence,
      path: possiblePath,
      trace: collectTrace(incoming, unit.id),
      holds: {
        blanket: unit.onSite,
        targeted: unit.onSite && confirmedPath !== null,
        expanded: unit.onSite && possiblePath !== null,
      },
    };
  });
}

export function score(rows, affectedIds) {
  const actual = new Set(affectedIds);
  return policies.map(policy => {
    const held = rows.filter(unit => unit.holds[policy.id]);
    return {
      id: policy.id,
      held: held.map(unit => unit.id),
      escapes: rows.filter(unit => unit.onSite && actual.has(unit.id) && !unit.holds[policy.id]).map(unit => unit.id),
      unaffectedHeld: held.filter(unit => !actual.has(unit.id)).map(unit => unit.id),
      shippedAffected: rows.filter(unit => !unit.onSite && actual.has(unit.id)).map(unit => unit.id),
    };
  });
}
