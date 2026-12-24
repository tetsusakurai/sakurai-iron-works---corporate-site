import React from 'react';
import { COMPANY_INFO } from '../../constants';

export const TokushohoPage: React.FC = () => (
  <div className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6 text-sm leading-relaxed text-gray-700">
    <h1 className="text-2xl font-mincho text-black mb-6">特定商取引法に基づく表記</h1>
    <table className="w-full border-collapse">
      <tbody>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top w-36">販売業者</th><td className="py-3">{COMPANY_INFO.name}</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">代表者</th><td className="py-3">{COMPANY_INFO.ceo}</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">所在地</th><td className="py-3">{COMPANY_INFO.address}</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">電話</th><td className="py-3">0289-62-0511（平日8:00〜17:00）</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">販売価格</th><td className="py-3">Web申込時に重量・個数から自動計算（部品800円/kg税別・最低料金3,000円税別/1ロット・送料別）。請求書払いは作業後に金額を確定します。</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">代金の支払方法・時期</th><td className="py-3">請求書払い（会員登録済みで当社が承認した会社のみ。作業後に請求書を発行し、請求書記載の期限までにお支払い）、クレジットカード（申込時の見積額で決済リンクを送付し、支払確認後に作業・発送）、銀行振込前払い（申込時の見積額の振込確認後に作業）、持込時現金（申込時の見積額をお持ち込み時にお支払い）。</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">商品代金以外の必要料金</th><td className="py-3">送料（宅配利用時は往復ともお客様負担）</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">引渡時期</th><td className="py-3">部品到着後、標準3営業日（案件により変動）</td></tr>
        <tr className="border-b"><th className="text-left py-3 pr-4 align-top">返品・キャンセル</th><td className="py-3">加工着手前はご相談ください。着手後のキャンセルは原則お受けできません。</td></tr>
      </tbody>
    </table>
  </div>
);