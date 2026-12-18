import { lazy, Suspense, useRef } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import usePrefersReducedMotion from './hooks/usePrefersReducedMotion';
import useSmoothScroll from './hooks/useSmoothScroll';
import { landingContent } from './data/content';
import './landing.css';

const TechStrip = lazy(() => import('./components/TechStrip'));
const WorkflowStory = lazy(() => import('./components/WorkflowStory'));
const HealthScore = lazy(() => import('./components/HealthScore'));
const RoleExplorer = lazy(() => import('./components/RoleExplorer'));
const FeatureGrid = lazy(() => import('./components/FeatureGrid'));
const ClosingSections = lazy(() => import('./components/ClosingSections'));

function DeferredSection({ component: Component, reserve, reducedMotion }) {
  return (
    <Suspense fallback={<div className={`landing-lazy-reserve landing-reserve-${reserve}`} aria-hidden="true" />}>
      <Component reducedMotion={reducedMotion} />
    </Suspense>
  );
}

export default function LandingPage() {
  const reducedMotion = usePrefersReducedMotion();
  const progressRef = useRef(null);
  const scrollState = useSmoothScroll({ reducedMotion, progressRef });

  return (
    <div className={`landing-page ${reducedMotion ? 'landing-reduced-motion' : ''}`}>
      <a className="landing-skip-link" href="#landing-title">{landingContent.skipToContent}</a>
      <Navbar content={landingContent} scrollState={scrollState} progressRef={progressRef} reducedMotion={reducedMotion} />
      <main>
        <Hero content={{ ...landingContent.hero, accessibility: landingContent.accessibility }} reducedMotion={reducedMotion} />
        <DeferredSection component={TechStrip} reserve="tech" reducedMotion={reducedMotion} />
        <DeferredSection component={WorkflowStory} reserve="story" reducedMotion={reducedMotion} />
        <DeferredSection component={HealthScore} reserve="health" reducedMotion={reducedMotion} />
        <DeferredSection component={RoleExplorer} reserve="roles" reducedMotion={reducedMotion} />
        <DeferredSection component={FeatureGrid} reserve="features" reducedMotion={reducedMotion} />
        <DeferredSection component={ClosingSections} reserve="closing" reducedMotion={reducedMotion} />
      </main>
    </div>
  );
}
