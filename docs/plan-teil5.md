# Dart Strike, Teil 5: Feinschliff, Englisch und der Weg in den Play Store

## Context

John hat Teil 4 getestet und zehn Punkte genannt: zwei echte Fehler, mehrere unschöne oder zu volle Stellen, dazu Englisch als zweite Sprache und eine komplette Anleitung für den Play Store. Am Ende soll das Spiel fehlerfrei, zweisprachig und als Android-App bereit zum Hochladen sein.

**Antworten auf die direkten Fragen**

| Frage | Antwort |
|---|---|
| Was ist die Zahl neben dem Kopf? | Deine **Spielerstufe**. Antippen öffnet den Spielerbogen. Das versteht man heute nicht → **D** |
| Warum macht „So wirfst du“ nichts? | Echter Fehler: Übungen ohne Dart-Limit lassen die Anzeige abstürzen. Betrifft auch „Einwerfen“ → **B** |
| Warum sind die Chips schief? | Die Trefferkarte drückt die Spalte von 358 auf 390 Pixel auf → **B** |
| Ist Englisch viel Aufwand? | Mittel. Rund 5.400 Texte, 29.000 Wörter. Mehr Arbeit als die Texte machen etwa 40 Schilder, die fest in den 3D-Räumen stecken → **F bis H** |
| Geht eine APK, ganz ohne GitHub? | Ja. Ich baue auf dem PC beides: eine **APK** zum direkten Installieren und das **AAB**, das der Play Store verlangt. Die App braucht weder GitHub noch Internet → **I** |
| Ist Werbung später viel Arbeit? | Überschaubar, wenn die Plätze jetzt vorbereitet werden → **A, E** |

**Entschieden:** Store-Name „Dart Strike: Pub Legends“ (24 von 30 Zeichen), alles in der App, Englisch ganz britisch mit eigenen Namen, Start kostenlos und ohne Werbung.

**Arbeitsweise:** Eine Phase nach der anderen, jede auf einem `feature/…`-Zweig: prüfen, committen, nach `develop`, Push (geht live), kurz live nachsehen. Keine Worktrees. `main`, Tag und Release bleiben ohne dein Ja unberührt. Übersetzt wird mit Subagenten (Sonnet 5.6, Stufe medium), alles andere mache ich selbst.

**Meine Dauer:** Die Phasen aus Teil 4 lagen im Schnitt bei etwa 17 Minuten. Für diese zehn rechne ich mit 4 bis 6 Stunden. Dazu kommen deine Schritte und Googles Pflichttest von mindestens 14 Tagen.

---

## A. Zuerst: Erklärung zur Werbung (HTML und PDF) ✅

Kommt vor allem anderen, mit Bildern aus deinem Spiel.

| Dein Vorschlag | Geht das? |
|---|---|
| Nach drei Spielen | **Ja**, nach der Ergebniskarte. Google nennt genau diese Pause als erlaubtes Beispiel |
| Kurz vor dem Finale | **Nicht als Vollbild direkt vor dem Match**, das verbietet Google. Erlaubt: nach dem gewonnenen Halbfinale, oder freiwillig: „Sponsor ansehen, 40 Münzen bekommen“ |
| Poster in der Kneipe, Sponsor beim Turnier | **Der schönste Platz.** Echte Werbenetze dafür gibt es vor allem für Unity und Unreal, im Web nur als Beta. Realistisch: erst erfundene Marken, später selbst verkaufte Sponsoren |

Dazu: was es ungefähr bringt (mit Quellen und Vorbehalt), welche Pflichten kommen (Einwilligungsfenster, Datenschutz, volle Adresse öffentlich) und welche Schritte später nötig sind. Werbe-Code baue ich jetzt nicht ein.

## B. Die Fehler (Punkte 2, 7, 10) ✅

