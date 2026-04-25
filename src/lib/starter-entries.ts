import type { KnowledgeInput } from "@/lib/types";

export type StarterEntry = KnowledgeInput & {
  helper: string;
};

export const STARTER_ENTRIES: StarterEntry[] = [
  {
    category: "Bio",
    title: "Who is Jahnavi?",
    body:
      "Jahnavi is a [role, discipline, or identity]. She is currently focused on [what you are building, studying, or exploring]. People usually describe her as [two or three qualities]. She cares a lot about [themes, causes, or creative interests].",
    isPublic: true,
    helper: "Start with your short intro and current focus.",
  },
  {
    category: "Resume",
    title: "Career snapshot",
    body:
      "Jahnavi has worked on [types of work, internships, research, jobs, or freelance projects]. Her strongest areas are [skills or domains]. She has experience with [tools, stacks, platforms, or industries]. A few standout strengths are [strengths].",
    isPublic: true,
    helper: "Keep this factual and recruiter-friendly.",
  },
  {
    category: "Projects",
    title: "Project: [Project name]",
    body:
      "This project is called [project name]. Jahnavi built it to solve [problem or goal]. She was responsible for [what you designed, coded, researched, or shipped]. The stack or medium included [tools]. A result or lesson from the project was [impact or insight].",
    isPublic: true,
    helper: "Create one separate entry per important project.",
  },
  {
    category: "Skills",
    title: "Strengths and tools",
    body:
      "Jahnavi is strongest at [top strengths]. She is comfortable with [languages, frameworks, design tools, or workflows]. She is especially good at [problem-solving style, communication style, product taste, or technical depth].",
    isPublic: true,
    helper: "Use this for your capabilities and working strengths.",
  },
  {
    category: "Hobbies",
    title: "Interests outside work",
    body:
      "Outside of work, Jahnavi enjoys [hobbies, interests, or rituals]. She tends to be drawn to [aesthetics, communities, topics, or habits]. These interests influence the way she thinks about [creativity, technology, life, or collaboration].",
    isPublic: true,
    helper: "This helps the bot sound more human and rounded.",
  },
  {
    category: "Preferences",
    title: "How Jahnavi likes to work",
    body:
      "Jahnavi prefers [communication style, pace, or team habits]. She values [qualities in collaborators or projects]. She does her best work when [conditions]. She tries to avoid [frustrations, anti-patterns, or work styles that do not fit].",
    isPublic: true,
    helper: "This helps the bot answer collaboration questions warmly.",
  },
  {
    category: "FAQ",
    title: "Common questions visitors may ask",
    body:
      "People often ask Jahnavi about [topics]. Helpful answers usually mention [facts you want surfaced often]. If someone asks about [sensitive or currently unknown areas], the bot should say [safe fallback or boundary].",
    isPublic: true,
    helper: "Use this to shape repeated answers and boundaries.",
  },
];
