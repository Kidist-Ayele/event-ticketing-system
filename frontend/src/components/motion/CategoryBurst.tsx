import { useEffect, useState } from 'react';
import { MovieRemoteScene } from './MovieRemoteScene';
import './CategoryBurst.css';

interface CategoryBurstProps {
  category: string;
  trigger: number;
}

/**
 * Playful, non-blocking mascot reaction overlay triggered when filtering screenings.
 * - Movies: transparent 3D cinema fan clicks remote & powers ON big "NOW SHOWING" screen (3.2s)
 * - Football Live: transparent 3D football boy runs in & kicks a spinning soccer ball (2.8s)
 */
export function CategoryBurst({ category, trigger }: CategoryBurstProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (trigger === 0 || (category !== 'movies' && category !== 'football')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const duration = category === 'movies' ? 3250 : 2800;
    setActive(true);
    const timer = window.setTimeout(() => setActive(false), duration);
    return () => window.clearTimeout(timer);
  }, [category, trigger]);

  if (!active) return null;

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

  return null;
}
