const home = document.querySelector("#home");
const settings = document.querySelector("#settings");
const playersScreen = document.querySelector("#players");
const play = document.querySelector("#play");
const openSettings = document.querySelector("#open-settings");
const openPlayers = document.querySelector("#open-players");
const scoreboardState = document.querySelector("#scoreboard-state");
const languageInputs = [...settings.querySelectorAll("input")];
const settingsStatus = document.querySelector("#settings-status");
const scoreboardEnabled = document.querySelector("#scoreboard-enabled");
const playerList = document.querySelector("#player-list");
const addPlayer = document.querySelector("#add-player");
const newPlayer = document.querySelector("#new-player");
const playersStatus = document.querySelector("#players-status");
const roundLength = document.querySelector("#round-length");
const roundLengthValue = document.querySelector("#round-length-value");
const draw = document.querySelector("#draw");
const ready = document.querySelector("#ready");
const blank = document.querySelector("#blank");
const prompt = document.querySelector("#prompt");
const outgoingCard = document.querySelector("#outgoing-card");
const ring = document.querySelector("#ring");
const complete = document.querySelector("#complete");
const completeTitle = document.querySelector("#complete-title");
const finalRanking = document.querySelector("#final-ranking");
const previous = document.querySelector("#previous");
const openScoreboard = document.querySelector("#open-scoreboard");
const scoreboard = document.querySelector("#scoreboard");
const ranking = document.querySelector("#ranking");
const storageKey = "grab-the-mic-languages";
const scoreboardKey = "grab-the-mic-scoreboard";
const maxPlayers = 10;
const minRoundCards = 10;
const maxRoundCards = 50;
const defaultRoundCards = 25;
const holdDelay = 400;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let deck = [];
// Cards revealed this round, oldest first: { card, winner? }.
let shown = [];
let finished = false;
let returnFocus;
let cardFlight;
let wakeLock;
let hold;
let lastPointerTap = -Infinity;
let scoreState = { enabled: false, roundCards: defaultRoundCards, players: [] };

async function keepAwake() {
  if (!("wakeLock" in navigator) || wakeLock || play.hidden) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => { wakeLock = undefined; });
    if (play.hidden) releaseWakeLock();
  } catch {
    // Denied (e.g. battery saver); the game still works without it.
  }
}

function releaseWakeLock() {
  wakeLock?.release();
  wakeLock = undefined;
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") keepAwake();
});

function show(screen, focus) {
  for (const section of [home, settings, playersScreen, play]) {
    section.hidden = section !== screen;
  }
  focus.focus();
}

function selectedLanguages() {
  return languageInputs.filter((input) => input.checked).map((input) => input.value);
}

try {
  const saved = localStorage.getItem(storageKey);
  if (["en", "de", "en,de"].includes(saved)) {
    for (const input of languageInputs) {
      input.checked = saved.split(",").includes(input.value);
    }
  }
} catch (error) {
  if (error.name !== "SecurityError") throw error;
  settingsStatus.textContent = "This browser cannot save your settings.";
}

for (const input of languageInputs) {
  input.addEventListener("change", () => {
    const languages = selectedLanguages();
    if (languages.length === 0) {
      input.checked = true;
      settingsStatus.textContent = "Keep at least one card language on.";
      return;
    }

    try {
      localStorage.setItem(storageKey, languages.join(","));
      settingsStatus.textContent = "";
    } catch (error) {
      if (!["SecurityError", "QuotaExceededError"].includes(error.name)) throw error;
      settingsStatus.textContent = "Language choices apply until you close or reload this page.";
    }
  });
}

// Scoreboard players

try {
  const saved = JSON.parse(localStorage.getItem(scoreboardKey));
  if (saved && Array.isArray(saved.players)) {
    const roundCards = Math.round(Number(saved.roundCards));
    scoreState = {
      enabled: saved.enabled === true,
      roundCards: roundCards >= minRoundCards && roundCards <= maxRoundCards ? roundCards : defaultRoundCards,
      players: saved.players
        .filter((p) => typeof p?.id === "string" && typeof p.name === "string" && p.name.trim())
        .slice(0, maxPlayers)
        .map((p) => ({ id: p.id, name: p.name.trim().slice(0, 16), score: Math.max(0, Math.floor(Number(p.score)) || 0) })),
    };
  }
} catch (error) {
  if (!["SecurityError", "SyntaxError"].includes(error.name)) throw error;
}

function saveScoreboard() {
  try {
    localStorage.setItem(scoreboardKey, JSON.stringify(scoreState));
  } catch (error) {
    if (!["SecurityError", "QuotaExceededError"].includes(error.name)) throw error;
    playersStatus.textContent = "Players and scores apply until you close or reload this page.";
  }
}

