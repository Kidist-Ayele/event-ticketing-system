import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/ProgressAndEmpty';
import { formatDateTime, formatMoney } from '../../lib/format';
import type { OrderWithEvent } from '../../types/api';

interface OrderHistoryListProps {
  orders: OrderWithEvent[];
}

export function OrderHistoryList({ orders }: OrderHistoryListProps) {
  if (orders.length === 0) {
    return (
      <EmptyState
        icon="receipt_long"
        title="No orders yet"
        description="Your completed and declined ticket orders will appear here."
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {orders.map((order) => (
        <article
          key={order.id}
          style={{
            background: 'var(--color-surface-low)',
            border: '1px solid var(--color-outline-variant)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.15rem 1.35rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.25rem' }}>
              <Badge tone={order.status === 'paid' ? 'success' : 'error'}>
                {order.status === 'paid' ? 'Paid' : 'Declined'}
              </Badge>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                {formatDateTime(order.created_at)}
              </span>
            </div>
            <h3 className="font-display" style={{ margin: '0 0 0.15rem', fontSize: '1.12rem' }}>
              {order.event_title}
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
              {order.event_venue} · {order.quantity} ticket{order.quantity > 1 ? 's' : ''}
              {order.failure_reason ? ` · ${order.failure_reason}` : ''}
            </p>
          </div>
          <span className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 600 }}>
            {formatMoney(order.total_cents, order.currency)}
          </span>
        </article>
      ))}
    </div>
  );
}
