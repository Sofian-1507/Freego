// The moving background of the brand panel. Silk needs three.js, which is heavy, so it is
// loaded only when a sign-in page opens. It is skipped when the visitor asks for less motion,
// and the panel's own gradient shows until it has loaded (or if WebGL is unavailable).
// On phones the panel is hidden, so nothing is loaded at all.
import { lazy, Suspense } from 'react';
import useMediaQuery from '../../hooks/useMediaQuery';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

const Silk = lazy(() => import('./Silk'));

export default function SilkBackground() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const panelVisible = useMediaQuery('(min-width: 768px)'); // the same breakpoint as the panel's md:flex
  if (prefersReducedMotion || !panelVisible) return null;

  return (
    <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true">
      <Suspense fallback={null}>
        <Silk speed={2.2} scale={1} noiseIntensity={1.2} color="#1E40AF" />
      </Suspense>
    </div>
  );
}
