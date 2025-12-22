import { useState, useEffect, useRef } from 'react';

const CHARS = '01';

export const useScrollBinaryText = (targetText: string, speed: number = 50, startDelay: number = 0) => {
  const [displayText, setDisplayText] = useState('');
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      {
        threshold: 0.1, // 要素の10%が表示されたら発火
      }
    );

    const currentElement = elementRef.current;
    if (currentElement) {
      observer.observe(currentElement);
    }

    return () => {
      if (currentElement) {
        observer.unobserve(currentElement);
      }
    };
  }, []);

  useEffect(() => {
    if (!isVisible) {
      // まだ表示されていない場合は、ランダムな二進数で初期化
      setDisplayText(targetText.split('').map(() => Math.random() > 0.5 ? '1' : '0').join(''));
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
        }

        iteration += 1 / 3; // Controls the "resolve" speed relative to the character cycling
      }, speed);
    };

    timeout = setTimeout(startAnimation, startDelay);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [targetText, speed, startDelay, isVisible]);

  return { displayText, elementRef };
};

