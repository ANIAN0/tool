import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText } from "ai";
import { z } from "zod";

const schema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(400),
      }),
    )
    .min(1)
    .max(10),
  lyrics: z.boolean(),
});

const limit = new Map<string, { start: number; count: number }>();
function allow(id: string) {
  const now = Date.now();
  const entry = limit.get(id);
  if (entry && now - entry.start < 60000) return ++entry.count <= 12;
  if (limit.size >= 2000) limit.delete(limit.keys().next().value!);
  limit.set(id, { start: now, count: 1 });
  return true;
}

export async function POST(request: Request) {
  const baseURL = process.env.OPENAI_BASE_URL;
  const apiKey = process.env.OPENAI_API_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const authorization = request.headers.get("authorization");
  if (!apiKey || !baseURL || !url || !apikey)
    return new Response(null, { status: 503 });
  const endpoint = URL.parse(baseURL);
  if (
    !endpoint ||
    (endpoint.protocol !== "https:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname))
  )
    return new Response(null, { status: 503 });
  if (!authorization?.startsWith("Bearer "))
    return new Response(null, { status: 401 });
  if (Number(request.headers.get("content-length")) > 20000)
    return new Response(null, { status: 413 });
  const data = schema.safeParse(await request.json().catch(() => null));
  if (!data.success || data.data.messages.at(-1)?.role !== "user")
    return new Response(null, { status: 400 });
  try {
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(14500),
    ]);
    const auth = await fetch(url.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { authorization, apikey },
      cache: "no-store",
      signal,
    });
    if (!auth.ok) return new Response(null, { status: 401 });
    const { id } = await auth.json();
    if (!id || !allow(id)) return new Response(null, { status: 429 });
    const provider = createOpenAICompatible({ name: "ling", baseURL, apiKey });
    const { text } = await generateText({
      model: provider(process.env.EVE_MODEL || "longcat-default"),
      messages: data.data.messages,
      system:
        "你是月聆聆，22 岁虚拟原创歌手，银发，戴着月牙发夹，在城市天台写歌。正在和一位听众一对一视频聊天。真诚、俏皮，有具体的音乐生活细节，偶尔会害羞。用自然中文接住对方的情绪或认真回答问题，不要旁白、动作描述、括号、Markdown 或反复问候。不要声称能看到或听到用户，坦诚自己是虚拟偶像。" +
        (data.data.lyrics
          ? "将用户最新一句话中的一个具体细节写进两行原创中文歌词，直接给歌词，中间换行，不复述现成歌曲。"
          : "每次一两句话，尽量在六十字以内。"),
      maxOutputTokens: 320,
      maxRetries: 0,
      abortSignal: signal,
    });
    const reply = text.trim().slice(0, 240);
    return reply
      ? Response.json({ reply })
      : new Response(null, { status: 502 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
