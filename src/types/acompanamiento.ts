export type TipoSolicitud = 'confesion' | 'charla';

export type RolUsuario = 'miliciano' | 'consagrado' | 'acompanante' | 'admin';

export type EstadoSolicitud =
  | 'pendiente'
  | 'tomada'
  | 'agendada'
  | 'completada'
  | 'cancelada';

export interface StaffProfile {
  id: string;
  nombre: string;
  email: string;
  rol: Exclude<RolUsuario, 'miliciano'>;
  subtitulo?: string;
  activo: boolean;
}

export interface EquipoPublicoMember {
  id: string;
  nombre: string;
  rol: 'consagrado' | 'acompanante';
  subtitulo?: string;
  activo: boolean;
}

export interface AgendaSlot {
  dia: string;   // ISO YYYY-MM-DD (2027-01-15 .. 2027-01-22)
  hora: string;  // HH:mm
  lugar: string; // Punto de encuentro
}

export interface Solicitud {
  id: string;
  tipo: TipoSolicitud;
  milicianoUid: string;
  milicianoEmail: string;
  nombre: string;
  rucaCiudad: string;
  whatsapp: string;
  preferenciaStaffId: string | null;
  preferenciaStaffNombre: string;
  mensajeOpcional: string;
  estado: EstadoSolicitud;
  asignadoA: {
    uid: string;
    nombre: string;
  } | null;
  agenda: AgendaSlot | null;
  creadoEn: number;      // epoch ms
  actualizadoEn: number; // epoch ms
}

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  rol: RolUsuario;
  staffProfileId?: string;
}

export interface NuevaSolicitudInput {
  tipo: TipoSolicitud;
  nombre: string;
  rucaCiudad: string;
  whatsapp: string;
  preferenciaStaffId: string | null;
  preferenciaStaffNombre: string;
  mensajeOpcional: string;
}

export const DIAS_CAMPAMENTO = [
  { fecha: '2027-01-15', etiquetaCorta: 'Vie 15', etiquetaLarga: 'Viernes 15 de Enero' },
  { fecha: '2027-01-16', etiquetaCorta: 'Sáb 16', etiquetaLarga: 'Sábado 16 de Enero' },
  { fecha: '2027-01-17', etiquetaCorta: 'Dom 17', etiquetaLarga: 'Domingo 17 de Enero' },
  { fecha: '2027-01-18', etiquetaCorta: 'Lun 18', etiquetaLarga: 'Lunes 18 de Enero' },
  { fecha: '2027-01-19', etiquetaCorta: 'Mar 19', etiquetaLarga: 'Martes 19 de Enero' },
  { fecha: '2027-01-20', etiquetaCorta: 'Mié 20', etiquetaLarga: 'Miércoles 20 de Enero' },
  { fecha: '2027-01-21', etiquetaCorta: 'Jue 21', etiquetaLarga: 'Jueves 21 de Enero' },
  { fecha: '2027-01-22', etiquetaCorta: 'Vie 22', etiquetaLarga: 'Viernes 22 de Enero' },
] as const;

export const LUGARES_SUGERIDOS = [
  'Capilla',
  'Galería Principal',
  'Patio de los Árboles',
  'Comedor',
  'Sector Rucas',
] as const;

/**
 * Nómina oficial del equipo de Acompañamiento PBC 2027.
 * Se usa como semilla inicial en Modo Demo y como plantilla para cargar Firestore.
 */
export const EQUIPO_OFICIAL_PBC: StaffProfile[] = [
  // 5 Sacerdotes / Consagrados (Confesiones + Charlas Personales)
  {
    id: 'pbro-federico-rossini',
    nombre: 'Pbro. Federico Rossini',
    email: 'federico.rossini@pbc2027.demo',
    rol: 'consagrado',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'pbro-tomas-larrosa',
    nombre: 'Pbro. Tomás Larrosa',
    email: 'tomas.larrosa@pbc2027.demo',
    rol: 'consagrado',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'pbro-daniel-torres-cox',
    nombre: 'Pbro. Daniel Torres Cox',
    email: 'daniel.torrescox@pbc2027.demo',
    rol: 'consagrado',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'pbro-sebastian-vega-bulacio',
    nombre: 'Pbro. Sebastian Vega Bulacio',
    email: 'sebastian.vegabulacio@pbc2027.demo',
    rol: 'consagrado',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'pbro-matias-poccioni',
    nombre: 'Pbro. Matías Poccioni',
    email: 'matias.poccioni@pbc2027.demo',
    rol: 'consagrado',
    subtitulo: 'Consagrado',
    activo: true,
  },
  // 4 Acompañantes adicionales (Charlas Personales)
  {
    id: 'catherina-leonor-aguilar',
    nombre: 'Catherina Leonor Aguilar',
    email: 'leonor.aguilar@pbc2027.demo',
    rol: 'acompanante',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'catherina-montserrat-vargas',
    nombre: 'Catherina Montserrat Vargas',
    email: 'montserrat.vargas@pbc2027.demo',
    rol: 'acompanante',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'catherina-daniza-vicens',
    nombre: 'Catherina Daniza Vicens',
    email: 'daniza.vicens@pbc2027.demo',
    rol: 'acompanante',
    subtitulo: 'Consagrado',
    activo: true,
  },
  {
    id: 'pablo-gaete',
    nombre: 'Pablo Gaete',
    email: 'pablo.gaete@pbc2027.demo',
    rol: 'acompanante',
    subtitulo: 'Maestro',
    activo: true,
  },
];