function scoreboardActive() {
  return scoreState.enabled && scoreState.players.length > 0;
}

function findPlayer(id) {
  return scoreState.players.find((player) => player.id === id);
}

function nameTaken(name, except) {
  const key = name.toLocaleLowerCase();
  return scoreState.players.some((p) => p !== except && p.name.toLocaleLowerCase() === key);
}

function renderPlayers() {
  scoreboardEnabled.checked = scoreState.enabled;
  scoreboardState.hidden = !scoreState.enabled;
  roundLength.value = scoreState.roundCards;
  roundLengthValue.textContent = scoreState.roundCards;
  playerList.replaceChildren(...scoreState.players.map((player) => {
    const item = document.createElement("li");
    const name = document.createElement("input");
    name.type = "text";
    name.maxLength = 16;
    name.value = player.name;
    name.setAttribute("aria-label", `Name of ${player.name}`);
    name.addEventListener("change", () => {
      const value = name.value.trim();
      if (!value || nameTaken(value, player)) {
        playersStatus.textContent = value ? `${value} is already playing.` : "A player needs a name.";
        name.value = player.name;
        return;
      }
      player.name = value;
      playersStatus.textContent = "";
      saveScoreboard();
      renderPlayers();
    });

    const score = document.createElement("span");
    score.className = "player-score";
    score.textContent = `${player.score} pt`;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-player";
    remove.textContent = "✕";
    remove.setAttribute("aria-label", `Delete ${player.name}`);
    remove.addEventListener("click", () => {
      if (player.score > 0 && !confirm(`Delete ${player.name} and their ${player.score} points?`)) return;
      scoreState.players = scoreState.players.filter((p) => p !== player);
      playersStatus.textContent = `${player.name} deleted.`;
      saveScoreboard();
      renderPlayers();
      newPlayer.focus();
    });

    item.append(name, score, remove);
    return item;
  }));

  const full = scoreState.players.length >= maxPlayers;
  newPlayer.disabled = full;
  addPlayer.querySelector("button").disabled = full;
  newPlayer.placeholder = full ? `Maximum ${maxPlayers} players` : "Player name";
}

scoreboardEnabled.addEventListener("change", () => {
  scoreState.enabled = scoreboardEnabled.checked;
  playersStatus.textContent = scoreState.enabled && scoreState.players.length === 0
    ? "Add at least one player." : "";
  saveScoreboard();
  renderPlayers();
});

roundLength.addEventListener("input", () => {
  roundLengthValue.textContent = roundLength.value;
});

roundLength.addEventListener("change", () => {
  scoreState.roundCards = Number(roundLength.value);
  roundLengthValue.textContent = roundLength.value;
  saveScoreboard();
});

addPlayer.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = newPlayer.value.trim();
  if (!name || scoreState.players.length >= maxPlayers) return;
  if (nameTaken(name)) {
    playersStatus.textContent = `${name} is already playing.`;
    return;
  }
  scoreState.players.push({ id: crypto.randomUUID?.() ?? String(Date.now() + Math.random()), name, score: 0 });
  newPlayer.value = "";
  playersStatus.textContent = "";
  saveScoreboard();
  renderPlayers();
  if (!newPlayer.disabled) newPlayer.focus();
});

for (const button of document.querySelectorAll(".reset-scores")) {
  button.addEventListener("click", () => {
    if (!confirm("Reset all scores to 0?")) return;
    for (const player of scoreState.players) player.score = 0;
    saveScoreboard();
    renderPlayers();
    renderRanking(ranking);
    if (!finalRanking.hidden) renderRanking(finalRanking);
  });
}

function renderRanking(list) {
  const sorted = [...scoreState.players].sort((a, b) => b.score - a.score);
  list.replaceChildren(...sorted.map((player) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    const score = document.createElement("span");
    name.textContent = player.name;
    score.textContent = `${player.score} ${player.score === 1 ? "point" : "points"}`;
    item.append(name, score);
    return item;
  }));
}

openPlayers.addEventListener("click", () => {
  returnFocus = openPlayers;
  playersStatus.textContent = "";
  renderPlayers();
  show(playersScreen, scoreboardEnabled);
});

openScoreboard.addEventListener("click", () => {
  renderRanking(ranking);
  scoreboard.showModal();
});

document.querySelector("#close-scoreboard").addEventListener("click", () => scoreboard.close());
scoreboard.addEventListener("click", (event) => {
  if (event.target === scoreboard) scoreboard.close();
});

