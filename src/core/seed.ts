import type { LevelDef, WaveDef, WaveSpawn } from "./types";
import { rngFromSeed } from "./rng";

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function jitter(rng: () => number, value: number, spread: number, minimum: number): number {
  const factor = 1 - spread + rng() * spread * 2;
  return Math.max(minimum, round3(value * factor));
}

/**
 * Apply a run seed to a level. Timing shifts are small so a sound defense still
 * works, but a copied input tape from another seed does not automatically win.
 */
export function applySeed(level: LevelDef, seed: string): LevelDef {
  const rng = rngFromSeed(seed);
  const waves: WaveDef[] = level.waves.map((wave) => ({
    spawns: wave.spawns.map((spawn) => jitterSpawn(spawn, rng)),
  }));
  return { ...level, waves };
}

function jitterSpawn(spawn: WaveSpawn, rng: () => number): WaveSpawn {
  return {
    ...spawn,
    delay: jitter(rng, spawn.delay, 0.18, 0.05),
    interval: jitter(rng, spawn.interval, 0.12, 0.08),
  };
}
