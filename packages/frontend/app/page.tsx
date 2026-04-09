import { redirect } from 'next/navigation';

// Root "/" redirects to the app
// The marketing landing page lives at kosh.finance
export default function RootPage() {
  redirect('/app/circles');
}
