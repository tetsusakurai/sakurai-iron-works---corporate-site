import React from 'react';
import { useBinaryText } from '../hooks/useBinaryText';

interface BinaryTextProps {
  text: string;
  className?: string;
  speed?: number;
  delay?: number;
}

export const BinaryText: React.FC<BinaryTextProps> = ({ text, className = "", speed = 30, delay = 0 }) => {
  const displayText = useBinaryText(text, speed, delay);
  
  return (
    <span className={className}>
      {displayText}
    </span>
  );
};
