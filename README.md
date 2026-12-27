# Noche de Juegos

Trece juegos de fiesta para 1 a 10 personas por mesa, con varias mesas a la vez, juntas o a distancia: un celular por jugador y, si quieren, una pantalla central (iPad, TV o laptop). HTML, CSS y JavaScript puro en GitHub Pages, con Google Sheets y Apps Script como servidor.

## Qué ya está hecho en este proyecto

- La hoja **Noche de Juegos** está creada en tu Google Drive, con el script vinculado y desplegado.
- La URL del Web App ya está en `js/config.js`.
- El script ya está autorizado y el juego está publicado en https://cabreera07.github.io/noche-de-juegos/

## Instalación desde cero

Sigue estos pasos completos solo si quieres montar otra copia.

### 1. Hoja y script

1. Crea un archivo en [Google Sheets](https://sheets.new).
2. Abre **Extensiones → Apps Script**, borra lo que haya y pega todo `apps-script/Code.gs`. Crea otro archivo de secuencia de comandos llamado `Contenido` y pega `apps-script/Contenido.gs`; haz lo mismo con `Paquetes` y `apps-script/Paquetes.gs`.
3. Guarda.

### 2. Autorizar y crear las pestañas

1. En el editor de Apps Script elige la función `setupSheet` y pulsa **Ejecutar**.
2. Acepta los permisos. Si aparece "Google no ha verificado esta app", entra en **Configuración avanzada → Ir a Noche de Juegos**. Es tu propio script.
3. En la hoja aparecen 17 pestañas con contenido de ejemplo. Volver a ejecutar la función no borra nada: solo crea las pestañas que falten.

### 3. Desplegar el Web App

1. **Implementar → Nueva implementación → Aplicación web**.
2. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
3. Copia la URL que termina en `/exec` y pégala en `API_URL` dentro de `js/config.js`.

Si después cambias `Code.gs`, usa **Implementar → Administrar implementaciones → Editar → Nueva versión**. Así la URL no cambia.

### 4. Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. Abre el enlace en el iPad, toca **Crear con esta pantalla** y luego **Empezar**. Los demás escanean el QR. Después de ese toque, la pantalla solo se mira.

El QR usa la dirección donde está abierta la página, así que no sirve si abres `index.html` directamente desde la carpeta.

## Varias partidas a la vez

Cada vez que alguien crea una partida se abre una mesa nueva con su código de 6 letras y números, su enlace (`?sala=CÓDIGO`) y su QR. Jugadores, puntos, juego, control, reacciones y títulos son solo de esa mesa.

- **Entrar:** escaneando el QR, con el enlace o escribiendo el código en la portada (al completarlo entra solo). Quien ya jugó en ese celular entra directo con su mismo nombre y avatar; los demás solo escriben su nombre. El botón **📲 Invitar** muestra el QR y comparte el enlace desde cualquier celular.
- **Si se cierra la pantalla o el celular:** la portada ofrece volver a la última partida. Los puntos siguen ahí.
- **Caducidad:** al crear una mesa se borran las que llevan 12 horas sin uso y las vacías de más de 30 minutos. Caben 20 abiertas (`MAX_MESAS`).
- **Límite real:** Google permite unas 30 peticiones simultáneas por cuenta. Con muchas mesas llenas a la vez las pantallas responderán más lento.
- Las preguntas usadas se marcan para todas las mesas, así que dos partidas simultáneas no comparten preguntas hasta que se acaban.
- En las pestañas `Jugadores` e `Historial`, la columna `sala` dice de qué mesa es cada fila.

## Sin pantalla principal o a distancia

En la portada, **Crear partida** crea la mesa y te deja dentro con el control. Comparte el enlace con **📲 Invitar**.

- Cada celular muestra preguntas, resultados completos, podio y reacciones. No hay música ni narrador: eso suena solo en la pantalla.
- También se puede mezclar: unos frente a la TV y otros lejos. Para sumar una pantalla después, toca en ella **Conectar esta pantalla a una partida** y escribe el código.
- **El Impostor:** quien esté lejos puede escribir su pista. **Mímica** necesita videollamada y **Palabra Prohibida**, al menos llamada; se pueden quitar del mix.

## Jugadores y bots

Cada persona escribe su nombre y elige uno de 11 avatares al entrar desde su celular. No se repiten nombres ni avatares en la mesa. Caben 10 personas.

- **De 1 a 2 personas:** los bots completan la mesa solos y se retiran cuando llegan más personas. Con **Agregar bot** sumas más a mano.
- **Mix de juegos:** se eligen 1, 2, 3 o 5 rondas por juego y los elegidos se alternan sin repetir el mismo dos veces seguidas; al final sale el podio. Tras cada resultado avanza solo (unos 10 segundos para verlo; se puede pausar desde el celular con el control) y la última ronda vale doble. El tiempo se cambia en `AVANCE_MIX_MS` de `Code.gs`. Un juego suelto también termina al cumplir sus rondas. Con una sola persona el mix omite Mímica y Palabra Prohibida.
- **Control desde un celular:** la primera persona que entra elige juegos, avanza rondas y ajusta sonido, volumen y jugadores con el botón 🎮 Control. Puede pasarlo a otra persona; si pierde la conexión unos 25 segundos, cualquiera puede tomarlo. El botón 🎮 de la pantalla principal muestra los controles ahí, como respaldo.
- **Una persona en computadora:** la portada ofrece jugar contra los bots con la pantalla y el celular lado a lado.
- **Mímica** y **Palabra Prohibida** necesitan 2 personas, porque alguien debe adivinar.
- **Si alguien se desconecta:** toca su nombre en el marcador para ponerlo en pausa; tócalo otra vez para reincorporarlo. El botón amarillo siempre fuerza el avance.
- **Otra noche:** toca **Reiniciar partida**. Pone los puntos en cero y saca a quienes ya no están; los celulares abiertos vuelven a entrar solos.

La pestaña `Jugadores` la llena la app; no hace falta editarla.

## Equipos

Quien tiene el control elige 2, 3 o 4 equipos antes de empezar. Se reparten solos y parejos; se puede tocar a alguien para cambiarlo, revolver, o poner nombre a cada equipo con ✏️. Cada persona también puede cambiarse sola desde su celular.

- Funciona con todos los juegos. En cada ronda el equipo suma **el promedio** de su gente, así es justo aunque no sean la misma cantidad. En Mímica y Palabra Prohibida suma la mitad de lo que hizo quien actuó o describió.
- En esos dos juegos adivina solo el equipo propio, y los equipos se turnan. Si alguien está solo en su equipo, adivinan todos.
- El podio muestra a los equipos y, al lado, los puntos de cada persona.

## Paquetes de preguntas

Amigos, familia, niños, trabajo, pareja, y Navidad y Año Nuevo. Se eligen en el celular con el control, y cada mesa tiene el suyo.

- Las preguntas del paquete viven en las mismas pestañas, con la columna `paquete`: `amigos`, `familia`, `niños`, `trabajo`, `pareja` o `fiestas`. Vacía significa general. Para sumar preguntas a un paquete, agrega filas con ese valor.
- Tienen preguntas propias Más probable, ¿Me conoces?, El Impostor, Mímica, Respuestas Locas, ¿Qué prefieres?, Palabra Prohibida y Basta. Trivia las tiene en niños, trabajo y fiestas; Al Ojo, en niños. Los demás juegos usan las generales.
- Cuando se acaban las de un paquete, se repiten las de ese paquete. En Mímica, Palabra Prohibida y Basta se completa con generales.

## El Impostor

Se sortea quién empieza y la pantalla muestra el orden para hablar. El impostor recibe una pista que orienta sin revelar la palabra. Los bots dan su pista por turnos en la pantalla: los inocentes con algo relacionado y el impostor improvisando.

Para agregar palabras llena `categoria`, `palabra`, `pista` (lo que ve el impostor) y `asociaciones` (cinco palabras separadas por comas, para los bots).

## Los juegos nuevos

- **¿Qué tanto me conoces?** Una persona contesta sobre sí misma y las demás adivinan. Acertar da 100; quien es el tema suma 50 por cada acierto, hasta 200. Hoja `MeConoces`.
- **Al Ojo.** Todos calculan un número. El más cercano gana 150 (250 si es exacto) y el segundo 50. Hoja `AlOjo`: escribe la respuesta sin separador de miles; con unidad `año` se muestra sin comas.
- **Puro Cuento.** Todos inventan una respuesta falsa y luego buscan la verdadera. Descubrirla da 100 y cada persona engañada, 50. Hoja `PuroCuento`: las mentiras de los bots van en una celda separadas por `|`.
- **Emojis** y **Adivinanzas.** Se escribe la respuesta y se puede intentar muchas veces. Los puntos van por orden de llegada: 150, 125, 100 y 75. A media ronda aparecen los espacios y después las iniciales. Se perdonan tildes, artículos y algún dedazo. En las hojas `Emojis` y `Adivinanzas`, la columna `tambien` lleva otras respuestas válidas separadas por `|`; los versos se separan con `/`.

- **¿Qué prefieres?** Dos opciones; quien elija con la mayoría gana 100 y si hay empate todos ganan 50. Hoja `QuePrefieres`.
- **Palabra Prohibida.** Una persona describe sin decir la palabra ni las vetadas: 100 por acierto y 50 menos por cada falta. Vigila el equipo contrario o, sin equipos, una persona que ve la palabra y toca **¡La dijo!**. Hoja `PalabraProhibida`: las vetadas van separadas por comas.
- **Basta.** Una letra y cinco categorías en 90 segundos. Quien completa todas grita ¡BASTA! y quedan 10 segundos. Lo escrito se manda solo al acabarse el tiempo. Después cada quien tacha lo que no vale y se anula por mayoría: 50 por respuesta única y 25 por repetida. Hoja `Basta`: `ejemplos` son las palabras que usan los bots.

## Audios

Todo está incluido. Para cambiar un sonido, reemplaza su archivo conservando el nombre. Si falta alguno, el juego lo salta o usa uno sintetizado.

- **Música, en `audio/musica/`:** una pista por juego y otra para el inicio. Los ocho juegos nuevos reutilizan por ahora `mas`, `mas_2`, `trivia`, `locas` y `mimica`. `inicio`, `locas`, `mimica`, `trivia`, `mas_2` e `impostor_2` se compusieron para este juego. `impostor` es de Magmi.Soundtracks y `mas` de Kodack, ambas CC0 en Freesound (475737 y 395037).
- **Efectos, en `audio/sfx/`:** la mayoría generados con earshot. `trombon`, `latido`, `remate_2`, `grillos_2`, `risa_2`, `aplausos_2`, `festejo`, `asombro`, `rayon`, `boing`, `ding` y `brillo` vienen de una colección personal sin licencia documentada; cámbialos si vas a comercializar el juego.
- **Voces, en `audio/voz/`:** narración de ElevenLabs.

### Cuándo habla el narrador

Lo decide `js/director.js`: como máximo interviene una vez por ronda y muchas rondas se queda callado. La presentación completa de cada juego suena solo la primera vez. Para que hable más o menos, cambia la lista `turno`: cada `'nada'` es una ronda en silencio.

Si grabas otra voz, conserva los nombres de archivo (los textos completos están en `TEXTO`, dentro de `js/director.js`):

`bienvenida`, `intro_mas`, `intro_mas_corta`, `lealtad`, `intro_impostor`, `intro_impostor_corta`, `improvisando`, `intro_locas`, `intro_locas_corta`, `intro_mimica`, `intro_mimica_corta`, `intro_trivia`, `intro_trivia_corta`, `falta_uno`, `voten_ya`, `diez_segundos`, `diez_segundos_largo`, `tiempo_fuera`, `tiempo_fuera_largo`, `todos_votaron`, `veamos`, `el_ganador_es`, `empate`, `empate_corto`, `atrapado`, `atrapado_corto`, `impostor_gana`, `impostor_gana_corto`, `ni_cerca`, `ronda_perfecta`, `estuvo_bueno`, `nadie_acerto`, `nadie_acerto_corto`, `que_nivel`, `cambio_lider`, `comentario_silencio`, `escondiendo`, `comentario_tranquilos`, `interesante`, `muy_interesante`, `podio_final`, `despedida`.

De los ocho juegos agregados después (grabadas con la voz Kate): `intro_conoces`, `intro_conoces_corta`, `intro_ojo`, `intro_ojo_corta`, `intro_cuento`, `intro_cuento_corta`, `intro_emojis`, `intro_emojis_corta`, `intro_adivinanza`, `intro_adivinanza_corta`, `intro_prefieres`, `intro_prefieres_corta`, `intro_prohibida`, `intro_prohibida_corta`, `intro_basta`, `intro_basta_corta`, `basta_grito`, `basta_tachar`, `basta_no_existe`, `la_dijo`, `prefieres_mayoria`, `prefieres_empate`, `equipo_gana`, `equipo_bien`.

Opcional: `nombre_ana.mp3`, `nombre_joseluis.mp3`... con el nombre de cada jugador, en minúsculas, sin tildes ni espacios.

## Contenido propio

La hoja incluye 106 preguntas de más probable, 120 palabras de impostor, 90 frases y 235 cartas de Respuestas Locas, 187 mímicas, 140 trivias, 50 preguntas de ¿Qué tanto me conoces?, 52 números y 40 historias de Puro Cuento, 60 acertijos con emojis, 40 adivinanzas, 50 dilemas de ¿Qué prefieres?, 70 palabras prohibidas y 18 categorías de Basta, además de los seis paquetes. Agrega, cambia o borra filas en cualquiera de esas pestañas; `Contenido.gs` y `Paquetes.gs` solo se usan en la instalación. Cuando se acaban las preguntas sin usar, la columna `usada` se reinicia sola. En Respuestas Locas la columna `tipo` une cada frase con cartas que le quedan: `cosa` ("un pato enojado"), `hacer` ("roncar") o `dicho` ("Yo no fui."); `{jugador}` se cambia por alguien de la mesa. En `Frases_Host` puedes poner varias frases por evento y se elige una al azar.

## Probar sin tocar lo publicado

`node pruebas/servidor.js` abre una copia local con el mismo código del servidor y datos en memoria. `node --test pruebas/probar.js` corre las pruebas.

## Si algo falla

| Problema | Solución |
|---|---|
| Punto rojo en la esquina | No hay conexión con el Web App. Revisa que el acceso sea "Cualquier persona" y que hayas hecho el paso 2. |
| La partida quedó atorada | Ejecuta `limpiarEstado` en Apps Script. Cierra todas las mesas abiertas y conserva la hoja. |
| No se oye nada en el iPad | Toca **Empezar** y revisa el volumen y el modo silencio. |
| Cambié el código y no se nota | Publica una **nueva versión** de la implementación. |

El enlace del servidor es público y no pide contraseña, pensado para jugar entre conocidos. No guardes datos personales en la hoja.
