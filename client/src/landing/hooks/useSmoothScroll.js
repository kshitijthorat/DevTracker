import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const LANDING_PROGRESS_TRIGGER = 'devtrack-landing-progress';

export default function useSmoothScroll({ reducedMotion, progressRef }) {
  const [scrollState, setScrollState] = useState({ scrolled: false, visible: true });

  useEffect(() => {
    const progressElement = progressRef.current;
    if (reducedMotion) {
      if (progressElement) progressElement.style.transform = 'scaleX(0)';
      setScrollState({ scrolled: false, visible: true });
      return undefined;
    }

    const lenis = new Lenis({ autoRaf: false, anchors: true, smoothWheel: true });
    const updateScrollState = ({ scroll, direction }) => {
      setScrollState((current) => {
        const next = { scrolled: scroll > 12, visible: direction < 0 || scroll < 120 };
        return current.scrolled === next.scrolled && current.visible === next.visible ? current : next;
      });
    };
    const onTick = (time) => lenis.raf(time * 1000);

    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', updateScrollState);
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(onTick);
    ScrollTrigger.create({
      id: LANDING_PROGRESS_TRIGGER,
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        if (progressElement) progressElement.style.transform = `scaleX(${self.progress})`;
      }
    });

    return () => {
      lenis.off('scroll', updateScrollState);
      lenis.off('scroll', ScrollTrigger.update);
      gsap.ticker.remove(onTick);
      ScrollTrigger.getById(LANDING_PROGRESS_TRIGGER)?.kill();
      ScrollTrigger.getAll().forEach((trigger) => {
        if (trigger.vars.id?.startsWith('devtrack-landing-')) trigger.kill();
      });
      lenis.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, [reducedMotion, progressRef]);

  return scrollState;
}
