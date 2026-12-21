import { Page } from '../types';

export type MemberScreen = 'login' | 'register' | 'mypage' | 'password-reset';

export type SiteLocation =
  | { type: 'page'; page: Page }
  | { type: 'service'; slug: string; screen: 'intro' | 'order' }
  | { type: 'member'; screen: MemberScreen }
  | { type: 'legal'; doc: 'privacy' | 'tokushoho' };

const MEMBER_PATHS: Record<MemberScreen, string> = {
  login: '/login',
  register: '/register',
  mypage: '/mypage',
  'password-reset': '/password-reset',
};

const PAGE_PATHS: Record<Page, string> = {
  [Page.TOP]: '/',
  [Page.COMPANY]: '/company',
  [Page.EQUIPMENT]: '/equipment',
  [Page.SERVICES]: '/services',
  [Page.CONTACT]: '/contact',
};

const PATH_TO_PAGE: Record<string, Page> = Object.fromEntries(
  Object.entries(PAGE_PATHS).map(([page, path]) => [path, page as Page])
) as Record<string, Page>;

export type NavigateQuery = Record<string, string | undefined>;

export function pathForLocation(loc: SiteLocation, query?: NavigateQuery): string {
  if (loc.type === 'page') {
    return PAGE_PATHS[loc.page] ?? '/';
  }
  if (loc.type === 'legal') {
    return loc.doc === 'privacy' ? '/legal/privacy' : '/legal/tokushoho';
  }
  if (loc.type === 'member') {
    return MEMBER_PATHS[loc.screen];
  }
  let base = loc.screen === 'order' ? `/${loc.slug}/order` : `/${loc.slug}`;
  if (query) {
    const q = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v != null && v !== '') q.set(k, v);
    });
    const s = q.toString();
    if (s) base += `?${s}`;
  }
  return base;
}

export function parsePathname(pathname: string): SiteLocation {
  const path = pathname.replace(/\/+$/, '') || '/';

  const page = PATH_TO_PAGE[path];
  if (page) {
    return { type: 'page', page };
  }
  if (path === '/legal/privacy') {
    return { type: 'legal', doc: 'privacy' };
  }
  if (path === '/legal/tokushoho') {
    return { type: 'legal', doc: 'tokushoho' };
  }
  const memberScreen = (Object.entries(MEMBER_PATHS) as [MemberScreen, string][]).find(
    ([, p]) => p === path
  )?.[0];
  if (memberScreen) {
    return { type: 'member', screen: memberScreen };
  }

  const orderMatch = path.match(/^\/([a-z0-9-]+)\/order$/);
  if (orderMatch) {
    return { type: 'service', slug: orderMatch[1], screen: 'order' };
  }
  const introMatch = path.match(/^\/([a-z0-9-]+)$/);
  if (introMatch && !PATH_TO_PAGE['/' + introMatch[1]]) {
    const slug = introMatch[1];
    if (!['assets', 'api', 'admin', 'login', 'register', 'mypage', 'password-reset'].includes(slug)) {
      return { type: 'service', slug, screen: 'intro' };
    }
  }

  return { type: 'page', page: Page.TOP };
}

export function navigateTo(loc: SiteLocation, replace = false, query?: NavigateQuery): void {
  const next = pathForLocation(loc, query);
  const current = window.location.pathname + window.location.search;
  if (current !== next) {
    if (replace) {
      window.history.replaceState(loc, '', next);
    } else {
      window.history.pushState(loc, '', next);
    }
  }
}

export { PAGE_PATHS };