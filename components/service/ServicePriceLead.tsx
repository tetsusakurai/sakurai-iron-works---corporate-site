import React from 'react';
import { PublicService } from '../../lib/ordersApi';

export const ServicePriceLead: React.FC<{ service: PublicService }> = ({ service }) => (
  <div className="border border-gray-200 rounded-lg p-4 sm:p-5 bg-white space-y-3">
    <p className="text-sm text-gray-700">
      <span className="font-bold text-gray-900">料金：</span>
      最低 {service.minPriceYen.toLocaleString()} 円（税別）・送料別／1ロット。金額は見積連絡で確定します（請求書払いは作業後に確定）。クレジットカード払いの場合、金額は見積連絡時にご案内します。
    </p>
    <p className="text-sm text-gray-700">
      <span className="font-bold text-gray-900">納期：</span>
      部品到着後 {service.standardLeadBusinessDays} 営業日（希望納品日は目安です）
    </p>
  </div>
);