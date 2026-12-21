import React, { useEffect, useState } from 'react';
import { Phone, ArrowRight } from 'lucide-react';
import { fetchService } from '../../lib/ordersApi';
import { SiteLocation } from '../../lib/routing';
import { ServiceConditions } from '../../components/service/ServiceConditions';

interface Props {
  slug: string;
  onNavigate: (loc: SiteLocation) => void;
}

export const ServiceIntroPage: React.FC<Props> = ({ slug, onNavigate }) => {
  const [meta, setMeta] = useState<Awaited<ReturnType<typeof fetchService>> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchService(slug)
      .then(setMeta)
      .catch((e) => setError(e instanceof Error ? e.message : '読み込みに失敗しました'));
  }, [slug]);

  if (error) {
    return <div className="pt-24 px-4 text-center text-red-600">{error}</div>;
  }
  if (!meta) {
    return <div className="pt-24 px-4 text-center text-gray-500">読み込み中…</div>;
  }

  const { service, cutoffTime, shippingInboundBusinessDays } = meta;

  return (
    <div className="pt-24 pb-16">
      <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        {service.navEnLabel && (
          <p className="text-sm tracking-widest text-gray-500 font-oswald">{service.navEnLabel}</p>
        )}
        <h1 className="text-3xl sm:text-4xl font-mincho font-semibold">{service.name}</h1>
        {service.tagline && <p className="text-gray-700 leading-relaxed">{service.tagline}</p>}

        <ServiceConditions
          service={service}
          cutoffTime={cutoffTime}
          shippingInboundBusinessDays={shippingInboundBusinessDays}
        />

        {service.introHtml ? (
          <div
            className="prose prose-sm max-w-none text-gray-700 service-intro-html"
            dangerouslySetInnerHTML={{ __html: service.introHtml }}
          />
        ) : null}

        <section className="text-sm text-gray-700 space-y-2">
          <h2 className="text-lg font-bold text-black">受渡・お支払い（共通）</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>工場持込・引取（平日8:00〜17:00）または宅配便（送料は往復ともお客様負担）</li>
            <li>法人：請求書払い／個人・初回：銀行振込前払い（持込時は現金可）</li>
          </ul>
        </section>

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'service', slug, screen: 'order' })}
            className="inline-flex items-center justify-center gap-2 bg-black text-white px-6 py-3 rounded touch-manipulation"
          >
            お申し込みフォームへ
            <ArrowRight className="w-4 h-4" />
          </button>
          <a href="tel:0289620511" className="inline-flex items-center justify-center gap-2 border border-gray-300 px-6 py-3 rounded">
            <Phone className="w-4 h-4" />
            0289-62-0511（平日8:00〜17:00）
          </a>
        </div>
      </section>
    </div>
  );
};