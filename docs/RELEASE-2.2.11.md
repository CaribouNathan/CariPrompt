## CariPrompt 2.2.11 — rechercher et remplacer, raccourcis ⌘⌃, page Réglages

Prompteur multi-écrans **gratuit et open source** pour **macOS, Windows et Linux**.

### Rechercher et remplacer
**⌘F** (Ctrl+F sous Windows et Linux) ouvre une barre au-dessus du script. La recherche ignore la casse et les accents, surligne toutes les occurrences et les compte ; **⏎** et **⇧⏎** passent de l'une à l'autre. « Remplacer » et « Tout remplacer » s'annulent chacun d'un seul ⌘Z, et les couleurs de locuteur suivent le texte.

### Sur macOS, ⌘⌃ remplace ⌘⇧
Ouvrir un projet (⌘⌃O), plein écran du prompteur (⌘⌃F), exporter (⌘⌃E), fenêtre de sortie (⌘⌃D), suivi vocal (⌘⌃T), enregistrement (⌘⌃R). ⌘⇧Z reste « rétablir ». **Windows et Linux gardent Ctrl+Maj.**

### Page Réglages
**⌘,** (Ctrl+,) ou la roue dentée en bas de la colonne de gauche : apparence, langue, **couleur d'accent** — huit pastilles système et une couleur libre —, **logo de l'application** remplaçable et rétablissable, vérification des mises à jour, À propos. Le bouton ☰ n'a plus qu'une entrée « Réglages… » à la place des sous-menus Apparence et Langue.

À la première ouverture, l'interface prend la langue du système.

### Quel fichier choisir ?
| Système | Fichier |
|---|---|
| Mac Apple Silicon (M1 et suivants) | `CariPrompt-2.2.11-macOS-AppleSilicon.dmg` |
| Mac, sans image disque | `CariPrompt-2.2.11-macOS-AppleSilicon.zip` |
| Windows 10 / 11 Intel ou AMD, avec installation | `CariPrompt-2.2.11-Windows-Setup.exe` |
| Windows 10 / 11 Intel ou AMD, sans installation | `CariPrompt-2.2.11-Windows-Portable.exe` |
| Linux x86_64 | `CariPrompt-2.2.11-Linux-x86_64.AppImage` |
| Windows 11 ARM64 (Snapdragon, machine virtuelle sur Mac Apple Silicon) | `CariPrompt-2.2.11-Windows-ARM64-Setup.exe` ou `-Portable.exe` — **sans transcription ni suivi vocal** |
| Linux ARM64 (Raspberry Pi 64 bits, machine virtuelle ARM, Asahi) | `CariPrompt-2.2.11-Linux-arm64.AppImage` |

Un binaire x86_64 ne démarre pas sur un processeur ARM, quel que soit le format : sur une machine ARM, prenez les fichiers `-ARM64-` ou `-arm64`. La bibliothèque de reconnaissance vocale n'est pas publiée pour Windows ARM64 : sur cette cible, **la transcription des prises et le suivi vocal sont indisponibles**, tout le reste fonctionne.

**Mac Intel** : pas de paquet prêt à l'emploi ; `MAC_ARCHS=x64 npm run dist:mac`.

Sur Fedora et dérivés, les AppImage demandent FUSE 2 : `sudo dnf install fuse`, ou lancement avec `--appimage-extract-and-run`.

Vos textes, réglages, prises et préréglages sont conservés. Sommes de contrôle dans `SHA256SUMS.txt`.

### ⚠️ Application non signée
CariPrompt n'est pas signé avec un certificat Apple ou Microsoft (payants). Un avertissement s'affiche au premier lancement :
- **macOS** : Réglages Système › Confidentialité et sécurité › **Ouvrir quand même**, ou `xattr -cr /Applications/CariPrompt.app`
- **Windows** : **Informations complémentaires** › **Exécuter quand même**. Sur une installation neuve de Windows 11, **Smart App Control** peut bloquer l'application **sans message** : Sécurité Windows › Contrôle des applications et du navigateur.

Détails dans le [README](https://github.com/CaribouNathan/CariPrompt#installation--application-non-signée). Historique complet dans le [CHANGELOG](https://github.com/CaribouNathan/CariPrompt/blob/main/CHANGELOG.md).
