# Foundery Bible Challenge

A reusable pre-service Bible trivia countdown for The Foundery Church.

## Run the countdown

Open `index.html` in a modern browser or serve this repository through GitHub Pages. Choose a question pack and duration, optionally select a local audio file, and press **Start countdown**. Capture the browser window in OBS or send the fullscreen view to a sanctuary display.

- Four packs, 80 questions, with Scripture references.
- 3-, 5-, 7-, and 10-minute countdowns.
- Space: pause/resume; N: skip to next question; F: fullscreen; Escape: leave fullscreen.
- Import or export custom question packs as text, one question per line: `Question | A | B | C | D | CorrectLetter | Scripture`. Custom packs and settings are saved on the local browser.
- Audio is optional and loaded from a local file only; it is not uploaded.

## GitHub Pages

In repository Settings → Pages, select Deploy from a branch, then `main` and `/(root)`. This application uses relative paths and requires no build step.

## Planned live multiplayer

The current version runs a local countdown. Live phones and a leaderboard require a shared backend. The planned upgrade uses a separate Firebase project with anonymous player IDs, room codes, nickname moderation, synchronized question deadlines, one answer per player per question, trusted scoring, and an on-screen leaderboard. Player scores are not yet synchronized and no Firebase project or credentials are included.
