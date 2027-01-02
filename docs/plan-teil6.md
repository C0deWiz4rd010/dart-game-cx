# Dart Strike, Teil 6: Die Geschichte verbessern und weitererzählen

## Context

John möchte die Geschichte besser und größer. Ich habe alle 41 Szenen gelesen. Witz, Figuren und Auflösung tragen. Schwach sind diese Punkte:

| Was fehlt | Heute |
|---|---|
| **Antworten ohne Folgen** | Nur etwa 6 von rund 30 Antworten ändern später etwas |
| **Kron kommt aus dem Nichts** | Seine Scheibe und Heinz’ Geheimnis tauchen erst ab Kapitel 5 auf |
| **Die Kneipe merkt nichts** | Bis zum Ende hängt und steht nichts Neues im Pfeil, kein Gast redet darüber |
| **Verlieren ist stumm** | Es kommt nur „Noch einmal versuchen“ |
| **Immer derselbe Ablauf** | Szene, X01-Match, Szene. Spielhalle und begehbare Räume bleiben in den Hauptkapiteln ungenutzt |
| **Nach dem Finale ist Schluss** | „Die Geschichte ist erzählt“ |

**Entschieden:** neue Kapitel „Die Nacht von 1994“, jede Antwort merkt man später, vier neue kleine Geschichten mit acht Personen.

**Umfang:** Hauptgeschichte von 6 auf 10 Kapitel, kleine Geschichten von 7 auf 11, dazu rund 25 neue Szenen.

**Arbeitsweise:** Eine Phase nach der anderen auf `feature/…`, prüfen, committen, nach `develop`, Push. Keine Worktrees, keine Downloads, `main` bleibt unberührt. Jede Phase geht gleich zweisprachig live: Deutsch schreibe ich, Englisch übersetzen Subagenten (Sonnet 5.6, medium) nach `docs/uebersetzung.md`, ich lese gegen.

**Meine Dauer:** geschätzt 3 bis 4 Stunden, gemessen an Teil 4 und 5. Der PC geht bis 07.01.2027 zurück. Wird es knapp, fällt zuerst G weg, dann C2.

---

## Die neue Geschichte: „Die Nacht von 1994“

Alles steckt schon verstreut im Spiel und passt zusammen: Viktors neun Darts ohne Zeugen, Lottes Finale mit Stromausfall, Heinz als Gegner in diesem Finale, sein Bruder Paul, der nie mitspielen durfte und heimlich übte.

**Die Wahrheit:** Alle waren in der Spielhalle beim Finale. Lotte hatte sieben Automaten an einer Steckdose, und in der ganzen Straße ging das Licht aus. Allein im Pfeil warf der zwölfjährige Viktor bei Kerzenlicht neun perfekte Darts. Er rannte hinüber, aber Heinz ärgerte sich über sein geplatztes Finale und lachte ihn aus. Nur Paul hatte es durchs Fenster gesehen. Er schwieg 32 Jahre, weil sonst sein heimliches Üben aufgeflogen wäre.

| Kapitel | Was passiert | Was man spielt |
|---|---|---|
| **7. Post ohne Absender** | Ein Brief: „1994. Neun Darts. Ich habe es gesehen.“ Heinz will es endlich geraderücken | Spur im Pfeil suchen. Dr. Frost misst die alten Löcher: Hier hat ein Kind geworfen. Match gegen sie |
| **8. Sieben Stecker** | Spielhalle. Lotte und Heinz geben sich gegenseitig die Schuld am Stromausfall | Spur am Münzwechsler: ein Zettel mit der Uhrzeit. E-Dart-Match, bei dem Lampen ausgehen |
| **9. Neun Darts** | Paul gibt sich zu erkennen und erzählt | **Rückblende 1994:** Du bist Viktor und wirfst die neun Darts selbst. Danach stehst du als Kind vor dem lachenden Heinz |
| **10. Der Eintrag** | Heinz sagt es vor allen. Viktor ist dabei, oder du holst ihn aus dem Palast | Match gegen Viktor bei Kerzenlicht. **Sieg und Niederlage erzählen beide weiter**, jeweils mit eigenem Schluss |

