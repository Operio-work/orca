// What's new: one entry per release, newest first, in English and Spanish.
// Versions and dates come from CHANGELOG.md (see changelog.js). The build stops when the newest version
// in CHANGELOG.md has no entry here, so the What's new page and the home section can't fall behind.
// Pictures: static/shots/<id>-<lang>.webp, 1820x1120, light theme, from `operio-orca demo` (fictional data).

/** @typedef {{ en: string, es: string }} T */
/** @typedef {{ id: string, caption: T, alt: T }} Shot */
/** @typedef {{ title: T, body: T }} Item */
/** @typedef {{ version: string, title: T, items: Item[], shots?: Shot[], video?: string, also?: T }} Release */

/** @type {Release[]} */
export const RELEASES = [
  {
    version: '0.13.2',
    title: { en: 'Everything about an agent, beside its work', es: 'Todo sobre un agente, junto a su trabajo' },
    items: [
      {
        title: { en: 'A side panel on the agent page', es: 'Un panel lateral en la página del agente' },
        body: {
          en: 'Team, History and Settings sit in a column next to the conversation (and the agent chat, where chat is on), so you never lose sight of what the agent is doing. Settings is one clear row per setting.',
          es: 'Equipo, Historial y Ajustes están en una columna junto a la conversación (y el chat del agente, donde el chat está activo), así nunca pierdes de vista lo que hace el agente. Ajustes es una fila clara por ajuste.',
        },
      },
      {
        title: { en: 'Bigger text when you need it', es: 'Texto más grande cuando lo necesitas' },
        body: {
          en: 'A− and A+ change the size of the conversation text, and your browser remembers it.',
          es: 'A− y A+ cambian el tamaño del texto de la conversación, y tu navegador lo recuerda.',
        },
      },
      {
        title: { en: 'Simple view and bigger avatars', es: 'Vista simple y avatares más grandes' },
        body: {
          en: 'Client view is now Simple view and hides the desktop controls. Avatars are larger on the map, the agent page and automations.',
          es: 'La vista de cliente ahora es Vista simple y oculta los controles de escritorio. Los avatares son más grandes en el mapa, la página del agente y las automatizaciones.',
        },
      },
    ],
  },
  {
    version: '0.13.1',
    title: { en: 'Routines you can scan at a glance', es: 'Rutinas que se entienden de un vistazo' },
    items: [
      {
        title: { en: 'Drafts on top, one row per routine', es: 'Borradores arriba, una fila por rutina' },
        body: {
          en: 'Drafts waiting for your approval sit at the top with their text and Approve or Reject. Each routine is one short row with an on/off switch, its schedule in plain words and its last result; click it for everything else.',
          es: 'Los borradores que esperan tu aprobación están arriba, con su texto y Aprobar o Rechazar. Cada rutina es una fila corta con un interruptor, su horario en palabras simples y su último resultado; haz clic para ver lo demás.',
        },
      },
      {
        title: { en: 'Old runs clean themselves up', es: 'Las ejecuciones viejas se limpian solas' },
        body: {
          en: 'Archive or delete a run, or clear all finished ones at once. Finished runs are archived after 30 days and removed after 180, and the log keeps six months.',
          es: 'Archiva o borra una ejecución, o limpia todas las terminadas de una vez. Las terminadas se archivan a los 30 días y se borran a los 180, y el registro guarda seis meses.',
        },
      },
      {
        title: { en: 'A clearer menu', es: 'Un menú más claro' },
        body: {
          en: 'The menu is grouped into Go to, Display, Notifications and Admin, with switches and current values on the right. On a phone it opens as a sheet from the bottom.',
          es: 'El menú se agrupa en Ir a, Pantalla, Avisos y Administración, con interruptores y valores actuales a la derecha. En el teléfono se abre como una hoja desde abajo.',
        },
      },
    ],
  },
  {
    version: '0.13.0',
    title: { en: 'Your automations, next to your agents', es: 'Tus automatizaciones, junto a tus agentes' },
    items: [
      {
        title: { en: 'Workflows on the Map', es: 'Flujos en el Mapa' },
        body: {
          en: 'Connect your automation server once in Admin and every tagged workflow gets its own card under the Map: running, waiting for you, failed, last run OK or turned off. Open a card to see its last runs and, when one failed, the step and the reason. ORCA only reads; it never runs or changes a workflow.',
          es: 'Conecta tu servidor de automatizaciones una vez en Administración y cada flujo etiquetado tiene su propia tarjeta bajo el Mapa: en curso, esperándote, falló, última ejecución bien o apagado. Abre una tarjeta para ver sus últimas ejecuciones y, si una falló, el paso y el motivo. ORCA solo lee; nunca ejecuta ni cambia un flujo.',
        },
      },
      {
        title: { en: 'Routines in the same place', es: 'Rutinas en el mismo lugar' },
        body: {
          en: 'Each routine has a card too. A draft waiting for your approval or a failed run counts as needing you, in the tab title and in Ctrl+K. Turned-off ones show in red, and Open takes you straight to Routines to approve or reject.',
          es: 'Cada rutina también tiene su tarjeta. Un borrador que espera tu aprobación o una ejecución fallida cuenta como que te necesita, en el título de la pestaña y en Ctrl+K. Las apagadas se ven en rojo, y Abrir te lleva directo a Rutinas para aprobar o rechazar.',
        },
      },
    ],
  },
  {
    version: '0.12.2',
    title: { en: 'Find any agent in a keystroke', es: 'Encuentra cualquier agente con una tecla' },
    items: [
      {
        title: { en: 'Ctrl+K finds it', es: 'Ctrl+K lo encuentra' },
        body: {
          en: 'Press Ctrl+K (⌘K on Mac) or tap the search button, type a few letters and press Enter. It finds agents, with the ones waiting for you first, spaces, and everyday actions like switching views or folding every space.',
          es: 'Pulsa Ctrl+K (⌘K en Mac) o toca el botón de búsqueda, escribe unas letras y pulsa Enter. Encuentra agentes, primero los que te esperan, espacios y acciones de todos los días como cambiar de vista o contraer todos los espacios.',
        },
      },
      {
        title: { en: 'Who needs you, from any tab', es: 'Quién te necesita, desde cualquier pestaña' },
        body: {
          en: 'The browser tab shows how many agents are waiting for you, like “(2) ORCA”, and the installed app shows the same number on its icon. Notices now appear at the top of the screen.',
          es: 'La pestaña del navegador muestra cuántos agentes te esperan, como «(2) ORCA», y la app instalada muestra el mismo número en su icono. Los avisos ahora aparecen arriba de la pantalla.',
        },
      },
    ],
  },
  {
    version: '0.12.1',
    title: { en: 'A tidier map', es: 'Un mapa más ordenado' },
    items: [
      {
        title: { en: 'Fold a space', es: 'Contrae un espacio' },
        body: {
          en: 'Tap the arrow by a space’s name to fold it into one line. Its agents stay visible as small faces, a red ring shows who needs you, and tapping a face opens that agent. Your browser remembers what you folded.',
          es: 'Toca la flecha junto al nombre de un espacio para contraerlo en una sola línea. Sus agentes siguen a la vista como caritas, un aro rojo muestra quién te necesita y al tocar una cara se abre ese agente. Tu navegador recuerda lo que contrajiste.',
        },
      },
      {
        title: { en: 'Bigger faces, simpler client view', es: 'Caras más grandes, vista de cliente más simple' },
        body: {
          en: 'Each agent card now leads with a bigger Orbi. In client view the cards show only the face, the name and what the agent is doing.',
          es: 'Cada ficha de agente ahora empieza con un Orbi más grande. En la vista de cliente las fichas muestran solo la cara, el nombre y lo que está haciendo el agente.',
        },
      },
    ],
  },
  {
    version: '0.12.0',
    title: { en: 'Meet Orbi', es: 'Conoce a Orbi' },
    items: [
      {
        title: { en: 'Agents with a face', es: 'Agentes con cara' },
        body: {
          en: 'Every agent on the map now shows Orbi, a small robot dressed for its job: dev, writer, ops, research, sales or reception. Its face and ring tell you at a glance whether it is working, waiting for you, done or talking.',
          es: 'Cada agente en el mapa ahora muestra a Orbi, un pequeño robot vestido para su trabajo: desarrollo, redacción, operaciones, investigación, ventas o recepción. Su cara y su aro te dicen de un vistazo si está trabajando, esperando por ti, terminado o hablando.',
        },
      },
      {
        title: { en: 'Choose the style', es: 'Elige el estilo' },
        body: {
          en: 'Admin → Avatars picks the set used across the panel. More sets can be added to an install with one command, and they appear without a restart.',
          es: 'Administración → Avatares elige el conjunto que usa todo el panel. Se pueden añadir más conjuntos a una instalación con un solo comando, y aparecen sin reiniciar.',
        },
      },
    ],
  },
  {
    version: '0.11.10',
    title: { en: 'A clearer agent card', es: 'Una ficha de agente más clara' },
    items: [
      {
        title: { en: 'Team, History and Settings', es: 'Equipo, Historial y Ajustes' },
        body: {
          en: 'Everything behind ⋯ on an agent is now in three tabs. Team shows hand-offs waiting for your OK and the agents it works with, with their live status; linking two agents reads like a sentence and says what will happen. History is grouped by day. Settings keeps the rest, with ending an agent set apart so it is never tapped by mistake.',
          es: 'Todo lo que estaba detrás de ⋯ en un agente ahora está en tres pestañas. Equipo muestra los relevos que esperan tu OK y los agentes con los que trabaja, con su estado en vivo; enlazar dos agentes se lee como una frase y dice qué pasará. El Historial se agrupa por día. Ajustes guarda el resto, con la opción de terminar un agente aparte para no tocarla por error.',
        },
      },
      {
        title: { en: 'More room on the phone', es: 'Más espacio en el teléfono' },
        body: {
          en: 'On a phone the open panel takes the conversation\'s place instead of squeezing it, so nothing overlaps the answer buttons.',
          es: 'En el teléfono el panel abierto ocupa el lugar de la conversación en vez de apretarla, así nada se encima sobre los botones de respuesta.',
        },
      },
    ],
  },
  {
    version: '0.11.9',
    title: { en: 'A view made for your business', es: 'Una vista hecha para tu negocio' },
    items: [
      {
        title: { en: 'Client view', es: 'Vista de cliente' },
        body: {
          en: 'Your team now sees each agent by its name and role, its conversation and what needs a decision, without the technical details behind it. Steps are counted instead of named, so a long job reads as "3 steps" with anything that failed marked. Operio staff can switch to the same view to see exactly what you see.',
          es: 'Tu equipo ahora ve a cada agente por su nombre y su función, su conversación y lo que requiere una decisión, sin los detalles técnicos de fondo. Los pasos se cuentan en lugar de nombrarse, así un trabajo largo se lee como "3 pasos", con lo que falló marcado. El equipo de Operio puede cambiar a la misma vista para ver exactamente lo que tú ves.',
        },
      },
    ],
  },
  {
    version: '0.11.8',
    title: { en: 'A clearer Reader for every agent', es: 'Una Lectura más clara para cada agente' },
    items: [
      {
        title: { en: 'Codex, Gemini and Hermes read from their own records', es: 'Codex, Gemini y Hermes se leen desde sus propios registros' },
        body: {
          en: 'The Reader now shows your messages, the replies and a one-line summary of each step exactly as the agent recorded them, instead of re-reading the screen. Failed steps are marked. If a record can\'t be matched to the agent for sure, the Reader uses the screen as before.',
          es: 'La Lectura ahora muestra tus mensajes, las respuestas y un resumen de una línea de cada paso tal como el agente los registró, en lugar de volver a leer la pantalla. Los pasos fallidos se marcan. Si un registro no se puede asociar con seguridad al agente, la Lectura usa la pantalla como antes.',
        },
      },
      {
        title: { en: 'Know what each agent is doing', es: 'Sabe qué hace cada agente' },
        body: {
          en: 'The Reader header names the agent and its model and shows how full its memory is. A quiet "Thinking…" line shows while it works, a failed step is marked in red, and only what changed is redrawn, so long conversations stay smooth.',
          es: 'El encabezado de la Lectura muestra el agente, su modelo y qué tan llena está su memoria. Una línea discreta de "Pensando…" aparece mientras trabaja, un paso fallido se marca en rojo y solo se redibuja lo que cambió, así las conversaciones largas se mantienen fluidas.',
        },
      },
    ],
  },
  {
    version: '0.11.7',
    title: { en: 'Five new skills and a new look', es: 'Cinco habilidades nuevas y un nuevo look' },
    items: [
      {
        title: { en: 'Five more skills for your agents', es: 'Cinco habilidades más para tus agentes' },
        body: {
          en: 'Reminder sequence, Booking desk, Intake form, Quote builder and Safe handoff: confirmations and reminders with opt-outs, bookings from your real availability, complete intake forms, quotes priced only from your list, and the questions only a person should answer passed to you first. Every message is still a draft until a person approves it.',
          es: 'Secuencia de recordatorios, Recepción de citas, Formulario de ingreso, Cotizador y Pase seguro: confirmaciones y recordatorios con opción de baja, citas según tu disponibilidad real, formularios completos, cotizaciones solo con tu lista de precios, y las preguntas que solo una persona debe responder te llegan primero. Cada mensaje sigue siendo un borrador hasta que una persona lo aprueba.',
        },
      },
      {
        title: { en: 'A new background', es: 'Un fondo nuevo' },
        body: {
          en: 'The panel now has a quiet circuit pattern in the Operio colours, in dark and light themes. Its orange points pulse slowly, and stay still if your device asks for reduced motion.',
          es: 'El panel ahora tiene un discreto patrón de circuito con los colores de Operio, en tema oscuro y claro. Sus puntos naranjas laten despacio, y se quedan quietos si tu dispositivo pide menos movimiento.',
        },
      },
    ],
  },
  {
    version: '0.11.6',
    title: { en: 'Pages and dashboards, one command away', es: 'Páginas y tableros, a un comando' },
    items: [
      {
        title: { en: 'Install ORCA Artifacts next to ORCA', es: 'Instala ORCA Artifacts junto a ORCA' },
        body: {
          en: '`operio-orca add artifacts` installs the app where your agents publish reports, live pages and dashboards. A person approves each one before anyone sees it, and the Artifacts button in ORCA opens it signed in. Artifacts 0.4 adds share links that expire, Drive links and a settings screen for your name, logo and colour.',
          es: '`operio-orca add artifacts` instala la app donde tus agentes publican reportes, páginas vivas y tableros. Una persona aprueba cada uno antes de que alguien lo vea, y el botón Artifacts de ORCA la abre con tu sesión. Artifacts 0.4 suma enlaces para compartir que vencen, enlaces de Drive y una pantalla de ajustes para tu nombre, logo y color.',
        },
      },
      {
        title: { en: 'Agent names stay readable on phones', es: 'Los nombres se leen bien en el teléfono' },
        body: {
          en: 'On phones the Sleep and Compact buttons moved from the Map cards into the agent’s panel, so they no longer cover long names.',
          es: 'En el teléfono, los botones Dormir y Compactar pasaron de las tarjetas del Mapa al panel del agente, así ya no tapan los nombres largos.',
        },
      },
    ],
  },
  {
    version: '0.11.5',
    title: { en: 'Agents keep their context lean', es: 'Agentes con el contexto ligero' },
    items: [
      {
        title: { en: 'See how full each agent is', es: 'Mira qué tan lleno va cada agente' },
        body: {
          en: 'Claude agent cards show their current context and offer “Compact now”. Admin → Context can compact idle agents over a size you choose. It is off until you turn it on.',
          es: 'Las tarjetas de los agentes Claude muestran su contexto actual y ofrecen “Compactar ahora”. En Admin → Contexto puedes compactar a los agentes inactivos que pasen del tamaño que elijas. Está apagado hasta que lo actives.',
        },
      },
      {
        title: { en: 'Compact at the end of each step', es: 'Compacta al terminar cada paso' },
        body: {
          en: 'Agents can compact when a step is done: after a new commit, when all to-dos are finished, when tests pass again after a failure, or when the agent marks a new phase. Each switch is off by default.',
          es: 'Los agentes pueden compactar cuando termina un paso: después de un commit nuevo, cuando terminan todas las tareas, cuando las pruebas vuelven a pasar después de un fallo, o cuando el agente marca una fase nueva. Cada interruptor viene apagado.',
        },
      },
    ],
  },
  {
    version: '0.11.4',
    title: { en: 'A clear view of the open agent', es: 'El agente abierto, a la vista' },
    items: [
      {
        title: { en: 'Nothing covers the agent you open', es: 'Nada tapa el agente que abres' },
        body: {
          en: 'The counts bar (Needs you, Working, Idle) no longer shows on top of an open agent, on computers and phones. “Finished” notices still appear above it.',
          es: 'La barra de conteos (Te necesita, Trabajando, Inactivo) ya no aparece encima de un agente abierto, en computadora y celular. Los avisos de “terminado” siguen apareciendo arriba.',
        },
      },
    ],
  },
  {
    version: '0.11.3',
    title: { en: 'A bigger Map on your phone', es: 'Un Mapa más grande en tu celular' },
    items: [
      {
        title: { en: 'A larger Map on phones', es: 'Un Mapa más grande en el celular' },
        body: {
          en: 'Agents show as two big cards per row with readable names and status. Anyone who needs you comes first in each team, and nothing scrolls sideways.',
          es: 'Los agentes aparecen como dos tarjetas grandes por fila, con nombre y estado legibles. Quien te necesita va primero en cada equipo, y nada se desplaza de lado.',
        },
      },
      {
        title: { en: 'Admin keeps your edits safe', es: 'Admin cuida tus cambios' },
        body: {
          en: 'Leaving a section with unsaved changes asks before discarding them. Saved agents, Accounts, Tools, Skills and Knowledge scroll down to the last item, on laptops and phones.',
          es: 'Salir de una sección con cambios sin guardar pregunta antes de descartarlos. Agentes guardados, Cuentas, Herramientas, Habilidades y Conocimiento se desplazan hasta el último elemento, en laptop y celular.',
        },
      },
    ],
    shots: [
      { id: 'wn-map-phone', caption: { en: 'The Map on a phone', es: 'El Mapa en el celular' }, alt: { en: 'ORCA on a phone in the light theme: two big agent cards per row, the ones that need you in red at the top of each team.', es: 'ORCA en un celular en tema claro: dos tarjetas grandes de agentes por fila, las que te necesitan en rojo arriba de cada equipo.' } },
    ],
  },
  {
    version: '0.11.2',
    title: { en: 'Calmer notices, a clearer Admin', es: 'Avisos más discretos, un Admin más claro' },
    items: [
      {
        title: { en: 'Notices that stay out of the way', es: 'Avisos que no estorban' },
        body: {
          en: 'Short messages stack in a corner instead of covering your agents: at most three, each with a timer and a close button. The same message no longer piles up, and “offline” clears itself when ORCA is back.',
          es: 'Los mensajes cortos se apilan en una esquina en vez de tapar a tus agentes: tres como máximo, cada uno con su tiempo y un botón para cerrar. El mismo mensaje ya no se repite, y «sin conexión» se quita solo cuando ORCA vuelve.',
        },
      },
      {
        title: { en: 'A clearer Admin', es: 'Un Admin más claro' },
        body: {
          en: 'Every Admin area now shares the same navigation, buttons, fields and switches. On a phone the navigation stays compact and nothing gets cut off.',
          es: 'Todas las áreas de Admin comparten ahora la misma navegación, botones, campos e interruptores. En el celular la navegación queda compacta y nada se corta.',
        },
      },
    ],
    shots: [
      { id: 'wn-toasts', caption: { en: 'Notices stack in a corner', es: 'Los avisos se apilan en una esquina' }, alt: { en: 'The ORCA board with three short notices stacked in the bottom corner, each with a close button.', es: 'El tablero de ORCA con tres avisos cortos apilados en la esquina inferior, cada uno con un botón para cerrar.' } },
      { id: 'wn-admin', caption: { en: 'Admin, one clear workspace', es: 'Admin, un solo espacio claro' }, alt: { en: 'ORCA Admin overview in the light theme: a sidebar with Team, What agents use and Settings, and a card for each area.', es: 'El resumen de Admin de ORCA en tema claro: una barra lateral con Equipo, Lo que usan los agentes y Ajustes, y una tarjeta por área.' } },
    ],
  },
  {
    version: '0.11.1',
    title: { en: 'A tidier top bar', es: 'Una barra superior más ordenada' },
    items: [
      {
        title: { en: 'The five agents that matter most', es: 'Los cinco agentes que más importan' },
        body: {
          en: 'The bar under the header shows the five agents that matter most on one line: anyone who needs you first, then the latest activity. “+N” opens the Map with the rest.',
          es: 'La barra bajo el encabezado muestra en una línea los cinco agentes que más importan: primero quien te necesita, luego la actividad más reciente. «+N» abre el Mapa con el resto.',
        },
      },
      {
        title: { en: 'Shortcuts live in Admin', es: 'Los atajos viven en Admin' },
        body: {
          en: 'The row of keys under the header is gone. The keys still work everywhere, and ? opens the list in Admin → Shortcuts.',
          es: 'La fila de teclas bajo el encabezado ya no está. Las teclas siguen funcionando en todas partes, y ? abre la lista en Admin → Atajos.',
        },
      },
    ],
    shots: [
      { id: 'wn-topbar', caption: { en: 'Who needs you, on one line', es: 'Quién te necesita, en una línea' }, alt: { en: 'The ORCA board: agents that need you shown in red in the bar under the header, and their tiles below.', es: 'El tablero de ORCA: los agentes que te necesitan aparecen en rojo en la barra bajo el encabezado, con sus recuadros abajo.' } },
      { id: 'wn-shortcuts', caption: { en: 'Admin → Shortcuts', es: 'Admin → Atajos' }, alt: { en: 'The Shortcuts page in ORCA Admin: one key per move, such as N for new, B for needs you and M for the map.', es: 'La página de Atajos en Admin de ORCA: una tecla por acción, como N para nuevo, B para te necesita y M para el mapa.' } },
    ],
  },
  {
    version: '0.11.0',
    title: { en: 'One sign-in with ORCA Artifacts', es: 'Un solo inicio de sesión con ORCA Artifacts' },
    items: [
      {
        title: { en: 'Open Artifacts already signed in', es: 'Abre Artifacts con la sesión iniciada' },
        body: {
          en: 'When ORCA Artifacts signs people in through ORCA, the Artifacts button in the panel opens it already signed in. ORCA notices this on its own; there is nothing else to set up.',
          es: 'Cuando ORCA Artifacts inicia sesión a través de ORCA, el botón Artifacts del panel la abre con la sesión ya iniciada. ORCA lo detecta solo; no hay nada más que configurar.',
        },
      },
      {
        title: { en: 'A safer setup', es: 'Una configuración más segura' },
        body: {
          en: 'operio-orca artifact setup keeps the app’s full address and saves nothing when the app refuses the token, so a typo never replaces a working setup.',
          es: 'operio-orca artifact setup conserva la dirección completa de la app y no guarda nada si la app rechaza el token, así un error de dedo nunca reemplaza una configuración que funciona.',
        },
      },
    ],
    also: {
      en: 'Also new in ORCA Artifacts 0.3: alerts on your phone when a draft waits or a number crosses your line, and on Android, share a link or photo straight into the app.',
      es: 'También nuevo en ORCA Artifacts 0.3: alertas en tu celular cuando un borrador espera o una cifra cruza tu límite, y en Android, comparte un enlace o una foto directo a la app.',
    },
    shots: [
      { id: 'wn-artifacts-alerts', caption: { en: 'Tap the bell for phone alerts', es: 'Toca la campana para recibir alertas' }, alt: { en: 'ORCA Artifacts in the light theme with two drafts to approve and the alerts bell marked in orange.', es: 'ORCA Artifacts en tema claro con dos borradores por aprobar y la campana de alertas marcada en naranja.' } },
      { id: 'wn-artifacts-share', caption: { en: 'Shared from another app, saved as a draft', es: 'Compartido desde otra app, guardado como borrador' }, alt: { en: 'The ORCA Artifacts share screen: a supplier’s seasonal menu link, ready to save as a draft.', es: 'La pantalla para compartir de ORCA Artifacts: un enlace al menú de temporada de un proveedor, listo para guardarse como borrador.' } },
    ],
  },
  {
    version: '0.10.0',
    title: { en: 'ORCA Artifacts', es: 'ORCA Artifacts' },
    items: [
      {
        title: { en: 'Your agents publish to ORCA Artifacts', es: 'Tus agentes publican en ORCA Artifacts' },
        body: {
          en: 'Reports, trackers and dashboards go to ORCA Artifacts, the free app for your team’s pages and dashboards. Everything arrives as a draft: you approve it before anyone sees it. Numbers on approved dashboards refresh on their own.',
          es: 'Reportes, registros y tableros van a ORCA Artifacts, la app gratuita para las páginas y tableros de tu equipo. Todo llega como borrador: tú lo apruebas antes de que alguien lo vea. Las cifras de los tableros aprobados se actualizan solas.',
        },
      },
      {
        title: { en: 'A skill that teaches agents how', es: 'Una habilidad que enseña a los agentes' },
        body: {
          en: 'The Publish to ORCA Artifacts skill shows agents how to send a page or a dashboard, and an Artifacts button in the panel opens the app once it is set up.',
          es: 'La habilidad Publicar en ORCA Artifacts enseña a los agentes a enviar una página o un tablero, y un botón Artifacts en el panel abre la app una vez configurada.',
        },
      },
    ],
    video: 'operio-orca-artifacts',
    shots: [
      { id: 'artifacts-drafts', caption: { en: 'Drafts waiting for you', es: 'Borradores que esperan tu aprobación' }, alt: { en: 'The ORCA Artifacts app with To approve open: a weekly owner summary and a dental recall list sent by agents, each marked Draft with Approve and Reject buttons.', es: 'La app ORCA Artifacts con Por aprobar abierto: un resumen semanal para el dueño y una lista de pacientes por llamar enviados por agentes, cada uno marcado Borrador con botones Aprobar y Rechazar.' } },
      { id: 'artifacts-dashboard', caption: { en: 'A dashboard your agents keep up to date', es: 'Un tablero que tus agentes mantienen al día' }, alt: { en: 'An ORCA Artifacts dashboard of reviews and replies: 140 reviews, 4.11 average stars, 22 drafts to approve and 787 minutes saved.', es: 'Un tablero de ORCA Artifacts de reseñas y respuestas: 140 reseñas, 4.11 estrellas promedio, 22 borradores por aprobar y 787 minutos ahorrados.' } },
    ],
  },
  {
    version: '0.9.0',
    title: { en: 'Industry packs', es: 'Paquetes por industria' },
    items: [
      {
        title: { en: 'A ready team for one kind of business', es: 'Un equipo listo para un tipo de negocio' },
        body: {
          en: 'An industry pack brings ready agents, document templates with examples, and routines. One tap adds it all; the routines arrive switched off, so nothing runs until you turn it on.',
          es: 'Un paquete por industria trae agentes listos, plantillas de documentos con ejemplos y rutinas. Un toque agrega todo; las rutinas llegan apagadas, así que nada corre hasta que tú lo enciendas.',
        },
      },
      {
        title: { en: 'Saved agents scroll as one', es: 'Agentes guardados se desplaza completo' },
        body: {
          en: 'The list is no longer squeezed above the starters, and on phones each Add button sits under its text.',
          es: 'La lista ya no queda apretada arriba de los agentes listos, y en el celular cada botón Agregar queda bajo su texto.',
        },
      },
    ],
  },
  {
    version: '0.8.0',
    title: { en: 'Starter agents', es: 'Agentes listos' },
    items: [
      {
        title: { en: 'Five agents for office work', es: 'Cinco agentes para la oficina' },
        body: {
          en: 'Communicator, Writer, Researcher, Reporter and Chaser. One tap adds the agent with the skills it needs, and you can change everything after. They only draft: nothing is sent.',
          es: 'Comunicador, Redactor, Investigador, Reportero y Seguimiento. Un toque agrega el agente con las habilidades que necesita, y después puedes cambiarlo todo. Solo hacen borradores: nada se envía.',
        },
      },
      {
        title: { en: 'Two new skills', es: 'Dos habilidades nuevas' },
        body: {
          en: 'Template fill completes your own templates and marks what is missing instead of making it up. Follow-up tracker keeps one list of what you are waiting for and drafts the nudges.',
          es: 'Llenar plantillas completa tus propias plantillas y marca lo que falta en vez de inventarlo. Seguimiento de pendientes lleva una lista de lo que esperas y redacta los recordatorios.',
        },
      },
    ],
    shots: [
      { id: 'wn-starters', caption: { en: 'Starter agents, one tap each', es: 'Agentes listos, con un toque' }, alt: { en: 'The Saved agents window in the light theme with Communicator, Writer, Researcher and Reporter, each with an Add button.', es: 'La ventana Agentes guardados en tema claro con Comunicador, Redactor, Investigador y Reportero, cada uno con un botón Agregar.' } },
    ],
  },
  {
    version: '0.7.1',
    title: { en: 'A cleaner sleep', es: 'Dormir más limpio' },
    items: [
      {
        title: { en: 'No stray “Stopped” line', es: 'Sin línea «Detenido» de más' },
        body: {
          en: 'Putting an agent to sleep while it runs a command no longer adds a “Stopped” line to that command’s output.',
          es: 'Poner a dormir a un agente mientras corre un comando ya no agrega una línea «Detenido» a la salida de ese comando.',
        },
      },
    ],
  },
  {
    version: '0.7.0',
    title: { en: 'Put an agent to sleep', es: 'Pon a dormir a un agente' },
    items: [
      {
        title: { en: 'Sleep for 15 minutes or an hour', es: 'Duerme 15 minutos o una hora' },
        body: {
          en: 'A sleeping agent is paused: no CPU, no tokens, and its window stays as it was. Sleeping agents get their own zone on the Map, the Office and the Island, with a countdown when a wake time is set.',
          es: 'Un agente dormido queda en pausa: sin CPU, sin tokens, y su ventana se queda como estaba. Los agentes dormidos tienen su propia zona en el Mapa, la Oficina y la Isla, con una cuenta regresiva si hay hora para despertar.',
        },
      },
      {
        title: { en: 'Wake and Finish', es: 'Despertar y Terminar' },
        body: {
          en: 'Wake picks up where the agent stopped. Finish ends the job, with a second tap to confirm. Wake times survive a restart.',
          es: 'Despertar sigue donde el agente se quedó. Terminar cierra el trabajo, con un segundo toque para confirmar. Las horas para despertar sobreviven a un reinicio.',
        },
      },
    ],
  },
  {
    version: '0.6.2',
    title: { en: 'The Reader for more agents', es: 'La Lectura para más agentes' },
    items: [
      {
        title: { en: 'OpenCode and local models', es: 'OpenCode y modelos locales' },
        body: {
          en: 'OpenCode and Ollama agents can use the transcript Reader too: exact replies, open questions, permission choices and token totals.',
          es: 'Los agentes de OpenCode y Ollama también pueden usar la Lectura de la conversación: respuestas exactas, preguntas abiertas, permisos y total de tokens.',
        },
      },
    ],
  },
  {
    version: '0.6.1',
    title: { en: 'An agent opens full screen', es: 'Un agente se abre en pantalla completa' },
    items: [
      {
        title: { en: 'All the room for the work', es: 'Todo el espacio para el trabajo' },
        body: {
          en: 'On a computer an agent’s window fills the screen, so the output, the recap and the reply box get all the room. Phones are unchanged.',
          es: 'En la computadora la ventana de un agente llena la pantalla, así la salida, el resumen y la caja de respuesta tienen todo el espacio. En el celular no cambia.',
        },
      },
    ],
    shots: [
      { id: 'wn-agent', caption: { en: 'An agent asks, you answer with one tap', es: 'Un agente pregunta, respondes con un toque' }, alt: { en: 'An ORCA agent open full screen in the light theme, asking how to answer a party of eight, with three answers to pick from.', es: 'Un agente de ORCA abierto en pantalla completa en tema claro, preguntando cómo responder a un grupo de ocho, con tres respuestas para elegir.' } },
    ],
  },
  {
    version: '0.6.0',
    title: { en: 'Admin is one page', es: 'Admin es una sola página' },
    items: [
      {
        title: { en: 'Every area in one sidebar', es: 'Todas las áreas en una barra lateral' },
        body: {
          en: 'Overview, Team, What agents use and Settings, each opening in place: no more windows on top of windows. On a phone the sidebar is the first screen and Back returns to it.',
          es: 'Resumen, Equipo, Lo que usan los agentes y Ajustes, cada una se abre en su lugar: ya no hay ventanas sobre ventanas. En el celular la barra lateral es la primera pantalla y Atrás regresa a ella.',
        },
      },
    ],
  },
];

/** The release notes for a version, or undefined. @param {string} v */
export const releaseFor = (v) => RELEASES.find((r) => r.version === v);

/** '0.11.2' → '0.11' @param {string} v */
export const minorOf = (v) => v.split('.').slice(0, 2).join('.');

/** Anchor id for a version: '0.11.2' → 'v0-11-2' @param {string} v */
export const anchorOf = (v) => 'v' + v.replace(/\./g, '-');
