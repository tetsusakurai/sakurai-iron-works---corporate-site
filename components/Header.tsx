import React, { useState } from 'react';
import { Page } from '../types';
import { NAV_ITEMS, LOGO_PATH } from '../constants';
import { usePublishedServices } from '../hooks/usePublishedServices';
import { Menu, X } from 'lucide-react';
import { SiteLocation } from '../lib/routing';

interface HeaderProps {
  activePage: Page;
  location: SiteLocation;
  onNavigate: (loc: SiteLocation) => void;
  onNavigatePage: (page: Page) => void;
}

export const Header: React.FC<HeaderProps> = ({ activePage, location, onNavigate, onNavigatePage }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const publishedServices = usePublishedServices();

  const onlineOrderNavActive = location.type === 'service';

  return (
    <header className="fixed top-0 left-0 w-full z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        <div
          className="cursor-pointer flex items-center gap-2 active:opacity-70 transition-opacity touch-manipulation"
          onClick={() => onNavigatePage(Page.TOP)}
        >
          {LOGO_PATH && (
            <img src={LOGO_PATH} alt="櫻井鉄工所" className="h-6 sm:h-8 w-auto object-contain" />
          )}
          <span className="text-base sm:text-lg font-bold tracking-widest">櫻井鉄工所</span>
        </div>

        <nav className="hidden lg:flex gap-6 xl:gap-8 items-end">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigatePage(item.id)}
              className={`group relative py-2 text-sm font-medium tracking-wider transition-colors duration-300 ${
                activePage === item.id ? 'text-black' : 'text-gray-500 hover:text-black'
              }`}
            >
              <span className="font-oswald">{item.enLabel}</span>
              <span className="block text-[10px] text-gray-400 group-hover:text-black transition-colors">
                {item.label}
              </span>
              <span
                className={`absolute bottom-0 left-0 h-[2px] bg-black transition-all duration-300 ${
                  activePage === item.id ? 'w-full' : 'w-0 group-hover:w-full'
                }`}
              />
            </button>
          ))}
          {publishedServices.map((svc) => (
            <button
              key={svc.slug}
              onClick={() => onNavigate({ type: 'service', slug: svc.slug, screen: 'intro' })}
              className={`group relative py-2 text-sm font-medium tracking-wider transition-colors duration-300 ${
                onlineOrderNavActive ? 'text-black' : 'text-gray-500 hover:text-black'
              }`}
            >
              <span className="font-oswald">{svc.enLabel}</span>
              <span className="block text-[10px] text-gray-400 group-hover:text-black transition-colors">
                {svc.label}
              </span>
              <span
                className={`absolute bottom-0 left-0 h-[2px] bg-black transition-all duration-300 ${
                  onlineOrderNavActive ? 'w-full' : 'w-0 group-hover:w-full'
                }`}
              />
            </button>
          ))}
          <button
            type="button"
            onClick={() => onNavigate({ type: 'member', screen: 'mypage' })}
            className="group relative py-2 text-sm font-medium tracking-wider text-gray-500 hover:text-black transition-colors"
          >
            <span className="font-oswald">MEMBER</span>
            <span className="block text-[10px] text-gray-400 group-hover:text-black transition-colors">
              会員・マイページ
            </span>
          </button>
        </nav>

        <button
          className="lg:hidden p-2 -mr-2 active:opacity-70 transition-opacity touch-manipulation"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="メニュー"
        >
          {mobileMenuOpen ? <X className="w-6 h-6 text-black" /> : <Menu className="w-6 h-6 text-black" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-16 sm:top-20 left-0 w-full bg-white border-b border-gray-200 shadow-xl animate-slideDown max-h-[70vh] overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onNavigatePage(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`text-left py-4 px-4 -mx-4 rounded-lg transition-colors touch-manipulation ${
                  activePage === item.id ? 'bg-gray-50 text-black' : 'text-gray-700 active:bg-gray-50'
                }`}
              >
                <span className="block font-oswald text-base sm:text-lg mb-1">{item.enLabel}</span>
                <span className="text-xs sm:text-sm text-gray-500">{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onNavigate({ type: 'member', screen: 'mypage' });
                setMobileMenuOpen(false);
              }}
              className="text-left py-4 px-4 -mx-4 rounded-lg transition-colors touch-manipulation text-gray-700 active:bg-gray-50"
            >
              <span className="block font-oswald text-base mb-1">MEMBER</span>
              <span className="text-xs text-gray-500">会員・マイページ</span>
            </button>
            {publishedServices.map((svc) => (
              <button
                key={svc.slug}
                onClick={() => {
                  onNavigate({ type: 'service', slug: svc.slug, screen: 'intro' });
                  setMobileMenuOpen(false);
                }}
                className={`text-left py-4 px-4 -mx-4 rounded-lg touch-manipulation ${
                  onlineOrderNavActive ? 'bg-gray-50 text-black' : 'text-gray-700'
                }`}
              >
                <span className="block font-oswald text-base mb-1">{svc.enLabel}</span>
                <span className="text-xs text-gray-500">{svc.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};