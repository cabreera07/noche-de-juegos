/**
 * NOCHE DE JUEGOS - Banco de contenido inicial.
 * Se copia a la hoja una sola vez. Después edita la hoja, no este archivo.
 */

const lineas_ = function (texto) {
  return texto.split('\n').map(function (t) { return t.trim(); }).filter(function (t) { return t; });
};

/** Continúan la frase "¿Quién es más probable que...?" */
const BANCO_MAS = lineas_(`
diga "ya voy en camino" sin haberse bañado
se pierda usando el GPS
llore con una película de dibujos animados
se coma el postre antes que la comida
olvide dónde dejó el celular mientras habla por él
se ría en el momento más serio
adopte cinco perros en un solo día
sobreviva una semana en una isla desierta
se quede dormido en el cine después de elegir la película
arruine una fiesta sorpresa sin querer
gane un concurso de baile
gane un concurso de comer tacos
pida "solo una probada" y se acabe tu plato
mande un audio de siete minutos para decir que sí
lea todo el chat familiar y no conteste nada
se haga famoso por un video casero
le hable a las plantas y espere respuesta
hable dormido y cuente un secreto
queme el agua al cocinar
se asuste con su propia sombra
pase una hora eligiendo qué ver y se duerma
llegue tarde a su propio cumpleaños
haga amigos en la fila del supermercado
compre algo inútil porque estaba en oferta
guarde bolsas dentro de otras bolsas
ponga alarmas cada cinco minutos y no escuche ninguna
cante a todo volumen con la letra equivocada
haga trampa en un juego de mesa
se enoje por perder en un juego de mesa
invente las reglas a mitad del juego
diga que no tiene hambre y termine comiendo más que todos
se convierta en presidente
viaje al espacio y olvide el casco
gane la lotería y pierda el boleto
escriba un libro sobre su vida
se tropiece en una superficie totalmente plana
salude a alguien que no lo estaba saludando a él
empuje una puerta que dice "jale"
se ponga la ropa al revés y no lo note en todo el día
sea el primero en dormirse en una pijamada
se quede despierto hasta las tres viendo videos de animales
tenga mil fotos de su comida
le ponga nombre a su auto
discuta con un asistente virtual y pierda
se crea experto después de ver un tutorial
arme un mueble y le sobren diez piezas
eche la culpa al perro
se esconda para no lavar los platos
se coma lo que tenía nombre de otra persona en el refrigerador
hable con acento después de dos días de vacaciones
haga una maleta gigante para un viaje de un día
olvide la maleta en casa
corra el maratón y pare por un helado
sea buen espía y nadie lo sospeche
sea pésimo espía y lo descubran en un minuto
sobreviva a un apocalipsis zombi
se haga amigo de los zombis
encuentre un tesoro y no sepa dónde lo dejó
entrene a una paloma mensajera
abra un restaurante con un solo platillo
gane un premio al mejor abrazo
se ría de su propio chiste antes de terminarlo
cuente el mismo chiste en todas las reuniones
se sepa todas las canciones de los años ochenta
conteste "nada" cuando claramente le pasa algo
tarde dos horas en arreglarse para ir a la tienda
use la misma chaqueta en todas las fotos
se coma una cucharada de sal creyendo que es azúcar
tenga un armario lleno y diga que no tiene nada que ponerse
haga una lista de pendientes y pierda la lista
empiece la dieta el lunes y la termine el lunes
se quede atrapado en un suéter
le tenga miedo a una mariposa
rescate a un gato y el gato lo rescate a él
confunda a un desconocido con un familiar y lo abrace
se quede con la canción pegada toda la semana
aprenda un truco de magia y lo muestre cien veces
descubra el truco del mago y lo diga en voz alta
construya un robot para tender la cama
hable con los animales como si entendieran
gane una discusión sin tener la razón
dé el mejor consejo y no lo siga
ofrezca ayuda y termine haciendo todo el trabajo
desaparezca justo cuando hay que recoger la mesa
se sepa el chisme antes que nadie
diga "te lo dije" con más gusto
mande un mensaje a la persona equivocada
guarde los regalos para volverlos a regalar
abra los regalos antes de tiempo
reciba un paquete y no recuerde qué pidió
vea el final de la serie sin esperar a los demás
cuente el final de la película
haga llorar de risa a toda la familia
se convierta en el favorito de la abuela
saque la mejor foto y salga con los ojos cerrados
corra a la cocina apenas huela pan recién hecho
se quede sin batería justo cuando más lo necesitan
planee un viaje completo y se equivoque de fecha
invente una palabra y la use como si existiera
tenga su propio programa de televisión
le gane a un niño y lo celebre
se meta al mar y salga corriendo por un alga
se pierda en un centro comercial siendo adulto
se tome quince fotos para elegir la primera
crea que habla otro idioma porque se sabe una canción
duerma la siesta de veinte minutos durante cuatro horas
`);

