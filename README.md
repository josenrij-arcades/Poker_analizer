# Poker Tracker (v0)

App básica de tracking de poker: perfil, carga de manos, historial, stats
rápidas (BB/100, resultado total), notas personales y teoría/glosario.

## 1. Crear el proyecto en Supabase

1. Entra a https://supabase.com y crea un proyecto nuevo (gratis).
2. Ve a **SQL Editor** > **New query**.
3. Copia y pega TODO el contenido de `schema.sql` (está en esta carpeta) y
   dale **Run**. Esto crea las 4 tablas (profiles, hands, notes,
   theory_articles) con seguridad por fila (RLS) y 3 artículos de teoría de
   ejemplo.
4. Ve a **Project Settings > API**. Copia:
   - `Project URL`
   - `anon public` key

## 2. Configurar el proyecto localmente

1. Asegúrate de tener Node.js instalado (v18 o más reciente).
2. En esta carpeta, corre:
   ```
   npm install
   ```
3. Copia `.env.local.example` a `.env.local`:
   ```
   cp .env.local.example .env.local
   ```
4. Abre `.env.local` y pega tu `Project URL` y `anon public key` de
   Supabase en las variables correspondientes.

## 3. Correrlo en tu máquina

```
npm run dev
```

Abre http://localhost:3000 en tu navegador.

## 4. Flujo de uso

1. Entra a "Iniciar sesión / Crear cuenta" y crea tu usuario (email +
   contraseña). Dependiendo de la configuración de tu proyecto de Supabase,
   puede pedirte confirmar el correo (puedes desactivar esa confirmación en
   Supabase > Authentication > Providers > Email, para pruebas).
2. Ve a "Perfil" y guarda tu username, bankroll y stakes que juegas.
3. Ve a "Manos" y carga una mano (puedes pegar cualquier texto de prueba
   por ahora, no hay parser automático todavía — eso es fase 2).
4. Revisa el historial y las stats rápidas que se calculan solas.
5. Ve a "Notas" y guarda alguna nota de juego.
6. Ve a "Teoría" para ver el glosario (puedes agregar más artículos desde
   el Table Editor de Supabase, tabla `theory_articles`).

## 5. Publicarlo (cuando quieras que sea público)

1. Sube este código a un repositorio de GitHub.
2. Entra a https://vercel.com, conecta tu cuenta de GitHub, importa el
   repositorio.
3. En la configuración del proyecto en Vercel, agrega las mismas dos
   variables de entorno (`NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Deploy. Vercel te da una URL pública tipo `tuapp.vercel.app`.

## Qué falta (próximas fases, no construido todavía)

- Parser automático de hand histories de GGPoker (hoy se pega texto libre)
- Rangos de apertura por posición/bb
- Sección de Mindset
- Análisis de manos con IA (API de Claude)
- GTO trainer
- Foro de discusión de manos
