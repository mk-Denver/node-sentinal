import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { useWebSocketImplementation } from "nostr-tools/pool";
import WebSocket from "ws";
import { PoolRelayClient } from "../nostr/relays";
import type { NostrEvent } from "../nostr/types";
import { loadVerifierConfig, type VerifierConfig } from "./config";
import { VerifierEngine } from "./engine";

useWebSocketImplementation(WebSocket);

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  });
  response.end(JSON.stringify(body));
}

export function createVerifierServer(config: VerifierConfig, engine: VerifierEngine) {
  return createServer(async (request, response) => {
    if (request.method === "OPTIONS") {
      send(response, 204, {});
      return;
    }
    try {
      const url = new URL(request.url ?? "/", `http://${config.host}:${config.port}`);
      if (request.method === "GET" && url.pathname === "/health") {
        send(response, 200, {
          ok: true,
          pubkey: config.pubkey,
          powDifficulty: config.powDifficulty,
          wotMode: config.wotMode,
        });
        return;
      }
      if (request.method === "GET" && url.pathname === "/flags") {
        send(response, 200, { flags: engine.flags.flags });
        return;
      }
      if (request.method === "POST" && url.pathname === "/challenge") {
        const body = JSON.parse(await readBody(request)) as { pubkey?: string };
        if (!body.pubkey) {
          send(response, 400, { error: "pubkey is required" });
          return;
        }
        send(response, 200, engine.issueChallenge(body.pubkey));
        return;
      }
      if (request.method === "POST" && url.pathname === "/runs/start") {
        const body = JSON.parse(await readBody(request)) as {
          pubkey?: string;
          levelId?: string;
          auth?: NostrEvent;
        };
        if (!body.pubkey || !body.levelId || !body.auth) {
          send(response, 400, { error: "pubkey, levelId, and auth are required" });
          return;
        }
        send(response, 200, engine.startRun({ pubkey: body.pubkey, levelId: body.levelId, auth: body.auth }));
        return;
      }
      const inputMatch = url.pathname.match(/^\/runs\/([^/]+)\/input$/);
      if (request.method === "POST" && inputMatch) {
        const body = JSON.parse(await readBody(request)) as { runSecret?: string; input?: unknown };
        engine.recordInput(inputMatch[1]!, body.runSecret ?? "", body.input);
        send(response, 200, { ok: true });
        return;
      }
      const finishMatch = url.pathname.match(/^\/runs\/([^/]+)\/finish$/);
      if (request.method === "POST" && finishMatch) {
        const body = JSON.parse(await readBody(request)) as { runSecret?: string; inputs?: unknown };
        const result = await engine.finishRun(finishMatch[1]!, body.runSecret ?? "", body.inputs);
        send(response, result.flagged ? 409 : 200, result);
        return;
      }
      send(response, 404, { error: "Not found" });
    } catch (error) {
      send(response, 400, { error: error instanceof Error ? error.message : "Verifier error" });
    }
  });
}

export function startVerifier(config = loadVerifierConfig()): void {
  const relays = new PoolRelayClient();
  const engine = new VerifierEngine(config, relays);
  const server = createVerifierServer(config, engine);
  server.listen(config.port, config.host, () => {
    console.log(`Verifier listening on http://${config.host}:${config.port}`);
    console.log(`Verifier pubkey ${config.pubkey}`);
  });
}
