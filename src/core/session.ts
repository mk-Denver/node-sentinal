import { distance } from "./geometry";
import {
  attackerPosition,
  pathToCore,
  remainingPathDistance,
  requireNode,
} from "./graph";
import type {
  ActionResult,
  Catalogs,
  GameSnapshot,
  LevelDef,
  LiveAttacker,
  Phase,
  PlacedDefense,
} from "./types";

interface SpawnEvent {
  at: number;
  attackerTypeId: string;
  entryNodeId: string;
}

export class GameSession {
  readonly level: LevelDef;
  private readonly catalogs: Catalogs;
  private phase: Phase = "prep";
  private paused = false;
  private credits: number;
  private coreHp: number;
  private waveIndex = 0;
  private elapsed = 0;
  private waveElapsed = 0;
  private nextId = 1;
  private spawnQueue: SpawnEvent[] = [];
  private defenses: PlacedDefense[] = [];
  private attackers: LiveAttacker[] = [];

  readonly seed: string | null;

  constructor(level: LevelDef, catalogs: Catalogs, seed: string | null = null) {
    this.level = level;
    this.catalogs = catalogs;
    this.seed = seed;
    this.credits = level.startingCredits;
    this.coreHp = level.coreHp;
  }

  snapshot(): GameSnapshot {
    return {
      levelId: this.level.id,
      phase: this.phase,
      paused: this.paused,
      credits: this.credits,
      coreHp: this.coreHp,
      coreMaxHp: this.level.coreHp,
      waveIndex: this.waveIndex,
      waveCount: this.level.waves.length,
      elapsed: this.elapsed,
      defenses: this.defenses.map((defense) => ({ ...defense })),
      attackers: this.attackers.map((attacker) => ({
        ...attacker,
        path: [...attacker.path],
      })),
    };
  }

  setPaused(paused: boolean): void {
    if (this.phase === "won" || this.phase === "lost") {
      return;
    }
    this.paused = paused;
  }

  placeDefense(nodeId: string, defenseTypeId: string): ActionResult {
    if (this.phase === "won" || this.phase === "lost") {
      return { ok: false, reason: "The level is already over" };
    }
    const defenseType = this.catalogs.defenses[defenseTypeId];
    if (!defenseType) {
      return { ok: false, reason: "Unknown defense" };
    }
    if (!this.level.allowedDefenseIds.includes(defenseTypeId)) {
      return { ok: false, reason: "That defense is not available on this level" };
    }
    const node = this.level.nodes.find((entry) => entry.id === nodeId);
    if (!node) {
      return { ok: false, reason: "Unknown node" };
    }
    if (!node.placeable) {
      return { ok: false, reason: "This node cannot hold a defense" };
    }
    if (this.defenses.some((defense) => defense.nodeId === nodeId)) {
      return { ok: false, reason: "That node already has a defense" };
    }
    if (this.credits < defenseType.cost) {
      return { ok: false, reason: "Not enough credits" };
    }

    this.credits -= defenseType.cost;
    this.defenses.push({
      id: this.makeId("def"),
      typeId: defenseTypeId,
      nodeId,
      cooldown: 0,
    });
    return { ok: true };
  }

  startWave(): ActionResult {
    if (this.phase !== "prep") {
      return { ok: false, reason: "A wave can start only during prep" };
    }
    const wave = this.level.waves[this.waveIndex];
    if (!wave) {
      return { ok: false, reason: "No waves remain" };
    }

    this.spawnQueue = [];
    for (const spawn of wave.spawns) {
      for (let i = 0; i < spawn.count; i += 1) {
        this.spawnQueue.push({
          at: spawn.delay + i * spawn.interval,
          attackerTypeId: spawn.attackerTypeId,
          entryNodeId: spawn.entryNodeId,
        });
      }
    }
    this.spawnQueue.sort((a, b) => a.at - b.at);
    this.waveElapsed = 0;
    this.phase = "combat";
    this.paused = false;
    return { ok: true };
  }

  tick(dt: number): void {
    if (this.paused || this.phase !== "combat" || dt <= 0) {
      return;
    }

    this.elapsed += dt;
    this.waveElapsed += dt;
    this.spawnDueAttackers();
    this.moveAttackers(dt);
    this.fireDefenses(dt);
    this.removeDeadAttackers();
    this.resolveWaveOrLoss();
  }

  private spawnDueAttackers(): void {
    while (this.spawnQueue.length > 0) {
      const next = this.spawnQueue[0];
      if (!next || next.at > this.waveElapsed) {
        break;
      }
      this.spawnQueue.shift();
      const attackerType = this.catalogs.attackers[next.attackerTypeId];
      const path = pathToCore(this.level, next.entryNodeId);
      if (!attackerType || !path) {
        continue;
      }
      this.attackers.push({
        id: this.makeId("atk"),
        typeId: attackerType.id,
        hp: attackerType.maxHp,
        maxHp: attackerType.maxHp,
        path,
        segmentIndex: 0,
        distanceOnSegment: 0,
        slowRemaining: 0,
        slowFactor: 1,
      });
    }
  }