/** palabra | pista para el impostor | cinco asociaciones que usan los bots */
const BANCO_IMPOSTOR = {
  Lugares: lineas_(`
Aeropuerto|La gente llega con prisa y con equipaje|maletas,despedidas,filas,vuelo,espera
Playa|Se va a descansar y se vuelve con algo pegado|arena,sol,sandalias,toalla,olas
Hospital|Nadie quiere ir, pero es bueno que exista|camilla,bata,silencio,visitas,urgencia
Biblioteca|Ahí casi no se habla|silencio,estantes,páginas,préstamo,lectura
Supermercado|Entras por una cosa y sales con veinte|carrito,ofertas,pasillos,caja,lista
Escuela|Casi todos pasamos años ahí|recreo,mochila,timbre,pizarra,tareas
Cine|Se disfruta más con la luz apagada|palomitas,butaca,oscuridad,estreno,boletos
Zoológico|Se camina mucho y se señala con el dedo|jaulas,familias,cuidadores,mapa,rugidos
Gimnasio|Mucha gente paga y pocos van|pesas,espejos,sudor,rutina,toalla
Museo|Se mira pero no se toca|cuadros,guía,vitrinas,historia,silencio
Restaurante|Alguien más hace el trabajo|menú,propina,mesero,reservación,cuenta
Estadio|Se grita en grupo|gradas,equipo,gritos,camisetas,marcador
Granja|Ahí se madruga|gallinas,tractor,establo,cosecha,lodo
Circo|Hay varios espectáculos bajo un mismo techo|carpa,acróbatas,payasos,malabares,aplausos
Parque de diversiones|Se paga por pasar un poco de miedo|filas,vértigo,gritos,boletos,algodón de azúcar
Peluquería|Entras de una forma y sales de otra|tijeras,espejo,revistas,conversación,silla
Castillo|Es grande, viejo y frío|torre,rey,muralla,puente,armadura
Piscina|Hay que cambiarse de ropa para disfrutarla|cloro,clavado,flotador,toalla,verano
Hotel|Duermes ahí, pero no es tu casa|recepción,llave,maleta,sábanas,desayuno
Panadería|Huele bien desde la calle|horno,harina,madrugada,bandeja,dulce`),
  Comida: lineas_(`
Pizza|Se comparte y siempre hay discusión por los ingredientes|queso,rebanadas,caja,horno,entrega
Helado|Hay que comerlo antes de que sea tarde|frío,cono,sabores,verano,derretirse
Sushi|Viene en porciones pequeñas|arroz,palillos,pescado,rollo,salsa
Aguacate|Escoger el momento exacto es todo un arte|verde,tostada,hueso,guacamole,maduro
Palomitas|Hacen ruido antes de estar listas|sal,cine,maíz,mantequilla,ruido
Chocolate|Muchos lo guardan escondido|dulce,cacao,regalo,barra,antojo
Sopa|Es buena compañía cuando te sientes mal|cuchara,caliente,abuela,plato hondo,fideos
Hamburguesa|Se come con las manos y con servilletas|pan,parrilla,papas,queso,salsa
Sandía|Pesa mucho y es casi pura agua|semillas,verano,rebanada,roja,jugosa
Espagueti|Comerlo con elegancia es difícil|salsa,tenedor,enredo,Italia,queso
Huevo|Se prepara de mil maneras|desayuno,cáscara,sartén,gallina,yema
Pastel|Aparece en fechas especiales|velas,cumpleaños,betún,rebanada,deseo
Limón|Provoca caras graciosas|ácido,amarillo,jugo,gotas,arrugar la cara
Café|Mucha gente no funciona sin eso|mañana,taza,aroma,despertar,amargo
Tacos|Un ángulo incorrecto y todo se cae|tortilla,salsa,puesto,limón,noche
Cebolla|Tiene un efecto emocional|lágrimas,capas,cuchillo,picar,olor
Miel|Hay muchas trabajadoras detrás|abejas,dulce,pegajosa,frasco,dorada
Pan tostado|Un minuto de más y se arruina|desayuno,mantequilla,crujiente,migas,salta`),
  Objetos: lineas_(`
Paraguas|Se olvida justo cuando hace falta|lluvia,abrir,viento,mango,mojado
Control remoto|Se pierde sin salir de la sala|sofá,botones,pilas,canal,pelea
Maleta|Nunca cabe todo|ruedas,viaje,cierre,ropa,pesada
Espejo|Te dice la verdad cada mañana|reflejo,baño,peinado,vidrio,mirarse
Reloj|Manda en tu día|agujas,muñeca,puntual,tictac,alarma
Almohada|Pasas horas con ella y casi no la ves|cama,suave,plumas,sueño,funda
Escalera|Te ayuda a llegar, pero con cuidado|peldaños,subir,altura,pintor,equilibrio
Llaves|Las buscas cuando ya vas tarde|puerta,bolsillo,llavero,metal,perdidas
Lentes|A veces los buscas y los traes puestos|ver,cristal,cara,lectura,marco
Cepillo de dientes|No se presta|mañana,pasta,cerdas,baño,sonrisa
Guitarra|Muchos empiezan y pocos siguen|cuerdas,música,fogata,madera,acordes
Televisor|Reúne a la familia y a veces la divide|pantalla,sala,noticias,volumen,series
Mochila|Lleva más de lo que debería|espalda,escuela,cierres,tirantes,libros
Vela|Se hace pequeña mientras trabaja|cera,fuego,mecha,apagón,pastel
Globo|Es alegre, pero frágil|aire,fiesta,explotar,colores,flotar
Tijeras|Se usan con cuidado y se guardan con cuidado|cortar,papel,filo,dedos,manualidades
Refrigerador|Lo abres aunque no tengas hambre|frío,cocina,luz,sobras,imanes
Silla|Siempre hay una ocupada por ropa|patas,mesa,sentarse,madera,respaldo
Bicicleta|Dicen que nunca se olvida|pedales,ruedas,casco,equilibrio,cadena
Cámara|Todos cambian de cara cuando aparece|foto,sonrisa,lente,recuerdo,flash`),
  Animales: lineas_(`
Pingüino|Va elegante a todas partes|hielo,frío,aletas,nadar,caminar gracioso
Elefante|Es difícil no verlo|trompa,grande,orejas,memoria,gris
Jirafa|Tiene buena vista desde donde está|cuello,manchas,alta,hojas,sabana
Pulpo|Podría hacer muchas cosas a la vez|tentáculos,tinta,mar,ventosas,ocho
Gato|Hace lo que quiere|bigotes,siesta,ronroneo,caja,uñas
Perro|Se alegra más que nadie al verte|paseo,ladrido,cola,correa,pelota
Tortuga|No conoce la prisa|caparazón,lenta,años,lechuga,mar
Loro|Cuidado con lo que dices cerca|plumas,repetir,jaula,colores,pirata
Tiburón|Tiene mala fama en el cine|aleta,dientes,mar,película,miedo
Abeja|Trabaja mucho y no le gusta que la molesten|miel,flores,zumbido,rayas,picadura
Camaleón|Es bueno para pasar desapercibido|colores,lengua,rama,ojos,lento
Canguro|Lleva todo encima|saltos,bolsa,Australia,cola,boxeo
Caracol|Nunca está lejos de casa|concha,lento,baba,jardín,lluvia
Murciélago|Tiene los horarios al revés|noche,cueva,colgado,alas,oscuridad
León|Tiene fama de jefe|melena,rugido,selva,rey,siesta
Gallina|Se levanta temprano|huevos,corral,plumas,maíz,pollitos
Mariposa|Antes era muy distinta|alas,flores,oruga,colores,primavera
Rana|Se escucha más de noche|salto,charco,verde,mosca,lengua`),
  Profesiones: lineas_(`
Dentista|Te hace preguntas cuando no puedes contestar|muelas,sillón,taladro,boca abierta,limpieza
Piloto|Su oficina tiene la mejor vista|cabina,uniforme,nubes,avión,despegue
Detective|Vive haciendo preguntas|lupa,pistas,misterio,sospechoso,libreta
Bombero|Cuando llega, todos se apartan|sirena,manguera,casco,escalera,camión
Maestro|Repite mucho lo mismo con paciencia|pizarra,tareas,alumnos,lista,examen
Cocinero|Se le juzga con cada bocado|sartén,gorro,recetas,cuchillo,fuego
Astronauta|Viaja muy lejos por trabajo|cohete,casco,Luna,flotar,traje
Payaso|Le pagan por hacer el ridículo|nariz,risa,zapatos,maquillaje,globos
Mago|Todos intentan descubrirlo|sombrero,conejo,cartas,truco,varita
Veterinario|Sus pacientes no explican qué les duele|mascotas,vacuna,perros,mesa,cariño
Jardinero|Su trabajo crece poco a poco|flores,tierra,tijeras,regar,guantes
Taxista|Conoce muchas historias en poco tiempo|calles,tráfico,tarifa,pasajero,radio
Carpintero|Mide dos veces|madera,martillo,clavos,serrucho,mesa
Árbitro|Haga lo que haga, alguien se queja|silbato,tarjeta,reglas,partido,reclamos
Pescador|Exagera un poco al contar su día|red,bote,paciencia,anzuelo,madrugada
Fotógrafo|Siempre está, pero casi nunca sale|cámara,luz,bodas,sonrían,lente`),
  Situaciones: lineas_(`
Primera cita|Todos intentan verse mejor que de costumbre|nervios,flores,restaurante,conversación,perfume
Mudanza|Descubres cuántas cosas inútiles tienes|cajas,camión,cinta,amigos,cansancio
Entrevista de trabajo|Hay que caer bien en pocos minutos|traje,preguntas,nervios,puntualidad,apretón de manos
Cumpleaños|Le toca a todos una vez al año|pastel,regalos,velas,canción,invitados
Boda|Una fiesta que se planea durante meses|anillos,vestido,baile,invitados,brindis
Examen|El reloj parece correr más rápido|lápiz,silencio,estudio,nervios,calificación
Campamento|Se cambia la comodidad por aventura|tienda,fogata,mosquitos,linterna,estrellas
Apagón|De pronto todos se acuerdan de hablar|velas,oscuridad,linterna,silencio,vecinos
Embotellamiento|Hay mucha gente junta y nadie contento|autos,bocina,semáforo,paciencia,radio
Fiesta sorpresa|Alguien no sabe lo que pasa|esconderse,secreto,gritos,luces,pastel
Nevada|Cambia el color de todo|frío,guantes,muñeco,blanco,trineo
Partido de fútbol|Dura más de lo que dice el reloj|gol,balón,equipo,cancha,porra
Visita al médico|Se espera mucho para hablar poco|espera,receta,estetoscopio,bata,síntomas
Día de limpieza|Aparecen cosas que dabas por perdidas|escoba,polvo,jabón,música,bolsas
Tormenta|Es mejor verla desde adentro|truenos,lluvia,relámpago,ventana,nubes
Karaoke|El talento es opcional|micrófono,letra,canción,aplausos,vergüenza`),
  'Cuentos y fantasía': lineas_(`
Dragón|Suele cuidar algo valioso|fuego,alas,escamas,cueva,tesoro
Sirena|Vive entre dos mundos|cola,mar,canto,cabello,concha
Vampiro|No sale en cualquier horario|capa,noche,colmillos,castillo,ajo
Fantasma|Aparece sin avisar|sábana,susto,casa vieja,noche,transparente
Pirata|Vive de lo ajeno|parche,barco,tesoro,loro,mapa
Robot|Hace lo que le piden, casi siempre|metal,botones,futuro,cables,batería
Superhéroe|Tiene doble vida|capa,poderes,máscara,villano,rescate
Princesa|Vive con muchas reglas|corona,castillo,vestido,baile,cuento
Bruja|Tiene su propia manera de cocinar|escoba,sombrero,caldero,hechizo,gato
Extraterrestre|Vino de lejos, si es que vino|nave,verde,planeta,antenas,luces
Dinosaurio|Ya no se ve por aquí|huesos,enorme,museo,huevo,rugido
Genio de la lámpara|Trabaja por encargo|deseos,humo,tres,frotar,magia`)
};

/**
 * Respuestas Locas: cada frase tiene un tipo y solo se reparten cartas de ese tipo,
 * para que cualquier remate le quede bien. {jugador} se cambia por alguien de la mesa.
 *   cosa  -> algo o alguien, en singular:  "Pedí una pizza y me llegó ____."
 *   hacer -> un verbo sin conjugar:        "Me corrieron del cine por ____."
 *   dicho -> algo que se dice:             "El pirata dijo: “____”"
 */
