'use client';
import { useEffect, useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import api from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import { Loader2, Receipt, Search, ExternalLink, X } from 'lucide-react';

type Transaction = {
  id: string;
  number: string | null;
  date: string;
  userId: string | null;
  name: string | null;
  email: string | null;
  domain: string | null;
  reason: string | null;
  isTrialStart: boolean;
  amount: number;
  amountPaid: number;
  currency: string;
  status: 'open' | 'paid' | 'uncollectible' | 'void';
  invoiceUrl: string | null;
  customerId: string | null;
};

type Month = { month: string; revenue: number; payments: number; payers: number; failed: number };

type Data = {
  months: number;
  currency: string;
  stripeMode: 'test' | 'live';
  truncated: boolean;
  totals: { revenue: number; payments: number; thisMonth: number; average: number };
  monthly: Month[];
  transactions: Transaction[];
};

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  paid: { bg: 'rgba(16, 185, 129, 0.1)', color: 'var(--green)' },
  open: { bg: 'rgba(245, 158, 11, 0.1)', color: '#d97706' },
  uncollectible: { bg: 'rgba(239, 68, 68, 0.1)', color: 'var(--red)' },
  void: { bg: 'var(--bg-hover)', color: 'var(--text-muted)' },
};

const th: React.CSSProperties = {
  padding: '12px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em',
  color: 'var(--text-muted)', background: 'var(--bg-base)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
};
const td: React.CSSProperties = { padding: '14px 16px', fontSize: '0.875rem' };

