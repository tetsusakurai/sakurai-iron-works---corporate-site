import React from 'react';
import { useScrollBinaryText } from '../hooks/useScrollBinaryText';

interface ScrollBinaryTextProps {
  text: string;
  className?: string;
  speed?: number;
  delay?: number;
}

export const ScrollBinaryText: React.FC<ScrollBinaryTextProps> = ({ text, className = "", speed = 30, delay = 0 }) => {
  const { displayText, elementRef } = useScrollBinaryText(text, speed, delay);
  
  return (
    <span ref={elementRef} className={className}>
      {displayText}
    </span>
  );
};





















