/* Biblioteca de ejercicios. Contenido fijo del producto (no son datos de usuario).
   Para añadir ejercicios basta con ampliar el array: la interfaz se genera sola. */
window.FP = window.FP || {};

FP.categories = [
  { id: 'tecnica',      name: 'Técnica individual',    icon: 'i-ball',   color: '#14a24c', desc: 'Control, conducción, pase y finalización.' },
  { id: 'velocidad',    name: 'Velocidad y agilidad',  icon: 'i-bolt',   color: '#0f8a8a', desc: 'Aceleración, cambios de dirección y reacción.' },
  { id: 'fuerza',       name: 'Fuerza',                icon: 'i-weight', color: '#2b5fd9', desc: 'Fuerza útil para el juego y prevención de lesiones.' },
  { id: 'resistencia',  name: 'Resistencia',           icon: 'i-heart',  color: '#d9462b', desc: 'Base aeróbica y capacidad de repetir esfuerzos.' },
  { id: 'coordinacion', name: 'Coordinación',          icon: 'i-spark',  color: '#b07d00', desc: 'Técnica de carrera, ritmo y control corporal.' },
  { id: 'tactica',      name: 'Táctica',               icon: 'i-board',  color: '#7a3fc2', desc: 'Toma de decisiones y comportamiento colectivo.' }
];

FP.levelsEx = ['Básico', 'Intermedio', 'Avanzado'];

