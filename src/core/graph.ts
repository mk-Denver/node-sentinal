import { distance, lerp } from "./geometry";
import type { LevelDef, LevelNode, LiveAttacker, Vec2 } from "./types";

export function nodeMap(level: LevelDef): Map<string, LevelNode> {
  return new Map(level.nodes.map((node) => [node.id, node]));
}

export function requireNode(level: LevelDef, nodeId: string): LevelNode {
  const node = level.nodes.find((entry) => entry.id === nodeId);
  if (!node) {
    throw new Error(`Level ${level.id} is missing node ${nodeId}`);
  }
  return node;
}

export function coreNode(level: LevelDef): LevelNode {
  const core = level.nodes.find((node) => node.kind === "core");
  if (!core) {
    throw new Error(`Level ${level.id} has no core node`);
  }
  return core;
}

export function adjacency(level: LevelDef): Map<string, string[]> {
  const adj = new Map<string, string[]>();
  for (const node of level.nodes) {
    adj.set(node.id, []);
  }
  for (const edge of level.edges) {
    adj.get(edge.from)?.push(edge.to);
    adj.get(edge.to)?.push(edge.from);
  }
  return adj;
}

export function findPath(
  level: LevelDef,
  startId: string,
  goalId: string,
): string[] | null {
  const nodes = nodeMap(level);
  const adj = adjacency(level);
  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const visited = new Set<string>();

  for (const node of level.nodes) {
    dist.set(node.id, Number.POSITIVE_INFINITY);
  }
  dist.set(startId, 0);

  while (visited.size < level.nodes.length) {
    let current: string | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const [id, value] of dist) {
      if (!visited.has(id) && value < best) {
        best = value;
        current = id;
      }
    }
    if (current === null || best === Number.POSITIVE_INFINITY) {
      break;
    }
    if (current === goalId) {
      break;
    }
    visited.add(current);
    const from = nodes.get(current);
    if (!from) {
      continue;
    }
    for (const nextId of adj.get(current) ?? []) {
      const to = nodes.get(nextId);
      if (!to) {
        continue;
      }
      const candidate = best + distance(from.position, to.position);
      if (candidate < (dist.get(nextId) ?? Number.POSITIVE_INFINITY)) {
        dist.set(nextId, candidate);
        prev.set(nextId, current);
      }
    }
  }

  if ((dist.get(goalId) ?? Number.POSITIVE_INFINITY) === Number.POSITIVE_INFINITY) {
    return null;
  }

  const path = [goalId];
  let walk = goalId;
  while (walk !== startId) {
    const previous = prev.get(walk);
    if (!previous) {
      return null;
    }
    path.push(previous);
    walk = previous;
  }
  path.reverse();
  return path;
}

export function pathToCore(level: LevelDef, entryNodeId: string): string[] | null {
  return findPath(level, entryNodeId, coreNode(level).id);
}

export function attackerPosition(level: LevelDef, attacker: LiveAttacker): Vec2 {
  const from = requireNode(level, attacker.path[attacker.segmentIndex] ?? "");
  const nextId = attacker.path[attacker.segmentIndex + 1];
  if (!nextId) {
    return from.position;
  }
  const to = requireNode(level, nextId);
  const length = distance(from.position, to.position);
  const t = length === 0 ? 1 : Math.min(1, attacker.distanceOnSegment / length);
  return lerp(from.position, to.position, t);
}

export function remainingPathDistance(
  level: LevelDef,
  attacker: LiveAttacker,
): number {
  let remaining = 0;
  for (let i = attacker.segmentIndex; i < attacker.path.length - 1; i += 1) {
    const from = requireNode(level, attacker.path[i] ?? "");
    const to = requireNode(level, attacker.path[i + 1] ?? "");
    const length = distance(from.position, to.position);
    if (i === attacker.segmentIndex) {
      remaining += Math.max(0, length - attacker.distanceOnSegment);
    } else {
      remaining += length;
    }
  }
  return remaining;
}