  private moveAttackers(dt: number): void {
    const survivors: LiveAttacker[] = [];
    for (const attacker of this.attackers) {
      const attackerType = this.catalogs.attackers[attacker.typeId];
      if (!attackerType) {
        continue;
      }
      if (attacker.slowRemaining > 0) {
        attacker.slowRemaining = Math.max(0, attacker.slowRemaining - dt);
        if (attacker.slowRemaining === 0) {
          attacker.slowFactor = 1;
        }
      }

      let remainingMove = attackerType.speed * attacker.slowFactor * dt;
      let leaked = false;
      while (remainingMove > 0 && !leaked) {
        const fromId = attacker.path[attacker.segmentIndex];
        const toId = attacker.path[attacker.segmentIndex + 1];
        if (!fromId || !toId) {
          leaked = true;
          break;
        }
        const from = requireNode(this.level, fromId);
        const to = requireNode(this.level, toId);
        const length = distance(from.position, to.position);
        const left = Math.max(0, length - attacker.distanceOnSegment);
        if (remainingMove < left) {
          attacker.distanceOnSegment += remainingMove;
          remainingMove = 0;
        } else {
          remainingMove -= left;
          attacker.segmentIndex += 1;
          attacker.distanceOnSegment = 0;
          if (attacker.segmentIndex >= attacker.path.length - 1) {
            leaked = true;
          }
        }
      }

      if (leaked) {
        this.coreHp = Math.max(0, this.coreHp - attackerType.leakDamage);
      } else {
        survivors.push(attacker);
      }
    }
    this.attackers = survivors;
  }

  private fireDefenses(dt: number): void {
    for (const defense of this.defenses) {
      defense.cooldown = Math.max(0, defense.cooldown - dt);
      if (defense.cooldown > 0) {
        continue;
      }
      const defenseType = this.catalogs.defenses[defense.typeId];
      if (!defenseType) {
        continue;
      }
      const origin = requireNode(this.level, defense.nodeId).position;
      const target = this.pickTarget(origin, defenseType.range);
      if (!target) {
        continue;
      }

      this.applyHit(target, defenseType.damage, defenseType.slowFactor, defenseType.slowDuration);
      if (defenseType.splashRadius > 0) {
        const impact = attackerPosition(this.level, target);
        for (const other of this.attackers) {
          if (other.id === target.id || other.hp <= 0) {
            continue;
          }
          if (distance(impact, attackerPosition(this.level, other)) <= defenseType.splashRadius) {
            this.applyHit(other, defenseType.damage, defenseType.slowFactor, defenseType.slowDuration);
          }
        }
      }
      defense.cooldown = defenseType.fireInterval;
    }
  }

  private pickTarget(origin: { x: number; y: number }, range: number): LiveAttacker | null {
    let best: LiveAttacker | null = null;
    let bestRemaining = Number.POSITIVE_INFINITY;
    for (const attacker of this.attackers) {
      if (attacker.hp <= 0) {
        continue;
      }
      if (distance(origin, attackerPosition(this.level, attacker)) > range) {
        continue;
      }
      const remaining = remainingPathDistance(this.level, attacker);
      if (remaining < bestRemaining) {
        bestRemaining = remaining;
        best = attacker;
      }
    }
    return best;
  }

  private applyHit(
    attacker: LiveAttacker,
    damage: number,
    slowFactor: number,
    slowDuration: number,
  ): void {
    const attackerType = this.catalogs.attackers[attacker.typeId];
    const multiplier = attackerType?.damageTakenMultiplier ?? 1;
    attacker.hp -= damage * multiplier;
    if (slowFactor < 1 && slowDuration > 0) {
      attacker.slowFactor = Math.min(attacker.slowFactor, slowFactor);
      attacker.slowRemaining = Math.max(attacker.slowRemaining, slowDuration);
    }
  }

  private removeDeadAttackers(): void {
    const living: LiveAttacker[] = [];
    for (const attacker of this.attackers) {
      if (attacker.hp > 0) {
        living.push(attacker);
        continue;
      }
      const attackerType = this.catalogs.attackers[attacker.typeId];
      this.credits += attackerType?.reward ?? 0;
    }
    this.attackers = living;
  }

  private resolveWaveOrLoss(): void {
    if (this.coreHp <= 0) {
      this.phase = "lost";
      this.attackers = [];
      this.spawnQueue = [];
      return;
    }
    if (this.spawnQueue.length === 0 && this.attackers.length === 0) {
      if (this.waveIndex >= this.level.waves.length - 1) {
        this.phase = "won";
      } else {
        this.waveIndex += 1;
        this.phase = "prep";
      }
    }
  }

  private makeId(prefix: string): string {
    const id = `${prefix}-${this.nextId}`;
    this.nextId += 1;
    return id;
  }
}
