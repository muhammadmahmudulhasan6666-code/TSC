// POST /api/tsci {messages, locale, admin} → {text}. TSCI's answers; the rules and facts stand in workers/core/tsci.ts.
import { type Env as Base, core, foreign, json, session } from "../_lib/core";
import { noEmoji } from "../../workers/core/plain";
import { PRIVATE, QUICK, type Turn, closed, noAdmin, prompt, readyAnswer, tidy, withNext } from "../../workers/core/tsci";

type Env = Base & { AI?: { run(model: string, input: unknown): Promise<any> } };
const MODEL = "@cf/google/gemma-4-26b-a4b-it";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (foreign(request)) return json({ code: "TS403", message: "forbidden" }, 403);
  const b = (await request.json().catch(() => null)) as { messages?: unknown; locale?: string; admin?: boolean } | null;
  const locale = b?.locale === "en" ? "en" : "bn";
  const turns = (Array.isArray(b?.messages) ? b.messages : [])
    .slice(-7)
    .filter((m): m is Turn => !!m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  const q = turns.at(-1);
  if (!q || q.role !== "user" || !q.content.trim()) return json({ code: "TS422", message: "empty question" }, 422);

  const quick = QUICK[locale].includes(q.content), ip = request.headers.get("cf-connecting-ip") ?? "";
  const r = await core(env, request).tsci(await session(request), ip, b?.admin === true, quick);
  if (r.error) return json(r.error, 500);
  const { ok, facts } = r.data, ready = readyAnswer(q.content, locale, facts);
  if (!facts.admin && PRIVATE.test(q.content)) return json({ text: closed(locale), by: "ready" });
  if (quick && ready) return json({ text: ready, by: "ready" });
  if (ok && env.AI)
    try {
      const out = await Promise.race([
        env.AI.run(MODEL, { messages: [{ role: "system", content: prompt(facts, locale, q.content) }, ...turns], max_tokens: facts.admin ? 700 : 400, temperature: 0.3, chat_template_kwargs: { enable_thinking: false } }),
        new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 25e3)),
      ]);
      const text = noEmoji(String(out?.choices?.[0]?.message?.content ?? out?.response ?? "")).trim();
      if (text) return json({ text: facts.admin ? tidy(text, locale).slice(0, 3000) : withNext(tidy(noAdmin(text), locale).slice(0, 3000), q.content, locale), by: "ai" });
      console.error("tsci empty", JSON.stringify(out).slice(0, 300));
    } catch (e) {
      console.error("tsci", String(e));
    }
  const none = locale === "bn" ? "এই মুহূর্তে উত্তরটা গুছিয়ে দিতে পারছি না। [Support](/support)-এ লিখুন বা WhatsApp-এ জানান, একজন মানুষ উত্তর দেবেন।" : "I cannot answer that right now. Write to [Support](/support) or on WhatsApp and a person will reply.";
  return json({ text: ready ?? none, by: "ready" });
};