1. **Einführung:** `modeView.ts:93`, `arcadeViews.ts:349` und `nightShow.ts:69` vertragen `mode: null` aus `practiceMode.ts`. Schlägt ein Start trotzdem fehl, geht es sauber zurück ins Menü statt halb offen zu bleiben (`learn` und `open` in `GameApp.ts`).
2. **Statistik:** `.stack` in `screens.css:391` bekommt `minmax(0, 1fr)`. Das hilft allen Seiten.
3. **„101 zum Sieg“** sitzt genau über der Scheibenmitte, der Auftragszettel weicht aus (`hud.css`, `.toast`, `.quests__tab`).
4. Neue Tests: Anzeige mit jedem Modus samt leerem Zustand, dazu jede Seite und jeder Reiter ohne seitlichen Überstand bei 320, 360 und 390 Pixeln.

## C. ✅ Siegerkarte und Meldungen (Punkte 4, 5)

1. **Siegerkarte ohne Scrollen** bei 390×844, höchstens ein kurzes Stück bei 320×568. Heute sind es 918 Pixel Inhalt in 648 Pixeln Höhe.
   - Porträt links, Titel und Ergebnis rechts, ein Satz statt mehrerer.
   - Lohn als eine Reihe: Münzen, Erfahrung, Stufe. Neuigkeiten als kleine Symbole zum Antippen.
   - **Knöpfe:** ein großer Hauptknopf, darunter zwei bis drei kleine in einer Reihe.
   - Dateien: `showResult` in `GameApp.ts`, `showCard` in `Hud.ts`, `slip.ts`, `finale.css`.
2. **Meldungen mit festem Platz:** oben die Meldung, Sprechblase am Porträt, Foto in der Ecke. Bei Platzmangel wartet die unwichtigere. Grundlage ist die vorhandene `MessageQueue`, die künftig auch Blase und Foto kennt.
3. **Weniger auf einmal:** höchstens eine Meldung je Aufnahme, außer bei großen Momenten. Kleine Erfolge sammeln sich auf der Siegerkarte. Orden und Tipps erscheinen gebündelt statt als Fensterkette auf der Startseite.

## D. ✅ Startseite und Kalle (Punkte 1, 3, 6)

1. **Kopfzeile als Messingschiene am Tresen:** dein Porträt im Bierdeckel, die Stufe als Medaille mit Beschriftung und Fortschrittsring, Münzen als Stapel, Optionen und Hilfe als kleine Schilder. Bilder aus Blender (`icons.py`, `flaechen.py`).
2. **Verwerfen:** Das offene Spiel liegt als Bierdeckel mit Kreidestand da. Verwerfen heißt „Abwischen“, ein Schwamm wischt die Kreide weg. Danach kurz „Doch nicht“ zum Zurückholen. Bei gewerteten Spielen bleibt die Rückfrage, im selben Stil.
3. **Kalle:** Gespräch, Karriere-Match und Freundschaftsspiel zuerst. Die Tagestafel wird ein schmaler Streifen mit Abstand zum Rand und öffnet sich groß auf einer eigenen Karte (`barCards.ts`, `goalBoard.ts`, `goals.css`).

   Dazu (Johns Anmerkung vom 30.12.): Lektionstafel der Einführung im Stil des Spiels statt grün auf grün, kleiner Knopf zum Überspringen, Abschlusskarte mit ganzem Rahmen, leere Felder in der Statistik.

## E. Sponsoren als Teil der Welt ✅

1. Feste Plätze: Poster in der Kneipe, Bande und Leinwand bei Turnieren, „Präsentiert von …“ beim Einmarsch.
2. Fünf erfundene, witzige Marken in beiden Sprachen. Eine kleine Liste legt fest, wer wo hängt. Ein echter Sponsor ist später nur ein neues Bild und ein Eintrag.
3. **Der grüne Ring um die Dartscheibe** trägt Werbung rundherum, aber **nur bei Turnieren und großen Events** (Johns Idee), sonst stehen dort dezente Haussprüche passend zum Ort, die Schrift weicht der Wurfhand aus (auch links), dazwischen der Dauergag „Hier könnte Ihre Werbung stehen“, englisch „Your advert here“. Dezent aufgestickt, damit das Auge bei der Scheibe bleibt.
4. Nie über Scheibe, Zahlen oder Knöpfen, Bildspeicher bleibt im Rahmen (höchstens 98 MB).
5. **Nur im Browser** feste Werbetafeln, wo am großen Bildschirm Platz ist: neben Statistik, Hilfe und Album, neben der Ergebniskarte, unten auf der Startseite.

