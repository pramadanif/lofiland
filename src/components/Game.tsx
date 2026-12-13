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
    (async () => {
      const { startLoading } = await import('@/game/loading');
      startLoading();
      const { startGame } = await import('@/game/engine');
      await startGame();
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
