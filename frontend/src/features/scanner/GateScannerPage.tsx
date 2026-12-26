import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { SubPageHeader } from '../../components/layout/SubPageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { useToast } from '../../components/ui/Toast';
import { apiFetch } from '../../lib/api';
import { formatTime } from '../../lib/format';
import type { CheckInLog, CheckInOutcome, StaffEvent } from '../../types/api';
import { CameraQrScanner } from './CameraQrScanner';
import { VerdictBanner } from './VerdictBanner';
import './Scanner.css';

export function GateScannerPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [eventInfo, setEventInfo] = useState<StaffEvent | null>(null);
  const [logs, setLogs] = useState<CheckInLog[]>([]);
  const [code, setCode] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const [checking, setChecking] = useState(false);
  const [outcome, setOutcome] = useState<CheckInOutcome | null>(null);

  const loadData = useCallback(() => {
    if (!id) return;
    Promise.all([
      apiFetch<{ events: StaffEvent[] }>('/staff/events'),
      apiFetch<{ check_ins: CheckInLog[] }>(`/staff/events/${id}/check-ins`),
    ])
      .then(([evRes, logRes]) => {
        setEventInfo(evRes.events.find((e) => e.id === id) ?? null);
        setLogs(logRes.check_ins);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load gate scanner', 'error'));
  }, [id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const verifyCode = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim();
      if (!cleaned || !id) return;
      setChecking(true);
      try {
        const res = await apiFetch<CheckInOutcome>(`/staff/events/${id}/check-in`, {
          method: 'POST',
          body: JSON.stringify({ code: cleaned }),
        });
        setOutcome(res);
        setCode('');
        loadData();
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Scan check failed', 'error');
      } finally {
        setChecking(false);
      }
    },
    [id, loadData, showToast]
  );

  const handleCameraDetected = useCallback(
    (scannedCode: string) => {
      // Turn the camera off immediately after reading one QR code so the verdict is clear.
      setCameraOn(false);
      void verifyCode(scannedCode);
    },
    [verifyCode]
  );

  const handleCameraError = useCallback(
    (msg: string) => {
      setCameraOn(false);
      showToast(msg, 'error');
    },
    [showToast]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void verifyCode(code);
  };

  return (
    <div>
      <SubPageHeader
        backTo="/staff"
        backLabel="Assigned Screenings"
        rightSlot={
          eventInfo ? (
            <Badge tone="success">
              <span className="live-dot" />
              {eventInfo.checked_in_count} / {eventInfo.sold_count} Admitted
            </Badge>
          ) : null
        }
      />

      <main className="scanner-container">
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 className="font-display" style={{ margin: '0 0 0.25rem', fontSize: 'clamp(1.7rem, 3.2vw, 2.2rem)' }}>
            Gate Scanner{eventInfo ? ` · ${eventInfo.venue}` : ''}
          </h1>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
            {eventInfo?.title ?? 'Scan a QR pass or type the ticket code below.'}
          </p>
        </div>

        <section className="scanner-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem' }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
              Scan or Enter Code
            </h2>
            <Button
              variant={cameraOn ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setCameraOn((prev) => !prev)}
            >
              <Icon name={cameraOn ? 'videocam_off' : 'photo_camera'} size={16} />
              {cameraOn ? 'Stop Camera' : 'Camera Scanner'}
            </Button>
          </div>

          <CameraQrScanner
            active={cameraOn}
            onDetected={handleCameraDetected}
            onError={handleCameraError}
          />

          <form className="code-row" onSubmit={handleSubmit}>
            <input
              type="text"
              className="field-input font-mono"
              placeholder="TKT-XXXX-XXXX-XXXX-XXXX"
              aria-label="Ticket code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={{ flex: 1, textTransform: 'uppercase' }}
              autoComplete="off"
            />
            <Button type="submit" size="lg" loading={checking} disabled={!code.trim()}>
              <Icon name="verified" size={18} />
              Check Gate
            </Button>
          </form>
        </section>

        {outcome && <VerdictBanner outcome={outcome} />}

        <section className="scanner-card">
          <h2 className="font-display" style={{ margin: '0 0 0.75rem', fontSize: '1.15rem' }}>
            Recent Scans
          </h2>
          {logs.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
              No scans logged for this screening yet.
            </p>
          ) : (
            logs.slice(0, 15).map((log) => (
              <div key={log.id} className="log-row">
                <div>
                  <span className="font-mono" style={{ fontSize: '0.84rem' }}>{log.attempted_code}</span>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {formatTime(log.created_at)} · {log.staff_name}
                  </div>
                </div>
                <Badge tone={log.result === 'admitted' ? 'success' : 'error'}>
                  {log.result === 'admitted' ? 'ADMIT' : log.reason.replace(/_/g, ' ')}
                </Badge>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
