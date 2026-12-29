export type NodeKind = "entry" | "relay" | "core";
export type Phase = "prep" | "combat" | "won" | "lost";
export type Difficulty = "tutorial" | "easy" | "medium" | "hard" | "finale";

export interface Vec2 {
  x: number;
  y: number;
}

export interface LevelNode {
  id: string;
  kind: NodeKind;
  position: Vec2;
  placeable: boolean;
}

export interface LevelEdge {
  from: string;
  to: string;
}

export interface AttackerType {
  id: string;
  name: string;
  maxHp: number;
  speed: number;
  leakDamage: number;
  reward: number;
  damageTakenMultiplier: number;
}

export interface DefenseType {
  id: string;
  name: string;
  cost: number;
  range: number;
  damage: number;
  fireInterval: number;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
}

export interface WaveSpawn {
  attackerTypeId: string;
  entryNodeId: string;
  count: number;
  interval: number;
  delay: number;
}

export interface WaveDef {
  spawns: WaveSpawn[];
}

export interface LevelDef {
  id: string;
  index: number;
  name: string;
  summary: string;
  objective: string;
  hint: string;
  difficulty: Difficulty;
  startingCredits: number;
  coreHp: number;
  allowedDefenseIds: string[];
  nodes: LevelNode[];
  edges: LevelEdge[];
  waves: WaveDef[];
  winCondition: string;
  lossCondition: string;
}

export interface Catalogs {
  attackers: Record<string, AttackerType>;
  defenses: Record<string, DefenseType>;
}

export interface PlacedDefense {
  id: string;
  typeId: string;
  nodeId: string;
  cooldown: number;
}

export interface LiveAttacker {
  id: string;
  typeId: string;
  hp: number;
  maxHp: number;
  path: string[];
  segmentIndex: number;
  distanceOnSegment: number;
  slowRemaining: number;
  slowFactor: number;
}

export interface GameSnapshot {
  levelId: string;
  phase: Phase;
  paused: boolean;
  credits: number;
  coreHp: number;
  coreMaxHp: number;
  waveIndex: number;
  waveCount: number;
  elapsed: number;
  defenses: PlacedDefense[];
  attackers: LiveAttacker[];
}

export interface ActionResult {
  ok: boolean;
  reason?: string;
}