renderPlayers();

// Round

function render() {
  const top = shown.at(-1);
  const awarded = top?.winner !== undefined;
  ready.hidden = shown.length > 0;
  prompt.hidden = !top || awarded || finished;
  blank.hidden = !top || !awarded || finished;
  if (!prompt.hidden) {
    prompt.lang = top.card.lang;
    prompt.textContent = top.card.text;
  }
  previous.hidden = shown.length === 0;
  openScoreboard.hidden = !scoreboardActive();
  draw.hidden = finished && !cardFlight;
  complete.hidden = !draw.hidden;
  finalRanking.hidden = complete.hidden || !scoreboardActive();
  if (!finalRanking.hidden) renderRanking(finalRanking);
}

function startRound(button) {
  const cards = cardsByLevel[button.dataset.level];
  deck = selectedLanguages().flatMap((lang) =>
    cards[lang].map((text) => ({ text, lang }))
  );
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (scoreboardActive()) deck = deck.slice(-scoreState.roundCards);

  shown = [];
  finished = false;
  returnFocus = button;
  render();
  show(play, draw);
  keepAwake();
}

for (const button of home.querySelectorAll("[data-level]")) {
  button.addEventListener("click", () => startRound(button));
}

openSettings.addEventListener("click", () => {
  returnFocus = openSettings;
  show(settings, languageInputs[0]);
});

for (const button of document.querySelectorAll(".back-button")) {
  button.addEventListener("click", () => {
    cancelHold();
    clearCardFlight();
    releaseWakeLock();
    show(home, returnFocus);
  });
}

function showDeckComplete() {
  render();
  if (!complete.hidden) completeTitle.focus();
}

function revealNextCard() {
  const card = deck.pop();
  if (!card) {
    finished = true;
    showDeckComplete();
    return;
  }
  shown.push({ card });
  render();
}

// Each tap undoes one step: deck complete, a point, or a revealed card.
previous.addEventListener("click", () => {
  cancelHold();
  clearCardFlight();
  const top = shown.at(-1);
  if (finished) {
    finished = false;
  } else if (top.winner !== undefined) {
    const winner = findPlayer(top.winner);
    if (winner) winner.score = Math.max(0, winner.score - 1);
    delete top.winner;
    saveScoreboard();
  } else {
    deck.push(shown.pop());
  }
  render();
  if (previous.hidden) draw.focus();
});

function clearCardFlight() {
  cardFlight?.cancel();
  cardFlight = undefined;
  outgoingCard.hidden = true;
}

// Taps are handled on pointerup because some browsers drop the click after a long press.
// The click handler covers keyboard and screen-reader activation.
draw.addEventListener("click", () => {
  if (performance.now() - lastPointerTap < 600) return;
  nextCard();
});

function nextCard() {
  if (draw.hidden || (cardFlight && finished)) return;
  clearCardFlight();

  if (!prompt.hidden && !reducedMotion.matches) {
    outgoingCard.textContent = prompt.textContent;
    outgoingCard.hidden = false;
    const flight = outgoingCard.animate([
      { transform: "none" },
      { transform: "translate(calc(100vw + 100%), -25vh) rotate(18deg)" },
    ], { duration: 320, easing: "ease-in", fill: "forwards" });
    cardFlight = flight;
    flight.onfinish = () => {
      if (cardFlight !== flight) return;
      clearCardFlight();
      if (finished) showDeckComplete();
    };
  }

  revealNextCard();
}

// Scoreboard mode: hold the card, then drag it onto a player's name.

draw.addEventListener("contextmenu", (event) => {
  if (scoreboardActive()) event.preventDefault();
});

draw.addEventListener("pointerdown", (event) => {
  if (hold || !event.isPrimary || event.button !== 0) return;
  hold = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY };
  if (scoreboardActive() && !prompt.hidden && event.target === prompt) {
    hold.timer = setTimeout(startDrag, holdDelay);
  }
});

draw.addEventListener("pointermove", (event) => {
  if (!hold || event.pointerId !== hold.id) return;
  hold.x = event.clientX;
  hold.y = event.clientY;
  if (!hold.dragging) {
    if (Math.hypot(hold.x - hold.startX, hold.y - hold.startY) > 10) cancelHold();
    return;
  }
  moveCard();
});

draw.addEventListener("pointerup", (event) => {
  if (!hold || event.pointerId !== hold.id) return;
  lastPointerTap = performance.now();
  const target = hold.dragging ? targetPlayer() : undefined;
  const tapped = !hold.dragging;
  cancelHold();
  if (target) awardPoint(target.dataset.id);
  if (tapped) nextCard();
});

