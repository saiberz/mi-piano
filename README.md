# 🎹 Mi Piano

A Spanish piano-learning site for a 6-year-old beginner. Static files only (`public/`), no build step.

- **Lessons**: Conoce tu piano → Do → Do-Re-Mi → Fa-Sol → La-Si-Do → Gran concierto
- **Songs**: each song has four steps: listen, learn it in parts, read it, and play it with hidden notes. The next key only glows when he is stuck. Finished songs come back for review after a few days.
- **Melodies**: each song in `public/js/lessons/data.js` names the published score it was compared with. Never add one from memory.
- **Playing together**: "A dúo" (the tablet adds chords and waits for him) and "Con ritmo" (a steady beat to follow). With only the microphone the tablet has to stay quiet, so these are best with the USB cable.
- **¡A tocar!**: one button for a short daily session: something to remember, something new and a game (`public/js/today.js`).
- **The hard part**: after a song, he can practise slowly the phrase he missed most, until it comes out right (3 rounds at most).
- **Fingers**: numbers appear on easy songs he already knows. They are never checked.
- **Su avance** (adults, in ⚙️ Ajustes): practice minutes, hard notes, and what he played next to what was expected. Kept only on the device.
- **Reading**: songs appear on a staff in color with note names. Names, then colors, fade for each note he reads well. "Lee y toca" gives him new short melodies to read.
- **Games**: El tambor (repeat a rhythm on any key, at his own speed), ¿Qué suena? (high or low, then which note), ¿Dónde está? (memorize the notes), Simón dice, guided songs, free play
- **No stickers needed**: notes are taught by black-key landmarks. Each note's name on the screen keys fades out as he masters it and comes back if he starts making mistakes.
- **Inputs**: tapping the screen keys always works. In ⚙️ Ajustes (hold the button 3 s) you can turn on the **microphone** (listens to the real piano) or a **USB-MIDI** keyboard (USB-OTG cable).
- **Probar el cable** (in Ajustes) checks the USB piano step by step and says what to try if something fails.
- **Copia de su progreso** (in Ajustes) saves his progress to a file and brings it back. Otherwise it lives only in the tablet's browser.
- In Ajustes, set the real keyboard's **lowest key** so the on-screen piano matches it.

## Checks
```
npm run check                  # everything below except mic-check; also runs before each deploy
node scripts/data-check.mjs    # songs, chords and lessons fit together
node scripts/ui-check.mjs      # opens every screen in Chrome and plays every activity to the end
node scripts/judge-check.mjs   # accidental key presses (two at once, doubled notes)
node scripts/mic-check.mjs     # note detection against recorded speech and synthetic piano (macOS)
```

## Run locally
```
npm run certs   # once: local CA + certificate for the LAN IP (mkcert)
npm start       # https://<mac-ip>:8443 for the tablet, http://localhost:8080 on the Mac
```
To set up the tablet, open `http://<mac-ip>:8080/` on it. That page downloads the CA certificate and lists the setup steps.

## Hosted
Any static host works (e.g. GitHub Pages serving `public/`): it has HTTPS, so the mic and MIDI work with no certificate setup.

Each deploy stamps a version (deploy number, date, commit). It shows in ⚙️ Ajustes; running locally it says `local`.

## Tablet (Android + Family Link)
Family Link → Chrome → **Only allow approved sites** → add the site's URL. Then in Chrome: ⋮ → **Add to Home screen**.
