import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { LogOut, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { isFirebaseConfigured } from '../../lib/firebase';
import type { AppUser } from '../../types/acompanamiento';
import { logout, subscribeAuth } from '../../services/acompanamientoStore';
import { AuthGate } from './AuthGate';
import { MilicianoTypeform } from './MilicianoTypeform';
import { StaffPanel } from './StaffPanel';

export const AcompanamientoSection: React.FC = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [cargandoAuth, setCargandoAuth] = useState(true);
  const [modoPantallaCompleta, setModoPantallaCompleta] = useState(false);

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setCargandoAuth(false);
    });
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    await logout();
    setModoPantallaCompleta(false);
    toast.success('Sesión cerrada.');
  };

  const rolLabel: Record<AppUser['rol'], string> = {
    miliciano: 'Miliciano',
    consagrado: 'Consagrado',
    acompanante: 'Acompañante',
    admin: 'Admin PBC',
  };

  const contenido = (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-10">
      {/* Encabezado Editorial PBC (sin neón, fresco y juvenil) */}
      <div className="text-center mb-7">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border-2 border-pbc-deep shadow-editorial-sm mb-3">
          <Sparkles className="w-3.5 h-3.5 text-pbc-dark" />
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-pbc-deep">
            Confesiones &amp; Charlas Personales
          </span>
          {!isFirebaseConfigured && (
            <span className="px-1.5 py-0.5 rounded bg-pbc text-[10px] font-black text-pbc-deep">
              DEMO
            </span>
          )}
        </div>

        <h2 className="font-coolvetica text-4xl sm:text-5xl text-pbc-deep leading-[0.98]">
          Espacio de{' '}
          <span className="inline-block bg-pbc px-2.5 py-0.5 rounded-xl border-2 border-pbc-deep">
            Acompañamiento
          </span>
        </h2>

        <p className="text-sm sm:text-base text-pbc-deep/75 mt-3 max-w-xl mx-auto leading-relaxed">
          Anotate desde el celular para confesarte o tener una charla personal durante el campamento
          en Mendoza. Simple, privado y coordinado directo por WhatsApp.
        </p>
      </div>

      {/* Barra de usuario activo */}
      {user && (
        <div className="max-w-2xl mx-auto mb-5 bg-white rounded-2xl border-2 border-pbc-deep shadow-editorial-sm px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-sm text-pbc-deep truncate">
                {user.displayName}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-pbc border border-pbc-deep text-[10px] font-black uppercase text-pbc-deep">
                {rolLabel[user.rol]}
              </span>
            </div>
            <p className="text-[11px] text-pbc-deep/60 truncate">{user.email}</p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setModoPantallaCompleta((v) => !v)}
              title={modoPantallaCompleta ? 'Volver a la página' : 'Abrir como app'}
              className="min-h-[38px] px-2.5 rounded-xl bg-pbc-paper hover:bg-pbc-soft border border-pbc-deep/20 text-pbc-deep text-xs font-bold inline-flex items-center gap-1.5"
            >
              {modoPantallaCompleta ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salir app</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Modo app</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="min-h-[38px] px-2.5 rounded-xl bg-pbc-deep text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-pbc-carbon"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      )}

      {/* Cuerpo principal según estado de sesión y rol */}
      {cargandoAuth ? (
        <div className="max-w-md mx-auto bg-white rounded-3xl border-2 border-pbc-deep p-8 text-center">
          <p className="text-sm font-bold text-pbc-deep/70">Cargando tu espacio...</p>
        </div>
      ) : !user ? (
        <AuthGate />
      ) : user.rol === 'miliciano' ? (
        <MilicianoTypeform user={user} />
      ) : (
        <StaffPanel user={user} />
      )}
    </div>
  );

  if (modoPantallaCompleta) {
    return (
      <div className="fixed inset-0 z-[65] bg-pbc-paper text-pbc-deep overflow-y-auto py-6 sm:py-10">
        {contenido}
      </div>
    );
  }

  return (
    <section
      id="acompanamiento"
      className="relative py-16 sm:py-24 bg-pbc-paper text-pbc-deep border-y-2 border-pbc-deep overflow-hidden"
    >
      {/* Textura de papel muy sutil del manual de marca */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(10, 14, 13, 0.08) 1px, transparent 0)',
          backgroundSize: '22px 22px',
        }}
      />
      {contenido}
    </section>
  );
};
