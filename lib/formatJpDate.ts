/** YYYY-MM-DD を「M月D日」表示（先頭ゼロなし） */
export function formatJpMonthDay(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  return `${Number(m[2])}月${Number(m[3])}日`;
}

/** 日本時間の本日（YYYY-MM-DD） */
export function todayIsoInJst(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(new Date());
}

/** 希望日の表示（当日持込は Web 上 TEL 案内） */
export function formatDeliveryDayLabel(isoDate: string): string {
  if (isoDate === todayIsoInJst()) return 'TEL';
  return formatJpMonthDay(isoDate);
}