const BANCO_LOCAS_PREGUNTAS = {
  cosa: lineas_(`
Pedí una pizza y me llegó ____.
{jugador} siempre trae en la mochila ____.
Debajo de la cama de {jugador} hay ____.
La nueva mascota de {jugador} es ____.
Me sacaron una radiografía y encontraron ____.
Para mi cumpleaños solo quiero ____.
El mago metió la mano al sombrero y sacó ____.
La NASA encontró en Marte ____.
En el avión me tocó junto a ____.
El ingrediente secreto de la salsa es ____.
No le tengo miedo a nada, excepto a ____.
Cambio a mi hermano por ____.
{jugador} se casaría con ____.
Entraron a robar a la casa y solo se llevaron ____.
En los billetes debería salir ____.
Santa se equivocó y me trajo ____.
La foto de perfil de {jugador} debería ser ____.
En el aeropuerto revisaron la maleta de {jugador} y encontraron ____.
{jugador} lloró tres días por ____.
Compré un celular por internet y me llegó ____.
El nuevo entrenador de la selección es ____.
Anoche soñé que me perseguía ____.
En su vida pasada, {jugador} fue ____.
Lo que se oye en el techo es ____.
Me quedé en el elevador con ____.
De postre hay ____.
{jugador} se tatuó en la espalda ____.
Fui a la playa y me picó ____.
Gané la rifa. El premio era ____.
Mi abuela escondió en su bolsa ____.
`),
  hacer: lineas_(`
Me corrieron del cine por ____.
El talento oculto de {jugador} es ____.
{jugador} ganó la medalla de oro en ____.
En este museo está prohibido ____.
Cada ocho horas, el doctor me mandó ____.
El secreto de un matrimonio feliz es ____.
{jugador} renunció a su trabajo para ____.
Lo único que aprendí en la escuela fue a ____.
Los extraterrestres vinieron a la Tierra a ____.
Detuvieron a {jugador} por ____.
A las tres de la mañana, {jugador} se levanta a ____.
Mi abuela se hizo famosa por ____.
En la primera cita, nunca es buena idea ____.
Mi propósito de año nuevo es dejar de ____.
A la boda solo fui a ____.
El nuevo deporte olímpico es ____.
Cuando nadie está mirando, a {jugador} le gusta ____.
Si gano la lotería, lo primero que haré es ____.
Mi robot se descompuso y ahora solo sabe ____.
El superpoder de {jugador} es ____.
Perdí el avión por ____.
Para impresionar a mis suegros intenté ____.
No me quiero morir sin antes ____.
A {jugador} le pagan por ____.
Mi mamá solo me dio un consejo: nunca ____.
En la entrevista de trabajo me pidieron ____.
La clave para vivir cien años es ____.
Unos van al gimnasio. {jugador} prefiere ____.
Los vecinos se quejaron: {jugador} no deja de ____.
Me castigaron un mes por ____.
`),
  dicho: lineas_(`
Me declararon su amor y contesté: “____”
Las últimas palabras del pirata fueron: “____”
El bebé habló por primera vez y dijo: “____”
Me detuvo la policía y dije: “____”
{jugador} se topó con un oso y le dijo: “____”
En plena boda le preguntaron si aceptaba y {jugador} dijo: “____”
Mi despertador ya no suena. Ahora dice: “____”
Le van a hacer una estatua a {jugador}. Abajo dirá: “____”
{jugador} se equivocó de chat y le mandó a su jefe: “____”
Los extraterrestres mandaron su primer mensaje: “____”
El perro aprendió a hablar y lo primero que dijo fue: “____”
{jugador} ganó el Óscar y en su discurso dijo: “____”
El letrero en la puerta de {jugador} dice: “____”
Llegué tarde al trabajo y mi excusa fue: “____”
El piloto agarró el micrófono y dijo: “____”
{jugador} le preguntó al espejo mágico y le contestó: “____”
Abrí la galleta de la fortuna y decía: “____”
La camiseta favorita de {jugador} dice: “____”
Mi abuela vio mi corte de pelo y dijo: “____”
A media operación, el cirujano dijo: “____”
El fantasma de la casa por fin habló: “____”
La maestra calificó mi examen y escribió: “____”
Le dije a mi mamá que tenía hambre y contestó: “____”
{jugador} contesta el teléfono diciendo: “____”
El loro de {jugador} repite todo el día: “____”
El GPS se cansó de {jugador} y le dijo: “____”
Rapunzel se asomó por la torre y gritó: “____”
Santa leyó la carta de {jugador} y dijo: “____”
Nos vio llegar el mesero y dijo: “____”
A mitad del maratón, {jugador} gritó: “____”
`)
};

const BANCO_LOCAS_CARTAS = {
  cosa: lineas_(`
un pato enojado
una chancla voladora
un tamal con lentes
una abuela en patineta
medio taco
un calcetín mojado
un pollo con corbata
una cabra con licencia
un mapache con prisa
una papa
un aguacate pasado
un payaso en su día libre
una vaca en bikini
un perro con maestría
un pingüino en chanclas
un chile que “no pica”
un hámster musculoso
un queso con pelos
un cocodrilo con frenos
una piñata igualita a mí
una licuadora poseída
un bebé con bigote
una gallina detective
un flan nervioso
un frijol en el diente
una tortuga con turbo
un gato que cobra renta
una paloma mafiosa
un caracol en moto
un oso en calzones
un vampiro con caries
una llama que escupe
un unicornio despeinado
un pepino
un elote de traje
un foco fundido
un chicle usado
un recibo de la luz
un zombi vegetariano
un zapato sin su par
un pulpo cariñoso
un dinosaurio tímido
una momia sin papel
un mosquito cantante
una silla llena de ropa
un refrigerador vacío
un disfraz de lechuga
un ratón con tarjeta de crédito
una rana en terapia
una peluca
una tía con karaoke
un ninja ruidoso
un cactus con ganas de abrazos
un control sin pilas
un robot chismoso
una lombriz con sombrero
un tiburón sin dientes
un moco famoso
un gas misterioso
una salchicha bailarina
un loro grosero
una bolsa llena de bolsas
un muñeco de nieve sudado
una jirafa con bufanda
un huevo con ojos
un mariachi perdido
un fantasma con hambre
una pelusa de ombligo
un señor en pijama
una sopa fría
un burro con wifi
una señora que dice “ay, no”
un dragón con hipo
un pirata mareado
una cucaracha con tacones
un pan mordido
un pie izquierdo extra
un ex de alguien
un aplauso incómodo
una nube con mal humor
`),
  hacer: lineas_(`
roncar
bailar con la escoba
oler calcetines
ladrarle al cartero
llorar con los comerciales
regañar a las plantas
contar chistes malos
gritar “¡gol!” en silencio
abrazar desconocidos
dormir con los ojos abiertos
masticar con la boca abierta
esconder el control remoto
robar papas ajenas
cantar en la regadera
estornudar encima de todos
perseguir palomas
fingir un desmayo
pedir fiado
lamer la tapa del yogur
correr en cámara lenta
usar calzones de superhéroe
caminar como pingüino
esconder el último taco
abrir la puerta en toalla
saludar a quien no era
comer pastel a escondidas
imitar gallinas
pelear con la licuadora
espiar a los vecinos
dar consejos que nadie pidió
bailar en el elevador
decir “ya voy” y no ir
echarle la culpa al perro
hacer berrinche
platicar con el espejo
poner cumbias a todo volumen
pedir la cuenta y correr
jugar con la comida
reír en el peor momento
ver videos de gatitos
repetir plato cinco veces
cobrar los abrazos
besar un sapo
peinar al gato
bañar pescados
tocar el timbre y correr
mandar audios de diez minutos
comer la tarea
quemar el agua
hacer ruidos de motor
maullar
contar chismes
no hacer nada
responder “igualmente” al mesero
bailar sin música
dormir en la regadera
tropezar con el aire
soplarle a la sopa ajena
eructar el abecedario
chupar limones
hablar en tercera persona
abrir el refri cada cinco minutos
vender piedras
cortar pizza con tijeras
rascarle la espalda a un extraño
aplaudirle al microondas
hacer drama
poner cara de foto
hablar con la boca llena
morder el helado
ponerle nombre a las moscas
usar chanclas con calcetines
apostar los zapatos
hacer trampa en la lotería
dar vueltas hasta marear a alguien
comer sandía con cuchara
gritarle a la tele
silbar muy mal
`),
  dicho: lineas_(`
No, gracias.
¿Y la comida?
Depende, ¿quién pregunta?
Mi mamá no me deja.
Yo no fui.
Fue el perro.
Ya casi llego.
¿Me lo das por escrito?
Cinco minutitos más.
Huele raro.
¿Con salsa o sin salsa?
Sí, pero no.
Ni modo.
Uy.
Se me hizo fácil.
¡Agáchense!
¿Tienen wifi?
Eso dicen todos.
Te lo dije.
Hoy no. Mañana.
Perdón, estaba en silencio.
¿Alguien vio mis pantalones?
Esto no venía en el manual.
Igualmente.
¿Cuánto es lo menos?
Esto se va a descontrolar.
En las fotos se veía más grande.
No sé, es mi primer día.
Ay, qué pena.
¿Ya puedo llorar?
Se aceptan propinas.
¡Corran!
¡Sorpresa!
Quiero hablar con el gerente.
Nadie me entiende.
Miau.
Firme aquí, por favor.
Estoy a dieta.
¿Tú otra vez?
Eso no se toca.
Se acabó el papel.
¿Quién trajo el pastel?
No me veas así.
Con esa cara, no.
Mejor pedimos pizza.
Apaga la luz al salir.
Tienes cara de lunes.
Había dos por uno.
Ponte suéter.
Aquí no es.
Me debes dinero.
Eso te pasa por andar con el celular.
¿Y si mejor nos vamos?
Me dan alergia los lunes.
Lo leí en internet.
No tengo pruebas, pero tampoco dudas.
¡Guácala!
¡Bingo!
Pregúntale a tu papá.
Estaba así cuando llegué.
Dejé los frijoles en la lumbre.
Esto cuenta como ejercicio.
Sonríe, te están grabando.
Un aplauso para mí.
¿Eso era todo?
Yo solo vine por la comida.
Se cancela todo.
Otra vez, pero con ganas.
Prefiero no opinar.
Shhh, ahí viene.
¿Me prestas tu baño?
A mí ni me miren.
Quítate, que ahí voy.
No era penal.
Traigo prisa.
¿Es con ropa?
Hay comida en la casa.
`)
};

