// Minimal HTTP helper with timeout and retry
export async function httpFetch(url, { method = 'GET', headers, body, timeoutMs = 6000, retries = 2, backoffMs = 400 } = {}) {
  let attempt = 0;
  // Serialize body if object
  const initBase = { method, headers: headers || {} };
  const finalInit = () => {
    const init = { ...initBase };
    if (body !== undefined) {
      init.body = typeof body === 'string' ? body : JSON.stringify(body);
      if (!init.headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
    }
    return init;
  };

  while (true) {
    attempt += 1;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...finalInit(), signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) {
        // Retry 5xx only
        if (res.status >= 500 && attempt <= (retries + 1)) {
          await new Promise(r => setTimeout(r, backoffMs * attempt));
          continue;
        }
      }
      return res;
    } catch (e) {
      clearTimeout(t);
      if (attempt <= (retries + 1)) {
        await new Promise(r => setTimeout(r, backoffMs * attempt));
        continue;
      }
      throw e;
    }
  }
}
