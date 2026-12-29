import { pathToCore } from "./graph";
import type { Catalogs, LevelDef } from "./types";

export function validateLevel(level: LevelDef, catalogs: Catalogs): string[] {
  const errors: string[] = [];
  const nodeIds = new Set<string>();

  if (!level.id) {
    errors.push("Level is missing an id");
  }
  if (!level.hint.trim()) {
    errors.push(`${level.id}: hint must be a non-empty string`);
  }
  if (level.nodes.length === 0) {
    errors.push(`${level.id}: needs nodes`);
  }

  for (const node of level.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(`${level.id}: duplicate node id ${node.id}`);
    }
    nodeIds.add(node.id);
  }

  const cores = level.nodes.filter((node) => node.kind === "core");
  const entries = level.nodes.filter((node) => node.kind === "entry");
  if (cores.length !== 1) {
    errors.push(`${level.id}: expected exactly one core, found ${cores.length}`);
  }
  if (entries.length < 1) {
    errors.push(`${level.id}: expected at least one entry`);
  }

  for (const edge of level.edges) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
      errors.push(`${level.id}: edge ${edge.from}-${edge.to} references a missing node`);
    }
    if (edge.from === edge.to) {
      errors.push(`${level.id}: edge ${edge.from} cannot link a node to itself`);
    }
  }

  for (const defenseId of level.allowedDefenseIds) {
    if (!catalogs.defenses[defenseId]) {
      errors.push(`${level.id}: unknown defense ${defenseId}`);
    }
  }

  if (level.waves.length === 0) {
    errors.push(`${level.id}: needs at least one wave`);
  }

  for (const [waveIndex, wave] of level.waves.entries()) {
    if (wave.spawns.length === 0) {
      errors.push(`${level.id}: wave ${waveIndex + 1} has no spawns`);
    }
    for (const spawn of wave.spawns) {
      if (!catalogs.attackers[spawn.attackerTypeId]) {
        errors.push(`${level.id}: unknown attacker ${spawn.attackerTypeId}`);
      }
      const entry = level.nodes.find((node) => node.id === spawn.entryNodeId);
      if (!entry) {
        errors.push(`${level.id}: spawn entry ${spawn.entryNodeId} does not exist`);
      } else if (entry.kind !== "entry") {
        errors.push(`${level.id}: spawn node ${spawn.entryNodeId} is not an entry`);
      } else if (!pathToCore(level, spawn.entryNodeId)) {
        errors.push(`${level.id}: no path from ${spawn.entryNodeId} to the core`);
      }
      if (spawn.count < 1) {
        errors.push(`${level.id}: spawn count must be at least 1`);
      }
    }
  }

  return errors;
}
