import { spawn, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { projectRoot, runDoctor, loadProjectEnvironment } from './doctor.mjs'

const args = process.argv.slice(2)
const interfaceOnly = args.includes('--interface-only')
const noOpen = args.includes('--no-open')
let running
let stopping = false

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true
    running?.kill(signal)
  })
}

async function command(executable, commandArgs) {
  await new Promise((resolve, reject) => {
    running = spawn(executable, commandArgs, {
      cwd: projectRoot,
      stdio: 'inherit',
      shell: process.platform === 'win32' && executable.endsWith('.cmd'),
      env: {
        ...process.env,
        NEXT_TELEMETRY_DISABLED: '1',
        npm_config_cache: path.join(tmpdir(), 'olivoscan-npm-cache'),
      },
    })
    running.on('error', () => reject(new Error('No se pudo ejecutar ' + executable + '.')))
    running.on('exit', (code) =>
      code === 0
        ? resolve()
        : reject(new Error('El comando no terminó correctamente: ' + executable)),
    )
  })
}

async function availablePort(port) {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
  })
}

function requestedPort() {
  const flag = args.indexOf('--port')
  const raw = flag >= 0 ? args[flag + 1] : process.env.PORT
  if (flag >= 0 && raw === undefined) throw new Error('Indique el número después de --port.')
  if (raw === undefined) return null
  if (!/^\d+$/.test(raw) || Number(raw) < 1024 || Number(raw) > 65535) {
    throw new Error('El puerto debe ser un número entre 1024 y 65535.')
  }
  return Number(raw)
}

async function start() {
  const [major, minor] = process.versions.node.split('.').map(Number)
  if (major < 22 || (major === 22 && minor < 12)) {
    throw new Error('OlivoScan necesita Node.js 22.12 o superior. Se recomienda Node.js 24.')
  }
  try {
    const branch = execFileSync('git', ['branch', '--show-current'], {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    console.log('Rama de OlivoScan: ' + branch)
  } catch {
    console.log('Ejecutando la copia local de OlivoScan.')
  }
  const require = createRequire(import.meta.url)
  const lock = JSON.parse(await readFile(path.join(projectRoot, 'package-lock.json'), 'utf8'))
  let install = false
  try {
    const rootPackage = lock.packages['']
    const dependencies = { ...rootPackage.dependencies, ...rootPackage.devDependencies }
    for (const name of Object.keys(dependencies)) {
      const installed = JSON.parse(
        await readFile(path.join(projectRoot, 'node_modules', name, 'package.json'), 'utf8'),
      )
      if (installed.version !== lock.packages['node_modules/' + name].version) {
        install = true
        break
      }
    }
  } catch {
    install = true
  }
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  if (install) {
    console.log('Instalando las dependencias del proyecto…')
    await command(npm, ['ci', '--no-fund', '--no-audit'])
  }
  if (stopping) return
  if (interfaceOnly) {
    loadProjectEnvironment(false)
    console.log(
      'Modo interfaz: no verifica los servicios reales. No habilita diagnósticos ni datos simulados.',
    )
  } else if (!(await runDoctor())) {
    throw new Error(
      'Complete la configuración y vuelva a ejecutar npm run launch. No se aplicaron migraciones ni se crearon cuentas.',
    )
  }
  const requested = requestedPort()
  let port = requested || 3000
  if (requested && !(await availablePort(port)))
    throw new Error('El puerto solicitado ya está ocupado.')
  if (!requested) {
    while (port <= 3010 && !(await availablePort(port))) port++
    if (port > 3010) throw new Error('No hay un puerto disponible entre 3000 y 3010.')
  }
  console.log('Compilando la versión actual para evitar ejecutar una compilación anterior…')
  await command(npm, ['run', 'build'])
  if (stopping) return
  const next = require.resolve('next/dist/bin/next')
  running = spawn(
    process.execPath,
    [next, 'start', '--hostname', '127.0.0.1', '--port', String(port)],
    {
      cwd: projectRoot,
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' },
    },
  )
  const server = running
  let exited = false
  const completion = new Promise((resolve, reject) => {
    server.once('error', () => reject(new Error('No se pudo iniciar Next.js.')))
    server.once('exit', (code) => {
      exited = true
      if (stopping || code === 0) resolve()
      else reject(new Error('El servidor se cerró con un error.'))
    })
  })
  // Attach a handler while the readiness loop runs to avoid an unhandled rejection.
  completion.catch(() => {})
  const url = 'http://127.0.0.1:' + port
  let ready = false
  for (let attempt = 0; attempt < 30 && !exited && !stopping; attempt++) {
    try {
      const response = await fetch('http://127.0.0.1:' + port, {
        signal: AbortSignal.timeout(2000),
      })
      await response.body?.cancel()
      if (response.ok) {
        ready = true
        break
      }
    } catch {
      /* The server may still be starting. */
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  if (!ready && !stopping) {
    server.kill('SIGTERM')
    await completion.catch(() => {})
    throw new Error('No se pudo verificar la página de inicio del servidor.')
  }
  if (ready) {
    console.log('\nOlivoScan listo: ' + url)
    console.log('Mantenga esta terminal abierta. Para detener: Ctrl+C.')
    if (!noOpen) {
      const opener =
        process.platform === 'darwin'
          ? 'open'
          : process.platform === 'win32'
            ? 'explorer.exe'
            : 'xdg-open'
      const browser = spawn(opener, [url], { stdio: 'ignore' })
      browser.on('error', () => console.log('Abra manualmente ' + url))
      browser.unref()
    }
  }
  await completion
}

start().catch((error) => {
  if (!stopping) console.error('\n' + error.message)
  process.exitCode = stopping ? 130 : 1
})
