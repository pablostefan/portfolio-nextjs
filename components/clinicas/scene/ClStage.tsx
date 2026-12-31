'use client';

import { useEngine } from '@/components/nucleo/Stage';
import type { SceneState } from './cards';
import type { ClinicsSceneConfig } from './engine';

interface ClStageProps {
  config: ClinicsSceneConfig;
  states: SceneState[];
}

/** Fixed full-screen canvas with the clinics scene. */
export function ClStage({ config, states }: ClStageProps) {
  const key = JSON.stringify([config, states]);
  const ref = useEngine(async () => {
    const [{ startClinicsEngine }] = await Promise.all([import('./engine'), document.fonts.ready]);
    return (canvas) => startClinicsEngine(canvas, config, states);
  }, key);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
