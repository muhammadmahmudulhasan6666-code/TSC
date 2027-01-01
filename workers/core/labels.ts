// Words for profile fields and for what a complete teacher profile has. Used by the server (messages) and by the pages.
type L = { bn: string; en: string };
/** In the order an admin asks for them. */
export const ITEMS = ["photo", "bio", "university", "subjects", "area", "rate", "phone", "nid", "university_id", "media", "availability"] as const;
export const ITEM_LABEL: Record<(typeof ITEMS)[number], L> = {
  photo: { bn: "Profile ছবি", en: "Photo" }, bio: { bn: "পরিচিতি", en: "Bio" }, university: { bn: "বিশ্ববিদ্যালয় ও department", en: "University & department" }, subjects: { bn: "বিষয়", en: "Subjects" },
  area: { bn: "এলাকা ও ধরন", en: "Area & mode" }, rate: { bn: "সম্মানী", en: "Rate" }, phone: { bn: "ফোন নম্বর", en: "Phone" }, nid: { bn: "NID", en: "NID" }, university_id: { bn: "University ID", en: "University ID" },
  media: { bn: "পড়ানোর ছবি বা video", en: "Teaching photo or video" }, availability: { bn: "পড়ানোর সময়", en: "Schedule" },
};
export const FIELD_LABEL: Record<string, L> = {
  profile_photo_key: { bn: "Profile ছবি", en: "Photo" }, full_name: { bn: "নাম", en: "Name" }, gender: { bn: "লিঙ্গ", en: "Gender" }, university_name: { bn: "বিশ্ববিদ্যালয়", en: "University" }, institution_name: { bn: "প্রতিষ্ঠান", en: "Institution" },
  department: { bn: "Department", en: "Department" }, academic_year: { bn: "শিক্ষাবর্ষ", en: "Academic year" }, bio_summary: { bn: "পরিচিতি", en: "Bio" }, subjects_offered: { bn: "বিষয়", en: "Subjects" },
  teaching_level: { bn: "কোন class", en: "Levels" }, curricula: { bn: "Curriculum", en: "Curriculum" }, teaching_mode_offered: { bn: "পড়ানোর ধরন", en: "Mode" }, district: { bn: "জেলা", en: "District" }, thana: { bn: "থানা", en: "Thana" },
  experience_years: { bn: "অভিজ্ঞতা (বছর)", en: "Experience (years)" }, monthly_rate_inperson: { bn: "মাসিক সম্মানী", en: "Monthly rate" }, hourly_rate_online: { bn: "Online, প্রতি ঘণ্টা", en: "Online, per hour" }, rate_negotiable: { bn: "আলোচনা সাপেক্ষ", en: "Negotiable" },
};
export const DOC_LABEL: Record<string, L> = {
  nid: { bn: "NID", en: "NID" }, university_id: { bn: "University ID", en: "University ID" }, birth_certificate: { bn: "জন্ম সনদ", en: "Birth certificate" }, institutional_id: { bn: "প্রতিষ্ঠানের ID", en: "Institution ID" },
};

/** A guide for the price of a note, from its pages. Nobody is held to it. */
export function fairPrice(pages: number): [low: number, high: number] {
  const at = (x: number, min: number, max: number) => Math.min(Math.max(Math.round((pages * x) / 10) * 10, min), max);
  return [at(1.5, 20, 200), at(3, 30, 300)];
}
