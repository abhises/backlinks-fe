'use client';
import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { io } from 'socket.io-client';
import api from '@/lib/api';
import {
  Shield, LayoutDashboard, Settings, Bell,
  LogOut, Sun, Moon, Palette, Menu, X, Globe, Link2, CreditCard, LifeBuoy, MessageSquare, Newspaper, Receipt, UserPlus, Tag
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const NAV = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard', key: 'admin.dashboard' },
  { href: '/admin/users', icon: Shield, label: 'Users', key: 'admin.users' },
  { href: '/admin/subscriptions', icon: CreditCard, label: 'Subscriptions', key: 'admin.subscriptions' },
  { href: '/admin/transactions', icon: Receipt, label: 'Transactions', key: 'admin.transactions' },
  { href: '/admin/promo-codes', icon: Tag, label: 'Promo codes', key: 'admin.promoCodes' },
  { href: '/admin/backlinks', icon: Globe, label: 'Backlinks', key: 'admin.backlinks' },
  { href: '/admin/notifications', icon: Bell, label: 'Notifications', key: 'admin.notifications' },
  { href: '/admin/tickets', icon: LifeBuoy, label: 'Tickets', key: 'admin.tickets' },
  { href: '/admin/feedback', icon: MessageSquare, label: 'Feedback', key: 'admin.feedback' },
  { href: '/admin/blog', icon: Newspaper, label: 'Blog', key: 'admin.blog' },
  { href: '/admin/settings', icon: Settings, label: 'Settings', key: 'admin.settings' },
];

