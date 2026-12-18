'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import s from '@/app/landing.module.css';

const t = {
  navFeatures: 'Features', navHow: 'How it works', navPricing: 'Pricing', navFaq: 'FAQ',
  signIn: 'Sign in', getStarted: 'Get started for free', dashboard: 'Go to dashboard',
  heroH1a: 'Building Links,', heroH1b: 'Made Easy',
  heroSub: 'Find your perfect backlink match. Chat, connect, and approve only the links you want.',
  modalH: 'Create your free account', modalSub: 'Start your 7-day free trial. Set up in under a minute.', workEmail: 'Work email', signUpEmail: 'Sign up with email', or: 'or', haveAccount: 'Already have an account?', close: 'Close',
  password: 'Password', passwordPlaceholder: 'At least 6 characters', createAccount: 'Create account', creating: 'Creating account…', signupFailed: 'Sign up failed. Please try again.', emailExists: 'An account with this email already exists.',
  emailPlaceholder: 'you@company.com', signUp: 'Sign up', continueGoogle: 'Continue with Google', googleFailed: 'Google sign in failed. Please try again.',
  ctaPrimary: 'Create account →', ctaDemo: 'Watch demo',
  trust: ['7 day free trial', "Don't pay for backlinks", 'Set up in under a minute'],
  mockTitle: 'Connection requests', pending: 'pending', reject: 'Reject', approve: 'Approve',
  approved: 'Approved · chat open', rejected: 'Rejected',
  chatWith: 'Chat with', chat1: 'Happy to add a contextual link in our 2026 gear guide.', chat2: 'Perfect. Sending anchor + URL now.',
  demoEyebrow: 'See it in action', demoH2: 'What Makes SERPsupport Different?',
  demoSub: 'SERPsupport offers a new way to build backlinks by connecting you directly with website owners through chat, allowing personalized and flexible link placements.',
  importanceH2: 'The Importance of Backlinks',
  importanceP: 'Backlinks are essential for SEO as they act as endorsements from other websites, signaling to search engines that your site is authoritative and relevant. Backlinks help improve search rankings, increase visibility, and drive more traffic to your website.',
  whyEyebrow: "Why it's different", whyH2: "Link swaps leave footprints. SERPsupport doesn't.",
  whySub: 'You give links to some sites and receive links from others. No direct A↔B trades, so your link profile stays natural.',
  oldTitle: 'Traditional link building', oldTag: 'THE OLD WAY', newTag: 'THE SMART WAY', swap: 'swap',
  howEyebrow: 'How it works', howH2: 'Six steps. Most members place their first link within a week.', howCta: 'Start step 1 →',
  featEyebrow: 'Features', featH2: "Everything you need to build links. Nothing you don't.",
  f1Title: 'Direct chat with site owners', f1Text: 'Negotiate link type, anchor and placement with the person who controls the page. No middlemen.',
  connected: 'CONNECTED', fchat1: 'Guest post or niche edit? We have a budgeting guide that ranks top 5.', fchat2: 'Niche edit works. Anchor: "expense tracking app".', fchat3: 'Done. Live now ✓',
  f2Title: 'Backlink monitoring', f2Text: "Every placement is checked automatically. You'll know the moment a link is removed or changed to nofollow.",
  colSource: 'SOURCE', colType: 'TYPE', colStatus: 'STATUS',
  testEyebrow: 'What members say', testH2: 'Built for people who build links for a living.',
  priceEyebrow: 'Pricing', priceH2: 'One plan. Everything included.', planTag: 'ALL FEATURES',
  monthly: 'Monthly', annual: 'Annual', perMonth: '/ month', trialCta: 'Start 7-day free trial',
  faqH2: 'Questions, answered.', faqSub: 'Still unsure? Email',
  finalH2: 'Your next backlink is one conversation away.', finalSub: 'Add your site today and start receiving connection requests from relevant website owners.', talk: 'Talk to us',
};

