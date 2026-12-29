import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  runTransaction,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  EQUIPO_OFICIAL_PBC,
  DIAS_CAMPAMENTO,
  type AgendaSlot,
  type AppUser,
  type EquipoPublicoMember,
  type EstadoSolicitud,
  type NuevaSolicitudInput,
  type RolUsuario,
  type Solicitud,
  type StaffProfile,
} from '../types/acompanamiento';

// ---------------------------------------------------------------------------
// Utilidades de WhatsApp y formato
// ---------------------------------------------------------------------------

export function normalizarWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('549')) return digits;
  if (digits.startsWith('54') && digits.length >= 12) return digits;
  const sinCero = digits.startsWith('0') ? digits.slice(1) : digits;
  return `549${sinCero}`;
}

export function formatearDiaCorto(isoDate: string): string {
  const found = DIAS_CAMPAMENTO.find((d) => d.fecha === isoDate);
  return found ? found.etiquetaCorta : isoDate;
}

export function formatearDiaLargo(isoDate: string): string {
  const found = DIAS_CAMPAMENTO.find((d) => d.fecha === isoDate);
  return found ? found.etiquetaLarga : isoDate;
}

export function construirLinkWhatsapp(solicitud: Solicitud, staffNombre: string): string {
  const tel = normalizarWhatsapp(solicitud.whatsapp);
  const tipoTexto = solicitud.tipo === 'confesion' ? 'confesión' : 'charla personal';
  const primerNombre = solicitud.nombre.trim().split(' ')[0] || solicitud.nombre;

  let texto = `¡Hola ${primerNombre}! Soy ${staffNombre}, del equipo del campamento Protagonistas del Bien Común 2027. Vi que te anotaste para ${tipoTexto}.`;

  if (solicitud.agenda) {
    texto += ` Te propongo vernos el ${formatearDiaLargo(solicitud.agenda.dia)} a las ${solicitud.agenda.hora} hs en ${solicitud.agenda.lugar}. ¿Te queda bien?`;
  } else {
    texto += ' ¿En qué horario te queda cómodo que nos veamos hoy o mañana?';
  }

  return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
}

// ---------------------------------------------------------------------------
// Motor DEMO local (localStorage + pub/sub en memoria cuando no hay .env)
// ---------------------------------------------------------------------------

const DEMO_STORAGE_SOLICITUDES = 'pbc2027_demo_solicitudes_v1';
const DEMO_STORAGE_STAFF = 'pbc2027_demo_staff_v2';
const DEMO_STORAGE_USER = 'pbc2027_demo_user_v1';

type DemoListener = () => void;
const demoListeners = new Set<DemoListener>();

function emitDemoChange() {
  demoListeners.forEach((fn) => fn());
}

function subscribeDemo(fn: DemoListener): Unsubscribe {
  demoListeners.add(fn);
  return () => {
    demoListeners.delete(fn);
  };
}

