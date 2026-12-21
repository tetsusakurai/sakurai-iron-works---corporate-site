import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LoadingScreen } from './components/LoadingScreen';
import { TransitionOverlay } from './components/TransitionOverlay';
import { TopPage } from './pages/TopPage';
import { CompanyPage } from './pages/CompanyPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { BusinessPage } from './pages/BusinessPage';
import { ContactPage } from './pages/ContactPage';
import { ServiceIntroPage } from './pages/service/ServiceIntroPage';
import { ServiceOrderPage } from './pages/service/ServiceOrderPage';
import { PrivacyPolicyPage } from './pages/legal/PrivacyPolicyPage';
import { TokushohoPage } from './pages/legal/TokushohoPage';
import { MemberPage } from './pages/member/MemberPage';
import { Page } from './types';
import { NAV_ITEMS } from './constants';
import { applyPageMeta } from './lib/pageMeta';
import { NavigateQuery, SiteLocation, navigateTo, parsePathname } from './lib/routing';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState<SiteLocation>(() =>
    typeof window !== 'undefined' ? parsePathname(window.location.pathname) : { type: 'page', page: Page.TOP }
  );
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const onPop = () => setLocation(parsePathname(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    applyPageMeta(location);
  }, [location]);

  const locationKey = (loc: SiteLocation) => {
    if (loc.type === 'page') return `p:${loc.page}`;
    if (loc.type === 'legal') return `l:${loc.doc}`;
    if (loc.type === 'member') return `m:${loc.screen}`;
    return `s:${loc.slug}:${loc.screen}`;
  };

  const handleNavigate = useCallback(
    (next: SiteLocation, query?: NavigateQuery) => {
      if (isTransitioning || locationKey(location) === locationKey(next)) return;
      setIsTransitioning(true);
      setTimeout(() => {
        navigateTo(next, false, query);
        setLocation(next);
        window.scrollTo(0, 0);
      }, 500);
      setTimeout(() => setIsTransitioning(false), 1000);
    },
    [isTransitioning, location]
  );

  const handleNavigatePage = useCallback(
    (page: Page) => handleNavigate({ type: 'page', page }),
    [handleNavigate]
  );

  const renderContent = () => {
    if (location.type === 'member') {
      return <MemberPage screen={location.screen} onNavigate={handleNavigate} />;
    }
    if (location.type === 'legal') {
      return location.doc === 'privacy' ? <PrivacyPolicyPage /> : <TokushohoPage />;
    }
    if (location.type === 'service') {
      return location.screen === 'order' ? (
        <ServiceOrderPage slug={location.slug} onNavigate={handleNavigate} />
      ) : (
        <ServiceIntroPage slug={location.slug} onNavigate={handleNavigate} />
      );
    }
    switch (location.page) {
      case Page.TOP:
        return <TopPage onNavigate={handleNavigatePage} />;
      case Page.COMPANY:
        return <CompanyPage />;
      case Page.EQUIPMENT:
        return <EquipmentPage onNavigate={handleNavigatePage} />;
      case Page.SERVICES:
        return <BusinessPage />;
      case Page.CONTACT:
        return <ContactPage />;
      default:
        return <TopPage onNavigate={handleNavigatePage} />;
    }
  };

  const headerActivePage = location.type === 'page' ? location.page : Page.TOP;

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-900 bg-white">
      {loading && <LoadingScreen onComplete={() => setLoading(false)} />}

      {!loading && (
        <>
          <Header
            activePage={headerActivePage}
            location={location}
            onNavigate={handleNavigate}
            onNavigatePage={handleNavigatePage}
          />

          <main className="flex-grow w-full relative">{renderContent()}</main>

          <Footer navItems={NAV_ITEMS} onNavigate={handleNavigatePage} onNavigateSite={handleNavigate} />

          <TransitionOverlay isActive={isTransitioning} />
        </>
      )}
    </div>
  );
}