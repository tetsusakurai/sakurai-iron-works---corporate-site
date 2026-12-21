import { useEffect, useState } from 'react';
import { ONLINE_ORDER_NAV, PUBLIC_SERVICE_LINKS } from '../constants';

export interface PublishedServiceNav {
  slug: string;
  label: string;
  enLabel: string;
}

/** 公開サービス一覧（API失敗時は constants のフォールバック） */
export function usePublishedServices(): PublishedServiceNav[] {
  const fallbackNav = (): PublishedServiceNav[] => {
    const slug = PUBLIC_SERVICE_LINKS[0]?.slug ?? 'kurozome';
    return [{ slug, ...ONLINE_ORDER_NAV }];
  };

  const [items, setItems] = useState<PublishedServiceNav[]>(fallbackNav);

  useEffect(() => {
    fetch('/api/orders/published.php')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.services) && data.services.length > 0) {
          const first = data.services[0] as {
            slug: string;
            navLabel?: string;
            navEnLabel?: string;
          };
          setItems([
            {
              slug: first.slug,
              label: first.navLabel?.trim() || ONLINE_ORDER_NAV.label,
              enLabel: first.navEnLabel?.trim() || ONLINE_ORDER_NAV.enLabel,
            },
          ]);
        }
      })
      .catch(() => undefined);
  }, []);

  return items;
}