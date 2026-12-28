# STS2 Decktracker

Lokaler Live-Decktracker für **Slay the Spire 2**.

> **Hinweis:** Dieses Projekt befindet sich noch in Entwicklung. Funktionen, Erkennung und Empfehlungen können sich ändern oder in einzelnen Spielsituationen unvollständig sein.

Verbesserungsvorschläge sind willkommen. Bitte dafür ein [Issue](https://github.com/Miroposa/sts2-decktracker/issues) anlegen und möglichst beschreiben, was passiert ist, was du erwartet hast und welche Spielsituation offen war.

Dies ist ein inoffizielles Fan-Projekt und steht in keiner Verbindung zu Mega Crit. Slay the Spire 2, die Kartentexte und die Spielgrafiken gehören den jeweiligen Rechteinhabern.

## Was der Tracker macht

- Folgt einem laufenden Run, sobald Slay the Spire 2 gestartet ist.
- Liest Deck, Relikte, Tränke, Gold und Aufstieg aus dem lokalen Spielstand.
- Erkennt Kämpfe, Shops, Ereignisse, Kartenvorschläge und Entfernen-Bildschirme.
- Gibt Einsteiger-Empfehlungen zu Karten, Ereignissen, Shop-Käufen und Kämpfen.
- Zeigt Deckguides und aktualisiert sie beim Start, wenn eine Verbindung besteht.
- Enthält ein Kompendium für Karten, Relikte, Tränke und das Bestiarium.
- Zeigt Run-Historie und Charakter-Statistik aus den lokalen Spielständen.
- Kann zwischen Deutsch und Englisch umschalten.

Der Tracker speichert seinen eigenen Cache unter `%APPDATA%\STS2-Decktracker`. Spielstände und das Spiellog bleiben im lokalen Slay-the-Spire-2-Ordner unter `%APPDATA%\SlayTheSpire2`.

## Voraussetzungen

- Windows
- Eine eigene Installation von Slay the Spire 2 über Steam
- Für den Start aus dem Quellcode: [Node.js](https://nodejs.org/) mit npm
- Für die lokale Bildvorbereitung: Python 3 mit [Pillow](https://pypi.org/project/pillow/)

Der Tracker liest Texte und Bilder aus deiner eigenen Installation. Diese Dateien sind nicht Teil des Repositories.

Standardmäßig sucht er das Spiel hier:

```text
C:\Program Files (x86)\Steam\steamapps\common\Slay the Spire 2
C:\Program Files\Steam\steamapps\common\Slay the Spire 2
```

Liegt das Spiel woanders, kann der Ordner über die Umgebungsvariable `STS2_GAME_PATH` gesetzt werden.

## Start aus dem Quellcode

```powershell
npm install
npm start
```

Beim ersten Start bereitet der Tracker Katalog und Bilder lokal vor. Danach kann `STS2-Decktracker.bat` verwendet werden, sofern bereits ein Build vorhanden ist. Sonst startet die Batch-Datei Electron aus `node_modules`.

## Windows-Build erzeugen

```powershell
npm install
npm run pack
```

Der entpackte Build liegt danach unter `release\win-unpacked\STS2 Decktracker.exe`.

```powershell
npm run dist
```

Zusätzlich entsteht eine portable Datei unter `release\STS2-Decktracker.exe`.

## Bedienung

1. Tracker starten.
2. Slay the Spire 2 über Steam starten.
3. Im Tracker den Bereich **Live-Run** öffnen.

Während eines Runs zeigt der Tracker den aktuellen Charakter, Deck, Relikte und Tränke. Bei einem Kartenvorschlag erscheint eine Empfehlung. Im Kampf zeigt er den Gegner, Hinweise und passende Karten aus dem aktuellen Deck.

Weitere Bereiche:

- **Deckguides:** Community-Builds und Einsteigerhinweise
- **Kompendium:** Karten, Relikte, Tränke und Gegner
- **Run-Historie:** abgeschlossene lokale Runs
- **Charakter-Statistik:** Siege, Spielzeit und Bestwerte

Ein pausierter Solo-Run bleibt in `current_run.save` erhalten. Wenn danach ein neuer Mehrspieler-Run beginnt, wechselt der Tracker auf den Mehrspieler-Run. Nach dessen Ende kann er wieder zum gespeicherten Solo-Run zurückkehren.

## Netzwerk

Ohne Internet bleibt der Tracker lokal nutzbar, soweit Katalog und Bilder schon vorbereitet sind. Mit Verbindung kann er zusätzlich laden:

- Kartens-, Relikt-, Trank- und Gegnerwerte von Spire Codex
- aktuelle Community-Deckguides
- fehlende Bilder, wenn sie lokal nicht gefunden wurden

Es werden keine Spielstände hochgeladen.

## Bekannte Grenzen

- Die Erkennung hängt vom Spiellog, vom Spielstand und teilweise von der Bildschirmerkennung ab.
- Einzelne Karten, Relikte oder Gegner können noch ohne Bild oder mit unvollständigem Text erscheinen.
- Mehrspieler-Runs werden aus dem Protokoll rekonstruiert und sind weniger vollständig als Solo-Spielstände.
- Empfehlungen sind Hilfen für den Einstieg, keine Garantie für einen Sieg.
- Nach einem Spielupdate erkennt der Tracker beim nächsten Start die neue Version, verwirft den Bild- und Codex-Cache und baut Katalog und Bilder neu auf.
- Wenn die Entwickler das Format von Spielstand oder Protokoll ändern, kann die Live-Erkennung trotzdem eine Anpassung brauchen.

## Verbesserungsvorschläge

Kommentare und Verbesserungsvorschläge bitte als Issue schreiben. Hilfreich sind:

- Spielversion
- Solo oder Mehrspieler
- welcher Bildschirm offen war
- was der Tracker angezeigt hat
- was stattdessen hätte erscheinen sollen

## English summary

STS2 Decktracker is an unofficial local companion for Slay the Spire 2. It is still in development. It reads your own game install, save files and game log, then shows live deck tracking, beginner advice, deck guides, a compendium, run history and character stats. Game assets are not included in this repository. Suggestions are welcome as GitHub issues.
