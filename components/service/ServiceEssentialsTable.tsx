import React from 'react';
import { PublicService } from '../../lib/ordersApi';

interface Props {
  service: PublicService;
  cutoffTime: string;
  stripeConfigured?: boolean;
}

/** 料金・サイズ・材質・納期以外の条件（受付・受渡・支払い等） */
export const ServiceEssentialsTable: React.FC<Props> = ({ service, cutoffTime, stripeConfigured }) => (
  <div className="overflow-x-auto border border-gray-200 rounded-lg">
    <table className="w-full text-sm text-left">
      <tbody className="divide-y divide-gray-100">
        <tr>
          <th className="w-28 sm:w-36 px-3 py-2.5 bg-gray-50 text-gray-600 font-medium align-top">受付</th>
          <td className="px-3 py-2.5">
            平日 {cutoffTime} 締切・1日 {service.dailyOrderLimit} 件まで（希望納品日ごと）
          </td>
        </tr>
        <tr>
          <th className="px-3 py-2.5 bg-gray-50 text-gray-600 font-medium align-top">受渡</th>
          <td className="px-3 py-2.5">工場持込・引取（平日8:00〜17:00）または宅配便（送料お客様負担）</td>
        </tr>
        <tr>
          <th className="px-3 py-2.5 bg-gray-50 text-gray-600 font-medium align-top">お支払い</th>
          <td className="px-3 py-2.5">
            請求書払い（承認済み会員のみ・見積なし、作業後に請求）／クレジットカード
            {stripeConfigured ? '（申込時の見積額で決済リンク）' : '（準備中）'}
            ／銀行振込前払い／持込時現金
          </td>
        </tr>
      </tbody>
    </table>
  </div>
);