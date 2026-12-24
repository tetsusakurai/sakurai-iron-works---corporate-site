/** 本番DB／API未更新時の黒染め見積（DB・API反映後はサーバー値を優先） */
export const KUROZOME_WEB_QUOTE = {
  pricePerKgYen: 800,
  maxLengthMm: 850,
  maxWidthMm: 850,
  maxHeightMm: 1000,
  maxWeightKg: 5,
} as const;

type KurozomeShape = {
  slug: string;
  pricePerKgYen: number;
  maxLengthMm: number;
  maxWidthMm: number;
  maxHeightMm: number;
  maxWeightKg: number;
};

export function applyKurozomeServiceDefaults<T extends KurozomeShape>(service: T): T {
  if (service.slug !== 'kurozome') return service;
  const d = KUROZOME_WEB_QUOTE;
  const isLegacyLimits =
    service.maxLengthMm === 1000 &&
    service.maxWidthMm === 500 &&
    service.maxHeightMm === 500 &&
    service.maxWeightKg >= 20;
  return {
    ...service,
    pricePerKgYen: service.pricePerKgYen > 0 ? service.pricePerKgYen : d.pricePerKgYen,
    maxLengthMm: isLegacyLimits ? d.maxLengthMm : service.maxLengthMm,
    maxWidthMm: isLegacyLimits ? d.maxWidthMm : service.maxWidthMm,
    maxHeightMm: isLegacyLimits ? d.maxHeightMm : service.maxHeightMm,
    maxWeightKg: isLegacyLimits ? d.maxWeightKg : service.maxWeightKg,
  };
}