const BANCO_MIMICA = {
  'Acción': lineas_(`
Armar un mueble sin instrucciones
Hacer fila en el banco
Estacionarse en reversa
Cambiar un pañal
Tomarse una selfie
Buscar señal de celular
Doblar una sábana ajustable
Matar un mosquito
Caminar sobre hielo
Pelar una cebolla
Inflar un globo
Lavar los platos
Pasear a un perro muy fuerte
Ponerse unos pantalones ajustados
Cocinar panqueques
Volar una cometa
Remar en un bote
Escalar una montaña
Enhebrar una aguja
Abrir un frasco difícil
Pintar una pared
Bañar a un gato
Montar a caballo
Pescar un pez enorme
Tender la cama
Comer espagueti
Lavarse los dientes
Cargar bolsas del supermercado
Buscar las llaves
Envolver un regalo
Planchar una camisa
Bailar con vergüenza
Tocar la guitarra
Tocar la batería
Hacer malabares
Subir escaleras cansado
Caminar contra el viento
Quitarse un suéter apretado
Servir sopa caliente
Construir un castillo de arena`),
  Personaje: lineas_(`
Árbitro de fútbol
Director de orquesta
Vampiro
Astronauta
Mesero con demasiados platos
Estatua viviente
Pirata
Robot
Superhéroe
Zombi
Bailarina de ballet
Payaso
Mago
Fantasma
Policía de tránsito
Bombero
Dentista
Peluquero
Momia
Bruja
Rey
Abuelita tejiendo
Bebé con hambre
Surfista
Ninja
Vaquero
Fotógrafo
Cartero
Salvavidas
Sirena`),
  Animal: lineas_(`
Canguro
Flamenco
Cangrejo
Perezoso
Elefante
Gorila
Pingüino
Gallina
Serpiente
Jirafa
Rana
Conejo
Mono
Pulpo
Águila
Tortuga
Gato enojado
Perro feliz
Caballo
Murciélago
Oso
Tiburón
Pavo real
Araña
Hormiga cargando comida`),
  Objeto: lineas_(`
Licuadora
Puerta giratoria
Lavadora
Semáforo
Tostador
Reloj despertador
Tijeras
Paraguas en el viento
Ventilador
Bicicleta
Aspiradora
Teléfono antiguo
Palomitas en el microondas
Helicóptero
Tren
Columpio
Trampolín
Cámara de fotos
Resbaladilla
Yoyo
Cohete despegando
Piñata`),
  'Películas y cuentos': lineas_(`
Titanic
King Kong
Rocky
Tiburón
El Rey León
Spider-Man
Batman
Harry Potter
Frozen
Toy Story
Buscando a Nemo
Parque Jurásico
Cenicienta
Pinocho
Peter Pan
Blancanieves
Caperucita Roja
Los tres cerditos
Aladino
Shrek
Kung Fu Panda
La Bella y la Bestia`),
  'Situación': lineas_(`
Primera clase de yoga
Montaña rusa
Ascensor descompuesto
Comer algo muy picante
Despertar tarde
Pisar una pieza de juguete descalzo
Un estornudo que no sale
Perder el autobús
Piso recién encerado
Ver una araña en el baño
Recibir un regalo que no te gusta
Ganar la lotería
Quedarse sin papel higiénico
Celular a punto de caer al agua
Ducha de agua fría
Película de terror
Gol en el último minuto
Chicle en el zapato
Tráfico con ganas de ir al baño
Baile en una boda
Foto familiar
Helado que se derrite
Turbulencia en el avión
Soplar las velas del pastel
Dormirse en clase
Mareo en un barco
Puerta de vidrio muy limpia
Primer día de gimnasio`),
  Deporte: lineas_(`
Esgrima
Boliche
Tenis
Natación
Boxeo
Golf
Baloncesto
Béisbol
Karate
Esquí
Patinaje sobre hielo
Levantamiento de pesas
Voleibol
Tiro con arco
Salto con garrocha
Sumo
Ping-pong
Gimnasia
Buceo
Carrera de relevos`)
};