export default function AdminTransactions() {
  const { t, locale } = useLanguage();
  const [data, setData] = useState<Data | null>(null);
  const [months, setMonths] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;

  useEffect(() => {
    let cancelled = false;
    api.get('/api/admin/transactions', { params: { months } })
      .then(res => { if (!cancelled) { setData(res.data); setError(''); } })
      .catch((err: unknown) => {
        if (!cancelled) setError((err as AxiosError<{ error?: string }>)?.response?.data?.error || t('adminTx.failedLoad'));
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months]);

  const money = (n: number, currency = data?.currency || 'USD') =>
    new Intl.NumberFormat(locale || undefined, { style: 'currency', currency }).format(n);

  const monthLabel = (key: string) => {
    const [y, m] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(locale || undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  };

  const typeLabel = (tx: Transaction) => {
    if (tx.isTrialStart) return t('adminTx.typeTrial');
    switch (tx.reason) {
      case 'subscription_create': return t('adminTx.typeNew');
      case 'subscription_cycle': return t('adminTx.typeRenewal');
      case 'subscription_update': return t('adminTx.typeChange');
      default: return t('adminTx.typeOther');
    }
  };

  const statusLabel = (s: string) => t(`adminTx.status_${s}`);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.transactions.filter(tx => {
      if (monthFilter && !tx.date.startsWith(monthFilter)) return false;
      if (!q) return true;
      return [tx.name, tx.email, tx.domain, tx.number].some(v => v?.toLowerCase().includes(q));
    });
  }, [data, search, monthFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const monthlyNewestFirst = data ? [...data.monthly].reverse() : [];

  const tiles = data ? [
    { label: t('adminTx.tileRevenue').replace('{n}', String(data.months)), value: money(data.totals.revenue) },
    { label: t('adminTx.tileThisMonth'), value: money(data.totals.thisMonth) },
    { label: t('adminTx.tilePayments'), value: String(data.totals.payments) },
    { label: t('adminTx.tileAverage'), value: money(data.totals.average) },
  ] : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-base)' }}>
      <div style={{ padding: '28px 32px 0 32px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: '"Lora", "Georgia", serif', fontSize: '2rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
            {t('adminTx.title')}
            {data?.stripeMode === 'test' && (
              <span style={{ marginLeft: 10, verticalAlign: 'middle', fontFamily: 'inherit', fontSize: '0.7rem', fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: 'rgba(245, 158, 11, 0.12)', color: '#d97706' }}>
                {t('adminTx.testMode')}
              </span>
            )}
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '6px 0 0 0' }}>{t('adminTx.sub')}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={months}
            onChange={e => { setLoading(true); setMonths(Number(e.target.value)); setMonthFilter(null); setPage(1); }}
            className="input-field"
            style={{ width: 'auto', background: 'var(--bg-surface)' }}
            aria-label={t('adminTx.range')}
          >
            {[3, 6, 12, 24].map(n => (
              <option key={n} value={n}>{t('adminTx.lastMonths').replace('{n}', String(n))}</option>
            ))}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder={t('adminTx.search')}
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="input-field"
              style={{ paddingLeft: 40, width: 280, background: 'var(--bg-surface)' }}
            />
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 32px 40px 32px' }}>
        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 8, padding: '12px 16px', marginBottom: 24, fontSize: '0.875rem', color: 'var(--red)' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Loader2 className="animate-spin" size={24} color="var(--text-muted)" />
          </div>
        ) : data && (
          <>
            {/* Totals */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
              {tiles.map(tile => (
                <div key={tile.label} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '12px 18px', minWidth: 160 }}>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>{tile.value}</div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.03em', marginTop: 2 }}>{tile.label.toUpperCase()}</div>
                </div>
              ))}
            </div>

            {/* By month */}
            <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 10px 0' }}>{t('adminTx.byMonth')}</h2>
            <div style={{ overflow: 'auto', marginBottom: 32, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
              <table style={{ width: '100%', minWidth: 600, borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={th}>{t('adminTx.hMonth')}</th>
                    <th style={{ ...th, textAlign: 'right' }}>{t('adminTx.hPayments')}</th>
                    <th style={{ ...th, textAlign: 'right' }}>{t('adminTx.hPayers')}</th>
                    <th style={{ ...th, textAlign: 'right' }}>{t('adminTx.hFailed')}</th>
                    <th style={{ ...th, textAlign: 'right' }}>{t('adminTx.hRevenue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyNewestFirst.map(m => {
                    const active = monthFilter === m.month;
                    return (
                      <tr
                        key={m.month}
                        onClick={() => { setMonthFilter(active ? null : m.month); setPage(1); }}
                        title={t('adminTx.clickToFilter')}
                        style={{ borderTop: '1px solid var(--border)', cursor: 'pointer', background: active ? 'var(--bg-hover)' : 'transparent' }}
                      >
                        <td style={{ ...td, fontWeight: active ? 700 : 500 }}>{monthLabel(m.month)}</td>
                        <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{m.payments}</td>
                        <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{m.payers}</td>
                        <td style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: m.failed ? 'var(--red)' : 'var(--text-muted)' }}>{m.failed}</td>
                        <td style={{ ...td, textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{money(m.revenue)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* All payments */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 10px 0' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>{t('adminTx.allPayments')}</h2>
              {monthFilter && (
                <button
                  onClick={() => { setMonthFilter(null); setPage(1); }}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  {monthLabel(monthFilter)} <X size={12} />
                </button>
              )}
            </div>
            {data.truncated && (
              <p style={{ fontSize: '0.8rem', color: '#d97706', margin: '0 0 10px 0' }}>{t('adminTx.truncated')}</p>
            )}

            {filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ background: 'var(--bg-hover)', display: 'inline-flex', padding: 20, borderRadius: '50%', marginBottom: 16 }}>
                  <Receipt color="var(--text-muted)" size={40} />
                </div>
                <h3>{search || monthFilter ? t('adminTx.noMatch') : t('adminTx.none')}</h3>
              </div>
            ) : (
              <>
                <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                  <table style={{ width: '100%', minWidth: 900, borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        {[t('adminTx.hDate'), t('adminTx.hUser'), t('adminTx.hType'), t('adminTx.hStatus')].map(h => <th key={h} style={th}>{h}</th>)}
                        <th style={{ ...th, textAlign: 'right' }}>{t('adminTx.hAmount')}</th>
                        <th style={th}>{t('adminTx.hInvoice')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map(tx => {
                        const st = STATUS_STYLES[tx.status] || STATUS_STYLES.void;
                        return (
                          <tr key={tx.id} style={{ borderTop: '1px solid var(--border)' }}>
                            <td style={{ ...td, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                              {new Date(tx.date).toLocaleDateString(locale || undefined)}
                            </td>
                            <td style={td}>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{tx.domain || tx.name || '—'}</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                  {tx.email || t('adminTx.unknownUser')}
                                </span>
                              </div>
                            </td>
                            <td style={{ ...td, color: 'var(--text-secondary)' }}>{typeLabel(tx)}</td>
                            <td style={td}>
                              <span style={{ padding: '4px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, background: st.bg, color: st.color }}>
                                {statusLabel(tx.status)}
                              </span>
                            </td>
                            <td style={{ ...td, textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                              {money(tx.status === 'paid' ? tx.amountPaid : tx.amount, tx.currency)}
                            </td>
                            <td style={td}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {tx.invoiceUrl ? (
                                  <a href={tx.invoiceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}>
                                    {tx.number || t('adminSubscriptions.viewInvoice')} <ExternalLink size={11} />
                                  </a>
                                ) : <span style={{ color: 'var(--text-muted)' }}>{tx.number || '—'}</span>}
                                {tx.customerId && (
                                  <a
                                    href={`https://dashboard.stripe.com/${data.stripeMode === 'live' ? '' : 'test/'}customers/${tx.customerId}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: 'var(--text-muted)', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                  >
                                    {t('adminSubscriptions.viewCustomer')} <ExternalLink size={10} />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div style={{ padding: '20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                    {t('inbox.showing')} {(page - 1) * rowsPerPage + 1} - {Math.min(page * rowsPerPage, filtered.length)} / {filtered.length}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => setPage(p => Math.max(p - 1, 1))} disabled={page === 1} className="btn btn-secondary btn-sm">{t('app.previous')}</button>
                    <button onClick={() => setPage(p => Math.min(p + 1, totalPages))} disabled={page === totalPages} className="btn btn-secondary btn-sm">{t('app.next')}</button>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