## E2. Flüssiges Laufen (Johns Wunsch vom 30.12.2026) ✅

1. Laufen, Drehen und Kamera in allen begehbaren Räumen sauber und weich, ohne Ruckeln und Haken, mit Finger, Maus und Tastatur.
2. Erst messen, dann ändern: gleichmäßige Bilder, gleichmäßiger Weg je Bild, Hängenbleiben an Möbeln. Der Prüfstand dafür ist `node tools/laufruhe.mjs`.

---

## F. Sprachwerk ✅

1. Neue Datei `src/i18n/`: gespeicherte Wahl, sonst Sprache des Handys, bei allem außer Deutsch Englisch.
2. Zu jeder `x.de.ts` kommt eine `x.en.ts` mit gleichem Typ und eine Auswahl davor. Fehlt ein Text, meldet das schon die Typprüfung.
3. Umschalter in den Optionen und klein auf dem allerersten Bild. Der Wechsel speichert und lädt neu, ein laufendes Match bleibt erhalten.
4. Zahlen, Daten, Komma und Vorlesesprache wechseln mit. Der Spielstand speichert weiter nur Kennungen, er passt in beiden Sprachen.
5. Texte, die noch im Code stecken, ziehen um: `catalogue.ts`, `roster.ts`, `ladder.ts`, `greifer.ts`.

## G. Übersetzung ✅

1. Ich lege vorher Namensliste, Fachwörter, Ton und Längen fest (`docs/uebersetzung.md`). Vorschlag:

| Deutsch | Englisch |
|---|---|
| Heinz, Kalle, Bruno, Lotte | Harry, Charlie, Barney, Lottie |
| Jule, Uwe, Jörg, Gerda, Ronny | Jules, Hugh, George, Gertie, Ronnie |
| Opa Willi, Pia Funke, Enno Tide | Old Wally, Pip Sparks, Enoch Tide |
| Violetta Samt, Der Buchhalter, Viktor Kron | Violet Velvet, The Accountant, Victor Crown |
| Mia, Paul, Rex, Dr. Frost | bleiben |
| Zum Pfeil, Zum Klabauter, Kronenpalast | The Lucky Arrow, The Salty Ghost, Crown Palace |

2. Sechs Subagenten (Sonnet 5.6, medium), jeder mit eigenen Dateien: Menüs und Hilfe, Match, Karriere, Personen, Geschichte, Automaten. Kein Wort-für-Wort, sondern britischer Pub-Ton.
3. Ich prüfe jede Datei: Sinn, Witz, Namen, Längen. Tests suchen deutsche Reste, fehlende Platzhalter und zu lange Knöpfe.

## H. Schilder und Gesamtprüfung in beiden Sprachen ✅

1. Rund 40 Schilder in den Räumen bekommen eine englische Fassung. Geladen wird nur die passende, als kleines Zusatzbild statt eines zweiten Raums. Reine Bildzeichen bleiben neutral.
2. Auch `index.html`, Manifest, Vorschaubilder und Zeitung.
3. Prüfung in beiden Sprachen bei 390×844, 844×390, 320×568, 1280×800 und auf Tablets (768×1024, 1024×768, 800×1280), mit echten Zeigern: erster Start, Einführung, Match, Siegerkarte, Karriere, Geschichte, Laden, alle Räume.

---

## I. Die Android-App (Test-App gebaut, die Store-Fassung wartet auf den Schlüssel)

1. Verpackt mit **Capacitor** (freie Software). Das ganze Spiel liegt in der App, rund 55 MB, kein Internet nötig, keine Datensammlung.
2. Dazu gehören: Zurück-Taste, Pause beim Verlassen, Vollbild, App-Symbol, Startbild, Webseiten-Teile wie „Installieren“ ausgeblendet. Dein bisheriger Spielstand kommt über die vorhandene Übertragung (`transfer.ts`) hinüber.
3. Kennung `com.dartstrike.publegends`. **Die lässt sich nach dem ersten Hochladen nie mehr ändern.**
4. Ein Befehl baut APK und AAB auf dem PC.

**Downloads, denen du mit diesem Plan zustimmst** (alles portabel nach `C:\Meine Projekte\tools\android`, nichts wird installiert):

