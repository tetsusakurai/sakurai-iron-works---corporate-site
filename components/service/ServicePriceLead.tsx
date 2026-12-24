import React from 'react';
import { PickupRushPolicy, PublicService } from '../../lib/ordersApi';
import { formatDeliveryDayLabel } from '../../lib/formatJpDate';

export const ServicePriceLead: React.FC<{ service: PublicService; pickupRush?: PickupRushPolicy }> = ({
  service,
  pickupRush,
}) => {
  const pickupWeb = pickupRush?.earliestWebDate;
  const shipWeb = pickupRush?.shippingEarliestWebDate;
  const inbound = pickupRush?.shippingInboundBusinessDays;

  return (
    <div className="border border-gray-200 rounded-lg p-4 sm:p-5 bg-white space-y-3">
      <p className="text-sm text-gray-700">
        <span className="font-bold text-gray-900">料金：</span>
        1個からWeb申込可。
        最低 {service.minPriceYen.toLocaleString()} 円（税別）・送料別／1ロット（少ロットはこの最低料金がかかります）。
        {service.pricePerKgYen > 0 ? (
          <>
            部品 {service.pricePerKgYen.toLocaleString()} 円/kg（税別）。サイズでは料金は変わりません。申込画面で重量と個数を入れると<strong>その場で見積</strong>が出ます。
          </>
        ) : (
          <>申込後に金額をご案内します（請求書払いは作業後に確定）。</>
        )}
        クレジットカード・振込は、申込時の見積額がお支払いの目安です。
      </p>
      <p className="text-sm text-gray-700">
        <span className="font-bold text-gray-900">納期：</span>
        部品到着後 {service.standardLeadBusinessDays} 営業日（希望納品日は目安です）
      </p>
      {pickupRush?.enabled && (pickupRush.sameDayTel || pickupWeb || shipWeb) && (
        <p className="text-sm text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2">
          <span className="font-bold block">特急（枠空き・割増 {pickupRush.surchargePercent}%）：</span>
          {pickupRush.sameDayTel && (
            <span className="block">
              工場持込の<strong>当日は TEL</strong>（0289-62-0511）。翌日以降の黄色が特急枠です。
            </span>
          )}
          {pickupWeb && (
            <span className="block">
              工場持込：{formatDeliveryDayLabel(pickupWeb)} から黄色（特急）で Web 申込できます。
            </span>
          )}
          {shipWeb && (
            <span className="block">
              宅配便：部品到着想定{typeof inbound === 'number' ? `（${inbound}営業日）` : ''}以降、
              {formatDeliveryDayLabel(shipWeb)} から Web で希望日を選べます。
            </span>
          )}
        </p>
      )}
    </div>
  );
};