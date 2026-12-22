const STAFF_COLORS = [
  'bg-brand-600 text-white border-brand-700',
  'bg-brand-500 text-white border-brand-600',
  'bg-accent-600 text-white border-accent-600',
  'bg-success-text text-white border-success-text',
  'bg-info-text text-white border-info-text',
  'bg-warning-text text-white border-warning-text',
  'bg-text-700 text-white border-text-900',
];

export function getUserColour(userId) {
  if (!userId) return 'bg-text-700 text-white border-text-900';

  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }

  const index = Math.abs(hash) % STAFF_COLORS.length;
  return STAFF_COLORS[index];
}
