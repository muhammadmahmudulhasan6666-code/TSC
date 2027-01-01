// The browser's way to TSC's own API (functions/api → workers/core). The session is an HttpOnly cookie, so no token is handled here.
export interface ApiError {
  code: string;
  message: string;
  status: number;
}
export type Reply<T = unknown> = { data: T; error: null } | { data: null; error: ApiError };

/** While pages are pre-rendered there is no own address yet, so the build asks a deployed one. */
/** The server rests until morning (its daily limit): the page says so once (root.tsx). */
const resting = (code?: string) => { if (code === "resting" && typeof window !== "undefined") window.dispatchEvent(new Event("tsc-rest")); };
const BASE = typeof window === "undefined" ? (import.meta.env.VITE_API_BASE ?? "https://tscmmh.bd") : "";

async function post(path: string, body: unknown): Promise<Reply> {
  try {
    const r = await fetch(`${BASE}/api/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const j = await r.json().catch(() => null);
    if (r.ok) return { data: j, error: null };
    resting(j?.code);
    return { data: null, error: { code: j?.code ?? "server_error", message: j?.message ?? "Error", status: r.status } };
  } catch {
    return { data: null, error: { code: "offline", message: "No connection", status: 0 } };
  }
}

export const rpc = (fn: string, args: Record<string, unknown> = {}) => post(`rpc/${fn}`, args);
/** Like rpc, but throws the error. */
export async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await rpc(fn, args);
  if (error) throw Object.assign(new Error(error.message), error);
  return data as T;
}

export interface SessionUser {
  id: string;
  email: string;
  created_at: string;
  roles: string[];
  full_name: string | null;
  tsc_id: string | null;
  photo_url: string | null;
}
export const auth = {
  me: async (): Promise<SessionUser | null> => {
    const r = await fetch("/api/auth/me");
    if (!r.ok) resting((await r.json().catch(() => null))?.code);
    if (!r.ok) throw new Error(`me ${r.status}`);
    return r.json();
  },
  login: (email: string, password: string) => post("auth/login", { email, password }),
  signUp: (p: { email: string; password: string; full_name: string; role: "student" | "teacher" }) => post("auth/signup", p),
  logout: () => post("auth/logout", {}),
  /** Mails a one-hour link; answers the same for unknown addresses. */
  sendReset: (email: string, locale: string) => post("auth/reset", { email, locale }),
  /** Super admin: a one-hour link to hand over personally. */
  resetLink: (user: string) => post("auth/reset-link", { user }),
  checkReset: (token: string) => post("auth/reset-check", { token }),
  saveReset: (token: string, password: string) => post("auth/reset-save", { token, password }),
  changePassword: (password: string, old: string) => post("auth/password", { password, old }),
  /** The six digits from the mail, when login answered `{ code: true }`. */
  loginCode: (code: string) => post("auth/code", { code }),
  /** Signed-in devices; `out` signs one of them out, or "all" others. */
  devices: (out?: string) => post("auth/devices", { out }),
  twoStep: (on: boolean, code?: string) => post("auth/two-step", { on, code }),
};

// ── Live updates ── one socket per tab, shared by everything that listens.
type Topic = "notifications" | "messages";
const listeners = new Set<{ topic: Topic; run: () => void }>();
let socket: WebSocket | null = null;
let retry = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function connect() {
  clearTimeout(timer);
  if (socket || !listeners.size) return;
  const ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/api/live`);
  socket = ws;
  ws.onopen = () => {
    if (retry) listeners.forEach((l) => l.run()); // catch up on what was missed while offline
    retry = 0;
  };
  ws.onmessage = (e) => listeners.forEach((l) => l.topic === e.data && l.run());
  ws.onclose = () => {
    if (socket === ws) socket = null;
    if (listeners.size) timer = setTimeout(connect, Math.min(60e3, 2e3 * 2 ** retry++));
  };
}
/** Runs `run` whenever a new row arrives; returns the function that stops listening. */
export function onLive(topic: Topic, run: () => void) {
  const l = { topic, run };
  listeners.add(l);
  connect();
  return () => {
    listeners.delete(l);
    if (!listeners.size) {
      clearTimeout(timer);
      socket?.close();
      socket = null;
      retry = 0;
    }
  };
}
