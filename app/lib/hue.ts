/** Every teacher has a colour of their own: the golden angle keeps neighbouring TSC IDs far apart. */
export const hueOf = (tscId: string) => Math.round((Number(tscId.replace(/\D/g, "")) * 137.508) % 360);
/** For an element with the class `tint-own`. */
export const hueStyle = (tscId: string) => ({ "--h": hueOf(tscId) }) as React.CSSProperties;

/** Old uploads can weigh megabytes; a 360px copy of each lives on the CDN (scripts/thumbs.py). New uploads are small already. */
export const lightPhoto = (url: string) => url.replace(/^(https:\/\/media\.tscmmh\.bd\/)(profile-photos\/[^?]+).*$/, "$1thumb/$2.webp");
