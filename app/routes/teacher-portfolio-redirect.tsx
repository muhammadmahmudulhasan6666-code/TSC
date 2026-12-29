import { redirect } from "react-router";
import type { Route } from "./+types/teacher-portfolio-redirect";
import { publicRpc } from "~/lib/api";

// Old-site link /teachers/<id>/portfolio → /p/<slug> when the teacher has a public portfolio, else their profile.
export async function clientLoader({ params, request }: Route.ClientLoaderArgs) {
  const en = new URL(request.url).pathname.startsWith("/en/") ? "/en" : "";
  const slug = await publicRpc<string | null>("resolve_portfolio_slug", { _ref: params.tscId }).catch(() => null);
  throw redirect(slug ? `${en}/p/${slug}` : `${en}/teachers/${params.tscId}`);
}

export default function TeacherPortfolioRedirect() {
  return <div className="min-h-[50dvh]" aria-busy="true" />;
}
