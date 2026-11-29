---
title: Installer ORCA Free
nav: Installer ORCA
description: Installez, vérifiez, mettez à jour, sauvegardez ou désinstallez l’application ORCA auto-hébergée.
---

## Avant d’installer {#before}

ORCA Free fonctionne sous Linux, macOS ou Windows avec WSL2. Il vous faut Node.js 20 ou plus récent et un compte auprès de l’un des outils d’agents pris en charge. L’installateur n’a pas besoin de droits d’administrateur sous Linux ou macOS.

## Installer sous Linux ou macOS {#install}

Ouvrez Terminal et exécutez :

```bash
curl -fsSL https://make.operio.work/install.sh | bash
```

Une fois l’installation terminée, ouvrez `http://127.0.0.1:7171` dans votre navigateur. Pour installer à partir d’une copie du code source, suivez les instructions du README du projet.

## Installer sous Windows avec WSL2 {#windows}

1. Dans PowerShell, installez Ubuntu avec `wsl --install -d Ubuntu`.
2. Ouvrez Ubuntu depuis le menu Démarrer.
3. Dans son terminal, exécutez la commande d’installation Linux ci-dessus.

ORCA fonctionne dans Ubuntu. Si l’installateur indique que systemd est désactivé, vous pouvez démarrer ORCA en exécutant `operio-orca start` après un redémarrage de Windows. L’installateur affiche les étapes pour activer systemd si vous voulez qu’ORCA démarre avec Ubuntu.

## Vérifier et mettre à jour {#check-update}

Dans un terminal, exécutez `operio-orca doctor` pour vérifier l’installation et voir les correctifs suggérés. Exécutez `operio-orca update` pour mettre à jour ORCA et son environnement d’exécution inclus en même temps. Utilisez `operio-orca status` pour voir s’il fonctionne.

## Sauvegarder vos réglages {#backup}

Exécutez `operio-orca backup` pour créer une archive protégée dans le dossier courant. Elle comprend vos réglages, vos routines, vos brouillons, votre journal et vos clés d’alertes sur téléphone, mais pas les journaux. Ajoutez un chemin de fichier après `backup` pour choisir où l’enregistrer. Gardez l’archive en lieu sûr. Pour la restaurer, arrêtez le panneau et exécutez `operio-orca restore FILE` avec le chemin de l’archive.

## Désinstaller {#uninstall}

Exécutez `operio-orca uninstall` pour retirer l’application et conserver vos réglages. Ajoutez `--purge` seulement si vous voulez aussi supprimer les réglages et les données enregistrées d’ORCA. Vérifiez le résultat de la commande avant de confirmer.

> [!technical]
> ORCA écoute sur votre propre ordinateur et n’a pas d’écran de connexion. Ne l’exposez pas directement à Internet. Pour un accès par téléphone, utilisez une connexion privée comme Tailscale ou un tunnel SSH. Voir la section sécurité du [README du projet](https://github.com/operio-work/orca#use-it-from-your-phone).

ORCA fonctionne sur herdr (Apache-2.0).
