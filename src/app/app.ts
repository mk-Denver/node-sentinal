import { nip19 } from "nostr-tools";
import { verifyEvent } from "nostr-tools/pure";
import type { EventTemplate, VerifiedEvent } from "nostr-tools/pure";
import { CATALOGS } from "../content/catalog";
import { LEVELS, getLevel } from "../content/levels";
import { GameSession, HintBook, applySeed, TICK_DT } from "../core";
import type { RunInput } from "../core/inputs";
import type { GameSnapshot, LevelDef } from "../core/types";
import { DEFAULT_RELAYS, SYNC_DEBOUNCE_MS } from "../nostr/constants";
import {
  connectBunker,
  createNip07Signer,
  hasNip07,
  nip07Session,
  restoreBunker,
  sessionFromBunker,
} from "../nostr/identity";
import { loadLeaderboard } from "../nostr/leaderboard";
import { fetchProfiles, fallbackProfile } from "../nostr/profile";
import { hintUnlockedIds, recordAttempt, recordHintUsed } from "../nostr/progress";
import { PoolRelayClient, parseRelayList } from "../nostr/relays";
import { totalsFor } from "../nostr/score";
import { mergeProgress } from "../nostr/progress";
import { sanitizeProgress } from "../nostr/validate-progress";
import { publishProgress, restoreProgress } from "../nostr/sync";
import type {
  EventSigner,
  LeaderboardRow,
  PlayerProfile,
  SavedSignerSession,
} from "../nostr/types";
import { briefingDiagramSvg, OCCURRENCE_LABELS } from "./diagrams";
import { escapeHtml } from "./html";
import {
  beginRankedRun,
  configuredVerifierPubkeys,
  finishRankedRun,
  probeVerifier,
  sendRankedInput,
  type RankedRun,
} from "./verifier-client";
import { drawGame, hitNode, PLAYFIELD, type BurstFlash, type RenderFx, type ShotFlash } from "./render";
import {
  loadProgress,
  loadPublishNoticeSeen,
  loadRelays,
  loadSignerSession,
  saveProgress,
  savePublishNoticeSeen,
  saveRelays,
  saveSignerSession,
} from "./storage";

type Screen = "levels" | "briefing" | "play" | "signin" | "profile" | "leaderboard" | "relays";

