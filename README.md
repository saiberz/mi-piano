# 🎹 Mi Piano

A Spanish piano-learning site for a 6-year-old beginner. Static files only (`public/`), no build step.

- **Lessons**: Conoce tu piano → Do → Do-Re-Mi → Fa-Sol → La-Si-Do → Gran concierto
- **Games**: ¿Dónde está? (memorize the notes), Simón dice, guided songs, free play
- **No stickers needed**: notes are taught by black-key landmarks. Each note's name on the screen keys fades out as he masters it and comes back if he starts making mistakes.
- **Inputs**: tapping the screen keys always works. In ⚙️ Ajustes (hold the button 3 s) you can turn on the **microphone** (listens to the real piano) or a **USB-MIDI** keyboard (USB-OTG cable).
- In Ajustes, set the real keyboard's **lowest key** so the on-screen piano matches it.

## Run locally
```
npm run certs   # once: local CA + certificate for the LAN IP (mkcert)
npm start       # https://<mac-ip>:8443 for the tablet, http://localhost:8080 on the Mac
```
To set up the tablet, open `http://<mac-ip>:8080/` on it. That page downloads the CA certificate and lists the setup steps.

## Hosted
Any static host works (e.g. GitHub Pages serving `public/`): it has HTTPS, so the mic and MIDI work with no certificate setup.

## Tablet (Android + Family Link)
Family Link → Chrome → **Only allow approved sites** → add the site's URL. Then in Chrome: ⋮ → **Add to Home screen**.
