'use client';

import { useEffect, useState } from 'react';

interface ScareOverlayProps {
  onComplete: () => void;
}

export default function ScareOverlay({ onComplete }: ScareOverlayProps) {
  const [phase, setPhase] = useState<'dread' | 'scare' | 'text' | 'recovery'>('dread');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      // Skip animations, just show a brief message
      setPhase('text');
      const timer = setTimeout(() => {
        onComplete();
      }, 2000);
      return () => clearTimeout(timer);
    }

    // Sequence timing from spec file 09
    // Dread beat (~600-800ms)
    const dreadTimer = setTimeout(() => {
      setPhase('scare');
    }, 700);

    // Scare hit (~150-300ms)
    const scareTimer = setTimeout(() => {
      setPhase('text');
    }, 700 + 200);

    // Short text hit (~800ms-1.2s)
    const textTimer = setTimeout(() => {
      setPhase('recovery');
    }, 700 + 200 + 1000);

    // Recovery moment (~600-800ms) then complete
    const recoveryTimer = setTimeout(() => {
      onComplete();
    }, 700 + 200 + 1000 + 700);

    return () => {
      clearTimeout(dreadTimer);
      clearTimeout(scareTimer);
      clearTimeout(textTimer);
      clearTimeout(recoveryTimer);
    };
  }, [onComplete, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ backgroundColor: 'var(--void)' }}
      >
        <div className="text-center">
          <h2 className="text-4xl font-bold mb-4" style={{ color: 'var(--bone)' }}>
            Scared!
          </h2>
          <p style={{ color: 'var(--muted)' }}>
            The mood has collapsed
          </p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        backgroundColor: phase === 'scare' ? 'var(--red-hot)' : 'var(--void)',
        opacity: phase === 'dread' ? 0.8 : 1,
        transition: 'background-color 200ms, opacity 200ms',
      }}
    >
      {phase === 'dread' && (
        <div className="text-center">
          <div className="w-32 h-32 mx-auto mb-4 opacity-80">
            {/* Mood face intensifying */}
            <div className="w-full h-full rounded-full" style={{ backgroundColor: 'var(--red)' }}></div>
          </div>
        </div>
      )}

      {phase === 'scare' && (
        <div className="text-center animate-pulse">
          <div className="w-48 h-48 mx-auto mb-6 rounded-full" style={{ 
            backgroundColor: 'var(--void)',
            boxShadow: '0 0 60px var(--red-hot)',
          }}></div>
          <h2 className="text-6xl font-bold" style={{ color: 'var(--bone)' }}>
            SCARED!
          </h2>
        </div>
      )}

      {phase === 'text' && (
        <div className="text-center">
          <h2 className="text-5xl font-bold mb-4" style={{ color: 'var(--bone)' }}>
            The face has broken
          </h2>
          <p className="text-xl" style={{ color: 'var(--muted)' }}>
            Your friend feels misunderstood
          </p>
        </div>
      )}

      {phase === 'recovery' && (
        <div className="text-center opacity-50">
          <p style={{ color: 'var(--muted)' }}>
            Recovering...
          </p>
        </div>
      )}
    </div>
  );
}
