// Display labels only: the original keys remain unchanged for Flagsmith and APIs.
export function formatVariantLabel(key) {
  const value = String(key ?? '').trim();
  const known = {
    control: 'Variant A (Control)',
    variant_a: 'Variant A (Control)',
    prefilled: 'Variant B',
    variant_b: 'Variant B',
    variant_c: 'Variant C',
  };
  return known[value.toLowerCase()] || (value ? value.replace(/[_-]+/g, ' ') : 'Unknown variant');
}

export function getVariantSortRank(key) {
  const value = String(key ?? '').trim().toLowerCase();
  if (value === 'control' || value === 'variant_a') return 0;
  if (value === 'prefilled' || value === 'variant_b' || value === 'variant_1') return 1;
  if (value === 'variant_c' || value === 'variant_2') return 2;
  return 3;
}

export function sortVariantEntries(entries) {
  return [...entries].sort(([a], [b]) => {
    const rankDiff = getVariantSortRank(a) - getVariantSortRank(b);
    return rankDiff !== 0 ? rankDiff : String(a).localeCompare(String(b));
  });
}
