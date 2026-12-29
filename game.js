const home = document.querySelector("#home");
const settings = document.querySelector("#settings");
const play = document.querySelector("#play");
const openSettings = document.querySelector("#open-settings");
const languageInputs = [...settings.querySelectorAll("input")];
const settingsStatus = document.querySelector("#settings-status");
const draw = document.querySelector("#draw");
const ready = document.querySelector("#ready");
const prompt = document.querySelector("#prompt");
const outgoingCard = document.querySelector("#outgoing-card");
const complete = document.querySelector("#complete");
const storageKey = "grab-the-mic-languages";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let deck = [];
let returnFocus;
let hasCard = false;
let cardFlight;

function show(screen, focus) {
  for (const section of [home, settings, play]) {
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

function startRound(button) {
  const cards = cardsByLevel[button.dataset.level];
  deck = selectedLanguages().flatMap((lang) =>
    cards[lang].map((text) => ({ text, lang }))
  );
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  returnFocus = button;
  complete.hidden = true;
  draw.hidden = false;
  hasCard = false;
  ready.hidden = false;
  prompt.hidden = true;
  show(play, draw);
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
    clearCardFlight();
    show(home, returnFocus);
  });
}

function showDeckComplete() {
  draw.hidden = true;
  complete.hidden = false;
  complete.focus();
}

function revealNextCard() {
  ready.hidden = true;
  const card = deck.pop();
  hasCard = Boolean(card);
  prompt.hidden = !card;
  if (!card) {
    if (!cardFlight) showDeckComplete();
    return;
  }

  prompt.lang = card.lang;
  prompt.textContent = card.text;
}

function clearCardFlight() {
  cardFlight?.cancel();
  cardFlight = undefined;
  outgoingCard.hidden = true;
}

draw.addEventListener("click", () => {
  if (draw.hidden || (cardFlight && !hasCard)) return;
  clearCardFlight();

  if (hasCard && !reducedMotion.matches) {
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
      if (!hasCard) showDeckComplete();
    };
  }

  revealNextCard();
});
