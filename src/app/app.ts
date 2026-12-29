import { CATALOGS } from "../content/catalog";
import { LEVELS, getLevel } from "../content/levels";
import { GameSession, HintBook } from "../core";
import type { GameSnapshot, LevelDef } from "../core/types";
import { briefingDiagramSvg, OCCURRENCE_LABELS } from "./diagrams";
import { drawGame, hitNode, PLAYFIELD, type BurstFlash, type RenderFx, type ShotFlash } from "./render";
import { loadHintUnlocks, saveHintUnlocks } from "./storage";

export function mountApp(root: HTMLElement): void {
  const hints = new HintBook(loadHintUnlocks());
  let session: GameSession | null = null;
  let level: LevelDef | null = null;
  let selectedDefenseId = "pulse";
  let selectedNodeId: string | null = null;
  let hintOpen = false;
  let lastMessage = "";
  let lastTime = 0;
  let previous: GameSnapshot | null = null;
  let hudStamp = "";
  const fx: RenderFx = { time: 0, shots: [], bursts: [], coreFlash: 0 };

  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">B</span>
          <div>
            <h1>Node Defense</h1>
            <p class="muted">Hold the ledger. Full nodes, miners, and confirmations against network threats.</p>
          </div>
        </div>
        <button type="button" data-action="levels">Campaign</button>
      </header>
      <section class="level-select" data-screen="levels"></section>
      <section class="briefing hidden" data-screen="briefing"></section>
      <section class="play hidden" data-screen="play">
        <div class="stage">
          <canvas width="${PLAYFIELD.width}" height="${PLAYFIELD.height}"></canvas>
          <div class="end-banner hidden" data-end></div>
        </div>
        <aside class="hud"></aside>
      </section>
    </div>
  `;

  const levelScreen = root.querySelector<HTMLElement>("[data-screen=levels]");
  const briefingScreen = root.querySelector<HTMLElement>("[data-screen=briefing]");
  const playScreen = root.querySelector<HTMLElement>("[data-screen=play]");
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const hud = root.querySelector<HTMLElement>(".hud");
  const endBanner = root.querySelector<HTMLElement>("[data-end]");
  if (!levelScreen || !briefingScreen || !playScreen || !canvas || !hud || !endBanner) {
    throw new Error("App layout failed to mount");
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D is unavailable");
  }

  const hideAll = (): void => {
    levelScreen.classList.add("hidden");
    briefingScreen.classList.add("hidden");
    playScreen.classList.add("hidden");
  };

  const showLevels = (): void => {
    session = null;
    level = null;
    hintOpen = false;
    previous = null;
    hideAll();
    levelScreen.classList.remove("hidden");
    levelScreen.innerHTML = `
      <div class="hero">
        <p class="eyebrow">Bitcoin network campaign</p>
        <h2>Defend the ledger</h2>
        <p class="muted">Each watch covers one attack the Bitcoin network has faced or that researchers have studied. Read the briefing, then place defenses. A hint stays locked until you fail that level.</p>
      </div>
      <div class="level-grid">
        ${LEVELS.map(
          (entry) => `
            <button type="button" class="level-card" data-brief="${entry.id}">
              <span class="level-index">Watch ${entry.index}</span>
              <strong>${entry.name}</strong>
              <span>${entry.briefing.attackName}</span>
              <em>${entry.difficulty}${hints.isEnabled(entry.id) ? " · hint unlocked" : ""}</em>
            </button>
          `,
        ).join("")}
      </div>
    `;
  };

  const showBriefing = (levelId: string): void => {
    level = getLevel(levelId);
    session = null;
    hintOpen = false;
    hideAll();
    briefingScreen.classList.remove("hidden");
    const briefing = level.briefing;
    briefingScreen.innerHTML = `
      <article class="briefing-card">
        <p class="eyebrow">Watch ${level.index} briefing</p>
        <h2>${level.name}</h2>
        <p class="attack-name">${briefing.attackName}</p>
        <p class="status-pill">${OCCURRENCE_LABELS[briefing.occurrence] ?? briefing.occurrence}</p>
        <div class="briefing-layout">
          <div class="diagram-wrap">${briefingDiagramSvg(briefing.diagram)}</div>
          <div class="briefing-copy">
            <p>${briefing.occurrenceNote}</p>
            <h3>History</h3>
            <p>${briefing.history}</p>
            <h3>How it was mitigated</h3>
            <p>${briefing.mitigation}</p>
            <h3>Sources</h3>
            <ul class="source-list">
              ${briefing.sources
                .map(
                  (source) =>
                    `<li><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title}</a><span>${source.publisher}</span></li>`,
                )
                .join("")}
            </ul>
          </div>
        </div>
        <div class="briefing-actions">
          <button type="button" data-action="levels">Back to campaign</button>
          <button type="button" class="primary" data-start="${level.id}">Begin defense</button>
        </div>
      </article>
    `;
  };

  const startLevel = (levelId: string): void => {
    level = getLevel(levelId);
    session = new GameSession(level, CATALOGS);
    selectedDefenseId = level.allowedDefenseIds[0] ?? "pulse";
    selectedNodeId = null;
    hintOpen = false;
    previous = session.snapshot();
    fx.shots = [];
    fx.bursts = [];
    fx.coreFlash = 0;
    lastMessage = "Place defenses on full nodes, then start the wave.";
    hideAll();
    playScreen.classList.remove("hidden");
    endBanner.classList.add("hidden");
    renderHud();
  };

  const renderHud = (): void => {
    if (!session || !level) {
      return;
    }
    const snapshot = session.snapshot();
    hudStamp = hudKey(snapshot, hintOpen);
    const hintEnabled = hints.isEnabled(level.id);
    const hintText = hintOpen ? hints.checkHint(level) : null;
    hud.innerHTML = `
      <p class="eyebrow">Watch ${level.index}</p>
      <h2>${level.name}</h2>
      <p class="attack-name">${level.briefing.attackName}</p>
      <p>${level.objective}</p>
      <div class="meter">
        <span>Ledger</span>
        <div class="meter-bar"><i style="width:${(snapshot.coreHp / snapshot.coreMaxHp) * 100}%"></i></div>
        <strong>${snapshot.coreHp} / ${snapshot.coreMaxHp}</strong>
      </div>
      <dl>
        <div><dt>Credits</dt><dd>${snapshot.credits}</dd></div>
        <div><dt>Wave</dt><dd>${Math.min(snapshot.waveIndex + 1, snapshot.waveCount)} / ${snapshot.waveCount}</dd></div>
        <div><dt>Phase</dt><dd>${snapshot.paused ? "paused" : snapshot.phase}</dd></div>
        <div><dt>Threats</dt><dd>${snapshot.attackers.length}</dd></div>
      </dl>
      <div class="defense-list">
        ${level.allowedDefenseIds
          .map((defenseId) => {
            const defense = CATALOGS.defenses[defenseId];
            if (!defense) {
              return "";
            }
            const selected = defenseId === selectedDefenseId ? " selected" : "";
            return `<button type="button" class="defense${selected}" data-defense="${defenseId}">
              <span class="defense-icon ${defenseId}"></span>
              <span>${defense.name}</span>
              <em>${defense.cost} cr</em>
            </button>`;
          })
          .join("")}
      </div>
      <div class="actions">
        <button type="button" class="primary" data-action="wave" ${snapshot.phase === "prep" ? "" : "disabled"}>Start wave</button>
        <button type="button" data-action="pause" ${snapshot.phase === "combat" ? "" : "disabled"}>${snapshot.paused ? "Resume" : "Pause"}</button>
        <button type="button" data-action="brief">Briefing</button>
        <button type="button" data-action="retry">Retry</button>
        <button type="button" data-action="hint" ${hintEnabled ? "" : "disabled"}>${hintEnabled ? "Check hint" : "Hint locked"}</button>
      </div>
      ${hintText ? `<aside class="hint-panel"><strong>Hint</strong><p>${hintText}</p></aside>` : ""}
      <p class="message">${lastMessage}</p>
      ${
        hintEnabled
          ? `<p class="muted">Hint unlocked after a failed attempt. Open it only if you want it.</p>`
          : `<p class="muted">The hint unlocks after you fail this level once.</p>`
      }
    `;

    if (snapshot.phase === "won" || snapshot.phase === "lost") {
      endBanner.classList.remove("hidden");
      endBanner.className = `end-banner ${snapshot.phase}`;
      endBanner.innerHTML = `
        <p class="eyebrow">${snapshot.phase === "won" ? "Watch held" : "Ledger breached"}</p>
        <h3>${snapshot.phase === "won" ? "The chain holds" : "Integrity failed"}</h3>
        <p>${snapshot.phase === "won" ? level.winCondition : level.lossCondition}</p>
        <div class="briefing-actions">
          <button type="button" data-action="retry">Retry watch</button>
          <button type="button" class="primary" data-action="levels">Campaign</button>
        </div>
      `;
    } else {
      endBanner.classList.add("hidden");
    }
  };

  const recordIfLost = (): void => {
    if (!session || !level) {
      return;
    }
    if (session.snapshot().phase === "lost" && !hints.isEnabled(level.id)) {
      hints.recordFailure(level.id);
      saveHintUnlocks(hints.enabledLevelIds());
      lastMessage = "Level failed. You can check the hint now, or retry without it.";
    }
  };

  const collectFx = (snapshot: GameSnapshot, dt: number): void => {
    fx.time += dt;
    fx.coreFlash = Math.max(0, fx.coreFlash - dt);
    fx.shots = fx.shots
      .map((shot) => ({ ...shot, life: shot.life - dt * 1.6 }))
      .filter((shot) => shot.life > 0);
    fx.bursts = fx.bursts
      .map((burst) => ({ ...burst, life: burst.life - dt * 2 }))
      .filter((burst) => burst.life > 0);

    if (!previous || !level) {
      previous = snapshot;
      return;
    }

    if (snapshot.coreHp < previous.coreHp) {
      fx.coreFlash = 0.45;
      const core = level.nodes.find((node) => node.kind === "core");
      if (core) {
        fx.bursts.push({ x: core.position.x, y: core.position.y, life: 1, color: "#e07a7a" });
      }
    }

    for (const defense of snapshot.defenses) {
      const before = previous.defenses.find((entry) => entry.id === defense.id);
      if (before && defense.cooldown > before.cooldown + 0.05) {
        const origin = level.nodes.find((node) => node.id === defense.nodeId);
        const target =
          nearestAttacker(snapshot, origin?.position.x ?? 0, origin?.position.y ?? 0) ??
          nearestAttacker(previous, origin?.position.x ?? 0, origin?.position.y ?? 0);
        if (origin && target) {
          const shot: ShotFlash = {
            fromX: origin.position.x,
            fromY: origin.position.y,
            toX: target.x,
            toY: target.y,
            kind: defense.typeId,
            life: 1,
          };
          fx.shots.push(shot);
        }
      }
    }

    for (const attacker of previous.attackers) {
      const still = snapshot.attackers.find((entry) => entry.id === attacker.id);
      if (!still || still.hp < attacker.hp) {
        const pathAttacker = still ?? attacker;
        const position = nearestAttacker(
          { ...snapshot, attackers: [pathAttacker] },
          0,
          0,
        );
        if (position) {
          const burst: BurstFlash = {
            x: position.x,
            y: position.y,
            life: 1,
            color: still ? "#ffe1a3" : "#7dcea0",
          };
          fx.bursts.push(burst);
        }
      }
    }

    previous = snapshot;
  };

  const nearestAttacker = (
    snapshot: GameSnapshot,
    x: number,
    y: number,
  ): { x: number; y: number } | null => {
    if (!level) {
      return null;
    }
    let best: { x: number; y: number } | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const attacker of snapshot.attackers) {
      const position = attackerPositionSafe(level, attacker);
      const dist = Math.hypot(position.x - x, position.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = position;
      }
    }
    return best;
  };

  const loop = (time: number): void => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
    lastTime = time;
    if (!session || !level) {
      return;
    }
    const before = session.snapshot().phase;
    session.tick(dt);
    const snapshot = session.snapshot();
    collectFx(snapshot, dt);
    const after = snapshot.phase;
    if (before !== "lost" && after === "lost") {
      recordIfLost();
      renderHud();
    } else if (before !== after) {
      if (after === "won") {
        lastMessage = "Watch clear. The ledger held.";
      } else if (after === "prep") {
        lastMessage = "Wave clear. Place more defenses or start the next wave.";
      }
      renderHud();
    } else if (hudKey(snapshot, hintOpen) !== hudStamp) {
      renderHud();
    }
    drawGame(ctx, level, snapshot, CATALOGS, selectedNodeId, fx);
  };

  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
    const briefId = target.closest<HTMLElement>("[data-brief]")?.dataset.brief;
    const startId = target.closest<HTMLElement>("[data-start]")?.dataset.start;
    const defenseId = target.closest<HTMLElement>("[data-defense]")?.dataset.defense;

    if (action === "levels") {
      showLevels();
      return;
    }
    if (briefId) {
      showBriefing(briefId);
      return;
    }
    if (startId) {
      startLevel(startId);
      return;
    }
    if (action === "brief" && level) {
      showBriefing(level.id);
      return;
    }
    if (!session || !level) {
      return;
    }
    if (defenseId) {
      selectedDefenseId = defenseId;
      renderHud();
      return;
    }
    if (action === "wave") {
      const result = session.startWave();
      lastMessage = result.ok ? "Wave started." : (result.reason ?? "Could not start wave");
      renderHud();
      return;
    }
    if (action === "pause") {
      const paused = !session.snapshot().paused;
      session.setPaused(paused);
      lastMessage = paused ? "Paused." : "Resumed.";
      renderHud();
      return;
    }
    if (action === "retry") {
      showBriefing(level.id);
      return;
    }
    if (action === "hint") {
      if (!hints.isEnabled(level.id)) {
        lastMessage = "The hint unlocks after you fail this level.";
      } else {
        hintOpen = !hintOpen;
        lastMessage = hintOpen ? "Hint opened." : "Hint closed.";
      }
      renderHud();
    }
  });

  canvas.addEventListener("click", (event) => {
    if (!session || !level) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * PLAYFIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * PLAYFIELD.height;
    const nodeId = hitNode(level, x, y);
    if (!nodeId) {
      return;
    }
    selectedNodeId = nodeId;
    const result = session.placeDefense(nodeId, selectedDefenseId);
    lastMessage = result.ok
      ? `Placed ${CATALOGS.defenses[selectedDefenseId]?.name ?? "defense"}.`
      : (result.reason ?? "Could not place defense");
    renderHud();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !briefingScreen.classList.contains("hidden") && level) {
      startLevel(level.id);
      return;
    }
    if (!session || !level) {
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      session.startWave();
      renderHud();
    }
    if (event.key === "p" || event.key === "P") {
      session.setPaused(!session.snapshot().paused);
      renderHud();
    }
    if (event.key === "h" || event.key === "H") {
      if (hints.isEnabled(level.id)) {
        hintOpen = !hintOpen;
        renderHud();
      }
    }
  });

  showLevels();
  requestAnimationFrame(loop);
}

function hudKey(snapshot: GameSnapshot, hintOpen: boolean): string {
  return [
    snapshot.credits,
    snapshot.coreHp,
    snapshot.waveIndex,
    snapshot.phase,
    snapshot.paused ? 1 : 0,
    snapshot.attackers.length,
    snapshot.defenses.length,
    hintOpen ? 1 : 0,
  ].join(":");
}

function attackerPositionSafe(
  level: LevelDef,
  attacker: GameSnapshot["attackers"][number],
): { x: number; y: number } {
  const fromId = attacker.path[attacker.segmentIndex];
  const toId = attacker.path[attacker.segmentIndex + 1] ?? fromId;
  const from = level.nodes.find((node) => node.id === fromId);
  const to = level.nodes.find((node) => node.id === toId);
  if (!from) {
    return { x: 0, y: 0 };
  }
  if (!to) {
    return from.position;
  }
  const dx = to.position.x - from.position.x;
  const dy = to.position.y - from.position.y;
  const length = Math.hypot(dx, dy) || 1;
  const t = Math.min(1, attacker.distanceOnSegment / length);
  return { x: from.position.x + dx * t, y: from.position.y + dy * t };
}
