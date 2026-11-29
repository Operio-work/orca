---
title: Utiliser ORCA Free
nav: Premier agent
description: Démarrez un agent, utilisez les routines et gardez votre panneau ORCA local en sécurité.
---

## Démarrer votre premier agent {#first-agent}

1. Assurez-vous que l’outil d’agent choisi est installé et connecté sur le même ordinateur qu’ORCA.
2. Ouvrez le panneau ORCA et choisissez **Nouveau**.
3. Donnez un nom à l’agent, choisissez un agent et un dossier, puis sélectionnez **Démarrer**.
4. Quand son terminal s’ouvre, tapez la tâche à accomplir. Suivez son état sur la carte.

Ouvrez l’agent pour lire ses messages ou pour répondre quand il vous pose une question. L’état **Attend votre action** signifie qu’il attend votre réponse.

## Utiliser les routines {#routines}

Ouvrez **Routines** pour voir les routines disponibles. Vous pouvez lancer une routine à la demande avec **Lancer**. Une routine peut créer un rapport ou un brouillon. Examinez son résultat avant de l’utiliser ailleurs. Approuver un brouillon de routine gratuite le marque seulement comme approuvé : ORCA ne l’envoie, ne le publie ni ne le courriel à votre place.

## Utiliser ORCA sur votre téléphone {#phone}

ORCA Free fonctionne sur votre propre ordinateur. Demandez à une personne technique de confiance de configurer un accès privé par téléphone. Une fois l’accès prêt, ouvrez l’adresse ORCA dans le navigateur de votre téléphone. Vous pouvez activer les **Alertes sur téléphone** si votre navigateur prend en charge les notifications.

## Adopter de bonnes habitudes de sécurité {#safety}

- Ne donnez à un agent que l’accès dont il a besoin pour sa tâche.
- Lisez les demandes d’autorisation d’un outil ou du terminal avant de les accepter.
- Gardez le panneau sur votre propre ordinateur ou sur un réseau privé de confiance.
- Rappelez-vous que quiconque peut utiliser votre compte d’ordinateur peut aussi utiliser son panneau ORCA.

> [!technical]
> ORCA n’a pas de connexion d’utilisateur locale. Il écoute sur localhost par défaut. L’accès privé par téléphone peut passer par Tailscale en HTTPS ou par un tunnel SSH. N’exposez jamais le panneau par redirection de port sur votre routeur. Lisez le [modèle de sécurité dans le README](https://github.com/operio-work/orca#security-model) avant de modifier les réglages réseau.
