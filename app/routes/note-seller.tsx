import { ArrowLeft, BookOpen, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { MyNotesLogo } from "~/components/site/brand";
import { useLocale } from "~/i18n";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatNumber } from "~/lib/format";
import { listNotes, type NoteCard as N } from "~/lib/notes";
import { Card, CardBody } from "~/components/ui/card";
import { Stagger } from "~/components/fx/reveal";
import { NoteCard } from "~/components/notes/note-card";
import { Avatar } from "~/components/teachers/teacher-card";

export const meta = () => [{ title: "MyNotes | TSC" }];

interface Seller { tsc_id: string; name: string | null; photo_url: string | null; institution: string | null; notes: number; sales: number }

/** /mynotes/seller/<TSC ID>: one writer's live notes (the old site had this page too). */
export default function NoteSeller() {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const { tscId = "" } = useParams();
  const [seller, setSeller] = useState<Seller | null | undefined>(undefined);
  const [notes, setNotes] = useState<N[]>([]);
  useEffect(() => {
    publicRpc<Seller | null>("note_seller", { _tsc_id: tscId }).then(setSeller).catch(() => setSeller(null));
    // Until the new list_notes exists, the fallback returns every note without seller ids, so this shows none rather than wrong ones.
    listNotes({ seller: tscId, sort: "popular" }).then((r) => setNotes(r.filter((n) => n.seller_tsc_id?.toUpperCase() === tscId.toUpperCase()))).catch(() => {});
  }, [tscId, me]);

  return (
    <div className="container-page grid grid-cols-1 gap-6 pb-24 pt-6 sm:pt-10 [&>*]:min-w-0">
      <Link to={href("/mynotes")} className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-text/5">
        <ArrowLeft className="size-4" aria-hidden />
        <MyNotesLogo size={28} />
        {x.notesTitle}
      </Link>
      <Card tint="violet">
        <CardBody className="flex flex-wrap items-center gap-4">
          <Avatar name={seller?.name ?? tscId} url={seller?.photo_url ?? null} size={72} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-muted">{x.sellerNotes}</p>
            <h1 className="text-3xl leading-tight">{seller?.name ?? tscId}</h1>
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
              {seller?.institution && <span>{seller.institution}</span>}
              <span className="inline-flex items-center gap-1"><BookOpen className="size-4" aria-hidden />{formatNumber(seller?.notes ?? notes.length, locale)} {x.results}</span>
              {seller && <span className="inline-flex items-center gap-1"><ShoppingBag className="size-4" aria-hidden />{formatNumber(seller.sales, locale)} {x.sellerSales}</span>}
            </p>
          </div>
        </CardBody>
      </Card>
      {notes.length > 0 ? (
        <Stagger step={0.04} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {notes.map((n) => <NoteCard key={n.id} note={n} />)}
        </Stagger>
      ) : (
        seller !== undefined && <p className="py-12 text-center text-muted">{x.noNotes}</p>
      )}
    </div>
  );
}
