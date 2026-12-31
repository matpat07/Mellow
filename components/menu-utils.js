export function getMenuGroup(item) {
  const value = `${item?.category ?? ''} ${item?.name ?? ''}`.toLowerCase();
  if (value.includes('combo')) return 'Combos';
  if (value.includes('sandwich') || value.includes('pb&j') || value.includes('pbj')) return 'Sandwiches';
  if (value.includes('bowl') || value.includes('curd') || value.includes('yogurt')) return 'Yogurt Bowls';
  return 'All';
}

export function getProductImage(item) {
  const name = String(item?.name ?? '').trim().toLowerCase();
  const value = `${item?.category ?? ''} ${name}`.toLowerCase();

  if (name === 'fruit & nut yogurt bowl') return '/images/bowl-fruit-home.webp';
  if (name === 'choco almond yogurt bowl') return '/images/bowl-chocolate.webp';
  if (name === 'classic pbj sandwich') return '/images/sandwich-pbj.webp';
  if (name === 'choco pb banana sandwich') return '/images/sandwich-banana-home.webp';
  if (name.includes('combo') || value.includes('combo')) return '/images/combo.webp';
  if (value.includes('sandwich') || value.includes('pb&j') || value.includes('pbj')) {
    return value.includes('banana') || value.includes('choco')
      ? '/images/sandwich-banana-home.webp'
      : '/images/sandwich-pbj.webp';
  }
  if (value.includes('fruit') || value.includes('nut') || value.includes('exotic')) return '/images/bowl-fruit-home.webp';
  return '/images/bowl-chocolate.webp';
}

export function getProtein(item) {
  if (item?.protein_label) return item.protein_label;
  const value = `${item?.category ?? ''} ${item?.name ?? ''}`.toLowerCase();
  if (value.includes('combo')) return '30g+ protein';
  if (value.includes('sandwich') || value.includes('pb&j') || value.includes('pbj')) return '10g protein';
  return '20g+ protein';
}

export function isAvailable(item) {
  return item?.is_available !== false;
}

export function getCategoryLabel(item) {
  const group = getMenuGroup(item);
  if (group === 'Yogurt Bowls') return 'Yogurt Bowl';
  if (group === 'Sandwiches') return 'Sandwich';
  if (group === 'Combos') return 'Whole meal';
  return item?.category || 'Mellow pick';
}
