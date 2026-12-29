import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Inbox,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AgendaSlot,
  AppUser,
  Solicitud,
  StaffProfile,
} from '../../types/acompanamiento';
import {
  agendarSolicitud,
  cambiarEstadoSolicitud,
  cargarNominaOficialEnFirestore,
  construirLinkWhatsapp,
  eliminarMiembroStaff,
  formatearDiaLargo,
  guardarMiembroStaff,
  liberarSolicitud,
  subscribeSolicitudesStaff,
  subscribeStaffAdmin,
  tomarSolicitud,
} from '../../services/acompanamientoStore';
import { AgendarSheet } from './AgendarSheet';

interface StaffPanelProps {
  user: AppUser;
}

type StaffTab = 'cola' | 'agenda' | 'equipo';
type FiltroTipo = 'todos' | 'confesion' | 'charla';

export const StaffPanel: React.FC<StaffPanelProps> = ({ user }) => {
  const [tab, setTab] = useState<StaffTab>('cola');
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('todos');
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [agendando, setAgendando] = useState<Solicitud | null>(null);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);

  // Admin: gestión de equipo
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [nuevoRol, setNuevoRol] = useState<'consagrado' | 'acompanante' | 'admin'>('consagrado');
  const [guardandoStaff, setGuardandoStaff] = useState(false);

  const esAdmin = user.rol === 'admin';
  const puedeVerConfesiones = user.rol === 'consagrado' || user.rol === 'admin';

  useEffect(() => {
    const unsub = subscribeSolicitudesStaff(user.rol, setSolicitudes);
    return () => unsub();
  }, [user.rol]);

  useEffect(() => {
    if (!esAdmin) return;
    const unsub = subscribeStaffAdmin(setStaffList);
    return () => unsub();
  }, [esAdmin]);

  // Cola de pendientes (ordenando primero los que eligieron específicamente a este usuario)
  const colaPendientes = useMemo(() => {
    return solicitudes
      .filter((s) => s.estado === 'pendiente')
      .filter((s) => (filtroTipo === 'todos' ? true : s.tipo === filtroTipo))
      .sort((a, b) => {
        const aMeEligio =
          a.preferenciaStaffId === user.staffProfileId ||
          a.preferenciaStaffNombre.toLowerCase() === user.displayName.toLowerCase();
        const bMeEligio =
          b.preferenciaStaffId === user.staffProfileId ||
          b.preferenciaStaffNombre.toLowerCase() === user.displayName.toLowerCase();
        if (aMeEligio && !bMeEligio) return -1;
        if (!aMeEligio && bMeEligio) return 1;
        return a.creadoEn - b.creadoEn;
      });
  }, [solicitudes, filtroTipo, user.staffProfileId, user.displayName]);

  // Mis asignados
  const misAsignados = useMemo(() => {
    return solicitudes.filter((s) => s.asignadoA?.uid === user.uid);
  }, [solicitudes, user.uid]);

  const porAgendar = useMemo(
    () => misAsignados.filter((s) => s.estado === 'tomada'),
    [misAsignados]
  );

  const agendadosPorDia = useMemo(() => {
    const activos = misAsignados
      .filter((s) => s.estado === 'agendada' && s.agenda)
      .sort((a, b) => {
        const keyA = `${a.agenda?.dia} ${a.agenda?.hora}`;
        const keyB = `${b.agenda?.dia} ${b.agenda?.hora}`;
        return keyA.localeCompare(keyB);
      });

    const grupos: Record<string, Solicitud[]> = {};
    for (const item of activos) {
      const dia = item.agenda!.dia;
      if (!grupos[dia]) grupos[dia] = [];
      grupos[dia].push(item);
    }
    return Object.entries(grupos).sort(([a], [b]) => a.localeCompare(b));
  }, [misAsignados]);

  const historial = useMemo(
    () => misAsignados.filter((s) => s.estado === 'completada' || s.estado === 'cancelada'),
    [misAsignados]
  );

  const handleTomar = async (sol: Solicitud) => {
    try {
      await tomarSolicitud(sol.id, user);
      toast.success(`Tomaste a ${sol.nombre}. Ya está en "Mi Agenda".`);
      setTab('agenda');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo tomar la solicitud.');
    }
  };

  const handleLiberar = async (sol: Solicitud) => {
    try {
      await liberarSolicitud(sol.id);
      toast.success(`${sol.nombre} volvió a la cola pendiente.`);
    } catch {
      toast.error('No se pudo liberar la solicitud.');
    }
  };

  const handleGuardarAgenda = async (agenda: AgendaSlot) => {
    if (!agendando) return;
    try {
      await agendarSolicitud(agendando.id, agenda);
      toast.success(`Encuentro agendado con ${agendando.nombre}.`);
    } catch {
      toast.error('No se pudo guardar el horario.');
    }
  };

  const handleCompletar = async (sol: Solicitud) => {
    try {
      await cambiarEstadoSolicitud(sol.id, 'completada');
      toast.success(`¡Encuentro con ${sol.nombre} marcado como realizado!`);
    } catch {
      toast.error('No se pudo actualizar el estado.');
    }
  };

  const handleCancelar = async (sol: Solicitud) => {
    try {
      await cambiarEstadoSolicitud(sol.id, 'cancelada');
      toast.success('Turno cancelado.');
    } catch {
      toast.error('No se pudo cancelar.');
    }
  };

  const handleAgregarStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nuevoNombre.trim().length < 2 || !nuevoEmail.includes('@')) {
      toast.error('Completá nombre y correo válidos.');
      return;
    }
    try {
      setGuardandoStaff(true);
      await guardarMiembroStaff({
        nombre: nuevoNombre,
        email: nuevoEmail,
        rol: nuevoRol,
        activo: true,
      });
      setNuevoNombre('');
      setNuevoEmail('');
      toast.success('Integrante guardado en el equipo.');
    } catch {
      toast.error('No se pudo guardar el integrante.');
    } finally {
      setGuardandoStaff(false);
    }
  };

  const handleToggleActivo = async (member: StaffProfile) => {
    try {
      await guardarMiembroStaff({
        nombre: member.nombre,
        email: member.email,
        rol: member.rol,
        activo: !member.activo,
      });
      toast.success(member.activo ? 'Desactivado de la lista.' : 'Reactivado en la lista.');
    } catch {
      toast.error('Error al actualizar estado.');
    }
  };

  const handleEliminarStaff = async (member: StaffProfile) => {
    try {
      await eliminarMiembroStaff(member);
      toast.success('Integrante eliminado.');
    } catch {
      toast.error('Error al eliminar.');
    }
  };

  const handleCargarNomina = async () => {
    try {
      await cargarNominaOficialEnFirestore();
      toast.success('¡Nómina oficial PBC 2027 (5 sacerdotes + 4 acompañantes) cargada!');
    } catch {
      toast.error('No se pudo cargar la nómina.');
    }
  };

  const agendaActivaCount = porAgendar.length + agendadosPorDia.reduce((acc, [, list]) => acc + list.length, 0);

  return (
    <div className="w-full max-w-2xl mx-auto pb-20 sm:pb-4">
      {/* Navegación superior desktop / tablet */}
      <div
        className={`hidden sm:grid ${
          esAdmin ? 'grid-cols-3' : 'grid-cols-2'
        } gap-2 p-1.5 bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm mb-5`}
      >
        <button
          type="button"
          onClick={() => setTab('cola')}
          className={`min-h-[44px] rounded-xl font-extrabold text-sm transition-all flex items-center justify-center gap-2 ${
            tab === 'cola'
              ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
              : 'text-pbc-deep/70 hover:text-pbc-deep'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Cola</span>
          <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-pbc-deep text-white font-black leading-none">
            {colaPendientes.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('agenda')}
          className={`min-h-[44px] rounded-xl font-extrabold text-sm transition-all flex items-center justify-center gap-2 ${
            tab === 'agenda'
              ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
              : 'text-pbc-deep/70 hover:text-pbc-deep'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Mi Agenda</span>
          {agendaActivaCount > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-pbc-deep text-white font-black leading-none">
              {agendaActivaCount}
            </span>
          )}
        </button>

        {esAdmin && (
          <button
            type="button"
            onClick={() => setTab('equipo')}
            className={`min-h-[44px] rounded-xl font-extrabold text-sm transition-all flex items-center justify-center gap-2 ${
              tab === 'equipo'
                ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
                : 'text-pbc-deep/70 hover:text-pbc-deep'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Equipo</span>
          </button>
        )}
      </div>

      {/* TAB 1: COLA EN TIEMPO REAL */}
      {tab === 'cola' && (
        <div className="space-y-3.5">
          {/* Filtro rápido para Consagrados / Admin */}
          {puedeVerConfesiones ? (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'confesion', label: 'Confesiones' },
                  { id: 'charla', label: 'Charlas Personales' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroTipo(f.id)}
                  className={`min-h-[38px] px-3.5 rounded-full text-xs font-extrabold border-2 whitespace-nowrap transition-all ${
                    filtroTipo === f.id
                      ? 'bg-pbc-deep text-white border-pbc-deep'
                      : 'bg-white text-pbc-deep border-pbc-deep/25 hover:border-pbc-deep'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-pbc-soft border border-pbc-dark/30 px-4 py-2.5 text-xs font-bold text-pbc-deep">
              Vista de Acompañante: estás viendo únicamente solicitudes de{' '}
              <strong>Charlas Personales</strong>.
            </div>
          )}

          {colaPendientes.length === 0 ? (
            <div className="bg-white rounded-3xl border-2 border-pbc-deep shadow-editorial p-7 text-center">
              <p className="font-coolvetica text-2xl text-pbc-deep">
                ¡Cola al día!
              </p>
              <p className="text-sm text-pbc-deep/70 mt-1">
                No hay solicitudes pendientes en este momento. Cuando alguien se anote, va a aparecer
                acá al instante.
              </p>
            </div>
          ) : (
            colaPendientes.map((sol) => {
              const meEligio =
                sol.preferenciaStaffId === user.staffProfileId ||
                sol.preferenciaStaffNombre.toLowerCase() === user.displayName.toLowerCase();

              return (
                <div
                  key={sol.id}
                  className={`bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm p-4 sm:p-5 ${
                    meEligio ? 'ring-2 ring-pbc ring-offset-2 ring-offset-pbc-paper' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                          sol.tipo === 'confesion'
                            ? 'bg-pbc text-pbc-deep border-pbc-deep'
                            : 'bg-pbc-soft text-pbc-dark border-pbc-dark/40'
                        }`}
                      >
                        {sol.tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}
                      </span>
                      {meEligio && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-pbc-deep text-pbc inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Te eligió
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-pbc-deep/55 shrink-0">
                      {sol.rucaCiudad || 'PBC 2027'}
                    </span>
                  </div>

                  <h4 className="font-coolvetica text-2xl text-pbc-deep leading-tight">
                    {sol.nombre}
                  </h4>

                  <p className="text-xs font-semibold text-pbc-deep/70 mt-1">
                    Preferencia: <span className="text-pbc-deep">{sol.preferenciaStaffNombre}</span>
                  </p>

                  {sol.mensajeOpcional && (
                    <p className="mt-2.5 text-xs text-pbc-deep/85 bg-pbc-paper rounded-xl p-3 border border-pbc-deep/10 leading-relaxed">
                      “{sol.mensajeOpcional}”
                    </p>
                  )}

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleTomar(sol)}
                      className="flex-1 min-h-[46px] px-4 rounded-xl bg-pbc hover:bg-pbc-light text-pbc-deep font-extrabold text-sm border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Tomar y agendar</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: MI AGENDA */}
      {tab === 'agenda' && (
        <div className="space-y-5">
          {/* Bloque A: Tomados sin agendar todavía */}
          {porAgendar.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-coolvetica text-xl text-pbc-deep">
                  Por coordinar horario ({porAgendar.length})
                </h4>
              </div>

              {porAgendar.map((sol) => (
                <div
                  key={sol.id}
                  className="bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-pbc-dark">
                        {sol.tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}
                        {sol.rucaCiudad ? ` · ${sol.rucaCiudad}` : ''}
                      </span>
                      <h5 className="font-coolvetica text-2xl text-pbc-deep leading-tight">
                        {sol.nombre}
                      </h5>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLiberar(sol)}
                      title="Devolver a la cola"
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-pbc-deep/70 hover:text-pbc-deep bg-pbc-paper border border-pbc-deep/15 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Liberar
                    </button>
                  </div>

                  {sol.mensajeOpcional && (
                    <p className="mt-2 text-xs text-pbc-deep/80 bg-pbc-paper rounded-xl p-2.5 border border-pbc-deep/10">
                      “{sol.mensajeOpcional}”
                    </p>
                  )}

                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <a
                      href={construirLinkWhatsapp(sol, user.displayName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[46px] px-3 rounded-xl bg-pbc-deep text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 hover:bg-pbc-carbon transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-pbc" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setAgendando(sol)}
                      className="min-h-[46px] px-3 rounded-xl bg-pbc hover:bg-pbc-light text-pbc-deep font-extrabold text-xs sm:text-sm border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-1.5"
                    >
                      <CalendarPlus className="w-4 h-4" />
                      <span>Agendar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bloque B: Mini Agenda agrupada por día (15 al 22/01) */}
          <div className="space-y-3">
            <h4 className="font-coolvetica text-xl text-pbc-deep">
              Mi mini agenda (15 al 22 de Enero)
            </h4>

            {agendadosPorDia.length === 0 ? (
              <div className="bg-white rounded-3xl border-2 border-pbc-deep shadow-editorial p-6 text-center">
                <p className="font-coolvetica text-xl text-pbc-deep">
                  Todavía no agendaste encuentros
                </p>
                <p className="text-xs sm:text-sm text-pbc-deep/70 mt-1">
                  Tomá un pedido desde la <strong>Cola</strong> y definí día, hora y lugar para
                  armar tu agendita.
                </p>
              </div>
            ) : (
              agendadosPorDia.map(([dia, items]) => (
                <div key={dia} className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pbc-deep text-pbc text-xs font-extrabold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatearDiaLargo(dia)}</span>
                  </div>

                  {items.map((sol) => (
                    <div
                      key={sol.id}
                      className="bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="px-2.5 py-2 rounded-xl bg-pbc border-2 border-pbc-deep text-center shrink-0">
                            <span className="block font-coolvetica text-lg leading-none text-pbc-deep">
                              {sol.agenda?.hora}
                            </span>
                            <span className="block text-[10px] font-extrabold text-pbc-deep/75">
                              hs
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-pbc-dark">
                              {sol.tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}
                            </span>
                            <h5 className="font-coolvetica text-xl text-pbc-deep leading-tight">
                              {sol.nombre}
                            </h5>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-pbc-deep/75 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-pbc-dark" />
                              {sol.agenda?.lugar}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setAgendando(sol)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-pbc-paper border border-pbc-deep/20 text-pbc-deep hover:bg-pbc-soft"
                        >
                          Cambiar
                        </button>
                      </div>

                      <div className="mt-3.5 grid grid-cols-3 gap-2">
                        <a
                          href={construirLinkWhatsapp(sol, user.displayName)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-2 rounded-xl bg-pbc-deep text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-pbc-carbon"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-pbc" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCompletar(sol)}
                          className="min-h-[44px] px-2 rounded-xl bg-pbc-soft hover:bg-pbc text-pbc-deep font-extrabold text-xs border-2 border-pbc-deep flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Realizada</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelar(sol)}
                          className="min-h-[44px] px-2 rounded-xl bg-white hover:bg-red-50 text-red-700 font-bold text-xs border border-red-200 flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancelar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          {/* Bloque C: Historial colapsable */}
          {historial.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setMostrarHistorial((v) => !v)}
                className="text-xs font-extrabold text-pbc-dark hover:text-pbc-deep flex items-center gap-1.5"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {mostrarHistorial ? 'Ocultar' : 'Ver'} realizados / cancelados ({historial.length})
                </span>
              </button>

              {mostrarHistorial && (
                <div className="mt-2.5 space-y-2">
                  {historial.map((sol) => (
                    <div
                      key={sol.id}
                      className="rounded-xl bg-white/80 border border-pbc-deep/15 px-4 py-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-extrabold text-pbc-deep">{sol.nombre}</span>
                        <span className="text-pbc-deep/60 ml-2">
                          ({sol.tipo === 'confesion' ? 'Confesión' : 'Charla'})
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          sol.estado === 'completada'
                            ? 'bg-pbc-soft text-pbc-dark'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {sol.estado === 'completada' ? 'Realizada' : 'Cancelada'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GESTIÓN DE EQUIPO (SOLO ADMIN) */}
      {tab === 'equipo' && esAdmin && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border-2 border-pbc-deep shadow-editorial p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="font-coolvetica text-2xl text-pbc-deep leading-tight">
                  Equipo de Acompañamiento
                </h4>
                <p className="text-xs text-pbc-deep/70">
                  Agregá o actualizá emails para dar acceso a Consagrados y Acompañantes.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCargarNomina}
                className="min-h-[40px] px-3.5 rounded-xl bg-pbc-soft hover:bg-pbc text-pbc-deep font-extrabold text-xs border-2 border-pbc-deep inline-flex items-center gap-1.5 transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Cargar nómina PBC (9)</span>
              </button>
            </div>

            <form onSubmit={handleAgregarStaff} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                placeholder="Nombre (ej. Pbro. Federico Rossini)"
                className="min-h-[46px] px-3.5 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-sm text-pbc-deep"
              />
              <input
                type="email"
                value={nuevoEmail}
                onChange={(e) => setNuevoEmail(e.target.value)}
                placeholder="Email con el que se loguea"
                className="min-h-[46px] px-3.5 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-sm text-pbc-deep"
              />
              <select
                value={nuevoRol}
                onChange={(e) =>
                  setNuevoRol(e.target.value as 'consagrado' | 'acompanante' | 'admin')
                }
                className="min-h-[46px] px-3.5 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-sm font-bold text-pbc-deep"
              >
                <option value="consagrado">Consagrado (Confesiones + Charlas)</option>
                <option value="acompanante">Acompañante (Solo Charlas)</option>
                <option value="admin">Admin (Todo + Equipo)</option>
              </select>
              <button
                type="submit"
                disabled={guardandoStaff}
                className="min-h-[46px] px-4 rounded-xl bg-pbc hover:bg-pbc-light text-pbc-deep font-extrabold text-sm border-2 border-pbc-deep shadow-editorial-sm inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Guardar integrante</span>
              </button>
            </form>
          </div>

          <div className="space-y-2">
            {staffList.map((m) => (
              <div
                key={m.email}
                className="bg-white rounded-2xl border-2 border-pbc-deep/85 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm text-pbc-deep truncate">
                      {m.nombre}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        m.rol === 'consagrado'
                          ? 'bg-pbc text-pbc-deep border-pbc-deep'
                          : m.rol === 'admin'
                            ? 'bg-pbc-deep text-pbc border-pbc-deep'
                            : 'bg-pbc-soft text-pbc-dark border-pbc-dark/40'
                      }`}
                    >
                      {m.rol}
                    </span>
                  </div>
                  <p className="text-xs text-pbc-deep/65 truncate">{m.email}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActivo(m)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border ${
                      m.activo
                        ? 'bg-pbc-soft text-pbc-dark border-pbc-dark/30'
                        : 'bg-gray-100 text-gray-500 border-gray-300'
                    }`}
                  >
                    {m.activo ? 'Activo' : 'Pausado'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEliminarStaff(m)}
                    aria-label="Eliminar"
                    className="w-8 h-8 rounded-lg bg-red-50 text-red-700 border border-red-200 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BARRA DE NAVEGACIÓN INFERIOR MÓVIL (Bottom Tab Bar para usar con un pulgar) */}
      <nav
        aria-label="Navegación del panel"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-[70] bg-white border-t-2 border-pbc-deep px-3 py-2 shadow-[0_-6px_20px_rgba(10,14,13,0.12)]"
      >
        <div className={`grid ${esAdmin ? 'grid-cols-3' : 'grid-cols-2'} gap-2 max-w-md mx-auto`}>
          <button
            type="button"
            onClick={() => setTab('cola')}
            className={`min-h-[48px] rounded-xl font-extrabold text-xs flex flex-col items-center justify-center gap-0.5 transition-colors ${
              tab === 'cola' ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep' : 'text-pbc-deep/65'
            }`}
          >
            <div className="flex items-center gap-1">
              <Inbox className="w-4 h-4" />
              <span>Cola ({colaPendientes.length})</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab('agenda')}
            className={`min-h-[48px] rounded-xl font-extrabold text-xs flex flex-col items-center justify-center gap-0.5 transition-colors ${
              tab === 'agenda'
                ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
                : 'text-pbc-deep/65'
            }`}
          >
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>Agenda ({agendaActivaCount})</span>
            </div>
          </button>

          {esAdmin && (
            <button
              type="button"
              onClick={() => setTab('equipo')}
              className={`min-h-[48px] rounded-xl font-extrabold text-xs flex flex-col items-center justify-center gap-0.5 transition-colors ${
                tab === 'equipo'
                  ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
                  : 'text-pbc-deep/65'
              }`}
            >
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>Equipo</span>
              </div>
            </button>
          )}
        </div>
      </nav>

      {/* Bottom Sheet de Agendamiento */}
      {agendando && (
        <AgendarSheet
          solicitud={agendando}
          onClose={() => setAgendando(null)}
          onSave={handleGuardarAgenda}
        />
      )}
    </div>
  );
};
