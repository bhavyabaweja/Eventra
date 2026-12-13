import '@fontsource-variable/crimson-pro';
import '@fontsource-variable/crimson-pro/wght-italic.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '@fontsource/source-code-pro/500.css';
import { useEffect } from 'react';
import { useAuth } from '../auth/auth-context';
import { Categories } from '../features/landing/Categories';
import { ClosingCta, LandingFooter } from '../features/landing/ClosingSections';
import { FeaturedEvents } from '../features/landing/FeaturedEvents';
import { Hero } from '../features/landing/Hero';
import { HowItWorks } from '../features/landing/HowItWorks';
import { LandingHeader } from '../features/landing/LandingHeader';

export function LandingPage() {
  const signedIn = useAuth().user !== null;

  useEffect(() => {
    const previous = document.title;
    document.title = 'Eventra — Discover experiences. Make memories.';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div id="top" data-landing className="bg-cream font-lato text-night min-h-screen">
      <LandingHeader signedIn={signedIn} />
      <main>
        <Hero />
        <FeaturedEvents />
        <Categories />
        <HowItWorks />
        <ClosingCta signedIn={signedIn} />
      </main>
      <LandingFooter signedIn={signedIn} />
    </div>
  );
}
