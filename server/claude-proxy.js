// Lets the browser ask Claude without ever seeing the API key. Runs inside `npm run dev` and `npm run preview`.
export async function askClaude(prompt, { key, model = 'claude-sonnet-5-6', url = 'https://api.anthropic.com/v1/messages' }) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!res.ok) throw new Error(`Claude API answered ${res.status}`);
  const data = await res.json();
  return data.content.filter((c) => c.type === 'text').map((c) => c.text).join('');
}

export function claudeProxy(options) {
  const handler = async (req, res) => {
    const send = (code, body) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(body)); };
    if (!options.key) return send(503, { error: 'No API key set' });
    if (req.method !== 'POST') return send(405, { error: 'Use POST' });
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 60000) return send(413, { error: 'Too long' }); }
      const { prompt } = JSON.parse(raw);
      if (typeof prompt !== 'string' || !prompt) return send(400, { error: 'Prompt missing' });
      send(200, { text: await askClaude(prompt, options) });
    } catch (e) { console.error(e.message); send(502, { error: 'Claude did not answer' }); }
  };
  return {
    name: 'claude-proxy',
    configureServer: (s) => { s.middlewares.use('/api/claude', handler); },
    configurePreviewServer: (s) => { s.middlewares.use('/api/claude', handler); },
  };
}
