---
title: Ayuda y solución de problemas
nav: Ayuda
description: Resuelve problemas comunes de inicio de sesión, del panel, de alertas al teléfono y de instalación local.
---

## Inicio de sesión gestionado {#managed-sign-in}

Si tu correo y tu contraseña no funcionan, revisa que no haya errores al escribirlos y asegúrate de usar la cuenta a la que te invitaron. Las invitaciones son de un solo uso y pueden vencer. Si necesitas una nueva, pide a la persona que te invitó que te envíe otra. Si tu cuenta está deshabilitada, contacta a Operio en [operio.work/es/orca](https://operio.work/es/orca).

## Faltan controles {#missing-controls}

Tu panel muestra solo las acciones permitidas por el rol y la configuración de tu cuenta. Los lectores del cliente no pueden administrar el acceso a modelos ni el conocimiento, invitar usuarios ni aprobar borradores. Si eres administrador del cliente y esperabas un control que no aparece, pregunta a tu contacto de Operio si la función está habilitada para tu cuenta.

## No aparecen las alertas al teléfono {#alerts}

Revisa que las notificaciones estén permitidas para el sitio de ORCA en la configuración de tu navegador y de tu dispositivo. En iPhone, agrega ORCA a tu pantalla de inicio antes de activar las alertas. Si las alertas siguen sin funcionar, prueba con la misma cuenta en un navegador compatible.

## ORCA Free no abre {#free-open}

Revisa que ORCA esté corriendo y luego ábrelo en un navegador de la computadora donde lo instalaste. Si reiniciaste tu computadora, es posible que haya que volver a iniciar ORCA.

> [!technical]
> Abre `http://127.0.0.1:7171` en la computadora donde está instalado ORCA. Ejecuta `operio-orca doctor` en una terminal para revisiones de instalación y correcciones sugeridas. `operio-orca status` revisa si el servicio está corriendo; `operio-orca logs` muestra los registros recientes del servicio. WSL2 sin systemd puede requerir volver a iniciar ORCA después de que Ubuntu se reinicie.

## ¿Necesitas más ayuda? {#contact}

Para ayuda con ORCA Gestionado, contacta a Operio en [operio.work/es/orca](https://operio.work/es/orca). Para ORCA Free, consulta el [README del proyecto](https://github.com/operio-work/orca) y las [notas de seguridad](https://github.com/operio-work/orca/blob/main/SECURITY.md).
