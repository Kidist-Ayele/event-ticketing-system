import { useEffect, useState, type CSSProperties } from 'react';
import { MovieRemoteScene } from './MovieRemoteScene';
import './CategoryBurst.css';

interface CategoryBurstProps {
  category: string;
  trigger: number;
}

const FALLING_SETS: Record<string, string[]> = {
  marathon: ['🌙', '🎞️', '✨', '🎟️', '🍿', '🌙'],
  indie: ['🎥', '🎤', '✨', '🎬', '🎞️', '🎥'],
  family: ['🍿', '🌟', '🎈', '🎉', '🍿', '🌟'],
};

/**
 * Playful, non-blocking category reaction overlay triggered when filtering screenings.
 * - Movies: cute character pops up, clicks remote, powers ON a mini cinema screen (2.6s)
 * - Football Live: cute blue-jersey football boy pops up & kicks a spinning ball (2.4s)
 */
export function CategoryBurst({ category, trigger }: CategoryBurstProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (trigger === 0 || category === 'all') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const duration = category === 'movies' ? 3250 : category === 'football' ? 2800 : 2700;
    setActive(true);
    const timer = window.setTimeout(() => setActive(false), duration);
    return () => window.clearTimeout(timer);
  }, [category, trigger]);

  if (!active || category === 'all') return null;

  if (category === 'movies') {
    return (
      <div key={trigger} className="burst-overlay" aria-hidden="true">
        <MovieRemoteScene />
      </div>
    );
  }

  if (category === 'football') {
    return (
      <div key={trigger} className="burst-overlay" aria-hidden="true">
        <div className="kick-stage">
          <img
            src="/images/football-boy.png"
            alt=""
            className="football-boy-img"
          />
          <span className="kick-spark" />
          <span className="kick-ball">⚽</span>
        </div>
      </div>
    );
  }

  const icons = FALLING_SETS[category] ?? FALLING_SETS.marathon;

  return (
    <div key={trigger} className="burst-overlay" aria-hidden="true">
      {icons.map((emoji, idx) => {
        const leftPct = 10 + idx * 15;
        return (
          <span
            key={`${trigger}-${idx}`}
            className="burst-particle"
            style={
              {
                left: `${leftPct}%`,
                animationDelay: `${idx * 90}ms`,
                animationDuration: `${1750 + (idx % 3) * 240}ms`,
                ['--drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 28}px`,
                ['--spin' as string]: `${(idx % 2 === 0 ? 1 : -1) * 65}deg`,
              } as CSSProperties
            }
          >
            {emoji}
          </span>
        );
      })}
    </div>
  );
}
