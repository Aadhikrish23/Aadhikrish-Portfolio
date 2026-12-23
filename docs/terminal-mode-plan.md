# Terminal mode: plan

One portfolio, two looks. Formal stays the default; a toggle in the navbar opens a terminal.
Status: built into the client on 2026-12-23 (`/terminal`).

## Decisions proposed

| Topic | Proposal |
|---|---|
| Default | Formal. Terminal is opt-in. |
| Address | `/terminal` is its own route, so it can be shared. The navbar toggle goes there and back. |
| Look | Same ink/slate tokens and steel blue, Geist Mono. No matrix green, no fake CRT effects. |
| Content | Same API as the formal site. Editing in admin updates both. Nothing is written twice. |
| Loading | Lazy-loaded, so formal visitors download none of it. |
| Memory | Not remembered between visits: a returning recruiter should never land in a terminal. |
| Phones | Tappable command buttons under the window; typing still works. |
| Accessibility | Real text input and buttons, output announced politely, Esc returns to formal. |

## Commands in the mock

`help`, `whoami`, `about`, `experience`, `skills`, `projects`, `open <name|number>`, `blog`,
`contact`, `clear`, `exit`. Plus Tab completion and up/down history.

## As built

The approved mock went further than the table above: a robot guide (`Bit`) and a hero button switch
modes through a glyph-rain curtain, and the terminal is a retro computer with extra fun commands.

- `client/src/terminal/`: the page, commands, worm game and styles (lazy-loaded)
- `client/src/components/layout/Bit.tsx`, `ModeSwitchProvider.tsx`: guide and curtain
- To add a command, add one entry to `commands` in `client/src/terminal/commands.tsx`
