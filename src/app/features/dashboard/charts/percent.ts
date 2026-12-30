// '19%'. A small part never says 0%, and a part never says 100% while something is missing.
export function percentText(value: number, total: number): string {
  if (!value || !total) return '0%';
  const percent = Math.round((value / total) * 100);
  if (percent < 1) return '<1%';
  return percent === 100 && value < total ? '99%' : `${percent}%`;
}
