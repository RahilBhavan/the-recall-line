const link = (output, slot, input, note) => ({ output, slot, inputs: [input], confirmed: true, note });
const gap = (output, slot, inputs, note) => ({ output, slot, inputs, confirmed: false, note });

export const incident = {
  suspect: 'S-17',
  units: [
    { id: 'PU-101', onSite: true, location: 'Outbound rack A' },
    { id: 'PU-102', onSite: true, location: 'Outbound rack A' },
    { id: 'PU-103', onSite: true, location: 'Rework inspection' },
    { id: 'PU-104', onSite: true, location: 'Rework inspection' },
    { id: 'PU-105', onSite: true, location: 'Outbound rack B' },
    { id: 'PU-106', onSite: true, location: 'Outbound rack B' },
    { id: 'PU-107', onSite: true, location: 'Outbound rack B' },
    { id: 'PU-108', onSite: false, location: 'Dispatched at 13:46' },
  ],
  updates: [
    {
      time: '14:03',
      title: 'Supplier flags a seal lot',
      detail: 'A supplier reports a defect in lot S-17. The workcell ledger traces two finished units to one split. Two rework slips and a kitting record still have unresolved input slots.',
      observations: [
        link('T-01', 'seal', 'S-17', 'Split · line-side bin T-01'),
        link('T-02', 'seal', 'S-17', 'Split · line-side bin T-02'),
        link('PU-101', 'seal', 'T-01', 'Assembly · bin scan'),
        link('PU-102', 'seal', 'T-01', 'Assembly · bin scan'),
        link('PU-108', 'seal', 'T-02', 'Assembly · archived shipment scan'),
        link('PU-103', 'seal', 'RW-03', 'Final build · renamed rework input'),
        link('PU-104', 'seal', 'RW-04', 'Final build · renamed rework input'),
        gap('RW-03', 'seal', ['T-02', 'T-03'], 'Rework slip · two candidate bins'),
        gap('RW-04', 'seal', ['T-02', 'T-03'], 'Rework slip · two candidate bins'),
        link('T-03', 'seal', 'S-18', 'Split · unaffected lot S-18'),
        link('KT-06', 'frame', 'FR-02', 'Kit merge · frame input'),
        gap('KT-06', 'seal', ['T-02', 'T-03'], 'Kit merge · seal input unverified'),
        link('PU-106', 'kit', 'KT-06', 'Assembly · completed kit'),
        link('PU-105', 'seal', 'T-03', 'Assembly · bin scan'),
        link('PU-107', 'seal', 'T-03', 'Assembly · bin scan'),
      ],
    },
    {
      time: '14:22',
      title: 'Rework tickets reconcile',
      detail: 'The shift lead recovers the old bin tags. RW-03 used the suspect bin. RW-04 used a bin from lot S-18.',
      observations: [
        link('RW-03', 'seal', 'T-02', 'Rework · recovered label'),
        link('RW-04', 'seal', 'T-03', 'Rework · recovered label'),
      ],
    },
    {
      time: '14:48',
      title: 'Kitting worksheet recovered',
      detail: 'A signed worksheet confirms that kit KT-06 received a seal from bin T-02. PU-106 now has a confirmed path.',
      observations: [
        link('KT-06', 'seal', 'T-02', 'Kit merge · signed seal assignment'),
      ],
    },
  ],
};

// Authored as scenario truth, available to the scorecard and never read by replay().
export const affectedIds = ['PU-101', 'PU-102', 'PU-103', 'PU-106', 'PU-108'];
