import { GraduationCap, Plus, Trophy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/success-stories";
import { useLocale } from "~/i18n";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import type { PersonCard } from "~/lib/money";
import { pageMeta } from "~/lib/seo";
import { supabase } from "~/lib/supabase";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { TextField } from "~/components/auth/parts";
import { Avatar } from "~/components/teachers/teacher-card";
import { Reveal, Stagger } from "~/components/fx/reveal";

interface Story {
  id: string;
  student_name: string;
  achievement: string;
  institution: string | null;
  subject: string | null;
  year: string | null;
  grade: string | null;
  story: string | null;
  teacher: PersonCard;
}

export async function loader() {
  return { stories: await publicRpc<Story[]>("list_success_stories", {}).catch(() => [] as Story[]) };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "Success Stories — TSC teacher-দের student-দের সাফল্য | TSC", description: "BUET, CUET, মেডিকেল, GPA 5 — TSC-র verified teacher-দের student-দের বাস্তব সাফল্যের গল্প।" },
    en: { title: "Success stories — results of TSC teachers' students | TSC", description: "BUET, CUET, medical, GPA 5 — real success stories of students taught by TSC's verified teachers." },
  });

export default function SuccessStories({ loaderData }: Route.ComponentProps) {
  const { t, href } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [p, setP] = useState({ student_name: "", achievement: "", institution: "", subject: "", year: "", grade: "", story: "" });
  const isTeacher = !!me?.roles.includes("teacher");

  return (
    <div className="container-page grid grid-cols-1 gap-8 pb-24 pt-10 sm:pt-14 [&>*]:min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal from="blur">
          <h1 className="flex items-center gap-3 text-4xl sm:text-5xl">
            <Trophy className="size-10 text-gold" aria-hidden />
            {x.storiesTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{x.storiesSubtitle}</p>
        </Reveal>
        {isTeacher && (
          <Button onClick={() => setOpen((v) => !v)}>
            <Plus aria-hidden />
            {x.addStory}
          </Button>
        )}
      </div>
      {open && (
        <Card tint="gold">
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <TextField label={x.studentName} value={p.student_name} onChange={(e) => setP({ ...p, student_name: e.target.value })} />
            <TextField label={x.achievement} value={p.achievement} onChange={(e) => setP({ ...p, achievement: e.target.value })} />
            <TextField label={x.institution} value={p.institution} onChange={(e) => setP({ ...p, institution: e.target.value })} />
            <TextField label={x.subject} value={p.subject} onChange={(e) => setP({ ...p, subject: e.target.value })} />
            <TextField label={x.year} value={p.year} onChange={(e) => setP({ ...p, year: e.target.value })} />
            <TextField label={x.grade} value={p.grade} onChange={(e) => setP({ ...p, grade: e.target.value })} />
            <textarea rows={3} maxLength={1500} placeholder={x.storyText} value={p.story} onChange={(e) => setP({ ...p, story: e.target.value })} className="rounded-[14px] border border-border-strong bg-surface/80 p-3 sm:col-span-2" />
            <Button
              className="sm:col-span-2 sm:justify-self-start"
              disabled={!p.student_name.trim() || !p.achievement.trim()}
              onClick={() =>
                supabase()
                  .rpc("submit_success_story", { _p: p })
                  .then(({ error }) => (error ? toast.error(error.code === "TS422" ? t.account.errContact : t.auth.genericError) : (toast.success(x.storySent), setOpen(false))))
              }
            >
              {x.send}
            </Button>
          </CardBody>
        </Card>
      )}
      {loaderData.stories.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center text-muted">{x.storiesEmpty}</CardBody>
        </Card>
      ) : (
        <Stagger orbit className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loaderData.stories.map((s) => (
            <Card key={s.id} tint="gold" className="h-full">
              <CardBody className="flex h-full flex-col gap-3">
                <GraduationCap className="size-8 text-gold" aria-hidden />
                <h2 className="text-xl">{s.student_name}</h2>
                <p className="font-bold text-primary">{s.achievement}</p>
                <p className="text-sm text-muted">{[s.institution, s.subject, s.grade, s.year].filter(Boolean).join(" · ")}</p>
                {s.story && <p className="text-sm">“{s.story}”</p>}
                {s.teacher?.tsc_id && (
                  <Link to={href(`/teachers/${s.teacher.tsc_id}`)} className="mt-auto flex items-center gap-2 rounded-2xl bg-surface/70 p-2 hover:bg-surface">
                    <Avatar name={s.teacher.full_name ?? null} url={s.teacher.photo_url ?? null} size={36} />
                    <span className="min-w-0 text-sm">
                      <b className="block truncate">{s.teacher.full_name}</b>
                      <span className="text-xs text-muted">{s.teacher.tsc_id}</span>
                    </span>
                  </Link>
                )}
              </CardBody>
            </Card>
          ))}
        </Stagger>
      )}
    </div>
  );
}