export function mountApp(root: HTMLElement): void {
  let progress = loadProgress();
  let hints = new HintBook(hintUnlockedIds(progress));
  let session: GameSession | null = null;
  let level: LevelDef | null = null;
  let selectedDefenseId = "pulse";
  let selectedNodeId: string | null = null;
  let hintOpen = false;
  let hintUsedThisAttempt = false;
  let attemptRecorded = false;
  let lastMessage = "";
  let lastTime = 0;
  let tickAccumulator = 0;
  let currentTick = 0;
  let runInputs: RunInput[] = [];
  let rankedRun: RankedRun | null = null;
  let rankedNote = "Unverified run. Ranked results need the verifier.";
  let previous: GameSnapshot | null = null;
  let hudStamp = "";
  let screen: Screen = "levels";
  let relays = loadRelays();
  let signer: EventSigner | null = null;
  let signerSession: SavedSignerSession | null = loadSignerSession();
  let profile: PlayerProfile | null = signerSession ? fallbackProfile(signerSession.pubkey) : null;
  let syncStatus = signerSession ? "Signed in. Progress is local until the next sync." : "Playing as a guest. Progress stays on this device.";
  let signInError = "";
  let bunkerInput = "";
  let leaderboardRows: LeaderboardRow[] = [];
  let leaderboardStatus = "Open the leaderboard to read public standing events.";
  let syncTimer: number | null = null;
  let publishNotice = "";
  const fx: RenderFx = { time: 0, shots: [], bursts: [], coreFlash: 0 };
  const relayClient = new PoolRelayClient();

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
        <div class="topbar-actions">
          <button type="button" data-action="levels">Campaign</button>
          <button type="button" data-action="leaderboard">Leaderboard</button>
          <button type="button" data-action="relays">Relays</button>
          <button type="button" class="identity-chip" data-action="account" data-account-chip>Guest</button>
        </div>
      </header>
      <p class="sync-banner" data-sync-banner></p>
      <section class="level-select" data-screen="levels"></section>
      <section class="briefing hidden" data-screen="briefing"></section>
      <section class="panel-screen hidden" data-screen="signin"></section>
      <section class="panel-screen hidden" data-screen="profile"></section>
      <section class="panel-screen hidden" data-screen="leaderboard"></section>
      <section class="panel-screen hidden" data-screen="relays"></section>
      <section class="play hidden" data-screen="play">
        <div class="stage">
          <canvas width="${PLAYFIELD.width}" height="${PLAYFIELD.height}"></canvas>
          <div class="end-banner hidden" data-end></div>
        </div>
        <aside class="hud"></aside>
      </section>
    </div>
  `;

  const screens = {
    levels: root.querySelector<HTMLElement>("[data-screen=levels]"),
    briefing: root.querySelector<HTMLElement>("[data-screen=briefing]"),
    play: root.querySelector<HTMLElement>("[data-screen=play]"),
    signin: root.querySelector<HTMLElement>("[data-screen=signin]"),
    profile: root.querySelector<HTMLElement>("[data-screen=profile]"),
    leaderboard: root.querySelector<HTMLElement>("[data-screen=leaderboard]"),
    relays: root.querySelector<HTMLElement>("[data-screen=relays]"),
  };
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const hud = root.querySelector<HTMLElement>(".hud");
  const endBanner = root.querySelector<HTMLElement>("[data-end]");
  const accountChip = root.querySelector<HTMLElement>("[data-account-chip]");
  const syncBanner = root.querySelector<HTMLElement>("[data-sync-banner]");
  if (
    !screens.levels ||
    !screens.briefing ||
    !screens.play ||
    !screens.signin ||
    !screens.profile ||
    !screens.leaderboard ||
    !screens.relays ||
    !canvas ||
    !hud ||
    !endBanner ||
    !accountChip ||
    !syncBanner
  ) {
    throw new Error("App layout failed to mount");
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D is unavailable");
  }

  const persistProgress = (): void => {
    progress = sanitizeProgress(progress);
    saveProgress(progress);
    hints = new HintBook(hintUnlockedIds(progress));
  };

  const authWithSigner = async (template: EventTemplate): Promise<VerifiedEvent> => {
    if (!signer) {
      throw new Error("No signer is available for relay AUTH");
    }
    const signed = await signer.signEvent(template);
    if (!verifyEvent(signed)) {
      throw new Error("Signer returned an invalid AUTH event");
    }
    return signed;
  };

  const refreshChrome = (): void => {
    if (profile && signerSession) {
      accountChip.innerHTML = `
        ${profile.picture ? `<img src="${escapeHtml(profile.picture)}" alt="" />` : `<span class="chip-fallback">${escapeHtml(profile.name.slice(0, 1))}</span>`}
        <span>${escapeHtml(profile.name)}</span>
      `;
    } else {
      accountChip.textContent = "Sign in";
    }
    syncBanner.textContent = syncStatus;
  };

  const hideAll = (): void => {
    for (const node of Object.values(screens)) {
      node?.classList.add("hidden");
    }
  };

  const showScreen = (next: Screen): void => {
    screen = next;
    hideAll();
    screens[next]?.classList.remove("hidden");
    refreshChrome();
  };

  const schedulePublish = (): void => {
    if (!signer) {
      syncStatus = "Saved locally. Sign in to publish progress as public Nostr events.";
      refreshChrome();
      return;
    }
    if (syncTimer !== null) {
      window.clearTimeout(syncTimer);
    }
    syncStatus = "Progress changed. Waiting to publish a single signed snapshot.";
    refreshChrome();
    syncTimer = window.setTimeout(() => {
      void syncNow();
    }, SYNC_DEBOUNCE_MS);
  };

  const syncNow = async (): Promise<void> => {
    if (!signer) {
      syncStatus = "Playing as a guest. Progress stays on this device.";
      refreshChrome();
      return;
    }
    if (relays.length === 0) {
      syncStatus = "No relays configured. Progress stays local until you add a relay.";
      refreshChrome();
      return;
    }
    syncStatus = "Syncing signed progress with relays…";
    refreshChrome();
    try {
      const pubkey = await signer.getPublicKey();
      const restored = await restoreProgress(relayClient, relays, pubkey);
      if (restored.progress) {
        progress = mergeProgress(progress, restored.progress);
        persistProgress();
      }
      const published = await publishProgress(relayClient, relays, signer, progress);
      if (published.published) {
        savePublishNoticeSeen();
        syncStatus = "Published public progress and standing events to relays.";
      } else {
        syncStatus = `Relay sync failed. Local progress is kept. ${published.errors[0] ?? restored.errors[0] ?? ""}`.trim();
      }
    } catch (error) {
      syncStatus = `Relay sync failed. Local progress is kept. ${error instanceof Error ? error.message : ""}`.trim();
    }
    refreshChrome();
    if (screen === "profile") {
      renderProfile();
    }
    if (screen === "levels") {
      renderLevels();
    }
  };

  const loadProfile = async (pubkey: string): Promise<void> => {
    profile = fallbackProfile(pubkey);
    refreshChrome();
    if (relays.length === 0) {
      return;
    }
    const profiles = await fetchProfiles(relayClient, relays, [pubkey]);
    profile = profiles.get(pubkey) ?? fallbackProfile(pubkey);
    refreshChrome();
    if (screen === "profile") {
      renderProfile();
    }
  };

  const attachSigner = async (next: EventSigner, saved: SavedSignerSession): Promise<void> => {
    signer = next;
    signerSession = saved;
    saveSignerSession(saved);
    relayClient.setAuthSigner(authWithSigner);
    await loadProfile(saved.pubkey);
    publishNotice = loadPublishNoticeSeen()
      ? ""
      : "Campaign progress and leaderboard standings are published as public Nostr events. Anyone can read them.";
    syncStatus = "Signed in. Restoring progress from relays…";
    refreshChrome();
    await syncNow();
    showProfile();
  };

  const renderLevels = (): void => {
    const totals = totalsFor(progress);
    screens.levels!.innerHTML = `
      <div class="hero">
        <p class="eyebrow">Bitcoin network campaign</p>
        <h2>Defend the ledger</h2>
        <p class="muted">Each watch covers one attack the Bitcoin network has faced or that researchers have studied. Read the briefing, then place defenses. A hint stays locked until you fail that level.</p>
        <p class="muted">Completed ${totals.levelsCompleted} / ${LEVELS.length} · score ${totals.score} · attempts ${totals.attempts}. Guest progress stays in this browser until you sign in with Nostr.</p>
      </div>
      <div class="level-grid">
        ${LEVELS.map((entry) => {
          const record = progress.levels[entry.id];
          const status = record?.completed
            ? `cleared · best ${record.best?.score ?? 0}`
            : record?.attempts
              ? `${record.attempts} attempt${record.attempts === 1 ? "" : "s"}`
              : entry.difficulty;
          return `
            <button type="button" class="level-card" data-brief="${entry.id}">
              <span class="level-index">Watch ${entry.index}</span>
              <strong>${entry.name}</strong>
              <span>${entry.briefing.attackName}</span>
              <em>${status}${hints.isEnabled(entry.id) ? " · hint unlocked" : ""}</em>
            </button>
          `;
        }).join("")}
      </div>
    `;
  };

  const showLevels = (): void => {
    session = null;
    level = null;
    hintOpen = false;
    previous = null;
    showScreen("levels");
    renderLevels();
  };

  const showBriefing = (levelId: string): void => {
    level = getLevel(levelId);
    session = null;
    hintOpen = false;
    showScreen("briefing");
    const briefing = level.briefing;
    screens.briefing!.innerHTML = `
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

  const renderSignIn = (): void => {
    screens.signin!.innerHTML = `
      <article class="briefing-card account-card">
        <p class="eyebrow">Nostr account</p>
        <h2>Sign in with your Nostr identity</h2>
        <p class="muted">The game never asks for an nsec private key. Use a browser signer or a remote bunker. You can keep playing as a guest.</p>
        <p class="notice">Signed progress, hint use, and leaderboard standings are published as <strong>public</strong> Nostr events. Relays and other people can read them.</p>
        ${signInError ? `<p class="bad">${escapeHtml(signInError)}</p>` : ""}
        <div class="account-actions">
          <button type="button" class="primary" data-action="nip07">${hasNip07() ? "Sign in with browser extension" : "Look for a NIP-07 signer"}</button>
          <p class="muted">${hasNip07() ? "A NIP-07 signer is available in this browser." : "No NIP-07 signer detected. Install a browser extension such as nos2x or Alby, then retry."}</p>
        </div>
        <label class="field">
          <span>NIP-46 remote signer</span>
          <input type="text" data-bunker-input placeholder="bunker://…" value="${escapeHtml(bunkerInput)}" autocomplete="off" />
        </label>
        <div class="briefing-actions">
          <button type="button" data-action="guest">Continue as guest</button>
          <button type="button" class="primary" data-action="nip46">Connect bunker</button>
        </div>
      </article>
    `;
  };

  const showSignIn = (): void => {
    signInError = "";
    showScreen("signin");
    renderSignIn();
  };

  const renderProfile = (): void => {
    const totals = totalsFor(progress);
    const npub = signerSession ? nip19.npubEncode(signerSession.pubkey) : "";
    screens.profile!.innerHTML = `
      <article class="briefing-card account-card">
        <p class="eyebrow">Signed-in player</p>
        <div class="profile-head">
          ${profile?.picture ? `<img class="avatar" src="${escapeHtml(profile.picture)}" alt="" />` : `<span class="avatar fallback">${escapeHtml((profile?.name ?? "N").slice(0, 1))}</span>`}
          <div>
            <h2>${escapeHtml(profile?.name ?? "Signed in")}</h2>
            ${profile?.nip05 ? `<p class="muted">${escapeHtml(profile.nip05)}</p>` : ""}
            <p class="mono">${escapeHtml(npub)}</p>
          </div>
        </div>
        ${profile?.about ? `<p>${escapeHtml(profile.about)}</p>` : ""}
        ${publishNotice ? `<p class="notice">${escapeHtml(publishNotice)}</p>` : `<p class="notice">Published campaign events are public. Signatures prove who wrote a result, not that the run was honest.</p>`}
        <dl class="stat-grid">
          <div><dt>Score</dt><dd>${totals.score}</dd></div>
          <div><dt>Cleared</dt><dd>${totals.levelsCompleted} / ${LEVELS.length}</dd></div>
          <div><dt>Attempts</dt><dd>${totals.attempts}</dd></div>
          <div><dt>Hints used</dt><dd>${totals.hintsUsed}</dd></div>
        </dl>
        <h3>Level progress</h3>
        <ul class="progress-list">
          ${LEVELS.map((entry) => {
            const record = progress.levels[entry.id];
            const detail = record
              ? `${record.completed ? "cleared" : "open"} · ${record.attempts} attempts · hint ${record.hintUnlocked ? (record.hintUsed ? "used" : "unlocked") : "locked"}${record.best ? ` · best ${record.best.score}` : ""}`
              : "not attempted";
            return `<li><strong>Watch ${entry.index}</strong> ${escapeHtml(entry.name)}<span>${escapeHtml(detail)}</span></li>`;
          }).join("")}
        </ul>
        <div class="briefing-actions">
          <button type="button" data-action="signout">Sign out</button>
          <button type="button" data-action="sync">Sync now</button>
          <button type="button" class="primary" data-action="levels">Campaign</button>
        </div>
      </article>
    `;
  };

  const showProfile = (): void => {
    if (!signerSession) {
      showSignIn();
      return;
    }
    showScreen("profile");
    renderProfile();
  };

  const renderLeaderboard = (): void => {
    screens.leaderboard!.innerHTML = `
      <article class="briefing-card account-card">
        <p class="eyebrow">Public standings</p>
        <h2>Leaderboard</h2>
        <p class="muted">Ranked by campaign score, then levels cleared. Score sums each cleared watch: 400 + 100×level + 50×ledger HP + credits + a small time bonus. Hint use is recorded and does not change rank.</p>
        <p class="notice">Only verifier-signed replay results count. Player-posted scores are ignored. Flagged runs stay off this board.</p>
        <p class="muted">${escapeHtml(leaderboardStatus)}</p>
        ${
          leaderboardRows.length === 0
            ? `<p>No verifier-signed results are on the configured relays yet.</p>`
            : `<ol class="leaderboard">
                ${leaderboardRows
                  .map(
                    (row) => `
                      <li>
                        <span class="rank">${row.rank}</span>
                        ${row.profile.picture ? `<img src="${escapeHtml(row.profile.picture)}" alt="" />` : `<span class="chip-fallback">${escapeHtml(row.profile.name.slice(0, 1))}</span>`}
                        <div>
                          <strong>${escapeHtml(row.profile.name)}</strong>
                          <span class="muted">${escapeHtml(nip19.npubEncode(row.pubkey))}</span>
                        </div>
                        <em>${row.standing.score} pts · ${row.standing.levelsCompleted} cleared · ${row.standing.hintsUsed} hints</em>
                      </li>
                    `,
                  )
                  .join("")}
              </ol>`
        }
        <div class="briefing-actions">
          <button type="button" data-action="refresh-board">Refresh</button>
          <button type="button" class="primary" data-action="levels">Campaign</button>
        </div>
      </article>
    `;
  };

  const showLeaderboard = async (): Promise<void> => {
    showScreen("leaderboard");
    const verifierPubkeys = configuredVerifierPubkeys();
    leaderboardStatus =
      relays.length === 0
        ? "No relays configured."
        : verifierPubkeys.length === 0
          ? "No verifier pubkey is configured. Ranked rows stay hidden."
          : "Reading verifier-signed results from relays…";
    renderLeaderboard();
    if (relays.length === 0 || verifierPubkeys.length === 0) {
      leaderboardRows = [];
      renderLeaderboard();
      return;
    }
    const loaded = await loadLeaderboard(relayClient, relays, verifierPubkeys);
    leaderboardRows = loaded.rows;
    leaderboardStatus =
      loaded.errors.length > 0
        ? `Loaded ${loaded.rows.length} players. Some relays failed: ${loaded.errors[0]}`
        : `Loaded ${loaded.rows.length} verified player${loaded.rows.length === 1 ? "" : "s"}.`;
    if (screen === "leaderboard") {
      renderLeaderboard();
    }
  };

  const renderRelays = (): void => {
    screens.relays!.innerHTML = `
      <article class="briefing-card account-card">
        <p class="eyebrow">Relay list</p>
        <h2>Configurable public relays</h2>
        <p class="muted">One wss URL per line. Leave the list empty to stay offline. Defaults are public relays; this game has no backend.</p>
        <label class="field">
          <span>Relays</span>
          <textarea data-relay-input rows="6">${escapeHtml(relays.join("\n"))}</textarea>
        </label>
        <div class="briefing-actions">
          <button type="button" data-action="reset-relays">Restore defaults</button>
          <button type="button" class="primary" data-action="save-relays">Save relays</button>
        </div>
      </article>
    `;
  };

  const showRelays = (): void => {
    showScreen("relays");
    renderRelays();
  };

  const recordInput = (input: RunInput): void => {
    runInputs.push(input);
    if (rankedRun) {
      void sendRankedInput(rankedRun, input).catch((error: unknown) => {
        rankedNote = `Verifier rejected a move. This run is unverified. ${error instanceof Error ? error.message : ""}`.trim();
        rankedRun = null;
      });
    }
  };

  const startLevel = async (levelId: string): Promise<void> => {
    const base = getLevel(levelId);
    rankedRun = null;
    runInputs = [];
    currentTick = 0;
    tickAccumulator = 0;
    rankedNote = "Unverified run. Ranked results need a signed-in player and a live verifier.";
    if (signer && signerSession) {
      const health = await probeVerifier();
      if (health?.ok) {
        try {
          rankedRun = await beginRankedRun(signer, levelId);
          rankedNote = "Ranked run. Moves are checked live and scored by replay.";
        } catch (error) {
          rankedNote = `Verifier unavailable. Playing unverified. ${error instanceof Error ? error.message : ""}`.trim();
        }
      }
    }
    level = rankedRun ? applySeed(base, rankedRun.seed) : base;
    session = new GameSession(level, CATALOGS, rankedRun?.seed ?? null);
    selectedDefenseId = level.allowedDefenseIds[0] ?? "pulse";
    selectedNodeId = null;
    hintOpen = false;
    hintUsedThisAttempt = false;
    attemptRecorded = false;
    previous = session.snapshot();
    fx.shots = [];
    fx.bursts = [];
    fx.coreFlash = 0;
    lastMessage = "Place defenses on full nodes, then start the wave.";
    showScreen("play");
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
        <button type="button" data-action="pause" ${snapshot.phase === "combat" && !rankedRun ? "" : "disabled"}>${snapshot.paused ? "Resume" : "Pause"}</button>
        <button type="button" data-action="brief">Briefing</button>
        <button type="button" data-action="retry">Retry</button>
        <button type="button" data-action="hint" ${hintEnabled ? "" : "disabled"}>${hintEnabled ? "Check hint" : "Hint locked"}</button>
      </div>
      ${hintText ? `<aside class="hint-panel"><strong>Hint</strong><p>${hintText}</p></aside>` : ""}
      <p class="message">${lastMessage}</p>
      <p class="muted">${escapeHtml(rankedNote)}</p>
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

  const recordFinishedAttempt = (outcome: "won" | "lost"): void => {
    if (!session || !level || attemptRecorded) {
      return;
    }
    const snapshot = session.snapshot();
    attemptRecorded = true;
    progress = recordAttempt(
      progress,
      {
        levelId: level.id,
        outcome,
        coreHp: snapshot.coreHp,
        coreMaxHp: snapshot.coreMaxHp,
        credits: snapshot.credits,
        elapsedMs: Math.round(snapshot.elapsed * 1000),
        hintUsed: hintUsedThisAttempt,
      },
      Math.floor(Date.now() / 1000),
    );
    persistProgress();
    if (outcome === "lost") {
      lastMessage = "Level failed. You can check the hint now, or retry without it.";
    }
    schedulePublish();
    if (rankedRun) {
      const finished = rankedRun;
      rankedRun = null;
      void finishRankedRun(finished, runInputs)
        .then((result) => {
          rankedNote = result.flagged
            ? `Run flagged and kept off the leaderboard. ${result.reason ?? ""}`.trim()
            : result.score
              ? `Verifier accepted the replay. Ranked score ${result.score}.`
              : "Verifier replay finished. This run did not clear the watch.";
          renderHud();
        })
        .catch((error: unknown) => {
          rankedNote = `Verifier finish failed. This run stays unverified. ${error instanceof Error ? error.message : ""}`.trim();
          renderHud();
        });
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
    tickAccumulator += dt;
    const before = session.snapshot().phase;
    while (tickAccumulator >= TICK_DT) {
      if (session.snapshot().phase === "combat") {
        session.tick(TICK_DT);
      }
      currentTick += 1;
      tickAccumulator -= TICK_DT;
    }
    const snapshot = session.snapshot();
    collectFx(snapshot, dt);
    const after = snapshot.phase;
    if (before !== "lost" && after === "lost") {
      recordFinishedAttempt("lost");
      renderHud();
    } else if (before !== after) {
      if (after === "won") {
        lastMessage = "Watch clear. The ledger held.";
        recordFinishedAttempt("won");
      } else if (after === "prep") {
        lastMessage = "Wave clear. Place more defenses or start the next wave.";
      }
      renderHud();
    } else if (hudKey(snapshot, hintOpen) !== hudStamp) {
      renderHud();
    }
    drawGame(ctx, level, snapshot, CATALOGS, selectedNodeId, fx);
  };

  const signInNip07 = async (): Promise<void> => {
    signInError = "";
    try {
      if (!hasNip07()) {
        throw new Error("No NIP-07 signer found. Install a browser extension, or use a NIP-46 bunker URI.");
      }
      const next = createNip07Signer();
      const pubkey = await next.getPublicKey();
      await attachSigner(next, nip07Session(pubkey));
    } catch (error) {
      signInError = error instanceof Error ? error.message : "NIP-07 sign-in failed";
      renderSignIn();
    }
  };

  const signInNip46 = async (): Promise<void> => {
    const input = root.querySelector<HTMLInputElement>("[data-bunker-input]");
    bunkerInput = input?.value.trim() ?? bunkerInput;
    signInError = "";
    try {
      const connected = await connectBunker(bunkerInput);
      await attachSigner(connected.signer, sessionFromBunker(connected.session));
    } catch (error) {
      signInError = error instanceof Error ? error.message : "Bunker connection failed";
      renderSignIn();
    }
  };

  const signOut = async (): Promise<void> => {
    if (signer) {
      await signer.close();
    }
    signer = null;
    signerSession = null;
    profile = null;
    saveSignerSession(null);
    relayClient.setAuthSigner(null);
    syncStatus = "Signed out. Local progress stays on this device.";
    showLevels();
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
    if (action === "account") {
      if (signerSession) {
        showProfile();
      } else {
        showSignIn();
      }
      return;
    }
    if (action === "leaderboard") {
      void showLeaderboard();
      return;
    }
    if (action === "relays") {
      showRelays();
      return;
    }
    if (action === "guest") {
      showLevels();
      return;
    }
    if (action === "nip07") {
      void signInNip07();
      return;
    }
    if (action === "nip46") {
      void signInNip46();
      return;
    }
    if (action === "signout") {
      void signOut();
      return;
    }
    if (action === "sync") {
      void syncNow();
      return;
    }
    if (action === "refresh-board") {
      void showLeaderboard();
      return;
    }
    if (action === "reset-relays") {
      relays = [...DEFAULT_RELAYS];
      saveRelays(relays);
      renderRelays();
      return;
    }
    if (action === "save-relays") {
      const input = root.querySelector<HTMLTextAreaElement>("[data-relay-input]");
      relays = parseRelayList(input?.value ?? "");
      saveRelays(relays);
      syncStatus = relays.length === 0 ? "Relay list cleared. The game stays offline." : `Using ${relays.length} relay${relays.length === 1 ? "" : "s"}.`;
      refreshChrome();
      showLevels();
      return;
    }
    if (briefId) {
      showBriefing(briefId);
      return;
    }
    if (startId) {
      void startLevel(startId);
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
      if (result.ok) {
        recordInput({ tick: currentTick, type: "wave" });
      }
      lastMessage = result.ok ? "Wave started." : (result.reason ?? "Could not start wave");
      renderHud();
      return;
    }
    if (action === "pause") {
      if (rankedRun) {
        lastMessage = "Ranked runs cannot pause.";
        renderHud();
        return;
      }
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
        if (hintOpen) {
          hintUsedThisAttempt = true;
          recordInput({ tick: currentTick, type: "hint" });
          progress = recordHintUsed(progress, level.id, Math.floor(Date.now() / 1000));
          persistProgress();
          schedulePublish();
        }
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
    if (result.ok) {
      recordInput({ tick: currentTick, type: "place", nodeId, defenseId: selectedDefenseId });
    }
    lastMessage = result.ok
      ? `Placed ${CATALOGS.defenses[selectedDefenseId]?.name ?? "defense"}.`
      : (result.reason ?? "Could not place defense");
    renderHud();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !screens.briefing!.classList.contains("hidden") && level) {
      void startLevel(level.id);
      return;
    }
    if (!session || !level) {
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      const started = session.startWave();
      if (started.ok) {
        recordInput({ tick: currentTick, type: "wave" });
      }
      renderHud();
    }
    if (event.key === "p" || event.key === "P") {
      if (!rankedRun) {
        session.setPaused(!session.snapshot().paused);
        renderHud();
      }
    }
    if (event.key === "h" || event.key === "H") {
      if (hints.isEnabled(level.id)) {
        hintOpen = !hintOpen;
        if (hintOpen) {
          hintUsedThisAttempt = true;
          recordInput({ tick: currentTick, type: "hint" });
          progress = recordHintUsed(progress, level.id, Math.floor(Date.now() / 1000));
          persistProgress();
          schedulePublish();
        }
        renderHud();
      }
    }
  });

  const restoreSession = async (): Promise<void> => {
    if (!signerSession) {
      return;
    }
    try {
      if (signerSession.method === "nip07") {
        if (!hasNip07()) {
          syncStatus = "Saved NIP-07 session found, but no browser signer is available.";
          refreshChrome();
          return;
        }
        const next = createNip07Signer();
        const pubkey = await next.getPublicKey();
        if (pubkey !== signerSession.pubkey) {
          saveSignerSession(null);
          signerSession = null;
          return;
        }
        signer = next;
      } else if (signerSession.bunker) {
        signer = await restoreBunker(signerSession.bunker);
      }
      if (!signer) {
        return;
      }
      relayClient.setAuthSigner(authWithSigner);
      await loadProfile(signerSession.pubkey);
      syncStatus = "Restored Nostr session. Syncing progress…";
      refreshChrome();
      await syncNow();
    } catch (error) {
      syncStatus = `Could not restore the signer. ${error instanceof Error ? error.message : ""}`.trim();
      refreshChrome();
    }
  };

  persistProgress();
  refreshChrome();
  showLevels();
  requestAnimationFrame(loop);
  void restoreSession();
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
