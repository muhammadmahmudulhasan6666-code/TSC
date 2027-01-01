import { redirect } from "react-router";
import type { Route } from "./+types/league";

/** The old quiz is part of TSC MCQ now; old links still arrive somewhere useful. */
export function clientLoader({ request }: Route.ClientLoaderArgs) {
  throw redirect(new URL(request.url).pathname.startsWith("/en") ? "/en/mcq" : "/mcq");
}
export default function Moved() {
  return null;
}
