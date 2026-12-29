export function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    throw new Error("Invalid hex");
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function isHexPubkey(value: string): boolean {
  return /^[0-9a-f]{64}$/.test(value);
}

export function shortNpub(npub: string): string {
  if (npub.length <= 16) {
    return npub;
  }
  return `${npub.slice(0, 10)}…${npub.slice(-6)}`;
}
