'use client';

import { useEffect } from 'react';
import LoadingScreen from './screens/LoadingScreen';
import TitleScreen from './screens/TitleScreen';
import Prologue from './screens/Prologue';
import Hud from './hud/Hud';

// the 3D scene is a singleton: React's dev double-mount must not build it twice
let booted = false;

export default function Game() {
  useEffect(() => {
    if (booted) return;
    booted = true;
    // if the 3D scene can't start (no WebGL 2: an old browser, hardware acceleration off, a blocked GPU),
    // say so on the loading screen instead of leaving it waiting forever
    const fail = (why: string) => {
      const step = document.getElementById('loadStep'), pct = document.getElementById('loadPct');
      if (step) step.textContent = `${why} Try Chrome, Edge or Safari with hardware acceleration on, or another device.`;
      if (pct) pct.textContent = '';
      (window as unknown as { __loading?: object }).__loading = { progress() {}, done() {} }; // nothing more will load over it
    };
    (async () => {
      const { startLoading } = await import('@/game/loading');
      startLoading();
      if (!document.createElement('canvas').getContext('webgl2')) return fail('Lofiland needs WebGL 2, and this browser has it off.');
      try {
        const { startGame } = await import('@/game/engine');
        await startGame();
      } catch (e) {
        console.error(e);
        fail('Lofiland couldn\u2019t start its 3D scene here.');
      }
    })();
  }, []);

  return (
    <>
      <LoadingScreen />
      <TitleScreen />
      <Prologue />
      <Hud />
    </>
  );
}
