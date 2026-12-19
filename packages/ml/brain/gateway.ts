/** Vercel AI Gateway (compatible OpenAI) — SERVEUR UNIQUEMENT. La clé ne sort jamais d'ici. */
const BASE = "https://ai-gateway.vercel.sh/v1";

function key() {
  const k = process.env.AI_GATEWAY_API_KEY;
  if (!k) throw new Error("AI_GATEWAY_API_KEY manquant");
  return k;
}

export const EMBEDDING_MODEL = () => process.env.BRAIN_EMBEDDING_MODEL ?? "openai/text-embedding-3-small";
export const LLM_MODEL = () => process.env.BRAIN_LLM_MODEL ?? "alibaba/qwen4-35b-a3b";

export async function embed(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const r = await fetch(`${BASE}/embeddings`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "content-type": "application/json" },
    body: JSON.stringify({ model: EMBEDDING_MODEL(), input: texts.map((t) => t.slice(0, 8000)) }),
  });
  if (!r.ok) throw new Error(`embeddings HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { data: { index: number; embedding: number[] }[] };
  return j.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function chat(messages: ChatMessage[], maxTokens = 600): Promise<string> {
  const r = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "content-type": "application/json" },
    body: JSON.stringify({ model: LLM_MODEL(), messages, temperature: 0, max_tokens: maxTokens, reasoning: { effort: "low" } }),
  });
  if (!r.ok) throw new Error(`chat HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { choices: { message: { content: string | null } }[] };
  return (j.choices?.[0]?.message?.content ?? "").trim();
}
