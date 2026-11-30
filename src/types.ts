export interface FallacyDef {
  id: string;
  label: string;
  en: string;
  short: string;
  longer: string;
}

export type CaseType = "history" | "fiction";

export type StepKind =
  | "background"
  | "data"
  | "assumption"
  | "inference"
  | "decision";

export interface Step {
  id: string;
  index: number;
  kind: StepKind;
  evidenceIds: string[];
  text: string;
  isFlawed?: boolean;
}

export interface EvidenceItem {
  id: string;
  label: string;
  type: "table" | "diagram" | "quote" | "timeline" | "image";
  preview: string;
  content: string[];
  note?: string;
}

export interface SourceRef {
  title: string;
  author?: string;
  org?: string;
  url: string;
}

export interface CaseInsight {
  caseId: string;
  headline: string;
  method: string;
  recognition: string[];
  impact: string;
  uncertainty: string;
  sources: SourceRef[];
}

export interface Case {
  id: string;
  type: CaseType;
  hall: string;
  title: string;
  subtitle?: string;
  subject?: string;
  difficulty: "简单" | "中等" | "较难" | "困难";
  background: string;
  steps: Step[];
  evidence: EvidenceItem[];
  flawedStepId: string;
  fallacyType: string;
  whyConvincing: string;
  whatReallyHappened: string;
  correction: string;
  sources: SourceRef[];
  hints: string[];
  protectedTerms?: string[];
}

export interface Exhibition {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  caseCount: number;
  era?: string;
  tags?: string[];
  coverTone?: "warm" | "cool";
}

export interface UserAnswer {
  stepId: string | null;
  fallacyId: string | null;
}

export interface CaseResult {
  caseId: string;
  stepCorrect: boolean;
  fallacyCorrect: boolean;
  durationMs: number;
  hintsUsed: number;
  score: number;
}