| Was | Quelle | Größe |
|---|---|---|
| Java 21 (Temurin) | adoptium.net | 196 MB |
| Android-Werkzeuge, Plattform 37 (geplant war 36), Build-Tools | dl.google.com | 255 MB |
| Gradle | gradle.org | 131 MB |
| Bausteine, die Gradle nachlädt | Google und Maven | vermutlich einige hundert MB |
| Capacitor | npmjs.com | wenige MB |

## J. Das Play-Store-Paket ✅

Ordner `docs/playstore/`, die Anleitung als **HTML und PDF**, Schritt für Schritt zum Abhaken:

1. **Anleitung A bis Z:** Konto (einmalig 25 Dollar, Ausweis, echtes Android-Gerät), App anlegen, jedes Formular mit fertiger Antwort, Hochladen, Test, Freigabe, Updates, spätere Werbung. Kosten und Regeln prüfe ich dabei noch einmal auf Googles Seiten.
2. **Pflichttest:** Neue private Konten brauchen **12 Leute, die 14 Tage am Stück** dabei sind. Dazu fertiger Einladungstext, Ablaufplan und die Antworten für Googles Fragen danach. Am besten 15 bis 20 Leute einladen.
3. **Texte auf Deutsch und Englisch:** Name, Kurztext (80 Zeichen), Beschreibung (4.000 Zeichen), Neuigkeiten.
4. **Bilder:** Symbol 512×512, Titelbild 1024×500, je Sprache 8 Handybilder und je 4 für kleine und große Tablets, alle aus dem echten Spiel.
5. **Datenschutzerklärung** in beiden Sprachen, in der App und als Text für eine öffentliche Seite. Die Anleitung zeigt einen kostenlosen Weg ohne GitHub.
6. **Altersfreigabe:** ehrliche Antworten zu Bier, Wetten ohne Einsatz und Greifautomat. Ich erwarte etwa ab 12, einzelne Länder können strenger sein. Entscheiden tun die Prüfstellen.
7. **Schlüssel:** ein Befehl, den du selbst startest und bei dem du dein Passwort eingibst. Er kommt nie ins Repo. Zwei Sicherungen, denn der PC geht zurück.

---

## Was nur du machen kannst

- Entwicklerkonto anlegen, bezahlen, ausweisen. Google zeigt öffentlich deinen **Namen, dein Land und deine E-Mail**.
- Googles Lizenz für die Android-Werkzeuge im Terminal annehmen, Schlüssel-Passwort vergeben.
- 12 Testpersonen finden und die APK auf deinem Handy ausprobieren. Einen Emulator gibt es hier nicht, deshalb zeigt erst dein Handy, wie die App wirklich läuft.
- Im Store auf „Veröffentlichen“ tippen.

**Zeitplan:** Der PC geht bis zum 07.01.2027 zurück. Vorher müssen A bis J fertig, alles auf GitHub gesichert und Schlüssel samt fertiger APK und AAB auf deiner SSD sein. Den 14-Tage-Test brauchst du dafür nicht am PC. Wird es knapp, sind E und ein Teil der Schilder in H verzichtbar.

## Verifikation

- **Je Phase:** `npm run typecheck`, alle Tests (heute 1.630), Build, vier Bildgrößen, Fehlerkonsole leer, danach die Live-Seite.
- **Fehler:** „So wirfst du“ mit frischem Spielstand über jeden Zugang bis zum Ende gespielt. Siegerkarte mit vollem Karriereergebnis nachgemessen.
- **Sprache:** Handy auf Deutsch, Englisch und Französisch simuliert, Umschalten mitten im Match, alter Spielstand in beiden Sprachen.
- **App:** AAB und APK gebaut und auf Kennung, Version, Zielstufe 36 und Rechte geprüft. Paketinhalt offline im Testbrowser gespielt. Danach dein Handytest.
- **Paket:** jede Textlänge und Bildgröße gegen Googles Grenzen gemessen, PDF Seite für Seite angesehen.
- **Ergebnis:** https://c0dewiz4rd010.github.io/dart-game-cx/ sowie `docs/playstore/`

Zu Beginn kopiere ich diesen Plan nach `docs/plan-teil5.md` und hake dort ab.