**Lohn:** eine Ehrentafel mit neun goldenen Nadeln im Pfeil, ein Orden, ein Dart-Set mit gleichem Wertebudget wie die anderen, eine Ausgabe vom Kneipenboten.

**Tonprobe (Kapitel 9):**
> **Heinz:** Paul. Du warst das? Warum hast du nie was gesagt?
> **Paul:** Ich wollte. Du hast gesagt: „Gleich.“

Wer schon fertig ist, steigt automatisch bei Kapitel 7 ein. Das kann `taleOf` in `tale.ts` bereits.

---

## A. Erzählwerk erweitern (fertig, 02.01.2027)

Dateien: `src/game/tale/{script,chapters,tale}.ts`, `src/ui/tale/{player,stepCard,go}.ts`, `src/styles/tale.css`

1. **Gegenstände in Großaufnahme:** Brief, Siegel, Punkt 14, Quittung, Scheck und Foto erscheinen groß im Bild statt nur im Text. Neues Feld `show` an `Say`, rund 12 Bilder aus Blender (`icons.py`).
2. **Kapiteltafel** zum Auftakt und **„Was bisher geschah“** in zwei Sätzen, wenn man an einem anderen Tag weiterspielt.
3. **Neuer Schritt „Spur“:** etwas im begehbaren Raum finden. Nutzt das Blitzen und Einstecken der versteckten Bierdeckel (`bar/finds.ts`). Das Kneipenbuch verrät den Ort, niemand bleibt stecken.
4. **Andere Spielarten** in Geschichten-Matches: `TaleRules` bekommt `mode` und `outcome: 'both'` für Matches, die auch nach einer Niederlage weitererzählen.
5. **Verlieren erzählt etwas:** Auf der Ergebniskarte sagt deine Ecke oder der Gegner einen Satz, beim zweiten Mal einen anderen. Dazu steht dort, dass der Gegner dir etwas entgegenkommt.
6. Platz für mehr gemerkte Antworten (`MOST_FLAGS` von 40 auf 80).

## B. Kapitel 1 bis 6 überarbeiten (fertig, 02.01.2027)

1. **Jede Antwort kommt zurück.** Beispiele:
   - „Lutscher“ bei Dr. Frost: Vor dem Finale liegt einer im Dartkoffer.
   - „Gern hier auf dem Hemd“: Ronny hat in Kapitel 10 immer noch keinen Stift, aber ein zweites Hemd.
   - „Rettet den Pfeil!“: Pias Tassen stehen später auf dem Tresen.
   - „Behalt es für dein Dach“: Ennos Dach ist dicht, und er sagt dir, warum.
2. **Kron und 1994 früher andeuten:** In Kapitel 1 will Heinz nicht, dass jemand die Scheibe anfasst. Auf dem Siegel in Kapitel 2 ist eine kleine Krone. In Kapitel 3 fragt der Buchhalter nach der Scheibe statt nach dem Umsatz.
3. **Widersprüche beseitigen:** Lotte war 1994 angeblich schon Meisterin, das Finale ist aber bis heute offen. Dr. Frost spricht von Kalles Hund, im Pfeil wohnt Kater Triple, den Hund gibt es nur zu kaufen.
4. Zähe Stellen kürzen, mehr Gesten und Blicke aus den vorhandenen Bewegungen.
5. Die Reihenfolge der Schritte bleibt gleich, damit laufende Spielstände passen.

## C. Der Pfeil erzählt mit (fertig, 02.01.2027, englisches Modell fehlt noch)

1. **Sichtbar von Anfang an:** Das Gurkenglas steht ab Kapitel 1 auf dem Tresen und füllt sich in vier Stufen. Der Brief hängt an der Wand, später kommen Tasse und Scheck dazu (`bar/decor.ts`, `einrichtung.py`).
2. **Gäste reden darüber:** je Kapitel drei bis vier kurze Gespräche, passend zu deinen Antworten (`talks.de.ts`, `bar/Chatter.ts`).
3. Besucher und Kneipenbote greifen die Geschichte auf (`calls.ts`, `press.ts`).

## D. Rückblende 1994

