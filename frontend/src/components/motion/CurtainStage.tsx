import { useEffect, useState, type ReactNode } from 'react';
import './CurtainStage.css';

interface CurtainStageProps {
  backdropSrc?: string;
  children: ReactNode;
}

/** Single swept-back red velvet drape SVG with golden braided rope tieback (mirrored for right side). */
function TiedCurtainSVG({ side }: { side: 'left' | 'right' }) {
  const gradId = `velvet-grad-${side}`;
  const ropeId = `gold-rope-${side}`;
  const clipId = `drape-clip-${side}`;

  return (
    <svg
      className={`curtain-svg-panel curtain-svg-${side}`}
      viewBox="0 0 420 720"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={side === 'right' ? { transformOrigin: 'right center' } : undefined}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#320205" />
          <stop offset="16%" stopColor="#8f0f17" />
          <stop offset="34%" stopColor="#d32028" />
          <stop offset="52%" stopColor="#6c080e" />
          <stop offset="70%" stopColor="#c51c24" />
          <stop offset="86%" stopColor="#ee383f" />
          <stop offset="100%" stopColor="#4c0408" />
        </linearGradient>

        <linearGradient id={ropeId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9dc84" />
          <stop offset="50%" stopColor="#c98e2b" />
          <stop offset="100%" stopColor="#6f470f" />
        </linearGradient>

        {/* Exact swept hourglass silhouette matching a classic tied theater curtain */}
        <clipPath id={clipId}>
          <path d="M0 0 L345 0 C320 120 260 285 118 418 C142 505 162 615 168 720 L0 720 Z" />
        </clipPath>
      </defs>

      <g transform={side === 'right' ? 'translate(420 0) scale(-1 1)' : undefined}>
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="420" height="720" fill={`url(#${gradId})`} />

          {/* Sweeping diagonal shadow folds curving down into the tieback waist */}
          <path d="M55 0 C48 160 55 295 36 420 C68 530 70 630 62 720" stroke="#290103" strokeWidth="26" fill="none" opacity="0.55" />
          <path d="M135 0 C122 175 95 305 64 420 C98 530 112 630 106 720" stroke="#290103" strokeWidth="22" fill="none" opacity="0.48" />
          <path d="M218 0 C192 165 135 305 88 420 C126 530 144 625 142 720" stroke="#300204" strokeWidth="20" fill="none" opacity="0.45" />
          <path d="M292 0 C258 155 185 300 106 420" stroke="#ff5c5c" strokeWidth="14" fill="none" opacity="0.28" />
          <path d="M178 0 C162 155 118 295 76 420" stroke="#ff7168" strokeWidth="12" fill="none" opacity="0.24" />
          <path d="M96 0 C88 155 68 295 50 420" stroke="#ff6b63" strokeWidth="10" fill="none" opacity="0.22" />

          {/* Inner warm spotlight rim along the curved edge */}
          <path
            d="M345 0 C320 120 260 285 118 418 C142 505 162 615 168 720"
            stroke="#ff9e82"
            strokeWidth="8"
            fill="none"
            opacity="0.32"
          />
        </g>

        {/* Braided golden rope tieback wrapped cleanly at the pinched waist */}
        <g className="curtain-rope-group">
          <path
            d="M0 342 C32 392 78 414 128 414"
            stroke="#3a2304"
            strokeWidth="20"
            strokeLinecap="round"
            fill="none"
            opacity="0.65"
          />
          <path
            d="M0 338 C32 388 78 410 128 410"
            stroke={`url(#${ropeId})`}
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M0 338 C32 388 78 410 128 410"
            stroke="#5e3a09"
            strokeWidth="14"
            strokeDasharray="6 10"
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
          />
        </g>
      </g>
    </svg>
  );
}

/**
 * Slow, theatrical 3D red velvet curtain entrance stage (no top valance).
 * Starts closed with a glowing golden seam, parts slowly into tied hourglass drapes
 * over the cinema auditorium, then reveals the popup card.
 */
export function CurtainStage({
  backdropSrc = '/images/auth-auditorium.jpg',
  children,
}: CurtainStageProps) {
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [open, setOpen] = useState(reduced);
  const [showtime, setShowtime] = useState(reduced);

  useEffect(() => {
    if (reduced) return;
    // Step 1: hold briefly, then slowly open the tied velvet curtains.
    const openTimer = window.setTimeout(() => setOpen(true), 420);
    // Step 2: once curtains finish opening, dim house lights & focus the spotlight on the form.
    const dimTimer = window.setTimeout(() => setShowtime(true), 2450);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(dimTimer);
    };
  }, [reduced]);

  return (
    <div className={`curtain-stage ${open ? 'is-open' : ''} ${showtime ? 'is-showtime' : ''}`}>
      <img src={backdropSrc} alt="" aria-hidden="true" className="stage-backdrop" />
      <div className="stage-vignette" aria-hidden="true" />
      <div className="stage-screen-glow" aria-hidden="true" />
      <div className="curtain-seam-glow" aria-hidden="true" />

      {/* Closed full panels sliding smoothly away */}
      <div className="curtain-closed-sheet curtain-closed-left" aria-hidden="true" />
      <div className="curtain-closed-sheet curtain-closed-right" aria-hidden="true" />

      {/* Swept-back curved tied drapes resting at both sides */}
      <TiedCurtainSVG side="left" />
      <TiedCurtainSVG side="right" />

      {/* Theater house-lights dimmer + overhead spotlight beam triggered after curtains open */}
      <div className="stage-house-dimmer" aria-hidden="true" />
      <div className="stage-show-beam" aria-hidden="true" />

      <div className="stage-popup-slot">{children}</div>
    </div>
  );
}
