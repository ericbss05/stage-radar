# design.md · Système « Relief » appliqué à Stage Radar

**Résumé.** Référence visuelle du produit : fond noir au hero de la landing, reste en cadre à filets fins, panneaux gris clair qui portent des fenêtres sombres en relief. **Une seule police (Inter), un seul accent orange, utilisé en petits détails.** L'application a un thème clair et un thème sombre ; en thème sombre, les fenêtres s'inversent (fenêtre claire sur fond sombre). Le comportement exact des écrans est dans `docs/maquette-vite/` (lecture seule) : ce fichier dit comment ça doit *avoir l'air*, la maquette dit comment ça *se comporte*.

Pour l'agent qui lit ce fichier : respecte §2 en priorité, utilise les jetons de §3 sans valeur codée en dur, ne sors des composants de §7 que si le besoin n'y est pas. Ne modifie jamais ce fichier sans demande explicite.

---

## 1. Ce qui est fixe

Structure en cadre, relief par ombres fines, une police, une règle d'accent, replis d'accessibilité, interface en français (code en anglais). Si l'accent ou la police change un jour : jetons §3 uniquement.

## 2. Principes (par ordre de priorité)

1. **Noir et blanc d'abord.** Le contraste vient des fenêtres sombres sur gris clair (et l'inverse en thème sombre).
2. **Le relief fait le travail.** Ombres en couches fines et liseré clair en haut des surfaces sombres, jamais de bordure épaisse.
3. **Une police, un accent.** La hiérarchie vient de la taille, de la graisse et de la couleur du texte.
4. **L'accent est un détail** (§4).
5. **Le verre flotte.** Il a toujours quelque chose derrière lui, jamais du blanc plat.
6. **Honnêteté de l'interface.** Données d'exemple signalées, aucun faux chiffre, aucune fausse preuve sociale, aucun logo de tiers sans accord. Le prénom, l'e-mail et le nom du décideur ne sont **jamais affichés** : seul son rôle l'est.

## 3. Jetons

Valeurs de référence (utilisées par la maquette) :

