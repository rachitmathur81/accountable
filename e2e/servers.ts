import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const ROOT = resolve(import.meta.dirname, '..')
// Python itself and not `uv run`, so that stopping the process stops the server.
const PYTHON = join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')

const isFree = (port: number) =>
  new Promise<boolean>((done) => {
    const server = createServer()
    server.once('error', () => done(false))
    server.listen(port, '127.0.0.1', () => server.close(() => done(true)))
  })

/** Below the range that outgoing connections use, so nothing takes the port before our server does. */
async function freePort(from: number): Promise<number> {
  for (let port = from; port < from + 25; port++) if (await isFree(port)) return port
  throw new Error(`No free port from ${from}`)
}

export async function answers(url: string, timeout = 30_000) {
  for (const start = Date.now(); Date.now() - start < timeout; ) {
    const ok = await fetch(url).then((response) => response.ok, () => false)
    if (ok) return
    await new Promise((done) => setTimeout(done, 100))
  }
  throw new Error(`Nothing answered at ${url}`)
}

/** Waits for a server we started, and fails at once if it stops instead. */
async function ready(process: ChildProcess, url: string) {
  const stopped = once(process, 'exit').then(([code]) => {
    throw new Error(`The server for ${url} stopped with code ${code}`)
  })
  stopped.catch(() => {}) // It's meant to stop later on.
  await Promise.race([answers(url), stopped])
}

async function stop(process: ChildProcess) {
  if (process.exitCode !== null || process.signalCode !== null) return
  const exited = once(process, 'exit')
  process.kill()
  await exited
}

/** A backend, a frontend and a database, for one worker's tests only. */
export class App {
  readonly url: string
  private backend!: ChildProcess
  private frontend!: ChildProcess

  private constructor(
    private readonly folder: string,
    private readonly backendPort: number,
    private readonly frontendPort: number,
  ) {
    this.url = `http://127.0.0.1:${frontendPort}`
  }

  /** `place` is different for each worker running at the same time. */
  static async start(place: number) {
    const folder = await mkdtemp(join(tmpdir(), 'accountable-e2e-'))
    const app = new App(folder, await freePort(18_000 + place * 50), await freePort(18_025 + place * 50))
    await app.startBackend()
    // Vite expects one preview for each project. Several are fine here: they only read the finished build.
    app.frontend = spawn(
      process.execPath,
      [join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(app.frontendPort), '--bypass-lock'],
      { cwd: join(ROOT, 'frontend'), env: { ...process.env, BACKEND_URL: app.backendUrl }, stdio: ['ignore', 'ignore', 'inherit'] },
    )
    await ready(app.frontend, `${app.url}/api/stages`)
    return app
  }

  private get backendUrl() {
    return `http://127.0.0.1:${this.backendPort}`
  }

  private get env() {
    return { ...process.env, DATABASE_URL: `sqlite:///${join(this.folder, 'test.db').replaceAll('\\', '/')}` }
  }

  async startBackend() {
    const args = ['-m', 'uvicorn', 'accountable.main:app', '--port', String(this.backendPort), '--log-level', 'error']
    this.backend = spawn(PYTHON, args, { cwd: ROOT, env: this.env, stdio: ['ignore', 'inherit', 'inherit'] })
    await ready(this.backend, `${this.backendUrl}/api/stages`)
  }

  stopBackend = () => stop(this.backend)

  async restart() {
    await this.stopBackend()
    await this.startBackend()
  }

  /** What `npm run seed` runs. */
  async reset() {
    await promisify(execFile)(PYTHON, ['-m', 'accountable.seed'], { cwd: ROOT, env: this.env })
  }

  async get<T>(path: string): Promise<T> {
    return (await fetch(`${this.backendUrl}/api${path}`)).json()
  }

  async post<T>(path: string, body: object): Promise<T> {
    const headers = { 'Content-Type': 'application/json' }
    const response = await fetch(`${this.backendUrl}/api${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!response.ok) throw new Error(await response.text())
    return response.json()
  }

  async close() {
    await Promise.all([this.stopBackend(), stop(this.frontend)])
    await rm(this.folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}
