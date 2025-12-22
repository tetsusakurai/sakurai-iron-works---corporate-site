import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LoadingScreen } from './components/LoadingScreen';
import { TransitionOverlay } from './components/TransitionOverlay';
import { TopPage } from './pages/TopPage';
import { CompanyPage } from './pages/CompanyPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { BusinessPage } from './pages/BusinessPage';
import { ContactPage } from './pages/ContactPage';
import { Page } from './types';
import { NAV_ITEMS } from './constants';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<Page>(Page.TOP);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Handle navigation with transition effect
  const handleNavigate = (page: Page) => {
    if (page === currentPage || isTransitioning) return;

    setIsTransitioning(true);
    
    // Halfway through the animation (which takes 1000ms total), swap the page
    setTimeout(() => {
      setCurrentPage(page);
      window.scrollTo(0, 0);
    }, 500);

    // End transition
    setTimeout(() => {
      setIsTransitioning(false);
    }, 1000);
  };

  const renderPage = () => {
    switch (currentPage) {
      case Page.TOP:
        return <TopPage onNavigate={handleNavigate} />;
      case Page.COMPANY:
        return <CompanyPage />;
      case Page.EQUIPMENT:
        return <EquipmentPage onNavigate={handleNavigate} />;
      case Page.SERVICES:
        return <BusinessPage />;
      case Page.CONTACT:
        return <ContactPage />;
      default:
        return <TopPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-900 bg-white">
      {/* Initial Loading Screen */}
      {loading && <LoadingScreen onComplete={() => setLoading(false)} />}

      {/* Page Content (hidden during load) */}
      {!loading && (
        <>
          <Header activePage={currentPage} onNavigate={handleNavigate} />
          
          <main className="flex-grow w-full relative">
             {renderPage()}
          </main>

          <Footer navItems={NAV_ITEMS} onNavigate={handleNavigate} />
          
          {/* Global Transition Overlay */}
          <TransitionOverlay isActive={isTransitioning} />
        </>
      )}
    </div>
  );
}
