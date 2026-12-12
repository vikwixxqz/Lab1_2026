/// <reference types="vite/client" />

// --- ЛР 5: переменные окружения Supabase ---
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  // ЛР 8: базовый адрес backend API (например http://localhost:3000)
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
