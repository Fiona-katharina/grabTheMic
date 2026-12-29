# Grab the Mic

A one-phone singing prompt game built with HTML, CSS, and JavaScript. No build step, backend, or microphone permission is needed.

## Play

1. Choose Beginner (green), Advanced (amber), or Expert (pink-red). Each difficulty has 150 prompts: 75 English and 75 German.
2. When **Ready to sing?** lights up in neon, tap anywhere except **Back** to reveal the first card. On each later tap, the current card flies off-screen, uncovering the next card already underneath it. If your device is set to reduce motion, cards change instantly. The game shuffles the selected deck at the start of every round and shows **Deck complete!** on the tap after the last card.
3. Tap the return arrow (**↩**) in the bottom-left corner to bring back the card before the current one, for example after an accidental tap. From **Deck complete!** it brings back the last card. Tapping it on the first card returns to **Ready to sing?**.
4. Use **Back** to return to the difficulty menu. Use **Settings** to choose English, German, or both. The browser remembers your choice when it allows local storage.

While a round is open, the screen stays awake on browsers that support the Screen Wake Lock API, which includes Chrome on Android. Battery saver can block it.

## Scoreboard mode

Tap **Scoreboard mode** at the bottom of the start screen to turn the mode on and to add, rename, or delete up to 10 players. An **On** badge shows when it's active. Use the **Cards per round** slider to play between 10 and 50 cards per round. The default is 25. Without Scoreboard mode, a round uses the whole deck.

During a round, hold the card for a moment. It shrinks, and the players' names appear in a circle around it. Drag the card onto the player who sang the word and let go to give them a point. If you let go away from the names, the card snaps back and nobody scores. After a point, an empty card takes the old card's place, and tapping it reveals the next word. A normal tap still skips the card without a point.

Each tap of the return arrow undoes one step, including a point that was given. The chart button in the bottom-right corner opens the scoreboard, and **Deck complete!** shows the final ranking. Players and scores are saved on the phone until you tap **Reset scores**, which is on the players screen and in the scoreboard.

## Install on Android

Open the published game in Chrome, then open the **⋮** menu and choose **Add to Home screen** → **Install**. The installed app opens full screen and works offline after its first load.

When you change any app file, raise the version in `cacheName` in [sw.js](./sw.js), for example `grab-the-mic-v2`. Otherwise installed copies keep the old cached files.

## Preview and publish

Open [index.html](./index.html) in a browser to preview the game. Offline mode and installing need `http://localhost` or HTTPS, so for those run `python -m http.server` and open `http://localhost:8000`. To play on an Android phone from a link, publish the repository root with GitHub Pages: in the repository's **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**.
