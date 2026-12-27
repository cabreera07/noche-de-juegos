/**
 * NOCHE DE JUEGOS - Juegos agregados después (¿Qué prefieres?, Palabra Prohibida, Basta) y paquetes de preguntas.
 * Se copian a la hoja una sola vez. Después edita la hoja, no este archivo.
 * Son funciones para que no importe en qué orden cargue Apps Script los archivos.
 */

/** opción A | opción B */
function bancoPrefieres_() {
  return lineas_(`
Poder volar|Ser invisible
Viajar al pasado|Viajar al futuro
Hablar todos los idiomas|Hablar con los animales
Vivir en la playa|Vivir en la montaña
No volver a comer dulce|No volver a comer salado
Tener siempre calor|Tener siempre frío
Una semana sin internet|Una semana sin música
Saber cocinar como chef|Que siempre te cocinen
Llegar dos horas antes a todo|Llegar veinte minutos tarde a todo
Tener un dragón pequeño|Tener un elefante de bolsillo
Leer la mente|Que nadie pueda leer la tuya
Ser famoso y no tener tiempo|Ser desconocido y tener todo el tiempo
Dormir cuatro horas y despertar descansado|Comer lo que sea sin engordar
Perder el teléfono|Perder la cartera
Cantar cada vez que hablas|Bailar cada vez que caminas
Tener un botón de pausa|Tener un botón de repetir
Vivir sin espejos|Vivir sin fotos
Pelear contra un pato del tamaño de un caballo|Pelear contra cien caballos del tamaño de un pato
Tener dedos de espagueti|Tener cabello de algodón de azúcar
Un año de vacaciones sin dinero|Un año de trabajo con sueldo triple
Conocer a tus tatarabuelos|Conocer a tus tataranietos
Tacos todos los días|Pizza todos los días
Café para siempre|Chocolate para siempre
Madrugar toda la vida|Desvelarte toda la vida
Estar atrapado en un ascensor con un payaso|Estar atrapado en un ascensor con alguien que canta mal
Tener estornudos que suenan a trompeta|Tener una risa que suena a cabra
Ganar siempre en juegos de mesa|Ganar siempre en deportes
Una casa enorme lejos de todos|Una casa pequeña cerca de todos
Explorar el fondo del mar|Explorar el espacio
Usar siempre zapatos mojados|Usar siempre un suéter que pica
Que llueva cada vez que sales|Que haga viento cada vez que te peinas
Ver el final de la serie sin ver el resto|Ver toda la serie sin saber el final
Tener memoria perfecta|Poder olvidar lo que quieras
Ser la persona más graciosa del grupo|Ser la persona más lista del grupo
Comer sopa con tenedor|Cortar carne con cuchara
Viajar siempre en primera clase|Viajar siempre con tus amigos
Que tu perro hable|Que tu perro maneje
Un baño con agua helada|Un día sin bañarte
Vivir en una película de acción|Vivir en una comedia
Tener tres manos|Tener ojos en la espalda
Decir siempre la verdad|Tener que mentir siempre
Hacer fila tres horas|Manejar tres horas en tráfico
Un robot que limpie|Un robot que cocine
Ser el mejor jugador de un equipo que pierde|Ser la banca de un equipo campeón
Desayunar cena|Cenar desayuno
Vivir en un castillo con fantasmas|Vivir en una nave con extraterrestres
Encontrar un tesoro|Encontrar una puerta secreta
Saber cómo termina todo|Que todo te sorprenda
Mandar un mensaje a la persona equivocada|Mandar un audio y que lo escuchen todos
Quedarte sin batería|Quedarte sin señal`);
}

/** palabra | cuatro palabras que no se pueden decir */
function bancoProhibidas_() {
  return lineas_(`
Playa|mar,arena,sol,vacaciones
Pizza|queso,Italia,rebanada,masa
Perro|ladrar,mascota,gato,cola
Médico|hospital,enfermo,receta,salud
Avión|volar,aeropuerto,piloto,alas
Cumpleaños|pastel,años,fiesta,velas
Lluvia|agua,paraguas,nube,mojar
Escuela|estudiar,maestra,clases,niños
Fútbol|pelota,gol,equipo,cancha
Teléfono|llamar,celular,mensaje,pantalla
Luna|noche,cielo,redonda,sol
Café|taza,mañana,negro,cafeína
Zapato|pie,calcetín,caminar,cordón
Cama|dormir,almohada,sábana,cuarto
Espejo|reflejo,ver,cara,vidrio
Bombero|fuego,camión,manguera,apagar
Biblioteca|libros,leer,silencio,prestar
Elefante|trompa,grande,gris,orejas
Guitarra|cuerdas,música,tocar,madera
Huevo|gallina,yema,desayuno,cáscara
Refrigerador|frío,cocina,comida,hielo
Bicicleta|pedal,ruedas,montar,casco
Cine|película,palomitas,pantalla,boleto
Piscina|nadar,agua,cloro,clavado
Reloj|hora,tiempo,muñeca,minutos
Fantasma|miedo,sábana,muerto,asustar
Semáforo|rojo,verde,tráfico,calle
Volcán|lava,erupción,montaña,fuego
Pirata|barco,parche,tesoro,loro
Sandía|roja,fruta,semillas,verde
Abuela|mamá,nietos,abuelo,vieja
Dentista|dientes,muela,boca,caries
Helado|frío,cono,sabor,derretir
Lentes|ojos,ver,anteojos,cara
Tren|vías,vagón,estación,riel
Vampiro|sangre,colmillos,noche,Drácula
Paraguas|lluvia,mojarse,abrir,agua
Oso|animal,miel,peludo,hibernar
Boda|novia,casarse,anillo,iglesia
Dinero|billete,moneda,pagar,banco
Jirafa|cuello,alta,animal,manchas
Zombi|muerto,cerebro,comer,caminar
Pastel|cumpleaños,dulce,harina,velas
Ascensor|subir,bajar,piso,edificio
Mosquito|picar,sangre,zumbido,insecto
Bruja|escoba,hechizo,mala,sombrero
Tijeras|cortar,papel,filo,pelo
Robot|máquina,metal,humano,programar
Superhéroe|capa,poderes,salvar,villano
Camping|tienda,fogata,bosque,dormir
Payaso|circo,nariz,risa,maquillaje
Terremoto|temblar,tierra,casa,moverse
Aguacate|verde,guacamole,semilla,tostada
Maleta|viaje,ropa,empacar,aeropuerto
Despertador|alarma,sonar,mañana,levantarse
Pingüino|hielo,frío,ave,blanco
Astronauta|espacio,luna,nave,cohete
Selfi|foto,celular,cara,cámara
Tatuaje|piel,tinta,aguja,dibujo
Siesta|dormir,tarde,descansar,cama
Karaoke|cantar,micrófono,canción,letra
Detective|crimen,pista,investigar,misterio
Hormiga|insecto,pequeña,trabajar,azúcar
Mudanza|casa,cajas,camión,cambiar
Tráfico|carros,hora,calle,lento
Chocolate|dulce,cacao,café,barra
Gimnasio|pesas,ejercicio,músculo,entrenar
Cebolla|llorar,cortar,capas,cocina
Contraseña|clave,secreto,cuenta,entrar
Lotería|número,ganar,premio,boleto`);
}

