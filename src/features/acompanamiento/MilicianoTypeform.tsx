import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  AppUser,
  EquipoPublicoMember,
  Solicitud,
  TipoSolicitud,
} from '../../types/acompanamiento';
import {
  cancelarMiSolicitud,
  crearSolicitud,
  formatearDiaLargo,
  subscribeEquipoPublico,
  subscribeMisSolicitudes,
} from '../../services/acompanamientoStore';

interface MilicianoTypeformProps {
  user: AppUser;
}

type VistaMiliciano = 'anotarme' | 'mis-pedidos';

const TOTAL_PASOS = 4;

export const MilicianoTypeform: React.FC<MilicianoTypeformProps> = ({ user }) => {
  const [vista, setVista] = useState<VistaMiliciano>('anotarme');
  const [paso, setPaso] = useState<number>(1);
  const [enviadoOk, setEnviadoOk] = useState<boolean>(false);
  const [enviando, setEnviando] = useState<boolean>(false);

  // Datos en vivo
  const [equipo, setEquipo] = useState<EquipoPublicoMember[]>([]);
  const [misPedidos, setMisPedidos] = useState<Solicitud[]>([]);

  // Campos del Typeform
  const [tipo, setTipo] = useState<TipoSolicitud | null>(null);
  const [preferenciaId, setPreferenciaId] = useState<string | null>(null);
  const [preferenciaNombre, setPreferenciaNombre] = useState<string>('Quien esté disponible');
  const [nombre, setNombre] = useState<string>(user.displayName || '');
  const [rucaCiudad, setRucaCiudad] = useState<string>('');
  const [mensajeOpcional, setMensajeOpcional] = useState<string>('');
  const [whatsapp, setWhatsapp] = useState<string>('');

  useEffect(() => {
    const unsubEquipo = subscribeEquipoPublico(setEquipo);
    const unsubPedidos = subscribeMisSolicitudes(user.uid, setMisPedidos);
    return () => {
      unsubEquipo();
      unsubPedidos();
    };
  }, [user.uid]);

  const personasDisponibles = useMemo(() => {
    if (tipo === 'confesion') {
      return equipo.filter((m) => m.rol === 'consagrado');
    }
    return equipo;
  }, [equipo, tipo]);

  const pedidosActivosCount = useMemo(
    () => misPedidos.filter((p) => p.estado !== 'cancelada' && p.estado !== 'completada').length,
    [misPedidos]
  );

  const resetForm = () => {
    setPaso(1);
    setTipo(null);
    setPreferenciaId(null);
    setPreferenciaNombre('Quien esté disponible');
    setMensajeOpcional('');
    setEnviadoOk(false);
  };

  const handleElegirTipo = (nuevoTipo: TipoSolicitud) => {
    setTipo(nuevoTipo);
    setPreferenciaId(null);
    setPreferenciaNombre('Quien esté disponible');
    setPaso(2);
  };

  const handleElegirPersona = (id: string | null, nombrePersona: string) => {
    setPreferenciaId(id);
    setPreferenciaNombre(nombrePersona);
    setPaso(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipo) return;
    if (nombre.trim().length < 2) {
      toast.error('Por favor ingresá tu nombre y apellido.');
      setPaso(3);
      return;
    }
    const soloDigitos = whatsapp.replace(/\D/g, '');
    if (soloDigitos.length < 8) {
      toast.error('Ingresá un número de WhatsApp válido (con código de área).');
      return;
    }

    try {
      setEnviando(true);
      await crearSolicitud(user, {
        tipo,
        nombre,
        rucaCiudad,
        whatsapp,
        preferenciaStaffId: preferenciaId,
        preferenciaStaffNombre: preferenciaNombre,
        mensajeOpcional,
      });
      setEnviadoOk(true);
      toast.success('¡Listo! Tu pedido ya está en la lista.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No pudimos guardar tu pedido.');
    } finally {
      setEnviando(false);
    }
  };

  const handleCancelar = async (id: string) => {
    try {
      await cancelarMiSolicitud(id);
      toast.success('Pedido cancelado.');
    } catch {
      toast.error('No se pudo cancelar el pedido.');
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Switcher superior simple (estilo segmented control editorial) */}
      <div className="grid grid-cols-2 gap-2 p-1.5 bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm mb-5">
        <button
          type="button"
          onClick={() => setVista('anotarme')}
          className={`min-h-[44px] rounded-xl font-extrabold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
            vista === 'anotarme'
              ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
              : 'text-pbc-deep/70 hover:text-pbc-deep'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Anotarme</span>
        </button>

        <button
          type="button"
          onClick={() => setVista('mis-pedidos')}
          className={`min-h-[44px] rounded-xl font-extrabold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
            vista === 'mis-pedidos'
              ? 'bg-pbc text-pbc-deep border-2 border-pbc-deep'
              : 'text-pbc-deep/70 hover:text-pbc-deep'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Mis turnos</span>
          {pedidosActivosCount > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-pbc-deep text-white font-black leading-none">
              {pedidosActivosCount}
            </span>
          )}
        </button>
      </div>

      {/* VISTA 1: FORMULARIO TIPO TYPEFORM */}
      {vista === 'anotarme' && (
        <div className="bg-white rounded-3xl border-2 border-pbc-deep shadow-editorial p-5 sm:p-7">
          {enviadoOk ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-pbc border-2 border-pbc-deep shadow-editorial-sm flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8 text-pbc-deep" />
              </div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-pbc-dark">
                Pedido registrado
              </p>
              <h3 className="font-coolvetica text-3xl text-pbc-deep mt-1">
                ¡Ya estás en la lista!
              </h3>
              <p className="text-sm text-pbc-deep/75 mt-2 max-w-sm mx-auto leading-relaxed">
                Anotamos tu pedido de{' '}
                <strong>{tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}</strong> (
                {preferenciaNombre}). Te van a escribir por WhatsApp y también vas a ver el horario
                en <strong>Mis turnos</strong>.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setVista('mis-pedidos');
                  }}
                  className="flex-1 min-h-[48px] px-4 rounded-2xl bg-pbc hover:bg-pbc-light text-pbc-deep font-extrabold text-sm border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                >
                  Ver mis turnos
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 min-h-[48px] px-4 rounded-2xl bg-pbc-paper hover:bg-pbc-soft text-pbc-deep font-bold text-sm border-2 border-pbc-deep/20 transition-colors"
                >
                  Hacer otro pedido
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Barra de progreso limpia */}
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-1.5 flex-1">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className={`h-2 flex-1 rounded-full transition-all ${
                        n <= paso ? 'bg-pbc border border-pbc-deep' : 'bg-pbc-paper'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-extrabold text-pbc-deep/65 tabular-nums">
                  Paso {paso} de {TOTAL_PASOS}
                </span>
              </div>

              {/* PASO 1: Confesión o Charla Personal */}
              {paso === 1 && (
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-pbc-dark">
                    Hola, {user.displayName.split(' ')[0]}
                  </p>
                  <h3 className="font-coolvetica text-3xl text-pbc-deep leading-tight mt-1 mb-2">
                    ¿Para qué te querés anotar?
                  </h3>
                  <p className="text-sm text-pbc-deep/70 mb-5">
                    Elegí una opción y en menos de un minuto quedás anotado.
                  </p>

                  <div className="grid grid-cols-1 gap-3">
                    <button
                      type="button"
                      onClick={() => handleElegirTipo('confesion')}
                      className="group w-full p-5 rounded-2xl bg-pbc-paper hover:bg-pbc-soft border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all text-left flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-pbc border border-pbc-deep text-[11px] font-extrabold text-pbc-deep mb-2">
                          Sacramento · Sacerdotes
                        </span>
                        <span className="block font-coolvetica text-2xl text-pbc-deep">
                          Confesión
                        </span>
                        <span className="block text-xs text-pbc-deep/70 mt-0.5">
                          Con los sacerdotes del campamento.
                        </span>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white border-2 border-pbc-deep flex items-center justify-center shrink-0 group-hover:bg-pbc transition-colors">
                        <ArrowRight className="w-5 h-5 text-pbc-deep" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleElegirTipo('charla')}
                      className="group w-full p-5 rounded-2xl bg-white hover:bg-pbc-soft border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all text-left flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-pbc-soft border border-pbc-dark/40 text-[11px] font-extrabold text-pbc-dark mb-2">
                          Acompañamiento · Sacerdotes y Equipo
                        </span>
                        <span className="block font-coolvetica text-2xl text-pbc-deep">
                          Charla Personal
                        </span>
                        <span className="block text-xs text-pbc-deep/70 mt-0.5">
                          Un espacio mano a mano para conversar y discernir.
                        </span>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-pbc-paper border-2 border-pbc-deep flex items-center justify-center shrink-0 group-hover:bg-pbc transition-colors">
                        <ArrowRight className="w-5 h-5 text-pbc-deep" />
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 2: ¿Con quién preferís? */}
              {paso === 2 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setPaso(1)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-pbc-deep/70 hover:text-pbc-deep mb-3"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Volver
                  </button>

                  <h3 className="font-coolvetica text-3xl text-pbc-deep leading-tight mb-1.5">
                    ¿Con quién preferís?
                  </h3>
                  <p className="text-sm text-pbc-deep/70 mb-4">
                    Podés elegir el primero disponible o señalar a alguien en particular.
                  </p>

                  {/* Botón destacado: Quien esté disponible */}
                  <button
                    type="button"
                    onClick={() => handleElegirPersona(null, 'Quien esté disponible')}
                    className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-pbc hover:bg-pbc-light border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-between text-left mb-3"
                  >
                    <div className="flex items-center gap-3">
                      <HeartHandshake className="w-5 h-5 text-pbc-deep shrink-0" />
                      <div>
                        <span className="block font-extrabold text-sm text-pbc-deep">
                          Quien esté disponible
                        </span>
                        <span className="block text-[11px] font-semibold text-pbc-deep/75">
                          Más rápido — te contacta el primero libre
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-pbc-deep shrink-0" />
                  </button>

                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {personasDisponibles.map((persona) => (
                      <button
                        key={persona.id}
                        type="button"
                        onClick={() => handleElegirPersona(persona.id, persona.nombre)}
                        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-pbc-paper hover:bg-pbc-soft border-2 border-pbc-deep/20 hover:border-pbc-deep transition-all flex items-center justify-between text-left"
                      >
                        <div>
                          <span className="block font-bold text-sm text-pbc-deep">
                            {persona.nombre}
                          </span>
                          <span className="block text-[11px] font-semibold text-pbc-dark">
                            {persona.subtitulo ||
                              (persona.rol === 'consagrado' ? 'Consagrado' : 'Acompañante')}
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-pbc-deep/50 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* PASO 3: Nombre, Ruca/Ciudad y Mensaje opcional */}
              {paso === 3 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setPaso(2)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-pbc-deep/70 hover:text-pbc-deep mb-3"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Volver
                  </button>

                  <h3 className="font-coolvetica text-3xl text-pbc-deep leading-tight mb-1.5">
                    Confirmá tus datos
                  </h3>
                  <p className="text-sm text-pbc-deep/70 mb-4">
                    {tipo === 'confesion' ? 'Confesión' : 'Charla Personal'} ·{' '}
                    <span className="font-bold text-pbc-dark">{preferenciaNombre}</span>
                  </p>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-extrabold text-pbc-deep mb-1">
                        Tu nombre y apellido *
                      </label>
                      <input
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Ej. Tomás García"
                        className="w-full min-h-[48px] px-4 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-pbc-deep mb-1">
                        Ruca o ciudad (opcional)
                      </label>
                      <input
                        type="text"
                        value={rucaCiudad}
                        onChange={(e) => setRucaCiudad(e.target.value)}
                        placeholder="Ej. Ruca Córdoba / Mar del Plata"
                        className="w-full min-h-[48px] px-4 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-pbc-deep mb-1">
                        Mensaje o disponibilidad horaria (opcional)
                      </label>
                      <textarea
                        rows={3}
                        value={mensajeOpcional}
                        onChange={(e) => setMensajeOpcional(e.target.value)}
                        placeholder={
                          tipo === 'confesion'
                            ? 'Solo horarios o logística (ej. "puedo a la tarde después del taller")'
                            : 'Contanos si preferís algún horario o algo breve para la charla'
                        }
                        className="w-full p-3.5 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep resize-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (nombre.trim().length < 2) {
                          toast.error('Completá tu nombre para seguir.');
                          return;
                        }
                        setPaso(4);
                      }}
                      className="w-full min-h-[50px] rounded-2xl bg-pbc hover:bg-pbc-light text-pbc-deep font-extrabold text-sm border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                    >
                      <span>Último paso: WhatsApp</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 4: WhatsApp y envío */}
              {paso === 4 && (
                <form onSubmit={handleSubmit}>
                  <button
                    type="button"
                    onClick={() => setPaso(3)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-pbc-deep/70 hover:text-pbc-deep mb-3"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Volver
                  </button>

                  <h3 className="font-coolvetica text-3xl text-pbc-deep leading-tight mb-1.5">
                    ¿A qué WhatsApp te escribimos?
                  </h3>
                  <p className="text-sm text-pbc-deep/70 mb-4">
                    Solo lo verá el{' '}
                    {tipo === 'confesion' ? 'sacerdote' : 'sacerdote o acompañante'} que tome tu
                    pedido para coordinar el horario.
                  </p>

                  <div className="mb-4">
                    <label className="block text-xs font-extrabold text-pbc-deep mb-1">
                      Número de WhatsApp (con código de área) *
                    </label>
                    <div className="relative">
                      <MessageCircle className="w-5 h-5 text-pbc-dark absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        inputMode="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="Ej. 223 512 3456"
                        required
                        className="w-full min-h-[52px] pl-11 pr-4 rounded-xl bg-pbc-paper border-2 border-pbc-deep/25 focus:border-pbc-deep focus:bg-white outline-none text-base font-semibold text-pbc-deep"
                      />
                    </div>
                  </div>

                  {/* Resumen rápido */}
                  <div className="rounded-2xl bg-pbc-paper border border-pbc-deep/15 p-3.5 mb-5 text-xs text-pbc-deep space-y-1">
                    <div className="flex justify-between">
                      <span className="text-pbc-deep/60 font-semibold">Pedido:</span>
                      <span className="font-extrabold">
                        {tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-pbc-deep/60 font-semibold">Con quién:</span>
                      <span className="font-bold">{preferenciaNombre}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-pbc-deep/60 font-semibold">Nombre:</span>
                      <span className="font-bold">{nombre}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={enviando}
                    className="w-full min-h-[52px] rounded-2xl bg-pbc hover:bg-pbc-light text-pbc-deep font-black text-sm uppercase tracking-wide border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" />
                    <span>{enviando ? 'Enviando...' : 'Confirmar'}</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* VISTA 2: MIS TURNOS / PEDIDOS */}
      {vista === 'mis-pedidos' && (
        <div className="space-y-3">
          {misPedidos.length === 0 ? (
            <div className="bg-white rounded-3xl border-2 border-pbc-deep shadow-editorial p-7 text-center">
              <p className="font-coolvetica text-2xl text-pbc-deep">
                Todavía no tenés pedidos
              </p>
              <p className="text-sm text-pbc-deep/70 mt-1 mb-4">
                Cuando te anotes a una confesión o charla personal, acá vas a ver el horario y lugar
                que te agenden.
              </p>
              <button
                type="button"
                onClick={() => setVista('anotarme')}
                className="min-h-[46px] px-5 rounded-2xl bg-pbc text-pbc-deep font-extrabold text-sm border-2 border-pbc-deep shadow-editorial-sm"
              >
                Anotarme ahora
              </button>
            </div>
          ) : (
            misPedidos.map((p) => {
              const badgeMap = {
                pendiente: {
                  label: 'En espera',
                  cls: 'bg-pbc-paper text-pbc-deep border-pbc-deep/25',
                },
                tomada: {
                  label: 'Tomado — pronto te escriben',
                  cls: 'bg-amber-50 text-amber-900 border-amber-300',
                },
                agendada: {
                  label: 'Turno agendado',
                  cls: 'bg-pbc text-pbc-deep border-pbc-deep',
                },
                completada: {
                  label: 'Realizado',
                  cls: 'bg-pbc-soft text-pbc-dark border-pbc-dark/40',
                },
                cancelada: {
                  label: 'Cancelado',
                  cls: 'bg-gray-100 text-gray-500 border-gray-300',
                },
              } as const;

              const badge = badgeMap[p.estado];

              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-pbc-dark">
                        {p.tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}
                      </span>
                      <h4 className="font-coolvetica text-xl text-pbc-deep leading-tight">
                        {p.asignadoA ? p.asignadoA.nombre : p.preferenciaStaffNombre}
                      </h4>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border shrink-0 ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {p.agenda && p.estado === 'agendada' && (
                    <div className="rounded-xl bg-pbc-soft border-2 border-pbc-deep p-3 mb-3 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-pbc-deep">
                        <Calendar className="w-4 h-4 text-pbc-dark shrink-0" />
                        <span>{formatearDiaLargo(p.agenda.dia)}</span>
                      </div>
                      <div className="flex items-center gap-4 text-xs font-bold text-pbc-deep/85">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-pbc-dark" />
                          {p.agenda.hora} hs
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-pbc-dark" />
                          {p.agenda.lugar}
                        </span>
                      </div>
                    </div>
                  )}

                  {p.asignadoA && p.estado === 'tomada' && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-pbc-deep/80 mb-2">
                      <UserCheck className="w-4 h-4 text-pbc-dark shrink-0" />
                      <span>
                        Lo tomó <strong>{p.asignadoA.nombre}</strong>. Te va a contactar por
                        WhatsApp.
                      </span>
                    </div>
                  )}

                  {(p.estado === 'pendiente' || p.estado === 'tomada') && (
                    <button
                      type="button"
                      onClick={() => handleCancelar(p.id)}
                      className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-900 py-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancelar este pedido
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
