# The Foundery — Before Worship

A reusable, ten-minute pre-service show for The Foundery Church. The main page starts at **15:00 until service** and stops at **05:00**, ready for the media team to play its existing five-minute countdown video.

## Run the pre-show

1. Open the site in a modern browser and choose a trivia pack.
2. Edit the announcements and save. Five announcement slots per show are available; additional announcements rotate when randomization is enabled. With fewer than five announcements, the existing announcements repeat; an empty list uses connection prompts.
3. Optionally select a local audio file for the background.
4. Select **Start 10-minute pre-show**. Move the fullscreen browser window to the sanctuary display or capture it in OBS.
5. At **05:00**, cue the existing countdown video in ProPresenter. The app stops and holds its welcome slide; it does not start the separate video automatically.

## Programming

- 10 trivia questions with automatic Scripture answer reveals (16 seconds question, 6 seconds reveal).
- 5 Bible facts, 5 Scripture graphics (KJV excerpts), 5 announcements, and 5 interactive congregation prompts, plus the opening and handoff.
- A full run is 600 seconds. The source includes 80 trivia questions, 15 facts, 15 verse graphics, and 7 connection prompts.
- Announcements support an optional HTTPS photo URL. No photo is uploaded to the repository.
- Announcement edits, settings and custom trivia question packs are browser-local. Export and import announcement or question packs to move them between computers.
- Optional music is loaded from the operator's local file, played only in that browser, and faded during the last 10 seconds.

## Operator controls

Space: pause/resume; N: skip ahead (advances the show clock); F: fullscreen; Escape: leave fullscreen. Move the pointer for on-air controls.

## Original trivia-only mode

Use the **Trivia-only mode** link to open `trivia.html`. The original countdown supports 3, 5, 7 and 10 minutes with 4 question packs; it is separate from the 15:00→05:00 pre-show.

## GitHub Pages

Deploy from branch `main` and `/(root)` in repository Settings → Pages. No build step is needed.

## Future live multiplayer

Phone participation and live leaderboards are not implemented yet. A separate Firebase project is planned for anonymous player identities, session codes, moderated nicknames, timed answers and trusted scoring.
