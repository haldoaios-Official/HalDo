# HalDo App-Module

Hier liegen die eigenständigen App-Quellen nach stabiler App-ID gruppiert. Jeder Unterordner besitzt genau eine aktive Implementierung sowie nur die tatsächlich benötigten Worker-/Hilfsdateien.

- `music-studio-pro/` – Musikstudio und lokale Projekt-Portabilität
- `video-studio-pro/` – Videostudio
- `fitness-pro/` – Fitness-Sessions mit dem bestehenden lokalen Datenvertrag `haldo_fitness_v1`

Die zentrale Haupt-Shell bleibt die Repository-Root-Datei `index.html`. Neue Apps werden erst nach Bestands-/Duplikatprüfung, Migration der aktiven Implementierung und einem nachgewiesenen Launcher-/Browser-Test ergänzt. Die alte Inline-Version wird nach erfolgreicher Migration entfernt, damit keine zweite aktive Quelle entsteht.
