'use client';
import { useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import api from '@/lib/api';
import { Loader2, Plus, Tag, Copy, Check } from 'lucide-react';

// Promo codes clients type in on the Stripe card page ("Add promotion
// code"). Each one is a Stripe coupon (the discount) + promotion code.
type PromoCode = {
  id: string;
  code: string;
  active: boolean;
  percentOff: number | null;
  amountOff: number | null;
  duration: 'once' | 'repeating' | 'forever' | null;
  months: number | null;
  timesRedeemed: number;
  maxRedemptions: number | null;
  expiresAt: string | null;
  firstTimeOnly: boolean;
  createdAt: string;
};

const apiError = (err: unknown, fallback: string) =>
  (err as AxiosError<{ error?: string }>)?.response?.data?.error || fallback;

const th: React.CSSProperties = {
  padding: '12px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em',
  color: 'var(--text-muted)', background: 'var(--bg-base)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
};
const td: React.CSSProperties = { padding: '14px 16px', fontSize: '0.875rem', borderBottom: '1px solid var(--border)' };
const label: React.CSSProperties = { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 };
const input: React.CSSProperties = {
  width: '100%', height: 40, padding: '0 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
  background: 'var(--bg-base)', color: 'var(--text-primary)', fontSize: '0.9rem',
};

const EMPTY = { code: '', kind: 'percent' as 'percent' | 'amount', value: '', duration: 'once' as 'once' | 'repeating' | 'forever', months: '3', maxRedemptions: '', expiresOn: '', firstTimeOnly: false };

const discountText = (p: PromoCode) => {
  const off = p.percentOff != null ? `${p.percentOff}% off` : `$${(p.amountOff ?? 0).toFixed(2)} off`;
  if (p.duration === 'forever') return `${off}, every month`;
  if (p.duration === 'repeating') return `${off} for ${p.months} month${p.months === 1 ? '' : 's'}`;
  return `${off} the first payment`;
};

export default function AdminPromoCodes() {
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    api.get('/api/admin/promo-codes')
      .then(res => setCodes(res.data.promoCodes))
      .catch(err => setError(apiError(err, 'Could not load promo codes.')))
      .finally(() => setLoading(false));
  }, []);

  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setForm(f => ({ ...f, [k]: v }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    try {
      const res = await api.post('/api/admin/promo-codes', {
        code: form.code,
        ...(form.kind === 'percent' ? { percentOff: Number(form.value) } : { amountOff: Number(form.value) }),
        duration: form.duration,
        ...(form.duration === 'repeating' ? { months: Number(form.months) } : {}),
        maxRedemptions: form.maxRedemptions ? Number(form.maxRedemptions) : null,
        expiresOn: form.expiresOn || null,
        firstTimeOnly: form.firstTimeOnly,
      });
      setCodes(c => [res.data.promoCode, ...c]);
      setForm(EMPTY);
      setShowForm(false);
    } catch (err) {
      setFormError(apiError(err, 'Could not create the promo code.'));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p: PromoCode) => {
    setBusyId(p.id); setError('');
    try {
      const res = await api.put(`/api/admin/promo-codes/${p.id}`, { active: !p.active });
      setCodes(c => c.map(x => (x.id === p.id ? res.data.promoCode : x)));
    } catch (err) {
      setError(apiError(err, 'Could not update the promo code.'));
    } finally {
      setBusyId(null);
    }
  };

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).then(() => { setCopied(code); setTimeout(() => setCopied(null), 1500); }).catch(() => {});
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-base)', overflowY: 'auto' }}>
      <div style={{ padding: '28px 32px 0 32px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: '"Lora", "Georgia", serif', fontSize: '2rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>Promo codes</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '6px 0 0 0' }}>
            Discount codes clients enter on the card page (&ldquo;Add promotion code&rdquo;) when they subscribe.
          </p>
        </div>
        {!showForm && (
          <button className="btn btn-primary" onClick={() => { setShowForm(true); setFormError(''); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> New promo code
          </button>
        )}
      </div>

      <div style={{ padding: '0 32px 32px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {showForm && (
          <form onSubmit={create} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 24 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              <div>
                <label style={label} htmlFor="pc-code">Code</label>
                <input id="pc-code" style={{ ...input, textTransform: 'uppercase' }} required placeholder="e.g. WELCOME20"
                  value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} maxLength={40} />
              </div>
              <div>
                <label style={label} htmlFor="pc-value">Discount</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input id="pc-value" style={input} required type="number" min={form.kind === 'percent' ? 1 : 0.5}
                    max={form.kind === 'percent' ? 100 : 10000} step={form.kind === 'percent' ? 1 : 0.01}
                    placeholder={form.kind === 'percent' ? '20' : '5.00'} value={form.value} onChange={e => set('value', e.target.value)} />
                  <select style={{ ...input, width: 90 }} value={form.kind} onChange={e => set('kind', e.target.value as 'percent' | 'amount')} aria-label="Discount type">
                    <option value="percent">%</option>
                    <option value="amount">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={label} htmlFor="pc-duration">Applies to</label>
                <select id="pc-duration" style={input} value={form.duration} onChange={e => set('duration', e.target.value as typeof EMPTY.duration)}>
                  <option value="once">First payment only</option>
                  <option value="repeating">A number of months</option>
                  <option value="forever">Every payment</option>
                </select>
              </div>
              {form.duration === 'repeating' && (
                <div>
                  <label style={label} htmlFor="pc-months">Months</label>
                  <input id="pc-months" style={input} required type="number" min={1} max={36} value={form.months} onChange={e => set('months', e.target.value)} />
                </div>
              )}
              <div>
                <label style={label} htmlFor="pc-max">Max uses (optional)</label>
                <input id="pc-max" style={input} type="number" min={1} placeholder="Unlimited" value={form.maxRedemptions} onChange={e => set('maxRedemptions', e.target.value)} />
              </div>
              <div>
                <label style={label} htmlFor="pc-exp">Last day to use (optional)</label>
                <input id="pc-exp" style={input} type="date" value={form.expiresOn} onChange={e => set('expiresOn', e.target.value)} />
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, fontSize: '0.875rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input type="checkbox" checked={form.firstTimeOnly} onChange={e => set('firstTimeOnly', e.target.checked)} />
              Only for clients who have never paid before
            </label>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '12px 0 0 0' }}>
              New clients start with a 7-day free trial; the discount applies to their payments after it.
            </p>
            {formError && <p style={{ color: 'var(--red)', fontSize: '0.875rem', fontWeight: 500, margin: '12px 0 0 0' }} role="alert">{formError}</p>}
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button type="submit" className="btn btn-primary" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {saving && <Loader2 size={16} className="animate-spin" />} Create code
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setForm(EMPTY); setFormError(''); }}>Cancel</button>
            </div>
          </form>
        )}

        {error && <p style={{ color: 'var(--red)', fontSize: '0.875rem', fontWeight: 500, margin: 0 }} role="alert">{error}</p>}

        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflowX: 'auto' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48, color: 'var(--text-muted)' }}><Loader2 className="animate-spin" /></div>
          ) : codes.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <Tag size={28} style={{ marginBottom: 10 }} />
              <p style={{ margin: 0 }}>No promo codes yet.</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={th}>CODE</th><th style={th}>DISCOUNT</th><th style={th}>USED</th>
                  <th style={th}>EXPIRES</th><th style={th}>STATUS</th><th style={th} />
                </tr>
              </thead>
              <tbody>
                {codes.map(p => {
                  const expired = !!p.expiresAt && new Date(p.expiresAt) < new Date();
                  const usedUp = p.maxRedemptions != null && p.timesRedeemed >= p.maxRedemptions;
                  const status = !p.active ? 'Off' : expired ? 'Expired' : usedUp ? 'Used up' : 'Active';
                  const live = status === 'Active';
                  return (
                    <tr key={p.id}>
                      <td style={td}>
                        <button onClick={() => copy(p.code)} title="Copy code"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9rem', background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 8px', color: 'var(--text-primary)', cursor: 'pointer' }}>
                          {p.code} {copied === p.code ? <Check size={13} color="var(--green)" /> : <Copy size={13} />}
                        </button>
                        {p.firstTimeOnly && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>First-time clients only</div>}
                      </td>
                      <td style={td}>{discountText(p)}</td>
                      <td style={td}>{p.timesRedeemed}{p.maxRedemptions != null ? ` / ${p.maxRedemptions}` : ''}</td>
                      <td style={td}>{p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : '—'}</td>
                      <td style={td}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: live ? 'rgba(16,185,129,0.1)' : 'var(--bg-hover)', color: live ? 'var(--green)' : 'var(--text-muted)' }}>
                          {status}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: 'right' }}>
                        <button className="btn btn-secondary btn-sm" disabled={busyId === p.id} onClick={() => toggle(p)}>
                          {busyId === p.id ? <Loader2 size={14} className="animate-spin" /> : p.active ? 'Turn off' : 'Turn on'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
          Turning a code off stops new clients using it; clients who already used it keep their discount.
        </p>
      </div>
    </div>
  );
}
