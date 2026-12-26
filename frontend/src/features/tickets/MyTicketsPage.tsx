import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { Navbar } from '../../components/layout/Navbar';
import { TicketPass3D } from '../../components/motion/TicketPass3D';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/ProgressAndEmpty';
import { useToast } from '../../components/ui/Toast';
import { apiFetch } from '../../lib/api';
import type { OrderWithEvent, TicketWithEvent } from '../../types/api';
import { FullscreenTicketModal } from './FullscreenTicketModal';
import { OrderHistoryList } from './OrderHistoryList';

export function MyTicketsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'passes' | 'orders'>('passes');
  const [tickets, setTickets] = useState<TicketWithEvent[]>([]);
  const [orders, setOrders] = useState<OrderWithEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<TicketWithEvent | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<{ tickets: TicketWithEvent[] }>('/me/tickets'),
      apiFetch<{ orders: OrderWithEvent[] }>('/me/orders'),
    ])
      .then(([tRes, oRes]) => {
        setTickets(tRes.tickets);
        setOrders(oRes.orders);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load wallet', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Copied ${code}`, 'success');
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="container" style={{ paddingTop: '2.5rem', paddingBottom: '6rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 className="font-display" style={{ margin: '0 0 0.3rem', fontSize: 'clamp(1.9rem, 3.6vw, 2.6rem)' }}>
              My Tickets Wallet
            </h1>
            <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
              Tap any 3D pass to flip and reveal your scannable QR code.
            </p>
          </div>

          <div style={{ display: 'inline-flex', background: 'var(--color-surface-low)', border: '1px solid var(--color-outline-variant)', borderRadius: 'var(--radius-full)', padding: '0.25rem' }}>
            <button
              type="button"
              className={`filter-pill ${tab === 'passes' ? 'active' : ''}`}
              style={{ border: 'none' }}
              onClick={() => setTab('passes')}
            >
              Passes ({tickets.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${tab === 'orders' ? 'active' : ''}`}
              style={{ border: 'none' }}
              onClick={() => setTab('orders')}
            >
              Order History ({orders.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="events-grid">
            {[1, 2].map((n) => (
              <div key={n} className="skeleton" style={{ height: 280, borderRadius: 'var(--radius-xl)' }} />
            ))}
          </div>
        ) : tab === 'orders' ? (
          <OrderHistoryList orders={orders} />
        ) : tickets.length === 0 ? (
          <EmptyState
            icon="confirmation_number"
            title="Your wallet is empty"
            description="Book a screening to receive your collectible 3D QR ticket pass."
            action={
              <Link to="/events">
                <Button>Browse Screenings</Button>
              </Link>
            }
          />
        ) : (
          <div className="events-grid">
            {tickets.map((ticket) => (
              <TicketPass3D
                key={ticket.id}
                ticket={ticket}
                onShowFullscreen={setSelected}
                onCopyCode={handleCopyCode}
              />
            ))}
          </div>
        )}
      </main>
      <FullscreenTicketModal
        ticket={selected}
        onClose={() => setSelected(null)}
        onCopyCode={handleCopyCode}
      />
      <Footer />
    </div>
  );
}