1. **Der junge Viktor** als eigene Figur aus Blender, kleiner und mit zu großer Jacke. Heinz und Lotte bekommen für 1994 andere Haar- und Kleiderfarben. Viktor taucht weder im Album noch bei den Gegnern auf.
2. **Der Pfeil damals:** derselbe Raum bei Kerzenlicht mit warmen, verblassten Farben und wenigen ausgetauschten Dingen.
3. **Neun Darts** als eigener Ablauf (`flow/modes/`, Vorbild `challengeMode.ts`): siebenmal Triple 20, Triple 19, Doppel 12, zusammen 501. Daneben heißt: „Nein. So war es nicht“, und der Dart fliegt noch einmal. Nach Fehlversuchen wird das Ziel großzügiger. Man kann nicht verlieren, und es zählt nicht für Statistik oder Orden.

## E. Kapitel 7 und 8 · F. Kapitel 9 und 10 mit Lohn

Neue Dateien nach vorhandenem Muster: `texts/tale/{post,stecker,neun,eintrag}.de.ts` und `.en.ts`, eingetragen in `BOOKS` (`go.ts`) und `CHAPTERS`. Das Gurkenglas bleibt bei genau 10.000, „Retter des Pfeils“ hängt weiter nur an Kapitel 1 bis 6, und alle bisherigen Preise bleiben.

## G. Vier neue kleine Geschichten

Gleicher Bau wie bisher (`tale/sides.ts`), statt eines beliebigen Auftrags aber eine Spur:

| Wer | Titel | Worum es geht | Ab |
|---|---|---|---|
| Enno und Jörg | **Ein Klavier an Bord** | Jörg liefert ein Klavier in den Klabauter, und genau dort tropft es. Am Ende traut er sich an die Tasten | Kapitel 2 |
| Violetta und Opa Willi | **Das letzte Herz** | 1961 hat Willi ein Lebkuchenherz nie überreicht. Violetta findet es in einer alten Truhe | Kapitel 3 |
| Kron und der Buchhalter | **Siehe Anlage** | Der Buchhalter verrät seinen Namen: Glück. Kron lernt, zum Spaß zu verlieren | Kapitel 6 |
| Paul und Gerda | **Gleich** | Gerdas verlorener Pfennig war Pauls Anmeldegebühr. Endlich tritt er gegen Heinz an | Kapitel 9 |

Je ein Andenken an der Pinnwand, die dafür breiter wird, und ein Jubel. „Siehe Anlage“ beginnt auch, wenn man sich von Kron im Streit getrennt hat.

## H. Gesamtprüfung, live, neue Test-App

1. Alles in beiden Sprachen am Stück lesen: Klang, Witz, Widersprüche.
2. Store-Texte anpassen: Dort steht „sechs Kapitel und zwei Enden“ (`docs/playstore/`).
3. Entscheidungen, Handoff und Übersetzungsliste ergänzen, Test-App neu bauen und dir schicken.

---

## Verifikation

- **Neue Tests:** Jede Antwort wird später irgendwo verwendet, sonst schlägt der Test an. Alle zehn Kapitel und elf kleinen Geschichten sind mit jeder Ecke und verschiedenen Antworten bis zum Ende spielbar. Alte Spielstände (neu, mittendrin, fertig, fertig im Streit mit Kron) steigen richtig ein.
- **Vorhandene Tests weiten:** `tests/tale.test.ts` und `tests/sides.test.ts` prüfen Kamera, Satzlänge (150 Zeichen) und wer spricht, `tests/english.test.ts` die Übersetzung.
- **Im Browser mit echten Zeigern:** jede neue Szene, jede Spur, die Rückblende mit absichtlichen Fehlwürfen, Kapitel 10 gewonnen und verloren. Größen 390×844, 320×568, 844×390, 768×1024, 1280×800.
- **Grenzen:** höchstens 90 Zeichenaufrufe, 98 MB Bildspeicher, Wurfboni weiter höchstens 10 %.
- **Je Phase:** Typprüfung, alle Tests (heute 1.812), Build, danach ein Blick auf die Live-Seite.
- **Dein Teil:** die Geschichte auf dem S26 spielen und sagen, wo es hakt oder ein Witz nicht zündet.

Zu Beginn kopiere ich diesen Plan nach `docs/plan-teil6.md` und hake dort ab.
