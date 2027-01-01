// POST /api/solve {question, photo, subject, lang} → the solved question; {id, ask} → a follow-up on one.
// The steps are in workers/core/solver.ts; who may ask, and how often, in workers/core/solve.ts. The model is an open one on Cloudflare's own machines.
import { type Env as Base, core, foreign, json, oops, reply, session } from "../_lib/core";
import { noEmoji } from "../../workers/core/plain";
import { type Outcome, type Run, more, solve, wiki } from "../../workers/core/solver";

type Env = Base & { AI?: { run(model: string, input: unknown): Promise<any> } };
const MODEL = "@cf/google/gemma-4-26b-a4b-it";

/** One call to the model: two and a half minutes at most, and once more if it was busy. */
const runner = (env: Env): Run => async (messages, { think, max }) => {
  if (!env.AI) throw new Error("no model");
  for (let n = 0; ; n++)
    try {
      const out = await Promise.race([
        env.AI.run(MODEL, { messages, max_completion_tokens: max, temperature: think ? 0.2 : 0, chat_template_kwargs: { enable_thinking: think } }),
        new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 150e3)),
      ]);
      return noEmoji(String(out?.choices?.[0]?.message?.content ?? out?.response ?? "")).trim();
    } catch (e) {
      if (n || !/429|3040|capacity/i.test(String(e))) throw e;
      await new Promise((r) => setTimeout(r, 2500));
    }
};
function base64(b: ArrayBuffer) {
  const u = new Uint8Array(b) as Uint8Array & { toBase64?: () => string };
  if (u.toBase64) return u.toBase64();
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  if (foreign(request)) return json({ code: "TS403", message: "forbidden" }, 403);
  const me = await session(request);
  if (!me) return json({ code: "TS401", message: "login required" }, 401);
  const b = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  try {
    const db = core(env, request), run = runner(env);
    if (b.id) {
      const r = await db.moreBegin(me, b.id, b.ask);
      if (r.error) return reply(r);
      const { solved, turns, ask, lang } = r.data;
      const text = await more(solved, turns, ask, lang, run).catch((e) => (console.error("solve more", String(e)), ""));
      return reply(await db.moreEnd(me, String(b.id), ask, text));
    }
    const r = await db.solveBegin(me, b);
    if (r.error) return reply(r);
    const a = r.data;
    const work = (async () => {
      let out: Outcome = { ok: false, why: "failed" };
      try {
        const file = a.photo ? await env.PRIVATE_BUCKET.get(a.photo) : null;
        if (a.photo && !file) throw new Error("photo missing");
        const image = file ? `data:${file.httpMetadata?.contentType ?? "image/jpeg"};base64,${base64(await file.arrayBuffer())}` : null;
        out = await solve({ question: a.question, image, subject: a.subject, lang: a.lang }, run, async (s, q) => (await db.solveLook(s, q)).data ?? [], (w) => wiki(w));
      } catch (e) {
        console.error("solve", String(e).slice(0, 300));
      }
      return reply(await db.solveEnd(a.id, out));
    })();
    waitUntil(work.catch(() => {})); // whoever closes the page still finds the answer among their cards, when it is nearly done
    return await work;
  } catch (e) {
    console.error("solve", e);
    return oops(e);
  }
};
