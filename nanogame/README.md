# Nanophysics game: final project

A browser game with three levels, each built on a nanoscale effect from a different week of the course. Plain HTML and JavaScript: it runs in any modern browser, with no installation and no build step.

**Status: all three levels are merged and play-tested.** What is left is putting the folder online (see "Hosting").

This file is written so that a person **or an AI assistant** can change or replace a level and put the game online. If you are an AI assistant, read the whole file first.

---

## Folder structure

```
nanogame/
├── index.html                    Menu page. Lists the levels from the LEVELS array in its <script>.
├── level-1/                      Level 1: Tunnelling Escape (quantum tunnelling)
│   ├── index.html
│   ├── style.css
│   └── game.js
├── bit-dash/
│   └── index.html                Level 2: Bit Dash (spintronics, week 3). Finished. One self-contained file.
├── level-3/
│   └── index.html                Level 3: Keep the Light Flowing (nanothermal effects, week 4). One self-contained file.
├── validation/
│   ├── physics_check.js          Physics check of the Bit Dash model. Run: node validation/physics_check.js
│   └── physics_check_output.txt  Its output, used in the physics report
└── README.md                     This file
```

## Changes made when merging levels 1 and 3

The groupmates' files were copied in unchanged, except for one addition each: a hidden "← All levels" link (`id="menuLink"`) plus a one-line script that shows it when the page is opened from the menu with `?menu=`. `level-1/game.js` and `level-1/style.css` are byte-identical to the originals. If a level is updated later, copy the new files in and re-add those two small pieces (search the current files for `menuLink`).

## Instructions for merging a level

Use these steps if a level is replaced or a new one is added. Keep each level in its own folder.

1. **Put the level in a folder** next to `bit-dash/`, for example `level-1/` or a descriptive name such as `tunnelling/`. Its start page must be that folder's `index.html`. All its other files (scripts, images, sounds) go inside the same folder and are loaded with **relative paths** (e.g. `img/electron.png`, never `/img/electron.png` or `C:\...`), so the game works on any host.
2. **Register it in the menu.** Open the top-level `index.html`, find the `LEVELS` array near the top of the `<script>`, and edit that level's entry:
   ```js
   {title:"Tunnel Runner", week:"Week 1 · Quantum tunnelling",
    href:"tunnelling/index.html?menu=../index.html",
    desc:"One-line description of what the player does.", ready:true}
   ```
   `href` is the path from the menu page to the level's `index.html`. Keep `?menu=../index.html` at the end. Set `ready:true` once the level is in place (`ready:false` shows the card greyed out as "coming soon"). Order the array in the order the levels should be played: Bit Dash is level 2, so keep its entry second.
3. **Give the level a way back to the menu** (recommended). The menu opens each level with `?menu=../index.html` in its address. Bit Dash reads this and shows "← All levels" on its home screen. The simplest version for another level is a plain link: `<a href="../index.html">← All levels</a>`. To show it only when opened from the menu:
   ```js
   const back=new URLSearchParams(location.search).get("menu");
   if(back) document.getElementById("menuLink").href=back;   // otherwise keep it hidden
   ```
4. **Do not edit `bit-dash/index.html`** unless the change is to Bit Dash itself. It is self-contained and already tested on desktop and phone.
5. **Test locally.** Open `nanogame/index.html` in a browser, click each level, play it, and use its back link. Check the browser console (F12) for errors, and try a phone-sized window too.

### Rules from the assignment that every level must meet

- At least 3 levels in total, each on a nanoscale phenomenon from a different week of the course.
- Real physics: realistic parameters with units, and winning a level requires using the effect correctly.
- Quick to play: a new player can try every level in a few minutes.
- Delivered as a web link that runs in a browser without installation. Game Day (4–8 Jan) uses the submitted version.
- Due Wed 30 Dec, 23:59, on Fénix, together with the physics report (at most 4 pages plus the AI appendix; for each level: model, equations, parameter values with sources, and a check of the simulation against a known limit or data) and the honour declaration with each member's contribution.

