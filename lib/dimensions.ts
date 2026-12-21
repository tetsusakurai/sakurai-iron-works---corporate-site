export function fitsInBox(
  lengthMm: number,
  widthMm: number,
  heightMm: number,
  maxL: number,
  maxW: number,
  maxH: number
): boolean {
  const a = [lengthMm, widthMm, heightMm].sort((x, y) => x - y);
  const b = [maxL, maxW, maxH].sort((x, y) => x - y);
  return a[0] <= b[0] && a[1] <= b[1] && a[2] <= b[2];
}