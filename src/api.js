export async function api(path, method = 'GET', body) {
  const isForm = body instanceof FormData
  const response = await fetch('/api/' + path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined || isForm ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })
  if (response.status === 401 && !path.startsWith('auth/login')) {
    window.location.replace('/login?expired')
    throw new Error('Please log in again.')
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new Error(problem?.detail || 'Could not complete the request. Check the connection and try again.')
  }
  if (response.status === 204 || !response.headers.get('content-type')?.includes('json')) return null
  return response.json()
}
