# Dart Strike, Polish: Leistung, Fehler und Gameplay (A bis Z)

## Context

Alle Inhalte sind fertig und online (develop, Stand 8de476c, 907 Tests grün). Jetzt geht es nur um **Leistung, Fehlersuche und Gameplay**. Es kommt kein neuer Inhalt dazu.

**Deine Angaben:** Du hast noch nicht selbst getestet. Werte und Abläufe dürfen sich ändern, Spielstände bleiben gültig. Messen kannst du auf Android und im Desktop-Browser.

**Grundlage:** 56 Befunde aus vier Durchgängen durch den Code, dazu eigene Messungen an der Live-Seite. Einige Befunde überschneiden sich. Die folgenreichsten habe ich am Code nachgeprüft. Was nur vermutet ist, steht hier als „prüfen“.

**Die fünf wichtigsten Befunde**
1. **Zu früh loslassen lohnt sich.** Von 0,4 bis 0,85 s ergibt jeder Wurf auf „Normal“ denselben Versatz (+51 mm). Wer 5 cm tiefer zielt, wirft besser als mit dem Ring: Schnitt 44 statt 39 beim schwachen Musterspieler.
2. **Sauberes Gegenhalten bricht den Wurf ab, ohne Meldung.** Ausgleichen lassen sich 13 mm, das Schwanken geht auf „Normal“ bis 19 mm.
3. **Die Wurfmeldung stimmt meist nicht.** Über 90 % der sehr guten Würfe heißen auf „Normal“ „Arm war unruhig“.
4. **Nichts wird vorbereitet.** Shader entstehen erst im Moment des ersten Wurfs und bei jedem Raumwechsel neu.
5. **Das Finale springt.** Rex ist 18 Punkte stärker als der Gegner davor, und jede gewonnene Revanche macht dein Turnier dauerhaft schwerer.

**Gemessen** (Live-Seite, 390×844, PC ohne Grafikkarte, daher nur zum Vergleich vorher/nachher)

| Wert | Heute | Ziel |
|---|---|---|
| Längste Blockade beim Start | 1.046 ms | unter 500 ms |
| Kneipe betreten, 1. / 2. Mal: Summe der Blockaden | 758 / 589 ms | unter 400 / 200 ms |
| Kneipe betreten: längste einzelne | 380 ms | unter 120 ms |
| Match öffnen: Summe / längste | 787 / 200 ms | unter 400 / 100 ms |
| Zeichenaufrufe / Dreiecke (Startseite, Bar) | bis 26 / 99.000 | so lassen (Grenze 90 / 120.000) |
| Bildspeicher im Match nach Übung und Bar (gerechnet) | 112 bis 125 MB | höchstens 96 MB |

## Leitlinien

- **Erst messen, dann ändern.** Jede Änderung an Leistung oder Balance bekommt eine Zahl vorher und nachher.
- **Fehler zuerst als Test.** Jeder Fehler wird mit einem fehlschlagenden Test nachgestellt, dann behoben.
- **Nicht anfassen, weil gut:** gebackene Räume, feste Rechenschritte der Uhr, kurze Gegnerzüge, die Stärke der Sets und des Trainings, der Schutz gegen doppelten Lohn.
- **Spielstand:** Version 2 bleibt, neue Felder sind optional.

---

## Phase 1: Messen und Werfen

Zuerst, damit dein erster Test am Handy schon das richtige Wurfgefühl zeigt.

### A · Messung fürs Gerät
1. `?messen` in der Adresse startet einen festen Ablauf von etwa 90 Sekunden: Startseite, Match mit Gegnerwurf, Kneipe, zurück.
2. Ergebnis als kurzer Text zum Kopieren: Bildzeiten (Mitte, langsamste 5 %, Anteil über 25 ms), Blockaden je Wechsel, Bildspeicher, Grafikstufe, Dauer eines Speichervorgangs.
3. Nur auf deinem Gerät, nichts wird verschickt. Aufbau auf `src/ui/debug/DebugOverlay.ts`.
4. Dazu ein Wurfprotokoll über 50 Darts: Zeitfehler, übriges Schwanken, verlorenes Ausholen.

### B · Musterspieler als Dauerprüfung
1. Neu `tools/balance/ladder.mjs`: das echte Wurfmodell für Menschen gegen alle Karrieregegner. Heute setzt `career.mjs` dafür die KI ein.
2. Drei Musterspieler (schwach, mittel, gut) auf allen vier Wurfhilfen, dazu die Strategie „früh loslassen“.
3. Ausgangswerte in `docs/` festhalten. Sobald dein Wurfprotokoll da ist, die Musterspieler daran eichen.