function seedDemoSolicitudes(): Solicitud[] {
  const now = Date.now();
  return [
    {
      id: 'demo-sol-1',
      tipo: 'confesion',
      milicianoUid: 'demo-miliciano-1',
      milicianoEmail: 'miliciano@pbc2027.demo',
      nombre: 'Tomás García',
      rucaCiudad: 'Ruca Mar del Plata',
      whatsapp: '5492235123456',
      preferenciaStaffId: 'pbro-federico-rossini',
      preferenciaStaffNombre: 'Pbro. Federico Rossini',
      mensajeOpcional: 'A la tarde después del taller estoy libre.',
      estado: 'pendiente',
      asignadoA: null,
      agenda: null,
      creadoEn: now - 1000 * 60 * 35,
      actualizadoEn: now - 1000 * 60 * 35,
    },
    {
      id: 'demo-sol-2',
      tipo: 'charla',
      milicianoUid: 'demo-miliciano-2',
      milicianoEmail: 'sofia@pbc2027.demo',
      nombre: 'Sofía Morales',
      rucaCiudad: 'Ruca Córdoba',
      whatsapp: '5493516223344',
      preferenciaStaffId: 'catherina-leonor-aguilar',
      preferenciaStaffNombre: 'Catherina Leonor Aguilar',
      mensajeOpcional: 'Quería charlar un rato sobre discernimiento vocacional.',
      estado: 'pendiente',
      asignadoA: null,
      agenda: null,
      creadoEn: now - 1000 * 60 * 20,
      actualizadoEn: now - 1000 * 60 * 20,
    },
    {
      id: 'demo-sol-3',
      tipo: 'confesion',
      milicianoUid: 'demo-miliciano-3',
      milicianoEmail: 'lucas@pbc2027.demo',
      nombre: 'Lucas Fernández',
      rucaCiudad: 'Ruca Mendoza',
      whatsapp: '5492615889900',
      preferenciaStaffId: null,
      preferenciaStaffNombre: 'Quien esté disponible',
      mensajeOpcional: '',
      estado: 'agendada',
      asignadoA: {
        uid: 'demo-staff-pbro-federico-rossini',
        nombre: 'Pbro. Federico Rossini',
      },
      agenda: {
        dia: '2027-01-16',
        hora: '18:30',
        lugar: 'Capilla',
      },
      creadoEn: now - 1000 * 60 * 90,
      actualizadoEn: now - 1000 * 60 * 15,
    },
    {
      id: 'demo-sol-4',
      tipo: 'charla',
      milicianoUid: 'demo-miliciano-4',
      milicianoEmail: 'martina@pbc2027.demo',
      nombre: 'Martina Sosa',
      rucaCiudad: 'Ruca Buenos Aires',
      whatsapp: '5491154433221',
      preferenciaStaffId: null,
      preferenciaStaffNombre: 'Quien esté disponible',
      mensajeOpcional: 'Antes de la peña o mañana a la mañana.',
      estado: 'pendiente',
      asignadoA: null,
      agenda: null,
      creadoEn: now - 1000 * 60 * 12,
      actualizadoEn: now - 1000 * 60 * 12,
    },
  ];
}

function getDemoStaff(): StaffProfile[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_STAFF);
    if (raw) {
      const parsed = JSON.parse(raw) as StaffProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  const initial: StaffProfile[] = [
    ...EQUIPO_OFICIAL_PBC,
    {
      id: 'admin-pbc',
      nombre: 'Coordinación PBC 2027',
      email: 'admin@pbc2027.demo',
      rol: 'admin',
      activo: true,
    },
  ];
  localStorage.setItem(DEMO_STORAGE_STAFF, JSON.stringify(initial));
  return initial;
}

function saveDemoStaff(list: StaffProfile[]) {
  localStorage.setItem(DEMO_STORAGE_STAFF, JSON.stringify(list));
  emitDemoChange();
}

function getDemoSolicitudes(): Solicitud[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_SOLICITUDES);
    if (raw) {
      const parsed = JSON.parse(raw) as Solicitud[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  const seeded = seedDemoSolicitudes();
  localStorage.setItem(DEMO_STORAGE_SOLICITUDES, JSON.stringify(seeded));
  return seeded;
}

function saveDemoSolicitudes(list: Solicitud[]) {
  localStorage.setItem(DEMO_STORAGE_SOLICITUDES, JSON.stringify(list));
  emitDemoChange();
}

function getDemoUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_USER);
    if (!raw) return null;
    return JSON.parse(raw) as AppUser;
  } catch {
    return null;
  }
}

function setDemoUser(user: AppUser | null) {
  if (user) {
    localStorage.setItem(DEMO_STORAGE_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(DEMO_STORAGE_USER);
  }
  emitDemoChange();
}

// ---------------------------------------------------------------------------
// API Pública Unificada (Firebase Real ↔ Modo Demo)
// ---------------------------------------------------------------------------

async function resolveFirebaseUser(fbUser: FirebaseUser): Promise<AppUser> {
  const email = (fbUser.email || '').toLowerCase();
  let rol: RolUsuario = 'miliciano';
  let displayName = fbUser.displayName || email.split('@')[0] || 'Miliciano';
  let staffProfileId: string | undefined;

  if (db && email) {
    try {
      const snap = await getDoc(doc(db, 'staff_roles', email));
      if (snap.exists()) {
        const data = snap.data() as Partial<StaffProfile>;
        if (data.activo && data.rol) {
          rol = data.rol;
          if (data.nombre) displayName = data.nombre;
          staffProfileId = data.id || email;
        }
      }
    } catch {
      // Si el usuario no está en staff_roles, las reglas de Firestore niegan lectura -> es miliciano.
    }
  }

  return {
    uid: fbUser.uid,
    email,
    displayName,
    photoURL: fbUser.photoURL,
    rol,
    staffProfileId,
  };
}

export function subscribeAuth(callback: (user: AppUser | null) => void): Unsubscribe {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        callback(null);
        return;
      }
      const resolved = await resolveFirebaseUser(fbUser);
      callback(resolved);
    });
  }

  callback(getDemoUser());
  return subscribeDemo(() => {
    callback(getDemoUser());
  });
}

