'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  Globe, User, Bell, CreditCard,
  HelpCircle, AlertTriangle, Check, Copy,
  Mail, Shield, ArrowRight, HelpCircle as HelpIcon, Plus, Loader2, Sun, Moon,
  Sparkles, ExternalLink, type LucideIcon
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { CATEGORIES } from '@/lib/categories';

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: 'OWNER' | 'EDITOR' | 'VIEWER';
  avatar: string;
};

const INITIAL_TEAM: TeamMember[] = [
  { id: '1', name: 'Alex Johnson', email: 'alex@serpsupport.com', role: 'OWNER', avatar: 'AJ' },
  { id: '2', name: 'Sarah Miller', email: 'sarah@serpsupport.com', role: 'EDITOR', avatar: 'SM' },
  { id: '3', name: 'David Lee', email: 'david@serpsupport.com', role: 'VIEWER', avatar: 'DL' },
];

export default function SettingsPage() {
  const { t } = useLanguage();
  const { workspace, user, setWorkspace, refreshWorkspace } = useAuth();
  
  const FAQS = [
    { q: t('settings.faq1Q'), a: t('settings.faq1A') },
    { q: t('settings.faq2Q'), a: t('settings.faq2A') },
    { q: t('settings.faq3Q'), a: t('settings.faq3A') }
  ];
  
  // Website profile state. New users land here with no workspace yet:
  // the first save creates it (and triggers their first match).
  // Email-only signups get the start of their email as a placeholder name:
  // treat that as not filled in yet.
  const realName = (u?: { name?: string; email?: string } | null) =>
    u?.name && u.name !== u.email?.split('@')[0] ? u.name : '';
  const [profileName, setProfileName] = useState(realName(user));
  const [siteDomain, setSiteDomain] = useState(workspace?.domain || '');
  const [category, setCategory] = useState(workspace?.niche || '');
  const [description, setDescription] = useState(workspace?.description || '');
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (workspace) {
      setSiteDomain(workspace.domain || '');
      if (workspace.niche) setCategory(workspace.niche);
      setDescription(workspace.description || '');
    }
  }, [workspace]);

  useEffect(() => { if (!profileName) setProfileName(realName(user)); }, [user?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const cleanDomain = siteDomain.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const profileFields = [profileName.trim(), user?.email || '', cleanDomain, category, description.trim()];
  const filledCount = profileFields.filter(Boolean).length;
  const profileComplete = !!workspace && filledCount === profileFields.length;
  // Old values not in today's list (e.g. "Business & Finance") stay selectable.
  const categoryOptions: string[] = category && !(CATEGORIES as readonly string[]).includes(category) ? [category, ...CATEGORIES] : [...CATEGORIES];

  const handleSaveWebsite = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaveSuccess(false);
    setSaveError(null);
    if (!profileName.trim() || !cleanDomain || !category || !description.trim()) {
      setSaveError(t('settings.fillRequired'));
      return;
    }
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleanDomain)) {
      setSaveError(t('settings.invalidDomain'));
      return;
    }
    setSaveLoading(true);
    try {
      if (profileName.trim() !== user?.name) {
        await api.patch('/api/auth/profile', { name: profileName.trim() });
      }
      const isNew = !workspace;
      const res = isNew
        ? await api.post('/api/workspaces', { domain: cleanDomain, websiteName: cleanDomain, description: description.trim(), niche: category })
        : await api.patch('/api/workspaces/mine', { domain: cleanDomain, description: description.trim(), niche: category });
      setWorkspace(res.data.workspace);
      await refreshWorkspace();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.response?.data?.error || t('settings.failedUpdate'));
    } finally {
      setSaveLoading(false);
    }
  };

  // Billing state
  type BillingStatus = {
    subscriptionStatus: 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'EXPIRED';
    trialEndsAt: string | null;
    isTrialActive: boolean;
    trialDaysLeft: number;
    hasAccess: boolean;
    isSubscribed: boolean;
    renewalDate: string | null;
    daysUntilRenewal: number;
    cancelAtPeriodEnd: boolean;
    needsCard?: boolean;
    isCardTrial?: boolean;
    isFreeAccess?: boolean;
    freeAccessUntil?: string | null;
    freeAccessDaysLeft?: number | null;
    trialDays?: number;
    platformMode?: 'BETA' | 'PAID';
  };
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(null);
  const [billingActionLoading, setBillingActionLoading] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  useEffect(() => {
    api.get('/api/billing/status').then(res => setBillingStatus(res.data)).catch(() => {});
  }, []);

  const handleSubscribe = async () => {
    setBillingActionLoading(true);
    setBillingError(null);
    try {
      const res = await api.post('/api/billing/create-checkout-session');
      window.location.href = res.data.url;
    } catch (err: any) {
      setBillingError(err.response?.data?.error || t('billing.checkoutError'));
      setBillingActionLoading(false);
    }
  };

  const handleManageBilling = async () => {
    setBillingActionLoading(true);
    setBillingError(null);
    try {
      const res = await api.post('/api/billing/create-portal-session');
      window.location.href = res.data.url;
    } catch (err: any) {
      setBillingError(err.response?.data?.error || t('billing.checkoutError'));
      setBillingActionLoading(false);
    }
  };

  // Account state
  const [accountName, setAccountName] = useState(user?.name || 'Jane Doe');
  const [accountEmail, setAccountEmail] = useState(user?.email || 'jane@example.com');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Team state
  const [team, setTeam] = useState<TeamMember[]>(INITIAL_TEAM);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    let saved = localStorage.getItem('bl_theme');
    if (saved === 'color') saved = 'dark';
    setTheme((saved as 'light' | 'dark') || 'dark');
  }, []);

  const changeTheme = (t: 'light' | 'dark') => {
    setTheme(t);
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('bl_theme', t);
  };

  // Referral state
  const [referralLink] = useState('https://app.serpsupport.com/register?ref=jane778');
  const [copiedRef, setCopiedRef] = useState(false);

  // Notification state
  const [notifNewRequest, setNotifNewRequest] = useState(true);
  const [notifMessages, setNotifMessages] = useState(true);
  const [notifStatusUpdate, setNotifStatusUpdate] = useState(true);

  // Help support ticket state
  const [supportMsg, setSupportMsg] = useState('');
  const [supportSuccess, setSupportSuccess] = useState(false);
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportError, setSupportError] = useState('');

  // Copy referral utility
  const copyReferral = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  // Add team member utility
  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const newMember: TeamMember = {
      id: Date.now().toString(),
      name: inviteEmail.split('@')[0],
      email: inviteEmail,
      role: inviteRole,
      avatar: inviteEmail.substring(0, 2).toUpperCase()
    };
    setTeam(prev => [...prev, newMember]);
    setInviteEmail('');
  };

  // Remove team member utility
  const handleRemoveMember = (id: string) => {
    setTeam(prev => prev.filter(m => m.id !== id));
  };

  // Change member role
  const handleChangeRole = (id: string, role: 'OWNER' | 'EDITOR' | 'VIEWER') => {
    setTeam(prev => prev.map(m => m.id === id ? { ...m, role } : m));
  };

  // Submit help ticket
  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMsg.trim()) return;
    setSupportSubmitting(true);
    setSupportError('');
    try {
      await api.post('/api/tickets', { message: supportMsg });
      setSupportSuccess(true);
      setSupportMsg('');
      setTimeout(() => setSupportSuccess(false), 3000);
    } catch (err: any) {
      setSupportError(err?.response?.data?.error || t('settings.ticketError'));
    } finally {
      setSupportSubmitting(false);
    }
  };

  return (
    <div className="settings-layout">
      {/* Settings Sub-Sidebar Navigation */}
      <aside className="settings-sidebar">
        <h2>{t('settings.title')}</h2>
        {([
          { label: t('settings.navProfile'), id: 'website-profile', icon: Globe },
          { label: t('settings.navAccount'), id: 'account', icon: User },
          // { label: t('settings.navInvite'), id: 'invite', icon: Gift },
          { label: t('settings.navNotifications'), id: 'notifications', icon: Bell },
          { label: t('settings.navBilling'), id: 'billing', icon: CreditCard },
          { label: t('settings.navHelp'), id: 'help', icon: HelpCircle },
          // { label: t('settings.navDanger'), id: 'danger', icon: AlertTriangle, color: 'var(--red)' }
        ] as { label: string; id: string; icon: LucideIcon; color?: string }[]).map(s => (
          <a key={s.id} href={`#${s.id}`} className="settings-nav-item" style={{ color: s.color || 'var(--text-secondary)' }}>
            <s.icon size={16} />
            {s.label}
          </a>
        ))}
      </aside>

      {/* Settings Sections Area */}
      <div className="settings-content">
        <style>{`
          .settings-content .btn:not(.btn-outline) {
            background: #1a1a1a !important;
            color: #fff !important;
            border: 1px solid #1a1a1a !important;
            box-shadow: none !important;
          }
          .settings-content .btn:not(.btn-outline):hover {
            background: #000 !important;
            border-color: #000 !important;
          }
          .settings-content .btn-outline {
            background: transparent !important;
            color: var(--text-primary) !important;
            border: 1px solid var(--border) !important;
          }
          .settings-content .btn-outline:hover {
            background: var(--bg-hover) !important;
          }
          .settings-content .btn.pf-save:not(.btn-outline) { background: #2F6BFF !important; border-color: #2F6BFF !important; padding: 10px 22px; font-size: 0.95rem; }
          .settings-content .btn.pf-save:not(.btn-outline):hover { background: #1E4FD1 !important; border-color: #1E4FD1 !important; }
          .pf-input { width: 100%; height: 46px; font-size: 0.95rem; padding: 0 14px; }
          .pf-input[readonly] { opacity: 1; cursor: default; }
          .pf-empty { border-color: rgba(47,107,255,0.55) !important; background: rgba(47,107,255,0.04) !important; }
          .pf-badge { font-family: monospace; font-size: 0.72rem; color: #2F6BFF; background: rgba(47,107,255,0.08); padding: 2px 8px; border-radius: 4px; }
          .pf-badge-ok { color: #15803D; background: rgba(21,128,61,0.08); }
        `}</style>
        
        {/* Header */}
        <div style={{ padding: '24px 0 20px', borderBottom: '1px solid var(--border)', marginBottom: 32 }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{t('settings.title')}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 4 }}>{t('settings.subtitle')}</p>
        </div>

        {/* 1. Website Profile */}
        <section id="website-profile" style={{ marginBottom: 48 }}>
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Globe size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{t('settings.hProfile')}</h2>
          </div>
          {!profileComplete && (
            <div style={{ maxWidth: 760, background: 'rgba(47,107,255,0.06)', border: '1px solid rgba(47,107,255,0.25)', borderRadius: 12, padding: '18px 22px', marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>{t('settings.welcomeTitle')}</strong>
                <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#2F6BFF' }}>
                  {t('settings.filledOf').replace('{n}', String(filledCount)).replace('{total}', String(profileFields.length))}
                </span>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '8px 0 14px 0' }}>{t('settings.welcomeDesc')}</p>
              <div style={{ height: 4, background: 'rgba(47,107,255,0.15)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(filledCount / profileFields.length) * 100}%`, background: '#2F6BFF', borderRadius: 4, transition: 'width .2s' }} />
              </div>
            </div>
          )}

          <form onSubmit={handleSaveWebsite} style={{ maxWidth: 760 }}>
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>{t('settings.yourProfile')}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>{t('settings.yourProfileDesc')}</p>
              </div>

              {([
                { id: 'pf-name', label: t('settings.pfName'), value: profileName, set: setProfileName, placeholder: t('settings.pfNamePh') },
                { id: 'pf-email', label: t('settings.pfEmail'), value: user?.email || '', readOnly: true },
                { id: 'pf-url', label: t('settings.websiteUrl'), value: siteDomain, set: setSiteDomain, placeholder: t('settings.pfUrlPh') },
              ] as { id: string; label: string; value: string; set?: (v: string) => void; placeholder?: string; readOnly?: boolean }[]).map(f => (
                <div key={f.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label htmlFor={f.id} style={{ fontSize: '0.875rem', fontWeight: 600 }}>{f.label}</label>
                    {f.readOnly
                      ? <span className="pf-badge pf-badge-ok">✓ {t('settings.fromSignup')}</span>
                      : <span className="pf-badge">{t('settings.required')}</span>}
                  </div>
                  <input
                    id={f.id} type="text" value={f.value} readOnly={f.readOnly} placeholder={f.placeholder}
                    onChange={f.set ? e => f.set!(e.target.value) : undefined}
                    className={`input-field pf-input ${!f.readOnly && !f.value.trim() ? 'pf-empty' : ''}`}
                  />
                  {f.readOnly && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '6px 0 0 0' }}>{t('settings.pfEmailHint')}</p>}
                </div>
              ))}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label htmlFor="pf-category" style={{ fontSize: '0.875rem', fontWeight: 600 }}>{t('settings.pfCategory')}</label>
                  <span className="pf-badge">{t('settings.required')}</span>
                </div>
                <select id="pf-category" value={category} onChange={e => setCategory(e.target.value)} className={`input-field pf-input ${!category ? 'pf-empty' : ''}`}>
                  <option value="" disabled>{t('settings.chooseCategory')}</option>
                  {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label htmlFor="pf-desc" style={{ fontSize: '0.875rem', fontWeight: 600 }}>{t('settings.pfDesc')}</label>
                  <span className="pf-badge">{t('settings.required')}</span>
                </div>
                <textarea
                  id="pf-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder={t('settings.pfDescPh')}
                  className={`input-field pf-input ${!description.trim() ? 'pf-empty' : ''}`} style={{ height: 120, padding: '12px 14px', resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 24, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary pf-save" disabled={saveLoading} style={{ width: 'fit-content' }}>
                {saveLoading ? <Loader2 size={16} className="animate-spin" /> : null}
                {saveLoading ? t('settings.saving') : t('settings.saveChanges')}
              </button>
              {saveSuccess ? (
                <span style={{ color: 'var(--green)', fontSize: '0.8125rem', fontWeight: 600 }}>✓ {t('settings.success')}</span>
              ) : saveError ? (
                <span style={{ color: 'var(--red)', fontSize: '0.8125rem', fontWeight: 600 }} role="alert">{saveError}</span>
              ) : (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>{t('settings.changeAnytime')}</span>
              )}
            </div>
          </form>
        </section>

        {/* 2. Account */}
        <section id="account" style={{ marginBottom: 48 }}>
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <User size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{t('settings.hAccount')}</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 600 }}>
            <div className="input-group">
              <label className="input-label">{t('settings.yourName')}</label>
              <input type="text" value={accountName} onChange={e => setAccountName(e.target.value)} className="input-field" placeholder="Full Name" />
            </div>
            <div className="input-group">
              <label className="input-label">{t('settings.emailAddress')}</label>
              <input type="email" value={accountEmail} onChange={e => setAccountEmail(e.target.value)} className="input-field" placeholder="email@example.com" />
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20, marginTop: 10 }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 12 }}>{t('settings.appearance')}</h3>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  onClick={() => changeTheme('light')}
                  className={`btn ${theme === 'light' ? 'btn-outline' : 'btn-primary'}`}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 40 }}
                >
                  <Sun size={16} /> {t('settings.lightMode')}
                </button>
                <button
                  onClick={() => changeTheme('dark')}
                  className={`btn ${theme === 'dark' ? 'btn-outline' : 'btn-primary'}`}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 40 }}
                >
                  <Moon size={16} /> {t('settings.darkMode')}
                </button>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20, marginTop: 10 }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 12 }}>{t('settings.changePassword')}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="input-group">
                  <label className="input-label">{t('settings.newPassword')}</label>
                  <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="input-field" placeholder="••••••••" />
                </div>
                <div className="input-group">
                  <label className="input-label">{t('settings.confirmPassword')}</label>
                  <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="input-field" placeholder="••••••••" />
                </div>
              </div>
            </div>
            <button className="btn btn-primary" style={{ width: 'fit-content', marginTop: 8 }}>{t('settings.updateProfile')}</button>
          </div>
        </section>



        {/* 4. Invite a Friend — hidden for now */}
        {/* <section id="invite" style={{ marginBottom: 48 }}>
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Gift size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{t('settings.hInvite')}</h2>
          </div>
          <div style={{ background: 'linear-gradient(135deg, var(--bg-surface), var(--border-subtle))', padding: '24px 32px', borderRadius: 'var(--radius)', border: '1px solid var(--border)', maxWidth: 640 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 8 }}>{t('settings.inviteTitle')}</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.5 }}>
              {t('settings.inviteDesc')}
            </p>

            <div style={{ display: 'flex', gap: 10 }}>
              <input type="text" value={referralLink} readOnly className="input-field" style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.8125rem' }} />
              <button onClick={copyReferral} className={`btn ${copiedRef ? 'btn-success' : 'btn-secondary'}`} style={{ minWidth: 100 }}>
                {copiedRef ? <Check size={15} /> : <Copy size={15} />}
                {copiedRef ? t('settings.copiedBtn') : t('settings.copyBtn')}
              </button>
            </div>
          </div>
        </section> */}

        {/* 5. Notifications */}
        <section id="notifications" style={{ marginBottom: 48 }}>
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Bell size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{t('settings.hNotifications')}</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { title: t('settings.notifConnTitle'), desc: t('settings.notifConnDesc'), val: notifNewRequest, set: setNotifNewRequest },
              { title: t('settings.notifMsgTitle'), desc: t('settings.notifMsgDesc'), val: notifMessages, set: setNotifMessages },
              { title: t('settings.notifStatusTitle'), desc: t('settings.notifStatusDesc'), val: notifStatusUpdate, set: setNotifStatusUpdate }
            ].map((n, idx) => (
              <label key={idx} style={{ display: 'flex', gap: 12, padding: '14px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', selectText: 'none' } as any}>
                <input type="checkbox" checked={n.val} onChange={e => n.set(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--accent)' }} />
                <div>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{n.title}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>{n.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </section>

        {/* 6. Billing */}
        <section id="billing" style={{ marginBottom: 48 }}>
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <CreditCard size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{t('settings.hBilling')}</h2>
          </div>

          {billingStatus?.platformMode !== 'BETA' && billingStatus?.isFreeAccess && !billingStatus.isSubscribed ? (
            <div style={{ background: 'rgba(168, 85, 247, 0.06)', border: '1px solid #a855f7', padding: 24, borderRadius: 'var(--radius)', maxWidth: 420 }}>
              <span className="pill" style={{ fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, background: '#a855f7', color: '#fff' }}>
                <Sparkles size={12} /> {t('billing.freeBadge')}
              </span>
              <p style={{ marginTop: 14, fontSize: '1.125rem', fontWeight: 700 }}>{t('billing.freeTitle')}</p>
              <p style={{ marginTop: 8, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                {billingStatus.freeAccessUntil
                  ? t('billing.freeUntil').replace('{d}', new Date(billingStatus.freeAccessUntil).toLocaleDateString())
                  : t('billing.freeForever')}
              </p>
            </div>
          ) : billingStatus?.platformMode === 'BETA' ? (
            <div style={{ background: 'rgba(168, 85, 247, 0.06)', border: '1px solid #a855f7', padding: 24, borderRadius: 'var(--radius)', maxWidth: 420 }}>
              <span className="pill" style={{ fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, background: '#a855f7', color: '#fff' }}>
                <Sparkles size={12} /> {t('billing.betaBadge')}
              </span>
              <p style={{ marginTop: 14, fontSize: '1.125rem', fontWeight: 700 }}>{t('billing.betaTitle')}</p>
              <p style={{ marginTop: 8, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{t('billing.betaDesc')}</p>
            </div>
          ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', maxWidth: 800 }}>
            {/* Card 1: Remaining Days */}
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 24, borderRadius: 'var(--radius)' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8 }}>{t('billing.statusTitle')}</h3>
              
              <div style={{ marginTop: 14 }}>
                <p style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1 }}>
                  {billingStatus?.isSubscribed
                    ? billingStatus.daysUntilRenewal
                    : billingStatus?.isTrialActive
                    ? billingStatus.trialDaysLeft
                    : 0}
                </p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4, fontWeight: 500 }}>
                  {t('billing.daysRemaining')}
                </p>
              </div>

              <p style={{ marginTop: 16, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                {billingStatus?.isSubscribed && billingStatus.isCardTrial
                  ? (billingStatus.cancelAtPeriodEnd
                    ? t('billing.trialCancelsIn').replace('{n}', String(billingStatus.daysUntilRenewal))
                    : t('billing.firstChargeIn').replace('{n}', String(billingStatus.daysUntilRenewal)))
                  : billingStatus?.isSubscribed
                  ? (billingStatus.cancelAtPeriodEnd
                    ? t('billing.cancelsIn').replace('{n}', String(billingStatus.daysUntilRenewal))
                    : t('billing.renewsIn').replace('{n}', String(billingStatus.daysUntilRenewal)))
                  : billingStatus?.isTrialActive
                  ? t('billing.trialActive').replace('{n}', String(billingStatus.trialDaysLeft))
                  : billingStatus?.needsCard
                  ? t('billing.needsCardTitle').replace('{n}', String(billingStatus.trialDays ?? 7))
                  : billingStatus
                  ? t('billing.trialExpired')
                  : ' '}
              </p>
              {billingStatus?.subscriptionStatus === 'PAST_DUE' && (
                <p style={{ marginTop: 8, fontSize: '0.8125rem', color: 'var(--red)', fontWeight: 600 }}>{t('billing.pastDue')}</p>
              )}
            </div>

            {/* Card 2: Plan + action (Update Subscription if subscribed, Subscribe Now otherwise) */}
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 24, borderRadius: 'var(--radius)' }}>
              <span className="pill pill-live" style={{ fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Sparkles size={12} /> {t('billing.planName')}
              </span>
              <p style={{ marginTop: 14, fontSize: '1.75rem', fontWeight: 800 }}>
                {t('billing.planPrice')}
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>{t('billing.planPeriod')}</span>
              </p>
              {!billingStatus?.isSubscribed && (
                <p style={{ marginTop: 8, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {billingStatus?.needsCard ? t('billing.needsCardDesc') : t('billing.upgradePrompt')}
                </p>
              )}

              {billingStatus?.isSubscribed ? (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={handleManageBilling}
                  disabled={billingActionLoading}
                  style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {billingActionLoading ? <Loader2 size={14} className="animate-spin" /> : <ExternalLink size={14} />}
                  {t('settings.updateCard')}
                </button>
              ) : (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleSubscribe}
                  disabled={billingActionLoading}
                  style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {billingActionLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                  {billingStatus?.needsCard ? t('billing.startTrialBtn') : t('billing.subscribeBtn')}
                </button>
              )}

              {billingError && (
                <p style={{ marginTop: 10, fontSize: '0.8125rem', color: 'var(--red)', fontWeight: 600 }}>{billingError}</p>
              )}
            </div>
          </div>
          )}
        </section>

        {/* 7. Help & FAQ */}
        <section id="help" style={{ marginBottom: 48 }}>
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <HelpCircle size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{t('settings.hHelp')}</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 30 }}>
            {FAQS.map((faq, idx) => (
              <details key={idx} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '12px 16px', cursor: 'pointer' }}>
                <summary style={{ fontWeight: 600, fontSize: '0.875rem', listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {faq.q}
                  <Plus size={14} style={{ color: 'var(--text-muted)' }} />
                </summary>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.5, cursor: 'default' }}>{faq.a}</p>
              </details>
            ))}
          </div>

          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', padding: 20, borderRadius: 'var(--radius)' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 6 }}>{t('settings.stillNeedHelp')}</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 16 }}>{t('settings.ticketDesc')}</p>
            <form onSubmit={handleSupportSubmit}>
              <textarea value={supportMsg} onChange={e => setSupportMsg(e.target.value)} className="input-field" style={{ height: 80, padding: '10px 12px', marginBottom: 12, fontSize: '0.8125rem' }} placeholder={t('settings.ticketPlaceholder')} required />
              <button type="submit" className="btn btn-secondary btn-sm" disabled={supportSubmitting} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {supportSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
                {t('settings.submitTicket')}
              </button>
            </form>
            {supportSuccess && (
              <p style={{ color: 'var(--green)', fontSize: '0.75rem', fontWeight: 600, marginTop: 10 }}>{t('settings.ticketSuccess')}</p>
            )}
            {supportError && (
              <p style={{ color: 'var(--red)', fontSize: '0.75rem', fontWeight: 600, marginTop: 10 }}>{supportError}</p>
            )}
          </div>
        </section>

        {/* 8. Danger Zone
        <section id="danger">
          <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', zIndex: 5, padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <AlertTriangle size={18} color="var(--red)" />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--red)' }}>{t('settings.hDanger')}</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, background: 'rgba(220, 38, 38, 0.05)', border: '1px dashed var(--red)', padding: 24, borderRadius: 'var(--radius)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700 }}>{t('settings.deleteWorkspace')}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{t('settings.deleteWorkspaceDesc')}</p>
              </div>
              <button className="btn btn-danger btn-sm">{t('settings.deleteWorkspace')}</button>
            </div>

            <div style={{ borderTop: '1px solid rgba(220, 38, 38, 0.1)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700 }}>{t('settings.deleteAccount')}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{t('settings.deleteAccountDesc')}</p>
              </div>
              <button className="btn btn-danger btn-sm">{t('settings.deleteAccount')}</button>
            </div>
          </div>
        </section>
        */}

      </div>
    </div>
  );
}