### C · Halten und Schwanken (`throw/HoldMachine.ts`, `ui/input/ThrowInput.ts`)
1. Das Ausholen endet nur noch bei einer schnellen Bewegung, nicht mehr nach 24 Pixeln Weg. Die Grenze richtet sich nach dem Schwanken der Wurfhilfe.
2. Endet es doch, kommt die vorhandene Meldung „Wurf abgebrochen“.
3. Prüfen: Schnelles Wegziehen bricht weiter sicher ab, mit Finger, Maus und jeder Zielgeschwindigkeit.

### D · Loslassen (`throw/timing.ts`, `throw/resolveThrow.ts`)
1. Zeitfehler jenseits der Kappung von 120 ms erhöhen künftig die Streuung. Normale Würfe bleiben unverändert, der Trick lohnt sich nicht mehr.
2. Zeitausgleich: höchstens 40 statt 60 ms und nur die letzten 9 Würfe. Loslassen im sichtbaren grünen Fenster gilt immer als fehlerfrei.
3. Ziel: Frühes Loslassen ist bei allen Musterspielern und Hilfen schlechter als der Ring.

### E · Griff und Tempo
1. Wer im Zug des Gegners schon den Finger auflegt, holt aus, sobald er dran ist. Der Hilfetext verspricht das bereits, es klappt aber nicht.
2. Pause nach der eigenen Aufnahme: 0,8 statt 1,1 s, allein und im Training 0,6 s. Ein Tipp überspringt sie.
3. Tippen zum Vorspulen und Schutz vor versehentlichen Würfen bleiben, mit Tests für Finger, Maus und Leertaste.

### F · Ehrliche Rückmeldung (`explainThrow`, `rpg/drills.ts`)
1. Als Schwanken zählt nur, was nach deinem Gegenhalten übrig blieb.
2. Einschlag unter 6 mm neben dem Ziel heißt immer „Sauber geworfen“.
3. Lottes Rat vergleicht Auge, Ruhe und Timing fair. Heute empfiehlt sie fast immer Ruhe.
4. „1 Punkte“ und ähnliche Fehler beheben, mit einem Test über alle Texte.

**Danach bitte ich dich um den ersten Handytest.** Ich arbeite währenddessen weiter.

## Phase 2: Leistung

### G · Kein Stocken beim ersten Wurf (`three/BoardScene.ts`, `DartLayer.ts`)
1. Darts, Arm, Funken, Konfetti und Zielmarke während des Auftritts vorbereiten (`renderer.compileAsync`, `initTexture`).
2. Shader-Prüfung (`checkShaderErrors`) nur in der Entwicklung, nicht im fertigen Spiel.

### H · Raumwechsel (`three/room.ts`, `three/assets.ts`)
1. Bilder vor dem Zeigen entpacken und einzeln je Bild hochladen, verdeckt von der vorhandenen Blende.
2. Shader von Figuren und Darts über den Wechsel hinweg behalten, statt sie jedes Mal neu zu übersetzen.

### I · Bildspeicher
1. Automat, Übungsrequisiten, Orden und Bierdeckel geben ihre Bilder frei, sobald sie nicht gebraucht werden. Heute bleiben bis zu 36 MB liegen.
2. Prüfen, ob die Zahl der Geometrien bei wiederholten Raumwechseln wächst. In der Messung stieg sie leicht (Kneipe 21 auf 27).
3. Dauerprüfung: zehn Runden Übung, Bar, Match, danach gleicher Stand wie nach Runde zwei.

### J · Bildrate und Akku (`GameApp.loop`, `ModelStage.ts`)
1. Handys mit 90 oder 120 Hz: außerhalb von Zielen und Flug höchstens 60 Bilder.
2. Menüs höchstens 30 Bilder, bei angehaltener Uhr nur bei Änderungen.
3. Werkstatt, Avatar und Ehrung: Auflösung nach Grafikstufe, die Szene dahinter ruht.

### K · Grafikstufen (`QualityGovernor.ts`, `responsive.ts`)
1. Die gemessene Stufe merkt sich das Gerät, getrennt vom Spielstand.
2. „Niedrig“ spart wirklich: halbe Raum- und Figurenbilder, bei Bedarf Auflösung 1,0.
3. Auch einzelne Ruckler zählen, nicht nur der typische Wert.
4. Gegnerporträt nur mit der Figur statt mit dem ganzen Raum zeichnen. Kosten vorher prüfen.

### L · Laden und Offline (`sw.js`, `pwa.ts`, `CharacterLibrary.ts`)
1. Nach einem Zeitlimit bei schwachem Netz bleiben Ersatzfiguren heute bis zum Neuladen. Künftig kommt die echte Figur nach.
2. Der Offline-Speicher startet erst nach dem Ladebildschirm und füllt sich nur in Menüs, nicht im Match.
3. Große Symbole und die Vitrine nicht vorladen.
4. Voller Gerätespeicher darf geladene Dateien nicht mehr zu Netzfehlern machen.

