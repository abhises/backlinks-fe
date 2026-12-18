import Link from 'next/link';
import s from './LegalPage.module.css';

// Renders static legal text supplied by the business (Downloads/privacy.html, terms.html). Trusted, no user input.
export default function LegalPage({ html }: { html: string }) {
  return (
    <div className={s.page}>
      <header className={s.header}>
        <Link href="/" className={s.brand}>SERPsupport</Link>
        <Link href="/" className={s.back}>← Back to home</Link>
      </header>
      <main className={s.legal} dangerouslySetInnerHTML={{ __html: html }} />
      <footer className={s.footer}>
        <Link href="/terms">Terms and Conditions</Link>
        <Link href="/privacy">Privacy Policy</Link>
        <a href="mailto:info@serpsupport.com">info@serpsupport.com</a>
      </footer>
    </div>
  );
}
