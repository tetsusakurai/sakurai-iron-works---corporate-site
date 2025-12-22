import React, { useState, useRef } from 'react';
import { EQUIPMENT_LIST } from '../constants';
import { Wrench, Mail, Phone } from 'lucide-react';
import { Page } from '../types';

interface EquipmentPageProps {
  onNavigate?: (page: Page) => void;
}

export const EquipmentPage: React.FC<EquipmentPageProps> = ({ onNavigate }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <div className="pt-16 sm:pt-20 min-h-screen bg-white">
      <div className="bg-zinc-900 text-white py-12 sm:py-16 px-4 sm:px-6 relative overflow-hidden">
        {/* Animated Background for Header */}
        <div className="absolute inset-0 opacity-30">
             <div className="absolute inset-0 animate-grid" 
                style={{ 
                   backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)', 
                   backgroundSize: '30px 30px' 
                }} 
             />
        </div>
        <div className="max-w-7xl mx-auto relative z-10">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">設備一覧</h1>
          <p className="font-oswald text-gray-400 tracking-wider text-sm sm:text-base">EQUIPMENT</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20">
        <p className="mb-8 sm:mb-12 text-gray-600 max-w-2xl font-mincho leading-relaxed sm:leading-loose text-sm sm:text-base">
          多様なニーズに応えるため、最新鋭のマシニングセンタから、熟練工が操る汎用機まで幅広く保有しています。
          大型のマシニングセンタを有しており、大きいワーク（3000×1500mm）の加工設備も対応可能です。
          定期的なメンテナンスと精度校正により、常に最高のパフォーマンスを発揮できる状態を維持しています。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {EQUIPMENT_LIST.map((eq, idx) => {
            const isHovered = hoveredIndex === idx;
            
            return (
              <div key={idx} className="relative">
                {/* プレースホルダー（ホバー時に元の位置を保持） */}
                {isHovered && cardRefs.current[idx] && (
                  <div 
                    className="invisible"
                    style={{ 
                      height: `${cardRefs.current[idx]?.offsetHeight}px` 
                    }}
                  />
                )}
                
                {/* 実際のカード */}
                <div
                  ref={(el) => (cardRefs.current[idx] = el)}
                  className={`bg-white border border-gray-200 p-6 sm:p-8 shadow-sm group transition-all duration-500 ease-out ${
                    isHovered
                      ? 'z-50 shadow-2xl border-black overflow-visible absolute top-0 left-0 cursor-pointer'
                      : 'relative overflow-hidden hover:shadow-lg active:shadow-lg'
                  }`}
                  onMouseEnter={() => {
                    // デスクトップのみホバー効果を有効化
                    if (window.innerWidth >= 768) {
                      setHoveredIndex(idx);
                    }
                  }}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => {
                    // モバイルではクリックでトグル
                    if (window.innerWidth < 768) {
                      setHoveredIndex(hoveredIndex === idx ? null : idx);
                    }
                  }}
                  style={
                    isHovered && cardRefs.current[idx] && window.innerWidth >= 768
                      ? {
                          width: `${cardRefs.current[idx]!.offsetWidth * 1.1}px`,
                          transform: 'scale(1.2)',
                          transformOrigin: 'center center',
                        }
                      : {}
                  }
                >
              {/* Decorative Corner */}
              <div className="absolute top-0 right-0 w-8 h-8 bg-gray-50 -mr-4 -mt-4 transform rotate-45 group-hover:bg-black transition-colors duration-300"></div>

              <div className="flex items-center justify-between mb-4">
                <Wrench className="w-5 h-5 sm:w-6 sm:h-6 text-gray-300 group-hover:text-black transition-colors" />
                <span className="font-oswald text-xl sm:text-2xl font-bold text-gray-200 group-hover:text-black transition-colors">
                  x{eq.count}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold mb-3 border-b border-gray-100 pb-2">{eq.name}</h3>
              <p className="text-xs sm:text-sm text-gray-500 font-mincho mb-4">{eq.description}</p>

              {/* 拡大表示時の追加コンテンツ */}
              {hoveredIndex === idx && (
                <div className="mt-6 pt-6 border-t border-gray-200 animate-fadeIn">
                  {/* 写真表示 */}
                  {eq.image && (
                    <div className="mb-4 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                      <img
                        src={eq.image}
                        alt={eq.name}
                        className="max-w-full max-h-64 w-auto h-auto object-contain"
                        onError={(e) => {
                          // 画像が存在しない場合は非表示にする
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  {/* 詳細説明 */}
                  {eq.details && (
                    <p className="text-sm text-gray-600 font-mincho leading-relaxed mb-4">
                      {eq.details}
                    </p>
                  )}
                  {/* 写真や詳細がない場合のメッセージ */}
                  {!eq.image && !eq.details && (
                    <p className="text-xs text-gray-400 font-mincho italic mb-4">
                      詳細情報は準備中です
                    </p>
                  )}
                  {/* 上から4つの設備（インデックス0-3）には問い合わせボタンを表示 */}
                  {idx < 4 && onNavigate && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <p className="text-xs text-gray-500 font-mincho mb-3">
                        部品単体での加工も承っております
                      </p>
                      <div className="space-y-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate(Page.CONTACT);
                          }}
                          className="w-full bg-black text-white px-6 py-3 font-bold tracking-wider hover:bg-gray-800 active:bg-gray-800 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base min-h-[48px] touch-manipulation"
                        >
                          <Mail className="w-4 h-4" />
                          お問い合わせ
                        </button>
                        <a
                          href="tel:0289-62-0511"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full bg-white border-2 border-black text-black px-6 py-3 font-bold tracking-wider hover:bg-gray-50 active:bg-gray-50 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base min-h-[48px] touch-manipulation"
                        >
                          <Phone className="w-4 h-4" />
                          0289-62-0511
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};