/** pregunta | correcta | tres incorrectas. El orden de las opciones se sortea al copiarlas. */
const BANCO_TRIVIA = {
  'Geografía': lineas_(`
¿Cuál es la capital de Australia?|Canberra|Sídney|Melbourne|Perth
¿En qué país está el desierto de Atacama?|Chile|Perú|Argentina|Bolivia
¿Cuál es el océano más grande?|Pacífico|Atlántico|Índico|Ártico
¿Cuál es la capital de Canadá?|Ottawa|Toronto|Montreal|Vancouver
¿En qué país está la Torre de Pisa?|Italia|Francia|España|Grecia
¿Cuál es el país más grande del mundo por superficie?|Rusia|Canadá|China|Brasil
¿En qué continente está Egipto?|África|Asia|Europa|Oceanía
¿Cuál es la montaña más alta del mundo sobre el nivel del mar?|Everest|K2|Aconcagua|Kilimanjaro
¿Qué país tiene forma de bota?|Italia|Portugal|Noruega|Japón
¿Cuál es la capital de Japón?|Tokio|Kioto|Osaka|Hiroshima
¿Qué idioma se habla principalmente en Brasil?|Portugués|Español|Francés|Italiano
¿Cuál es la capital de Perú?|Lima|Cusco|Quito|La Paz
¿Entre qué dos continentes se reparte la ciudad de Estambul?|Europa y Asia|Asia y África|Europa y África|Asia y Oceanía
¿En qué país están las ruinas de Tikal?|Guatemala|México|Honduras|Belice
¿Qué canal une el Atlántico con el Pacífico?|Canal de Panamá|Canal de Suez|Canal de la Mancha|Canal de Corinto
¿Cuál es el país más pequeño del mundo?|Ciudad del Vaticano|Mónaco|San Marino|Malta
¿Cuál es la capital de Argentina?|Buenos Aires|Rosario|Córdoba|Montevideo
¿En qué país está la Gran Muralla?|China|India|Mongolia|Corea del Sur`),
  Ciencia: lineas_(`
¿Cuál es el planeta más grande del sistema solar?|Júpiter|Saturno|Neptuno|Urano
¿Qué símbolo químico corresponde al oro?|Au|Ag|Or|Go
¿Cuántos huesos tiene un adulto promedio?|206|186|226|246
¿Qué gas absorben las plantas para la fotosíntesis?|Dióxido de carbono|Oxígeno|Nitrógeno|Hidrógeno
¿Cuál es el planeta más cercano al Sol?|Mercurio|Venus|Marte|Tierra
¿A qué temperatura hierve el agua al nivel del mar?|100 °C|90 °C|80 °C|120 °C
¿Cuál es el órgano más grande del cuerpo humano?|La piel|El hígado|El cerebro|Los pulmones
¿Qué planeta es conocido como el planeta rojo?|Marte|Venus|Júpiter|Saturno
¿De qué está hecho principalmente el Sol?|Hidrógeno y helio|Lava|Oxígeno|Hierro
¿Cuántas patas tiene una araña?|8|6|10|12
¿Qué aparato mide la temperatura?|Termómetro|Barómetro|Cronómetro|Altímetro
¿Qué parte de la planta absorbe el agua del suelo?|La raíz|La flor|La hoja|El fruto
¿Cómo se llama el satélite natural de la Tierra?|La Luna|Titán|Europa|Fobos
¿Qué vitamina ayuda a producir el cuerpo la luz del sol?|Vitamina D|Vitamina C|Vitamina A|Vitamina K
¿Qué sale de una oruga después de la metamorfosis?|Una mariposa o polilla|Una abeja|Una libélula|Un escarabajo
¿Qué órgano bombea la sangre?|El corazón|El pulmón|El riñón|El estómago
¿Cuál es el metal líquido a temperatura ambiente?|Mercurio|Plomo|Aluminio|Estaño
¿Qué estudia la paleontología?|Los fósiles|Las estrellas|El clima|Los volcanes`),
  Historia: lineas_(`
¿En qué año cayó el Muro de Berlín?|1989|1991|1985|1979
¿Qué civilización construyó Machu Picchu?|Inca|Maya|Azteca|Olmeca
¿En qué año llegó el ser humano a la Luna?|1969|1965|1972|1959
¿Quién fue la primera persona en pisar la Luna?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
¿En qué año llegó Cristóbal Colón a América?|1492|1521|1453|1510
¿Qué barco se hundió en 1912 tras chocar con un iceberg?|Titanic|Lusitania|Britannic|Bismarck
¿Quién fue el primer presidente de Estados Unidos?|George Washington|Abraham Lincoln|Thomas Jefferson|John Adams
¿Para quiénes se construyeron las pirámides de Guiza?|Faraones|Emperadores romanos|Sultanes|Vikingos
¿En qué año terminó la Segunda Guerra Mundial?|1945|1939|1918|1950
¿Qué pueblo navegaba en barcos llamados drakkar?|Vikingos|Romanos|Fenicios|Persas
¿Qué ciudad quedó sepultada por el volcán Vesubio?|Pompeya|Atenas|Cartago|Troya
¿Qué antigua civilización creó los Juegos Olímpicos?|Griega|Romana|Egipcia|Persa
¿Qué inventó Gutenberg en Europa en el siglo XV?|La imprenta de tipos móviles|El telescopio|La brújula|El reloj de pulsera
¿Quién fue la famosa reina de Egipto aliada de Marco Antonio?|Cleopatra|Nefertiti|Isabel I|Helena`),
  'Arte y libros': lineas_(`
¿Quién pintó "La noche estrellada"?|Vincent van Gogh|Claude Monet|Pablo Picasso|Salvador Dalí
¿Quién escribió "Cien años de soledad"?|Gabriel García Márquez|Mario Vargas Llosa|Julio Cortázar|Isabel Allende
¿Qué detective vive en el 221B de Baker Street?|Sherlock Holmes|Hércules Poirot|Philip Marlowe|Auguste Dupin
¿Quién pintó la Mona Lisa?|Leonardo da Vinci|Miguel Ángel|Rafael|Botticelli
¿Quién escribió "Don Quijote de la Mancha"?|Miguel de Cervantes|Lope de Vega|Federico García Lorca|Francisco de Quevedo
¿Cómo se llama el fiel compañero de Don Quijote?|Sancho Panza|Rocinante|Lazarillo|Dulcinea
¿Quién escribió "Romeo y Julieta"?|William Shakespeare|Charles Dickens|Oscar Wilde|Jane Austen
¿Qué le crece a Pinocho cuando miente?|La nariz|Las orejas|Los pies|El cabello
¿En qué se convierte la carroza de Cenicienta a medianoche?|En una calabaza|En un zapato|En una manzana|En un ratón
¿Quién escribió "El principito"?|Antoine de Saint-Exupéry|Julio Verne|Victor Hugo|Alejandro Dumas
¿Qué color se obtiene al mezclar azul y amarillo?|Verde|Morado|Naranja|Café
¿Quién pintó el techo de la Capilla Sixtina?|Miguel Ángel|Leonardo da Vinci|Rafael|Donatello
¿Qué persigue el Capitán Ahab en la novela "Moby Dick"?|Una ballena|Un tesoro|Un barco fantasma|Un tiburón
¿De qué país era la pintora Frida Kahlo?|México|España|Colombia|Argentina`),
  'Cine y televisión': lineas_(`
¿Quién dirigió "Parque Jurásico"?|Steven Spielberg|James Cameron|George Lucas|Ridley Scott
¿Qué clase de animal es Nemo?|Pez payaso|Pez globo|Caballito de mar|Pez espada
¿Cómo se llama el vaquero de "Toy Story"?|Woody|Buzz|Rex|Andy
¿Quién es el padre de Simba en "El Rey León"?|Mufasa|Scar|Rafiki|Pumba
¿De qué color es la piel de Shrek?|Verde|Azul|Gris|Amarilla
¿Dónde vive Bob Esponja?|En una piña|En una concha|En una roca|En un barco
¿Cómo se llama la hermana de Elsa en "Frozen"?|Anna|Aurora|Ariel|Mérida
¿A qué escuela asiste Harry Potter?|Hogwarts|Durmstrang|Beauxbatons|Narnia
¿De qué color es la pastilla que toma Neo en "Matrix"?|Roja|Azul|Verde|Negra
¿Cuál es el nombre real de Spider-Man, el original?|Peter Parker|Clark Kent|Bruce Wayne|Tony Stark
¿Qué familia de dibujos vive en Springfield?|Los Simpson|Los Picapiedra|Los Supersónicos|Los Increíbles
¿Qué come Popeye para ponerse fuerte?|Espinacas|Zanahorias|Brócoli|Plátanos
¿Qué instrumento toca Miguel en "Coco"?|Guitarra|Piano|Trompeta|Violín
¿En qué ciudad ficticia vive Batman?|Gotham|Metrópolis|Star City|Wakanda`),
  'Música': lineas_(`
¿Cuántas teclas tiene un piano estándar?|88|66|76|96
¿De qué ciudad inglesa eran los Beatles?|Liverpool|Mánchester|Londres|Birmingham
¿Cuántas cuerdas tiene una guitarra clásica?|6|4|5|8
¿Qué instrumento tocaba principalmente Mozart?|Piano|Trompeta|Arpa|Guitarra
¿De qué país es originario el tango, además de Uruguay?|Argentina|Cuba|México|España
¿Quién fue conocido como el Rey del Pop?|Michael Jackson|Elvis Presley|Prince|Freddie Mercury
¿Qué compositor siguió creando música tras perder el oído?|Beethoven|Vivaldi|Chopin|Bach
¿A qué familia pertenece el violín?|Cuerda|Viento|Percusión|Metal
¿De qué país es Shakira?|Colombia|Venezuela|México|Argentina
¿Qué banda cantaba "Bohemian Rhapsody"?|Queen|ABBA|Pink Floyd|U2
¿Cuántas líneas tiene un pentagrama?|5|4|6|7`),
  Deportes: lineas_(`
¿Cada cuántos años se juega la Copa Mundial de fútbol?|4|2|5|6
¿Cuántos jugadores por equipo hay en la cancha de fútbol?|11|9|10|12
¿Cuántos aros tiene el símbolo olímpico?|5|4|6|7
¿En qué deporte se hace un "jonrón"?|Béisbol|Tenis|Golf|Rugby
¿Cuánto vale un tiro libre en baloncesto?|1 punto|2 puntos|3 puntos|Medio punto
¿Qué país ganó el Mundial de fútbol de 2022?|Argentina|Francia|Croacia|Brasil
¿En qué deporte destacó Usain Bolt?|Atletismo|Natación|Boxeo|Ciclismo
¿Qué deporte se juega en Wimbledon?|Tenis|Golf|Críquet|Polo
¿De qué color es la camiseta del líder del Tour de Francia?|Amarilla|Roja|Verde|Blanca
¿Cuántos bolos se derriban en una chuza?|10|8|9|12
¿Qué pieza de ajedrez recibe el jaque mate?|Rey|Reina|Torre|Alfil
¿Cuánto mide aproximadamente un maratón?|42 kilómetros|21 kilómetros|30 kilómetros|50 kilómetros`),
  Animales: lineas_(`
¿Cuántos corazones tiene un pulpo?|3|1|2|8
¿Cuál es el animal terrestre más rápido?|Guepardo|León|Caballo|Antílope
¿Cuál es el animal más grande del planeta?|Ballena azul|Elefante africano|Tiburón ballena|Calamar gigante
¿Qué ave no puede volar?|Pingüino|Pelícano|Gaviota|Cigüeña
¿Qué come principalmente el panda gigante?|Bambú|Peces|Eucalipto|Hormigas
¿Cómo se llama la cría de la vaca?|Ternero|Potro|Cordero|Cabrito
¿Qué animal duerme colgado boca abajo?|Murciélago|Búho|Mapache|Ardilla
¿Cuál de estos es un mamífero?|Delfín|Tiburón|Pulpo|Salmón
¿Qué animal es famoso por construir presas?|Castor|Nutria|Tejón|Topo
¿Cuántas jorobas tiene un dromedario?|Una|Dos|Tres|Ninguna
¿Qué animal cambia de color según su entorno o estado?|Camaleón|Iguana|Koala|Jirafa
¿De qué se alimentan principalmente los koalas?|Hojas de eucalipto|Bambú|Insectos|Bayas
¿Qué insecto produce miel?|Abeja|Hormiga|Mariposa|Libélula
¿Quién incuba el huevo del pingüino emperador en invierno?|El macho|La hembra|Las crías mayores|Nadie, lo entierran`),
  Comida: lineas_(`
¿Cuál es el ingrediente principal del hummus?|Garbanzo|Lenteja|Berenjena|Haba
¿De qué fruta se hace el guacamole?|Aguacate|Mango|Limón|Papaya
¿De qué país es originario el sushi?|Japón|China|Tailandia|Corea del Sur
¿Con qué se hace el chocolate?|Cacao|Café|Vainilla|Canela
¿Qué fruta se seca para obtener pasas?|Uva|Ciruela|Higo|Cereza
¿De qué país es típica la paella?|España|Italia|Perú|Portugal
¿Qué especia es famosa por ser la más cara del mundo?|Azafrán|Canela|Pimienta|Comino
¿De qué animal es la leche del queso manchego?|Oveja|Vaca|Cabra|Búfala
¿Qué ingrediente hace crecer la masa del pan?|Levadura|Sal|Aceite|Azúcar glas
¿Qué país es famoso por el ceviche como plato nacional?|Perú|Italia|Cuba|Francia
¿De qué se hacen las tortillas tradicionales de América Central y México?|Maíz|Arroz|Papa|Yuca`),
  'Vida diaria': lineas_(`
¿Cuántos minutos tiene un día completo?|1440|1240|1640|2400
¿Cuántos días tiene un año bisiesto?|366|365|364|367
¿Cuántos lados tiene un hexágono?|6|5|7|8
¿Qué día tiene febrero solo en los años bisiestos?|29|28|30|31
¿Cuántas cartas tiene una baraja francesa sin comodines?|52|48|50|54
¿Cuántos ceros tiene un millón?|6|5|7|9
¿Qué significa la "www" de una página web?|World Wide Web|World Web Window|Wide World Wifi|Web World Work
¿Cuántos colores se cuentan tradicionalmente en el arcoíris?|7|5|6|8
¿Cuántos centímetros tiene un metro?|100|10|1000|60
¿Cuánto suman las caras opuestas de un dado?|7|6|8|9
¿Qué número romano es la "X"?|10|5|50|100
¿Cuántos años tiene un siglo?|100|10|50|1000
¿Cuánto es la mitad de la mitad de cien?|25|50|20|10
¿Qué pesa más: un kilo de plumas o un kilo de hierro?|Pesan igual|El hierro|Las plumas|Depende del clima`)
};

