# Level Up Barber Shop — mobile invitation

This is a static, single-page site. No server-side code, database, analytics, cookies, or external scripts are used. The optional first-visit intro flag is stored in localStorage. Names entered for the VIP pass stay in the browser and are drawn onto a local canvas. Calendar downloads and sharing happen only when the visitor requests them.

## Preview

Open `index.html` with the whole folder intact. The loading intro can be skipped. Tap the door to reveal the invitation. The portrait layout fills a phone screen and is centered on wider screens, with a maximum width of 430px. Adjust `--card-width` in `styles.css` to change that width.

To preview the event states, append one of these to the deployed URL or local file URL.

- `?preview=before` — countdown
- `?preview=live` — live banner and directions first
- `?preview=after` — thank-you banner and Booksy first

Use `node tools/test.js` to run the dependency-free logic checks.

The countdown uses four neon rings and a small animated scissors badge. The levels map unlocks once per
level while scrolling. Both respect reduced-motion preferences. The VIP pass
is rendered locally at 1080 × 1920. SMS is shown on touch phones.

The cut divider and pass artwork use paths. The pass logo is a vector trace
of the supplied logo. If the logo changes, run `node tools/trace-logo.cjs`
with ffmpeg installed to regenerate its canvas paths.

Booksy is a small footer link before and during the event. After the event it
becomes the primary action below the thank-you message. Edit `BOOKSY_URL` in
`main.js` to change the destination.

The January event is set to start at 2 PM and end at 6 PM New York time.
Update `EVENT_END` if the actual end time differs.

## Set the public URL before sharing

1. Replace `SITE_URL` at the top of `main.js` with the final public URL.
2. Replace the placeholder `https://your-invite-link.vercel.app` in the Open Graph and Twitter tags in `index.html` with that URL. The image URL must be absolute and publicly accessible.
3. Run `node tools/generate-assets.js https://YOUR-DOMAIN` to regenerate `assets/qr.png`. The included QR points to the placeholder URL until you do this. The generator supports URLs up to 53 UTF-8 bytes.
4. If you replace `assets/logo.png`, run `node tools/trace-logo.cjs` to refresh the canvas paths. On Windows, `powershell -ExecutionPolicy Bypass -File tools/generate-og.ps1` regenerates the 1200 × 630 share image.

The event times in `main.js` include the correct New York offset for January 16, 2027. If changing dates, update the offset to match New York on the new date and update the visible text and share image as well.

## Deploy to Vercel

Import this folder as a new project, select **Other** as the framework, leave the build command empty and use the project root as the output directory. Upload the files directly to Netlify as another option. No environment variables are required.

External links to Maps, Booksy, Instagram, WhatsApp and SMS open only when selected. The site itself makes no external requests.
