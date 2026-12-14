// ===== ЛР 8: точка входа backend — читает настройки и запускает API =====

import { createApp } from './app.js'
import { loadConfig } from './config.js'

// ЛР 8: подхватываем backend/.env
try {
  process.loadEnvFile()
} catch {
  // .env нет — переменные могут быть заданы в окружении запуска
}

// ЛР 9: настройки проверяются при старте; без SUPABASE_URL и ключа сервер не запускается
let config
try {
  config = loadConfig(process.env)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}

// ЛР 8: порт и адрес frontend из окружения, чтобы не зашивать их в код
createApp(config).listen(config.port, () => {
  console.log(`API: http://localhost:${config.port}`)
})
