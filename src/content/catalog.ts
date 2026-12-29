import type { AttackerType, Catalogs, DefenseType } from "../core/types";

export const ATTACKERS: Record<string, AttackerType> = {
  scout: {
    id: "scout",
    name: "Probe Tx",
    maxHp: 28,
    speed: 68,
    leakDamage: 1,
    reward: 8,
    damageTakenMultiplier: 1,
  },
  sprinter: {
    id: "sprinter",
    name: "Race Tx",
    maxHp: 16,
    speed: 118,
    leakDamage: 1,
    reward: 10,
    damageTakenMultiplier: 1,
  },
  brute: {
    id: "brute",
    name: "Heavy Block",
    maxHp: 95,
    speed: 38,
    leakDamage: 2,
    reward: 18,
    damageTakenMultiplier: 1,
  },
  shielded: {
    id: "shielded",
    name: "Masked Miner",
    maxHp: 48,
    speed: 52,
    leakDamage: 2,
    reward: 16,
    damageTakenMultiplier: 0.55,
  },
};

export const DEFENSES: Record<string, DefenseType> = {
  pulse: {
    id: "pulse",
    name: "Signature Check",
    cost: 50,
    range: 160,
    damage: 14,
    fireInterval: 0.4,
    splashRadius: 0,
    slowFactor: 1,
    slowDuration: 0,
  },
  beacon: {
    id: "beacon",
    name: "Confirm Delay",
    cost: 45,
    range: 130,
    damage: 0,
    fireInterval: 0.35,
    splashRadius: 0,
    slowFactor: 0.45,
    slowDuration: 0.9,
  },
  cannon: {
    id: "cannon",
    name: "Hash Watch",
    cost: 85,
    range: 180,
    damage: 32,
    fireInterval: 1.25,
    splashRadius: 0,
    slowFactor: 1,
    slowDuration: 0,
  },
  burst: {
    id: "burst",
    name: "Mempool Sweep",
    cost: 95,
    range: 135,
    damage: 12,
    fireInterval: 0.9,
    splashRadius: 55,
    slowFactor: 1,
    slowDuration: 0,
  },
};

export const CATALOGS: Catalogs = {
  attackers: ATTACKERS,
  defenses: DEFENSES,
};
