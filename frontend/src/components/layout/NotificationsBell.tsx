import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { Icon } from '../ui/Icon';
import './HeaderMenus.css';

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<EventItem[]>([]);
  const [hasSeen, setHasSeen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiFetch<{ events: EventItem[] }>('/events')
      .then((res) => setItems(res.events.slice(0, 4)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [open]);

  const toggle = () => {
    setOpen((prev) => !prev);
    setHasSeen(true);
  };

  return (
    <div ref={wrapRef} className="header-menu-wrap">
      <button
        type="button"
        className="icon-circle-btn"
        aria-label="New screening notifications"
        aria-expanded={open}
        onClick={toggle}
      >
        <Icon name="notifications" size={20} />
        {!hasSeen && items.length > 0 && <span className="notif-dot" aria-hidden="true" />}
      </button>

      {open && (
        <div className="header-popover notif-popover" role="region" aria-label="Notifications">
          <div className="popover-head">
            <span>New Screenings</span>
            <span className="popover-tag">Preview</span>
          </div>
          {items.length === 0 ? (
            <p className="popover-empty">No new announcements right now.</p>
          ) : (
            <div className="popover-list">
              {items.map((ev) => (
                <Link
                  key={ev.id}
                  to={`/events/${ev.id}`}
                  className="notif-item"
                  onClick={() => setOpen(false)}
                >
                  <span className="notif-item-title">{ev.title}</span>
                  <span className="notif-item-meta">
                    {ev.venue} · {formatDateTime(ev.starts_at)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
