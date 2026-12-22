import { execSync } from 'node:child_process'

/** Runs once before the tests: the Python packages, and one build of the frontend. */
export default function setup() {
  execSync('uv sync --quiet', { stdio: 'inherit' })
  execSync('npm run build --workspace frontend -- --logLevel error', { stdio: 'inherit' })
}
