/* Configuración global de Football Performance.
   Cambia aquí límites del plan gratuito, la clave de almacenamiento y el contacto. */
window.FP = window.FP || {};

FP.config = {
  appName: 'Football Performance',
  storageKey: 'fp.v1',
  // Correo público de contacto. Vacío = solo se muestra el formulario.
  contactEmail: '',
  trialDays: 14,
  limits: {
    free:    { plannedPerWeek: 4,        goals: 3,        teams: 1,        players: 15,       advancedStats: false, templates: false },
    premium: { plannedPerWeek: Infinity, goals: Infinity, teams: Infinity, players: Infinity, advancedStats: true,  templates: true }
  },
  positions: ['Portero', 'Defensa central', 'Lateral', 'Mediocentro', 'Interior', 'Extremo', 'Delantero', 'Sin posición fija'],
  levels: ['Iniciación', 'Amateur', 'Semiprofesional', 'Profesional'],
  roles: { jugador: 'Jugador/a', entrenador: 'Entrenador/a', preparador: 'Preparador/a físico' }
};
