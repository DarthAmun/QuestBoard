# QuestBoard v1

A read-only quest notice board for your TTRPG campaign, published via GitHub Pages.  
No backend, no hosting costs — just a JSON file and a commit.

## How to publish a new quest export

1. In **DM's Tome**, export your quests (`Export → Quests → JSON`).
2. Replace `quests.json` in this repo with the exported file — **keep the filename exactly `quests.json`**.
3. Commit and push. GitHub Pages will serve the updated board within a minute.

```bash
cp ~/Downloads/dmstome-quests-*.json quests.json
git add quests.json
git commit -m "chore: update quest board"
git push
```

That's it. Players visit the URL and see the latest quests.

## GitHub Pages setup (first time)

1. Push this folder as a GitHub repository.
2. Go to **Settings → Pages**.
3. Set Source to **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Save. Your board will be live at `https://<you>.github.io/<repo>/`.

## File structure

```
questboard/
├── index.html          # App shell + theme tokens
├── app.jsx             # React app (Babel standalone, no build step)
├── tweaks-panel.jsx    # Floating tweaks panel component
├── styles.css          # All styles + CSS custom properties
├── quests.json         # ← replace this to update the board
└── manifest.webmanifest
```

## Theming

The Tweaks panel (⚙ bottom-right in the live app) lets you switch between three themes:

| Theme    | Atmosphere                        |
|----------|-----------------------------------|
| Parchment | Warm wood board, cream paper (default) |
| Midnight  | Deep indigo night sky             |
| Arcane    | Dark green felt, candlelight paper |

Theme preference is not persisted (it's a read-only public board), but you can change the default in `app.jsx` → `TWEAK_DEFAULTS.theme`.

## Quest schema (DM's Tome export)

```jsonc
{
  "version": 1,
  "type": "quest",
  "campaignId": 2,
  "exportedAt": "2026-05-13T18:02:11.861Z",
  "entries": [
    {
      "id": 95,
      "name": "Quest name",
      "content": "Description with {{npc: Name}}, {{location: Place}}, {{faction: Group}} tags",
      "attributes": {
        "status": "active",      // active | dormant | completed
        "questGiver": "NPC name", // optional
        "reward": "Gold + glory"  // optional
      },
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

Entity tags (`{{npc:}}`, `{{location:}}`, `{{faction:}}`) are rendered as colour-coded inline badges on the board.
