import { CATALOGS } from "../content/catalog";
import { LEVELS, getLevel } from "../content/levels";
import { GameSession, HintBook } from "../core";
import type { LevelDef } from "../core/types";
import { drawGame, hitNode, PLAYFIELD } from "./render";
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

  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div>
          <h1>Node Defense</h1>
          <p class="muted">Protect the core. This theme is a placeholder.</p>
        </div>
        <button type="button" data-action="levels">Levels</button>
      </header>
      <section class="level-select" data-screen="levels"></section>
      <section class="play hidden" data-screen="play">
        <canvas width="${PLAYFIELD.width}" height="${PLAYFIELD.height}"></canvas>
        <aside class="hud"></aside>
      </section>
    </div>
  `;

  const levelScreen = root.querySelector<HTMLElement>("[data-screen=levels]");
  const playScreen = root.querySelector<HTMLElement>("[data-screen=play]");
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const hud = root.querySelector<HTMLElement>(".hud");
  if (!levelScreen || !playScreen || !canvas || !hud) {
    throw new Error("App layout failed to mount");
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D is unavailable");
  }

  const showLevels = (): void => {
    session = null;
    level = null;
    hintOpen = false;
    playScreen.classList.add("hidden");
    levelScreen.classList.remove("hidden");
    levelScreen.innerHTML = `
      <h2>Campaign</h2>
      <p class="muted">A hint stays locked until you fail that level. After a fail, you can check it yourself.</p>
      <div class="level-grid">
        ${LEVELS.map(
          (entry) => `
            <button type="button" class="level-card" data-level="${entry.id}">
              <strong>${entry.index}. ${entry.name}</strong>
              <span>${entry.summary}</span>
              <em>${entry.difficulty}${hints.isEnabled(entry.id) ? " · hint unlocked" : ""}</em>
            </button>
          `,
        ).join("")}
      </div>
    `;
  };

  const startLevel = (levelId: string): void => {
    level = getLevel(levelId);
    session = new GameSession(level, CATALOGS);
    selectedDefenseId = level.allowedDefenseIds[0] ?? "pulse";
    selectedNodeId = null;
    hintOpen = false;
    lastMessage = "Place defenses, then start the wave.";
    levelScreen.classList.add("hidden");
    playScreen.classList.remove("hidden");
    renderHud();
  };

  const renderHud = (): void => {
    if (!session || !level) {
      return;
    }
    const snapshot = session.snapshot();
    const hintEnabled = hints.isEnabled(level.id);
    const hintText = hintOpen ? hints.checkHint(level) : null;
    hud.innerHTML = `
      <h2>${level.index}. ${level.name}</h2>
      <p>${level.objective}</p>
      <dl>
        <div><dt>Credits</dt><dd>${snapshot.credits}</dd></div>
        <div><dt>Core</dt><dd>${snapshot.coreHp} / ${snapshot.coreMaxHp}</dd></div>
        <div><dt>Wave</dt><dd>${Math.min(snapshot.waveIndex + 1, snapshot.waveCount)} / ${snapshot.waveCount}</dd></div>
        <div><dt>Phase</dt><dd>${snapshot.paused ? "paused" : snapshot.phase}</dd></div>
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
              ${defense.name} · ${defense.cost}
            </button>`;
          })
          .join("")}
      </div>
      <div class="actions">
        <button type="button" class="primary" data-action="wave" ${snapshot.phase === "prep" ? "" : "disabled"}>Start wave</button>
        <button type="button" data-action="pause" ${snapshot.phase === "combat" ? "" : "disabled"}>${snapshot.paused ? "Resume" : "Pause"}</button>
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
      ${
        snapshot.phase === "won" || snapshot.phase === "lost"
          ? `<p class="${snapshot.phase === "won" ? "good" : "bad"}">${
              snapshot.phase === "won" ? level.winCondition : level.lossCondition
            }</p>`
          : ""
      }
    `;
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

  const loop = (time: number): void => {
    requestAnimationFrame(loop);
    if (!session || !level) {
      lastTime = time;
      return;
    }
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
    lastTime = time;
    const before = session.snapshot().phase;
    session.tick(dt);
    const after = session.snapshot().phase;
    if (before !== "lost" && after === "lost") {
      recordIfLost();
      renderHud();
    } else if (before !== after) {
      if (after === "won") {
        lastMessage = "Level clear.";
      } else if (after === "prep") {
        lastMessage = "Wave clear. Place more defenses or start the next wave.";
      }
      renderHud();
    }
    drawGame(ctx, level, session.snapshot(), CATALOGS, selectedNodeId);
  };

  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
    const levelId = target.closest<HTMLElement>("[data-level]")?.dataset.level;
    const defenseId = target.closest<HTMLElement>("[data-defense]")?.dataset.defense;

    if (action === "levels") {
      showLevels();
      return;
    }
    if (levelId) {
      startLevel(levelId);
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
      startLevel(level.id);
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