### M · Speichern (`save/SaveStore.ts`)
1. Unveränderten Stand nicht neu lesen und prüfen, Buchungen am Matchende bündeln, im Moment des Loslassens nichts schreiben.
2. Der Schutz bei zwei offenen Tabs bleibt.
3. Das Startpaket nur dann aufteilen, wenn deine Messung es rechtfertigt.

## Phase 3: Fehler

### N · Nichts friert ein, nichts geht verloren
1. Ein einzelner Fehler in der Bildschleife hält heute das Spiel für immer an. Künftig läuft es weiter und meldet sich nach mehreren Fehlern.
2. Am Matchende erst buchen, dann den Zwischenstand löschen. Buchung, Extras und Ergebniskarte einzeln absichern.
3. „Kann nicht gespeichert werden“ sichtbar machen, auch wenn der Speicher mitten im Spiel voll wird, und „Spielstand mitnehmen“ anbieten.
4. Eine Fehlermeldung beim Start bleibt stehen. Heute verschwindet sie nach neun Sekunden.

### O · Wertung und Buchung
1. Offenes Leitermatch verliert seinen Lohn, wenn du denselben Gegner inzwischen im Turnier schlägst. Eigener Zähler, alte Kennungen werden übersetzt.
2. Was ein Treffer und was ein Fehlwurf ist, an einer Stelle festlegen. Das behebt das Tagesziel in Gebietskampf, Drei gewinnt und anderen Modi sowie eine Pfeil-Eigenart.
3. „Nerven“ wirkt auch im Finish-Training.
4. Mehrere Erfolge zugleich zusammenfassen, statt welche zu verschlucken. Falsche Reaktion zu Beginn des Stechens beheben.

### P · Kalender (`dailyGoal.ts`, `weekly.ts`, `syncDay`)
1. Tageswechsel bei offener App erkennen, sobald sie wieder sichtbar wird.
2. Eine einmal vorgestellte Uhr sperrt Tagesziel und Wochenaufgabe nicht mehr.
3. Tests für Woche 53, Jahreswechsel, Zeitumstellung und Reisen über Zeitzonen.

### Q · Zurück, Dialoge und Doppeltipp (`router.ts`, `dialog.ts`, `ceremony.ts`)
1. Doppeltipp auf „Zurück“ geht nur einen Schritt.
2. Die Zurück-Geste schließt zuerst den offenen Dialog.
3. Die Ehrung bekommt denselben Schutz vor zu frühen Tipps wie die Ergebniskarte (`CARD_GUARD`).

### R · Überholen und Neuaufbau
1. Gegnerwechsel und sofortiger Start: Die Figur erscheint richtig, der Auftritt kommt nicht mitten im Match (`Rival.ts`, `RivalShow.ts`).
2. Startseite und Optionen springen nach dem Start nicht mehr nach oben. Nur die geänderte Zeile wird erneuert.
3. Verlassen und Fortsetzen gibt weder Zeit zurück noch zeigt es die Merkfolge erneut.

### S · Geräte und Bildschirme
1. Hineingezoomte Seite lässt sich im Match und in der Bar wieder verkleinern.
2. Kleines Querformat (568×320, 480×270) und geteilter Bildschirm: Menü und Bühne nebeneinander.
3. Schalter „Vibration“ nur zeigen, wo das Gerät es kann.
4. iPhone: Vor dem Ablegen auf dem Home-Bildschirm auf „Spielstand mitnehmen“ hinweisen, weil der Stand dort vermutlich leer beginnt. Ohne iPhone nicht prüfbar.
5. Vorleseprogramme: ein festes Feld für Treffer, Aufnahme und Rest.

### T · Systematische Fehlerjagd
1. Zufallsspieler im Test: 1.000 Matches je Modus mit Abbrechen, Fortsetzen, Pause und Tageswechsel. Kein Hänger, keine doppelte Buchung.
2. Zufallsklicker im Browser mit echten Zeigern, durch alle Bildschirme, in vier Größen. Konsole bleibt leer.
3. Schlechte Bedingungen: langsames Netz, abgebrochene Dateien, voller Speicher, verlorene Grafik, zwei Tabs.
4. Unabhängige Prüfung aller Änderungen der Phasen 1 bis 3, Bestätigtes sofort beheben.

## Phase 4: Gameplay

Alle Zahlen sind Startwerte. Nach jedem Schritt messe ich mit B nach und passe an.

