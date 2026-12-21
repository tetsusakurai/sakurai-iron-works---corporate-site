/** YYYY-MM-DD を「M月D日」表示（先頭ゼロなし） */
export function formatJpMonthDay(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  return `${Number(m[2])}月${Number(m[3])}日`;
}