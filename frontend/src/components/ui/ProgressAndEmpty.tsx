import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface ProgressBarProps {
  value: number;
  max: number;
  tone?: 'amber' | 'success' | 'error';
  height?: number;
}

export function ProgressBar({ value, max, tone = 'amber', height = 6 }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill =
    tone === 'success'
      ? 'var(--color-success)'
      : tone === 'error'
        ? 'var(--color-error)'
        : 'var(--color-primary)';

  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      style={{
        width: '100%',
        height,
        borderRadius: 'var(--radius-full)',
        background: 'var(--color-surface-highest)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: '100%',
          background: fill,
          borderRadius: 'var(--radius-full)',
          transition: 'width 320ms var(--ease-cinema)',
        }}
      />
    </div>
  );
}

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      style={{
        background: 'var(--color-surface-low)',
        border: '1px dashed var(--color-outline-variant)',
        borderRadius: 'var(--radius-lg)',
        padding: '3rem 1.5rem',
        textAlign: 'center',
      }}
    >
      <Icon
        name={icon}
        size={40}
        style={{ color: 'var(--color-primary)', marginBottom: '0.75rem', opacity: 0.9 }}
      />
      <h3 className="font-display" style={{ margin: '0 0 0.4rem', fontSize: '1.25rem' }}>
        {title}
      </h3>
      <p style={{ margin: '0 auto 1.25rem', maxWidth: 420, color: 'var(--color-text-muted)', fontSize: '0.94rem' }}>
        {description}
      </p>
      {action}
    </div>
  );
}
