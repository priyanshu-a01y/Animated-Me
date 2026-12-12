import {useEffect, useRef, useState} from 'react';
import {useTypewriter} from '../hooks/useTypewriter';

export const PILL_ACTIONS = [
  'Pitch us an idea',
  'Come work here',
  'Send a brief hello',
  'See how we operate',
] as const;

export type HeroAction =
  | (typeof PILL_ACTIONS)[number]
  | 'Reach me in your dreams'
  | 'loves women';

interface HeroProps {
  message: string;
  startDelay: number;
  onSelectAction: (action: HeroAction) => void;
}

export function Hero({message, startDelay, onSelectAction}: HeroProps) {
  const {displayed, done} = useTypewriter(message, 38, startDelay);
  const [pillsVisible, setPillsVisible] = useState(false);
  const leftWingRef = useRef<HTMLDivElement | null>(null);
  const rightWingRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPillsVisible(true);
    }, 400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      const transform = `perspective(1200px) rotateX(${(-ny * 2.0).toFixed(2)}deg) rotateY(${(nx * 2.4).toFixed(2)}deg) translateZ(10px)`;
      if (leftWingRef.current) leftWingRef.current.style.transform = transform;
      if (rightWingRef.current) rightWingRef.current.style.transform = transform;
    };
    window.addEventListener('mousemove', handleMouseMove, {passive: true});
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <main className="relative z-[1] h-screen w-full flex flex-col justify-end pb-16 md:flex-row md:items-center md:justify-between md:pb-0 px-5 sm:px-8 md:px-10 gap-5 md:gap-8 overflow-hidden">
      {/* Left wing: Intro & Typewriter */}
      <div
        ref={leftWingRef}
        className="w-full md:w-[27vw] md:max-w-[340px] relative z-10 transition-transform duration-150 ease-out"
        style={{transformStyle: 'preserve-3d'}}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none select-none mb-3 sm:mb-4"
          style={{
            fontSize: 'clamp(14px, 1.45vw, 20px)',
            lineHeight: 1.35,
            fontWeight: 400,
            color: '#fff',
            filter: 'blur(4px)',
          }}
        >
          Hey there, meet A.R.I.A,
          <br />
          Priyanshu&apos;s Adaptive Response Interface Agent
        </div>

        <p
          className="text-white"
          style={{
            fontSize: 'clamp(16px, 1.65vw, 23px)',
            lineHeight: 1.38,
            fontWeight: 400,
            minHeight: '54px',
          }}
        >
          {displayed}
          {!done && (
            <span
              aria-hidden="true"
              className="inline-block w-[2px] h-[1.1em] bg-white align-middle ml-[2px] animate-blink"
            />
          )}
        </p>
      </div>

      {/* Right wing: Interactive action pills & status */}
      <div
        ref={rightWingRef}
        className="w-full md:w-[27vw] md:max-w-[340px] relative z-10 flex flex-col md:items-end transition-transform duration-150 ease-out"
        style={{transformStyle: 'preserve-3d'}}
      >
        <div
          className="flex flex-wrap md:justify-end gap-y-1"
          style={{
            opacity: pillsVisible ? 1 : 0,
            transform: pillsVisible ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 0.4s ease, transform 0.4s ease',
          }}
        >
          {PILL_ACTIONS.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => onSelectAction(label)}
              className="inline-flex items-center justify-center bg-black/45 text-white border border-violet-300/35 rounded-full text-[13px] sm:text-[14px] px-4 py-[0.35em] mx-[0.2em] mb-[0.4em] whitespace-nowrap shadow-[0_0_12px_rgba(167,139,250,0.3)] hover:bg-white hover:text-black hover:border-white transition-colors duration-200 cursor-pointer"
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => onSelectAction('Reach me in your dreams')}
            className="inline-flex items-center justify-center text-white bg-transparent border border-violet-300/60 rounded-full text-[13px] sm:text-[14px] px-4 py-[0.35em] mx-[0.2em] mb-[0.4em] whitespace-nowrap shadow-[0_0_14px_rgba(167,139,250,0.3)] hover:bg-white hover:text-black hover:border-white transition-colors duration-200 cursor-pointer"
          >
            Reach me in your dreams
          </button>

          <button
            type="button"
            onClick={() => onSelectAction('loves women')}
            className="inline-flex items-center justify-center text-white bg-black/45 border border-violet-300/35 rounded-full text-[13px] sm:text-[14px] px-4 py-[0.35em] mx-[0.2em] mb-[0.4em] whitespace-nowrap shadow-[0_0_12px_rgba(167,139,250,0.3)] hover:bg-white hover:text-black hover:border-white transition-colors duration-200 cursor-pointer"
          >
            loves women
          </button>
        </div>
      </div>
    </main>
  );
}
