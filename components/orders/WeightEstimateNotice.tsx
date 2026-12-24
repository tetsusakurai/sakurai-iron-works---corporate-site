import React from 'react';
import { WeightEstimate, estimateAmountHeading } from '../../lib/estimate';
import { PaymentMethod } from '../../lib/memberApi';
import { EstimatePriceBreakdown } from './EstimatePriceBreakdown';

export const WeightEstimateNotice: React.FC<{
  estimate: WeightEstimate | null;
  pricePerKgConfigured: boolean;
  paymentMethod: PaymentMethod;
}> = ({ estimate, pricePerKgConfigured, paymentMethod }) => {
  if (!pricePerKgConfigured) {
    return (
      <p className="text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3">
        見積は重量と個数の入力後に表示されます（kg単価の設定が完了次第）。
      </p>
    );
  }
  if (!estimate) {
    return (
      <p className="text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3">
        1個から申込できます。1個あたりの重量と個数を入力すると、{estimateAmountHeading(true)}が表示されます。
      </p>
    );
  }
  return (
    <div className="text-sm bg-emerald-50 border border-emerald-200 rounded-lg p-3 space-y-2">
      <EstimatePriceBreakdown
        estimate={estimate}
        webQuote={pricePerKgConfigured}
        totalClassName="font-bold text-emerald-950 text-base"
        lineClassName="text-emerald-900 font-mono text-[13px] sm:text-sm leading-relaxed"
        hintClassName="text-xs text-emerald-800/90 leading-relaxed"
      />
      <p className="text-xs text-emerald-800">
        {estimate.minApplied
          ? '少ロットは1ロットあたりの最低料金がかかります。まとめてご依頼いただくとkg単価に近づきます。'
          : '料金は重量×kg単価で計算します（サイズは料金に影響しません）。'}
        {paymentMethod === 'invoice'
          ? ' 請求書払いは作業後に請求書で金額を確定します（申込時の見積は参考）。'
          : ' 申込時の見積がお支払いの目安です。実測重量が大きく異なる場合のみご連絡します。'}
      </p>
    </div>
  );
};