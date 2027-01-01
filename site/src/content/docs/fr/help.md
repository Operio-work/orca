---
title: Aide et dépannage
nav: Aide
description: Réglez les problèmes courants de connexion, de panneau, d’alertes sur téléphone et d’installation locale.
---

## Connexion au service géré {#managed-sign-in}

Si votre courriel et votre mot de passe ne fonctionnent pas, vérifiez les fautes de frappe et assurez-vous d’utiliser le compte auquel vous avez été invité. Les invitations sont à usage unique et peuvent expirer. Au besoin, demandez une nouvelle invitation à la personne qui vous a invité. Si votre compte est désactivé, communiquez avec Operio à [operio.work/fr/orca](https://operio.work/fr/orca).

## Contrôles manquants {#missing-controls}

Votre panneau affiche les actions permises par le rôle et la configuration de votre compte. Les lecteurs clients ne peuvent pas gérer l’accès aux modèles ni les connaissances, inviter des utilisateurs ou approuver les brouillons. Si vous êtes administrateur client et qu’un contrôle attendu manque, demandez à votre contact Operio si la fonctionnalité est activée pour votre compte.

## Les alertes sur téléphone n’apparaissent pas {#alerts}

Vérifiez que les notifications sont autorisées pour le site ORCA dans les réglages de votre navigateur et de votre appareil. Sur iPhone, ajoutez ORCA à votre écran d’accueil avant d’activer les alertes. Si les alertes ne fonctionnent toujours pas, essayez le même compte dans un navigateur pris en charge.

## ORCA Free ne s’ouvre pas {#free-open}

Vérifiez qu’ORCA est en marche, puis ouvrez-le dans un navigateur sur l’ordinateur où vous l’avez installé. Si vous avez redémarré votre ordinateur, il faudra peut-être relancer ORCA.

> [!technical]
> Ouvrez `http://127.0.0.1:7171` sur l’ordinateur où ORCA est installé. Exécutez `operio-orca doctor` dans un terminal pour les vérifications d’installation et les correctifs suggérés. `operio-orca status` vérifie si le service fonctionne; `operio-orca logs` affiche les journaux récents du service. Avec WSL2 sans systemd, il faudra peut-être relancer ORCA après un redémarrage d’Ubuntu.

## Besoin d’aide de plus ? {#contact}

Pour de l’aide avec ORCA géré, communiquez avec Operio à [operio.work/fr/orca](https://operio.work/fr/orca). Pour ORCA Free, consultez le [README du projet](https://github.com/operio-work/orca) et les [notes de sécurité](https://github.com/operio-work/orca/blob/main/SECURITY.md).
