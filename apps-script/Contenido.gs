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

const BANCO_LOCAS_PREGUNTAS = lineas_(`
Abrí el refrigerador a las tres de la mañana y encontré ____.
El secreto de la abuela para vivir cien años es ____.
El nuevo deporte olímpico consiste en esquivar ____.
La aerolínea perdió mi maleta y a cambio me entregó ____.
La clave de mi éxito fue combinar disciplina con ____.
El plan era perfecto hasta que apareció ____.
El museo cerró su sala principal para exhibir ____.
Los científicos por fin lograron explicar ____.
El vecino tocó la puerta para pedirme prestado ____.
La película ganó todos los premios gracias a su escena con ____.
Para calmar los nervios, imagino ____.
El menú de hoy cierra con ____.
Lo primero que me llevaría a una isla desierta es ____.
Hoy en las noticias: aparece en el parque ____.
Mi superpoder sería controlar ____.
Este año la familia decidió regalarme ____.
En el fondo de la mochila encontré ____.
La maestra me preguntó por la tarea y le mostré ____.
Debajo de la cama no hay un monstruo, hay ____.
El invento del siglo es ____.
La nueva mascota de la casa es ____.
Lo que de verdad hay en el espacio es ____.
El mago metió la mano en el sombrero y sacó ____.
Mi equipo de fútbol tiene un nuevo delantero: ____.
El tesoro del pirata resultó ser ____.
La próxima película de superhéroes tratará sobre ____.
El perro enterró en el jardín ____.
Si fuera presidente, haría obligatorio ____.
Mi canción favorita se titula "____".
Lo que nunca debe faltar en una fiesta es ____.
El doctor me recetó ____.
La abuela ya no teje suéteres, ahora colecciona ____.
Los extraterrestres llegaron y lo único que pidieron fue ____.
El hada de los dientes me dejó ____.
En la foto familiar salió por accidente ____.
El ingrediente secreto de la sopa era ____.
Mi despertador ya no suena, ahora usa ____.
El premio mayor de la rifa es ____.
Se canceló el partido por culpa de ____.
Mi robot solo sabe hacer una cosa: ____.
El rey cambió su corona por ____.
Lo que se escuchaba en el ático era ____.
En mi restaurante, el platillo estrella será ____.
El profesor chiflado mezcló dos pociones y creó ____.
Para dormir bien, la gente recomienda ____.
Mi excusa por llegar tarde fue ____.
El dinosaurio no se extinguió por un meteorito, sino por ____.
En la cápsula del tiempo guardamos ____.
El nuevo juguete de moda es ____.
La estatua de la plaza ahora representa ____.
El disfraz ganador del concurso fue ____.
En el año 3000 todos tendrán en casa ____.
La tía llegó a la cena con ____.
El gato me mira como si yo fuera ____.
La receta decía "una pizca de sal" y le puse ____.
Mi parte favorita de las vacaciones fue ____.
El detective resolvió el caso gracias a ____.
La atracción más temida del parque se llama "____".
El récord mundial que quiero romper es el de ____.
Se busca, se ofrece recompensa: ____.
`);