const REQUESTS = [
  { initial: 'T', domain: 'travelnotes.io', meta: 'Travel · DR 52 · Guest post' },
  { initial: 'G', domain: 'greenhomeguide.com', meta: 'Home · DR 41 · Niche edit' },
  { initial: 'C', domain: 'codecraft.dev', meta: 'Tech · DR 63 · Guest post' },
];
const OLD = ['Reciprocal links that search engines can spot', 'Cold outreach with low reply rates', 'Placements tracked in spreadsheets', "No say in where or how you're linked"];
const NEW = ['Give and receive across different sites, no direct swaps', 'Talk directly to site owners who want to collaborate', 'Every placement monitored automatically', 'Approve or reject every connection yourself'];
const STEPS = [
  ['Sign up', 'Create your free account in under a minute.'],
  ['Add your website', 'Log in, add your site and tell us your niche.'],
  ['Approve or reject connections', 'Review sites that want to work with you. Accept only the ones that fit.'],
  ['Chat opens on mutual approval', 'When both sides approve, a private chat starts automatically.'],
  ['Agree on the placement', 'Guest post or niche edit, anchor text, target page. Settle it in chat.'],
  ['Monitor your backlinks', 'We check every link and alert you if anything changes.'],
];
const STATUS = {
  live: { label: 'Live', bg: '#ECFDF3', fg: '#15803D' },
  pend: { label: 'Pending', bg: '#FFF7E6', fg: '#A16207' },
  lost: { label: 'Lost', bg: '#FEF2F2', fg: '#B91C1C' },
};
const LINKS: { src: string; type: string; st: keyof typeof STATUS }[] = [
  { src: 'fintechdaily.com/budgeting', type: 'Niche edit', st: 'live' },
  { src: 'travelnotes.io/gear-2026', type: 'Guest post', st: 'live' },
  { src: 'codecraft.dev/tools', type: 'Guest post', st: 'pend' },
  { src: 'homelab.blog/setup', type: 'Niche edit', st: 'lost' },
];
const SMALL = [
  ['✓', 'Full approval control', "Nothing goes live without your yes. Reject any site that doesn't meet your bar."],
  ['↻', 'No reciprocal footprints', 'Links flow across the network, never back and forth between two sites.'],
  ['¶', 'Guest posts & niche edits', 'Pick the placement type that fits your strategy, deal by deal.'],
];
const TESTIMONIALS = [
  { quote: 'We replaced three outreach tools and a spreadsheet. Clients get a live link report instead of a monthly PDF.', name: 'Maya Lindqvist', initials: 'ML', role: 'Founder, Northbound SEO' },
  { quote: 'The approval step is the reason I trust it. I only work with sites I would have picked myself.', name: 'Daniel Okafor', initials: 'DO', role: 'Head of Growth, Ledgerly' },
  { quote: 'Got my first two placements in the first week, both on sites in my niche. No awkward link swaps.', name: 'Priya Raman', initials: 'PR', role: 'Owner, The Plant Desk' },
];
const PLAN = ['1 website', 'Direct chat with site owners', 'Link monitoring + alerts', 'Approve or reject every link'];
const FAQS = [
  ['Is this a link swap scheme?', 'No. You give links to some sites and receive links from different sites. There are no direct A↔B trades, which keeps your link profile natural.'],
  ['Who can I connect with?', 'Website owners worldwide who have added their sites to SERPsupport. You review every request and only approve sites that fit your niche and quality bar.'],
  ['What types of links can I get?', 'Guest posts, niche edits and other placements. You and the other site owner agree on the type, anchor text and target page in chat.'],
  ['How does link monitoring work?', 'Once a placement is live, SERPsupport checks it automatically and alerts you if the link is removed or changed by the other user.'],
  ['Can I cancel anytime?', 'Yes. You can cancel your subscription at any time.'],
];

type ReqState = 'pending' | 'approved' | 'rejected';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '1036829497479-placeholder.apps.googleusercontent.com';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Loads Google Identity Services once (the /auth page may already have).
const loadGoogleScript = () => new Promise<any>((resolve, reject) => {
  const w = window as any;
  if (w.google?.accounts?.oauth2) return resolve(w.google);
  let tag = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
  if (!tag) {
    tag = document.createElement('script');
    tag.src = 'https://accounts.google.com/gsi/client';
    tag.async = true;
    document.head.appendChild(tag);
  }
  tag.addEventListener('load', () => resolve(w.google));
  tag.addEventListener('error', reject);
});

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
);

