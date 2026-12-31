import { Navigate } from "react-router";
import { useLocale } from "~/i18n";

export const meta = () => [{ title: "TSC Admin" }, { name: "robots", content: "noindex" }];

/** Old address, still in saved notifications. */
export default function AdminModeration() {
  const { href } = useLocale();
  return <Navigate to={href("/admin/verification?tab=changes")} replace />;
}