| Jeton | Valeur | Usage |
|---|---|---|
| `paper` | `#ffffff` | fonds clairs |
| `ink` | `#0b0b0c` | texte, hero, sections noires |
| `ink-soft` | `#6e6e73` | texte secondaire sur clair |
| `panel` | `#f3f3f4` | panneaux gris |
| `win` | `#121214` | fenêtres sombres, fond du thème sombre |
| `accent-300` | `#ffb57a` | accent clair (erreur sur sombre, tampon « garder » en sombre) |
| `accent-500` | `#ff6b1a` | accent principal |
| `accent-700` | `#b8430a` | accent sur fond clair (texte d'état) |

- Police : `Inter`, graisses 400 / 500 / 600 uniquement, **auto-hébergée** (`next/font`), jamais depuis un CDN (RGPD : l'adresse IP du visiteur).
- Rayons : 8, 12, 20, 24 (fenêtres, cartes à glisser), 28 (panneaux), pilule 999.
- Ombre claire : `0 1px 0 #fff inset, 0 0 0 1px rgb(11 11 12/.05), 0 1px 2px rgb(11 11 12/.06), 0 6px 16px -6px rgb(11 11 12/.10), 0 24px 48px -24px rgb(11 11 12/.20)`.
- Ombre sombre : `inset 0 1px 0 rgb(255 255 255/.14), inset 0 0 0 1px rgb(255 255 255/.07), 0 12px 24px -8px rgb(11 11 12/.35), 0 40px 80px -30px rgb(11 11 12/.55)`.
- Espacement : grille de 8 px. Sections : `clamp(4rem, 9vw, 7rem)` en hauteur, `clamp(1rem, 4vw, 3rem)` sur les côtés.
- Définis ces jetons **une seule fois** (variables CSS + config Tailwind selon la version du dépôt, à vérifier) ; aucun hexadécimal dans les composants.

**Contrastes (WCAG, 4,5 minimum pour le texte courant)**

| Texte | Fond | Rapport | Verdict |
|---|---|---|---|
| blanc | ink | 19,7 | ok |
| blanc 65 % | win | 8,25 | ok |
| blanc 55 % | win | 6,17 | minimum pour du texte secondaire sombre |
| blanc 45 % | win | 4,55 | limite : éviter |
| ink-soft | paper | 5,07 | ok |
| ink-soft | panel | 4,57 | ok |
| ink | accent-500 | 6,9 | ok |
| blanc | accent-500 | 2,85 | **interdit** |
| accent-500 | paper | 2,85 | décoratif seulement |

Le texte posé sur l'accent est toujours `ink`.

## 4. Règle de l'accent

- **Autorisé :** points de 6 px des pastilles d'état, barre de 3 px sur l'élément sélectionné, piste du curseur, interrupteur actif, puces, point du logo, petite étiquette (texte `ink`), halo de l'arc du hero, tampon « Garder » (texte accent-700, bordure accent-500).
- **Interdit :** bouton plein, titre, fond de section, texte accent sur fond clair, plus de quelques points par écran.
- **Erreur de formulaire :** accent-300 sur fond sombre, accent-700 sur fond clair.
- **L'état n'est jamais porté par la couleur seule** : le mot est écrit à côté du point.

## 5. Typographie

| Rôle | Taille | Graisse | Interlignage | Crénage |
|---|---|---|---|---|
| Titre hero | `clamp(2.5rem, 6vw, 4.5rem)` | 600 | 1,04 | -0,045 em |
| Titre de section | `clamp(2rem, 3.2vw, 2.5rem)` | 600 | 1,1 | -0,035 em |
| Titre de page (app) | `clamp(1.9rem, 3.4vw, 2.6rem)` | 600 | 1,08 | -0,04 em |
| Chiffre clé | `clamp(2rem, 4vw, 2.75rem)` | 600 | 1 | -0,04 em, `tabular-nums` |
| Corps | 16 px | 400 | 1,55 | 0 |
| Légende | 13 px | 400–500 | 1,45 | 0 |

- `text-wrap: balance` sur les titres, `pretty` sur les paragraphes.
- Français : espace insécable avant `:` `?` `»` et après `«`.

## 6. Relief, fenêtres et thème sombre

- `.card` : blanc + ombre claire. En sombre : blanc 5 % + liseré blanc 8 %.
- `.win` : fenêtre **inverse du thème** : sombre en thème clair, claire en thème sombre. Barre de titre avec 3 points neutres (jamais rouge, jaune, vert). Les couleurs internes passent par des variables locales (`--soft`, `--line`, `--chip`, `--fg`, `--btnbg`, `--btnfg`) pour que le contenu suive l'inversion sans règle par composant.
- Carte à glisser (radar) : blanc en clair, `#1c1c1f` en sombre ; la carte suivante est réduite (`scale(.95)`) et estompée.
- Thème : classe `dark` sur `<html>`, mémorisé en `localStorage` (`sr-theme`), valeur initiale = préférence système, appliqué **avant** le premier rendu (script en `<head>`) pour éviter le flash.
- **Verre** (nav flottante, bannière, notification) : `backdrop-filter: blur(28px) saturate(180%)`. Replis obligatoires : sans `backdrop-filter`, `prefers-reduced-transparency`, `prefers-contrast: more` (fonds pleins).

## 7. Composants (mapping shadcn/ui)

| Composant | Règle |
|---|---|
| Boutons | Pilule, 48 px (40 en petit), survol −1 px. **Un seul bouton plein par zone.** Variantes : blanc, ink, verre, fantôme. |
| Pastille d'état | Neutre, point de 6 px + **mot**. États du contact : en attente, en cours, en file, prêt, envoyé, introuvable, sans site. |
| Carte entreprise | Logo 16 px de rayon, score en barre fine (3 px), « Pourquoi elle est dans ton radar » en une phrase. |
| Dialog / Sheet | Fenêtre `.win`, fermeture à `Échap`, focus piégé (Radix). |
| Champ | Fond translucide, creux léger, étiquette toujours visible. |
| Interrupteur, onglets, curseur | Natifs ou Radix, accent à l'état actif. |
| Sidebar app | Variante « inset », liens avec barre d'accent de 3 px sur l'actif. |
| Notification | Pilule en bas au centre, 2,4 s, `role="status"`. |

**Chargement.** Tout contenu qui arrive en différé a un squelette de même dimension que le contenu final (pas de saut de mise en page) ; pulsation douce `pulse2` (1,4 s) ; une page entière qui charge utilise le composant `LoadingPage`, un bouton qui attend utilise `Spinner`. Mouvement réduit : pas de pulsation, état statique.

## 8. Mise en page

- Chaque section de landing : titre centré court, une phrase, panneau gris avec une fenêtre. Alterner clair et noir.
- Ruptures : 640, 768, 900, 1024 px. Mobile : marges réduites, fenêtres pleine largeur, boutons empilés. Cibles tactiles ≥ 40 px. Aucun défilement horizontal.

## 9. Accessibilité (obligatoire)

- Focus visible partout (2 px ; `ink` sur clair, blanc sur sombre ; inversé à l'intérieur d'une `.win`).
- Contrôles natifs ou Radix, jamais des `div` cliquables.
- Zones qui changent (statut de recherche de contact, quota) : `aria-live="polite"`.
- Le glisser du radar a toujours une alternative au clavier et des boutons « Garder » / « Passer ».
- `prefers-reduced-motion` : animations et transitions coupées.

## 10. Limites et décisions

- Inspiré de la structure d'un site existant ; textes, formes, ombres et code sont originaux. À savoir expliquer en entretien.
- Verre fait main en CSS : pas de réfraction réelle.
- Testé sur la maquette : Chrome, 390 et 1440 px. Non testé : Safari, Firefox.
- Jamais de logo, de nom de client ni de chiffre inventé sur une page publique : emplacement réservé et mention « exemple fictif ».