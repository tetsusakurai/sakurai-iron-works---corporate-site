import { PublicService } from './ordersApi';

export interface WeightEstimate {
  baseYen: number;
  totalYen: number;
  isRush: boolean;
  surchargePercent: number;
  pricePerKgYen: number;
  minApplied: boolean;
  rawYen: number;
  weightKg: number;
  quantity: number;
  minPriceYen: number;
}

/** kg単価が設定されているときは Web 上の金額を「見積」として表示 */
export function estimateAmountHeading(webQuoteEnabled: boolean): string {
  return webQuoteEnabled ? '見積（税別・送料別）' : '概算（税別・送料別）';
}

export function formatKgForDisplay(weightKg: number): string {
  const n = Math.round(weightKg * 1000) / 1000;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(3).replace(/\.?0+$/, '');
}

/** 料金の計算式（1行目＝積み上げ、以降は最低料金・特急の内訳） */
export function estimateCalculationLines(e: WeightEstimate): string[] {
  const w = formatKgForDisplay(e.weightKg);
  const unit = e.pricePerKgYen.toLocaleString();
  const raw = Math.round(e.rawYen);
  const lines = [`${w} kg × ${e.quantity}個 × ${unit}円/kg ＝ ${raw.toLocaleString()}円`];
  if (e.minApplied) {
    lines.push(`→ 最低料金 ${e.minPriceYen.toLocaleString()}円を適用（基本額 ${e.baseYen.toLocaleString()}円）`);
  }
  if (e.isRush && e.surchargePercent > 0 && e.totalYen !== e.baseYen) {
    lines.push(`→ 特急割増を適用（基本額 ${e.baseYen.toLocaleString()}円）＝ ${e.totalYen.toLocaleString()}円`);
  }
  return lines;
}

/** kg単価ベースで最低料金に届く個数（切り上げ） */
export function kgPriceBreakEvenQuantity(
  minPriceYen: number,
  weightKg: number,
  pricePerKgYen: number
): number | null {
  if (
    minPriceYen <= 0 ||
    pricePerKgYen <= 0 ||
    !Number.isFinite(weightKg) ||
    weightKg <= 0
  ) {
    return null;
  }
  const perUnit = weightKg * pricePerKgYen;
  return Math.ceil(minPriceYen / perUnit);
}

/** 最低料金適用時の実質円/kg（総重量ベース） */
export function effectivePricePerKgYen(e: WeightEstimate): number | null {
  if (!e.minApplied) return null;
  const totalKg = e.weightKg * e.quantity;
  if (totalKg <= 0) return null;
  return Math.round(e.baseYen / totalKg);
}

/** 最低料金適用時の補足行（UI・説明用） */
export function estimateMinLotHintLines(e: WeightEstimate): string[] {
  if (!e.minApplied) return [];
  const lines: string[] = [];
  const effective = effectivePricePerKgYen(e);
  if (effective !== null) {
    lines.push(`→ 実質 ${effective.toLocaleString()}円/kg（総重量に対する単価・最低料金適用）`);
  }
  const breakEven = kgPriceBreakEvenQuantity(e.minPriceYen, e.weightKg, e.pricePerKgYen);
  if (breakEven !== null && breakEven > e.quantity) {
    lines.push(
      `→ 目安: ${breakEven}個以上でkg単価（${e.pricePerKgYen.toLocaleString()}円/kg）ベース`
    );
  }
  return lines;
}

export function computeWeightEstimate(
  service: Pick<PublicService, 'minPriceYen' | 'pricePerKgYen'>,
  weightKg: number,
  quantity: number,
  isRush: boolean,
  surchargePercent: number
): WeightEstimate | null {
  const pricePerKg = service.pricePerKgYen ?? 0;
  if (pricePerKg <= 0 || !Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(quantity) || quantity <= 0) {
    return null;
  }
  const raw = weightKg * quantity * pricePerKg;
  const base = Math.round(Math.max(service.minPriceYen, raw));
  const pct = isRush ? surchargePercent : 0;
  const total = isRush ? Math.round(base * (1 + pct / 100)) : base;

  return {
    baseYen: base,
    totalYen: total,
    isRush,
    surchargePercent: pct,
    pricePerKgYen: pricePerKg,
    minApplied: base === service.minPriceYen && raw < service.minPriceYen,
    rawYen: raw,
    weightKg,
    quantity,
    minPriceYen: service.minPriceYen,
  };
}