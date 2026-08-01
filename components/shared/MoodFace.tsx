'use client';

import { MoodBand } from '../../lib/types/game';
import { useEffect, useState } from 'react';

interface MoodFaceProps {
  mood: number;
  size?: 'small' | 'large';
  className?: string;
}

export default function MoodFace({ mood, size = 'small', className = '' }: MoodFaceProps) {
  const [currentBand, setCurrentBand] = useState<MoodBand | null>(null);
  const [isPostScare, setIsPostScare] = useState(false);

  const getMoodBand = (mood: number): MoodBand => {
    if (mood >= 65) return 'happy';
    if (mood >= 40) return 'uneasy';
    if (mood >= 20) return 'hurt';
    return 'scared';
  };

  const newBand = getMoodBand(mood);

  // Handle band transitions with animation
  useEffect(() => {
    if (currentBand !== newBand) {
      setCurrentBand(newBand);
      // Reset post-sare state when band changes
      setIsPostScare(false);
    }
  }, [mood, currentBand, newBand]);

  // Set post-sare state if mood is low after scare
  useEffect(() => {
    if (mood < 40 && currentBand === 'scared') {
      setIsPostScare(true);
    }
  }, [mood, currentBand]);

  const sizeClass = size === 'large' ? 'w-32 h-32' : 'w-24 h-24';

  const faceColors = {
    happy: 'var(--green)',
    uneasy: 'var(--amber)',
    hurt: 'var(--muted)',
    scared: 'var(--red-hot)',
  };

  const band = currentBand || newBand;

  return (
    <div 
      className={`mood-face ${sizeClass} rounded-full relative transition-all duration-300 ${isPostScare ? 'grayscale' : ''} ${className}`}
      style={{ 
        backgroundColor: faceColors[band],
        animation: getAnimation(band),
      }}
    >
      {/* Eyes */}
      <div className="absolute top-8 left-6 w-4 h-4 rounded-full eye left" style={{ backgroundColor: 'var(--void)' }}></div>
      <div className="absolute top-8 right-6 w-4 h-4 rounded-full eye right" style={{ backgroundColor: 'var(--void)' }}></div>
      
      {/* Mouth - changes based on mood */}
      {band === 'happy' && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 w-8 h-4 rounded-b-full" style={{ borderBottom: '4px solid var(--void)' }}></div>
      )}
      {band === 'uneasy' && (
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 w-8 h-1" style={{ backgroundColor: 'var(--void)' }}></div>
      )}
      {band === 'hurt' && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 w-8 h-4 rounded-t-full" style={{ borderTop: '4px solid var(--void)' }}></div>
      )}
      {band === 'scared' && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 w-6 h-6 rounded-full" style={{ backgroundColor: 'var(--void)' }}></div>
      )}
      
      {/* Crack - only shows in scared state */}
      {band === 'scared' && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-1 h-8 rotate-45 crack" style={{ backgroundColor: 'var(--void)' }}></div>
      )}
    </div>
  );
}

function getAnimation(band: MoodBand): string {
  switch (band) {
    case 'happy':
      return 'floatFace 2.1s ease-in-out infinite';
    case 'uneasy':
      return 'none';
    case 'hurt':
      return 'breathe 2.6s ease-in-out infinite';
    case 'scared':
      return 'panic 90ms infinite';
    default:
      return 'none';
  }
}
