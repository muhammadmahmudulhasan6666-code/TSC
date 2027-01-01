import { Heart, ImagePlus, Loader2, MessageCircle, Pin, Send, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/community";
import { useLocale } from "~/i18n";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber } from "~/lib/format";
import type { PersonCard } from "~/lib/money";
import { pageMeta } from "~/lib/seo";
import { uploadFile } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Avatar } from "~/components/teachers/teacher-card";
import { Reveal } from "~/components/fx/reveal";
import { PaperDecoy, Veil } from "~/components/site/veil";
import { Tabs } from "~/components/admin/kit";
import { rpc } from "~/lib/backend";

interface Post {
  id: string;
  category: string;
  body: string;
  image_url: string | null;
  pinned: boolean;
  love_count: number;
  comment_count: number;
  created_at: string;
  author: PersonCard;
  loved: boolean;
  comments: { id: string; body: string; created_at: string; author: PersonCard }[];
}

export async function loader() {
  return { posts: await publicRpc<Post[]>("community_feed", {}).catch(() => [] as Post[]) };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "আলাপ-সালাপ: TSC পরিবারের কথা | TSC", description: "চিন্তা, অনুপ্রেরণা, সাফল্যের গল্প আর অভিজ্ঞতা, student, অভিভাবক আর teacher-দের moderated community।" },
    en: { title: "Alap-Salap: the TSC community | TSC", description: "Thoughts, inspiration, success stories and experiences, a moderated community of students, guardians and teachers." },
  });

const CATS = ["thought", "inspiration", "success_story", "experience", "question"] as const;

