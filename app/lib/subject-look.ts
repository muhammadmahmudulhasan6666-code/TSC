import { Atom, Banknote, BookOpen, Briefcase, Calculator, ChartLine, Cpu, Dna, FlaskConical, Globe, HardHat, Landmark, Languages, Map, Palette, ReceiptText, Scale, Stethoscope } from "lucide-react";

/** The drawing and colour of every subject. */
export const SUBJECT_LOOK: Record<string, { icon: typeof Atom; tint: "rose" | "mint" | "gold" | "violet" }> = {
  math: { icon: Calculator, tint: "gold" }, physics: { icon: Atom, tint: "violet" }, chemistry: { icon: FlaskConical, tint: "mint" }, biology: { icon: Dna, tint: "rose" }, ict: { icon: Cpu, tint: "violet" },
  bangla: { icon: BookOpen, tint: "rose" }, english: { icon: Languages, tint: "mint" }, gk: { icon: Globe, tint: "gold" },
  accounting: { icon: ReceiptText, tint: "mint" }, business: { icon: Briefcase, tint: "gold" }, finance: { icon: Banknote, tint: "violet" }, economics: { icon: ChartLine, tint: "mint" }, engineering: { icon: HardHat, tint: "gold" }, medical: { icon: Stethoscope, tint: "rose" }, unit_ka: { icon: Atom, tint: "violet" }, unit_kha: { icon: BookOpen, tint: "mint" }, unit_ga: { icon: Briefcase, tint: "gold" }, unit_gha: { icon: Globe, tint: "violet" }, unit_cha: { icon: Palette, tint: "rose" }, history: { icon: Landmark, tint: "gold" }, civics: { icon: Scale, tint: "rose" }, geography: { icon: Map, tint: "violet" },
};
