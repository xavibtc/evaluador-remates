import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";

export const MODEL = "claude-opus-5-5";
// Precios USD por millón de tokens (Opus 5.5) y por búsqueda web. Revisar si cambian.
const PRICE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, search: 0.01 };

export type Doc = { name: string; mediaType: string; data: string }; // data en base64
export type Uso = { input: number; output: number; cacheRead: number; cacheWrite: number; searches: number; usd: number };

const client = new Anthropic(); // usa ANTHROPIC_API_KEY del entorno

export function prompt(name: string) {
  return fs.readFileSync(path.join(process.cwd(), "prompts", `${name}.md`), "utf-8");
}

export function docBlocks(docs: Doc[], cacheLast = true): Anthropic.ContentBlockParam[] {
  const blocks: Anthropic.ContentBlockParam[] = [];
  docs.forEach((d, i) => {
    blocks.push({ type: "text", text: `Documento ${i + 1}: ${d.name}` });
    if (d.mediaType === "application/pdf") {
      blocks.push({ type: "document", title: d.name, source: { type: "base64", media_type: "application/pdf", data: d.data } });
    } else if (d.mediaType.startsWith("image/")) {
      blocks.push({ type: "image", source: { type: "base64", media_type: d.mediaType as "image/png", data: d.data } });
    } else {
      blocks.push({ type: "document", title: d.name,
        source: { type: "text", media_type: "text/plain", data: Buffer.from(d.data, "base64").toString("utf-8") } });
    }
  });
  if (cacheLast && blocks.length) {
    const last = blocks[blocks.length - 1] as { cache_control?: { type: "ephemeral" } };
    last.cache_control = { type: "ephemeral" };
  }
  return blocks;
}

export async function ejecutar(opts: {
  system: string;
  content: Anthropic.ContentBlockParam[];
  buscar?: number;          // máximo de búsquedas web (0 = sin búsqueda)
  leerWeb?: number;         // máximo de páginas leídas (verificador)
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<{ texto: string; uso: Uso }> {
  const tools: Anthropic.ToolUnion[] = [];
  if (opts.buscar) tools.push({ type: "web_search_20260318", name: "web_search", max_uses: opts.buscar });
  if (opts.leerWeb) tools.push({ type: "web_fetch_20260318", name: "web_fetch", max_uses: opts.leerWeb });
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: opts.content }];
  const uso: Uso = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, searches: 0, usd: 0 };
  let texto = "";
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 32000,
      system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
      messages,
      ...(tools.length ? { tools } : {}),
      output_config: { effort: opts.effort ?? "medium" },
    });
    const msg = await stream.finalMessage();
    const u = msg.usage;
    uso.input += u.input_tokens; uso.output += u.output_tokens;
    uso.cacheRead += u.cache_read_input_tokens ?? 0; uso.cacheWrite += u.cache_creation_input_tokens ?? 0;
    uso.searches += u.server_tool_use?.web_search_requests ?? 0;
    texto += msg.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map(b => b.text).join("");
    if (msg.stop_reason === "refusal") throw new Error("El modelo se negó a responder este paso.");
    if (msg.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: msg.content }); continue; }
    if (msg.stop_reason === "max_tokens") texto += "\n\n[AVISO: la respuesta se cortó por longitud]";
    break;
  }
  uso.usd = Math.round(((uso.input * PRICE.input + uso.output * PRICE.output + uso.cacheRead * PRICE.cacheRead
    + uso.cacheWrite * PRICE.cacheWrite) / 1e6 + uso.searches * PRICE.search) * 1000) / 1000;
  return { texto, uso };
}

// Saca el último bloque ```json ... ``` del texto.
export function extraerJson<T = unknown>(texto: string): { json: T | null; markdown: string } {
  const re = /```json\s*([\s\S]*?)```/g;
  let m: RegExpExecArray | null, last: RegExpExecArray | null = null;
  while ((m = re.exec(texto))) last = m;
  if (!last) return { json: null, markdown: texto };
  try {
    return { json: JSON.parse(last[1]) as T, markdown: (texto.slice(0, last.index) + texto.slice(last.index + last[0].length)).trim() };
  } catch {
    return { json: null, markdown: texto };
  }
}
