/** Datenschutz: im Spiel und als Seite für den Play Store, siehe `tools/playstore/datenschutz.mjs`. */
export const privacyDe = {
  title: 'Datenschutz',
  close: 'Verstanden',
  short: 'Dart Strike sammelt keine Daten über dich.',
  parts: [
    ['Was auf deinem Gerät bleibt', 'Spielstand, Einstellungen und der Name, den du eingibst, liegen nur auf deinem Gerät. Niemand sonst kann sie sehen, auch wir nicht.'],
    ['Was es nicht gibt', 'Kein Konto, keine Werbung, keine Käufe, keine Auswertung deines Verhaltens und keine Weitergabe an andere.'],
    ['Wenn du etwas teilst', 'Tippst du auf „Mitnehmen“ oder speicherst eine Zeitungsseite, entscheidest du selbst, wohin die Datei geht.'],
    ['Sicherung von Android', 'Hast du die Sicherung in deinem Handy eingeschaltet, kann Google den Spielstand in deinem eigenen Google-Konto mitsichern. Das stellst du in den Einstellungen von Android ein.'],
    ['Löschen', 'In den Optionen setzt „Alles zurücksetzen“ alles zurück. Mit der App verschwinden auch ihre Daten vom Gerät.'],
    ['Links nach draußen', 'Unter „Mitwirkende“ führen Links zu den Quellen der Musik und Geräusche. Dort gelten die Regeln dieser Seiten.']
  ] as readonly (readonly [string, string])[],
  web: ['Im Browser', 'Spielst du im Browser, sieht der Anbieter der Webseite wie bei jeder Seite deine IP-Adresse, um dir das Spiel zu schicken.'] as readonly [string, string],
  contact: ['Fragen?', 'Schreib an die E-Mail-Adresse auf der Store-Seite des Spiels.'] as readonly [string, string],
  asOf: 'Stand: 30. Dezember 2026'
};
