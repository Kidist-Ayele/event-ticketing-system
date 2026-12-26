import './HangingBulb.css';

interface HangingBulbProps {
  isOn: boolean;
  swayKey: number;
}

/**
 * Vintage hanging Edison filament bulb with wire and pull-chain switch.
 * When `isOn` is true, glows warm amber and casts a soft light cone onto the card below.
 */
export function HangingBulb({ isOn, swayKey }: HangingBulbProps) {
  return (
    <div
      key={swayKey}
      className={`bulb-rig ${isOn ? 'is-on is-swaying' : ''}`}
      aria-hidden="true"
    >
      <div className="bulb-wire" />
      <div className="bulb-svg-wrap">
        <div className="bulb-halo" />
        <svg width="54" height="68" viewBox="0 0 54 68" fill="none">
          {/* Dark metal screw socket */}
          <rect x="20" y="2" width="14" height="5" rx="2" fill="#2c2623" stroke="#5a4f47" strokeWidth="1" />
          <rect x="18" y="6" width="18" height="12" rx="3" fill="#231f1c" stroke="#5a4f47" strokeWidth="1" />
          <line x1="19" y1="10" x2="35" y2="10" stroke="#473e38" strokeWidth="1" />
          <line x1="19" y1="14" x2="35" y2="14" stroke="#473e38" strokeWidth="1" />

          {/* Clear vintage glass bulb */}
          <path
            d="M19 18C19 23 9 29 9 43C9 53.5 17 62 27 62C37 62 45 53.5 45 43C45 29 35 23 35 18Z"
            fill={isOn ? 'rgba(255, 198, 108, 0.22)' : 'rgba(24, 21, 20, 0.72)'}
            stroke={isOn ? 'rgba(255, 214, 138, 0.65)' : 'rgba(134, 116, 97, 0.35)'}
            strokeWidth="1.25"
          />

          {/* Glass specular highlight */}
          <path
            d="M15 41C15 35 18 30 21 27"
            stroke="rgba(255, 245, 224, 0.28)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Edison filament coil */}
          <path
            className="bulb-filament"
            d="M23 20V37M31 20V37M21 38C21 43 24 46 27 46C30 46 33 43 33 38M22.5 39C24.5 41.5 29.5 41.5 31.5 39"
            strokeWidth={isOn ? '2' : '1.4'}
            strokeLinecap="round"
          />
        </svg>

        {/* Tactile dangling pull-chain switch */}
        <div className="bulb-pull">
          <div className="bulb-chain" />
          <div className="bulb-bead" />
        </div>
      </div>
      <div className="bulb-cone" />
    </div>
  );
}
