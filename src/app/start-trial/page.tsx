'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Link2, Loader2, Check, CreditCard } from 'lucide-react';
import api from '@/lib/api';
import type { AxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

const apiError = (err: unknown) => (err as AxiosError<{ error?: string }>)?.response?.data?.error;

// Step after sign-up: the free trial only starts once a card is added through
// Stripe Checkout (like Adplaylist). Stripe redirects back here, we confirm the
// session, then send the user on to their profile (Settings) or the app.
export default function StartTrialPage() {
  const { t } = useLanguage();
  const { user, workspace, loading: authLoading, logout, refreshWorkspace } = useAuth();
  const router = useRouter();
  const [trialDays, setTrialDays] = useState(7);
  const [checking, setChecking] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // Email-only signups choose their password here, after the card.
  const [needsPassword, setNeedsPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const handled = useRef(false);

  const goOn = () => {
    if (user?.passwordSetupPending) { setNeedsPassword(true); setChecking(false); return; }
    router.replace(workspace ? '/inbox' : '/settings');
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { setError(t('startTrial.pwShort')); return; }
    setSavingPw(true); setError('');
    try {
      await api.post('/api/auth/set-password', { password });
      const { workspace: ws } = await refreshWorkspace();
      router.replace(ws ? '/inbox' : '/settings');
    } catch (err) {
      setError(apiError(err) || t('startTrial.pwShort'));
      setSavingPw(false);
    }
  };

  useEffect(() => {
    if (authLoading || handled.current) return;
    if (!user) { router.replace('/auth?mode=register'); return; }
    if (user.role === 'ADMIN') { router.replace('/admin/dashboard'); return; }
    handled.current = true;

    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    const sessionId = params.get('session_id');

    const loadStatus = async () => {
      const res = await api.get('/api/billing/status');
      setTrialDays(res.data.trialDays || 7);
      // Already has a card/subscription (or beta mode): nothing to do here.
      if (!res.data.needsCard) { goOn(); return; }
      setChecking(false);
    };

    (async () => {
      try {
        if (checkout === 'success' && sessionId) {
          await api.post('/api/billing/checkout/return', { sessionId });
          goOn();
          return;
        }
        if (checkout === 'cancelled') setNotice(t('startTrial.cancelled'));
        await loadStatus();
      } catch (err) {
        setError(apiError(err) || t('billing.checkoutError'));
        setChecking(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const startTrial = async () => {
    setStarting(true);
    setError('');
    try {
      const res = await api.post('/api/billing/create-checkout-session');
      window.location.href = res.data.url;
    } catch (err) {
      setError(apiError(err) || t('billing.checkoutError'));
      setStarting(false);
    }
  };

  const features = [t('billing.feature1'), t('billing.feature2'), t('billing.feature3')];

  return (
    <div className="auth-page" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)', backgroundSize: '32px 32px', opacity: 0.3, pointerEvents: 'none' }} />

      <div className="auth-card animate-slide-up" style={{
        maxWidth: 520, width: '100%', background: '#222524', border: '1px solid #323634',
        borderRadius: 16, padding: '36px 36px 32px 36px', boxShadow: '0 24px 48px rgba(0, 0, 0, 0.4)', position: 'relative',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: '#419d78', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Link2 size={20} />
          </div>
          <span style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.25rem', fontWeight: 600, color: '#ffffff' }}>SERPsupport</span>
        </div>

        {needsPassword ? (
          <form onSubmit={savePassword}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#ffffff', marginBottom: 10, letterSpacing: '-0.01em', lineHeight: 1.25 }}>
              {t('startTrial.pwTitle')}
            </h1>
            <p style={{ fontSize: '0.95rem', color: '#c5c9c7', lineHeight: 1.5, marginBottom: 22 }}>{t('startTrial.pwDesc')}</p>
            <label htmlFor="set-password" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#c5c9c7', marginBottom: 8 }}>
              {t('startTrial.pwLabel')}
            </label>
            <input
              id="set-password" type="password" autoComplete="new-password" autoFocus required minLength={6}
              value={password} onChange={e => setPassword(e.target.value)} placeholder={t('startTrial.pwPlaceholder')}
              style={{ width: '100%', height: 44, background: '#2c302e', border: '1px solid #383d3b', borderRadius: 8, padding: '0 14px', color: '#ffffff', fontSize: '0.95rem', marginBottom: 14 }}
            />
            {error && <p style={{ color: '#ef4444', fontSize: '0.875rem', fontWeight: 500, marginBottom: 14 }} role="alert">{error}</p>}
            <button
              type="submit" disabled={savingPw}
              style={{
                width: '100%', height: 44, background: '#419d78', color: '#ffffff', border: 'none', borderRadius: 8,
                fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                cursor: savingPw ? 'not-allowed' : 'pointer', opacity: savingPw ? 0.7 : 1,
              }}
            >
              {savingPw && <Loader2 size={18} className="animate-spin" />} {t('startTrial.pwSave')}
            </button>
          </form>
        ) : checking ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#c5c9c7', padding: '40px 0' }}>
            <Loader2 size={20} className="animate-spin" /> {t('startTrial.checking')}
          </div>
        ) : (
          <>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#ffffff', marginBottom: 10, letterSpacing: '-0.01em', lineHeight: 1.25 }}>
              {t('billing.needsCardTitle').replace('{n}', String(trialDays))}
            </h1>
            <p style={{ fontSize: '0.95rem', color: '#c5c9c7', lineHeight: 1.5, marginBottom: 22 }}>
              {t('billing.needsCardDesc')}
            </p>

            {notice && (
              <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.875rem', color: '#d97706' }}>
                {notice}
              </div>
            )}
            {error && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.875rem', color: 'var(--red)' }}>
                {error}
              </div>
            )}

            <div style={{ background: '#2c302e', border: '1px solid #383d3b', borderRadius: 10, padding: 18, marginBottom: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <span style={{ fontWeight: 700, color: '#ffffff' }}>{t('billing.planName')}</span>
                <span style={{ color: '#ffffff', fontWeight: 700 }}>
                  {t('billing.planPrice')}<span style={{ color: '#8e9391', fontWeight: 500, fontSize: '0.85rem' }}>{t('billing.planPeriod')}</span>
                </span>
              </div>
              <p style={{ fontSize: '0.85rem', color: '#419d78', fontWeight: 600, marginBottom: 12 }}>
                {t('startTrial.dueToday').replace('{n}', String(trialDays))}
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {features.map((f) => (
                  <li key={f} style={{ display: 'flex', gap: 8, fontSize: '0.875rem', color: '#c5c9c7' }}>
                    <Check size={16} color="#419d78" style={{ flexShrink: 0, marginTop: 2 }} /> {f}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={startTrial}
              disabled={starting}
              style={{
                width: '100%', height: 44, background: '#419d78', color: '#ffffff', border: 'none', borderRadius: 8,
                fontWeight: 700, fontSize: '0.9rem', letterSpacing: '0.03em', textTransform: 'uppercase',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                cursor: starting ? 'not-allowed' : 'pointer', opacity: starting ? 0.7 : 1,
              }}
            >
              {starting ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
              {starting ? t('billing.redirecting') : t('startTrial.addCard')}
            </button>
            <p style={{ fontSize: '0.78rem', color: '#8e9391', textAlign: 'center', marginTop: 10 }}>
              {t('startTrial.secure')}
            </p>

            <button
              type="button"
              onClick={() => logout('/auth?mode=register')}
              style={{ width: '100%', background: 'none', border: 'none', color: '#c5c9c7', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', padding: '6px 0', marginTop: 10 }}
            >
              {t('startTrial.signOut')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
