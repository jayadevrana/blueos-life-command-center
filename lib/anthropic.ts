import { request } from 'node:https';
import { getResolvedSecrets } from './settings';

type Msg = { role: 'user' | 'assistant'; content: string };

function postJson(host: string, path: string, headers: Record<string, string>, body: Buffer): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host,
        port: 443,
        method: 'POST',
        path,
        headers: { ...headers, 'content-length': String(body.length) },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({ status: res.statusCode || 0, text: Buffer.concat(chunks).toString('utf8') });
        });
      },
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

export async function complete(messages: Msg[], system?: string, maxTokens = 1024) {
  const { apiKey, model } = await getResolvedSecrets();
  if (!apiKey) {
    return { ok: false, text: 'No Anthropic API key configured. Open Settings to add one.', model } as const;
  }
  try {
    const body: any = { model, max_tokens: maxTokens, messages };
    if (system) body.system = system;
    const payload = Buffer.from(JSON.stringify(body), 'utf8');
    const { status, text } = await postJson('api.anthropic.com', '/v1/messages', {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json; charset=utf-8',
    }, payload);
    if (status < 200 || status >= 300) {
      return { ok: false, text: `Anthropic HTTP ${status}: ${text.slice(0, 400)}`, model } as const;
    }
    const data = JSON.parse(text);
    const out = (data?.content || []).map((c: any) => (c?.type === 'text' ? c.text : '')).join('\n').trim();
    return { ok: true, text: out, model } as const;
  } catch (e: any) {
    return { ok: false, text: `Anthropic error: ${e?.message || e}`, model } as const;
  }
}
