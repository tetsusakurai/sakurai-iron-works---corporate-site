import { useEffect, useState } from 'react';
import { PUBLIC_SERVICE_LINKS } from '../constants';

export interface PublishedServiceNav {
  slug: string;
  label: string;
  enLabel: string;
}

/** 公開サービス一覧（API失敗時は constants のフォールバック） */
export function usePublishedServices(): PublishedServiceNav[] {
  const [items, setItems] = useState<PublishedServiceNav[]>(
    PUBLIC_SERVICE_LINKS.map((s) => ({ slug: s.slug, label: s.label, enLabel: s.enLabel }))
  );

  useEffect(() => {
    fetch('/api/orders/published.php')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.services) && data.services.length > 0) {
          setItems(
            data.services.map((s: { slug: string; name: string; navEnLabel: string }) => ({
              slug: s.slug,
              label: s.name,
              enLabel: s.navEnLabel,
            }))
          );
        }
      })
      .catch(() => undefined);
  }, []);

  return items;
}