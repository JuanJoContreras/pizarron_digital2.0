# Pizarrón Multiempresa v2 — con Supabase

Pizarrón colaborativo multiusuario, datos sincronizados en tiempo real entre dispositivos, login con email/password, roles admin/usuario, asignación de tareas entre usuarios.

## Stack
- Vite + React 18 + Tailwind + Framer Motion
- Supabase (Postgres + Auth + Realtime)

---

## Setup completo en 10 minutos

### Paso 1 — Crear proyecto Supabase (3 min)

1. Ve a [supabase.com](https://supabase.com) → **Start your project** → regístrate con GitHub o email.
2. **New project**:
   - Name: `pizarron`
   - Database password: **guárdala bien, la necesitarás luego**
   - Region: South America (São Paulo) — lo más cercano a Chile
   - Plan: Free
3. Espera ~2 minutos a que aprovisione.

### Paso 2 — Crear tablas (1 min)

1. En el panel izquierdo: **SQL Editor**.
2. Clic en **+ New query**.
3. Abre el archivo `supabase-setup.sql` (incluido aquí), copia todo su contenido, pégalo en el editor.
4. Clic en **Run** (abajo a la derecha). Debe decir "Success".

### Paso 3 — Obtener credenciales (30 seg)

1. En Supabase: **Project Settings** (ícono engranaje abajo a la izquierda) → **API**.
2. Copia estos dos valores:
   - **Project URL** → será tu `VITE_SUPABASE_URL`
   - **anon public** (la primera key, NO la service_role) → será tu `VITE_SUPABASE_ANON_KEY`

### Paso 4 — Configurar email (opcional, 1 min)

Por defecto Supabase requiere confirmar el email. Para simplificar pruebas:
1. **Authentication** → **Providers** → **Email**
2. Desactiva **Confirm email** → **Save**

Para producción déjalo activado.

### Paso 5 — Deploy a Vercel (3 min) **[recomendado]**

1. Sube esta carpeta a un repo de GitHub.
2. En [vercel.com](https://vercel.com) → **Add New Project** → importa el repo.
3. En **Environment Variables** agrega:
   - `VITE_SUPABASE_URL` = (tu URL)
   - `VITE_SUPABASE_ANON_KEY` = (tu anon key)
4. **Deploy**. URL final: `https://tu-proyecto.vercel.app`

### Paso 5 alternativo — Deploy a GitHub Pages

1. Sube el repo a GitHub.
2. **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. **Settings → Pages → Source: GitHub Actions**.
4. Push a `main`. URL final: `https://TU-USUARIO.github.io/NOMBRE-REPO/`

### Paso 6 — Crear primer usuario admin (2 min)

1. Abre la URL desplegada.
2. Clic en **¿No tienes cuenta? Crear una** → registra el primer usuario (será tu cuenta admin).
3. Vuelve a Supabase → **SQL Editor** → New query → ejecuta:
   ```sql
   update public.profiles set role = 'admin'
   where email = 'tucorreo@ejemplo.com';
   ```
4. Cierra sesión y vuelve a entrar. Verás el ícono de escudo verde junto al título y podrás editar empresas.

### Paso 7 — Crear los otros 2 usuarios

Cada uno se registra desde la URL del sitio con su propio email/password. Como admin verás todas sus tareas; ellos solo verán las suyas y las que se les asignen.

---

## Desarrollo local

```bash
cp .env.example .env
# Edita .env con tus credenciales
npm install
npm run dev
```

---

## Características

- **Login real** con email/password (Supabase Auth).
- **Roles**:
  - **Admin**: ve todas las tareas, gestiona empresas/áreas, filtra por usuario asignado.
  - **Usuario**: ve solo tareas creadas por él o asignadas a él.
- **Asignación**: cualquier usuario puede crear una tarea y asignarla a otro.
- **Sincronización en tiempo real** entre todos los dispositivos (Supabase Realtime).
- **Mismas vistas** que la versión anterior: Kanban, por empresa, lista.
- **Recordatorio por email** vía botón (`mailto:`).
- **6 empresas/áreas** editables por el admin.

## Notas de seguridad

Las políticas RLS (Row Level Security) están configuradas en el SQL: aunque alguien obtenga la `anon key` (que es pública por diseño), solo puede ver/editar lo que las políticas permitan según su sesión.

## Migrar datos desde la versión local

Si tenías datos en la versión anterior (localStorage), por ahora se migran manualmente. Si lo necesitas, avísame y agrego un import desde JSON.