export async function loginWithGoogle(): Promise<void> {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error('Firebase no está configurado. Usá los accesos de Modo Demo.');
  }
  await signInWithPopup(auth, googleProvider);
}

export async function loginWithEmail(email: string, password: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase no está configurado. Usá los accesos de Modo Demo.');
  }
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(
  nombre: string,
  email: string,
  password: string
): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase no está configurado. Usá los accesos de Modo Demo.');
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (nombre.trim()) {
    await updateProfile(cred.user, { displayName: nombre.trim() });
  }
}

export function loginDemoAs(preset: 'miliciano' | 'consagrado' | 'acompanante' | 'admin'): void {
  const presets: Record<typeof preset, AppUser> = {
    miliciano: {
      uid: 'demo-miliciano-1',
      email: 'miliciano@pbc2027.demo',
      displayName: 'Tomás García',
      rol: 'miliciano',
    },
    consagrado: {
      uid: 'demo-staff-pbro-federico-rossini',
      email: 'federico.rossini@pbc2027.demo',
      displayName: 'Pbro. Federico Rossini',
      rol: 'consagrado',
      staffProfileId: 'pbro-federico-rossini',
    },
    acompanante: {
      uid: 'demo-staff-catherina-leonor-aguilar',
      email: 'leonor.aguilar@pbc2027.demo',
      displayName: 'Catherina Leonor Aguilar',
      rol: 'acompanante',
      staffProfileId: 'catherina-leonor-aguilar',
    },
    admin: {
      uid: 'demo-staff-admin-pbc',
      email: 'admin@pbc2027.demo',
      displayName: 'Coordinación PBC 2027',
      rol: 'admin',
      staffProfileId: 'admin-pbc',
    },
  };
  setDemoUser(presets[preset]);
}

export async function logout(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await firebaseSignOut(auth);
    return;
  }
  setDemoUser(null);
}

// ---------------------------------------------------------------------------
// Equipo público (para el selector del Paso 2 del Typeform)
// ---------------------------------------------------------------------------

export function subscribeEquipoPublico(
  callback: (members: EquipoPublicoMember[]) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'equipo_publico'));
    return onSnapshot(q, (snap) => {
      if (snap.empty) {
        // Fallback inmediato a la nómina oficial PBC mientras el admin aún no la carga en Firestore
        callback(
          EQUIPO_OFICIAL_PBC.map((m) => ({
            id: m.id,
            nombre: m.nombre,
            rol: m.rol === 'consagrado' ? 'consagrado' : 'acompanante',
            subtitulo: m.subtitulo,
            activo: m.activo,
          }))
        );
        return;
      }
      const list: EquipoPublicoMember[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<EquipoPublicoMember, 'id'>) }))
        .filter((m) => m.activo);
      callback(list);
    });
  }

  const push = () => {
    const staff = getDemoStaff().filter(
      (s) => s.activo && (s.rol === 'consagrado' || s.rol === 'acompanante')
    );
    callback(
      staff.map((s) => ({
        id: s.id,
        nombre: s.nombre,
        rol: s.rol === 'consagrado' ? 'consagrado' : 'acompanante',
        subtitulo: s.subtitulo,
        activo: s.activo,
      }))
    );
  };
  push();
  return subscribeDemo(push);
}

// ---------------------------------------------------------------------------
// Solicitudes — Miliciano
// ---------------------------------------------------------------------------

