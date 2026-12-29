import { WebSocketServer } from "ws";

const port = Number(process.env.PORT ?? 7777);
const events = [];

function matches(filter, event) {
  if (filter.ids && !filter.ids.includes(event.id)) return false;
  if (filter.kinds && !filter.kinds.includes(event.kind)) return false;
  if (filter.authors && !filter.authors.includes(event.pubkey)) return false;
  if (filter.since && event.created_at < filter.since) return false;
  if (filter.until && event.created_at > filter.until) return false;
  for (const [key, values] of Object.entries(filter)) {
    if (!key.startsWith("#") || !Array.isArray(values)) continue;
    const tag = key.slice(1);
    const present = event.tags.some((entry) => entry[0] === tag && values.includes(entry[1]));
    if (!present) return false;
  }
  return true;
}

function replaceKey(event) {
  if (event.kind >= 30000 && event.kind < 40000) {
    const d = event.tags.find((tag) => tag[0] === "d")?.[1] ?? "";
    return `${event.kind}:${event.pubkey}:${d}`;
  }
  if (event.kind === 0 || (event.kind >= 10000 && event.kind < 20000)) {
    return `${event.kind}:${event.pubkey}:`;
  }
  return null;
}

const server = new WebSocketServer({ port, host: "127.0.0.1" });

server.on("connection", (socket) => {
  socket.on("message", (raw) => {
    let message;
    try {
      message = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (!Array.isArray(message) || message.length < 2) return;
    const [type, ...rest] = message;
    if (type === "EVENT") {
      const event = rest[0];
      const key = replaceKey(event);
      if (key) {
        const index = events.findIndex((entry) => replaceKey(entry) === key);
        if (index >= 0) events.splice(index, 1);
      }
      events.push(event);
      socket.send(JSON.stringify(["OK", event.id, true, ""]));
      return;
    }
    if (type === "REQ") {
      const [subId, ...filters] = rest;
      const matched = events.filter((event) => filters.some((filter) => matches(filter, event)));
      const limit = filters[0]?.limit ?? matched.length;
      for (const event of matched.slice(0, limit)) {
        socket.send(JSON.stringify(["EVENT", subId, event]));
      }
      socket.send(JSON.stringify(["EOSE", subId]));
      return;
    }
    if (type === "CLOSE") {
      socket.send(JSON.stringify(["CLOSED", rest[0], ""]));
    }
  });
});

console.log(`Local Nostr relay listening on ws://127.0.0.1:${port}`);
