import React from 'react';
import { PublicService } from '../../lib/ordersApi';

interface Props {
  service: PublicService;
  cutoffTime: string;
  shippingInboundBusinessDays: number;
}

export const ServiceConditions: React.FC<Props> = ({ service, cutoffTime, shippingInboundBusinessDays }) => (
  <section className="bg-gray-50 border border-gray-200 rounded-lg p-4 sm:p-6 text-sm space-y-3">
    <h2 className="text-lg font-bold text-black">対応条件・料金・納期（サービス設定）</h2>
    {service.materialsNote && <p><span className="text-gray-500">対応材質：</span>{service.materialsNote}</p>}
    <p>
      <span className="text-gray-500">サイズ上限：</span>
      {service.maxLengthMm}×{service.maxWidthMm}×{service.maxHeightMm} mm（向きを変えて収まる場合は可）
    </p>
    <p>
      <span className="text-gray-500">重量上限：</span>1個あたり {service.maxWeightKg} kg まで
    </p>
    <p>
      <span className="text-gray-500">料金：</span>
      {service.pricePerKgYen > 0 ? (
        <>
          受付個数は1個から。部品重量×{service.pricePerKgYen.toLocaleString()} 円/kg（税別）で計算します。サイズによる料金の違いはありません。
          最低料金 {service.minPriceYen.toLocaleString()} 円（税別）/ 1ロット・送料別（重量が軽い・個数が少ない場合は最低料金が適用されます）。
          申込画面で重量と個数を入れると見積が表示されます。
        </>
      ) : (
        <>
          お見積り後に確定。最低料金 {service.minPriceYen.toLocaleString()} 円（税別）/ 1ロット・送料別
        </>
      )}
    </p>
    <p>
      <span className="text-gray-500">標準納期：</span>
      部品到着後 {service.standardLeadBusinessDays} 営業日（持込・枠空き時は短納期可・割増）
    </p>
    <p>
      <span className="text-gray-500">希望納品日の目安：</span>
      持込・引取は申込から {service.standardLeadBusinessDays} 営業日以降、宅配便は到着想定 {shippingInboundBusinessDays} 営業日＋加工 {service.standardLeadBusinessDays} 営業日以降
    </p>
    <p>
      <span className="text-gray-500">1日の受付上限：</span>{service.dailyOrderLimit} 件（希望納品日ごと）
    </p>
    <p className="text-gray-600">受付締切：平日 {cutoffTime}（以降の申込は翌営業日受付として計算）</p>
    <p className="text-xs text-gray-600 border-t pt-3">
      確定納品日は部品到着後にご連絡します。到着が遅れた場合は納品日もずれます。フォームで選ぶ日は希望日であり確定ではありません。
    </p>
  </section>
);