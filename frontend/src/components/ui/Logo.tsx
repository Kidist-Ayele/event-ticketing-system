interface LogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function Logo({ size = 30, showWordmark = true }: LogoProps) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="15" fill="#F59E0B" />
        <circle cx="16" cy="16" r="3.4" fill="#1A0E00" />
        <circle cx="16" cy="7.5" r="2.6" fill="#1A0E00" />
        <circle cx="24.1" cy="13.4" r="2.6" fill="#1A0E00" />
        <circle cx="21" cy="22.9" r="2.6" fill="#1A0E00" />
        <circle cx="11" cy="22.9" r="2.6" fill="#1A0E00" />
        <circle cx="7.9" cy="13.4" r="2.6" fill="#1A0E00" />
      </svg>
      {showWordmark && (
        <span
          className="font-display"
          style={{ fontSize: '1.22rem', fontWeight: 800, letterSpacing: '0.02em', lineHeight: 1 }}
        >
          <span style={{ color: 'var(--color-text)' }}>REEL</span>
          <span style={{ color: 'var(--color-primary)' }}>ORA</span>
        </span>
      )}
    </span>
  );
}