const THEMES = ['dark', 'light', 'color'] as const;
type Theme = typeof THEMES[number];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const { user, logout, loading } = useAuth();

  const router = useRouter();
  const pathname = usePathname();
  const [theme, setTheme] = useState<Theme>('dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openTicketCount, setOpenTicketCount] = useState(0);
  const [newFeedbackCount, setNewFeedbackCount] = useState(0);
  const [newClientCount, setNewClientCount] = useState(0);
  const [cardAddedCount, setCardAddedCount] = useState(0);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [clientToast, setClientToast] = useState<{ id: number; text: string; href: string } | null>(null);

  useEffect(() => {
    if (pathname === '/admin/feedback') setNewFeedbackCount(0);
    if (pathname === '/admin/users') setNewClientCount(0);
    if (pathname === '/admin/subscriptions') setCardAddedCount(0);
  }, [pathname]);

  useEffect(() => {
    if (!clientToast) return;
    const timer = setTimeout(() => setClientToast(null), 8000);
    return () => clearTimeout(timer);
  }, [clientToast]);

  useEffect(() => {
    const saved = (localStorage.getItem('bl_theme') as Theme) || 'dark';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace('/auth'); return; }
    if (user.role !== 'ADMIN') { router.replace('/dashboard'); return; }
  }, [user, loading, router]);

  // Ticket notification badge - fetches current open count, then listens for
  // new tickets in real time over the admin-only socket room.
  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;

    api.get('/api/admin/tickets')
      .then(res => {
        const openCount = res.data.tickets.filter((t: { status: string }) => t.status === 'OPEN').length;
        setOpenTicketCount(openCount);
      })
      .catch(console.error);

    const socketUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const socket = io(socketUrl, { withCredentials: true });
    socket.emit('joinAdmin');
    socket.on('new_ticket', () => {
      setOpenTicketCount(prev => prev + 1);
    });
    socket.on('new_feedback', () => {
      setNewFeedbackCount(prev => prev + 1);
    });
    socket.on('new_client', (c: { name?: string; email: string }) => {
      setNewClientCount(prev => prev + 1);
      setClientToast({ id: Date.now(), text: `New client joined: ${c.name || c.email} (${c.email})`, href: '/admin/users' });
    });
    socket.on('login_without_card', (c: { name?: string; email: string }) => {
      setNewClientCount(prev => prev + 1);
      setClientToast({ id: Date.now(), text: `${c.name || c.email} logged in but hasn't added a card 🔒`, href: '/admin/users' });
    });
    socket.on('card_added', (c: { name?: string; email: string }) => {
      setCardAddedCount(prev => prev + 1);
      setClientToast({ id: Date.now(), text: `${c.name || c.email} added payment details 💳`, href: '/admin/subscriptions' });
    });

    return () => {
      socket.emit('leaveAdmin');
      socket.disconnect();
    };
  }, [user]);

  const cycleTheme = () => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('bl_theme', next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Palette;

  if (loading || !user || user.role !== 'ADMIN') return null;

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link2 size={26} color="var(--accent)" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '0' }}>SERPsupport</div>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--red)', letterSpacing: '0.05em', marginTop: '2px', textTransform: 'uppercase' }}>{t('app.adminPanel')}</div>
            </div>
          </div>
        </div>

        {/* Nav links */}
        {NAV.map(({ href, icon: Icon, label, key }) => (
          <Link key={href} href={href}
            className={`nav-item ${pathname.startsWith(href) ? 'active' : ''}`}>
            <Icon size={18} />
            {t(key || '') || label}
          </Link>
        ))}

        <div style={{ flex: 1 }} />

        {/* Bottom controls */}
        <button 
          onClick={logout} 
          className="nav-item" 
          style={{ 
            color: 'var(--red)', 
            background: 'none', 
            border: '1px solid rgba(239, 68, 68, 0.25)', 
            fontFamily: 'inherit',
            fontSize: 'inherit',
            fontWeight: 'inherit',
            textAlign: 'left',
            cursor: 'pointer',
            marginTop: 8,
            transition: 'background 0.15s ease, border-color 0.15s ease'
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239, 68, 68, 0.12)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239, 68, 68, 0.6)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = 'none';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239, 68, 68, 0.25)';
          }}
        >
          <LogOut size={18} />
          {t('app.signOut')}
        </button>
      </aside>

      {/* Mobile: sidebar overlay backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 198,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(3px)',
          }}
        />
      )}

      {/* Mobile: sidebar slide-in overlay */}
      <aside
        className="mobile-sidebar-overlay"
        style={{
          transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          boxShadow: sidebarOpen ? 'var(--shadow-lg)' : 'none',
        }}
        aria-hidden={!sidebarOpen}
      >
        <div className="sidebar-logo" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link2 size={24} color="var(--accent)" />
            <span style={{ fontFamily: 'Poppins, sans-serif', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>SERPsupport <span style={{ fontSize: '0.8rem', color: 'var(--red)' }}>(Admin)</span></span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="btn btn-ghost btn-icon"
            style={{ padding: 6 }}
          >
            <X size={18} />
          </button>
        </div>

        {NAV.map(({ href, icon: Icon, label, key }) => (
          <Link key={href} href={href}
            className={`nav-item ${pathname.startsWith(href) ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}>
            <Icon size={18} />
            {t(key || '') || label}
          </Link>
        ))}

        <div style={{ flex: 1 }} />

        <button
          onClick={() => { setSidebarOpen(false); logout(); }}
          className="nav-item"
          style={{
            color: 'var(--red)', background: 'none',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            fontFamily: 'inherit', fontSize: 'inherit', fontWeight: 'inherit',
            textAlign: 'left', cursor: 'pointer', marginTop: 8,
            transition: 'background 0.15s ease, border-color 0.15s ease'
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239, 68, 68, 0.12)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239, 68, 68, 0.6)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = 'none';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239, 68, 68, 0.25)';
          }}
        >
          <LogOut size={18} />
          {t('app.signOut')}
        </button>
      </aside>

      {/* Main */}
      <main className="main-content" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', width: '100%' }}>
        {/* Sticky Top Header Bar */}
        <header style={{ 
          height: '60px', 
          borderBottom: '1px solid var(--border)', 
          background: 'var(--bg-surface)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          padding: '0 24px', 
          flexShrink: 0,
          zIndex: 100 
        }}>
          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              id="mobile-sidebar-toggle"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={() => setSidebarOpen(v => !v)}
              style={{ padding: 6, height: 34, width: 34 }}
            >
              <Menu size={18} />
            </button>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{t('app.adminSystem')}</span>
            <span style={{ color: 'var(--text-muted)' }}>/</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
              {pathname?.split('/')[2] ? (t(`admin.${pathname.split('/')[2]}`) || pathname.split('/')[2].charAt(0).toUpperCase() + pathname.split('/')[2].slice(1)) : t('admin.dashboard')}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {/* Notification Bell Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setNotifDropdownOpen(v => !v)}
                className="btn btn-secondary btn-icon"
                title={t('admin.notifications') || 'Notifications'}
                style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: 36, width: 36, padding: 0, borderRadius: 'var(--radius-sm)' }}
              >
                <Bell size={16} />
                {(openTicketCount + newFeedbackCount + newClientCount + cardAddedCount) > 0 && (
                  <span style={{
                    position: 'absolute', top: -4, right: -4,
                    background: 'var(--red)', color: '#fff',
                    fontSize: '0.65rem', fontWeight: 700, lineHeight: 1,
                    minWidth: 16, height: 16, borderRadius: 8,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 3px',
                  }}>
                    {(openTicketCount + newFeedbackCount + newClientCount + cardAddedCount) > 99 ? '99+' : (openTicketCount + newFeedbackCount + newClientCount + cardAddedCount)}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 100 }} onClick={() => setNotifDropdownOpen(false)} />
                  <div style={{ 
                    position: 'absolute', top: '100%', right: 0, marginTop: 8, 
                    background: 'var(--bg-surface)', border: '1px solid var(--border)', 
                    borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', 
                    minWidth: '220px', zIndex: 101, overflow: 'hidden'
                  }}>
                    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      Activity
                    </div>
                    <button 
                      onClick={() => { router.push('/admin/tickets'); setNotifDropdownOpen(false); }}
                      style={{ 
                        width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                        fontSize: '0.9rem', color: 'var(--text-primary)', textAlign: 'left'
                      }}
                      className="nav-item"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LifeBuoy size={16} /> Support Tickets</div>
                      {openTicketCount > 0 && <span style={{ background: 'var(--red)', color: '#fff', fontSize: '0.75rem', fontWeight: 700, padding: '2px 6px', borderRadius: 10 }}>{openTicketCount}</span>}
                    </button>
                    <button 
                      onClick={() => { router.push('/admin/feedback'); setNotifDropdownOpen(false); }}
                      style={{ 
                        width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                        fontSize: '0.9rem', color: 'var(--text-primary)', textAlign: 'left'
                      }}
                      className="nav-item"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MessageSquare size={16} /> Feedback</div>
                      {newFeedbackCount > 0 && <span style={{ background: 'var(--accent)', color: '#fff', fontSize: '0.75rem', fontWeight: 700, padding: '2px 6px', borderRadius: 10 }}>{newFeedbackCount}</span>}
                    </button>
                    <button 
                      onClick={() => { router.push('/admin/users'); setNotifDropdownOpen(false); }}
                      style={{ 
                        width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                        fontSize: '0.9rem', color: 'var(--text-primary)', textAlign: 'left'
                      }}
                      className="nav-item"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><UserPlus size={16} /> New Clients</div>
                      {newClientCount > 0 && <span style={{ background: 'var(--green)', color: '#fff', fontSize: '0.75rem', fontWeight: 700, padding: '2px 6px', borderRadius: 10 }}>{newClientCount}</span>}
                    </button>
                    <button 
                      onClick={() => { router.push('/admin/subscriptions'); setNotifDropdownOpen(false); }}
                      style={{ 
                        width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: 'transparent', border: 'none', cursor: 'pointer',
                        fontSize: '0.9rem', color: 'var(--text-primary)', textAlign: 'left'
                      }}
                      className="nav-item"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CreditCard size={16} /> Cards Added</div>
                      {cardAddedCount > 0 && <span style={{ background: 'var(--accent)', color: '#fff', fontSize: '0.75rem', fontWeight: 700, padding: '2px 6px', borderRadius: 10 }}>{cardAddedCount}</span>}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={cycleTheme}
              className="btn btn-secondary btn-icon"
              title="Cycle Theme"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 36, width: 36, padding: 0, borderRadius: 'var(--radius-sm)' }}
            >
              <ThemeIcon size={16} />
            </button>
          </div>
        </header>

        {clientToast && (
          <div
            key={clientToast.id}
            role="status"
            onClick={() => { router.push(clientToast.href); setClientToast(null); }}
            style={{
              position: 'fixed', bottom: 24, right: 24, zIndex: 200, cursor: 'pointer',
              background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border)',
              borderLeft: '4px solid var(--green)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)',
              padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, maxWidth: 380, fontSize: '0.9rem',
            }}
          >
            <UserPlus size={18} color="var(--green)" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1 }}>{clientToast.text}</span>
            <button
              aria-label="Dismiss"
              onClick={e => { e.stopPropagation(); setClientToast(null); }}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Content Wrapper */}
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
