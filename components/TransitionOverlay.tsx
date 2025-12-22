import React from 'react';

interface TransitionOverlayProps {
  isActive: boolean;
}

export const TransitionOverlay: React.FC<TransitionOverlayProps> = ({ isActive }) => {
  return (
    <div 
      className={`fixed inset-0 z-50 pointer-events-none overflow-hidden`}
    >
      {/* Black block swiping diagonally */}
      <div 
        className={`absolute inset-0 bg-black transform transition-transform duration-1000 ease-in-out origin-bottom-left ${
          isActive ? 'translate-x-0 skew-x-12 scale-150' : 'translate-x-[150%] skew-x-12 scale-150'
        }`}
        style={{
          left: '-25%' // Offset for the skew
        }}
      />
    </div>
  );
};