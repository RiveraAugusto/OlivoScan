import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const server = spawn(
  process.execPath,
  [require.resolve('next/dist/bin/next'), 'dev', '--webpack', ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    env: { ...process.env, WATCHPACK_POLLING: 'true' },
  },
)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal))
server.on('error', () => {
  console.error('No se pudo iniciar Next.js. Ejecute npm ci.')
  process.exitCode = 1
})
server.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1)
})
