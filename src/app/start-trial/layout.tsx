import type { Metadata } from 'next';
import { getLocalizedRouteMetadata } from '@/lib/metadata';

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedRouteMetadata('/start-trial');
}

export default function StartTrialLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