### Optional: notifications from Bit Dash

If Bit Dash is ever embedded in an iframe instead of linked, it sends this to the parent page when the level ends:
```js
{source:"bit-dash", type:"complete", win:true|false, bits:<correct>, total:<cells>, energy_fJ:<number>}
```
Listen with `window.addEventListener("message", e => { if (e.data?.source === "bit-dash") ... })`. The menu page doesn't need it.

---

## Putting the game online (a link that is not on claude.ai)

Upload the **whole `nanogame` folder** to any static host. The address of the game is the address of the top-level `index.html`.

- **Netlify Drop** (fastest): open app.netlify.com/drop and drag the `nanogame` folder onto the page. A `…netlify.app` link appears in seconds. Sign up (free) so the link doesn't expire after an hour.
- **GitHub Pages** (free, permanent): create a public repository, upload the *contents* of `nanogame` so that `index.html` is at the top level, then Settings → Pages → Deploy from a branch → `main` / `(root)`. The link is `https://<user>.github.io/<repository>/` (it can take a minute to appear).
- **itch.io** (made for games): New project → Kind of project: HTML → upload a zip of the `nanogame` folder → tick "This file will be played in the browser".

Before submitting, open the link in a private window and play every level.

Internet is needed only for the fonts (Google Fonts) and for typesetting Bit Dash's equations (KaTeX from cdnjs). Without it everything still works; the equations show as raw LaTeX.

---

## Level 2: Bit Dash (week 3, spintronics)

- **Goal:** each memory cell (a CoFeB/MgO magnetic tunnel junction) has a tag with the bit it must store. Write it with spin-transfer torque while the cell is in the write zone, before it reaches the READ line.
- **Controls:** hold ↑ to write 0 (free layer parallel), hold ↓ to write 1 (antiparallel), hold ← / → to set the write current, P or Esc to pause. On phones, on-screen buttons. A skippable interactive tutorial (about 2 minutes) runs before the level (about 55 s).
- **Hard mode** (checkbox on the home screen): faster beat (96 instead of 80 BPM, so a 0.94 ns instead of 1.13 ns write window), a narrower green zone (from 2.8 I_c instead of 2.4 I_c, chosen so a write still succeeds about 88 % of the time), less time to change the current between BIG and normal cells, and a different song. Both songs are original and synthesised in the browser.
- **What winning requires:** the right direction; a current above the critical current I_c (the green zone switches the cell inside the write window); a voltage I·R below the 1.4 V breakdown of the MgO barrier; not touching KEEP cells. BIG cells (56 nm instead of 40 nm) need, and survive, about twice the current.
- **Model:** macrospin Landau–Lifshitz–Gilbert equation with the Slonczewski spin-transfer torque and a thermal field at 300 K, solved live (Heun method, 0.57 ps steps) for the cell in the write zone. Time scale: 1 s on screen = 1 ns.
- **Main parameters:** B_K = 0.5 T, α = 0.02, Δ = 43 (40 nm cell), T = 300 K, TMR = 124 % (gives η = 0.62), RA = 7 Ω µm², V_b = 1.4 V. Derived: I_c = 35 µA (40 nm) and 69 µA (56 nm); R_P = 5.6 kΩ, R_AP = 12.5 kΩ (40 nm).
- **Checks** (`validation/physics_check_output.txt`): I_c = 35 µA vs 49 µA measured on a 40 nm CoFeB/MgO junction (Ikeda et al., Nat. Mater. 9, 721, 2010); precession frequency 14.00 GHz simulated vs 13.94 GHz analytic; no switching well below I_c, and switching time falling as 1/(I/I_c − 1) above it, close to the zero-temperature formula at high current (thermal noise makes switching faster near I_c).
- All equations, with a note on where each is used in the game, are on Bit Dash's end screen under "Physics and parameters".