FP.exercises = [
  // Técnica individual
  { id: 'ex01', cat: 'tecnica', name: 'Conducción en slalom', lvl: 0, min: 15,
    desc: 'Coloca 8 conos separados 1,5 m. Conduce en zigzag alternando interior y exterior del mismo pie a la ida y del otro a la vuelta. 6 series con 45 s de pausa.',
    goal: 'Mejorar el control del balón en espacios reducidos con ambas piernas.' },
  { id: 'ex02', cat: 'tecnica', name: 'Pared contra muro a un toque', lvl: 1, min: 12,
    desc: 'A 4–6 m de una pared, pasa y recibe a un toque alternando pierna derecha e izquierda. Bloques de 60 s; cuenta los pases sin fallo.',
    goal: 'Ganar precisión y velocidad de ejecución en el pase corto.' },
  { id: 'ex03', cat: 'tecnica', name: 'Control orientado y pase', lvl: 1, min: 15,
    desc: 'Por parejas en un cuadrado de 10 m. Recibe con un control orientado hacia el cono libre y pasa al compañero en dos toques. Rota sentido cada 2 minutos.',
    goal: 'Orientar el primer control para ganar tiempo y espacio.' },
  { id: 'ex04', cat: 'tecnica', name: 'Regate 1v0 y finalización', lvl: 2, min: 20,
    desc: 'Desde 30 m conduce a máxima velocidad, realiza un regate ante un maniquí o cono y finaliza a portería. 10 repeticiones por perfil.',
    goal: 'Encadenar regate y disparo a alta velocidad sin perder precisión.' },
  // Velocidad y agilidad
  { id: 'ex05', cat: 'velocidad', name: 'Escalera: entradas y salidas', lvl: 0, min: 10,
    desc: 'Recorre la escalera con patrones "dentro-dentro-fuera-fuera", lateral y en zigzag. 2 pasadas por patrón, máxima frecuencia de apoyos.',
    goal: 'Aumentar la frecuencia de zancada y la precisión de los apoyos.' },
  { id: 'ex06', cat: 'velocidad', name: 'Sprint de 10–20 m con salida reactiva', lvl: 1, min: 12,
    desc: 'Sal desde posiciones variadas (sentado, de espaldas, tumbado) al estímulo de un compañero. 8 sprints con recuperación completa de 60–90 s.',
    goal: 'Mejorar la aceleración y el tiempo de reacción.' },
  { id: 'ex07', cat: 'velocidad', name: 'Cambios de dirección en T', lvl: 1, min: 10,
    desc: 'Sprint de 10 m, desplazamiento lateral de 5 m a cada lado y vuelta de espaldas. 6 repeticiones con 1 minuto de pausa; cronometra la mejor.',
    goal: 'Frenar y reacelerar con eficacia en cambios de dirección.' },
  { id: 'ex08', cat: 'velocidad', name: 'Sprints repetidos (RSA)', lvl: 2, min: 15,
    desc: '6 sprints de 30 m con 20 s de recuperación activa. 2 series separadas por 4 minutos. Registra el tiempo del primer y último sprint.',
    goal: 'Mantener la velocidad a pesar de la fatiga acumulada.' },
  // Fuerza
  { id: 'ex09', cat: 'fuerza', name: 'Sentadilla goblet', lvl: 0, min: 12,
    desc: 'Con una pesa o balón medicinal al pecho, baja controlando 3 s y sube con energía. 4 series de 8–10 repeticiones.',
    goal: 'Construir fuerza base en piernas y estabilidad de tronco.' },
  { id: 'ex10', cat: 'fuerza', name: 'Nórdico de isquiotibiales', lvl: 2, min: 10,
    desc: 'De rodillas con los tobillos sujetos, deja caer el cuerpo hacia delante lo más lento posible. 3 series de 4–6 repeticiones.',
    goal: 'Fuerza excéntrica de isquiotibiales para prevenir lesiones.' },
  { id: 'ex11', cat: 'fuerza', name: 'Zancadas con desplazamiento', lvl: 1, min: 12,
    desc: 'Zancadas largas caminando 15 m, rodilla trasera casi al suelo y tronco erguido. 4 series ida y vuelta.',
    goal: 'Fuerza unilateral y equilibrio para el golpeo y la carrera.' },
  { id: 'ex12', cat: 'fuerza', name: 'Core: plancha frontal y lateral', lvl: 0, min: 10,
    desc: 'Circuito de plancha frontal 40 s, lateral derecha 30 s y lateral izquierda 30 s. 3 vueltas con 30 s de pausa.',
    goal: 'Estabilidad del tronco en duelos y cambios de ritmo.' },
  // Resistencia
  { id: 'ex13', cat: 'resistencia', name: 'Carrera continua aeróbica', lvl: 0, min: 25,
    desc: 'Carrera suave a ritmo conversacional (zona 2). Mantén un esfuerzo percibido de 4–5 sobre 10 durante todo el bloque.',
    goal: 'Desarrollar la base aeróbica y acelerar la recuperación.' },
  { id: 'ex14', cat: 'resistencia', name: 'Intervalos 15"–15"', lvl: 1, min: 16,
    desc: '15 s de carrera a alta intensidad y 15 s de trote. 2 bloques de 6 minutos con 3 minutos de pausa.',
    goal: 'Mejorar la potencia aeróbica propia de los esfuerzos del partido.' },
  { id: 'ex15', cat: 'resistencia', name: 'Fartlek con balón', lvl: 1, min: 20,
    desc: 'Conducción continua alternando ritmos: 1 minuto suave, 30 s medio y 15 s rápido, por todo el campo.',
    goal: 'Trabajar la resistencia sin separar el balón del entrenamiento.' },
  { id: 'ex16', cat: 'resistencia', name: 'Juego reducido 4v4', lvl: 2, min: 20,
    desc: 'Campo de 30×20 m con miniporterías. 4 series de 4 minutos con 2 minutos de pausa; sin límite de toques.',
    goal: 'Resistencia específica a alta intensidad con toma de decisiones.' },
  // Coordinación
  { id: 'ex17', cat: 'coordinacion', name: 'Skipping y técnica de carrera', lvl: 0, min: 10,
    desc: 'Skipping bajo, alto, talones al glúteo y zancada exagerada en tramos de 15 m. 2 pasadas por ejercicio.',
    goal: 'Mejorar la mecánica de carrera y preparar el cuerpo para el esfuerzo.' },
  { id: 'ex18', cat: 'coordinacion', name: 'Toques con ambas piernas', lvl: 0, min: 10,
    desc: 'Mantén el balón en el aire alternando pie derecho, izquierdo, muslo y cabeza. Registra tu récord de toques seguidos.',
    goal: 'Sensibilidad con el balón y coordinación ojo-pie.' },
  { id: 'ex19', cat: 'coordinacion', name: 'Circuito de aros y vallas', lvl: 1, min: 15,
    desc: 'Aros a un pie y a dos pies, vallas bajas frontales y laterales y sprint final de 5 m. 6 vueltas con pausa de 45 s.',
    goal: 'Coordinación dinámica y transferencia a la aceleración.' },
  { id: 'ex20', cat: 'coordinacion', name: 'Reacción a colores', lvl: 1, min: 12,
    desc: 'Cuatro conos de colores alrededor del jugador. Un compañero dice un color y el jugador toca ese cono y vuelve al centro. Series de 20 s.',
    goal: 'Velocidad de percepción y respuesta motora.' },
  // Táctica
  { id: 'ex21', cat: 'tactica', name: 'Rondo 4v1 / 5v2', lvl: 0, min: 15,
    desc: 'Cuadrado de 8–10 m. Los poseedores circulan a dos toques; el que pierde el balón entra al centro.',
    goal: 'Perfilarse, dar líneas de pase y circular con velocidad.' },
  { id: 'ex22', cat: 'tactica', name: 'Salida de balón 6v4', lvl: 2, min: 20,
    desc: 'Portero y defensores inician ante 4 presionadores. Punto si superan la línea de medio campo con control.',
    goal: 'Construir desde atrás ante presión organizada.' },
  { id: 'ex23', cat: 'tactica', name: 'Presión tras pérdida', lvl: 2, min: 18,
    desc: 'Partido 7v7 en el que el equipo que pierde el balón tiene 5 segundos para recuperarlo; si lo consigue, suma punto.',
    goal: 'Reacción colectiva inmediata tras perder la posesión.' },
  { id: 'ex24', cat: 'tactica', name: 'Ataque 3v2 y transición', lvl: 1, min: 20,
    desc: 'Tres atacantes contra dos defensores; al terminar la jugada, los defensores atacan 2v1 hacia la portería contraria.',
    goal: 'Aprovechar la superioridad numérica y reaccionar en transición.' }
];

FP.exById = Object.fromEntries(FP.exercises.map(e => [e.id, e]));
FP.catById = Object.fromEntries(FP.categories.map(c => [c.id, c]));
