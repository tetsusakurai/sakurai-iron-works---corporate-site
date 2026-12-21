import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Phone } from 'lucide-react';
import { DeliveryCalendar } from '../../components/orders/DeliveryCalendar';
import { ServiceEssentialsTable } from '../../components/service/ServiceEssentialsTable';
import { ServiceKeyPoints } from '../../components/service/ServiceKeyPoints';
import { ServicePriceLead } from '../../components/service/ServicePriceLead';
import { fetchService } from '../../lib/ordersApi';
import { NavigateQuery, SiteLocation } from '../../lib/routing';

interface Props {
  slug: string;
  onNavigate: (loc: SiteLocation, query?: NavigateQuery) => void;
}

const ApplyButton: React.FC<{ onClick: () => void; className?: string }> = ({ onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-black text-white text-base font-semibold px-8 py-3.5 min-h-[48px] rounded-lg shadow-md hover:bg-gray-900 touch-manipulation ${className}`}
  >
    黒染めを申し込む
    <ArrowRight className="w-5 h-5" />
  </button>
);

export const ServiceIntroPage: React.FC<Props> = ({ slug, onNavigate }) => {
  const [meta, setMeta] = useState<Awaited<ReturnType<typeof fetchService>> | null>(null);
  const [error, setError] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'pickup' | 'shipping'>('pickup');
  const [pickedDate, setPickedDate] = useState('');

  useEffect(() => {
    fetchService(slug)
      .then(setMeta)
      .catch((e) => setError(e instanceof Error ? e.message : '読み込みに失敗しました'));
  }, [slug]);

  const minDeliveryDate = useMemo(() => {
    if (!meta) return '';
    return meta.minDeliveryDateByMethod[deliveryMethod];
  }, [meta, deliveryMethod]);

  const goOrder = (date?: string) => {
    const q: NavigateQuery = { method: deliveryMethod };
    if (date) q.date = date;
    onNavigate({ type: 'service', slug, screen: 'order' }, q);
  };

  const onMethodChange = (method: 'pickup' | 'shipping') => {
    setDeliveryMethod(method);
    setPickedDate('');
  };

  if (error) {
    return <div className="pt-24 px-4 text-center text-red-600">{error}</div>;
  }
  if (!meta) {
    return <div className="pt-24 px-4 text-center text-gray-500">読み込み中…</div>;
  }

  const { service, cutoffTime } = meta;

  return (
    <div className="pt-24 pb-16">
      <section className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-mincho font-semibold">{service.name}</h1>
          <p className="text-gray-800 leading-relaxed">
            鉄鋼部品の黒染め（四三酸化鉄皮膜）を受け付けています。カレンダーで希望納品日を選び、そのままお申し込みへ進めます。
          </p>
        </div>

        {new URLSearchParams(window.location.search).get('payment') === 'success' && (
          <p className="text-sm font-semibold text-green-900 bg-green-50 border border-green-200 rounded-lg p-3">
            クレジットカード決済を受け付けました。お支払い確認後に作業・発送いたします。
          </p>
        )}
        {new URLSearchParams(window.location.search).get('payment') === 'cancel' && (
          <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
            決済は完了していません。メール内の決済リンクから再度お手続きいただけます。
          </p>
        )}

        <ServiceKeyPoints service={service} />
        <ServicePriceLead service={service} />

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-gray-800">受渡方法（選ぶと最短の希望日が変わります）</legend>
          <div className="flex flex-col sm:flex-row gap-2">
            <label
              className={`flex-1 flex items-center gap-2 border rounded-lg px-4 py-3 min-h-[48px] cursor-pointer touch-manipulation ${deliveryMethod === 'pickup' ? 'border-black bg-gray-50' : 'border-gray-200'}`}
            >
              <input type="radio" name="intro_delivery" checked={deliveryMethod === 'pickup'} onChange={() => onMethodChange('pickup')} />
              工場持込・引取
            </label>
            <label
              className={`flex-1 flex items-center gap-2 border rounded-lg px-4 py-3 min-h-[48px] cursor-pointer touch-manipulation ${deliveryMethod === 'shipping' ? 'border-black bg-gray-50' : 'border-gray-200'}`}
            >
              <input type="radio" name="intro_delivery" checked={deliveryMethod === 'shipping'} onChange={() => onMethodChange('shipping')} />
              宅配便（送料お客様負担）
            </label>
          </div>
        </fieldset>

        <DeliveryCalendar
          slug={slug}
          deliveryMethod={deliveryMethod}
          value={pickedDate}
          minDeliveryDate={minDeliveryDate}
          emphasize
          onChange={setPickedDate}
          onDateCommit={(d) => goOrder(d)}
        />

        <ServiceEssentialsTable service={service} cutoffTime={cutoffTime} stripeConfigured={meta.stripeConfigured} />

        <p className="text-sm text-gray-600">
          脱脂・防錆油塗布は料金に含みます。錆取り・マスキングは別料金（要相談）。
        </p>
        <p className="text-sm text-gray-600">
          会員登録すると申込時に連絡先が自動入力されます（ゲスト申込も可）。{' '}
          <button type="button" className="underline" onClick={() => onNavigate({ type: 'member', screen: 'register' })}>
            会員登録
          </button>
          {' / '}
          <button type="button" className="underline" onClick={() => onNavigate({ type: 'member', screen: 'login' })}>
            ログイン
          </button>
        </p>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center pt-2">
          <ApplyButton onClick={() => goOrder(pickedDate || undefined)} className="flex-1" />
          <a
            href="tel:0289620511"
            className="inline-flex items-center justify-center gap-2 border border-gray-300 px-6 py-3 min-h-[48px] rounded-lg text-sm touch-manipulation"
          >
            <Phone className="w-4 h-4" />
            0289-62-0511
          </a>
        </div>
      </section>
    </div>
  );
};