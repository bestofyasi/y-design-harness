export const studio = {
  name: 'Studio A',
  street: '14 Mercer Street',
  area: '85 m²',
  ceiling: '3.8 m',
  light: 'North-facing windows, 08:00–16:00',
  rate: '$55 an hour',
  minimum: '4 hours',
  included: 'Stands, steamer, and Wi-Fi',
  email: 'host@fieldhouse.example',
  hours: '08:00–18:00',
};

export const timeBlocks = [
  { id: 'morning', label: 'Morning · 4 hours', window: '09:00–13:00', base: 220, fee: 20 },
  { id: 'afternoon', label: 'Afternoon · 4 hours', window: '13:00–17:00', base: 220, fee: 20 },
  { id: 'full-day', label: 'Full day · 8 hours', window: '09:00–17:00', base: 440, fee: 20 },
] as const;

export type TimeBlockId = (typeof timeBlocks)[number]['id'];

export function summaryFor(id: TimeBlockId) {
  const block = timeBlocks.find((item) => item.id === id) ?? timeBlocks[0];
  const hours = block.label.split('·')[1]?.trim() ?? block.label;
  const total = block.base + block.fee;
  return {
    block,
    total,
    items: [
      { label: `Studio A (${hours})`, value: `$${block.base}` },
      { label: 'Cleaning fee', value: `$${block.fee}` },
      { label: 'Total', value: `$${total}`, emphasis: true as const },
    ],
  };
}
