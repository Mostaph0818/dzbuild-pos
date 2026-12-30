<p align="center">
  <a href="README.md">English</a> · <b>Français</b> · <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/mizanpos-logo-horizontal.svg">
    <img src="assets/brand/mizanpos-logo-horizontal.svg" alt="mizanpos" width="420">
  </picture>
</p>

<p align="center">Un projet de <b>Mostaph0818</b></p>

<h3 align="center">Ma caisse pour les commerces algériens : vendre vite, stock carré, hors ligne.</h3>

<p align="center">
  <a href="https://github.com/Mostaph0818/dzbuild-pos/actions/workflows/ci.yml"><img src="https://github.com/Mostaph0818/dzbuild-pos/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/Mostaph0818/dzbuild-pos/releases"><img src="https://img.shields.io/github/v/release/Mostaph0818/dzbuild-pos?label=version&color=2EA043" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0--or--later-blue" alt="Licence : GPL-3.0-or-later"></a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/langues-ar%20%C2%B7%20fr%20%C2%B7%20en-FFC300" alt="Arabe, français, anglais">
</p>

<p align="center">
  <img src="assets/screenshots/settings-ar.png" alt="Page des réglages de mizanpos, interface en arabe, thème sombre" width="820">
</p>

J'ai construit mizanpos pour la réalité d'un comptoir algérien : douchette, tiroir-caisse,
clients qui achètent à crédit (kridi) et papiers qui doivent suivre la loi algérienne. C'est un
logiciel Windows qui gère caisse, stock, crédit client, fournisseurs et factures en arabe, français
et anglais — sans internet, sans compte et sans abonnement. Vos données restent sur votre PC.

## Télécharger

Les installateurs sont dans les [Releases GitHub](https://github.com/Mostaph0818/dzbuild-pos/releases).

| Installateur | Pour |
| --- | --- |
| 64 bits | La plupart des PC (Windows 10 ou 11, 64 bits). Installe WebView2 s'il manque. |
| 32 bits | Les PC plus anciens sous Windows 10 32 bits. |
| Hors ligne (64 ou 32 bits) | Les PC sans internet. WebView2 est inclus, le fichier se copie sur une clé USB. |

Chaque version fournit un fichier `SHA256SUMS.txt` pour vérifier le téléchargement.

> [!NOTE]
> Les installateurs ne sont pas encore signés. Windows SmartScreen peut afficher « Windows a protégé
> votre ordinateur ». Cliquez sur **Informations complémentaires**, puis **Exécuter quand même**,
> seulement si le fichier vient de ce dépôt et que son SHA-256 correspond.

## Pourquoi je l'ai fait ainsi

Un commerce ne doit pas arrêter de vendre parce qu'internet tombe ou qu'un abonnement expire.
mizanpos ne se lie donc à aucun site, se paie une seule fois pour la vie après un essai gratuit d'un jour, et garde catalogue, stock, ventes et
sauvegardes sur ce PC.

## Fonctionnalités

- **Caisse** : vente au clavier et à la douchette, paiements multiples, droit de timbre et rendu
  calculés en direct, tickets en attente, retours et échanges, sessions de caisse jusqu'au Z.
- **Stock** : journal des mouvements non modifiable, inventaires, transferts, lots et péremption
  (FEFO), numéros de série et IMEI, CMUP.
- **Clients et kridi** : vente à crédit avec plafond, versements avec reçu numéroté, relevés,
  ancienneté des créances, fidélité et bons d'achat.
- **Achats** : bons de commande, réceptions partielles, factures et règlements fournisseurs, retours.
- **Documents et fiscalité** : devis, proformas, bons de livraison, factures et avoirs à numérotation
  continue, mentions du décret 05-468, journal d'audit chaîné, 60 rapports dont TVA, timbre et aide
  G50, archive fiscale avec manifeste SHA-256.
- **Impression et matériel** : imprimantes ESC/POS, factures A4/A5 et PDF, étiquettes TSPL et ZPL,
  balances, tiroir-caisse, afficheur client.
- **Plusieurs caisses** : un PC principal et des caisses en réseau local. Une caisse continue de
  vendre si le réseau tombe.
- **Import et export** : Excel (xlsx, xls, ods) et CSV, y compris les anciens encodages Windows.
- **Modèles métier** : 25 modèles d'activité (restaurant, pharmacie, boucherie, téléphonie, gros,
  bijouterie, etc.).

**Ce qu'il ne fera pas** : factures fictives, stock caché, suppression de ventes. C'est illégal en
Algérie. Une erreur se corrige par un avoir ou un retour.

## Compiler

Voir la section « Build from source » du [README anglais](README.md#build-from-source).

## Contribuer

mizanpos est mon projet (Mostaph0818) et je le maintiens. Code, traductions et retours sur le matériel sont les
bienvenus : lisez [CONTRIBUTING.md](CONTRIBUTING.md) (en anglais). Questions dans les
[Discussions](https://github.com/Mostaph0818/dzbuild-pos/discussions). Pour une faille de sécurité,
suivez [SECURITY.md](SECURITY.md), jamais de ticket public.

## Licence

Logiciel libre sous [GNU GPL version 3 ou ultérieure](LICENSE).

Based on DZBuild POS. Not affiliated with DZBuild. « DZBuild » et son logo sont des marques de DZBuild, non couvertes par la licence : voir [TRADEMARKS.md](TRADEMARKS.md).

Liens : [Releases GitHub](https://github.com/Mostaph0818/dzbuild-pos/releases)
