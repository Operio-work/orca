---
title: Instalar ORCA Free
nav: Instalar ORCA
description: Instala, revisa, actualiza, respalda o elimina la app ORCA autoalojada.
---

## Antes de instalar {#before}

ORCA Free funciona en Linux, macOS o Windows mediante WSL2. Necesitas Node.js 20 o más reciente y una cuenta con una de las herramientas de agentes compatibles. El instalador no necesita permisos de administrador en Linux o macOS.

## Instalar en Linux o macOS {#install}

Abre la Terminal y ejecuta:

```bash
curl -fsSL https://make.operio.work/install.sh | bash
```

Cuando termine, abre `http://127.0.0.1:7171` en tu navegador. Para instalar desde una copia del código fuente, usa las instrucciones del README del proyecto.

## Instalar en Windows con WSL2 {#windows}

1. En PowerShell, instala Ubuntu con `wsl --install -d Ubuntu`.
2. Abre Ubuntu desde el menú Inicio.
3. En su terminal, ejecuta el comando de instalación de Linux de arriba.

ORCA corre dentro de Ubuntu. Si el instalador dice que systemd está apagado, puedes iniciar ORCA ejecutando `operio-orca start` después de reiniciar Windows. El instalador muestra los pasos para activar systemd si quieres que ORCA arranque junto con Ubuntu.

## Revisar y actualizar {#check-update}

En una terminal, ejecuta `operio-orca doctor` para revisar la instalación y ver las correcciones sugeridas. Ejecuta `operio-orca update` para actualizar ORCA y su entorno de ejecución incluido al mismo tiempo. Usa `operio-orca status` para ver si está corriendo.

## Haz una copia de seguridad de tu configuración {#backup}

Ejecuta `operio-orca backup` para crear un archivo protegido en la carpeta actual. Incluye tu configuración, rutinas, borradores, bitácora y claves de alertas al teléfono, pero no los registros. Agrega una ruta de archivo después de `backup` para elegir dónde guardarlo. Guarda el archivo en un lugar seguro. Para restaurarlo, detén el panel y ejecuta `operio-orca restore FILE` con la ruta del archivo.

## Desinstalar {#uninstall}

Ejecuta `operio-orca uninstall` para eliminar la app y conservar su configuración. Agrega `--purge` solo si también quieres borrar la configuración y los datos guardados de ORCA. Revisa la salida del comando antes de confirmar.

> [!technical]
> ORCA escucha en tu propia computadora y no tiene pantalla de inicio de sesión. No lo expongas directamente a internet. Para acceder desde el teléfono, usa una conexión privada como Tailscale o un túnel SSH; consulta la sección de seguridad en el [README del proyecto](https://github.com/operio-work/orca#use-it-from-your-phone).

ORCA funciona sobre herdr (Apache-2.0).
