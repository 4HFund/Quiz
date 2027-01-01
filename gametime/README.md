# Foundery GameTime

An interactive extension to the existing Foundery Sunday Showdown Worker. It is designed for the new /gametime route on the existing Worker, with a separate named GAME Durable Object instance (`foundery-gametime-2027`) and the existing HOST_KEY secret. The original quiz, assets, League, and Sunday Showdown room are not modified.

## Using it
- Host: /gametime?host=1 — enter the existing host key, select categories and edit questions/lineup. Upload approved Foundery and leadership photos before using photo questions officially. The starter clues are intended for rehearsal.
- Open the lobby, then open the sanctuary display in a separate tab/window. Players scan the on-screen room QR code and select a safe nickname and car color.
- Start the show. The server controls all question deadlines and scores. Race boosts are rate-limited server-side.
- Move the sanctuary display to the OBS/ProPresenter display/capture. At the end cue the existing five-minute countdown. GameTime ends by ten minutes after the start; a shorter lineup holds the winner screen.
- Export the session scoreboard as CSV. GameTime scores are separate from the existing Challenge League and old Showdown archive.

GameTime polls the shared room every ~0.85–1.5 seconds, supports up to 120 players per room, and uses a single active GameTime room. This is a first release; load-test the production room before a full congregation plays. Player photos are served only in their active round; visual blur works on the client (not anti-cheat-proof).

## Backend integration
The new module in gametime-worker.js is an additive extension; it expects the original Worker's `authorized(req, env)` helper. In the original Worker default fetch, before the asset branch, handle /gametime by returning gametime.html as HTML and route /api/gametime/* to the named instance `env.GAME.get(env.GAME.idFromName("foundery-gametime-2027")).fetch(req)`. At the top of the original Game.fetch (not League.fetch), delegate when pathname starts /api/gametime/ to `gtFetch(req, this.ctx.storage, this.env)`. Preserve the original exports, all existing bindings, and assets on deployment. Never publish the host key. Keep a prior working version and verify the original quiz and League before promoting a candidate.

## Tests
Run `node test.mjs` for the local mocked Durable Object integration. It checks auth, joining, duplicate nicknames, hidden correct answers and scores, lockout, timed reveal, race boost throttling and completion. The browser-test.cjs requires a working Chromium and Playwright installation; it tests independent host, player and display contexts.

## The Sunday Journey
- Full host, player, and sanctuary views now use an original illustrated journey map. The public room state includes an ordered list of game **formats**, not photo bytes or unrevealed answers.
- Use `/gametime?preview=journey` for a sample-only, non-ranked route preview. The live room uses real players, server timing, and the selected round order. The Speedway's perspective road reflects server-confirmed progress.
- The official 2027 logo is embedded as an optimized copy of the supplied church artwork. The three actual Foundery photo presets are deployment-only: the authenticated Cloudflare Worker defines `GT_PRESET_PHOTOS` with keys `where-clothing`, `picture-mission`, and `leader-dave`. Keep their bytes out of public GitHub and the public demo. On a new room, the backend resolves the preset key into the existing room-scoped photo store; photos are served only during their corresponding round. When deploying without private presets, remove or replace those preset photos in the host editor.