### U · Karrierekurve (`career/ladder.ts`, `career/cup.ts`, `ai/roster.ts`)
1. **Rex:** erstes Finale mit Stärke 66 statt 75, danach je Pokal stärker bis zu den heutigen 85. Ziel: 35 bis 50 % Siegchance für jemanden, der Dr. Frost jedes zweite Mal schlägt. Heute sind es 6 % (mittel, Normal).
2. **Turnier:** Gegner wachsen mit deinen Pokalen, nicht mehr mit gewonnenen Revanchen.
3. **Aufstieg in den Verein:** Bruno über ein Leg, erst Dr. Frost über zwei. Der Aufstiegstext empfiehlt Heinz und die Übung „Letzter Pfeil“ für das neue Doppel-Out.

### V · Liga und Automatenspiele
1. Lottes Gebietskampf kommt vor dem Automaten, ist aber schwerer als dieser. Lotte beginnt künftig und wird etwas schwächer.
2. Bei einer Revanche wechselt der Anwurf auch gegen Computergegner.
3. Killer, Drei gewinnt, Leiterspiel und Gebietskampf ausgleichen. Heute gewinnt der erste Platz 67, 62, 61 und 37 %, Ziel sind 45 bis 55 %.

### W · Wurfhilfe, die mitwächst (`throw/assist.ts`)
1. Nach drei klaren Siegen einmal „Normal“ anbieten, nach drei Niederlagen eine Stufe leichter. Du entscheidest, nichts ändert sich heimlich.
2. Mehr Münzen auf „Normal“ (+15 %) und „Profi“ (+30 %).
3. „Ruhig“ bleibt Zugangshilfe, ist aber nicht mehr die stärkste Einstellung.

### X · Lohn und Fortschritt
1. Nach 20 bis 30 Sitzungen ist fast alles gekauft. Revanchen gegen oft Besiegte zahlen gestaffelt.
2. Die Lokalrunde wird am selben Tag teurer und gibt ab Stufe 30 volle Übungspunkte statt nutzloser Erfahrung.
3. Ziel über 60 simulierte Sitzungen: höchstens vier hintereinander ohne etwas Neues. Heute sind es bis zu zehn.

### Y · Charakter und Wege
1. Eilige Gegner legen schneller an, gemütliche langsamer. Heute merkt man den Unterschied nicht.
2. Bar am Handy: Daumenknopf bis zum Anschlag läuft schneller, weite angetippte Wege ebenso. Die Füße rutschen dabei nicht.

### Z · Abschluss
1. Alle Messungen vorher und nachher in einer Tabelle, dein zweiter Handytest fließt ein.
2. Kompletter Durchlauf online, offline und als installierte App.
3. README, `docs/architektur.md`, `docs/handoff.md`, `docs/entscheidungen.md` und Hilfetexte nachziehen.
4. Zum Schluss die Adresse und eine kurze Liste, was nur du beurteilen kannst.

---

## Ablauf

1. Diesen Plan als `docs/plan-polish.md` ins Projekt legen.
2. Je Buchstabe ein Zweig `feature/3a-…` bis `feature/3z-…`, keine Worktrees. Fertiges nach `develop` und pushen, das veröffentlicht automatisch.
3. Ohne Pause der Reihe nach. Deine Messwerte arbeite ich ein, sobald sie kommen. Ich warte nicht darauf.
4. Prüfungen sparsam: ein kleiner unabhängiger Durchgang je Phase. Bestätigtes wird vor der nächsten Phase behoben.
5. `GameApp.ts` hat 1.963 Zeilen. Neue Logik kommt in eigene Dateien, einen großen Umbau gibt es nicht.

**Nicht ohne dein Ja:** Downloads, Schrift, Lizenz, Release, Merge nach `main`, Tag.

## Risiken

- **Wurfgefühl:** C und D ändern den Kern des Spiels. Alle Werte stehen in wenigen Dateien und lassen sich nach deinem Test schnell nachstellen.
- **Musterspieler sind Annahmen,** bis dein Wurfprotokoll da ist.
- **Bildraten:** Dieser PC rechnet im Test ohne Grafikkarte. Ob 60 Bilder erreicht werden, zeigt erst dein Android-Gerät.

## Verifikation

- **Je Schritt:** `npm run typecheck`, `npx vitest run`, `npm run build`. Zu jedem Fehler ein Test, der vorher fehlschlägt.
- **Wurf und Balance:** `ladder.mjs`, `dartSets.mjs`, `career.mjs` und `weekly.mjs` in `tools/balance/`, jeweils vorher und nachher.
- **Leistung:** dieselbe Messung wie in der Tabelle oben, über `tools/browser.mjs` gegen die Live-Seite, dazu `?messen` auf Android und Desktop.
- **Browser:** 320×568, 390×844, 844×390, 568×320 und 1280×800 mit echten Zeigern und Tastatur, Konsole ohne Fehler.
- **Online:** nach jedem Push den geänderten Teil auf https://c0dewiz4rd010.github.io/dart-game-cx/ durchspielen.
- **Von dir:** nach Phase 1 und am Ende `?messen` auf dem Handy starten, den Text schicken und eine Runde spielen.
