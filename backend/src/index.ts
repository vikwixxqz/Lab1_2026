// ===== ЛР 8: точка входа backend — читает настройки и запускает API =====

import { createApp } from './app.js'

// ЛР 8: подхватываем backend/.env, если он есть (необязателен — есть значения по умолчанию)
try {
  process.loadEnvFile()
} catch {
  // .env нет — используем значения по умолчанию
}

// ЛР 8: порт и адрес frontend из окружения, чтобы не зашивать их в код
const port = Number(process.env.PORT ?? 3000)
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

createApp(frontendOrigin).listen(port, () => {
  console.log(`API: http://localhost:${port}`)
})
