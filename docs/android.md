# Die Android-App

Das ganze Spiel steckt in der App, verpackt mit [Capacitor](https://capacitorjs.com) 9. Sie braucht kein Internet, keinen Server und nichts von GitHub.

## Werkzeuge

Nichts davon wird installiert. Alles liegt in `C:\Meine Projekte\tools\android` (oder dort, wohin `DART_ANDROID` zeigt) und lässt sich einfach löschen.

| Ordner | Was | Woher |
|---|---|---|
| `jdk-21…` | Temurin Java 21, ZIP entpackt | https://adoptium.net/temurin/releases/?version=21 |
| `sdk/cmdline-tools/latest` | „Command line tools only“, Inhalt des Ordners `cmdline-tools` | https://developer.android.com/studio#command-tools |
| `sdk/…` | Plattform 37 und Build-Tools, holt `npm run app:einrichten` | Google |
| `gradle` | Gradle 9.8.2 und Bausteine, kommen beim ersten Bauen | gradle.org, Google, Maven |

## Befehle

| Befehl | Ergebnis |
|---|---|
| `npm run app:einrichten` | Lädt die Bausteine. Googles Lizenz muss ein Mensch lesen und annehmen |
| `npm run app:test` | `ausgabe/dart-strike-…-test.apk` zum Ausprobieren, mit dem Testschlüssel von Android |
| `npm run app:schluessel` | Legt den eigenen Schlüssel an, in `Dokumente\Dart-Strike-Schluessel`. Nie ins Repo |
| `npm run app:store` | AAB für den Play Store und APK, mit dem eigenen Schlüssel. Fragt nach dem Passwort |

Die Fassung steht nur in `package.json`. Aus `1.2.3` wird der Versionscode `10203`, er muss mit jedem Hochladen steigen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `capacitor.config.json` | Kennung `com.dartstrike.publegends`, Name, Leisten |
| `android/` | Das Android-Projekt: Symbol, Startbild, Rechte |
| `android/…/GeraetPlugin.java` | Bildschirm wach halten, Dateien teilen. Das kann die Web-Ansicht nicht selbst |
| `src/native.ts` | Die Gegenseite im Spiel, dazu Zurück-Taste und Leisten |
| `tools/android/` | Die Befehle von oben |

`isNativeApp()` blendet aus, was nur im Browser Sinn ergibt: Installieren, Offline-Speicher und Werbewände.

## Weiter zum Store

Die Anleitung von A bis Z liegt in [playstore/anleitung.pdf](playstore/anleitung.pdf).
