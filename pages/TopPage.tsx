import React, { useState, useRef, useEffect } from 'react';
import { BinaryText } from '../components/BinaryText';
import { ScrollBinaryText } from '../components/ScrollBinaryText';
import { ArrowRight } from 'lucide-react';
import { Page } from '../types';

interface TopPageProps {
  onNavigate: (page: Page) => void;
}

// Fixed Background: Digital Rain (White Theme)
const BackgroundRain = () => (
  <div className="absolute inset-0 overflow-hidden bg-white">
    {/* Grid Overlay for Texture */}
    <div
      className="absolute inset-0 opacity-30"
      style={{
        backgroundImage: `linear-gradient(#eee 1px, transparent 1px), linear-gradient(90deg, #eee 1px, transparent 1px)`,
        backgroundSize: '40px 40px'
      }}
    />

    {/* Falling Lines */}
    {Array.from({ length: 40 }).map((_, i) => (
      <div
        key={i}
        className="absolute w-[1px] bg-gradient-to-b from-transparent via-black/20 to-transparent animate-fall"
        style={{
          left: `${i * 2.5}%`,
          height: `${Math.random() * 30 + 20}%`,
          animationDuration: `${Math.random() * 3 + 2}s`,
          animationDelay: `${Math.random() * 5}s`,
        }}
      >
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] text-black/40 font-mono writing-vertical-rl">
          {Math.random() > 0.5 ? '1' : '0'}
        </div>
      </div>
    ))}

    {/* Horizontal Scan lines */}
    <div className="absolute inset-0 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAABkCAYAAABHPwvOAAAABGdBTUEAALGPC/xhBQAAAAlwSFlzAAAOwgAADsIBFShKgAAAADxjURBVHjaY2ZgYGD4//8/gw6YYUAxIwMDKMnIwAAyEiEATgKJBrgAmA4YQDcABYyQkQG3C0YtGLVg1AIAIeQyC9d+vW0AAAAASUVORK5CYII=')] opacity-5 pointer-events-none mix-blend-multiply"></div>
  </div>
);

