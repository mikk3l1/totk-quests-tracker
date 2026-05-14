# TOTK Quest Tracker

Small static checklist for The Legend of Zelda: Tears of the Kingdom.

## What it does

- Tracks Main Quests, Side Quests, Side Adventures, and Shrine Quests.
- Saves completion state in browser local storage.
- Filters by quest type, region, and completion status.
- Searches by quest name, giver, location, or description.

## Run it

You can open `index.html` directly in your browser.

If you prefer to serve it locally, any static server works. Examples:

```powershell
Set-Location .
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Refresh the quest data

The quest list is generated from a public game data repository and written into `data/quests.json` and `data/quests.js`.

Run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\build-data.ps1
```

Current generated counts:

- Main Quest: 23
- Shrine Quest: 31
- Side Adventure: 60
- Side Quest: 139

## Notes

- Progress is saved per browser in local storage.
- Clearing browser storage will remove saved progress.
- The generated quest data uses a simplified schema for checklist use.