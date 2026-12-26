import { Icon } from '../../components/ui/Icon';
import { formatTime } from '../../lib/format';
import type { CheckInOutcome } from '../../types/api';

interface VerdictBannerProps {
  outcome: CheckInOutcome;
}

export function VerdictBanner({ outcome }: VerdictBannerProps) {
  const admitted = outcome.decision === 'admitted';

  return (
    <div
      role="status"
      aria-live="assertive"
      className={`verdict-banner ${admitted ? 'verdict-admit' : 'verdict-refuse'}`}
    >
      <Icon name={admitted ? 'check_circle' : 'cancel'} size={36} />
      <div style={{ flex: 1 }}>
        <div className="font-display" style={{ fontSize: '1.45rem', lineHeight: 1.15 }}>
          {admitted ? 'ADMIT' : 'REFUSED'}
        </div>
        <div style={{ marginTop: '0.25rem', fontWeight: 600, fontSize: '0.96rem' }}>
          {outcome.message}
        </div>
        <div className="font-mono" style={{ marginTop: '0.45rem', fontSize: '0.8rem', opacity: 0.9 }}>
          {outcome.code}
          {outcome.attendee_name ? ` · ${outcome.attendee_name}` : ''}
          {admitted && outcome.checked_in_at ? ` · ${formatTime(outcome.checked_in_at)}` : ''}
        </div>
      </div>
    </div>
  );
}