const BANCO_FRASES = [
  ['lobby', 'Escaneen el código. Es la parte fácil.'],
  ['lobby', 'Los estoy esperando. Sin presión, pero los estoy esperando.'],
  ['lobby', 'Elijan un buen nombre. Lo voy a repetir toda la noche.'],
  ['lobby', 'Si falta gente, tengo bots. Son educados y no se comen la botana.'],
  ['esperando_uno', 'Todos viendo a {pendiente} ahorita mismo.'],
  ['esperando_uno', '{pendiente}, tampoco estás firmando un contrato. Dale clic.'],
  ['esperando_uno', 'Solo falta {pendiente}. Tómate tu tiempo. Bueno, no tanto.'],
  ['esperando_uno', '{pendiente} lo está pensando como si fuera examen final.'],
  ['esperando_varios', 'Piensen lo que quieran. Al final igual se van a arrepentir.'],
  ['esperando_varios', 'Sin copiarle al de al lado.'],
  ['esperando_varios', 'Confíen en su instinto. O en la suerte, que se parece.'],
  ['victoria_ronda', 'Ronda para {ganador}. +{puntos} pts.'],
  ['victoria_ronda', '{ganador} suma puntos mientras {ultimo} sigue viendo de lejos.'],
  ['victoria_ronda', 'Se la llevó {ganador}. Sin sorpresas.'],
  ['victoria_ronda', '{ganador} se lleva {puntos} puntos y va a presumirlo.'],
  ['victoria_ronda', 'Bien jugado, {ganador}. {ultimo}, todavía hay esperanza.'],
  ['victoria_varios', 'Ronda para {ganador}. +{puntos} pts.'],
  ['victoria_varios', 'Puntos para {ganador}. Qué conveniente ponerse de acuerdo.'],
  ['victoria_varios', '{ganador} celebran. Los demás aplauden por educación.'],
  ['impostor_inicio', 'Alguien aquí no tiene idea de qué están hablando. Bueno, más de lo normal.'],
  ['impostor_inicio', 'Pistas cortas, caras serias. Empieza {empieza}.'],
  ['impostor_inicio', '{empieza} rompe el hielo. Una sola pista, y con cuidado.'],
  ['impostor_voto', 'Acusen con confianza. Las disculpas son después.'],
  ['impostor_voto', 'Hora de señalar. Con cariño, que es familia.'],
  ['impostor_atrapado', '{impostor} no duró ni dos minutos mintiendo.'],
  ['impostor_atrapado', '{impostor}, la próxima vez practica frente al espejo.'],
  ['impostor_gana', '{impostor} les vendió humo y todos lo compraron. +250 pts.'],
  ['impostor_gana', '{impostor} mintió con una tranquilidad preocupante. +250 pts.'],
  ['empate', 'Empate. Qué indecisos.'],
  ['empate', 'Empate. Ni para esto se ponen de acuerdo.'],
  ['sin_votos', 'Nadie votó. Un éxito rotundo de participación.'],
  ['locas_voto', 'Elijan la mejor. O la menos preocupante.'],
  ['locas_voto', 'Esto lo escribió alguien de esta mesa. Piénsenlo.'],
  ['mimica_inicio', 'Le toca a {actor}. 60 segundos, cero excusas.'],
  ['mimica_inicio', '{actor} al escenario. Prohibido hablar, permitido hacer el ridículo.'],
  ['mimica_fin', '{actor} logró {total}. Lo importante es que lo intentó.'],
  ['mimica_fin', '{total} para {actor}. Los premios de actuación ya fueron avisados.'],
  ['trivia_fail', 'Cero aciertos. Qué silencio tan incómodo.'],
  ['trivia_fail', 'Nadie. Hagamos como que esto no pasó.'],
  ['cambio_lider', '{lider} toma el primer lugar. Disfrútalo mientras dure.'],
  ['cambio_lider', 'Atención: ahora manda {lider}.'],
  ['podio', 'La noche es de {ganador}. Los demás hicieron acto de presencia.'],
  ['podio', 'Aplausos para {ganador}. Revancha cuando quieran.']
];

/** ¿Qué tanto me conoces? pregunta | cuatro opciones. Una persona contesta con la verdad y las demás adivinan. */
const BANCO_CONOCES = lineas_(`
Un sábado libre, ¿qué prefiero?|Dormir hasta tarde|Salir a pasear|Ver series|Juntarme con gente
¿Qué haría primero si me gano la lotería?|Viajar|Comprar casa|Ahorrarlo todo|No contarle a nadie
¿Qué superpoder elegiría?|Volar|Ser invisible|Leer la mente|Viajar en el tiempo
¿Qué es lo primero que hago al despertar?|Ver el teléfono|Ir al baño|Dormir otro rato|Pensar en el desayuno
¿Qué comida no me cansaría nunca?|Pizza|Tacos|Pollo frito|Hamburguesa
¿Qué me da más miedo?|Las arañas|Las alturas|La oscuridad|Hablar en público
¿Cómo llego normalmente a una cita?|Antes de la hora|Justo a tiempo|Un poco tarde|Cuando ya van por el postre
¿Qué animal me gustaría ser?|Águila|Delfín|Gato de casa|León
¿Qué hago cuando me enojo?|Me quedo en silencio|Lo digo de una vez|Me voy a dormir|Se me pasa en cinco minutos
¿Dónde me gustaría vivir?|En la playa|En la montaña|En una gran ciudad|Donde vivo ahora
¿Qué olvido más seguido?|Las llaves|Los cumpleaños|Contestar mensajes|A qué entré al cuarto
¿Qué película elegiría hoy?|Comedia|Terror|Acción|Romántica
¿Qué haría en una isla desierta?|Construir un refugio|Buscar comida|Entrar en pánico|Tomar el sol
¿Qué postre elijo?|Helado|Pastel de chocolate|Flan|Fruta
¿Cuál es mi excusa favorita?|Había tráfico|Me quedé dormido|No vi el mensaje|Ya casi llego
¿Qué trabajo me divertiría más?|Chef|Piloto|Actuar en películas|Cuidar animales
¿Qué clima prefiero?|Mucho sol|Lluvia|Frío con cobija|Fresco con viento
¿Qué hago en una fiesta?|Bailar|Platicar en una esquina|Cuidar la comida|Irme temprano
¿Qué compraría sin necesitarlo?|Zapatos|Algo electrónico|Cosas para la cocina|Dulces
¿Qué época me gustaría visitar?|Los dinosaurios|El antiguo Egipto|Los años 80|El futuro
¿Qué tan bien canto, según yo?|Podría grabar un disco|Solo en la ducha|Canto mal, pero con ganas|Nunca me van a oír
¿Qué me molesta más?|Que mastiquen fuerte|La impuntualidad|Que me interrumpan|El desorden
¿Qué haría si se va la luz?|Contar historias|Dormirme|Buscar velas|Quejarme hasta que vuelva
¿Qué me llevaría en un incendio, además de a la familia?|El teléfono|Las fotos|La mascota|Los documentos
¿Qué mascota tendría?|Perro|Gato|Algo raro, como una iguana|Ninguna, gracias
¿Qué me tocaría hacer en un equipo de robo de película?|El cerebro del plan|Quien maneja|Quien distrae|Quien arruina todo
¿Qué desayuno prefiero?|Huevos con frijoles|Cereal|Panqueques|Solo café
¿Qué hago con las instrucciones de un mueble?|Las leo completas|Veo los dibujos|Las ignoro|Le pido a alguien que lo arme
¿Qué pasaría en una película de terror conmigo?|Sobrevivo|Caigo primero|Me hago amigo del monstruo|Yo era el monstruo
¿Qué hago si encuentro una araña en el cuarto?|La saco con cuidado|Le tiro una chancla|Grito|Le dejo el cuarto
¿Qué viaje elegiría?|Playa todo incluido|Mochila y aventura|Ciudades y museos|Visitar a la familia
¿Cómo es mi escritorio o mi cuarto?|Impecable|Desorden con orden|Zona de desastre|Depende de la visita
¿Qué tanto pico aguanto?|Nada|Un poquito|Bastante|Entre más pique, mejor
¿Qué me pondría para una fiesta de disfraces?|Superhéroe|Algo de terror|Algo hecho en casa|Iría sin disfraz
¿Qué deporte ganaría?|Fútbol|Natación|Ajedrez|Lanzarme al sofá
¿Qué hago cuando suena la alarma?|Me levanto|La pospongo una vez|La pospongo cinco veces|¿Cuál alarma?
¿Qué regalo me haría más feliz?|Dinero|Una sorpresa hecha a mano|Un viaje|Ropa
¿Qué música pondría en el carro?|Reguetón|Rock|Baladas para llorar|Cumbia
¿Qué hago si me ponen a cocinar?|Un banquete|Lo de siempre|Huevos|Pido a domicilio
¿Qué me haría reír más?|Que alguien se tropiece|Un chiste malo|Un video de animales|Mis propios chistes
¿Qué soy en el chat del grupo?|Quien manda memes|Quien solo lee|Quien manda audios largos|Quien contesta tres días después
¿Qué elegiría para siempre?|Vacaciones sin internet|Internet sin vacaciones|Comida gratis|Transporte gratis
¿Qué me cuesta más?|Levantarme temprano|Decir que no|Guardar un secreto|Pedir perdón
¿Qué me gustaría aprender?|Un idioma|Un instrumento|A bailar bien|Trucos de magia
¿Qué hago con la última rebanada de pizza?|La agarro sin preguntar|Pregunto y la agarro|La parto en dos|La dejo por educación
¿Qué bebida elijo?|Café|Refresco|Agua|Jugo natural
¿Qué tan bien miento?|Nadie se da cuenta|Me da risa|Se me nota en la cara|Yo nunca miento
¿Qué personaje de cuento sería?|El héroe|El villano|Quien da los consejos|Quien pasaba por ahí
¿Cómo gasto mi dinero?|Lo ahorro|En comida|En ropa|No sé, desaparece
¿Qué haría si fuera invisible un día?|Escuchar qué dicen de mí|Asustar a todos|Entrar gratis a todo|Dormir sin que me molesten
`);

