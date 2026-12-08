import { incident, affectedIds } from './incident.mjs';
import { replay, score, policies } from './engine.mjs';

let cutoff = 0;
const unitPicker = document.querySelector('#unit');

function element(tag, value, className) {
  const item = document.createElement(tag);
  if (value !== undefined) item.textContent = value;
  if (className) item.className = className;
  return item;
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function renderTrace() {
  const unit = replay(incident, cutoff).find(row => row.id === unitPicker.value);
  const traceCard = document.querySelector('#trace-card');
  const state = element('p', `${unit.evidence} · ${unit.location}`, 'trace-state');
  const chain = element('p', undefined, 'chain');
  if (unit.path) {
    chain.append(element('span', incident.suspect, 'chain-node'));
    for (const record of unit.path) {
      chain.append(
        element('span', record.confirmed ? '→' : '⇢', 'chain-arrow'),
        element('span', record.output, 'chain-node'),
      );
    }
  } else {
    chain.textContent = 'Current records show no route from lot S-17.';
  }
  const facts = element('ul', undefined, 'facts');
  for (const record of unit.trace) {
    const item = element('li');
    item.append(
      element('span', `${record.inputs.join(' or ')} → ${record.output}`, 'fact-edge'),
      element('span', `${record.confirmed ? 'Confirmed' : 'Possible'} · ${record.note}`, 'fact-note'),
    );
    facts.append(item);
  }
  if (!unit.trace.length) facts.append(element('li', 'No assembly records have arrived.'));
  const decisions = policies.filter(policy => unit.holds[policy.id]).map(policy => policy.name);
  const disposition = !unit.onSite
    ? 'Already dispatched. A warehouse hold cannot reach this unit.'
    : decisions.length
      ? `Held by ${decisions.join(', ')}.`
      : 'Available under all three policies.';
  traceCard.replaceChildren(state, chain, element('p', disposition, 'disposition'), facts);
}

function render() {
  const update = incident.updates[cutoff];
  document.querySelector('#update-title').textContent = update.title;
  document.querySelector('#update-detail').textContent = update.detail;
  for (const [index, step] of [...document.querySelector('#steps').children].entries()) {
    step.setAttribute('aria-pressed', String(index === cutoff));
  }
  const comparison = score(replay(incident, cutoff), affectedIds);
  const [blanket, targeted, expanded] = comparison;
  const saved = blanket.unaffectedHeld.length - expanded.unaffectedHeld.length;
  const difference = targeted.escapes.length - expanded.escapes.length;
  document.querySelector('#finding').textContent = difference
    ? `Adding uncertain records catches ${plural(difference, 'affected unit')} missed by the trace-only policy and leaves ${plural(saved, 'more unaffected unit')} free than the blanket hold.`
    : `All three policies hold every affected unit on site. The two trace policies leave ${plural(saved, 'unaffected unit')} free.`;
  document.querySelector('#shipped').textContent =
    `${plural(blanket.shippedAffected.length, 'affected unit')} already shipped at the first alert.`;
  const body = document.querySelector('#policy-rows');
  body.replaceChildren(...comparison.map((row, index) => {
    const tr = element('tr');
    const name = element('th');
    name.scope = 'row';
    name.append(element('strong', policies[index].name), element('span', policies[index].description));
    tr.append(name, element('td', row.escapes.length), element('td', row.unaffectedHeld.length));
    return tr;
  }));
  renderTrace();
}

for (const [index, update] of incident.updates.entries()) {
  const step = element('button');
  step.type = 'button';
  step.append(element('span', update.time, 'step-time'), element('span', update.title, 'step-title'));
  step.addEventListener('click', () => {
    cutoff = index;
    render();
  });
  document.querySelector('#steps').append(step);
}

for (const unit of incident.units) {
  const option = element('option', `${unit.id} · ${unit.location}`);
  option.value = unit.id;
  unitPicker.append(option);
}
unitPicker.value = 'PU-106';
unitPicker.addEventListener('change', renderTrace);
render();
