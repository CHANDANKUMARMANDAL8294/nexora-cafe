import { useEffect } from 'react';
import confetti from 'canvas-confetti';

export function fireCafeConfetti() {
  const colors = ['#C9A227', '#F2E5B7', '#C68B59', '#FAF5ED', '#8E5A31'];

  try {
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors,
      disableForReducedMotion: true,
    });

    setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });
    }, 260);
  } catch {
    // Graceful no-op on restricted browsers
  }
}

export function CelebrationOverlay({ trigger = false }) {
  useEffect(() => {
    if (trigger) {
      fireCafeConfetti();
    }
  }, [trigger]);

  return null;
}