/** Al Ojo: pregunta | respuesta en número, sin separador de miles | unidad. */
const BANCO_OJO = lineas_(`
¿Cuántos huesos tiene una persona adulta?|206|huesos
¿En qué año pisó la Luna la primera persona?|1969|año
¿En qué año cayó el Muro de Berlín?|1989|año
¿En qué año se hundió el Titanic?|1912|año
¿Cuántos países son miembros de la ONU?|193|países
¿Cuántos países de África son miembros de la ONU?|54|países
¿Cuántos departamentos tiene Guatemala?|22|departamentos
¿Cuántos metros mide el Everest?|8849|metros
¿Cuántos metros mide la Torre Eiffel, con todo y antenas?|330|metros
¿A cuántos kilómetros está la Luna, en promedio?|384400|kilómetros
¿Cuántas teclas tiene un piano?|88|teclas
¿Cuántas casillas tiene un tablero de ajedrez?|64|casillas
¿Cuántas fichas tiene un dominó clásico?|28|fichas
¿Cuánto suman todos los puntos de un dado?|21|puntos
¿Cuántos elementos tiene la tabla periódica?|118|elementos
¿Cuántos minutos tiene un día?|1440|minutos
¿Cuántas horas tiene una semana?|168|horas
¿Cuántos segundos tiene un día?|86400|segundos
¿Cuántos kilómetros recorre la luz en un segundo?|299792|kilómetros
¿Cuántos metros se corren en un maratón?|42195|metros
¿En qué año se fundó Google?|1998|año
¿En qué año salió a la venta el primer iPhone?|2007|año
¿En qué año nació YouTube?|2005|año
¿En qué año nació WhatsApp?|2009|año
¿En qué año se estrenó Toy Story?|1995|año
¿En qué año se estrenó Blancanieves de Disney?|1937|año
¿En qué año se estrenó El Rey León original?|1994|año
¿En qué año se publicó el primer libro de Harry Potter?|1997|año
¿En qué año fue el primer Mundial de fútbol?|1930|año
¿En qué año fueron los primeros Juegos Olímpicos modernos?|1896|año
¿A cuántos grados Fahrenheit hierve el agua al nivel del mar?|212|grados
¿Cuántos ojos tiene una abeja?|5|ojos
¿Cuántas patas tiene un cangrejo, contando las pinzas?|10|patas
¿Cuántos capítulos suman las dos partes de Don Quijote?|126|capítulos
¿Cuántas cuerdas tiene un arpa de concierto?|47|cuerdas
¿En cuántos días le da Mercurio la vuelta al Sol?|88|días
¿Cada cuántos años, más o menos, pasa el cometa Halley?|76|años
¿Cuántos metros mide la Estatua de la Libertad con su base?|93|metros
¿Cuántos escalones suman los lados de la pirámide de Kukulcán, con la plataforma?|365|escalones
¿Cuántos meses dura el embarazo de una elefanta?|22|meses
¿Cuántos días tarda en nacer un pollito?|21|días
¿En qué año se inauguró el Canal de Panamá?|1914|año
¿Cuántos centímetros de alto mide la Mona Lisa?|77|centímetros
¿Cuántos años duró la Guerra de los Cien Años?|116|años
¿A cuántos centímetros del piso está el aro de baloncesto?|305|centímetros
¿Cuántos centímetros de ancho mide una portería de fútbol?|732|centímetros
¿Cuántas casillas tiene un sudoku?|81|casillas
¿Cuántos cuadritos de color tiene un cubo de Rubik?|54|cuadritos
¿En qué año se patentó el teléfono de Bell?|1876|año
¿Cuántos huesos tiene el cuello de una jirafa?|7|huesos
¿En qué año se independizó Centroamérica de España?|1821|año
¿Cuántas casillas tiene un tablero de Scrabble?|225|casillas
`);

/** Puro Cuento: frase con hueco | la verdad | mentiras para los bots y para completar opciones. */
const BANCO_CUENTO = lineas_(`
El animal nacional de Escocia es ____.|El unicornio|La oveja negra|El monstruo del lago|El zorro rojo|El caballo enano
La popó de los wombats tiene forma de ____.|Cubo|Estrella|Dona|Espiral|Corazón
En Suiza es ilegal tener solo uno de estos animales, porque se deprime: ____.|Conejillo de Indias|Pez dorado|Canario|Gato|Tortuga
Antes de que existiera el borrador, el lápiz se borraba con ____.|Migas de pan|Cáscara de papa|Saliva y tela|Cera de abeja|Piel de limón
Parte de las cenizas del creador del bote de Pringles está enterrada en ____.|Un bote de Pringles|Un campo de papas|Una maceta|El patio de la fábrica|Una caja fuerte
Para no separarse mientras duermen, las nutrias marinas ____.|Se toman de las patas|Se muerden la cola|Cantan en voz baja|Se amarran con hojas de palma|Duermen por turnos
En 1932, el ejército de Australia perdió una "guerra" contra ____.|Los emús|Los canguros|Los conejos|Las hormigas|Los cocodrilos
Antes de los videojuegos, Nintendo empezó fabricando ____.|Naipes|Paraguas|Sandalias|Palillos chinos|Muñecas
En la década de 1830, la salsa de tomate se vendía como ____.|Medicina|Pintura|Perfume|Tinte para el pelo|Veneno para ratas
Los científicos creen que en Saturno llueven ____.|Diamantes|Piedras de sal|Cenizas|Bolas de hierro|Gotas de mercurio
Según un estudio, las vacas se estresan menos cuando están con ____.|Su mejor amiga|Música clásica|Un perro|La puerta abierta|El dueño
Antes de los autos deportivos, Lamborghini fabricaba ____.|Tractores|Bicicletas|Refrigeradoras|Máquinas de coser|Barcos de pesca
El primer objeto que se vendió en eBay fue ____.|Un puntero láser roto|Una guitarra usada|Un reloj de bolsillo|Una muñeca sin cabeza|Una caja de discos
La primera cámara web del mundo se instaló para vigilar ____.|Una cafetera|Una pecera|Un estacionamiento|A un perro|La puerta del jefe
Los tiburones existen desde antes que ____.|Los árboles|El océano|La Luna|Los volcanes|Las bacterias
La Guardia Real de Noruega nombró caballero a ____.|Un pingüino|Un reno|Un cocinero|Un niño de 6 años|Un perro de trineo
El olor de la tierra cuando empieza a llover se llama ____.|Petricor|Terralia|Humedina|Pluviaroma|Geovapor
En el torneo de Wimbledon, quien espanta a las palomas es ____.|Un halcón|Un robot|Un espantapájaros|Un señor con trompeta|Un gato
Las mariposas sienten los sabores con ____.|Las patas|Las alas|Las antenas únicamente|La panza|Los ojos
El plástico de burbujas se inventó para usarse como ____.|Papel tapiz|Colchón|Salvavidas|Ropa de invierno|Juguete
La plastilina Play-Doh se vendía al principio para ____.|Limpiar papel tapiz|Tapar goteras|Hacer moldes dentales|Pescar|Sellar cartas
Uno de los inventores de la máquina de algodón de azúcar era ____.|Dentista|Payaso|Peluquero|Sacerdote|Bombero
Las huellas digitales de este animal se parecen muchísimo a las humanas: ____.|El koala|El mapache|La nutria|El oso hormiguero|El hámster
Con el calor del verano, la Torre Eiffel ____.|Crece unos centímetros|Cambia de color|Hace un zumbido|Se cierra al mediodía|Se inclina hacia el río
El perezoso baja del árbol más o menos una vez por semana para ____.|Hacer popó|Tomar el sol|Buscar pareja|Afilarse las uñas|Estirar las patas
El ojo del avestruz es más grande que su ____.|Cerebro|Corazón|Huevo|Estómago|Pata
Antes de que las naranjas fueran las comunes, muchas zanahorias eran de color ____.|Morado|Verde|Azul|Café|Rosado
El frisbee le debe su nombre a ____.|Una fábrica de pays|Un perro famoso|Un piloto de avión|Un pueblo de Canadá|Un tipo de sombrero
El primer videojuego que se jugó en el espacio fue ____.|Tetris|Pac-Man|Space Invaders|Mario Bros|El solitario
La isla japonesa de Okunoshima es famosa porque está llena de ____.|Conejos|Muñecas|Monos|Relojes|Pavos reales
La palabra "robot" viene de una palabra checa que significa ____.|Trabajo forzado|Hombre de lata|Sin alma|Ayudante|Máquina que camina
La palabra "músculo" viene de una palabra en latín que significa ____.|Ratoncito|Cuerda|Montaña|Pan duro|Piedra
Los cuervos pueden recordar durante años ____.|La cara de quien los trató mal|Cualquier canción|Los días de lluvia|El color de un carro|Su propio nombre
En Australia hay un lago natural de color ____.|Rosa|Negro|Dorado|Morado|Blanco como leche
En Finlandia se celebra el campeonato mundial de ____.|Cargar a la esposa|Dormir en la nieve|Gritarle a un árbol|Comer pescado crudo|Quedarse callado
En una colina de Inglaterra, cada año la gente se lanza a perseguir ____.|Un queso|Una gallina|Un barril de miel|Un sombrero|Una rueda de fuego
La rana de bosque de Norteamérica pasa el invierno ____.|Congelada|Dentro de un tronco con miel|En casas ajenas|Bajo la arena del mar|Migrando a pie
Entre los caballitos de mar, quien queda embarazado es ____.|El macho|El más viejo|Nadie, nacen de algas|Cualquiera de los dos|El más grande
La sangre de los pulpos es de color ____.|Azul|Verde|Negro|Transparente|Morado
El inventor de la primera máquina expendedora, en la antigua Grecia, la hizo para vender ____.|Agua bendita|Vino|Aceitunas|Flores|Pan
`);

