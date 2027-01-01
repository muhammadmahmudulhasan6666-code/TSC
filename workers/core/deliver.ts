// Mail (Resend) and Web Push.
import type { Mail } from "./outbox.ts";

const b64u = (b: ArrayBuffer | Uint8Array | string) =>
  btoa(typeof b === "string" ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const LOGO = "https://media.tscmmh.bd/brand/tsc-logo-email.png";
const T = {
  bn: {
    subject: "TSC: নতুন password বানানোর link", pre: "এক চাপেই নতুন password। Link-টা ১ ঘণ্টা চলবে।", hi: "আসসালামু আলাইকুম", title: "নতুন password বানান",
    body: "আপনার TSC account-এর জন্য নতুন password চাওয়া হয়েছে। নিচের বোতামে চাপ দিয়ে নিজের পছন্দের password দিন, সাথে সাথে Log in হয়ে যাবে।",
    cta: "নতুন password দিন", rule: "Link-টা ১ ঘণ্টা চলবে, একবারই ব্যবহার করা যাবে।", id: "আপনার TSC ID",
    newTitle: "TSC নতুন রূপে, account আগেরটাই", newBody: "আমাদের site নতুন করে সাজানো হয়েছে, তাই দেখতে অন্যরকম লাগতে পারে। এটা সেই একই TSC: আপনার TSC ID, profile আর সব তথ্য আগের মতোই আছে।",
    help: "WhatsApp-এ সাহায্য নিন", ignore: "আপনি এটা না চেয়ে থাকলে কিছু করতে হবে না, password আগেরটাই থাকবে। এই link কাউকে দেবেন না, TSC কখনো আপনার password জানতে চায় না।",
    alt: "বোতাম কাজ না করলে এই ঠিকানা browser-এ খুলুন:",
  },
  en: {
    subject: "TSC: your link to set a new password", pre: "One tap to a new password. The link works for 1 hour.", hi: "Assalamu alaikum", title: "Set a new password",
    body: "Someone asked for a new password for your TSC account. Tap the button, choose a password, and you will be logged in right away.",
    cta: "Set new password", rule: "The link works for 1 hour and only once.", id: "Your TSC ID",
    newTitle: "A new look, the same account", newBody: "We have redesigned our site, so it may look different. It is the same TSC: your TSC ID, profile and all your information are still there.",
    help: "Get help on WhatsApp", ignore: "If you did not ask for this, do nothing and your password stays the same. Never share this link. TSC never asks for your password.",
    alt: "If the button does not work, open this address in your browser:",
  },
};
export interface ResetMail { to: string; link: string; origin: string; locale: "bn" | "en"; name: string | null; tscId: string | null; whatsapp: string }

/** The password-reset mail. Table layout and inline styles, because mail apps ignore most other CSS. */
export function resetMail({ link, origin, locale, name, tscId, whatsapp }: ResetMail) {
  const t = T[locale];
  // Only a plain name is printed: whoever signs up chooses it, and mail apps turn anything like an address into a link.
  const hi = name && /^[\p{L}\p{M} .'-]{2,50}$/u.test(name) && !/\.\S/.test(name) ? `${t.hi}, ${name}` : t.hi;
  const font = "font-family:Kalpurush,'Noto Serif Bengali','Noto Sans Bengali','Times New Roman',Times,serif";
  const html = `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${t.subject}</title></head>
<body style="margin:0;padding:0;background:#1a0b10;${font};color:#1b1214">
<div style="display:none;max-height:0;overflow:hidden">${t.pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#1a0b10" style="background-color:#1a0b10;background-image:linear-gradient(155deg,#0f0a0b 0%,#7a0c28 48%,#0a4a37 100%)"><tr><td align="center" style="padding:36px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #f3d9b0">
<tr><td align="center" bgcolor="#120c0d" style="background:#120c0d;padding:28px 24px 24px">
<a href="${origin}"><img src="${LOGO}" width="84" height="84" alt="TSC" style="display:block;border:0;border-radius:20px"></a>
<p style="margin:14px 0 0;font-size:13px;letter-spacing:3px;color:#f3c9c4;font-weight:700">TRUST &middot; SUCCESS &middot; CARE</p></td></tr>
<tr><td height="4" bgcolor="#d9103f" style="background:linear-gradient(90deg,#d9103f,#ff8a5c,#17b884);font-size:0;line-height:4px">&nbsp;</td></tr>
<tr><td style="padding:30px 28px 8px">
<p style="margin:0 0 6px;font-size:16px;color:#6b5a5d">${hi}</p>
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.3">${t.title}</h1>
<p style="margin:0 0 24px;font-size:17px;line-height:1.7">${t.body}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#c90f3b" style="border-radius:16px"><a href="${link}" style="display:block;padding:16px 20px;font-size:18px;font-weight:700;color:#ffffff;text-decoration:none;${font}">${t.cta}</a></td></tr></table>
<p style="margin:12px 0 0;font-size:14px;color:#6b5a5d;text-align:center">${t.rule}</p>
${tscId ? `<p style="margin:22px 0 0;font-size:15px;text-align:center">${t.id}: <b style="letter-spacing:1px">${tscId}</b></p>` : ""}
</td></tr>
<tr><td style="padding:18px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eefaf5;border-radius:16px"><tr><td style="padding:16px 18px">
<p style="margin:0 0 4px;font-size:16px;font-weight:700;color:#0b6b4b">${t.newTitle}</p>
<p style="margin:0;font-size:15px;line-height:1.65;color:#2f4a40">${t.newBody}</p></td></tr></table></td></tr>
<tr><td align="center" style="padding:20px 28px 0"><a href="https://wa.me/${whatsapp}" style="font-size:16px;font-weight:700;color:#0b7a43;text-decoration:none">${t.help} &rarr;</a></td></tr>
<tr><td style="padding:20px 28px 28px"><p style="margin:0 0 12px;font-size:13px;line-height:1.65;color:#6b5a5d">${t.ignore}</p>
<p style="margin:0;font-size:12px;line-height:1.6;color:#8a797c;word-break:break-all">${t.alt}<br>${link}</p></td></tr>
</table>
<p style="margin:16px 0 0;font-size:13px;color:#f3d9d2">TSC &middot; <a href="${origin}" style="color:#ffffff">tscmmh.bd</a></p>
</td></tr></table></body></html>`;
  const text = [hi, t.body, link, t.rule, tscId && `${t.id}: ${tscId}`, `${t.newTitle}. ${t.newBody}`, `${t.help}: https://wa.me/${whatsapp}`, t.ignore].filter(Boolean).join("\n\n");
  return { subject: t.subject, html, text };
}

async function send(key: string, body: object, once?: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...(once ? { "idempotency-key": once } : {}) },
    body: JSON.stringify({ from: "TSC <no-reply@tscmmh.bd>", ...body }),
  });
  if (!r.ok) throw new Error(`resend ${r.status} ${(await r.text()).slice(0, 200)}`);
}
/** The six digits an admin types after the password. */
export const sendCode = (key: string, to: string, code: string, device: string, origin: string, whatsapp: string) =>
  send(key, { to: [to], ...letterMail({ subject: `${code} আপনার TSC login code`, body: `আপনার login code: ${code}\n\nকোডটা ১০ মিনিট চলবে। Device: ${device}\n\nকোডটা কাউকে দেবেন না, TSC-র কেউ কখনো এটা চাইবে না। আপনি login করার চেষ্টা না করে থাকলে এখনই password বদলে ফেলুন।` }, origin, whatsapp) });
