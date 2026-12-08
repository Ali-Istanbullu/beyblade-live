/** Dar kutular için kısa sayı: 950 → "950", 12.400 → "12,4B", 2.300.000 → "2,3Mn". */
export function compact(n: number): string {
  const v = Math.round(n);
  if (v < 10_000) return v.toLocaleString("tr-TR");
  if (v < 1_000_000) return `${(v / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}B`;
  return `${(v / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}Mn`;
}

export function truncate(text: string, max: number): string {
  const chars = [...text];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : text;
}
