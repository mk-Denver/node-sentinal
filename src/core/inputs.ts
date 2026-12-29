export type RunInput =
  | { tick: number; type: "place"; nodeId: string; defenseId: string }
  | { tick: number; type: "wave" }
  | { tick: number; type: "hint" };

export function isRunInput(value: unknown): value is RunInput {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.tick !== "number" || !Number.isInteger(record.tick) || record.tick < 0) {
    return false;
  }
  if (record.type === "wave" || record.type === "hint") {
    return true;
  }
  return (
    record.type === "place" &&
    typeof record.nodeId === "string" &&
    typeof record.defenseId === "string"
  );
}

export function serializeInputs(inputs: readonly RunInput[]): string {
  return JSON.stringify(inputs);
}

export function actionFingerprint(inputs: readonly RunInput[]): string {
  return inputs
    .filter((input) => input.type !== "hint")
    .map((input) =>
      input.type === "place" ? `p:${input.nodeId}:${input.defenseId}` : "w",
    )
    .join("|");
}
