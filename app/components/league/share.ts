import { toast } from "sonner";

export async function shareLink(text: string, path: string, copied: string) {
  const url = `${window.location.origin}${path}`;
  if (navigator.share) await navigator.share({ title: "TSC League", text, url }).catch(() => {});
  else {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast.success(copied);
  }
}