export default function Landing({ fontClassName }: { fontClassName: string }) {
  const { user, loginWithGoogleToken, register } = useAuth();
  const router = useRouter();
  const [signupEmail, setSignupEmail] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [signupOpen, setSignupOpen] = useState(false);
  // Pop-up steps: 'email' asks for the email, 'password' finishes the signup.
  const [signupStep, setSignupStep] = useState<'email' | 'password'>('email');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupBusy, setSignupBusy] = useState(false);
  const [signupError, setSignupError] = useState('');

  const openSignup = (e?: React.MouseEvent) => {
    e?.preventDefault();
    setMenuOpen(false);
    setGoogleError(''); setSignupError(''); setSignupPassword('');
    setSignupStep('email');
    setSignupOpen(true);
  };

  // Pop-up: Esc closes it, the page behind doesn't scroll, email gets focus.
  useEffect(() => {
    if (!signupOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSignupOpen(false); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => (document.getElementById('signup-modal-password') || document.getElementById('signup-modal-email'))?.focus(), 0);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; };
  }, [signupOpen]);

  // Warm up the Google script so the popup opens straight from the click
  // (browsers block popups that open after an await).
  useEffect(() => { if (!user) loadGoogleScript().catch(() => {}); }, [user]);

  // Landing "Sign up" box: open the pop-up at the password step.
  const onHeroSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError(''); setSignupError(''); setSignupPassword('');
    setSignupStep('password');
    setSignupOpen(true);
  };

  // Pop-up step 1 → step 2.
  const onModalEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setSignupStep('password');
    setTimeout(() => document.getElementById('signup-modal-password')?.focus(), 0);
  };

  // Pop-up step 2: create the account, then add a card (same as /auth).
  const onModalCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(''); setSignupBusy(true);
    try {
      await register(signupEmail.trim(), signupPassword);
      router.replace('/start-trial');
    } catch (err: any) {
      const res = err?.response;
      if (res?.status === 403 && res.data?.targetDomain) {
        window.location.href = `https://${res.data.targetDomain}/auth?mode=register`;
        return;
      }
      setSignupError(res?.status === 409 ? t.emailExists : (res?.data?.error || res?.data?.errors?.[0]?.msg || t.signupFailed));
      setSignupBusy(false);
    }
  };

  // Same routing as the /auth page after a Google sign-in.
  const afterGoogle = async (accessToken: string) => {
    setGoogleBusy(true); setGoogleError('');
    try {
      const { user: u, workspace: ws } = await loginWithGoogleToken(accessToken);
      if (u?.role === 'ADMIN') { router.replace('/admin/dashboard'); return; }
      try {
        const res = await api.get('/api/billing/status');
        if (res.data.needsCard) { router.replace('/start-trial'); return; }
      } catch { /* AppShell re-checks access */ }
      router.replace(ws ? '/inbox' : '/onboarding');
    } catch (err: any) {
      const target = err?.response?.data?.targetDomain;
      if (err?.response?.status === 403 && target) {
        window.location.href = `https://${target}/auth?mode=login`;
        return;
      }
      setGoogleError(err?.response?.data?.error || t.googleFailed);
      setGoogleBusy(false);
    }
  };

  const onGoogle = () => {
    setGoogleError('');
    const g = (window as any).google;
    if (!g?.accounts?.oauth2) { router.push('/auth?mode=register'); return; }
    g.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      callback: (r: any) => {
        if (r?.access_token) afterGoogle(r.access_token);
        else if (r?.error) setGoogleError(t.googleFailed);
      },
    }).requestAccessToken();
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [annual, setAnnual] = useState(true);
  const [faqOpen, setFaqOpen] = useState(0);
  const [req, setReq] = useState<ReqState[]>(['pending', 'pending', 'pending']);
  const pendingCount = req.filter(r => r === 'pending').length;

  const navLinks = (
    <>
      <a href="#features" onClick={() => setMenuOpen(false)}>{t.navFeatures}</a>
      <a href="#how" onClick={() => setMenuOpen(false)}>{t.navHow}</a>
      <a href="#pricing" onClick={() => setMenuOpen(false)}>{t.navPricing}</a>
      <a href="#faq" onClick={() => setMenuOpen(false)}>{t.navFaq}</a>
      <Link href="/blog" onClick={() => setMenuOpen(false)}>Blog</Link>
    </>
  );
  const authLinks = user ? (
    <Link href="/inbox" className={s.getStarted}>{t.dashboard}</Link>
  ) : (
    <>
      <Link href="/auth?mode=login" className={s.signIn}>{t.signIn}</Link>
      <a href="/auth?mode=register" className={s.getStarted} onClick={openSignup}>{t.getStarted}</a>
    </>
  );
  const signupHref = user ? '/inbox' : '/auth?mode=register';

  return (
    <div className={`${s.root} ${fontClassName}`}>
      <header className={s.header}>
        <div className={`${s.wrap} ${s.headerInner}`}>
          <a href="#" className={s.brand}>SERPsupport</a>
          <nav className={s.nav}>{navLinks}</nav>
          <div className={s.headerActions}>{authLinks}</div>
          <button className={s.burger} onClick={() => setMenuOpen(v => !v)} aria-label="Menu">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {menuOpen && <div className={s.mobileMenu}>{navLinks}{authLinks}</div>}
      </header>

      {/* Hero */}
      <section className={s.hero}>
        <div className={s.heroGrid} />
        <div className={`${s.wrap} ${s.heroInner}`}>
          <div className={s.heroCopy}>
            <h1 className={s.h1}>{t.heroH1a} <span>{t.heroH1b}</span></h1>
            <p className={s.heroSub}>{t.heroSub}</p>
            {user ? (
              <div className={s.ctaRow}>
                <Link href={signupHref} className={s.ctaPrimary}>{t.dashboard} →</Link>
              </div>
            ) : (
              <div className={s.signupBox}>
                <form className={s.emailForm} onSubmit={onHeroSignup}>
                  <input
                    type="email" required autoComplete="email" aria-label="Email address"
                    placeholder={t.emailPlaceholder} value={signupEmail}
                    onChange={e => setSignupEmail(e.target.value)} className={s.emailInput}
                  />
                  <button type="submit" className={s.emailBtn}>{t.signUp}</button>
                </form>
                <button type="button" className={s.googleBtn} onClick={onGoogle} disabled={googleBusy}>
                  <GoogleIcon /> {googleBusy ? '…' : t.continueGoogle}
                </button>
                {googleError && <p className={s.signupError} role="alert">{googleError}</p>}
              </div>
            )}
            <div className={s.trust}>{t.trust.map(x => <span key={x}>✓ {x}</span>)}</div>
          </div>

          <div className={s.mockWrap}>
            <div className={s.mock}>
              <div className={s.mockBar}>
                <span className={s.dot} /><span className={s.dot} /><span className={s.dot} />
                <span className={`${s.mono} ${s.mockUrl}`}>app.serpsupport.com/connections</span>
              </div>
              <div className={s.mockBody}>
                <div className={s.mockHead}>
                  <span className={s.mockTitle}>{t.mockTitle}</span>
                  <span className={`${s.mono} ${s.pill}`}>{pendingCount} {t.pending}</span>
                </div>
                {REQUESTS.map((r, i) => {
                  const st = req[i];
                  const decide = (v: ReqState) => setReq(prev => prev.map((p, j) => (j === i ? v : p)));
                  return (
                    <div key={r.domain} className={s.req}>
                      <span className={s.avatar}>{r.initial}</span>
                      <div className={s.reqText}>
                        <span className={s.reqDomain}>{r.domain}</span>
                        <span className={`${s.mono} ${s.reqMeta}`}>{r.meta}</span>
                      </div>
                      {st === 'pending' ? (
                        <div className={s.reqBtns}>
                          <button className={s.btnReject} onClick={() => decide('rejected')}>{t.reject}</button>
                          <button className={s.btnApprove} onClick={() => decide('approved')}>{t.approve}</button>
                        </div>
                      ) : (
                        <span className={s.badge} style={st === 'approved' ? { background: '#ECFDF3', color: '#15803D' } : { background: '#F3F5F9', color: '#5A6275' }}>
                          {st === 'approved' ? t.approved : t.rejected}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={s.chatFloat}>
              <div className={s.chatWith}><span className={s.online} />{t.chatWith} travelnotes.io</div>
              <div className={s.bubbleIn}>{t.chat1}</div>
              <div className={s.bubbleOut}>{t.chat2}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className={s.demo}>
        <div className={s.demoInner}>
          <span className={s.eyebrow}>{t.demoEyebrow}</span>
          <h2 className={s.h2}>{t.demoH2}</h2>
          <p className={s.lead}>{t.demoSub}</p>
          <div className={s.videoFrame}>
            <iframe
              src="https://www.youtube-nocookie.com/embed/hxRucpw_yXI?rel=0"
              title="SERPsupport demo"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* Importance */}
      <section>
        <div className={`${s.wrap} ${s.importance}`}>
          <div className={s.importanceCard}>
            <h2>{t.importanceH2}</h2>
            <p>{t.importanceP}</p>
          </div>
        </div>
      </section>

      {/* Why */}
      <section id="why">
        <div className={`${s.wrap} ${s.why}`}>
          <div className={s.sectionHead}>
            <span className={s.eyebrow}>{t.whyEyebrow}</span>
            <h2 className={s.h2}>{t.whyH2}</h2>
            <p className={s.lead}>{t.whySub}</p>
          </div>
          <div className={s.compare}>
            <div className={`${s.compareCard} ${s.compareOld}`}>
              <div className={s.compareHead}>
                <span style={{ color: '#5A6275' }}>{t.oldTitle}</span>
                <span className={`${s.mono} ${s.compareTag}`} style={{ color: '#8A93A6' }}>{t.oldTag}</span>
              </div>
              <div className={s.diagram}>
                <span className={s.node} style={{ border: '1.5px solid #C7CFDE', background: '#fff', color: '#5A6275' }}>A</span>
                <span className={s.mono} style={{ fontSize: 13, color: '#DC2626' }}>⇄ {t.swap}</span>
                <span className={s.node} style={{ border: '1.5px solid #C7CFDE', background: '#fff', color: '#5A6275' }}>B</span>
              </div>
              <div className={s.compareList} style={{ color: '#4A5266' }}>
                {OLD.map(x => <span key={x}>✕ {x}</span>)}
              </div>
            </div>
            <div className={`${s.compareCard} ${s.compareNew}`}>
              <div className={s.compareHead}>
                <span>SERPsupport</span>
                <span className={`${s.mono} ${s.compareTag}`} style={{ color: '#2F6BFF' }}>{t.newTag}</span>
              </div>
              <div className={s.diagram} style={{ gap: 10 }}>
                <span className={s.node} style={{ background: '#2F6BFF', color: '#fff' }}>A</span>
                <span className={s.mono} style={{ fontSize: 13, color: '#2F6BFF' }}>→</span>
                <span className={s.node} style={{ border: '1.5px solid #2F6BFF', background: '#fff', color: '#2F6BFF' }}>B</span>
                <span className={s.mono} style={{ fontSize: 13, color: '#2F6BFF' }}>→</span>
                <span className={s.node} style={{ border: '1.5px solid #2F6BFF', background: '#fff', color: '#2F6BFF' }}>C</span>
                <span className={s.mono} style={{ fontSize: 13, color: '#2F6BFF' }}>→ A</span>
              </div>
              <div className={s.compareList}>
                {NEW.map(x => <span key={x}><span style={{ color: '#2F6BFF' }}>✓</span> {x}</span>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className={s.how}>
        <div className={`${s.wrap} ${s.howInner}`}>
          <div className={s.howTop}>
            <div className={s.sectionHead}>
              <span className={s.eyebrow}>{t.howEyebrow}</span>
              <h2 className={s.h2}>{t.howH2}</h2>
            </div>
            <Link href={signupHref} onClick={user ? undefined : openSignup} className={s.btnLight}>{t.howCta}</Link>
          </div>
          <div className={s.steps}>
            {STEPS.map(([h, p], i) => (
              <div key={h} className={s.step}>
                <span className={s.mono}>0{i + 1}</span>
                <h3>{h}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className={s.features}>
        <div className={`${s.wrap} ${s.featuresInner}`}>
          <div className={s.sectionHead}>
            <span className={s.eyebrow}>{t.featEyebrow}</span>
            <h2 className={s.h2}>{t.featH2}</h2>
          </div>

          <div className={s.bigFeatures}>
            <div className={s.featureCard}>
              <div className={s.featureText}><h3>{t.f1Title}</h3><p>{t.f1Text}</p></div>
              <div className={`${s.panel} ${s.chatPanel}`}>
                <div className={s.chatPanelHead}>
                  <span className={s.avatar}>F</span>
                  <span style={{ fontSize: 14, fontWeight: 500, flex: 1 }}>fintechdaily.com</span>
                  <span className={`${s.mono} ${s.connected}`}>{t.connected}</span>
                </div>
                <div className={s.bubbleIn}>{t.fchat1}</div>
                <div className={s.bubbleOut}>{t.fchat2}</div>
                <div className={s.bubbleIn}>{t.fchat3}</div>
              </div>
            </div>

            <div className={s.featureCard}>
              <div className={s.featureText}><h3>{t.f2Title}</h3><p>{t.f2Text}</p></div>
              <div className={`${s.panel} ${s.table}`}>
                <div className={`${s.tableRow} ${s.tableHead} ${s.mono}`}>
                  <span>{t.colSource}</span><span>{t.colType}</span><span>{t.colStatus}</span>
                </div>
                {LINKS.map(l => (
                  <div key={l.src} className={s.tableRow}>
                    <span className={s.tableSrc}>{l.src}</span>
                    <span style={{ color: '#5A6275' }}>{l.type}</span>
                    <span className={s.status} style={{ background: STATUS[l.st].bg, color: STATUS[l.st].fg }}>{STATUS[l.st].label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={s.smallFeatures}>
            {SMALL.map(([icon, h, p]) => (
              <div key={h} className={s.smallFeature}>
                <span className={s.icon}>{icon}</span>
                <h3>{h}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className={s.testimonials}>
        <div className={`${s.wrap} ${s.sectionPad}`}>
          <div className={s.sectionHead}>
            <span className={s.eyebrow}>{t.testEyebrow}</span>
            <h2 className={s.h2}>{t.testH2}</h2>
          </div>
          <div className={s.quotes}>
            {TESTIMONIALS.map(q => (
              <figure key={q.name} className={s.quote}>
                <blockquote>“{q.quote}”</blockquote>
                <figcaption>
                  <span className={s.quoteAvatar}>{q.initials}</span>
                  <span className={s.quoteWho}><span>{q.name}</span><span>{q.role}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className={s.pricing}>
        <div className={`${s.wrap} ${s.pricingInner}`}>
          <div className={s.sectionHead}>
            <span className={s.eyebrow}>{t.priceEyebrow}</span>
            <h2 className={s.h2}>{t.priceH2}</h2>
          </div>
          <div className={s.toggle}>
            <button className={!annual ? s.toggleOn : ''} onClick={() => setAnnual(false)}>{t.monthly}</button>
            <button className={annual ? s.toggleOn : ''} onClick={() => setAnnual(true)}>{t.annual} <span className={s.save}>−20%</span></button>
          </div>
          <div className={s.plan}>
            <div className={s.planHead}><span>SERPsupport</span><span className={`${s.mono} ${s.planTag}`}>{t.planTag}</span></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className={s.priceRow}><span className={s.price}>{annual ? '$19' : '$24'}</span><span className={s.perMonth}>{t.perMonth}</span></div>
              <span className={s.billed}>{annual ? 'Billed yearly at $228 (save $60)' : 'Billed monthly. Cancel anytime.'}</span>
            </div>
            <Link href={signupHref} onClick={user ? undefined : openSignup} className={s.planCta}>{t.trialCta}</Link>
            <div className={s.planList}>{PLAN.map(x => <span key={x}>✓ {x}</span>)}</div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className={s.faq}>
        <div className={`${s.wrap} ${s.faqInner}`}>
          <div className={s.sectionHead}>
            <span className={s.eyebrow}>FAQ</span>
            <h2 className={s.h2}>{t.faqH2}</h2>
            <p>{t.faqSub} <a href="mailto:info@serpsupport.com">info@serpsupport.com</a></p>
          </div>
          <div className={s.faqList}>
            {FAQS.map(([q, a], i) => {
              const open = faqOpen === i;
              return (
                <div key={q} className={s.faqItem}>
                  <button className={s.faqQ} onClick={() => setFaqOpen(open ? -1 : i)} aria-expanded={open}>
                    {q}
                    <span className={s.faqPlus} style={{ transform: open ? 'rotate(45deg)' : 'none' }}>+</span>
                  </button>
                  {open && <p className={s.faqA}>{a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section id="contact" className={s.final}>
        <div className={s.finalGlow} />
        <div className={s.finalInner}>
          <h2>{t.finalH2}</h2>
          <p>{t.finalSub}</p>
          <div className={s.finalBtns}>
            <Link href={signupHref} onClick={user ? undefined : openSignup} className={s.btnLight}>{t.ctaPrimary}</Link>
            <a href="mailto:info@serpsupport.com" className={s.btnOutline}>{t.talk}</a>
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <div className={`${s.wrap} ${s.footerInner}`}>
          <span className={s.brand}>SERPsupport</span>
          <nav className={s.footerNav}>
            <a href="#features">{t.navFeatures}</a>
            <a href="#pricing">{t.navPricing}</a>
            <a href="#faq">{t.navFaq}</a>
            <Link href="/blog">Blog</Link>
            <a href="mailto:info@serpsupport.com">info@serpsupport.com</a>
          </nav>
          <span>© {new Date().getFullYear()} SERPsupport</span>
        </div>
      </footer>
      {signupOpen && !user && (
        <div className={s.modalBackdrop} onClick={() => setSignupOpen(false)}>
          <div className={s.modal} role="dialog" aria-modal="true" aria-labelledby="signup-modal-title" onClick={e => e.stopPropagation()}>
            <button type="button" className={s.modalClose} onClick={() => setSignupOpen(false)} aria-label={t.close}><X size={20} /></button>
            <div className={s.modalBrand}>SERPsupport</div>
            <h2 id="signup-modal-title" className={s.modalTitle}>{t.modalH}</h2>
            <p className={s.modalSub}>{t.modalSub}</p>
            {signupStep === 'email' ? (
              <form className={s.modalForm} onSubmit={onModalEmail}>
                <label htmlFor="signup-modal-email" className={s.modalLabel}>{t.workEmail}</label>
                <input
                  id="signup-modal-email" type="email" required autoComplete="email"
                  placeholder={t.emailPlaceholder} value={signupEmail}
                  onChange={e => setSignupEmail(e.target.value)} className={s.modalInput}
                />
                <button type="submit" className={s.modalPrimary}>{t.signUpEmail}</button>
              </form>
            ) : (
              <form className={s.modalForm} onSubmit={onModalCreate}>
                <label htmlFor="signup-modal-email" className={s.modalLabel}>{t.workEmail}</label>
                <input
                  id="signup-modal-email" type="email" required autoComplete="email"
                  placeholder={t.emailPlaceholder} value={signupEmail}
                  onChange={e => setSignupEmail(e.target.value)} className={s.modalInput}
                />
                <label htmlFor="signup-modal-password" className={s.modalLabel} style={{ marginTop: 18 }}>{t.password}</label>
                <input
                  id="signup-modal-password" type="password" required minLength={6} autoComplete="new-password"
                  placeholder={t.passwordPlaceholder} value={signupPassword}
                  onChange={e => setSignupPassword(e.target.value)} className={s.modalInput}
                />
                {signupError && <p className={s.signupError} role="alert" style={{ marginTop: 12 }}>{signupError}</p>}
                <button type="submit" className={s.modalPrimary} disabled={signupBusy}>
                  {signupBusy ? t.creating : t.createAccount}
                </button>
              </form>
            )}
            <div className={s.modalOr}><span>{t.or}</span></div>
            <button type="button" className={s.googleBtn} onClick={onGoogle} disabled={googleBusy}>
              <GoogleIcon /> {googleBusy ? '…' : t.continueGoogle}
            </button>
            {googleError && <p className={s.signupError} role="alert">{googleError}</p>}
            <p className={s.modalFoot}>
              {t.haveAccount} <Link href="/auth?mode=login">{t.signIn}</Link>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