/** categoría | palabras que usan los bots */
function bancoBasta_() {
  return lineas_(`
Nombre de persona|Ana,Andrés,Beatriz,Bruno,Carlos,Carmen,Daniel,Diana,Elena,Esteban,Fernando,Fabiola,Gabriel,Gloria,Laura,Luis,Marta,Mario,Nora,Néstor,Olga,Óscar,Pedro,Patricia,Rosa,Raúl,Sofía,Sergio,Tomás,Teresa,Víctor,Valeria
Animal|Araña,Águila,Ballena,Búho,Caballo,Conejo,Delfín,Elefante,Escorpión,Foca,Flamenco,Gato,Gallina,León,Lobo,Mono,Mariposa,Nutria,Oso,Oveja,Perro,Pato,Ratón,Rana,Sapo,Serpiente,Tigre,Tortuga,Vaca,Venado
Comida o bebida|Arroz,Atún,Burrito,Café,Ceviche,Dona,Ensalada,Enchilada,Flan,Frijoles,Galleta,Guacamole,Lasaña,Leche,Mango,Mole,Naranja,Nachos,Omelet,Pizza,Pan,Queso,Ravioles,Sopa,Sandía,Taco,Tamal,Vainilla
País o ciudad|Argentina,Alemania,Brasil,Bogotá,Canadá,Chile,Dinamarca,Ecuador,España,Francia,Finlandia,Guatemala,Grecia,Lima,Londres,México,Madrid,Nicaragua,Noruega,Oslo,Panamá,París,Roma,Rusia,Suiza,Santiago,Tokio,Turquía,Venezuela,Viena
Cosa de la casa|Alfombra,Almohada,Balde,Cama,Cortina,Ducha,Escoba,Espejo,Foco,Florero,Gaveta,Grifo,Lámpara,Licuadora,Mesa,Martillo,Olla,Puerta,Plato,Reloj,Refrigerador,Silla,Sartén,Televisor,Toalla,Ventana,Vaso
Profesión u oficio|Abogado,Arquitecta,Bombero,Barbero,Carpintero,Cocinera,Dentista,Diseñadora,Electricista,Enfermera,Fotógrafa,Futbolista,Granjero,Guardia,Locutor,Médica,Mecánico,Notario,Niñera,Obrero,Odontóloga,Panadero,Piloto,Repartidor,Secretaria,Sastre,Taxista,Traductora,Veterinaria,Vendedor
Cosa que se lleva de viaje|Abrigo,Audífonos,Bloqueador,Cámara,Cargador,Dinero,Desodorante,Equipaje,Fotos,Gorra,Gafas,Linterna,Libro,Mapa,Mochila,Navaja,Orden,Pasaporte,Peine,Ropa,Reloj,Sandalias,Sombrero,Toalla,Tienda,Vestido
Fruta o verdura|Aguacate,Ajo,Banano,Brócoli,Coco,Cebolla,Durazno,Espinaca,Fresa,Frambuesa,Guayaba,Granada,Limón,Lechuga,Mango,Manzana,Naranja,Nabo,Oliva,Papaya,Pera,Rábano,Remolacha,Sandía,Tomate,Tamarindo,Uva,Verdolaga
Película o serie|Avatar,Aladdín,Batman,Bambi,Coco,Casablanca,Drácula,Encanto,Frozen,Friends,Gladiador,Gremlins,La Sirenita,Los Simpson,Matrix,Moana,Nemo,Oppenheimer,Pinocho,Peter Pan,Ratatouille,Rocky,Shrek,Superman,Titanic,Tarzán,Volver al futuro
Parte del cuerpo|Abdomen,Antebrazo,Brazo,Boca,Cabeza,Codo,Dedo,Diente,Espalda,Frente,Garganta,Glúteo,Labio,Lengua,Mano,Muñeca,Nariz,Nuca,Ojo,Oreja,Pie,Pierna,Rodilla,Riñón,Talón,Tobillo,Vientre
Ropa o accesorio|Abrigo,Anillo,Bufanda,Blusa,Camisa,Cinturón,Diadema,Delantal,Esmoquin,Falda,Faja,Gorra,Guantes,Lentes,Leotardo,Medias,Minifalda,Overol,Pantalón,Pulsera,Reloj,Ropa interior,Sombrero,Saco,Tacones,Traje,Vestido,Velo
Excusa para llegar tarde|Accidente,Atasco,Batería muerta,Bus lleno,Carro descompuesto,Dormí de más,Examen,Enfermedad,Fila larga,Falta de gasolina,Gripe,Lluvia,Llaves perdidas,Mal clima,Mi alarma,No sonó el reloj,Olvidé la hora,Perro enfermo,Ponche,Reunión,Sueño,Tráfico,Tormenta,Visita sorpresa
Algo que da miedo|Arañas,Altura,Brujas,Cucarachas,Cementerio,Dentista,Exámenes,Fantasmas,Fuego,Gritos,Guerra,Lobos,Ladrones,Monstruos,Muerte,Noche,Oscuridad,Payasos,Perros bravos,Ratas,Relámpagos,Soledad,Serpientes,Tormentas,Terremotos,Vampiros
Algo que huele fuerte|Ajo,Alcohol,Basura,Caballo,Cebolla,Drenaje,Establo,Flores,Gasolina,Lavanda,Limón,Mostaza,Marea,Naftalina,Orégano,Pescado,Perfume,Queso,Repollo,Sudor,Tabaco,Trementina,Vinagre
Marca|Adidas,Apple,Bimbo,Coca Cola,Colgate,Disney,Dove,Epson,Ford,Fanta,Google,Gucci,LG,Lego,Microsoft,Nike,Nestlé,Oreo,Pepsi,Puma,Rolex,Reebok,Sony,Samsung,Toyota,Tesla,Visa,Volvo
Cosa que se compra en la tienda|Aceite,Azúcar,Bolsa,Café,Cereal,Detergente,Dulces,Escoba,Fósforos,Frijol,Gaseosa,Galletas,Leche,Limpiador,Mantequilla,Mayonesa,Naranjada,Orégano,Pan,Papel,Refresco,Sal,Salsa,Té,Tortillas,Velas,Vinagre
Deporte o juego|Ajedrez,Atletismo,Baloncesto,Boxeo,Ciclismo,Cartas,Damas,Dominó,Esgrima,Escondite,Fútbol,Frontón,Golf,Gimnasia,Lucha,Lotería,Maratón,Memoria,Natación,Naipes,Patinaje,Parchís,Rugby,Remo,Surf,Salto,Tenis,Trompo,Voleibol
Algo que nunca prestarías|Auto,Anillo,Billetera,Cepillo de dientes,Celular,Dinero,Diario,Escritorio,Fortuna,Gato,Laptop,Lentes,Mascota,Moto,Novia,Ojos,Peine,Perro,Ropa interior,Rasuradora,Secretos,Sueldo,Tarjeta,Televisor,Vehículo`);
}

