# Guía de Conexión a Firebase — Módulo de Confesiones y Charlas (PBC 2027)

La aplicación ya está 100% lista. Mientras no cargues tus claves de Firebase, funciona automáticamente en **Modo Demo local** para que puedas probar los 4 roles (Miliciano, Consagrado, Acompañante y Admin). Apenas agregues tus variables de entorno, se conecta automáticamente a **Firebase Auth + Cloud Firestore** en tiempo real.

---

## Paso 1: Crear el proyecto en Firebase Console

1. Entrá a [console.firebase.google.com](https://console.firebase.google.com/) y hacé clic en **Agregar proyecto** (ej. `pbc-2027-acompanamiento`).
2. En el menú izquierdo, abrí **Compilación → Authentication → Comenzar**:
   * Activá el proveedor **Google** (recomendado: login en 1 toque desde el celular).
   * Activá el proveedor **Correo electrónico y contraseña** (por si alguien prefiere clave manual).
   * En **Configuración → Dominios autorizados**, agregá tu dominio de Vercel (ej. `tu-web.vercel.app` o tu dominio personalizado).
3. En el menú izquierdo, abrí **Compilación → Firestore Database → Crear base de datos**:
   * Elegí **Modo de producción** y la región `southamerica-east1` (São Paulo, la más cercana a Argentina).

---

## Paso 2: Cargar las Reglas de Seguridad e Índices

1. Dentro de **Firestore Database → Reglas**, pegá el contenido completo de `firebase/firestore.rules` y hacé clic en **Publicar**.
2. *(Opcional con Firebase CLI)* Si usás `firebase-tools`, podés desplegar reglas e índices directo con:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```

---

## Paso 3: Dar de alta tu cuenta Admin inicial

Para que puedas administrar el equipo desde la pestaña **Equipo** de la propia app:

1. En **Firestore Database → Datos**, creá la colección `staff_roles`.
2. Creá un documento cuyo **ID del documento sea tu email en minúsculas** (ej. `tuemail@gmail.com`) con estos campos:
   * `email` (string): `tuemail@gmail.com`
   * `nombre` (string): `Tu Nombre`
   * `rol` (string): `admin`
   * `activo` (boolean): `true`
3. Listo: cuando inicies sesión con ese email en la web, vas a ver la pestaña **Equipo** donde podés cargar con 1 botón la nómina oficial de los **5 sacerdotes** y los **4 acompañantes** (y actualizar sus emails reales cuando los tengas).

### Nómina oficial precargada en la app
* **Consagrados (Confesiones + Charlas Personales):**
  * Pbro. Federico Rossini
  * Pbro. Tomás Larrosa
  * Pbro. Daniel Torres Cox
  * Pbro. Sebastian Vega Bulacio
  * Pbro. Matías Poccioni
* **Acompañantes adicionales (Charlas Personales):**
  * Catherina Leonor Aguilar
  * Catherina Montserrat Vargas
  * Catherina Daniza Vicens
  * Pablo Gaete

---

## Paso 4: Conectar la Web (Local y Vercel)

1. En Firebase Console → **Configuración del proyecto (ícono engranaje) → Tus apps → Web (`</>`)**, registrá una app web y copiá los 6 valores del `firebaseConfig`.
2. **En tu PC local:** copiá `.env.example` como `.env.local` y pegá los 6 valores:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
3. **En Vercel (tu web ya hosteada):** andá a **Settings → Environment Variables**, cargá esas mismas 6 variables y hacé un **Redeploy**.

¡Listo! Desde ese momento el módulo cambia automáticamente de Modo Demo a Firebase en vivo.
