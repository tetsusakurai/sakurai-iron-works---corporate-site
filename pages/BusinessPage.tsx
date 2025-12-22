import React, { useState, useRef } from 'react';
import { BUSINESS_ITEMS } from '../constants';
import { X } from 'lucide-react';

export const BusinessPage: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [hoveredImage, setHoveredImage] = useState<{ path: string; element: HTMLElement } | null>(null);
  const imageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleImageClick = (imagePath: string) => {
    setSelectedImage(imagePath);
  };

  const closeModal = () => {
    setSelectedImage(null);
  };

  const handleImageHover = (imgPath: string, idx: number) => {
    if (window.innerWidth >= 768) {
      setHoveredImage({ path: imgPath, element: imageRefs.current[idx] || document.body });
    }
  };

  const handleImageLeave = () => {
    setHoveredImage(null);
  };

  // ESCキーでモーダルを閉じる
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    if (selectedImage) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden'; // スクロールを無効化
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [selectedImage]);

  return (
    <div className="pt-16 sm:pt-20 min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gray-50 py-12 sm:py-16 md:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-mincho font-medium mb-3 sm:mb-4">専門技術</h1>
          <p className="font-oswald text-gray-400 tracking-widest text-xs sm:text-sm">SPECIALIZED TECHNOLOGIES</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-24">
        {/* Introduction */}
        <section className="mb-12 sm:mb-16 md:mb-20">
          <p className="text-base sm:text-lg md:text-xl text-gray-600 leading-relaxed font-mincho max-w-3xl">
            櫻井鉄工所では、長年にわたり様々なパイプ加工技術を培ってまいりました。
            パイプの曲げ加工から検査治具の製作まで、
            お客様のニーズに応じた専門技術と高品質な加工サービスを提供しております。
          </p>
        </section>

        {/* Business Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 md:gap-10 relative">
          {BUSINESS_ITEMS.map((item, itemIdx) => (
            <div
              key={item.id}
              className="group relative bg-white border border-gray-200 p-6 sm:p-8 md:p-10 hover:border-black transition-all duration-700 overflow-visible"
            >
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
                <span className="font-oswald text-xs sm:text-sm text-gray-300 group-hover:text-gray-400 transition-colors duration-700">
                  {String(item.id).padStart(2, '0')}
                </span>
              </div>

              <div className="relative z-10">
                <div className="mb-6 sm:mb-8">
                  <h4 className="font-oswald text-[10px] sm:text-xs text-gray-400 tracking-[0.15em] sm:tracking-[0.2em] mb-3 sm:mb-4 uppercase">
                    {item.enTitle}
                  </h4>
                  <h3 className="text-xl sm:text-2xl md:text-3xl font-mincho font-medium leading-tight mb-4 sm:mb-6">
                    {item.title}
                  </h3>
                </div>

                {/* Description */}
                <p className="text-gray-600 leading-relaxed font-mincho text-justify text-sm sm:text-base mb-4">
                  {item.description}
                </p>

                {/* Details */}
                {item.details && (
                  <div className="pt-4 border-t border-gray-100">
                    <p className="text-xs sm:text-sm text-gray-500 font-mincho leading-relaxed">
                      {item.details}
                    </p>
                  </div>
                )}

                {/* Video (if video exists) */}
                {item.video && (
                  <div className="mt-6 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                    <video
                      src={item.video}
                      controls
                      className="w-full max-h-80 object-contain"
                      onError={(e) => {
                        // 動画が存在しない場合は非表示にする
                        (e.target as HTMLVideoElement).style.display = 'none';
                      }}
                    >
                      お使いのブラウザは動画タグをサポートしていません。
                    </video>
                  </div>
                )}

                {/* Main Image (if image exists) */}
                {item.image && (
                  <div className="mt-6 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full max-h-80 object-contain"
                      onError={(e) => {
                        // 画像が存在しない場合は非表示にする
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}

              </div>

              {/* Elegant Bottom Border on Hover */}
              <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-black group-hover:w-full transition-all duration-700" />
            </div>
          ))}
        </div>

        {/* Example Images Section for Inspection Jigs */}
        {BUSINESS_ITEMS.find(item => item.id === 2 && item.images && item.images.length > 0) && (
          <section className="mt-16 sm:mt-20 md:mt-24 pt-12 sm:pt-16 border-t border-gray-200">
            <div className="max-w-5xl mx-auto">
              <h2 className="text-base sm:text-lg font-oswald tracking-widest text-gray-400 mb-4 sm:mb-6">EXAMPLE CASES</h2>
              <p className="text-sm sm:text-base text-gray-600 font-mincho mb-8 sm:mb-10 leading-relaxed">
                曲げの多い複雑な形状のパイプ製品に対応した検査治具の例です。
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                {BUSINESS_ITEMS.find(item => item.id === 2)?.images?.map((imgPath, idx) => {
                  const isHovered = hoveredImage?.path === imgPath;
                  const globalIdx = 20 + idx; // ユニークなインデックス
                  
                  return (
                    <div key={idx} className="relative">
                      {/* プレースホルダー（ホバー時に元の位置を保持） */}
                      {isHovered && imageRefs.current[globalIdx] && (
                        <div 
                          className="invisible"
                          style={{ 
                            height: `${imageRefs.current[globalIdx]?.offsetHeight}px`,
                            width: `${imageRefs.current[globalIdx]?.offsetWidth}px`
                          }}
                        />
                      )}
                      
                      {/* 説明用画像 */}
                      <div
                        ref={(el) => (imageRefs.current[globalIdx] = el)}
                        className={`rounded-lg overflow-visible bg-gray-100 flex items-center justify-center cursor-pointer transition-all duration-500 ease-out touch-manipulation ${
                          isHovered
                            ? 'absolute z-[100] shadow-2xl border-2 border-black bg-white'
                            : 'relative hover:opacity-90'
                        }`}
                        onMouseEnter={() => handleImageHover(imgPath, globalIdx)}
                        onMouseLeave={handleImageLeave}
                        onClick={() => handleImageClick(imgPath)}
                        style={
                          isHovered && imageRefs.current[globalIdx] && window.innerWidth >= 768
                            ? {
                                width: `${Math.min((imageRefs.current[globalIdx]!.offsetWidth || 200) * 1.5, window.innerWidth * 0.7)}px`,
                                transform: 'scale(1.1)',
                                transformOrigin: 'center center',
                                left: '50%',
                                top: '50%',
                                marginLeft: `-${Math.min((imageRefs.current[globalIdx]!.offsetWidth || 200) * 1.25, window.innerWidth * 0.35)}px`,
                                marginTop: `-${(imageRefs.current[globalIdx]!.offsetHeight || 200) * 0.75}px`,
                              }
                            : {}
                        }
                      >
                        <img
                          src={imgPath}
                          alt={`検査治具の例 ${idx + 1}`}
                          className={`w-full h-auto object-contain ${
                            isHovered ? 'max-h-[600px]' : 'max-h-96'
                          }`}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                      <p className="mt-4 text-xs sm:text-sm text-gray-500 font-mincho text-center">
                        例 {idx + 1}（ホバーで拡大・クリックで全画面）
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Additional Information Section */}
        <section className="mt-16 sm:mt-20 md:mt-24 pt-12 sm:pt-16 border-t border-gray-200">
          <div className="max-w-3xl">
            <h2 className="text-base sm:text-lg font-oswald tracking-widest text-gray-400 mb-6 sm:mb-8">ABOUT OUR TECHNOLOGIES</h2>
            <div className="relative py-6 sm:py-8 md:py-12 px-4 sm:px-6 md:px-8 border-l-2 sm:border-l border-black">
              <p className="text-gray-600 leading-7 sm:leading-8 md:leading-9 font-mincho text-justify text-sm sm:text-base">
                私たちは、お客様の様々な加工ニーズにお応えするため、
                長年培ってきた専門技術と経験を活かし、高品質な加工サービスを提供しております。
                パイプ加工に関するお困りごとがございましたら、お気軽にお問い合わせください。
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 animate-fadeIn"
          onClick={closeModal}
        >
          <button
            onClick={closeModal}
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors p-2 touch-manipulation"
            aria-label="閉じる"
          >
            <X className="w-6 h-6 sm:w-8 sm:h-8" />
          </button>
          <div
            className="relative max-w-7xl max-h-[90vh] w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedImage}
              alt="拡大画像"
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                // 画像が存在しない場合は非表示にする
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <p className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-xs sm:text-sm font-mincho opacity-70">
            ESCキーまたは背景をクリックして閉じる
          </p>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};