const BANCO_LOCAS_CARTAS = lineas_(`
una silla llena de ropa ni limpia ni sucia
el calcetín que nunca regresó
un pato sorprendentemente bien vestido
una cabra con diploma
tres mapaches con un plan de negocios
un robot aspirador con ansiedad
una bolsa llena de otras bolsas
el manual que nadie leyó
una caja misteriosa que hace ruido
un aplauso lento y sarcástico
un GPS con problemas de confianza
una coreografía ensayada en secreto
una planta de plástico que igual se marchitó
la contraseña del wifi escrita en jeroglíficos
un gato que claramente me juzga
media pizza fría y ninguna explicación
el último trozo de pastel, con nombre ajeno
un sombrero ridículo usado con total seguridad
un karaoke sin control de volumen
un audio de once minutos sin ningún punto
la dieta que empieza el lunes
un fantasma que paga renta
una siesta de cuatro horas
un mariachi en el momento equivocado
el chat de la familia a las seis de la mañana
una galleta de la fortuna pasivo-agresiva
dos horas buscando los lentes que traía puestos
una gallina con mucha autoestima
un pingüino que odia el frío
una tortuga con exceso de velocidad
el abuelo aprendiendo a bailar por internet
una piñata que se defiende
un dragón alérgico al humo
un vampiro que se desmaya con la sangre
un pirata que se marea en el barco
un ninja con zapatos que rechinan
una llama en traje de gala
un elefante escondido detrás de una lámpara
una paloma con demasiada confianza
un perezoso con prisa
el primo que siempre dice "yo invito" y olvida la cartera
un helado en pleno invierno
una sopa que se come con tenedor
una torre de panqueques de dos metros
un frasco de galletas lleno de hilos
un suéter tejido para una persona con tres brazos
un paraguas que solo funciona cuando hay sol
una cuchara doblada por la mente, o por el helado
una almohada con opiniones
un despertador que pide cinco minutos más
una maleta llena solo de cargadores
un teléfono con uno por ciento de batería
la foto donde todos salieron con los ojos cerrados
un baile de la victoria demasiado largo
un chiste explicado paso a paso
un estornudo en pleno silencio
una risa contagiosa en la biblioteca
el tío que grita "¡gol!" antes de tiempo
un trofeo por participar
una medalla de chocolate a medio derretir
un mapa dibujado de memoria
un tesoro que resultó ser un botón
una alfombra voladora con multa por exceso de velocidad
una varita mágica sin pilas
un unicornio en hora pico
un dinosaurio con brazos demasiado cortos para aplaudir
una bruja con escoba eléctrica
un extraterrestre pidiendo indicaciones
un astronauta que olvidó apagar la estufa
un submarino con ventanas abiertas
una bicicleta de una sola rueda y muchas ganas
un castillo inflable en una reunión seria
una guerra de almohadas con árbitro
un campeonato de quedarse quieto
una orquesta de ollas y cucharas
una flauta tocada con entusiasmo y sin talento
la canción que nadie puede sacarse de la cabeza
un loro que cuenta secretos
un perro que se comió la tarea y sacó buena nota
un hámster con entrenador personal
una vaca que hace yoga
una abeja vegetariana
un cangrejo que camina hacia adelante
un pez con miedo al agua
un búho que se duerme temprano
una jirafa jugando a las escondidas
un koala con agenda ocupada
un mosquito a las tres de la mañana
cuarenta y siete pestañas abiertas
un cupón vencido y mucha actitud
la fila más lenta del supermercado
un carrito con una rueda rebelde
una puerta que dice "jale" y todos empujan
un ascensor con música dramática
un semáforo indeciso
un mueble armado con piezas sobrantes
una escalera eléctrica apagada
una linterna para buscar la linterna
un muñeco de nieve bronceado
un castillo de arena con hipoteca
una sandía de cumpleaños
un sándwich de tres pisos con vista al mar
un taco que se desarma al primer mordisco
una cebolla que hace llorar de risa
un aguacate que estuvo listo durante seis segundos
el brócoli disfrazado de postre
una gelatina que tiembla de miedo
un chile que decía "no pica"
palomitas en el sofá para los próximos diez años
la servilleta que nadie ofreció
el control remoto debajo de alguien
la mirada de mamá desde el otro lado de la sala
un abrazo de oso de alguien muy pequeño
el consejo que nadie pidió
una lista de pendientes con un solo pendiente
un discurso improvisado de cuarenta minutos
una adivinanza sin respuesta
un secreto contado con megáfono
una sorpresa que ya todos sabían
una pijama elegante
unos zapatos con luces
un disfraz de lechuga
una peluca con vida propia
un bigote falso muy convincente
una capa de superhéroe atorada en la puerta
un superhéroe que solo trabaja martes y jueves
una villana que devuelve los libros a tiempo
un genio que concede medio deseo
un espejo demasiado sincero
una nube con forma de otra nube
un arcoíris en blanco y negro
una estrella fugaz con retraso
un volcán de bicarbonato fuera de control
un experimento que huele raro
una máquina del tiempo que solo va al martes pasado
un robot que pide vacaciones
un dron que extraña su casa
una videollamada con el micrófono apagado
un filtro de perrito que no se quita
la actualización que empieza en el peor momento
un concierto de grillos
una carrera de caracoles muy emocionante
un maratón hasta el refrigerador
una reverencia innecesaria
una ola en el estadio de una sola persona
un "ya casi llego" enviado desde la cama
un minuto de silencio que duró tres segundos
una bola de nieve en el bolsillo
una banda de rock formada por abuelas
un cocodrilo con sonrisa de foto escolar
una biblioteca donde todos gritan
la mitad de un rompecabezas
un tambor regalado al hijo del vecino
un barco dentro de una botella dentro de otro barco
una silla con complejo de trono
el botón que decía "no tocar"
una papa con forma de famoso
`);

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
