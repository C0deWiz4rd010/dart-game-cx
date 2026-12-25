# Release-Checkliste

`develop` ist immer spielbar und wird automatisch veröffentlicht. Ein Release hält einen geprüften Stand auf `main` fest.

## Vorher

- [ ] Auf einem echten Android-Gerät und einem iPhone gespielt: Wurfgefühl, Bildrate, Ton, Vibration
- [ ] 20 Legs gegen verschiedene Gegner gespielt, Stärke angepasst (`src/game/ai/roster.ts`)
- [ ] Offene Fragen in [entscheidungen.md](entscheidungen.md) durchgesehen
- [ ] Lizenz gewählt
- [x] Musik entschieden
- [ ] Schrift entschieden

## Release

```bash
git flow release start 1.0.0
npm version 1.0.0 --no-git-tag-version
npm run typecheck && npm test && npm run build
git commit -am "Version 1.0.0"
git flow release finish 1.0.0
git push origin main develop --tags
```

## Danach

- [ ] Veröffentlichte Seite geöffnet, ein Match gespielt, einmal ohne Netz neu geladen
- [ ] Alter Spielstand ist noch da
