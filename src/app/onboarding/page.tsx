import { redirect } from 'next/navigation';

// Website setup now happens in Settings → Website profile (the first save
// creates the workspace). Kept so old links and bookmarks still work.
export default function OnboardingPage() {
  redirect('/settings');
}
