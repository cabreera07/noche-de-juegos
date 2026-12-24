# Noche de Juegos

Cinco juegos de fiesta para 1 a 10 personas: una pantalla central (iPad, TV o laptop) y un celular por jugador. HTML, CSS y JavaScript puro en GitHub Pages, con Google Sheets y Apps Script como servidor.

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
3. En la hoja aparecen 9 pestañas con contenido de ejemplo. Volver a ejecutar la función no borra nada: solo crea las pestañas que falten.

### 3. Desplegar el Web App

1. **Implementar → Nueva implementación → Aplicación web**.
2. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
3. Copia la URL que termina en `/exec` y pégala en `API_URL` dentro de `js/config.js`.

Si después cambias `Code.gs`, usa **Implementar → Administrar implementaciones → Editar → Nueva versión**. Así la URL no cambia.

### 4. Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. **Settings → Pages → Deploy from a branch → main / (root)**.
3. Abre el enlace en el iPad, toca **Pantalla principal** y luego **Iniciar Show**. Los demás escanean el QR.

El QR usa la dirección donde está abierta la página, así que no sirve si abres `index.html` directamente desde la carpeta.

## Jugadores y bots

Cada persona escribe su nombre y elige uno de 11 avatares al entrar desde su celular. No se repiten nombres ni avatares en la mesa. Caben 10 personas.

- **De 1 a 2 personas:** los bots completan la mesa solos y se retiran cuando llegan más personas. Con **Agregar bot** sumas más a mano.
- **Una persona en computadora:** la portada ofrece jugar contra los bots con la pantalla y el celular lado a lado.
- **Mímica** necesita 2 personas, porque alguien debe adivinar.
- **Si alguien se desconecta:** toca su nombre en el marcador para ponerlo en pausa; tócalo otra vez para reincorporarlo. El botón amarillo siempre fuerza el avance.
- **Otra noche:** toca **Reiniciar partida**. Pone los puntos en cero y saca a quienes ya no están; los celulares abiertos vuelven a entrar solos.

La pestaña `Jugadores` la llena la app; no hace falta editarla.

## El Impostor

Se sortea quién empieza y la pantalla muestra el orden para hablar. El impostor recibe una pista que orienta sin revelar la palabra. Los bots dan su pista por turnos en la pantalla: los inocentes con algo relacionado y el impostor improvisando.

Para agregar palabras llena `categoria`, `palabra`, `pista` (lo que ve el impostor) y `asociaciones` (cinco palabras separadas por comas, para los bots).

## Audios

Todo está incluido. Para cambiar un sonido, reemplaza su archivo conservando el nombre. Si falta alguno, el juego lo salta o usa uno sintetizado.

- **Música, en `audio/musica/`:** `lobby_chill.mp3` y `tension.mp3`, compuestas para este juego.
- **Efectos, en `audio/sfx/`:** generados con earshot, libres de uso.
- **Voces, en `audio/voz/`:** narración de ElevenLabs. Solo faltan los nombres de tus jugadores, que son opcionales.

| Archivo | Texto |
|---|---|
| `bienvenida.mp3` | Bueno, ya dejen de ver el teléfono un rato... o bueno, solo úsenlo para entrar al link. Vamos a ver qué tanto se conocen, y qué tan mal mienten. |
| `intro_mas_probable.mp3` | Sigue: ¿Quién es más probable que...? Voten en secreto. Aquí no hay lealtad, solo honestidad. |
| `intro_impostor.mp3` | Toca El Impostor. Vean su pantalla sin que nadie se asome. Casi todos tienen la palabra, pero uno está improvisando por su vida. |
| `intro_respuestas_locas.mp3` | Respuestas Locas. Lean la frase en la pantalla y elijan la carta menos peor... o la que más risa dé. |
| `intro_mimica.mp3` | Hora de Mímica. Sin hablar y sin hacer sonidos. A ver qué tanto se dan a entender a puras señas. |
| `intro_trivia.mp3` | Cultura general. Preguntas normales, nada imposible... en teoría. |
| `falta_uno.mp3` | Solo falta una persona. No lo piensen tanto, voten ya. |
| `diez_segundos.mp3` | Quedan diez segundos. Lo que salga. |
| `tiempo_fuera.mp3` | Listo, se acabó el tiempo. El que no votó, ni modo. |
| `todos_votaron.mp3` | Ya están todos los votos. Veamos qué pasó. |
| `el_ganador_es.mp3` | Los puntos de esta ronda se los lleva... |
| `empate.mp3` | Empate. No se pusieron de acuerdo en nada. |
| `impostor_atrapado.mp3` | Lo atraparon. Honestamente, estuvo bastante obvio. |
| `impostor_gana.mp3` | Los engañó a todos. El impostor se lleva los puntos, y ustedes... ni cerca estuvieron. |
| `ronda_perfecta.mp3` | Bien ahí. Eso sí estuvo bueno. |
| `nadie_acerto.mp3` | Nadie le atinó. Qué nivel el de esta mesa... mejor pasemos a la siguiente. |
| `cambio_lider.mp3` | Ojo, cambió el primer lugar. |
| `comentario_1.mp3` | Mucho silencio por aquí... alguien está escondiendo algo. |
| `comentario_2.mp3` | Tranquilos, es solo un juego... no se vayan a enojar por unos puntos. |
| `comentario_3.mp3` | Mmm... interesante decisión. Muy interesante. |
| `podio_final.mp3` | Se acabó el juego. Después de varias traiciones y respuestas bastante cuestionables, el primer lugar de la noche es para... |
| `despedida.mp3` | Listo, se cierra el marcador. Buena partida... ya pueden volver a sus vidas normales. |
| `nombre_ana.mp3`, `nombre_joseluis.mp3`... | Solo el nombre de cada jugador, en minúsculas, sin tildes ni espacios |

## Contenido propio

La hoja incluye 106 preguntas de más probable, 120 palabras de impostor, 60 frases y 157 cartas de Respuestas Locas, 187 mímicas y 140 trivias. Agrega, cambia o borra filas en cualquiera de esas pestañas; `Contenido.gs` solo se usa en la instalación. Cuando se acaban las preguntas sin usar, la columna `usada` se reinicia sola. En `Frases_Host` puedes poner varias frases por evento y se elige una al azar.

## Si algo falla

| Problema | Solución |
|---|---|
| Punto rojo en la esquina | No hay conexión con el Web App. Revisa que el acceso sea "Cualquier persona" y que hayas hecho el paso 2. |
| La partida quedó atorada | Ejecuta `limpiarEstado` en Apps Script. Conserva la hoja y los puntos. |
| No se oye nada en el iPad | Toca **Iniciar Show** y revisa el volumen y el modo silencio. |
| Cambié el código y no se nota | Publica una **nueva versión** de la implementación. |

El enlace del servidor es público y no pide contraseña, pensado para jugar entre conocidos. No guardes datos personales en la hoja.
