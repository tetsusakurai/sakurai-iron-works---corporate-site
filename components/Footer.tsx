import React from 'react';
import { NavItem, Page } from '../types';
import { COMPANY_INFO } from '../constants';
import { usePublishedServices } from '../hooks/usePublishedServices';
import { SiteLocation } from '../lib/routing';

interface FooterProps {
    navItems: NavItem[];
    onNavigate: (page: Page) => void;
    onNavigateSite: (loc: SiteLocation) => void;
}

export const Footer: React.FC<FooterProps> = ({ navItems, onNavigate, onNavigateSite }) => {
  const publishedServices = usePublishedServices();
  return (
    <footer className="bg-black text-white py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row justify-between gap-8 sm:gap-12">
        
        <div className="space-y-4 sm:space-y-6">
          
          {/* <h2 className="text-2xl font-bold tracking-widest uppercase">
            SAKURAI-TEKKO-
          </h2> */}
          <address className="not-italic text-xs sm:text-sm text-gray-400 leading-relaxed sm:leading-loose">
            {COMPANY_INFO.name}<br/>
            {COMPANY_INFO.address}
          </address>
        </div>

        <div className="flex flex-wrap gap-8 sm:gap-12">
           <ul className="space-y-3 sm:space-y-4">
             {navItems.map((item) => (
                <li key={item.id}>
                  <button 
                    onClick={() => onNavigate(item.id)}
                    className="text-gray-400 hover:text-white active:text-white transition-colors text-xs sm:text-sm font-oswald tracking-wide uppercase touch-manipulation py-1"
                  >
                    {item.enLabel}
                  </button>
                </li>
             ))}
             {publishedServices.map((svc) => (
               <li key={svc.slug}>
                 <button
                   type="button"
                   onClick={() => onNavigateSite({ type: 'service', slug: svc.slug, screen: 'intro' })}
                   className="text-gray-400 hover:text-white text-xs sm:text-sm font-oswald tracking-wide uppercase touch-manipulation py-1"
                 >
                   {svc.enLabel}
                 </button>
               </li>
             ))}
           </ul>
           <ul className="space-y-3 text-xs text-gray-500">
             <li>
               <button type="button" className="hover:text-white" onClick={() => onNavigateSite({ type: 'legal', doc: 'privacy' })}>個人情報の取扱い</button>
             </li>
             <li>
               <button type="button" className="hover:text-white" onClick={() => onNavigateSite({ type: 'legal', doc: 'tokushoho' })}>特定商取引法に基づく表記</button>
             </li>
           </ul>
        </div>
      </div>
      {/* <div className="max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-gray-800 text-xs text-center md:text-left text-gray-600">
        &copy; {new Date().getFullYear()} SAKURAI-TEKKO-. All Rights Reserved.
      </div> */}
    </footer>
  );
};
