import React, { useState } from 'react';
import { Calendar, Clock, MapPin, X, Check } from 'lucide-react';
import {
  DIAS_CAMPAMENTO,
  LUGARES_SUGERIDOS,
  type AgendaSlot,
  type Solicitud,
} from '../../types/acompanamiento';

interface AgendarSheetProps {
  solicitud: Solicitud;
  onClose: () => void;
  onSave: (agenda: AgendaSlot) => Promise<void>;
}

const HORARIOS_RAPIDOS = ['10:00', '11:30', '15:00', '16:30', '18:00', '19:30', '21:00'];

export const AgendarSheet: React.FC<AgendarSheetProps> = ({
  solicitud,
  onClose,
  onSave,
}) => {
  const [dia, setDia] = useState<string>(solicitud.agenda?.dia || DIAS_CAMPAMENTO[1].fecha);
  const [hora, setHora] = useState<string>(solicitud.agenda?.hora || '18:00');
  const [lugar, setLugar] = useState<string>(solicitud.agenda?.lugar || 'Capilla');
  const [guardando, setGuardando] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dia || !hora || !lugar.trim()) return;
    try {
      setGuardando(true);
      await onSave({ dia, hora, lugar: lugar.trim() });
      onClose();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-pbc-deep/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border-t-2 sm:border-2 border-pbc-deep shadow-editorial-lg p-5 sm:p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle visual móvil */}
        <div className="w-10 h-1.5 rounded-full bg-pbc-deep/20 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-pbc-dark">
              Agendar {solicitud.tipo === 'confesion' ? 'Confesión' : 'Charla Personal'}
            </p>
            <h4 className="font-coolvetica text-2xl text-pbc-deep leading-tight">
              {solicitud.nombre}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-xl bg-pbc-paper border border-pbc-deep/20 flex items-center justify-center text-pbc-deep"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          {/* Selector de día del campamento */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-extrabold text-pbc-deep mb-2">
              <Calendar className="w-3.5 h-3.5 text-pbc-dark" />
              Día del campamento (15 al 22 de Enero)
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {DIAS_CAMPAMENTO.map((d) => {
                const active = dia === d.fecha;
                return (
                  <button
                    key={d.fecha}
                    type="button"
                    onClick={() => setDia(d.fecha)}
                    className={`min-h-[42px] px-2 rounded-xl text-xs font-extrabold border-2 transition-all ${
                      active
                        ? 'bg-pbc text-pbc-deep border-pbc-deep shadow-editorial-sm'
                        : 'bg-pbc-paper text-pbc-deep/75 border-pbc-deep/15 hover:border-pbc-deep/40'
                    }`}
                  >
                    {d.etiquetaCorta}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selector de hora */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-extrabold text-pbc-deep mb-2">
              <Clock className="w-3.5 h-3.5 text-pbc-dark" />
              Horario
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {HORARIOS_RAPIDOS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHora(h)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    hora === h
                      ? 'bg-pbc-deep text-white border-pbc-deep'
                      : 'bg-pbc-paper text-pbc-deep border-pbc-deep/20'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base font-bold text-pbc-deep"
            />
          </div>

          {/* Lugar / Punto de encuentro */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-extrabold text-pbc-deep mb-2">
              <MapPin className="w-3.5 h-3.5 text-pbc-dark" />
              Lugar / Punto de encuentro
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {LUGARES_SUGERIDOS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLugar(l)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    lugar === l
                      ? 'bg-pbc-deep text-white border-pbc-deep'
                      : 'bg-pbc-paper text-pbc-deep border-pbc-deep/20'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={lugar}
              onChange={(e) => setLugar(e.target.value)}
              placeholder="Ej. Bancos de la Capilla"
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep"
            />
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="w-full min-h-[50px] rounded-2xl bg-pbc hover:bg-pbc-light text-pbc-deep font-black text-sm border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>{guardando ? 'Guardando...' : 'Guardar en mi agenda'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