/** Categorías de Basta sin palabras de ejemplo: ahí los bots dejan el espacio vacío. */
function bancoPaquetes_() {
  return {
    amigos: {
      MasProbable: lineas_(`
cancele el plan cinco minutos antes
diga "yo invito" y olvide la cartera
cree el grupo del viaje y nunca se haga el viaje
aparezca en la foto con los ojos cerrados
convierta una salida tranquila en una aventura
cuente un secreto empezando con "no le digas a nadie"
se haga amigo del mesero
pierda las llaves en plena salida
vuelva con su ex y lo cuente como noticia nueva
deje a todos en visto y luego suba una historia
pida Uber a la dirección equivocada
elija el karaoke y no suelte el micrófono
sea quien cuida a los demás en la fiesta
se quede dormido en la reunión de su propia casa`),
      MeConoces: lineas_(`
¿Qué hago cuando el plan se alarga?|Pido otra ronda|Me voy sin despedirme|Me duermo en el sofá|Propongo otro lugar
¿Qué papel tengo en el grupo?|Quien organiza|Quien llega tarde|Quien da consejos|Quien hace reír
¿Qué haría si gano un viaje para dos?|Llevo a mi mejor amigo|Lo vendo|Hago un concurso|Voy solo y descanso
¿Qué mensaje mando más?|Ya voy|Jajaja|¿Qué hacen?|Un audio larguísimo
¿Qué canción pido en una fiesta?|Reguetón|Rock en español|Cumbia|Una para llorar
¿Qué me cuesta más?|Decir que no|Contestar llamadas|Llegar a tiempo|Guardar un secreto
¿Cómo cuento un chisme?|Con todos los detalles|Solo el resumen|Finjo que no sé nada|Hago que me rueguen
¿Qué hago si me gusta alguien?|Se lo digo|Le doy like a todo|Pido ayuda al grupo|Me hago el misterio`),
      QuePrefieres: lineas_(`
Que lean tus chats|Que vean tu galería de fotos
Salir de fiesta toda la noche|Noche de películas con comida
Un viaje sin plan|Un viaje con todo planeado
Encontrarte a tu ex en una boda|Encontrarte a tu jefe en una fiesta
Tener un amigo que siempre llega tarde|Tener un amigo que siempre cancela
Ser quien maneja|Ser quien pone la música
Cantar solo en el karaoke|Bailar solo en la pista
Vivir con todos tus amigos|Vivir a cinco horas de todos
Que te hagan una fiesta sorpresa|Hacerle una a alguien más
Pagar toda la cuenta una vez|Pagar un poco de más siempre
Un consejo honesto que duele|Una mentira que te anima
Perder una apuesta y teñirte el pelo|Perder una apuesta y cantar en la calle`),
      PalabraProhibida: lineas_(`
Chisme|contar,secreto,rumor,hablar
Resaca|alcohol,dolor,cabeza,fiesta
Ex|novio,antes,terminar,relación
Brindis|copa,vino,celebrar,salud
Meme|gracioso,internet,imagen,compartir
Apuesta|dinero,ganar,perder,jugar
Influencer|redes,seguidores,famoso,Instagram
Reguetón|música,bailar,perreo,Bad Bunny
Cita a ciegas|conocer,salir,romántica,desconocido
Compañero de cuarto|vivir,apartamento,compartir,renta`),
      Impostor: { 'Salidas': lineas_(`
Karaoke|Algunos nunca quieren soltarlo|micrófono,desafinar,letra,aplausos,dúo
Concierto|Se paga por estar de pie|boletos,gritos,luces,fila,banda
Fogata|Reúne a la gente en círculo|leña,historias,malvaviscos,humo,noche
Viaje en carretera|Lo mejor pasa antes de llegar|gasolina,música,ventana,curvas,paradas
Boliche|Hay que cambiarse los zapatos|pinos,bola,chuza,pista,zapatos
Parrillada|Siempre hay alguien que se cree experto|carbón,carne,humo,patio,pinzas`) },
      Mimica: { 'Entre amigos': lineas_(`
Tomarse una selfi en grupo
Llegar tarde a una reunión
Bailar reguetón
Dividir la cuenta
Contar un chisme
Cantar en el karaoke
Esperar un taxi bajo la lluvia
Buscar señal en el celular
Quedarse dormido en una fiesta
Esconderse de un ex
Hacer un brindis
Perder las llaves
Ver un gol de tu equipo
Preparar una parrillada`) },
      RespuestasLocas_Preguntas: {
        cosa: lineas_(`
En la próxima salida, {jugador} va a pagar con ____.
El grupo de amigos se arruinó por culpa de ____.
En las fotos del viaje, {jugador} siempre sale con ____.`),
        hacer: lineas_(`
{jugador} canceló el plan porque tenía que ____.
Nuestra amistad se basa en ____.`),
        dicho: lineas_(`
El último audio de {jugador} solo decía: "____".`)
      },
      Basta: lineas_(`
Lugar para salir
Apodo para un amigo
Excusa para cancelar un plan
Cantante o grupo
Algo que se lleva a una fiesta`)
    },
    familia: {
      MasProbable: lineas_(`
reenvíe una cadena sin leerla
guarde la comida en envases de helado
se sirva el último pedazo sin preguntar
diga "en mis tiempos" antes de dar un consejo
apague las luces de toda la casa
esconda las galletas y olvide dónde
se duerma viendo la película que eligió
pregunte tres veces la contraseña del wifi
llore en la próxima boda de la familia
llame a todos por el nombre equivocado
conteste el teléfono a gritos
regale algo que ya le habían regalado
se despida en la puerta durante media hora
diga que ya casi está la comida y no haya empezado`),
      MeConoces: lineas_(`
¿Qué me toca siempre en las reuniones?|Lavar platos|Cuidar niños|Poner la música|Comer y opinar
¿Qué plato de la familia elegiría?|Sopa|Asado|Tamales|El postre
¿Qué hacía de niño cuando me regañaban?|Lloraba|Me escondía|Me reía|Culpaba a otro
¿Qué me llevaría de la casa familiar?|Las fotos|Una receta|Un mueble|A la mascota
¿Qué quehacer odio más?|Lavar platos|Planchar|Limpiar el baño|Sacar la basura
¿A quién llamo si algo sale mal?|A mi mamá|A mi papá|A mis hermanos|A nadie, lo resuelvo
¿Qué hago en un viaje familiar?|Manejo|Me duermo|Pregunto cuánto falta|Llevo la comida
¿Qué frase digo más en casa?|Ya voy|¿Qué hay de comer?|¿Quién agarró mis cosas?|Cinco minutos más`),
      QuePrefieres: lineas_(`
Cocinar para veinte|Lavar los platos de veinte
La comida de la abuela|El postre de la abuela
Un viaje con toda la familia|Una semana solo en casa
Contar una anécdota vergonzosa|Escuchar la tuya contada por tu mamá
Heredar la casa|Heredar las recetas
Una mascota más|Un cuarto más
Cenar siempre a las seis|Cenar siempre a las diez
Compartir cuarto|Compartir baño con todos
Un domingo de paseo|Un domingo en pijama
Que tu familia elija tu ropa|Que tu familia elija tu corte de pelo
Un abrazo largo de la tía|Una plática larga del tío
Ver álbumes de fotos|Ver videos viejos`),
      PalabraProhibida: lineas_(`
Suegra|esposo,mamá,familia,nuera
Tamales|masa,hoja,Navidad,comer
Sobremesa|comer,platicar,mesa,después
Herencia|morir,dinero,familia,testamento
Primo|tío,familia,hijo,hermano
Álbum de fotos|recuerdos,imágenes,ver,páginas
Control remoto|tele,canales,botones,cambiar
Mantel|mesa,tela,comer,cubrir
Pañal|bebé,cambiar,popó,limpiar
Receta|cocinar,ingredientes,abuela,médico`),
      Impostor: { 'En casa': lineas_(`
Sala|Ahí se recibe a la gente|sofá,visitas,televisor,cojines,alfombra
Licuadora|Hace ruido temprano|jugo,vaso,cuchillas,cocina,batido
Lavadora|Se traga los calcetines|jabón,ropa,girar,espuma,tendedero
Abuelo|Tiene más historias que nadie|nietos,bastón,siesta,consejos,canas
Desayuno|Se hace con sueño|huevos,pan,café,mañana,jugo
Mudanza|Aparecen cosas que ya habías olvidado|cajas,camión,cinta,cansancio,llaves`) },
      Mimica: { 'En familia': lineas_(`
Cambiar un pañal
Regañar a un hijo
Bailar con la abuela
Buscar el control remoto
Lavar los platos
Matar una cucaracha
Poner un foco
Armar la mesa del comedor
Doblar una sábana solo
Abrir un regalo que no te gustó
Dormir a un bebé
Barrer la casa
Meter a todos en la foto
Probar la sopa caliente`) },
      RespuestasLocas_Preguntas: {
        cosa: lineas_(`
La abuela le dejó de herencia a {jugador} ____.
El secreto mejor guardado de la familia es ____.
En la mesa de los niños siempre hay ____.`),
        hacer: lineas_(`
En las reuniones familiares está prohibido ____.
Lo que {jugador} heredó de sus papás fue el talento para ____.`),
        dicho: lineas_(`
En el grupo de la familia, la tía escribió: "____".`)
      },
      Basta: lineas_(`
Nombre de un familiar
Platillo de la abuela
Algo que hay en la cocina
Regaño de mamá
Quehacer de la casa`)
    },
    ninos: {
      MasProbable: lineas_(`
se coma un helado en tres mordidas
haga reír a toda la clase
adopte un dinosaurio
salte en todos los charcos
duerma con la luz encendida
se ensucie apenas se pone ropa limpia
invente un superhéroe
gane una guerra de almohadas
hable con sus juguetes
corra más rápido que un perro
construya la casa del árbol más grande
encuentre un tesoro en el jardín
se ría sin parar hasta que le duela la panza
se disfrace aunque no haya fiesta`),
      MeConoces: lineas_(`
¿Qué quiero ser de grande?|Astronauta|Veterinario|Artista|Futbolista
¿Cuál es mi helado favorito?|Chocolate|Vainilla|Fresa|Galleta
¿Qué juego me gusta más?|Escondite|Pelota|Videojuegos|Dibujar
¿Qué animal quisiera de mascota?|Perro|Gato|Dinosaurio|Dragón
¿Qué materia me gusta más?|Matemáticas|Arte|Ciencias|El recreo
¿Qué poder quisiera tener?|Volar|Ser invisible|Súper fuerza|Hablar con animales
¿A qué le tengo más miedo?|A la oscuridad|A las arañas|A los truenos|A nada
¿Qué verdura no me gusta?|Brócoli|Zanahoria|Cebolla|Todas`),
      QuePrefieres: lineas_(`
Tener un dinosaurio|Tener un unicornio
Vivir en un castillo|Vivir en una casa del árbol
Comer pizza en el desayuno|Comer cereal en la cena
Ser un gigante|Ser del tamaño de una hormiga
Nadar como delfín|Volar como águila
Un río de chocolate|Una montaña de helado
Tener cola de mono|Tener orejas de conejo
Un robot que haga tus tareas|Un robot que juegue contigo
Ser pirata|Ser astronauta
Saltar como rana|Correr como guepardo
Que siempre sea tu cumpleaños|Que siempre sean vacaciones
Hablar con los perros|Hablar con los peces`),
      PalabraProhibida: lineas_(`
Dinosaurio|grande,extinto,animal,huesos
Globo|aire,fiesta,volar,inflar
Princesa|castillo,corona,príncipe,vestido
Recreo|escuela,jugar,descanso,patio
Gato|miau,perro,bigotes,animal
Arcoíris|colores,lluvia,cielo,sol
Muñeca|jugar,niña,juguete,Barbie
Pelota|jugar,redonda,patear,fútbol
Dragón|fuego,volar,alas,castillo
Columpio|parque,jugar,empujar,balancear
Conejo|orejas,zanahoria,saltar,Pascua
Mochila|escuela,libros,espalda,llevar`),
      Impostor: { 'Para niños': lineas_(`
Dragón|Sale en cuentos antiguos|fuego,alas,castillo,escamas,cueva
Tobogán|Primero hay que subir|parque,resbalar,escalera,agua,rápido
Dinosaurio|Ya no se puede ver uno vivo|huesos,cola,huevo,museo,rugido
Globo|Hay que cuidarlo de las puntas|aire,fiesta,hilo,colores,explotar
Sirena|Vive donde no podemos respirar|cola,mar,canto,concha,perlas
Payaso|A unos les gusta y a otros no|nariz,circo,peluca,risa,zapatos
Unicornio|Solo existe en la imaginación|cuerno,magia,arcoíris,caballo,brillo
Muñeco de nieve|No dura para siempre|zanahoria,frío,bufanda,botones,invierno`) },
      Mimica: { 'Para niños': lineas_(`
Rana
Mono
Pingüino
Robot
Canguro
Elefante
Cepillarse los dientes
Comer un helado
Volar una cometa
Saltar la cuerda
Un bebé llorando
Un perro que quiere salir
Un superhéroe volando
Una gallina poniendo un huevo
Jugar al escondite
Caminar en la Luna`) },
      RespuestasLocas_Preguntas: {
        cosa: lineas_(`
El monstruo debajo de la cama solo quería ____.
En la lonchera de {jugador} apareció ____.
El dragón no escupía fuego, escupía ____.`),
        hacer: lineas_(`
Mi superpoder secreto es ____.
En la escuela de magia enseñan a ____.`),
        dicho: lineas_(`
El perro aprendió a hablar y lo primero que dijo fue: "____".`)
      },
      Trivia: { 'Para niños': lineas_(`
¿Cuántas patas tiene una hormiga?|Seis|Ocho|Diez|Cuatro
¿Qué color sale al mezclar azul y amarillo?|Verde|Morado|Naranja|Café
¿Cuál es el animal más alto del mundo?|La jirafa|El elefante|El oso|El camello
¿Qué planeta es famoso por sus anillos?|Saturno|Marte|Venus|La Tierra
¿Qué comen los pandas casi todo el día?|Bambú|Pescado|Bananos|Miel
¿Cómo se llama el bebé de la vaca?|Ternero|Potro|Cordero|Cachorro
¿Qué insecto hace la miel?|La abeja|La hormiga|La mosca|El grillo
¿Cuántos lados tiene un triángulo?|Tres|Cuatro|Cinco|Seis
¿Qué necesitan las plantas para crecer?|Sol y agua|Leche|Música|Azúcar
¿En qué se convierte una oruga?|En mariposa|En araña|En pájaro|En lombriz
¿Qué ave no vuela pero nada muy bien?|El pingüino|El loro|El búho|La paloma
¿Cuántos colores se cuentan en el arcoíris?|Siete|Cinco|Diez|Tres`) },
      AlOjo: lineas_(`
¿Cuántos minutos tiene un día entero?|1440|minutos
¿Cuántos días hay en un año que no es bisiesto?|365|días
¿Cuántas patas tienen juntas diez hormigas?|60|patas
¿Cuántos brazos tienen juntos siete pulpos?|56|brazos
¿Cuántos segundos hay en una hora?|3600|segundos
¿Cuántas ruedas tienen juntas quince bicicletas?|30|ruedas`),
      Basta: lineas_(`
Animal del zoológico
Dulce o golosina
Cosa de la escuela
Juguete o juego
Personaje de caricatura
Color o cosa de ese color`)
    },
    trabajo: {
      MasProbable: lineas_(`
conteste "quedo atento" en su vida personal
hable dos minutos con el micrófono apagado
convierta un correo en una reunión
convierta una reunión en otra reunión
se coma el almuerzo de alguien más
diga "una última cosita" y tarde media hora
tenga cincuenta pestañas abiertas
mande el correo sin el archivo adjunto
organice el intercambio de regalos
sepa arreglar la impresora
se ría del chiste del jefe por compromiso
llegue con pan para todos
tenga la taza más extraña de la oficina
termine siendo jefe de todos`),
      MeConoces: lineas_(`
¿Cómo empiezo la mañana en el trabajo?|Con café|Con correos|Platicando|En silencio total
¿Qué me molesta más?|Reuniones largas|Mensajes a deshoras|El aire acondicionado|Que toquen mis cosas
¿Dónde trabajo mejor?|En mi casa|En la oficina|En un café|Donde haya silencio
¿Qué hago en el almuerzo?|Como con el equipo|Como en mi escritorio|Salgo a caminar|Sigo trabajando
¿Qué haría con un día libre sorpresa?|Dormir|Hacer trámites|Pasear|Adelantar trabajo
¿Qué digo más en reuniones?|¿Me escuchan?|De acuerdo|Lo reviso|Nada, solo asiento
¿Cómo está mi escritorio?|Impecable|Con todo encima|Con plantas|Lleno de tazas
¿Qué trabajo haría si no fuera este?|Chef|Artista|Profesor|Dueño de un hotel en la playa`),
      QuePrefieres: lineas_(`
Trabajar cuatro días largos|Trabajar cinco días cortos
Oficina con ventana|Oficina con máquina de buen café
Una reunión a las siete|Una reunión un viernes a las cinco
Más vacaciones|Mejor sueldo
Presentar ante cien personas|Escribir un informe de cien páginas
Trabajar desde casa siempre|Trabajar desde la playa un mes al año
Que se dañe la impresora|Que se caiga el internet
Un jefe muy estricto|Un jefe que nunca aparece
Almuerzo gratis|Transporte gratis
Mil correos sin leer|Diez llamadas perdidas
Trabajar con música|Trabajar en silencio
Ser quien habla primero|Ser quien habla al final`),
      PalabraProhibida: lineas_(`
Reunión|junta,hablar,sala,equipo
Impresora|papel,tinta,imprimir,máquina
Jefe|mandar,trabajo,empleado,oficina
Vacaciones|descansar,viajar,playa,trabajo
Correo electrónico|enviar,mensaje,arroba,computadora
Sueldo|dinero,pagar,mes,trabajo
Entrevista|trabajo,preguntas,contratar,currículum
Escritorio|mesa,silla,oficina,computadora
Presentación|diapositivas,exponer,PowerPoint,hablar
Fecha límite|entregar,día,tiempo,proyecto
Aumento|sueldo,más,dinero,pedir
Lunes|semana,domingo,día,trabajo`),
      Impostor: { 'En la oficina': lineas_(`
Reunión|A veces pudo resolverse de otra forma|sala,agenda,minutas,café,puntualidad
Impresora|Falla justo cuando hay prisa|papel,tinta,atasco,cable,copias
Currículum|Cada quien cuenta su mejor versión|experiencia,entrevista,foto,estudios,páginas
Gafete|Si lo olvidas, te preguntan quién eres|nombre,foto,entrada,cordón,seguridad
Aumento|Hay que armarse de valor|sueldo,jefe,negociar,alegría,mérito
Videollamada|Lo de abajo no se ve|cámara,micrófono,conexión,fondo,pantalla`) },
      Mimica: { 'En el trabajo': lineas_(`
Pelear con la impresora
Dormirse en una reunión
Pedir un aumento
Escribir un correo urgente
Hablar con el micrófono apagado
Correr para marcar la entrada
Servir café
Hacer una presentación
Cargar muchas carpetas
Esperar el fin de semana
Despedirse el viernes
Revisar el reloj a cada rato
Firmar un contrato
Celebrar un ascenso`) },
      RespuestasLocas_Preguntas: {
        cosa: lineas_(`
En la oficina cambiaron el café por ____.
El bono de fin de año será ____.
En el cajón del escritorio de {jugador} hay ____.`),
        hacer: lineas_(`
{jugador} puso en su currículum que es experto en ____.
La reunión se alargó porque alguien empezó a ____.`),
        dicho: lineas_(`
El correo del jefe terminaba con: "____".`)
      },
      Trivia: { 'Trabajo': lineas_(`
¿Qué significa CEO en español?|Director ejecutivo|Director de compras|Contador general|Jefe de ventas
¿Con qué tecla se deshace un cambio junto a Ctrl?|Z|C|V|P
¿Qué día se celebra el Día del Trabajo en gran parte del mundo?|1 de mayo|1 de enero|15 de septiembre|8 de marzo
¿Qué significa la sigla pyme?|Pequeña y mediana empresa|Plan y meta empresarial|Pago y mensualidad|Proyecto y mercado
¿Con qué signo empieza una fórmula en una hoja de cálculo?|Igual|Más|Numeral|Asterisco
¿Qué estudia la ergonomía?|Cómo adaptar el trabajo a las personas|Los precios|Los contratos|El clima
¿Qué copia el campo "CCO" de un correo?|A alguien sin que los demás lo vean|Solo al jefe|A todos los contactos|Al remitente
¿Cuántas horas suman cinco jornadas de ocho horas?|40|45|35|48`) },
      Basta: lineas_(`
Cosa de la oficina
Excusa para no ir a trabajar
Profesión extraña
Palabra de un correo formal
Algo que se come en el almuerzo`)
    },
    pareja: {
      MasProbable: lineas_(`
se robe la cobija a media noche
diga "no tengo hambre" y se coma tu comida
olvide el aniversario
llore en la boda de alguien que no conoce
vea el siguiente capítulo sin esperar
pida perdón primero
mande cien corazones en un día
planee la cita perfecta
se ponga celoso de una mascota
use la ropa de su pareja
tarde una hora eligiendo restaurante
guarde todos los recuerditos
cante una serenata desafinada
diga "estoy bien" cuando no está bien`),
      MeConoces: lineas_(`
¿Cuál es mi cita ideal?|Cena elegante|Cine y palomitas|Un viaje corto|Quedarnos en casa
¿Cómo demuestro cariño?|Con detalles|Con palabras|Con abrazos|Con comida
¿Qué hago después de una discusión?|Pido perdón|Espero que se acerquen|Hago un chiste|Me encierro un rato
¿Qué regalo me gustaría más?|Un viaje|Algo hecho a mano|Tecnología|Una sorpresa
¿Qué me enamora más?|El humor|La inteligencia|La sonrisa|La paciencia
¿Qué lado de la cama prefiero?|Izquierdo|Derecho|El centro|Me da igual
¿Qué me pone de mal humor?|El hambre|El sueño|El tráfico|Que me apuren
¿Dónde me casaría?|En la playa|En un jardín|En un castillo|En secreto`),
      QuePrefieres: lineas_(`
Una cena romántica|Una aventura al aire libre
Recibir una carta|Recibir una sorpresa
Dormir con mucho calor|Que te quiten la cobija
Boda enorme|Boda en secreto
Cocinar juntos|Pedir a domicilio
Saber todo del pasado|No preguntar nada
Una pareja que canta todo el día|Una pareja que ronca toda la noche
Un año en países distintos|Un año sin poder pelear
Ver la serie que elija el otro|Comer lo que elija el otro
Que olviden tu cumpleaños|Que olviden el aniversario
Bailar en público|Cantar en público
Compartir el postre|Un postre para cada quien`),
      PalabraProhibida: lineas_(`
Beso|boca,labios,amor,dar
Luna de miel|boda,viaje,casados,esposos
Anillo|dedo,boda,compromiso,joya
Celos|amor,infiel,sentir,pareja
Aniversario|años,fecha,celebrar,casados
San Valentín|febrero,amor,corazón,día
Serenata|cantar,ventana,música,noche
Ramo de flores|rosas,regalar,novia,jardín
Cucharita|dormir,abrazar,cama,comer
Primera cita|salir,conocer,cenar,nervios`),
      Impostor: { 'Romance': lineas_(`
Boda|Mucha gente llora y nadie está triste|vestido,anillos,baile,invitados,brindis
Serenata|Los vecinos también la escuchan|guitarra,ventana,noche,canción,balcón
Carta de amor|Casi nadie escribe una hoy|papel,tinta,sobre,suspiros,firma
Rosa|Es bonita, pero hay que tomarla con cuidado|espinas,rojo,ramo,pétalos,jardín
Luna de miel|Se planea casi tanto como lo anterior|hotel,playa,maletas,fotos,descanso
Cupido|Tiene mala puntería, según algunos|flecha,alas,arco,corazón,puntería`) },
      Mimica: { 'Romance': lineas_(`
Pedir matrimonio
Una primera cita incómoda
Mandar un beso
Robar la cobija
Bailar un vals
Ver una película triste
Dar una serenata
Esperar un mensaje
Elegir qué ponerse para una cita
Cortar el pastel de bodas
Lanzar el ramo
Hacer las paces
Regalar flores
Tener celos`) },
      RespuestasLocas_Preguntas: {
        cosa: lineas_(`
Para conquistar a {jugador} solo se necesita ____.
En la cena romántica, el mesero trajo ____.
En lugar de anillo, me dieron ____.`),
        hacer: lineas_(`
La clave de una relación larga es ____.
{jugador} arruinó la cita por ____.`),
        dicho: lineas_(`
En sus votos de boda, {jugador} dijo: "____".`)
      },
      Basta: lineas_(`
Lugar para una cita
Apodo cariñoso
Regalo para la pareja
Motivo para enamorarse
Canción o palabra romántica`)
    },
    fiestas: {
      MasProbable: lineas_(`
abra los regalos antes de tiempo
se duerma antes de las doce
coma tamales hasta en enero
haga doce propósitos y no cumpla ninguno
se atragante con las uvas
queme la cena de Navidad
adivine su regalo por el sonido de la caja
use el suéter más feo de la fiesta
llore con el brindis de fin de año
deje las compras para el 24
baile la primera canción del año
le toque el peor regalo del intercambio
guarde el arbolito hasta marzo
llame a todos a la medianoche`),
      MeConoces: lineas_(`
¿Qué me gusta más de Navidad?|La comida|Los regalos|La familia|Los días libres
¿Cuál es mi propósito de siempre?|Hacer ejercicio|Ahorrar|Viajar|No hago propósitos
¿Qué hago a la medianoche del 31?|Abrazo a todos|Como las uvas|Llamo a alguien|Ya estoy dormido
¿Cuándo compro los regalos?|En noviembre|El 23|El 24 por la tarde|No compro
¿Qué como primero en la cena?|El pavo|Los tamales|El postre|Lo que esté más cerca
¿Cómo decoro mi casa?|Con todo|Solo el arbolito|Unas luces|Con nada
¿Qué regalo no quisiera?|Calcetines|Una taza|Un adorno|Ropa de otra talla
¿Cómo recibo el año?|En casa|En una fiesta|De viaje|Trabajando`),
      QuePrefieres: lineas_(`
Navidad con nieve|Navidad en la playa
Tamales|Pavo
Dar regalos|Recibir regalos
Abrir los regalos el 24|Abrir los regalos el 25
Fiesta enorme de Año Nuevo|Cena tranquila en casa
Decorar el árbol|Guardar los adornos
Villancicos todo el año|Fuegos artificiales todas las noches
Repetir este año|Saltar al siguiente
Cumplir un propósito difícil|Cumplir diez fáciles
Un regalo enorme y malo|Un regalo pequeño y perfecto
Cocinar toda la cena|Limpiar después de la fiesta
Ser Santa por una noche|Ser un duende todo el año`),
      PalabraProhibida: lineas_(`
Santa Claus|regalos,Navidad,rojo,barba
Año Nuevo|enero,diciembre,medianoche,fiesta
Árbol de Navidad|adornos,estrella,luces,pino
Propósitos|año,cumplir,metas,enero
Uvas|doce,fruta,medianoche,vino
Villancico|canción,Navidad,cantar,campana
Reno|trineo,Santa,nariz,cuernos
Fuegos artificiales|cielo,explotar,luces,cohetes
Regalo|dar,envolver,Navidad,cumpleaños
Muñeco de nieve|frío,zanahoria,blanco,invierno
Piñata|dulces,palo,romper,fiesta
Ponche|bebida,caliente,frutas,Navidad`),
      Impostor: { 'Navidad y Año Nuevo': lineas_(`
Tamales|Se hacen entre varios|masa,hoja,vapor,salsa,olla
Intercambio de regalos|Hay que guardar un secreto|papelitos,sorpresa,envoltura,nombre,límite
Doce uvas|Hay que hacerlo rápido|medianoche,deseos,campanadas,copa,prisa
Pavo|Ocupa casi todo el horno|relleno,horno,cena,salsa,plumas
Trineo|Se usa poco por aquí|renos,nieve,campanas,regalos,cielo
Nacimiento|Se arma con figuras pequeñas|pastores,estrella,musgo,establo,reyes`) },
      Mimica: { 'Navidad y Año Nuevo': lineas_(`
Santa bajando por la chimenea
Comerse las doce uvas
Envolver un regalo
Poner la estrella en el árbol
Romper una piñata
Desenredar las luces
Un reno volando
Abrazar a medianoche
Encender una estrellita
Hacer un muñeco de nieve
Cargar un pavo caliente
Correr con maletas para tener viajes
Brindar por el año
Fingir que te gustó el regalo`) },
      RespuestasLocas_Preguntas: {
        cosa: lineas_(`
Este año le pedí a Santa ____.
A la medianoche, {jugador} se comió doce ____.
En el intercambio, a {jugador} le tocó ____.`),
        hacer: lineas_(`
Mi propósito de Año Nuevo es ____.
{jugador} empezó el año con ganas de ____.`),
        dicho: lineas_(`
En el brindis de fin de año, {jugador} dijo: "____".`)
      },
      Trivia: { 'Navidad y Año Nuevo': lineas_(`
¿Cuántas uvas se comen por tradición en Nochevieja?|Doce|Diez|Siete|Trece
¿De qué color es la nariz del reno Rodolfo?|Roja|Azul|Verde|Dorada
¿Qué le deja la gente a Santa junto al árbol en Estados Unidos?|Leche y galletas|Pan y café|Uvas|Tamales
¿Qué personaje verde quiso robarse la Navidad?|El Grinch|Shrek|Hulk|La rana René
¿En qué país nació la canción "Noche de paz"?|Austria|España|México|Italia
¿Qué día llegan los Reyes Magos?|6 de enero|24 de diciembre|1 de enero|2 de febrero
¿Qué ciudad es famosa por bajar una bola en Año Nuevo?|Nueva York|París|Londres|Madrid
¿Qué llevaron los Reyes Magos además de oro?|Incienso y mirra|Plata y miel|Pan y vino|Seda y sal`) },
      Basta: lineas_(`
Algo de la cena de Navidad
Regalo de intercambio
Propósito de Año Nuevo
Adorno navideño
Persona a quien abrazar a medianoche`)
    }
  };
}
