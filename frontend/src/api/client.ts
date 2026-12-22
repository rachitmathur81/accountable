/** A request that failed, with a message to show and any problems with particular fields. */
export class ApiError extends Error {
  constructor(
    message: string,
    /** The HTTP status, or 0 if the server couldn't be reached. */
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
  }
}

const UNREACHABLE = "Can't reach Accountable. Check that it's still running, then try again."

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(UNREACHABLE, 0)
  }
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // Vite's proxy answers for a backend that has stopped, without a message of ours.
    throw new ApiError(data?.message ?? UNREACHABLE, response.status, data?.errors)
  }
  return data as T
}