export function subscribeMisSolicitudes(
  uid: string,
  callback: (items: Solicitud[]) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'solicitudes'),
      where('milicianoUid', '==', uid),
      orderBy('creadoEn', 'desc')
    );
    return onSnapshot(q, (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Solicitud, 'id'>),
      }));
      callback(items);
    });
  }

  const push = () => {
    const items = getDemoSolicitudes()
      .filter((s) => s.milicianoUid === uid)
      .sort((a, b) => b.creadoEn - a.creadoEn);
    callback(items);
  };
  push();
  return subscribeDemo(push);
}

export async function crearSolicitud(
  user: AppUser,
  input: NuevaSolicitudInput
): Promise<string> {
  const now = Date.now();
  const payload: Omit<Solicitud, 'id'> = {
    tipo: input.tipo,
    milicianoUid: user.uid,
    milicianoEmail: user.email,
    nombre: input.nombre.trim(),
    rucaCiudad: input.rucaCiudad.trim(),
    whatsapp: normalizarWhatsapp(input.whatsapp),
    preferenciaStaffId: input.preferenciaStaffId,
    preferenciaStaffNombre: input.preferenciaStaffNombre || 'Quien esté disponible',
    mensajeOpcional: input.mensajeOpcional.trim(),
    estado: 'pendiente',
    asignadoA: null,
    agenda: null,
    creadoEn: now,
    actualizadoEn: now,
  };

  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, 'solicitudes'), payload);
    return ref.id;
  }

  const id = `demo-sol-${now}`;
  const list = getDemoSolicitudes();
  saveDemoSolicitudes([{ id, ...payload }, ...list]);
  return id;
}

export async function cancelarMiSolicitud(solicitudId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'solicitudes', solicitudId), {
      estado: 'cancelada' as EstadoSolicitud,
      actualizadoEn: Date.now(),
    });
    return;
  }

  const list = getDemoSolicitudes().map((s) =>
    s.id === solicitudId
      ? { ...s, estado: 'cancelada' as EstadoSolicitud, actualizadoEn: Date.now() }
      : s
  );
  saveDemoSolicitudes(list);
}

// ---------------------------------------------------------------------------
// Solicitudes — Consagrados / Acompañantes / Admin
// ---------------------------------------------------------------------------

export function subscribeSolicitudesStaff(
  rol: RolUsuario,
  callback: (items: Solicitud[]) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const baseRef = collection(db, 'solicitudes');
    const q =
      rol === 'acompanante'
        ? query(baseRef, where('tipo', '==', 'charla'), orderBy('creadoEn', 'asc'))
        : query(baseRef, orderBy('creadoEn', 'asc'));

    return onSnapshot(q, (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Solicitud, 'id'>),
      }));
      callback(items);
    });
  }

  const push = () => {
    const all = getDemoSolicitudes().sort((a, b) => a.creadoEn - b.creadoEn);
    const filtered = rol === 'acompanante' ? all.filter((s) => s.tipo === 'charla') : all;
    callback(filtered);
  };
  push();
  return subscribeDemo(push);
}

export async function tomarSolicitud(solicitudId: string, staffUser: AppUser): Promise<void> {
  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'solicitudes', solicitudId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('La solicitud ya no existe.');
      const data = snap.data() as Solicitud;
      if (data.estado !== 'pendiente' || data.asignadoA !== null) {
        throw new Error('Otro integrante del equipo ya tomó esta solicitud.');
      }
      tx.update(ref, {
        estado: 'tomada' as EstadoSolicitud,
        asignadoA: { uid: staffUser.uid, nombre: staffUser.displayName },
        actualizadoEn: Date.now(),
      });
    });
    return;
  }

  const list = getDemoSolicitudes();
  const target = list.find((s) => s.id === solicitudId);
  if (!target || target.estado !== 'pendiente' || target.asignadoA !== null) {
    throw new Error('Otro integrante del equipo ya tomó esta solicitud.');
  }
  saveDemoSolicitudes(
    list.map((s) =>
      s.id === solicitudId
        ? {
            ...s,
            estado: 'tomada',
            asignadoA: { uid: staffUser.uid, nombre: staffUser.displayName },
            actualizadoEn: Date.now(),
          }
        : s
    )
  );
}

