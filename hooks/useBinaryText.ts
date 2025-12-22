import { useState, useEffect, useRef } from 'react';

const CHARS = '01';

export const useBinaryText = (targetText: string, speed: number = 50, startDelay: number = 0) => {
  const [displayText, setDisplayText] = useState('');
  const hasAnimated = useRef(false);
  
  useEffect(() => {
    // 既にアニメーションが完了している場合は実行しない
    if (hasAnimated.current) {
      setDisplayText(targetText);
      return;
    }

    let iteration = 0;
    let interval: any = null;
    let timeout: any = null;

    setDisplayText(targetText.split('').map(() => Math.random() > 0.5 ? '1' : '0').join(''));

    const startAnimation = () => {
      interval = setInterval(() => {
        setDisplayText((prev) => {
          return targetText
            .split('')
            .map((char, index) => {
              if (index < iteration) {
                return targetText[index];
              }
              return CHARS[Math.floor(Math.random() * CHARS.length)];
            })
            .join('');
        });

        if (iteration >= targetText.length) {
          clearInterval(interval);
          hasAnimated.current = true; // アニメーション完了をマーク
        }

        iteration += 1 / 3; // Controls the "resolve" speed relative to the character cycling
      }, speed);
    };

    timeout = setTimeout(startAnimation, startDelay);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [targetText, speed, startDelay]);

  return displayText;
};
