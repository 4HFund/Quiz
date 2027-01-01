# Foundery Sunday Showdown — multiplayer pilot

A new companion to the original Before Worship pre-show. Existing GitHub Pages show is unchanged, including its announcement graphics, music and separate 5-minute countdown. The live game is a dedicated Cloudflare Worker with a SQLite-backed Durable Object and same-origin static assets.

## Features
- 102 handcrafted questions across nine categories: faith, science, sports, West Virginia, around the world, family fun, brain teasers, emoji decode, and quick math.
- 10 questions in each session, at least one from every category, randomized answers, least recently used questions preferred as the bank rotates.
- Join by room code, no account or personal data entry. Players receive generated aliases; scores are server calculated and answers are locked once per question. Points for correct answers, a modest speed bonus, streak bonus, and double-point final.
- 10-minute clock: 60s lobby + ten 35s questions + ten 10s reveals + two 30s connection/leaderboard breaks + 30s podium. The host gets a 3s start lead-in, and the display ends at 5:00 to service (cue the separate countdown video manually).
- A weekly top-ten board and up to 52 official game archives. Rehearsals do not update archives or the question rotation. Official play is allowed only once per local calendar day; use it on Sundays. No personal names, email, photos, payments, prizes, or chat. Browser-local per-room token permits refresh; no cross-week player tracking.
- Up to 250 entrants per room; test Wi-Fi and polling capacity before a congregation-wide rollout. All input and answers validated, no correct answers in the live question API, score only displayed after reveal. The bank lives in the public repository, so this is an honor-system casual game, not a competition with material prizes.

## Deploy separately (no DNS changes needed)
Use Node LTS, Cloudflare Wrangler, and the church-approved Cloudflare account. From live-showdown:
```sh
npx wrangler login
npx wrangler deploy
npx wrangler secret put HOST_KEY
```
Generate a strong random host key (minimum 16 characters, 24+ recommended); securely share only with authorized media team members. Never commit or put it in a URL. Before public rollout, confirm the Worker URL, set up a private rehearsal, and optionally add a short church-domain or a locally rendered QR code for the permanent player URL. Do not replace the original show or public homepage until tested.

## Sunday workflow
1. At the booth, open the Worker URL with ?host=1, enter the host key and open an official room.
2. Display the room-specific QR code on the sanctuary screen; congregants scan it with their phone camera and tap Play now. The room code is already filled.
3. Start at approximately 10:14:57 for the three-second sync lead-in; actual display runs 10:15–10:25 if service is 10:30. Cue existing five-minute countdown at 10:25.
4. Rehearsal mode is available beforehand. Use a host laptop and separate phones; verify wrong and correct answers, duplicate prevention, disconnect/rejoin, reveal, scoreboard, timer, and archive persistence across new room creation.
5. Stop clears the active room; do not use it on an unfinished official game unless abandoning it. Finished official games are archived on subsequent poll. Weekly champions are stored as generated aliases.

## Next integration
Add an optional large screen announcement playlist during intermissions using the existing local graphics tools; the pilot does not yet transfer those graphics. Add the official player URL as a permanent QR slide after verification. Expand question packs monthly and introduce occasional family team rounds and local church history (verified facts only). Keep the main pre-show intact as a fallback when Wi-Fi is unavailable.

## Test
```sh
node --test test.mjs
```
Tests cover scheduling, question selection, score calculations, room lifecycle, host validation and QR creation. Local multi-device and deployed end-to-end tests are required before publishing.


## Challenge League (all week)

Visit `/league.html`. Daily Five: same five questions for everyone, one scored attempt per day, 100 points per correct answer, rankings reset every Monday Eastern time. Anonymous nickname and private token persist on the same browser for the week. Friendly head-to-head: create and share a match link, two people play the same questions on their own time; duels do not change daily standings. No personal identifiers, chat, money or prizes. Weekly data removed after eight weeks. Previous week's standings are available. New question sets rotate among 140 additional questions across seven categories; four weeks before repeats. Test with `node --test test.mjs league.test.mjs`.
