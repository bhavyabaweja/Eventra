import { useEffect } from 'react';
import { SkipLink } from '../components/SkipLink';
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
    <div id="top" data-landing className="bg-paper font-sans text-ink min-h-screen">
      <SkipLink />
      <LandingHeader signedIn={signedIn} />
      <main id="content" tabIndex={-1} className="outline-none">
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