/** Emojis: categoría -> emojis | respuesta | otras respuestas válidas. */
const BANCO_EMOJIS = {
  'Película': lineas_(`
🦁👑|El Rey León|Rey León
🧜‍♀️🌊🐠|La Sirenita|Sirenita|Ariel
🚢🧊💔|Titanic|El Titanic
🕷️👨|El Hombre Araña|Spiderman|Hombre araña
🦇👨🌃|Batman|El hombre murciélago
🤠🚀🧸|Toy Story|Historia de juguetes
🐠🔍🌊|Buscando a Nemo|Nemo
❄️👸⛄|Frozen|Frozen una aventura congelada
👻🚫🔫|Los Cazafantasmas|Cazafantasmas|Ghostbusters
🦖🏞️🚙|Parque Jurásico|Jurassic Park|Jurassic World
🧙‍♂️⚡👓|Harry Potter
💍🌋🧝|El Señor de los Anillos|Señor de los anillos
🐼🥋|Kung Fu Panda
🏠🎈👴|Up|Up una aventura de altura
👨‍🍳🐀🇫🇷|Ratatouille
💀🎸🌼|Coco
🐘🎪👂|Dumbo
🏴‍☠️🌊💀|Piratas del Caribe
👠🎃🕛|Cenicienta|La Cenicienta
🍎👸7️⃣|Blancanieves|Blancanieves y los siete enanos
🌹👹👸|La Bella y la Bestia|Bella y Bestia
🧞‍♂️🪔🐒|Aladdín|Aladino
👽🚲🌕|E.T.|ET el extraterrestre|El extraterrestre
🦈🏖️😱|Tiburón|Jaws
👦🏠🎄|Mi Pobre Angelito|Solo en casa|Home alone
😡😢😄🧠|Intensamente|Inside Out|Del revés
🏎️⚡|Cars|Rayo McQueen
🟡👖🍌|Minions|Los Minions|Mi villano favorito
🧟‍♂️⚡🔩|Frankenstein
🤥👃🪵|Pinocho
  `),
  'Dicho': lineas_(`
🐦✋💯🪰|Más vale pájaro en mano que cien volando|Más vale pájaro en mano|Pájaro en mano
🐴🎁🦷❌|A caballo regalado no se le mira el diente|A caballo regalado no se le miran los dientes|A caballo regalado
🐶🗣️🦷❌|Perro que ladra no muerde|Perro ladrador poco mordedor
🦐😴🌊|Camarón que se duerme se lo lleva la corriente|Camarón que se duerme
👁️❌💗❌|Ojos que no ven, corazón que no siente|Ojos que no ven
🌅🙏💪|Al que madruga Dios le ayuda|A quien madruga Dios le ayuda|Al que madruga Dios lo ayuda
🐒👗🐒|Aunque la mona se vista de seda, mona se queda|Aunque la mona se vista de seda
🔪🏠🪵|En casa de herrero, cuchillo de palo|En casa de herrero cuchillo de palo|En casa de herrero azadón de palo
👄🐟💀|Por la boca muere el pez|El pez por la boca muere
🪰👄🔒|En boca cerrada no entran moscas|Boca cerrada
  `),
  'Comida': lineas_(`
🔥🐶🌭|Hot dog|Perro caliente|Perrito caliente|Shuco
🥑🥣🧅|Guacamole|Guacamol
🌽🍿🎬|Palomitas|Poporopos|Palomitas de maíz|Popcorn|Canguil|Crispetas
🍌✂️🍨|Banana split|Banana esplit
🍚🐟🇯🇵|Sushi
🍫🥛☕|Chocolate caliente|Chocolate con leche|Chocolate
🍋💧🧊|Limonada|Agua de limón
🥖🧄🧈|Pan con ajo|Pan de ajo
🍝🍅🧀|Espagueti|Espaguetis|Pasta|Fideos
  `),
  'Personaje': lineas_(`
🧽🍍🌊|Bob Esponja
🐭🩳👧|Mickey Mouse|Mickey|Ratón Mickey
🎅🎁🛷|Santa Claus|Papá Noel|Santa|San Nicolás
🧛🦇🩸|Drácula|Conde Drácula|Vampiro
👧🔴🐺|Caperucita Roja|Caperucita
🍄👨🔧|Mario Bros|Mario|Super Mario
🟡👻🍒|Pac-Man|Pacman|Comecocos
🦸‍♂️🔴💎☀️|Superman
🐻🍯🎈|Winnie Pooh|Pooh|Winnie the Pooh
🕵️🔍🎻|Sherlock Holmes|Sherlock
🦷🧚💰|El Hada de los Dientes|Hada de los dientes|El ratón Pérez|Ratón Pérez
  `)
};

/** Adivinanzas: texto (/ separa los versos) | respuesta | otras respuestas válidas. */
const BANCO_ADIVINANZAS = lineas_(`
Oro parece, / plata no es. / ¿Qué es?|El plátano|Banano|Banana|Guineo
Blanco por dentro, / verde por fuera. / Si quieres que te lo diga, / espera.|La pera
Agua pasa por mi casa, / cate de mi corazón. / Si no me adivinas, / eres un gran cabezón.|El aguacate|Palta
Tiene dientes y no come, / tiene cabeza y no es hombre.|El ajo
Redondo, redondo, / barril sin fondo.|El anillo|Aro
Una señora muy aseñorada, / con muchos remiendos / y ninguna puntada.|La gallina
Tengo agujas y no sé coser, / tengo números y no sé leer.|El reloj
Todos pasan por mí, / yo nunca paso por nadie. / Todos preguntan por mí, / yo no pregunto por nadie.|La calle|Camino|Carretera
Blanca por dentro, / roja por fuera, / crujo si me muerdes / y fui tentación primera.|La manzana
Vuelo de noche, / duermo en el día / y nunca verás plumas / en el ala mía.|El murciélago
Cuanto más le quitas, / más grande se hace.|El hoyo|Agujero|Hueco|Pozo
Tiene ojos y no ve, / tiene agua y no la bebe, / tiene carne y no la come, / tiene barba y no es hombre.|El coco
Lana sube, / lana baja.|La navaja
Siempre me dicen algo, / aunque muy humilde soy. / No soy señor y me nombran / con la nobleza del don.|El algodón
De día se esconde / y de noche sale, / cambia de forma / y nunca se cae.|La luna
Si me nombras, desaparezco. / ¿Quién soy?|El silencio
Te sigue a todas partes, / pero no pesa nada. / Con el sol aparece / y a oscuras no hay nada.|La sombra
Entre más seca, / más se moja.|La toalla
Tiene cuello y no cabeza, / tiene brazos y no manos.|La camisa|Suéter|Camiseta|Blusa
Vuela sin alas, / silba sin boca, / pega sin manos / y no se le toca.|El viento|Aire
Sube llena, / baja vacía. / Si no te apuras, / la sopa se enfría.|La cuchara
Es tuyo, / pero lo usan los demás / mucho más que tú.|Tu nombre|Mi nombre|El nombre
Llevo mi casa al hombro, / camino sin una pata / y voy marcando mi huella / con un hilito de plata.|El caracol
Con mi cara colorada, / mi ojo negro / y mi vestido verde, / el campo alegro.|La amapola
Tengo ciudades sin casas, / montañas sin árboles / y ríos sin agua.|El mapa|Globo terráqueo
Tiene patas y no camina, / tiene respaldo y no es amigo.|La silla|Sillón
Se rompe sin tocarla, / basta con no cumplirla.|La promesa
Mientras más caliente está, / más fresco es.|El pan
Lloro sin tener ojos, / vuelo sin tener alas.|La nube
¿Qué cosa sube siempre / y nunca baja?|La edad|Los años
Tengo teclas y no abro puertas, / tengo cola y no soy animal.|El piano|Piano de cola
Soy alta cuando soy joven / y bajita cuando soy vieja. / Brillo con mi propia llama.|La vela|Candela|Candelas
Treinta caballitos blancos / en una colina roja: / corren, muerden, / se quedan quietos.|Los dientes|Dientes
Cinco hermanos muy unidos / que no se pueden mirar. / Cuando riñen, aunque quieras, / no los puedes separar.|Los dedos|Dedos
Va al agua y no se moja, / va al fuego y no se quema, / va al suelo y no se ensucia.|La sombra
Me abres y no soy puerta, / me hojeas y no soy árbol.|El libro|Cuaderno
En el cielo soy de agua, / en la tierra soy de polvo, / en las iglesias, de humo / y en los ojos, una mancha blanca.|La nube
Adivina quién soy: / cuanto más lavo, / más sucia voy.|El agua
Soy un palito / muy derechito / y encima de la frente / tengo un mosquito.|La letra i|La i|i
Tiene corona y no es rey, / tiene escamas y no es pez.|La piña|Ananá
`);
