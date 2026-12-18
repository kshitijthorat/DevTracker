import { useEffect, useRef } from 'react';

export default function useMagneticHover(enabled) {
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !enabled || !window.matchMedia('(pointer: fine)').matches) return undefined;
    const onPointerMove = (event) => {
      const bounds = element.getBoundingClientRect();
      const offsetX = (event.clientX - bounds.left - bounds.width / 2) * 0.12;
      const offsetY = (event.clientY - bounds.top - bounds.height / 2) * 0.12;
      element.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
    };
    const reset = () => { element.style.transform = 'translate3d(0, 0, 0)'; };

    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerleave', reset);
    return () => {
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerleave', reset);
      reset();
    };
  }, [enabled]);

  return elementRef;
}
