import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPercent((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 500); // Wait a bit at 100%
          return 100;
        }
        // Random increment for a "processing" feel
        return prev + Math.floor(Math.random() * 5) + 1;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center">
      <div className="relative">
        <span className="text-8xl md:text-9xl font-oswald font-bold tracking-tighter text-black">
          {Math.min(percent, 100)}
          <span className="text-4xl align-top ml-2">%</span>
        </span>
        <div className="absolute -bottom-8 left-0 w-full text-center">
          <span className="text-xs font-mono tracking-widest text-gray-400 animate-pulse">
            INITIALIZING SYSTEM...
          </span>
        </div>
      </div>
      
      {/* Loading Bar */}
      <div className="absolute bottom-0 left-0 h-1 bg-black transition-all duration-100 ease-out" style={{ width: `${percent}%` }} />
    </div>
  );
};
