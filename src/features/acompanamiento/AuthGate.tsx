import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  LogIn,
  Mail,
  Lock,
  UserPlus,
  Sparkles,
  ShieldCheck,
  HeartHandshake,
  User,
  Crown,
} from 'lucide-react';
import { isFirebaseConfigured } from '../../lib/firebase';
import {
  loginDemoAs,
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
} from '../../services/acompanamientoStore';

export const AuthGate: React.FC = () => {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleGoogle = async () => {
    try {
      setCargando(true);
      await loginWithGoogle();
      toast.success('¡Bienvenido al espacio de acompañamiento!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setCargando(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      toast.error('Ingresá tu email y una contraseña de al menos 6 caracteres.');
      return;
    }
    try {
      setCargando(true);
      if (modoRegistro) {
        if (nombre.trim().length < 2) {
          toast.error('Contanos tu nombre para continuar.');
          return;
        }
        await registerWithEmail(nombre, email, password);
        toast.success('¡Cuenta creada! Ya podés anotarte.');
      } else {
        await loginWithEmail(email, password);
        toast.success('¡Sesión iniciada!');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Revisá tu correo y contraseña.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white rounded-3xl border-2 border-pbc-deep shadow-editorial p-6 md:p-7">
        {/* Header de tarjeta */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-pbc border-2 border-pbc-deep flex items-center justify-center shrink-0">
            <HeartHandshake className="w-5 h-5 text-pbc-deep" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-pbc-dark">
              Espacio Pastoral · PBC 2027
            </p>
            <h3 className="font-coolvetica text-2xl leading-none text-pbc-deep mt-0.5">
              Ingresá a tu espacio
            </h3>
          </div>
        </div>

        <p className="text-sm text-pbc-deep/75 leading-relaxed mb-5">
          Iniciá sesión para anotarte a <strong>Confesiones</strong> o{' '}
          <strong>Charlas Personales</strong> y ver cuándo te agendan. Si sos{' '}
          <strong>Consagrado o Acompañante</strong>, entrás directo a tu panel.
        </p>

        {isFirebaseConfigured ? (
          <>
            {/* Google 1 toque */}
            <button
              type="button"
              disabled={cargando}
              onClick={handleGoogle}
              className="w-full min-h-[50px] px-4 rounded-2xl bg-pbc hover:bg-pbc-light text-pbc-deep font-extrabold text-sm border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>Continuar con Google</span>
            </button>

            <div className="flex items-center gap-3 my-5">
              <div className="h-px flex-1 bg-pbc-deep/15" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-pbc-deep/50">
                o con tu correo
              </span>
              <div className="h-px flex-1 bg-pbc-deep/15" />
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {modoRegistro && (
                <div>
                  <label className="block text-xs font-bold text-pbc-deep mb-1">
                    Nombre y apellido
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-pbc-deep/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. Tomás García"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-pbc-deep mb-1">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-pbc-deep/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tuemail@gmail.com"
                    required
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-pbc-deep mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-pbc-deep/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    required
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-pbc-paper border-2 border-pbc-deep/20 focus:border-pbc-deep focus:bg-white outline-none text-base text-pbc-deep transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="w-full min-h-[48px] mt-1 rounded-2xl bg-pbc-deep text-white font-bold text-sm hover:bg-pbc-carbon active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {modoRegistro ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                <span>{modoRegistro ? 'Crear mi cuenta' : 'Ingresar'}</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => setModoRegistro((v) => !v)}
              className="w-full mt-4 text-xs font-bold text-pbc-dark hover:text-pbc-deep transition-colors text-center py-1"
            >
              {modoRegistro
                ? '¿Ya tenés cuenta? Iniciá sesión'
                : '¿Primera vez? Creá tu cuenta en segundos'}
            </button>
          </>
        ) : (
          /* MODO DEMO LOCAL (cuando aún no están cargadas las credenciales VITE_FIREBASE_*) */
          <div className="space-y-3">
            <div className="rounded-2xl bg-pbc-soft border border-pbc-dark/30 p-3.5 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-pbc-dark shrink-0 mt-0.5" />
              <div className="text-xs text-pbc-deep leading-relaxed">
                <span className="font-extrabold block mb-0.5">
                  Modo Demo Interactivo activo
                </span>
                Probá cada rol ahora mismo. Al cargar tus claves en{' '}
                <code className="font-mono bg-white px-1 py-0.5 rounded border border-pbc-deep/15">
                  .env.local
                </code>{' '}
                se activa Firebase automáticamente.
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                loginDemoAs('miliciano');
                toast.success('Ingresaste como Miliciano (Modo Demo)');
              }}
              className="w-full min-h-[54px] px-4 rounded-2xl bg-pbc hover:bg-pbc-light text-pbc-deep border-2 border-pbc-deep shadow-editorial-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 shrink-0" />
                <div>
                  <span className="block font-extrabold text-sm">Entrar como Miliciano</span>
                  <span className="block text-[11px] font-semibold text-pbc-deep/75">
                    Typeform para anotarse + ver estado del turno
                  </span>
                </div>
              </div>
              <span className="text-xs font-black uppercase">Probar →</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  loginDemoAs('consagrado');
                  toast.success('Ingresaste como Pbro. Federico Rossini');
                }}
                className="min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-pbc-paper hover:bg-pbc-soft text-pbc-deep border-2 border-pbc-deep/85 transition-colors text-left flex items-center gap-2.5"
              >
                <ShieldCheck className="w-4 h-4 text-pbc-dark shrink-0" />
                <div>
                  <span className="block font-extrabold text-xs">Consagrado</span>
                  <span className="block text-[11px] text-pbc-deep/65">
                    Confesiones + Charlas
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  loginDemoAs('acompanante');
                  toast.success('Ingresaste como Catherina Leonor Aguilar');
                }}
                className="min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-pbc-paper hover:bg-pbc-soft text-pbc-deep border-2 border-pbc-deep/85 transition-colors text-left flex items-center gap-2.5"
              >
                <HeartHandshake className="w-4 h-4 text-pbc-dark shrink-0" />
                <div>
                  <span className="block font-extrabold text-xs">Acompañante</span>
                  <span className="block text-[11px] text-pbc-deep/65">
                    Solo Charlas Personales
                  </span>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                loginDemoAs('admin');
                toast.success('Ingresaste como Coordinación Admin');
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-white hover:bg-pbc-paper text-pbc-deep/85 border border-pbc-deep/25 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Crown className="w-3.5 h-3.5 text-pbc-dark" />
              <span>Entrar como Admin (gestión de equipo + listas)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