export const TopPage: React.FC<TopPageProps> = ({ onNavigate }) => {
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const [isSmallViewport, setIsSmallViewport] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // 画面サイズの監視
  useEffect(() => {
    const checkViewport = () => {
      setIsSmallViewport(window.innerHeight <= 650);
    };
    
    checkViewport();
    window.addEventListener('resize', checkViewport);
    
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !shouldAnimate) {
            setShouldAnimate(true);
          }
        });
      },
      {
        threshold: 0.1, // セクションの10%が表示されたら発火
      }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, [shouldAnimate]);

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className={`relative ${isSmallViewport ? 'min-h-screen' : 'h-screen'} w-full flex ${isSmallViewport ? 'items-start' : 'items-center'} justify-center overflow-hidden bg-white text-gray-900 transition-all duration-1000`}>

        {/* Dynamic Background */}
        <div className="absolute inset-0 z-0">
          <BackgroundRain />

          {/* Vignette Overlay (White fade) */}
          <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white opacity-80 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-transparent to-white opacity-60 pointer-events-none" />
        </div>

        {/* Hero Content */}
        <div className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 w-full ${isSmallViewport ? 'pt-20 sm:pt-24' : 'pt-24 sm:pt-20'} pb-20`}>
          <h2 className="font-oswald text-[10px] sm:text-xs md:text-sm tracking-[0.3em] sm:tracking-[0.5em] text-gray-400 mb-4 sm:mb-6 animate-pulse">
            TOCHIGI / KANUMA 
          </h2>

            <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-7xl font-bold leading-tight mb-6 sm:mb-8 font-mincho text-black">
            <div className="flex flex-col gap-1 sm:gap-2">
              <BinaryText text="思いを預けてください。" speed={40} delay={500} className="block" />
              <BinaryText text="形にするのは私たちです。" speed={40} delay={1500} className="block text-gray-600" />
            </div>
          </h1>

            <div className="relative py-6 sm:py-8 md:py-12 px-4 sm:px-6 md:px-8 border-l-2 sm:border-l border-black mb-6 sm:mb-8">
             
              <p className="text-gray-600 leading-7 sm:leading-8 md:leading-9 font-mincho text-justify text-sm sm:text-base">
                図面には描かれない「情熱」や「こだわり」まで、私たちにお任せください。<br className="hidden sm:block" />
                櫻井鉄工所は、単に金属を加工するだけの工場ではありません。<br className="hidden sm:block" />
                お客様の頭の中にあるイメージを、確かな技術と経験で受け止め、<br className="hidden sm:block" />
                手触りのある「現実」へと変換するパートナーであり続けます。
              </p>
            </div>

          <button
            onClick={() => onNavigate(Page.CONTACT)}
            className="group flex items-center justify-center sm:justify-start gap-3 sm:gap-4 border-2 sm:border border-black/80 px-6 sm:px-8 py-3 sm:py-4 hover:bg-black hover:text-white active:bg-black active:text-white transition-all duration-500 backdrop-blur-sm bg-white/50 text-sm sm:text-base min-h-[48px] touch-manipulation"
          >
            <span className="tracking-widest font-oswald">CONTACT US</span>
            <ArrowRight className="w-4 h-4 sm:w-4 sm:h-4 group-hover:translate-x-2 transition-transform" />
          </button>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16 sm:py-24 md:py-32 bg-white text-black relative z-10 overflow-hidden">
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.02] pointer-events-none">
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)`,
              backgroundSize: '40px 40px'
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="mb-12 sm:mb-16 md:mb-20">
            <span className="font-oswald text-[10px] sm:text-xs md:text-sm text-gray-400 tracking-[0.2em] sm:tracking-[0.3em] block mb-3 sm:mb-4">事業紹介</span>
            <h3 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-mincho font-medium leading-tight mb-6 sm:mb-8">
              <ScrollBinaryText text="SERVICES" speed={40} delay={200} />
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-center">
              <p className="text-base sm:text-lg md:text-xl text-gray-600 leading-relaxed font-mincho">
                機械加工の技術とデジタル技術を融合させ、<br className="hidden sm:block" />
                お客様の課題を解決するトータルソリューションを提供しています。
              </p>
              {/* Concept Image - 補足資料 */}
              <div className="flex items-center justify-center lg:justify-end order-first lg:order-last">
                <div className="relative w-full max-w-md">
                  <img 
                    src="/topimage.png" 
                    alt="デジタルと機械加工技術を融合させるイメージ図" 
                    className="w-full h-auto object-contain opacity-90"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Production Technology Service */}
            <div className="group relative bg-white border border-gray-200 p-6 sm:p-8 md:p-10 hover:border-black transition-all duration-700 overflow-hidden">
              {/* Subtle Background Pattern on Hover */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
                <div 
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)`,
                    backgroundSize: '30px 30px',
                    opacity: 0.02
                  }}
                />
              </div>

              {/* Service Number - Elegant Top Right */}
              <div className="absolute top-0 right-0 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center">
                <span className="font-oswald text-xs sm:text-sm text-gray-300 group-hover:text-gray-400 transition-colors duration-700">01</span>
              </div>
              

              <div className="relative z-10">
                <div className="mb-6 sm:mb-8">
                  <h4 className="font-oswald text-[10px] sm:text-xs text-gray-400 tracking-[0.15em] sm:tracking-[0.2em] mb-3 sm:mb-4 uppercase">Production Technology</h4>
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-mincho font-medium leading-tight mb-4 sm:mb-6">
                    生産技術設備の作製
                  </h3>
                </div>
                
                {/* Description - Refined Typography */}
                <p className="text-gray-600 leading-relaxed font-mincho text-justify text-sm sm:text-base">
                  お客様の要望を形にする設計段階から、最適なソリューションを提案します。
                  CAD/CAMシステムを活用した精密な設計により、高精度な機械を実現します。
                  最新鋭のマシニングセンタと熟練の技術により、ミクロン単位の精度で部品を加工。
                  大型のマシニングセンタを有しており、大きいワーク（3200×1500mm）の加工設備も対応可能です。
                  設計から組立まで一貫した体制で、高品質な生産技術設備を納品します。
                </p>
              </div>

              {/* Elegant Bottom Border on Hover */}
              <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-black group-hover:w-full transition-all duration-700" />
            </div>

            {/* IT Software Service */}
            <div className="group relative bg-black border border-black p-6 sm:p-8 md:p-10 hover:border-gray-900 transition-all duration-700 overflow-hidden">
              {/* Subtle Background Pattern */}
              <div className="absolute inset-0 opacity-100">
                <div 
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
                    backgroundSize: '30px 30px',
                    opacity: 0.02
                  }}
                />
              </div>

              {/* Service Number - Elegant Top Right */}
              <div className="absolute top-0 right-0 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center">
                <span className="font-oswald text-xs sm:text-sm text-gray-500 group-hover:text-gray-400 transition-colors duration-700">02</span>
              </div>

              <div className="relative z-10">
                <div className="mb-6 sm:mb-8">
                  <h4 className="font-oswald text-[10px] sm:text-xs text-gray-400 tracking-[0.15em] sm:tracking-[0.2em] mb-3 sm:mb-4 uppercase">IT Software Service</h4>
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-mincho font-medium leading-tight mb-4 sm:mb-6 text-white">
                    ソフトウェアサービス
                  </h3>
                </div>
                
                {/* Description */}
                <p className="text-gray-300 leading-relaxed font-mincho text-justify mb-6 sm:mb-8 text-sm sm:text-base">
                  製造業のデジタル変革を支援するため、IT部門を設立し、
                  製造現場の課題を解決するソフトウェアを開発しています。
                </p>
                
                {/* Software List - Elegant Minimalist Style */}
                <div className="space-y-4 sm:space-y-5 pt-4 sm:pt-6 border-t border-gray-800">
                  <div>
                    <span className="font-oswald text-sm font-medium text-white block mb-1">DirectAssy</span>
                    <span className="text-xs text-gray-400 font-mincho leading-relaxed">
                      自動車部品製作工程の効率化と品質管理を支援
                    </span>
                  </div>
                  <div>
                    <a 
                      href="https://quick-result.com/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="font-oswald text-sm font-medium text-white block mb-1 hover:text-gray-300 active:text-gray-300 transition-colors cursor-pointer touch-manipulation"
                    >
                      QuickResult
                    </a>
                    <span className="text-xs text-gray-400 font-mincho leading-relaxed">
                      スポーツの「いま」をとどける特化型速報サイト
                    </span>
                  </div>
                </div>
              </div>

              {/* Elegant Bottom Border on Hover */}
              <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-white group-hover:w-full transition-all duration-700" />
            </div>
          </div>

          {/* Link to Business Page */}
          <div className="mt-12 sm:mt-16 md:mt-20 flex justify-center">
            <button
              onClick={() => onNavigate(Page.SERVICES)}
              className="group flex items-center gap-3 sm:gap-4 border border-black/80 px-6 sm:px-8 py-3 sm:py-4 hover:bg-black hover:text-white active:bg-black active:text-white transition-all duration-500 backdrop-blur-sm bg-white/50 text-sm sm:text-base min-h-[48px] touch-manipulation"
            >
              <span className="tracking-widest font-oswald">VIEW OUR TECHNOLOGIES</span>
              <ArrowRight className="w-4 h-4 sm:w-4 sm:h-4 group-hover:translate-x-2 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* Works/CTA Section */}
      <section ref={sectionRef} className="relative py-20 sm:py-32 md:py-40 bg-zinc-900 text-white overflow-hidden">
        {/* Metallic Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-900 z-0"></div>

        {/* Scanning Light Effect */}
        <div className="absolute inset-0 overflow-hidden opacity-40 pointer-events-none">
          <div className={`absolute top-0 left-[-50%] w-[50%] h-full bg-gradient-to-r from-transparent via-white to-transparent skew-x-12 ${shouldAnimate ? 'animate-scan' : ''}`}></div>
        </div>

        <div className="absolute inset-0 z-0 bg-zinc-800" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 85%, 0 100%)', opacity: 0.5 }}></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="font-oswald text-gray-400 tracking-widest text-xs sm:text-sm mb-4 sm:mb-6 block">NEXT STAGE</span>
          
          {/* 
            ============================================
            メインタイトルのパターン（選択してください）
            ============================================
            パターン1: 「ない」なら、つくる。
            パターン2: アナログの技、デジタルの脳。
          */}
          {/* パターン1 */}
          <h3 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-mincho font-medium mb-8 sm:mb-12 leading-tight">
            「ない」なら、つくる。
          </h3>
          
          {/* パターン2（コメントアウト） */}
          {/* <h3 className="text-3xl md:text-6xl font-mincho font-medium mb-12">
            <BinaryText text="アナログの技、デジタルの脳。" speed={60} delay={0} />
          </h3> */}
          
          <p className="text-gray-400 mb-10 sm:mb-16 max-w-2xl mx-auto leading-relaxed sm:leading-loose font-mincho text-sm sm:text-base px-2">
            世の中にない部品も、解決する方法がないと思われる課題も。<br className="hidden sm:block" />
            製造知識による「物理的アプローチ」と<br className="hidden sm:block" />IT知識による「システム的アプローチ」を<br className="hidden sm:block" />総動員し、ゼロから道を切り拓きます。<br className="hidden sm:block" />
            まずはその課題、私たちにぶつけてください。
          </p>
          
          {/* <p className="text-gray-400 mb-16 max-w-2xl mx-auto leading-loose font-mincho">
            ミクロン単位の感覚を持つ職人の手技を、デジタルの論理が支えています。<br />
            高難易度加工や短納期対応といった課題に対し、経験則だけに頼らず、データと技術力を融合させた論理的な解決策をご提案します。
          </p> */}
          <div className="flex flex-col sm:flex-row justify-center gap-4 sm:gap-6 md:gap-8 px-4">
            <button
              onClick={() => onNavigate(Page.EQUIPMENT)}
              className="group relative px-8 sm:px-10 py-3 sm:py-4 overflow-hidden border border-white/20 hover:border-white active:border-white transition-colors duration-300 min-h-[48px] touch-manipulation"
            >
              <span className="relative z-10 font-oswald tracking-widest text-xs sm:text-sm">VIEW EQUIPMENT</span>
              <div className="absolute inset-0 bg-white transform -translate-x-full group-hover:translate-x-0 group-active:translate-x-0 transition-transform duration-300 ease-out z-0"></div>
              <span className="relative z-10 font-oswald tracking-widest text-xs sm:text-sm text-transparent group-hover:text-black group-active:text-black absolute inset-0 flex items-center justify-center">VIEW EQUIPMENT</span>
            </button>
            <button
              onClick={() => onNavigate(Page.COMPANY)}
              className="group relative px-8 sm:px-10 py-3 sm:py-4 overflow-hidden bg-white text-black hover:bg-gray-100 active:bg-gray-100 transition-colors min-h-[48px] touch-manipulation"
            >
              <span className="relative z-10 font-oswald tracking-widest text-xs sm:text-sm">COMPANY PROFILE</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};