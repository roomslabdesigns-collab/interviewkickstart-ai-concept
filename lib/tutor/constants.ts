export const HANDOFF_MESSAGE = "I'm not confident about this one. I've sent it to your instructor.";

export type TutorResult = {
  handoff: boolean;
  answer: string;
  citations: { id: string; label: string }[];
  confidence: number;
  draft: string | null; // AI draft for the instructor when handed off
  mode: "ai" | "demo";
};
