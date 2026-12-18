'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import Script from 'next/script';
import Link from 'next/link';
import api from '@/lib/api';
import { Link2, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, Sun, Moon, ArrowLeft } from 'lucide-react';

export default function AuthPage() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const saved = (localStorage.getItem('bl_theme') as 'light' | 'dark') || 'dark';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  const cycleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('bl_theme', next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : Sun;

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [error, setError] = useState('');
  const [domainSuggest, setDomainSuggest] = useState<{ targetDomain: string; requiredLanguage: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [platformMode, setPlatformMode] = useState<'BETA' | 'PAID'>('PAID');
  const { login, register, loginWithGoogle, workspace, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  // Where to send a non-admin after login: new users who haven't added a card
  // yet go to the free-trial step first (it skips itself in beta mode).
  const routeAfterAuth = async (ws: any) => {
    try {
      const res = await api.get('/api/billing/status');
      if (res.data.needsCard) { router.replace('/start-trial'); return; }
    } catch { /* fall through to the app; AppShell re-checks access */ }
    router.replace(ws ? '/inbox' : '/onboarding');
  };

  useEffect(() => {
    api.get('/api/platform-mode').then(res => setPlatformMode(res.data.platformMode)).catch(() => {});
  }, []);

  const initGoogleSignIn = () => {
    if (typeof window !== 'undefined' && (window as any).google) {
      if (!(window as any)._gsiInitialized) {
        (window as any).google.accounts.id.initialize({
          client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '1036829497479-placeholder.apps.googleusercontent.com',
          callback: (res: any) => {
            if (typeof (window as any).handleGoogleResponse === 'function') {
              (window as any).handleGoogleResponse(res);
            }
          },
        });
        (window as any)._gsiInitialized = true;
      }
      const btnParent = document.getElementById('google-signin-btn');
      if (btnParent) {
        btnParent.innerHTML = '';
        (window as any).google.accounts.id.renderButton(
          btnParent,
          { 
            theme: theme === 'light' ? 'outline' : 'filled_black', 
            size: 'large', 
            width: btnParent.clientWidth || 360,
            text: mode === 'login' ? 'signin_with' : 'signup_with'
          }
        );
      }
    }
  };

  useEffect(() => {
    // Define the global callback
    (window as any).handleGoogleResponse = async (response: any) => {
      setError('');
      setDomainSuggest(null);
      setLoading(true);
      try {
        const { user: loggedInUser, workspace: ws } = await loginWithGoogle(response.credential);
        setRedirecting(true);
        if (loggedInUser?.role === 'ADMIN') {
          router.replace('/admin/dashboard');
        } else {
          await routeAfterAuth(ws);
        }
      } catch (err: any) {
        if (err?.response?.status === 403 && err?.response?.data?.targetDomain) {
          setDomainSuggest({
            targetDomain: err.response.data.targetDomain,
            requiredLanguage: err.response.data.requiredLanguage || 'en',
          });
        } else {
          setDomainSuggest(null);
        }
        const errorMsg = err?.response?.data?.error || (err?.response?.status === 409 ? 'Email address already exists' : 'Google sign in failed');
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    // Render/initialize button if google SDK is already loaded
    if ((window as any).google) {
      initGoogleSignIn();
    }

    return () => {
      delete (window as any).handleGoogleResponse;
    };
  }, [theme, mode, loginWithGoogle, router]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('mode');
      if (m === 'register' || m === 'login' || m === 'forgot') {
        setMode(m as any);
      }
      // Email typed into the landing page signup box.
      const prefill = params.get('email');
      if (prefill && prefill.length <= 254) {
        setEmail(prefill);
        setTimeout(() => document.querySelector<HTMLInputElement>('input[type="password"]')?.focus(), 0);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setDomainSuggest(null); setLoading(true);
    try {
      if (mode === 'forgot') {
        await api.post('/api/auth/forgot-password', { email });
        setForgotSuccess(true);
      } else if (mode === 'login') {
        const { user: loggedInUser, workspace: ws } = await login(email, password);
        setRedirecting(true);
        if (loggedInUser?.role === 'ADMIN') {
          router.replace('/admin/dashboard');
        } else {
          await routeAfterAuth(ws);
        }
      } else {
        await register(email, password);
        setRedirecting(true);
        // Card first: the free trial starts when they add one in Stripe.
        router.replace('/start-trial');
      }
    } catch (err: any) {
      if (err?.response?.status === 403 && err?.response?.data?.targetDomain) {
        setDomainSuggest({
          targetDomain: err.response.data.targetDomain,
          requiredLanguage: err.response.data.requiredLanguage || 'en',
        });
      } else {
        setDomainSuggest(null);
      }
      const errorMsg = err?.response?.data?.error || (err?.response?.status === 409 ? 'Email address already exists' : 'Something went wrong');
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (redirecting || authLoading) {
    return (
      <div className="auth-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', position: 'relative' }}>
        {/* background grid */}
        <div style={{ position:'absolute', inset:0, backgroundImage:'radial-gradient(var(--border) 1px, transparent 1px)', backgroundSize:'32px 32px', opacity:0.3, pointerEvents:'none' }} />
        <div style={{ zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ 
            width: 56, 
            height: 56, 
            borderRadius: '50%', 
            background: 'var(--card-bg)', 
            border: '1px solid var(--border)', 
            boxShadow: '0 8px 30px rgba(0,0,0,0.12)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}>
            <Loader2 size={28} className="animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      {/* background grid */}
      <div style={{ position:'absolute', inset:0, backgroundImage:'radial-gradient(var(--border) 1px, transparent 1px)', backgroundSize:'32px 32px', opacity:0.3, pointerEvents:'none' }} />

      {/* Floating Back Button in Top Left */}
      <div style={{ position: 'absolute', top: 24, left: 24, zIndex: 100 }}>
        <Link 
          href="/" 
          className="btn btn-secondary" 
          style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 12px', borderRadius: 'var(--radius-sm)', textDecoration: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}
        >
          <ArrowLeft size={16} /> Back
        </Link>
      </div>

      {/* Floating Theme Toggle in Top Right */}
      <div style={{ position: 'absolute', top: 24, right: 24, zIndex: 100 }}>
        <button 
          onClick={cycleTheme} 
          className="btn btn-secondary btn-icon" 
          title="Cycle Theme"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 36, width: 36, padding: 0, borderRadius: 'var(--radius-sm)' }}
        >
          <ThemeIcon size={16} />
        </button>
      </div>

      <div className="auth-card animate-slide-up">
        {/* Top Header Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: mode === 'register' ? 28 : 32 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: mode === 'register' ? 12 : 10, textDecoration: 'none' }}>
            {mode === 'register' ? (
              <div style={{ 
                width: 40, 
                height: 40, 
                borderRadius: 10, 
                background: '#419d78', 
                color: '#ffffff', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Link2 size={20} />
              </div>
            ) : (
              <Link2 size={28} color="var(--accent)" />
            )}
            <span style={{ fontFamily: 'Poppins, sans-serif', fontSize: mode === 'register' ? '1.25rem' : '1.4rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              SERPsupport
            </span>
          </Link>
          {mode === 'register' && (
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#8e9391' }}>
              {t('auth.step1')}
            </span>
          )}
        </div>

        <h1 style={{ fontSize: mode === 'register' ? '1.75rem' : '1.5rem', fontWeight: mode === 'register' ? 700 : 800, marginBottom: 4, letterSpacing: mode === 'register' ? '-0.01em' : 'normal', lineHeight: 1.25 }}>
          {mode === 'forgot' ? t('auth.resetPassword') : mode === 'login' ? t('auth.welcomeBack') : t('auth.createAccount')}
        </h1>
        <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', marginBottom:28 }}>
          {mode === 'forgot' ? t('auth.resetDesc') : mode === 'login' ? t('auth.loginDesc') : t('auth.registerDesc')}
        </p>

        {error && (
          <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', borderRadius:8, padding:'12px 14px', marginBottom:20, fontSize:'0.875rem', color:'var(--red)' }}>
            <div style={{ marginBottom: domainSuggest ? 10 : 0 }}>{error}</div>
            {domainSuggest && (
              <a 
                href={domainSuggest.targetDomain} 
                className="btn btn-primary" 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: 8, 
                  marginTop: 6, 
                  width: '100%', 
                  textDecoration: 'none',
                  background: 'var(--red)',
                  color: '#fff',
                  fontWeight: 600
                }}
              >
                Switch to {domainSuggest.requiredLanguage.toUpperCase()} Subdomain <ArrowRight size={16} />
              </a>
            )}
          </div>
        )}

        {mode === 'forgot' ? (
          forgotSuccess ? (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ background: 'rgba(0, 184, 153, 0.1)', border: '1px solid rgba(0, 184, 153, 0.3)', borderRadius: 12, padding: 20, marginBottom: 24 }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--green)', marginBottom: 8 }}>{t('auth.checkInbox')}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {t('auth.checkInboxDesc')} <strong>{email}</strong>
                </p>
              </div>
              <button onClick={() => { setMode('login'); setForgotSuccess(false); }} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                {t('auth.backToSignIn')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="input-group">
                <label className="input-label">{t('auth.email')}</label>
                <div style={{ position:'relative' }}>
                  <Mail size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
                  <input id="auth-email" type="email" value={email} onChange={e=>setEmail(e.target.value)}
                    className="input-field" style={{ paddingLeft:36 }} placeholder="jane@example.com" required />
                </div>
              </div>

              <button id="auth-submit" type="submit" className="btn btn-primary" style={{ justifyContent:'center', marginTop:4 }} disabled={loading}>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                {loading ? t('auth.sendingLink') : t('auth.sendResetLink')}
              </button>
            </form>
          )
        ) : mode === 'register' ? (
          <>
            {/* Google Sign In Button FIRST for Register */}
            <div 
              id="google-signin-btn" 
              style={{ width: '100%', display: 'flex', justifyContent: 'center', marginBottom: 4, minHeight: 40 }}
            />

            <div style={{ display: 'flex', alignItems: 'center', margin: '16px 0 20px 0' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
              <span style={{ padding: '0 10px', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>{t('auth.orContinue')}</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
            </div>

            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="input-group">
                <label className="input-label">{t('auth.email')}</label>
                <div style={{ position:'relative' }}>
                  <Mail size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
                  <input id="auth-email" type="email" value={email} onChange={e=>setEmail(e.target.value)}
                    className="input-field" style={{ paddingLeft:36 }} placeholder="jane@example.com" required />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">{t('auth.password')}</label>
                <div style={{ position:'relative' }}>
                  <Lock size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
                  <input id="auth-password" type={showPassword ? 'text' : 'password'} value={password} onChange={e=>setPassword(e.target.value)}
                    className="input-field" style={{ paddingLeft:36, paddingRight:36 }} placeholder="••••••••" required minLength={6} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', display:'flex', alignItems:'center', padding:0 }}>
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button id="auth-submit" type="submit" className="btn btn-primary" style={{ justifyContent:'center', marginTop:4 }} disabled={loading}>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                {loading ? t('auth.pleaseWait') : platformMode === 'BETA' ? t('auth.startBeta') : t('auth.startTrial')}
              </button>
            </form>
          </>
        ) : (
          <>
            {/* Email Form FIRST for Login */}
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="input-group">
                <label className="input-label">{t('auth.email')}</label>
                <div style={{ position:'relative' }}>
                  <Mail size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
                  <input id="auth-email" type="email" value={email} onChange={e=>setEmail(e.target.value)}
                    className="input-field" style={{ paddingLeft:36 }} placeholder="jane@example.com" required />
                </div>
              </div>

              <div className="input-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="input-label" style={{ marginBottom: 0 }}>{t('auth.password')}</label>
                  <button type="button" onClick={() => { setMode('forgot'); setError(''); setForgotSuccess(false); }}
                    style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                    {t('auth.forgotPassword')}
                  </button>
                </div>
                <div style={{ position:'relative', marginTop: 6 }}>
                  <Lock size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
                  <input id="auth-password" type={showPassword ? 'text' : 'password'} value={password} onChange={e=>setPassword(e.target.value)}
                    className="input-field" style={{ paddingLeft:36, paddingRight:36 }} placeholder="••••••••" required minLength={6} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', display:'flex', alignItems:'center', padding:0 }}>
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button id="auth-submit" type="submit" className="btn btn-primary" style={{ justifyContent:'center', marginTop:4 }} disabled={loading}>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                {loading ? t('auth.pleaseWait') : t('auth.signIn')}
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', margin: '20px 0 12px 0' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
              <span style={{ padding: '0 10px', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>{t('auth.or')}</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
            </div>

            {/* Google Sign In Button BELOW for Login */}
            <div 
              id="google-signin-btn" 
              style={{ width: '100%', display: 'flex', justifyContent: 'center', marginBottom: 12, minHeight: 40 }}
            />
          </>
        )}

        {mode !== 'forgot' && <div className="divider" />}

        <p style={{ textAlign:'center', fontSize:'0.875rem', color:'var(--text-secondary)', marginTop: mode === 'forgot' ? 24 : 0 }}>
          {mode === 'forgot' ? (
            <button onClick={() => { setMode('login'); setError(''); setForgotSuccess(false); }}
              style={{ color:'var(--accent)', fontWeight:600, background:'none', border:'none', cursor:'pointer' }}>
              ← {t('auth.backToSignIn')}
            </button>
          ) : (
            <>
              {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}
              <button onClick={() => { setMode(m => m==='login'?'register':'login'); setError(''); }}
                style={{ color:'var(--accent)', fontWeight:600, background:'none', border:'none', cursor:'pointer' }}>
                {mode === 'login' ? t('auth.signUp') : t('auth.signIn')}
              </button>
            </>
          )}
        </p>
      </div>

      <Script 
        src="https://accounts.google.com/gsi/client" 
        onLoad={initGoogleSignIn}
        strategy="lazyOnload"
      />
    </div>
  );
}
