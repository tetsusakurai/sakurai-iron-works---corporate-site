import React from 'react';
import { EQUIPMENT_LIST } from '../constants';
import { Wrench } from 'lucide-react';

export const EquipmentPage: React.FC = () => {
  return (
    <div className="pt-20 min-h-screen bg-white">
      <div className="bg-zinc-900 text-white py-16 px-6 relative overflow-hidden">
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
          <h1 className="text-4xl font-bold mb-2">設備一覧</h1>
          <p className="font-oswald text-gray-400 tracking-wider">EQUIPMENT</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-20">
        <p className="mb-12 text-gray-600 max-w-2xl font-mincho leading-loose">
          多様なニーズに応えるため、最新鋭のマシニングセンタから、熟練工が操る汎用機まで幅広く保有しています。
          定期的なメンテナンスと精度校正により、常に最高のパフォーマンスを発揮できる状態を維持しています。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {EQUIPMENT_LIST.map((eq, idx) => (
            <div key={idx} className="bg-white border border-gray-200 p-8 shadow-sm hover:shadow-lg transition-shadow duration-300 group relative overflow-hidden">
              {/* Decorative Corner */}
              <div className="absolute top-0 right-0 w-8 h-8 bg-gray-50 -mr-4 -mt-4 transform rotate-45 group-hover:bg-black transition-colors duration-300"></div>

              <div className="flex items-center justify-between mb-4">
                <Wrench className="w-6 h-6 text-gray-300 group-hover:text-black transition-colors" />
                <span className="font-oswald text-2xl font-bold text-gray-200 group-hover:text-black transition-colors">
                  x{eq.count}
                </span>
              </div>
              <h3 className="text-xl font-bold mb-3 border-b border-gray-100 pb-2">{eq.name}</h3>
              <p className="text-sm text-gray-500 font-mincho">{eq.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};