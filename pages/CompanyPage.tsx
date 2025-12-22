import React from 'react';
import { COMPANY_INFO } from '../constants';

export const CompanyPage: React.FC = () => {
  return (
    <div className="pt-16 sm:pt-20 min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gray-50 py-12 sm:py-16 md:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-mincho font-medium mb-3 sm:mb-4">会社案内</h1>
          <p className="font-oswald text-gray-400 tracking-widest text-xs sm:text-sm">COMPANY PROFILE</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-24">
        
        {/* Philosophy */}
        <section className="mb-16 sm:mb-24 md:mb-32">
           <h2 className="text-base sm:text-lg font-oswald tracking-widest text-gray-400 mb-8 sm:mb-12">PHILOSOPHY</h2>
           <div className="relative py-6 sm:py-8 md:py-12 px-4 sm:px-6 md:px-8 border-l-2 sm:border-l border-black">
             <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-mincho font-medium mb-6 sm:mb-8 md:mb-10 leading-relaxed">
               「精度」という誠実さを、<br className="hidden sm:block"/>社会へ。
             </h3>
             <p className="text-gray-600 leading-7 sm:leading-8 md:leading-9 font-mincho text-justify text-sm sm:text-base">
               私たちは、単に金属を加工しているわけではありません。<br className="hidden sm:block"/>
               お客様の「作りたい」という想いを、0.01ミリ単位の精度で具現化すること。<br className="hidden sm:block"/>
               それが、櫻井鉄工所の提供する価値です。<br className="hidden sm:block"/>
               技術の研鑽を止めることなく、常に製造業の未来を支える存在であり続けます。
             </p>
           </div>
        </section>

        {/* Message */}
        <section className="mb-16 sm:mb-24 md:mb-32">
          <h2 className="text-base sm:text-lg font-oswald tracking-widest text-gray-400 mb-6 sm:mb-8">MESSAGE</h2>
          <h3 className="text-xl sm:text-2xl font-mincho font-medium mb-4 sm:mb-6 md:mb-8">代表挨拶</h3>
          
          <div className="flex flex-row md:flex-row gap-4 sm:gap-6 md:gap-16 items-start">
            {/* デスクトップでは写真を表示 */}
            <div className="hidden md:block w-20 sm:w-24 md:w-2/12 shrink-0">
               <div className="relative aspect-[3/4] bg-gray-100 flex items-center justify-center overflow-hidden rounded-sm">
                  <div className="absolute inset-0 opacity-10" 
                       style={{ 
                         backgroundImage: 'radial-gradient(circle at 2px 2px, black 1px, transparent 0)',
                         backgroundSize: '20px 20px'
                       }}>
                  </div>
                  <div className="absolute top-2 left-2 sm:top-4 sm:left-4 w-full h-full border border-gray-200 -z-10"></div>
                  
                  {/* CEO Photo */}
                  <img 
                    src="/CEO.jpg" 
                    alt="代表取締役" 
                    className="relative z-10 w-full h-full object-cover"
                  />
               </div>
            </div>
            <div className="flex-1 md:w-10/12">
              <div className="space-y-4 sm:space-y-6 text-gray-600 leading-7 sm:leading-8 font-mincho text-justify text-sm sm:text-base">
                 <p>
                   平素より格別のご高配を賜り、厚く御礼申し上げます。
                 </p>
                 <p>
                   当社の強みは「生産技術設備作成」におけるトータルソリューションです。
                   設計段階からの提案、圧倒的精度の組み立て、そして納品後のメンテナンスまで、
                   一貫して責任を持つことでお客様との信頼関係を築いてまいりました。
                 </p>
                 <p>
                   近年、製造業界はデジタル変革の波に直面しています。
                   しかし、どんなにAIや自動化が進んでも、最後の「微調整」や「創造的な解決策」には
                   人の手が不可欠です。私たちはデジタル技術とアナログな感性を融合させ、
                   新しい時代の鉄工所として進化を続けてまいります。
                 </p>
                 {/* スマホでは署名の左に写真を配置 */}
                 <div className="flex items-center justify-between gap-3 sm:gap-4 mt-8 sm:mt-12">
                   {/* スマホのみ表示する写真 */}
                   <div className="w-16 sm:w-20 md:hidden shrink-0">
                      <div className="relative aspect-[3/4] bg-gray-100 flex items-center justify-center overflow-hidden rounded-sm">
                         <div className="absolute inset-0 opacity-10" 
                              style={{ 
                                backgroundImage: 'radial-gradient(circle at 2px 2px, black 1px, transparent 0)',
                                backgroundSize: '20px 20px'
                              }}>
                         </div>
                         <div className="absolute top-1 left-1 w-full h-full border border-gray-200 -z-10"></div>
                         
                         {/* CEO Photo */}
                         <img 
                           src="/CEO.jpg" 
                           alt="代表取締役" 
                           className="relative z-10 w-full h-full object-cover"
                         />
                      </div>
                   </div>
                   <p className="font-mincho text-black text-lg sm:text-xl md:text-2xl">
                     {COMPANY_INFO.ceo}
                   </p>
                 </div>
              </div>
            </div>
          </div>
        </section>

        {/* Outline */}
        <section>
          <h2 className="text-base sm:text-lg font-oswald tracking-widest text-gray-400 mb-8 sm:mb-12">OUTLINE</h2>
           <dl className="grid grid-cols-1 md:grid-cols-[160px_1fr]">
             <dt className="py-4 sm:py-5 font-mincho text-gray-500 border-t border-gray-100 text-sm sm:text-base">会社名</dt>
             <dd className="py-4 sm:py-5 font-mincho border-t border-gray-100 text-sm sm:text-base">{COMPANY_INFO.name}</dd>

             <dt className="py-4 sm:py-5 font-mincho text-gray-500 border-t border-gray-100 text-sm sm:text-base">代表者</dt>
             <dd className="py-4 sm:py-5 font-mincho border-t border-gray-100 text-sm sm:text-base">{COMPANY_INFO.ceo}</dd>

             <dt className="py-4 sm:py-5 font-mincho text-gray-500 border-t border-gray-100 text-sm sm:text-base">所在地</dt>
             <dd className="py-4 sm:py-5 font-mincho border-t border-gray-100 text-sm sm:text-base">
               {COMPANY_INFO.address}<br/>
               <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="text-xs text-gray-400 underline mt-2 inline-block hover:text-black active:text-black touch-manipulation">Google Maps</a>
             </dd>

             <dt className="py-4 sm:py-5 font-mincho text-gray-500 border-t border-gray-100 text-sm sm:text-base">設立</dt>
             <dd className="py-4 sm:py-5 font-mincho border-t border-gray-100 text-sm sm:text-base">{COMPANY_INFO.established}</dd>

             {/* <dt className="py-5 font-mincho text-gray-500 border-t border-gray-100">資本金</dt>
             <dd className="py-5 font-mincho border-t border-gray-100">{COMPANY_INFO.capital}</dd> */}

             <dt className="py-4 sm:py-5 font-mincho text-gray-500 border-t border-gray-100 border-b text-sm sm:text-base">事業内容</dt>
             <dd className="py-4 sm:py-5 font-mincho border-t border-gray-100 border-b text-sm sm:text-base">{COMPANY_INFO.business}</dd>
           </dl>
        </section>

      </div>
    </div>
  );
};