draw.addEventListener("pointercancel", (event) => {
  if (hold && event.pointerId === hold.id) cancelHold();
});

function startDrag() {
  hold.dragging = true;
  draw.setPointerCapture(hold.id);
  const rect = prompt.getBoundingClientRect();
  hold.centerX = rect.left + rect.width / 2;
  hold.centerY = rect.top + rect.height / 2;

  layoutRing(scoreState.players);
  draw.classList.add("dragging");
  prompt.classList.add("dragging");
  navigator.vibrate?.(30);
  moveCard();
}

function layoutRing(players) {
  const count = players.length;
  const width = draw.clientWidth;
  const height = draw.clientHeight;
  const step = (2 * Math.PI) / count;
  const gap = 8;
  const maxChip = 112;
  const minFont = 10;

  const chips = players.map((player) => {
    const chip = document.createElement("span");
    chip.className = "player-chip";
    chip.dataset.id = player.id;
    chip.textContent = player.name;
    chip.style.maxWidth = "none";
    return chip;
  });
  ring.replaceChildren(...chips);
  ring.hidden = false;

  const chipHeight = chips[0].offsetHeight;
  const radius = Math.max(60, Math.min(width / 2 - 52, height / 2 - chipHeight / 2 - gap));
  const spots = chips.map((chip, i) => {
    const angle = -Math.PI / 2 + step * i;
    const spot = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
    chip.style.left = `calc(50% + ${spot.x}px)`;
    chip.style.top = `calc(50% + ${spot.y}px)`;
    return spot;
  });

  // Start from each name's natural width, keep it on screen, then share the
  // horizontal room between neighbours that sit at about the same height.
  const widths = chips.map((chip, i) =>
    Math.min(Math.ceil(chip.getBoundingClientRect().width) + 1, maxChip, 2 * (width / 2 - gap - Math.abs(spots[i].x))));
  for (let pass = 0; pass < 3 && count > 2; pass++) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (Math.abs(spots[i].y - spots[j].y) >= chipHeight + gap) continue;
      const budget = 2 * (Math.abs(spots[i].x - spots[j].x) - gap);
      if (widths[i] + widths[j] <= budget) continue;
      const [small, large] = widths[i] <= widths[j] ? [i, j] : [j, i];
      widths[small] = Math.min(widths[small], budget / 2);
      widths[large] = budget - widths[small];
    }
  }

  chips.forEach((chip, i) => {
    chip.style.maxWidth = `${widths[i]}px`;
    for (let size = 15; size >= minFont && chip.scrollWidth > chip.clientWidth; size--) {
      chip.style.fontSize = `${size}px`;
    }
    if (chip.scrollWidth > chip.clientWidth) chip.classList.add("tight");
  });

  // Names that still don't fit may use a second line when that doesn't hit a neighbour.
  chips.forEach((chip, i) => {
    if (chip.scrollWidth <= chip.clientWidth) return;
    chip.classList.add("wrapped");
    const rect = chip.getBoundingClientRect();
    const hits = chips.some((other) => {
      if (other === chip) return false;
      const o = other.getBoundingClientRect();
      return rect.left < o.right + gap / 2 && o.left < rect.right + gap / 2
        && rect.top < o.bottom + gap / 2 && o.top < rect.bottom + gap / 2;
    });
    if (hits) chip.classList.remove("wrapped");
  });
}

function moveCard() {
  prompt.style.transform =
    `translate(${hold.x - hold.centerX}px, ${hold.y - hold.centerY}px) scale(.4)`;
  const target = targetPlayer();
  for (const chip of ring.children) chip.classList.toggle("target", chip === target);
}

function targetPlayer() {
  const slack = 16;
  return [...ring.children].find((chip) => {
    const r = chip.getBoundingClientRect();
    return hold.x >= r.left - slack && hold.x <= r.right + slack
      && hold.y >= r.top - slack && hold.y <= r.bottom + slack;
  });
}

function cancelHold() {
  if (!hold) return;
  clearTimeout(hold.timer);
  if (hold.dragging) {
    prompt.classList.remove("dragging");
    draw.classList.remove("dragging");
    prompt.style.transform = "";
    ring.hidden = true;
    ring.replaceChildren();
  }
  hold = undefined;
}

function awardPoint(id) {
  const player = findPlayer(id);
  const top = shown.at(-1);
  if (!player || !top) return;
  player.score += 1;
  top.winner = id;
  saveScoreboard();
  clearCardFlight();
  render();
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js");
}
