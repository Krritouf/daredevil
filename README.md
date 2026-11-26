# Casse-Cou

Un cascadeur casqué et trop sûr de lui se fait expédier à coups de batte, de club de golf ou
de canon. Il rebondit, il gémit, il rapporte des sous, et on lui achète des gadgets pour qu'il
aille toujours plus loin. Objectif : la fête foraine, à 5 km.

## Où en est le jeu

**Il n'y a pour l'instant qu'un prototype**, dans `prototype/`. Il a été construit en une
séance le 2026-11-26 pour vérifier que la boucle « lancer, gagner un peu, acheter, relancer
plus loin » est amusante. Verdict après une partie : « c'est sympa ».

Il ne sert que de référence. La suite va beaucoup plus loin, côté graphismes comme côté
gameplay, et repart de zéro sur une vraie base de projet : Vite + TypeScript, des tests, puis
Android. Le code du prototype n'y sera pas recopié tel quel.

| Fichier | Contenu |
|---------|---------|
| `design/game-brief.md` | La fiche du jeu : le pitch, la boucle, les fonctionnalités, ce qui est hors périmètre |
| `prototype/index.html` | Le prototype jouable : ouvrir le fichier dans un navigateur, sans serveur |
| `prototype/config.js` | Toutes les valeurs de réglage du prototype (physique, lanceurs, prix, objets) |
| `prototype/evidence/` | Les captures et les vérifications faites au moment de la construction |

## Le prototype en bref

- **Lanceurs :** la batte se joue au timing. Le club de golf (débloqué à 300 m) et le canon
  (débloqué à 1 000 m) se jouent en deux temps : l'angle, puis la puissance.
- **En vol :** Espace ou tap à droite pour un tir de confettis, Flèche haut ou maintenir à
  gauche pour planer.
- **Au sol :** le trampoline, le ressort et le ventilateur aident, la boue et la botte de foin
  freinent.
- **Argent :** chaque essai en rapporte selon la distance, avec en plus les pièces ramassées
  et un bonus de record.
- **Marché :** six améliorations à 8 niveaux (Gros bras, Fusil à confettis, Casque à ressort,
  Cape, Aimant à pièces, Parachute-planeur).
- **Sauvegarde :** la progression est gardée dans le navigateur. N sur l'écran titre repart de
  zéro, et `?fresh=1` dans l'adresse ignore la sauvegarde.
