import React from 'react';
import { COMPANY_INFO } from '../../constants';

export const PrivacyPolicyPage: React.FC = () => (
  <div className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6 text-sm leading-relaxed text-gray-700">
    <h1 className="text-2xl font-mincho text-black mb-6">個人情報の取扱い</h1>
    <p className="mb-4">{COMPANY_INFO.name}（以下「当社」）は、加工お申し込み・お問い合わせ等でお預かりする個人情報を、以下のとおり取り扱います。</p>
    <h2 className="font-bold text-black mt-6 mb-2">取得する情報</h2>
    <p className="mb-4">お名前、会社名、担当者名、電話番号、メールアドレス、住所（返送先）、部品情報（名称・材質・寸法・重量・数量）、希望納品日、受渡方法、備考、任意でアップロードいただく写真・図面ファイル。</p>
    <ol className="list-decimal pl-5 space-y-3">
      <li><strong>利用目的</strong>：お申し込み内容の確認、見積・連絡、加工・納品、品質管理、お問い合わせ対応</li>
      <li><strong>第三者提供</strong>：法令に基づく場合を除き、本人の同意なく第三者に提供しません。</li>
      <li><strong>業務委託</strong>：メール送信・ホスティング等、業務上必要な範囲で委託する場合があります。</li>
      <li><strong>安全管理</strong>：不正アクセス等の防止のため、適切な措置を講じます。</li>
      <li><strong>開示・訂正・削除等</strong>：ご本人からの請求に応じます。下記までご連絡ください。</li>
    </ol>
    <p className="mt-6">{COMPANY_INFO.name}<br />{COMPANY_INFO.address}<br />電話 0289-62-0511（平日8:00〜17:00）</p>
  </div>
);