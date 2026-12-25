# Noche de Juegos

Ocho juegos de fiesta para 1 a 10 personas: una pantalla central (iPad, TV o laptop) y un celular por jugador. HTML, CSS y JavaScript puro en GitHub Pages, con Google Sheets y Apps Script como servidor.

## Qué ya está hecho en este proyecto

- La hoja **Noche de Juegos** está creada en tu Google Drive, con el script vinculado y desplegado.
- La URL del Web App ya está en `js/config.js`.
- El script ya está autorizado y el juego está publicado en https://cabreera07.github.io/noche-de-juegos/

## Instalación desde cero

Sigue estos pasos completos solo si quieres montar otra copia.

### 1. Hoja y script

1. Crea un archivo en [Google Sheets](https://sheets.new).
2. Abre **Extensiones → Apps Script**, borra lo que haya y pega todo `apps-script/Code.gs`. Crea otro archivo de secuencia de comandos llamado `Contenido` y pega `apps-script/Contenido.gs`.
3. Guarda.

### 2. Autorizar y crear las pestañas

1. En el editor de Apps Script elige la función `setupSheet` y pulsa **Ejecutar**.
2. Acepta los permisos. Si aparece "Google no ha verificado esta app", entra en **Configuración avanzada → Ir a Noche de Juegos**. Es tu propio script.
3. En la hoja aparecen 12 pestañas con contenido de ejemplo. Volver a ejecutar la función no borra nada: solo crea las pestañas que falten.

### 3. Desplegar el Web App

1. **Implementar → Nueva implementación → Aplicación web**.
2. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
3. Copia la URL que termina en `/exec` y pégala en `API_URL` dentro de `js/config.js`.

Si después cambias `Code.gs`, usa **Implementar → Administrar implementaciones → Editar → Nueva versión**. Así la URL no cambia.

### 4. Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. Abre el enlace en el iPad, toca **Pantalla principal** y luego **Iniciar Show**. Los demás escanean el QR. Después de ese toque, la pantalla solo se mira.

El QR usa la dirección donde está abierta la página, así que no sirve si abres `index.html` directamente desde la carpeta.

## Jugadores y bots

Cada persona escribe su nombre y elige uno de 11 avatares al entrar desde su celular. No se repiten nombres ni avatares en la mesa. Caben 10 personas.

- **De 1 a 2 personas:** los bots completan la mesa solos y se retiran cuando llegan más personas. Con **Agregar bot** sumas más a mano.
- **Mix de juegos:** se eligen 1, 2, 3 o 5 rondas por juego y todos se alternan sin repetir el mismo dos veces seguidas; al final sale el podio. Tras cada resultado avanza solo (unos 10 segundos para verlo; se puede pausar desde el celular con el control) y la última ronda vale doble. El tiempo se cambia en `AVANCE_MIX_MS` de `Code.gs`. Un juego suelto también termina al cumplir sus rondas. Con una sola persona el mix omite Mímica.
- **Control desde un celular:** la primera persona que entra elige juegos, avanza rondas y ajusta sonido, volumen y jugadores con el botón 🎮 Control. Puede pasarlo a otra persona; si pierde la conexión unos 25 segundos, cualquiera puede tomarlo. El botón 🎮 de la pantalla principal muestra los controles ahí, como respaldo.
- **Una persona en computadora:** la portada ofrece jugar contra los bots con la pantalla y el celular lado a lado.
- **Mímica** necesita 2 personas, porque alguien debe adivinar.
- **Si alguien se desconecta:** toca su nombre en el marcador para ponerlo en pausa; tócalo otra vez para reincorporarlo. El botón amarillo siempre fuerza el avance.
- **Otra noche:** toca **Reiniciar partida**. Pone los puntos en cero y saca a quienes ya no están; los celulares abiertos vuelven a entrar solos.

La pestaña `Jugadores` la llena la app; no hace falta editarla.

## Juegos agregados después: ¿Qué prefieres?, A ojo y Emojis

- **¿Qué prefieres?** Dos opciones; 100 puntos a quien vote con la mayoría y 50 a todos si hay empate.
- **A ojo:** una pregunta cuya respuesta es un número. El más cercano suma 200 (300 si es exacto) y el que sigue, 100.
- **Emojis:** cuatro opciones contra reloj, con los mismos puntos que Trivia.

Si tu copia ya estaba instalada, reemplaza `Code.gs` y `Contenido.gs` en Apps Script y publica una **nueva versión** de la implementación. Las pestañas `Prefieres`, `AOjo` y `Emojis` se crean solas y lo demás no se toca. Mientras no lo hagas, solo aparecen los cinco juegos originales.

## El Impostor

Se sortea quién empieza y la pantalla muestra el orden para hablar. El impostor recibe una pista que orienta sin revelar la palabra. Los bots dan su pista por turnos en la pantalla: los inocentes con algo relacionado y el impostor improvisando.

Para agregar palabras llena `categoria`, `palabra`, `pista` (lo que ve el impostor) y `asociaciones` (cinco palabras separadas por comas, para los bots).

## Audios

Todo está incluido. Para cambiar un sonido, reemplaza su archivo conservando el nombre. Si falta alguno, el juego lo salta o usa uno sintetizado.

- **Música, en `audio/musica/`:** una pista por juego y otra para el inicio. `inicio`, `locas`, `mimica`, `trivia`, `mas_2` e `impostor_2` se compusieron para este juego. `impostor` es de Magmi.Soundtracks y `mas` de Kodack, ambas CC0 en Freesound (475737 y 395037).
- **Efectos, en `audio/sfx/`:** la mayoría generados con earshot. `trombon`, `latido`, `remate_2`, `grillos_2`, `risa_2`, `aplausos_2`, `festejo`, `asombro`, `rayon`, `boing`, `ding` y `brillo` vienen de una colección personal sin licencia documentada; cámbialos si vas a comercializar el juego.
- **Voces, en `audio/voz/`:** narración de ElevenLabs.

### Cuándo habla el narrador

Lo decide `js/director.js`: como máximo interviene una vez por ronda y muchas rondas se queda callado. La presentación completa de cada juego suena solo la primera vez. Para que hable más o menos, cambia la lista `turno`: cada `'nada'` es una ronda en silencio.

Si grabas otra voz, conserva los nombres de archivo (los textos completos están en `TEXTO`, dentro de `js/director.js`):

`bienvenida`, `intro_mas`, `intro_mas_corta`, `lealtad`, `intro_impostor`, `intro_impostor_corta`, `improvisando`, `intro_locas`, `intro_locas_corta`, `intro_mimica`, `intro_mimica_corta`, `intro_trivia`, `intro_trivia_corta`, `falta_uno`, `voten_ya`, `diez_segundos`, `diez_segundos_largo`, `tiempo_fuera`, `tiempo_fuera_largo`, `todos_votaron`, `veamos`, `el_ganador_es`, `empate`, `empate_corto`, `atrapado`, `atrapado_corto`, `impostor_gana`, `impostor_gana_corto`, `ni_cerca`, `ronda_perfecta`, `estuvo_bueno`, `nadie_acerto`, `nadie_acerto_corto`, `que_nivel`, `cambio_lider`, `comentario_silencio`, `escondiendo`, `comentario_tranquilos`, `interesante`, `muy_interesante`, `podio_final`, `despedida`.

Opcional: `nombre_ana.mp3`, `nombre_joseluis.mp3`... con el nombre de cada jugador, en minúsculas, sin tildes ni espacios.

## Contenido propio

La hoja incluye 106 preguntas de más probable, 120 palabras de impostor, 90 frases y 235 cartas de Respuestas Locas, 187 mímicas, 140 trivias, 60 dilemas, 55 preguntas de A ojo y 66 acertijos de emojis. Agrega, cambia o borra filas en cualquiera de esas pestañas; `Contenido.gs` solo se usa en la instalación. Cuando se acaban las preguntas sin usar, la columna `usada` se reinicia sola. En Respuestas Locas la columna `tipo` une cada frase con cartas que le quedan: `cosa` ("un pato enojado"), `hacer` ("roncar") o `dicho` ("Yo no fui."); `{jugador}` se cambia por alguien de la mesa. En `Frases_Host` puedes poner varias frases por evento y se elige una al azar.

## Si algo falla

| Problema | Solución |
|---|---|
| Punto rojo en la esquina | No hay conexión con el Web App. Revisa que el acceso sea "Cualquier persona" y que hayas hecho el paso 2. |
| La partida quedó atorada | Ejecuta `limpiarEstado` en Apps Script. Conserva la hoja y los puntos. |
| No se oye nada en el iPad | Toca **Iniciar Show** y revisa el volumen y el modo silencio. |
| Cambié el código y no se nota | Publica una **nueva versión** de la implementación. |

El enlace del servidor es público y no pide contraseña, pensado para jugar entre conocidos. No guardes datos personales en la hoja.
