/** What the Quiz Vault plays. */
export const SUBJECTS = ["math", "physics", "chemistry", "biology", "ict", "bangla", "english", "gk"];
/** Everything the question bank holds. */
export const BANK = [...SUBJECTS, "accounting", "business", "finance", "economics", "history", "civics", "geography"];
/** Past papers of university entrance exams are kept under "admission". */
/** Practice for one goal: how many questions of each subject every ten hold, close to the real paper. */
export const TRACKS: Record<string, [subject: string, n: number][]> = {
  engineering: [["math", 4], ["physics", 3], ["chemistry", 3]],
  medical: [["biology", 4], ["chemistry", 3], ["physics", 1], ["english", 1], ["gk", 1]],
  unit_ka: [["physics", 3], ["chemistry", 3], ["math", 2], ["biology", 2]],
  unit_kha: [["bangla", 4], ["english", 3], ["gk", 3]],
  unit_ga: [["english", 3], ["accounting", 3], ["business", 2], ["finance", 1], ["bangla", 1]],
  unit_gha: [["bangla", 3], ["english", 3], ["gk", 4]],
  unit_cha: [["gk", 5], ["bangla", 3], ["english", 2]],
};
export const MCQ_SUBJECTS = [...BANK, "admission", ...Object.keys(TRACKS)];