export const sendReset = (key: string, m: ResetMail) => send(key, { to: [m.to], ...resetMail(m) });

const esc = (s: string) => s.replace(/[&<>"]/g, (x) => `&#${x.charCodeAt(0)};`);
/** Names and notes in here come from other users; the hidden space stops mail apps from turning them into links. */
const plain = (s: string) => esc(s.replace(/([\p{L}\p{N}])\.(?=[\p{L}\p{N}])/gu, "$1.\u200b").replace(/:\/\//g, ":\u200b//"));

/** One mail with everything waiting for one person. */
export function newsMail(m: Mail, origin: string, whatsapp: string) {
  const font = "font-family:Kalpurush,'Noto Serif Bengali','Noto Sans Bengali','Times New Roman',Times,serif";
  const one = m.items.length === 1, more = m.items.length - 1;
  const subject = `TSC: ${m.items[0].title}${more ? ` (+${more})` : ""}`.replace(/\s+/g, " ").slice(0, 150);
  const hi = m.name && /^[\p{L}\p{M} .'-]{2,50}$/u.test(m.name) && !/\.\S/.test(m.name) ? `আসসালামু আলাইকুম, ${m.name}` : "আসসালামু আলাইকুম";
  const off = `${origin}/api/mail-off?t=${m.token}`;
  const items = m.items.map((x) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;background:${one ? "#ffffff" : "#fdf7f5"};border-radius:16px"><tr><td style="padding:${one ? "0" : "16px 18px"}">
<h1 style="margin:0 0 8px;font-size:${one ? 25 : 19}px;line-height:1.35">${plain(x.title)}</h1>
<p style="margin:0 0 ${one ? 24 : 12}px;font-size:17px;line-height:1.7;white-space:pre-line">${plain(x.body)}</p>
${one ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#c90f3b" style="border-radius:16px"><a href="${origin}${esc(x.link)}" style="display:block;padding:16px 20px;font-size:18px;font-weight:700;color:#ffffff;text-decoration:none;${font}">TSC-তে দেখুন</a></td></tr></table>`
    : `<a href="${origin}${esc(x.link)}" style="font-size:16px;font-weight:700;color:#c90f3b;text-decoration:none">দেখুন &rarr;</a>`}
</td></tr></table>`).join("\n");
  const html = `<!doctype html>
<html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#1a0b10;${font};color:#1b1214">
<div style="display:none;max-height:0;overflow:hidden">${plain(m.items[0].body)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#1a0b10" style="background-color:#1a0b10;background-image:linear-gradient(155deg,#0f0a0b 0%,#7a0c28 48%,#0a4a37 100%)"><tr><td align="center" style="padding:36px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #f3d9b0">
<tr><td align="center" bgcolor="#120c0d" style="background:#120c0d;padding:22px 24px 18px">
<a href="${origin}"><img src="${LOGO}" width="68" height="68" alt="TSC" style="display:block;border:0;border-radius:17px"></a>
<p style="margin:12px 0 0;font-size:12px;letter-spacing:3px;color:#f3c9c4;font-weight:700">TRUST &middot; SUCCESS &middot; CARE</p></td></tr>
<tr><td height="4" bgcolor="#d9103f" style="background:linear-gradient(90deg,#d9103f,#ff8a5c,#17b884);font-size:0;line-height:4px">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 14px"><p style="margin:0 0 12px;font-size:16px;color:#6b5a5d">${hi}</p>
${items}</td></tr>
<tr><td align="center" style="padding:4px 28px 26px"><a href="https://wa.me/${whatsapp}" style="font-size:16px;font-weight:700;color:#0b7a43;text-decoration:none">WhatsApp-এ সাহায্য নিন &rarr;</a></td></tr>
</table>
<p style="margin:16px 0 0;font-size:13px;line-height:1.8;color:#f3d9d2">TSC &middot; <a href="${origin}" style="color:#ffffff">tscmmh.bd</a><br><a href="${off}" style="color:#ffffff">এই ধরনের email বন্ধ করুন</a></p>
</td></tr></table></body></html>`;
  const text = [hi, ...m.items.map((x) => `${x.title}\n${x.body}\n${origin}${x.link}`), `WhatsApp: https://wa.me/${whatsapp}`, `Email বন্ধ করতে: ${off}`].join("\n\n");
  return { subject, html, text, headers: { "List-Unsubscribe": `<${off}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}
export const sendNews = (key: string, m: Mail, origin: string, whatsapp: string) => send(key, { to: [m.to], ...newsMail(m, origin, whatsapp) }, m.id);

/** An answer a person wrote, to anyone who asked Support. Only our own addresses become links. */
export function letterMail(l: { subject: string; body: string }, origin: string, whatsapp: string) {
  const font = "font-family:Kalpurush,'Noto Serif Bengali','Noto Sans Bengali','Times New Roman',Times,serif";
  const body = esc(l.body).replace(/https:\/\/tscmmh\.bd[\w\-/.?=]*[\w/]/g, (u) => `<a href="${u}" style="color:#c90f3b;font-weight:700">${u.replace("https://", "")}</a>`);
  const html = `<!doctype html>
<html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(l.subject)}</title></head>
<body style="margin:0;padding:0;background:#1a0b10;${font};color:#1b1214">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#1a0b10" style="background-color:#1a0b10;background-image:linear-gradient(155deg,#0f0a0b 0%,#7a0c28 48%,#0a4a37 100%)"><tr><td align="center" style="padding:36px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #f3d9b0">
<tr><td align="center" bgcolor="#120c0d" style="background:#120c0d;padding:22px 24px 18px">
<a href="${origin}"><img src="${LOGO}" width="68" height="68" alt="TSC" style="display:block;border:0;border-radius:17px"></a>
<p style="margin:12px 0 0;font-size:12px;letter-spacing:3px;color:#f3c9c4;font-weight:700">TRUST &middot; SUCCESS &middot; CARE</p></td></tr>
<tr><td height="4" bgcolor="#d9103f" style="background:linear-gradient(90deg,#d9103f,#ff8a5c,#17b884);font-size:0;line-height:4px">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 20px"><p style="margin:0;font-size:17px;line-height:1.75;white-space:pre-line">${body}</p></td></tr>
<tr><td align="center" style="padding:4px 28px 26px"><a href="https://wa.me/${whatsapp}" style="font-size:16px;font-weight:700;color:#0b7a43;text-decoration:none">WhatsApp-এ কথা বলুন &rarr;</a></td></tr>
</table>
<p style="margin:16px 0 0;font-size:13px;line-height:1.8;color:#f3d9d2">TSC Support &middot; <a href="${origin}" style="color:#ffffff">tscmmh.bd</a><br>আপনি TSC-র Support-এ লিখেছিলেন, তাই এই email।</p>
</td></tr></table></body></html>`;
  return { subject: l.subject, html, text: `${l.body}\n\nWhatsApp: https://wa.me/${whatsapp}` };
}
export const sendLetter = (key: string, l: { id: string; to: string; subject: string; body: string }, origin: string, whatsapp: string, reply: string | null) =>
  send(key, { to: [l.to], ...(reply ? { reply_to: reply } : {}), ...letterMail(l, origin, whatsapp) }, l.id);

/**
 * Wakes the given browsers. The push itself carries no content: the service worker then asks our own API for the latest
 * notification, so nothing personal passes through the push services. Returns the addresses that no longer exist.
 * `jwkText` is the VAPID private key as a P-256 JWK.
 */
export async function sendPush(jwkText: string, endpoints: string[]): Promise<string[]> {
  const jwk = JSON.parse(jwkText) as JsonWebKey;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const pub = b64u("\x04" + atob(jwk.x!.replace(/-/g, "+").replace(/_/g, "/")) + atob(jwk.y!.replace(/-/g, "+").replace(/_/g, "/")));
  const tokens = new Map<string, string>(), gone: string[] = [];
  await Promise.all(
    endpoints.map(async (endpoint) => {
      const aud = new URL(endpoint).origin;
      if (!tokens.has(aud)) {
        const body = `${b64u('{"typ":"JWT","alg":"ES256"}')}.${b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://tscmmh.bd" }))}`;
        tokens.set(aud, `${body}.${b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(body)))}`);
      }
      const r = await fetch(endpoint, { method: "POST", headers: { authorization: `vapid t=${tokens.get(aud)}, k=${pub}`, ttl: "86400", urgency: "high" } }).catch(() => null);
      if (r && (r.status === 404 || r.status === 410)) gone.push(endpoint);
    }),
  );
  return gone;
}
