# The Little Things

Claymation 3D browser adventure, by Witherbloom Studios: Pip, a small clay helper, in the miniature village of Buttonville, which is starting to forget things. Plain JavaScript and three.js r160, no build step. Live on GitHub Pages from `main`, so a push is a release.

## Rules

- Charming first, then unsettling and emotional. Never generic horror: no gore, no cheap jump scares.
- Everything looks handmade: fingerprints, lumps, poses that change 12 times a second. No smooth, plastic or glossy shapes.
- Original story, models, music and writing, all made in code. The only outside parts are three.js and the two fonts.
- Must work with keyboard, touch and controller, including Edge on Xbox (`?xbox` on the address previews it).
- Spoilers in the README stay inside the folded section.

## Where things are

Scripts load in order from `index.html`. Everything hangs off the global `TLT`, called `T` inside each file. Each file's first line says what it does. The README has the folder table; this is the quick version:

| To change | Look in |
|---|---|
| Objectives, errands, memories, clues | `src/quests/quests.js` (`ST` is the story order) |
| What residents say | `src/story/residents.js` |
| Chapter scenes; the three endings | `src/story/chapters.js`; `src/story/endings.js` |
| A place | `src/world/areas/`. `house.js` also holds nursery, study, closet and passage; `workshop.js` holds hidden; `garden.js` holds corner |
| Scenery pieces and the color palette | `src/world/props.js` (`T.props`, `T.pal`) |
| Characters' looks; how they move | `src/characters/cast.js`; `src/characters/character.js` |
| Things Pip carries | `src/inventory/items.js` (`T.items`) |
| Clay surface; lighting moods and camera | `src/core/clay.js`; `src/core/gfx.js` |
| Menus, speech, journal | `src/ui/ui.js`, `styles/style.css` |
| Controls; full screen and Xbox | `src/player/input.js`; `src/player/screen.js` |
| Main loop, moving between places | `src/game.js` |

`T.S` is the story so far: `ch` chapter, `step` current objective, `f` flags, `inv` satchel, `side` errands, `mem` memories. Check progress with `Q.at`, `Q.after`, `Q.from` and `Q.before`.

## Adding things

- Place: a file in `src/world/areas/` defining `T.areas.name` with `build(A)`, plus a script tag in `index.html`.
- Object: an entry in `T.items`.
- Objective: a line in `ST`, in the right spot, because its order is the story order.

## Easy to break

- **Saves** are three slots in localStorage under `the-little-things.v1.`. Never rename the key or an existing `ST` step id: a saved game stores the step it is on. New fields need a default in `SV.fresh`.
- The square is rebuilt on every visit from how much is still remembered, so a change there has to be right in every chapter.
- On Xbox, B can leave the page. Keep `screen.js` handling it.

## Finding your way

- Lines here are very long. Find things with `grep -n PATTERN FILE | cut -c1-200`, then read only the few lines you need. Never print a whole source file.
- Never open `three.min.js`.
- Edit in place with small replacements. Do not rewrite or reformat a file to change part of it.
- Test once, at the end, on only what changed.
