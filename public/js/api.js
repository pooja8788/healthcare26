/**
 * 👉 SECURITY FIX: Always send credentials so httpOnly JWT cookie is included.
 * 👉 SECURITY FIX: JSON only — never eval HTML responses as scripts.
 */
async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: 'Invalid server response' };
  }

  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed');
    err.status = res.status;
    err.details = data?.details;
    throw err;
  }
  return data;
}
