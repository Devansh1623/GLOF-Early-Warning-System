import React, { useEffect, useState } from 'react';
import { authFetch, riskBadgeClass, timeAgo } from '../utils/helpers';
import { useSSE } from '../hooks/useSSE';
import { useAuth } from '../utils/AuthContext';
import { useI18n } from '../utils/I18nContext';
import { usePushNotifications } from '../hooks/usePushNotifications';

export default function NotificationCenterPage() {
  const { notifications, offlineMode, connected } = useSSE();
  const { user } = useAuth();
  const { t } = useI18n();
  const { isSupported, isSubscribed, subscribe, unsubscribe, loading } = usePushNotifications();
  const [alerts, setAlerts] = useState([]);
  const [busyId, setBusyId] = useState('');

  // ── SMS phone number ──
  const [phone, setPhone]       = useState('');
  const [phoneSaving, setPhoneSaving] = useState(false);
  const [phoneMsg, setPhoneMsg] = useState('');

  const loadAlerts = () => {
    authFetch('/api/alerts/?limit=100').then((response) => response.json()).then((data) => {
      if (Array.isArray(data)) setAlerts(data);
    }).catch(() => {});
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  useEffect(() => {
    if (connected && alerts.length === 0) {
      loadAlerts();
    }
  }, [connected, alerts.length]);

  const acknowledgeAlert = async (alertId) => {
    setBusyId(alertId);
    await authFetch(`/api/alerts/acknowledge/${alertId}`, { method: 'PATCH' }).catch(() => {});
    setBusyId('');
    loadAlerts();
  };

  const resolveAlert = async (alertId) => {
    setBusyId(alertId);
    await authFetch(`/api/alerts/resolve/${alertId}`, { method: 'PATCH' }).catch(() => {});
    setBusyId('');
    loadAlerts();
  };

  const savePhone = async (e) => {
    e.preventDefault();
    setPhoneMsg('');
    setPhoneSaving(true);
    try {
      const res = await authFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setPhoneMsg('✓ Phone number saved. SMS alerts are now enabled.');
    } catch (err) {
      setPhoneMsg(`✗ ${err.message}`);
    }
    setPhoneSaving(false);
  };

  return (
    <div style={{ padding: '28px 32px' }} className="animate-fade">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 className="page-title">{t.notificationCenter}</h2>
          <p className="page-subtitle">Live alert stream, acknowledgement status, and operator actions.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {offlineMode && (
            <div className="badge badge-moderate" style={{ fontSize: 12 }}>{t.offlineCache}</div>
          )}
          {isSupported && !user?.demo && (
            <div style={{ display: 'flex', gap: 8 }}>
              {isSubscribed && (
                <button 
                  className="btn btn-outline"
                  onClick={() => {
                    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
                      navigator.serviceWorker.controller.postMessage({
                        type: 'TEST_NOTIFICATION',
                        payload: { title: 'Test Alert', body: 'This is a local test of the PWA background notifications.' }
                      });
                    } else {
                      alert('Service worker not ready. Try refreshing.');
                    }
                  }}
                  style={{ fontSize: '0.8125rem' }}
                >
                  Test Push
                </button>
              )}
              <button 
                className={`btn ${isSubscribed ? 'btn-outline' : 'btn-primary'}`}
                onClick={isSubscribed ? unsubscribe : subscribe}
                disabled={loading}
                style={{ fontSize: '0.8125rem' }}
              >
                {loading ? 'Wait...' : isSubscribed ? 'Disable Push Alerts' : 'Enable Push Alerts'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── SMS phone panel ── */}
      <div style={{
        background: 'var(--surface-default)', borderRadius: 'var(--radius-2xl)',
        padding: '18px 22px', marginBottom: 20,
        display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: 20 }}>📱</span>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontWeight: 600,
            fontSize: '0.9375rem', color: 'var(--on-surface)', marginBottom: 2,
          }}>SMS Alerts (Critical events)</div>
          <div style={{
            fontFamily: 'var(--font-body)', fontSize: '0.75rem',
            color: 'var(--on-surface-variant)',
          }}>
            Receive an SMS when a Critical or Emergency alert fires. Use international format: <code>+919876543210</code>
          </div>
        </div>
        <form onSubmit={savePhone} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            className="input"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            disabled={user?.demo}
            placeholder="+91XXXXXXXXXX"
            style={{ width: 180, fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={user?.demo || phoneSaving}
            style={{ whiteSpace: 'nowrap', padding: '10px 18px', fontSize: '0.8125rem' }}
          >
            {phoneSaving ? 'Saving…' : 'Save Phone'}
          </button>
        </form>
        {phoneMsg && (
          <div style={{
            width: '100%', padding: '7px 12px', borderRadius: 8,
            fontSize: '0.75rem', fontFamily: 'var(--font-body)',
            background: phoneMsg.startsWith('✓') ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)',
            color: phoneMsg.startsWith('✓') ? '#22c55e' : '#ef4444',
            border: `1px solid ${phoneMsg.startsWith('✓') ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
          }}>{phoneMsg}</div>
        )}
      </div>

      <div className="notif-grid">
        <div style={{ background: 'var(--surface-default)', borderRadius: 'var(--radius-2xl)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.9375rem', color: 'var(--on-surface)', marginBottom: 14 }}>Live feed</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto' }}>
            {notifications.length === 0 && (
              <div style={{ fontFamily: 'var(--font-body)', color: 'var(--outline)', fontSize: '0.8125rem' }}>No live notifications yet.</div>
            )}
            {notifications.map(item => (
              <div key={item.id} style={{ padding: '12px 14px', borderRadius: 'var(--radius-xl)', background: 'var(--surface-high)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.875rem', color: 'var(--on-surface)' }}>{item.lake_name}</strong>
                  <span className={riskBadgeClass(item.risk_level)}>{item.risk_level}</span>
                  <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.5625rem', color: 'var(--outline)', letterSpacing: '0.06em' }}>{timeAgo(item.timestamp)}</span>
                </div>
                <div style={{ marginTop: 5, fontFamily: 'var(--font-body)', fontSize: '0.8125rem', color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>{item.message}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--surface-default)', borderRadius: 'var(--radius-2xl)', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.9375rem', color: 'var(--on-surface)', marginBottom: 14 }}>Alert ledger</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {alerts.map(alert => (
              <div key={alert._id || `${alert.lake_id}-${alert.timestamp}`} style={{
                padding: '14px 16px', borderRadius: 'var(--radius-xl)',
                background: 'var(--surface-high)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.875rem', color: 'var(--on-surface)' }}>{alert.lake_name}</strong>
                  <span className={riskBadgeClass(alert.risk_level)}>{alert.risk_level}</span>
                  <span className="badge" style={{ background: 'rgba(176,199,241,0.1)', color: 'var(--secondary)' }}>{alert.status || 'OPEN'}</span>
                  <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.5625rem', color: 'var(--outline)', letterSpacing: '0.06em' }}>{timeAgo(alert.timestamp)}</span>
                </div>
                <div style={{ marginTop: 5, fontFamily: 'var(--font-body)', fontSize: '0.8125rem', color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>{alert.message}</div>
                <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                  {alert._id && alert.status === 'OPEN' && (
                    <button className="btn btn-outline" onClick={() => acknowledgeAlert(alert._id)} disabled={user?.demo || busyId === alert._id} style={{ fontSize: '0.75rem', padding: '6px 14px' }}>
                      Acknowledge
                    </button>
                  )}
                  {alert._id && user?.role === 'admin' && alert.status !== 'RESOLVED' && (
                    <button className="btn btn-primary" onClick={() => resolveAlert(alert._id)} disabled={user?.demo || busyId === alert._id} style={{ fontSize: '0.75rem', padding: '6px 14px' }}>
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
            {alerts.length === 0 && (
              <div style={{ fontFamily: 'var(--font-body)', color: 'var(--outline)', fontSize: '0.8125rem' }}>No persisted alerts yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
