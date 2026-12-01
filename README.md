# FLOODED LA

**Outrun the flood. Beat the bell.**

![FLOODED LA banner](press/banner.png)

A kid in a yellow raincoat has four in-game minutes to get to school, and the storm drains have other plans. FLOODED LA is a chunky late-'90s pixel-art arcade runner set on one wild, rainy morning in Downtown Los Angeles. Weave around tents, carts and commuters, hop puddles, dodge bus spray, and sprint ahead of a flood that chases you all the way to the school steps.

Runs last about 90 seconds. It plays in any modern browser, on desktop or phone, with no account and no install.

## Play

Open `index.html` in a browser. That's the whole game: one self-contained file with no outside assets, fonts or servers. The art and the chiptune music are generated in code.

To put it online, see [Publish with GitHub Pages](#publish-with-github-pages) below.

## Controls

| Action | Keyboard | Phone |
| --- | --- | --- |
| Steer | Left / Right or A / D | Thumbstick |
| Hurry / ease off | Up / Down or W / S | Thumbstick up / down |
| Hop puddles and low debris | Space | HOP button |
| Sprint (uses stamina) | Shift | SPRINT button (hold) |
| Pause | P or Esc | PAUSE button |
| Mute | M | SOUND button |
| Retry | R | RETRY button |

## The route

1. **4th St**: leave the Casa Lucia apartments, learn one move at a time, then weave past tents along the fence as a storm drain bursts behind you.
2. **Broadway**: theater marquees, umbrella crowds, bus spray, a runaway tarp and a loose trash can.
3. **Hill St**: wait for the walk signal, then the water spills over the curb. Hop floating debris or take the raised plaza to let the surge pass.
4. **School Block**: the Big Splash (duck under the awning or take the planter line), one last rolling trash can, and a sprint up the steps.

The flood chases you through every block: walking loses ground, short sprints push it back, and bumps let it catch up. Get caught once and you stumble; get caught twice and you restart from the start of the block. The sock meter tracks Dry, Damp and Soaked, and your best run is saved in your browser.

## Publish with GitHub Pages

This repository includes a workflow that publishes the game automatically.

1. Push this repository to GitHub.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow from the **Actions** tab). The game will be live at `https://<your-username>.github.io/<repository-name>/`, and the press kit at `.../press/`.

## Project layout

```
index.html                 The game (single file)
press/                     Media kit page, trailer, logo, key art, banner, screenshots
tests/playtest.js          Automated playthrough on desktop and phone (Playwright)
.github/workflows/pages.yml  GitHub Pages deployment
```

## Testing

```
npm install
npx playwright install chromium
npm test
```

The test plays the full route with a bot using the keyboard and with touch on a phone-sized screen, checks finishing and restarting, and saves screenshots to `tests/shots/`.

## Press kit

Open `press/index.html` for the fact sheet, ready-to-paste descriptions, screenshots, the trailer and logo files. Keep the pixel art crisp: scale by whole numbers with nearest-neighbor, never smooth.
