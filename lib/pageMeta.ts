import { SiteLocation } from './routing';

const BASE_TITLE = '櫻井鉄工所 - SAKURAI-TEKKO-';

export function metaForLocation(loc: SiteLocation): { title: string; description: string } {
  if (loc.type === 'service' && loc.slug === 'kurozome') {
    if (loc.screen === 'order') {
      return {
        title: `黒染めのお申し込み | ${BASE_TITLE}`,
        description:
          '鉄鋼部品の黒染め加工をWebからお申し込みいただけます。800円/kg（税別）でその場見積。希望納品日を選び、重量・個数を入力してください。',
      };
    }
    return {
      title: `黒染め（四三酸化鉄被膜）オンライン受注 | ${BASE_TITLE}`,
      description:
        '鉄鋼部品の黒染め加工をオンラインで受付。850×850×1000mm・1個5kgまで。800円/kg（税別）でWeb見積。希望納品日をカレンダーで選んでお申し込みください。',
    };
  }
  if (loc.type === 'member') {
    return {
      title: `会員ページ | ${BASE_TITLE}`,
      description: '櫻井鉄工所の会員登録・ログイン・マイページです。',
    };
  }
  if (loc.type === 'legal') {
    if (loc.doc === 'privacy') {
      return {
        title: `個人情報の取扱い | ${BASE_TITLE}`,
        description: '櫻井鉄工所における個人情報の取扱いについて。',
      };
    }
    return {
      title: `特定商取引法に基づく表記 | ${BASE_TITLE}`,
      description: '櫻井鉄工所の特定商取引法に基づく表記です。',
    };
  }
  return {
    title: `${BASE_TITLE} | 栃木県鹿沼市の鉄工所`,
    description:
      '有限会社櫻井鉄工所は栃木県鹿沼市で生産技術設備作成・産業用機械設計・組立を手がける鉄工所です。',
  };
}

export function applyPageMeta(loc: SiteLocation): void {
  const { title, description } = metaForLocation(loc);
  document.title = title;
  const el = document.querySelector('meta[name="description"]');
  if (el) el.setAttribute('content', description);
}