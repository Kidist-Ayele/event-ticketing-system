import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ParallaxHeroProps {
  backgroundSrc: string;
  backgroundAlt: string;
  children: ReactNode;
}

/**
 * Animated 3D-feel hero container applying subtle pointer parallax to the backdrop.
 * Automatically disables motion when the user prefers reduced motion.
 */
export function ParallaxHero({ backgroundSrc, backgroundAlt, children }: ParallaxHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduceMotion(media.matches);
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduceMotion || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x: nx * -18, y: ny * -12 });
  };

  const handleMouseLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        position: 'relative',
        minHeight: 'min(92vh, 880px)',
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        background: 'var(--color-bg)',
      }}
    >
      <img
        src={backgroundSrc}
        alt={backgroundAlt}
        style={{
          position: 'absolute',
          inset: -24,
          width: 'calc(100% + 48px)',
          height: 'calc(100% + 48px)',
          objectFit: 'cover',
          objectPosition: 'center right',
          transform: reduceMotion
            ? 'none'
            : `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1.03)`,
          transition: 'transform 320ms var(--ease-cinema)',
          pointerEvents: 'none',
          opacity: 0.9,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(18,16,16,0.96) 0%, rgba(18,16,16,0.82) 44%, rgba(18,16,16,0.28) 100%), linear-gradient(180deg, rgba(18,16,16,0.5) 0%, transparent 25%, rgba(18,16,16,0.95) 100%)',
          pointerEvents: 'none',
        }}
      />
      <div className="container" style={{ position: 'relative', zIndex: 2, paddingTop: '5rem', paddingBottom: '4rem' }}>
        {children}
      </div>
    </section>
  );
}
