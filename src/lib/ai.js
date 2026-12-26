// One function, two ways to reach Claude:
// 1. Opened as a Claude artifact: the page asks Claude directly.
// 2. Run locally with a key in .env: the request goes through server/claude-proxy.js.
export async function askAI(prompt) {
  if (window.claude?.use) {
    const sample = await window.claude.use('sample');
    if (!sample) throw new Error('unavailable');
    return (await sample(prompt)).text;
  }
  const res = await fetch('./api/claude', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) });
  if (res.status === 503 || res.status === 404 || res.status === 405) throw new Error('unavailable');
  if (!res.ok) throw new Error('failed');
  return (await res.json()).text;
}