export async function liberarSolicitud(solicitudId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'solicitudes', solicitudId), {
      estado: 'pendiente' as EstadoSolicitud,
      asignadoA: null,
      agenda: null,
      actualizadoEn: Date.now(),
    });
    return;
  }

  saveDemoSolicitudes(
    getDemoSolicitudes().map((s) =>
      s.id === solicitudId
        ? {
            ...s,
            estado: 'pendiente',
            asignadoA: null,
            agenda: null,
            actualizadoEn: Date.now(),
          }
        : s
    )
  );
}

export async function agendarSolicitud(
  solicitudId: string,
  agenda: AgendaSlot
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'solicitudes', solicitudId), {
      estado: 'agendada' as EstadoSolicitud,
      agenda,
      actualizadoEn: Date.now(),
    });
    return;
  }

  saveDemoSolicitudes(
    getDemoSolicitudes().map((s) =>
      s.id === solicitudId
        ? { ...s, estado: 'agendada', agenda, actualizadoEn: Date.now() }
        : s
    )
  );
}

export async function cambiarEstadoSolicitud(
  solicitudId: string,
  estado: EstadoSolicitud
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'solicitudes', solicitudId), {
      estado,
      actualizadoEn: Date.now(),
    });
    return;
  }

  saveDemoSolicitudes(
    getDemoSolicitudes().map((s) =>
      s.id === solicitudId ? { ...s, estado, actualizadoEn: Date.now() } : s
    )
  );
}

// ---------------------------------------------------------------------------
// Gestión de Equipo (solo Admin)
// ---------------------------------------------------------------------------

export function subscribeStaffAdmin(callback: (staff: StaffProfile[]) => void): Unsubscribe {
  if (isFirebaseConfigured && db) {
    return onSnapshot(collection(db, 'staff_roles'), (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StaffProfile, 'id'>),
      }));
      callback(list);
    });
  }

  const push = () => callback(getDemoStaff());
  push();
  return subscribeDemo(push);
}

export async function guardarMiembroStaff(member: {
  nombre: string;
  email: string;
  rol: 'consagrado' | 'acompanante' | 'admin';
  activo: boolean;
}): Promise<void> {
  const emailNorm = member.email.trim().toLowerCase();
  const slugId = member.nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'staff_roles', emailNorm), {
      id: slugId || emailNorm,
      nombre: member.nombre.trim(),
      email: emailNorm,
      rol: member.rol,
      activo: member.activo,
    });

    if (member.rol === 'consagrado' || member.rol === 'acompanante') {
      await setDoc(doc(db, 'equipo_publico', slugId || emailNorm), {
        nombre: member.nombre.trim(),
        rol: member.rol,
        activo: member.activo,
      });
    }
    return;
  }

  const current = getDemoStaff();
  const exists = current.some((s) => s.email.toLowerCase() === emailNorm);
  const updated: StaffProfile = {
    id: slugId || emailNorm,
    nombre: member.nombre.trim(),
    email: emailNorm,
    rol: member.rol,
    activo: member.activo,
  };
  saveDemoStaff(
    exists
      ? current.map((s) => (s.email.toLowerCase() === emailNorm ? updated : s))
      : [...current, updated]
  );
}

export async function eliminarMiembroStaff(member: StaffProfile): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'staff_roles', member.email.toLowerCase()));
    await deleteDoc(doc(db, 'equipo_publico', member.id)).catch(() => {});
    return;
  }
  saveDemoStaff(getDemoStaff().filter((s) => s.email.toLowerCase() !== member.email.toLowerCase()));
}

export async function cargarNominaOficialEnFirestore(): Promise<void> {
  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const m of EQUIPO_OFICIAL_PBC) {
      batch.set(doc(db, 'staff_roles', m.email.toLowerCase()), m, { merge: true });
      batch.set(
        doc(db, 'equipo_publico', m.id),
        { nombre: m.nombre, rol: m.rol, subtitulo: m.subtitulo || 'Consagrado', activo: m.activo },
        { merge: true }
      );
    }
    await batch.commit();
    return;
  }
  // En modo demo ya está cargada, pero restauramos si hace falta
  const existing = getDemoStaff();
  const emails = new Set(existing.map((e) => e.email.toLowerCase()));
  const merged = [
    ...existing,
    ...EQUIPO_OFICIAL_PBC.filter((m) => !emails.has(m.email.toLowerCase())),
  ];
  saveDemoStaff(merged);
}