function PostCard({ p, reload }: { p: Post; reload: () => void }) {
  const { t, locale, href } = useLocale();
  const navigate = useNavigate();
  const x = t.mod;
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [c, setC] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <Card tint={p.pinned ? "gold" : undefined}>
      <CardBody className="grid gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={p.author?.full_name ?? null} url={p.author?.photo_url ?? null} size={44} />
          <div className="min-w-0 flex-1">
            <b className="block truncate">{p.author?.full_name || p.author?.tsc_id}</b>
            <span className="text-xs text-muted">
              {x.categories[p.category as keyof typeof x.categories]} · {formatDate(p.created_at, locale, { dateStyle: "medium" })}
            </span>
          </div>
          {p.pinned && <Pin className="size-4 text-primary" aria-hidden />}
        </div>
        <p className="whitespace-pre-line break-words text-[1.02rem] leading-relaxed">{p.body}</p>
        {p.image_url && <img src={p.image_url} alt="" loading="lazy" className="w-full rounded-2xl" />}
        <div className="flex gap-4 text-sm">
          <button
            type="button"
            aria-pressed={!!p.loved}
            aria-label={`${locale === "bn" ? "পছন্দ" : "Love"} ${formatNumber(p.love_count, locale)}`}
            onClick={() => (me ? rpc("toggle_love", { _type: "post", _id: p.id }).then(reload) : navigate(`${href("/login")}?next=${encodeURIComponent(href("/alap-salap"))}`))}
            className={cn("inline-flex min-h-10 items-center gap-1.5 font-bold", p.loved ? "text-primary" : "text-muted")}
          >
            <Heart className={cn("size-5", p.loved && "fill-primary")} aria-hidden />
            {formatNumber(p.love_count, locale)}
          </button>
          <button type="button" onClick={() => (me ? setOpen((v) => !v) : navigate(`${href("/login")}?next=${encodeURIComponent(href("/alap-salap"))}`))} className="inline-flex min-h-10 items-center gap-1.5 font-bold text-muted">
            <MessageCircle className="size-5" aria-hidden />
            {formatNumber(p.comment_count, locale)} {x.comments}
          </button>
        </div>
        {open && (
          <div className="grid gap-2 border-t border-border pt-3">
            {p.comments.map((cm) => (
              <div key={cm.id} className="flex gap-2">
                <Avatar name={cm.author?.full_name ?? null} url={cm.author?.photo_url ?? null} size={30} />
                <div className="min-w-0 rounded-2xl bg-surface/70 px-3 py-2 text-sm">
                  <b>{cm.author?.full_name || cm.author?.tsc_id}</b>
                  <p className="break-words">{cm.body}</p>
                </div>
              </div>
            ))}
            {me && (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!c.trim() || sending) return;
                  setSending(true);
                  rpc("comment_post", { _post: p.id, _body: c }).then(({ data, error }) => {
                    setSending(false);
                    if (error) return toast.error(t.auth.genericError);
                    setC("");
                    const state = (data as { state: string }).state;
                    if (state === "live") reload();
                    else toast.success(state === "wait" ? x.commentHeld : x.commentReading, { duration: 7000 });
                  });
                }}
              >
                <input value={c} onChange={(e) => setC(e.target.value)} placeholder={x.comment} className="h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-surface/80 px-4" />
                <Button size="sm" type="submit" aria-label={x.send} disabled={sending}>
                  {sending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
                </Button>
              </form>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export default function Community({ loaderData }: Route.ComponentProps) {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const [cat, setCat] = useState<string>("all");
  const [posts, setPosts] = useState<Post[]>(loaderData.posts);
  const [body, setBody] = useState("");
  const [newCat, setNewCat] = useState<string>("thought");
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const load = useCallback(() => {
    const args = { _category: cat === "all" ? null : cat };
    (me ? rpc("community_feed", args).then((r) => r.data as Post[]) : publicRpc<Post[]>("community_feed", args)).then((r) => r && setPosts(r));
  }, [cat, me]);
  useEffect(() => {
    load();
  }, [load]);

  async function post() {
    setBusy(true);
    const { data, error } = await rpc("create_post", { _category: newCat, _body: body, _image_key: img });
    setBusy(false);
    if (error) return toast.error(error.code === "TS429" ? error.message : t.auth.genericError);
    toast.success((data as { state: string }).state === "live" ? x.postLive : x.postSent, { duration: 7000 });
    setBody("");
    setImg(null);
    load();
  }

  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-24 pt-10 sm:pt-14 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-4xl sm:text-5xl">{x.communityTitle}</h1>
        <p className="mt-3 text-lg text-muted">{x.communitySubtitle}</p>
      </Reveal>
      {me ? (
        <Card tint="violet">
          <CardBody className="grid gap-3">
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={5000} placeholder={x.writePost} className="w-full rounded-[16px] border border-border-strong bg-surface/80 p-3 text-base" />
            <div className="flex flex-wrap items-center gap-2">
              <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="h-10 rounded-full border border-border-strong bg-surface px-3 text-sm">
                {CATS.map((c) => (
                  <option key={c} value={c}>
                    {x.categories[c]}
                  </option>
                ))}
              </select>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = await uploadFile("community", f).catch(() => null);
                  if (r) setImg(r.key);
                }}
              />
              <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>
                <ImagePlus aria-hidden />
                {img ? (locale === "bn" ? "ছবি যোগ হয়েছে" : "Image added") : x.addImage}
              </Button>
              <Button size="sm" className="ml-auto" onClick={post} disabled={busy || !body.trim()}>
                {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
                {x.postIt}
              </Button>
            </div>
            <p className="flex gap-2 text-sm text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{x.wallSafe}</p>
          </CardBody>
        </Card>
      ) : (
        <Button asChild variant="secondary" className="justify-self-start">
          <Link to={`${href("/login")}?next=${encodeURIComponent(href("/alap-salap"))}`}>{x.loginToJoin}</Link>
        </Button>
      )}
      <Tabs value={cat} onChange={setCat} items={[["all", x.allCats], ...CATS.map((c) => [c, x.categories[c]] as [string, string])]} />
      {posts.map((p) => (
        <PostCard key={p.id} p={p} reload={load} />
      ))}
      {!me && posts.length >= 3 && <Veil title={locale === "bn" ? "আরও অনেক কথা আছে এখানে" : "There is much more here"} body={locale === "bn" ? "Login করলে সব লেখা আর মন্তব্য পড়তে পারবেন, নিজের কথাও বলতে পারবেন।" : "Log in to read every post and comment, and to say something yourself."}><PaperDecoy /></Veil>}
    </div>
  );
}
