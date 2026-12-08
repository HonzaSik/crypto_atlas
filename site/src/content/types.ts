// Content schema shared by chapter question banks and the app.
// All string fields are Markdown with $inline$ / $$block$$ KaTeX math.

/** Exam question categories, mirroring the official exam description (PV079_2026_Exams.pdf). */
export type Category =
  | 'principle' // general principles – why session keys, why hybrid encryption
  | 'definition' // concept definitions
  | 'compare' // compare/contrast
  | 'property' // security properties / property requirements
  | 'protocol' // protocol assessment – attacks (replay, MITM) and fixes
  | 'model' // security models – attacker capabilities and assumptions
  | 'calculation' // security levels, entropy, attack complexity
  | 'formula' // formulas and operations – e.g. encryption/decryption in modes
  | 'application' // selecting suitable constructions in practice

export type Difficulty = 1 | 2 | 3

interface Base {
  /** Globally unique, prefixed with chapter slug: e.g. "rng-01" */
  id: string
  prompt: string
  category: Category
  difficulty: Difficulty
}

/** Multiple choice. `answer` is the index (or indices for multi-select) into options. */
export interface McqQuestion extends Base {
  type: 'mcq'
  options: string[]
  answer: number | number[]
  explanation: string
}

export interface TrueFalseQuestion extends Base {
  type: 'tf'
  answer: boolean
  explanation: string
}

/** Exam-style open question: user writes an answer, then self-grades against keyPoints. */
export interface OpenQuestion extends Base {
  type: 'open'
  points: number
  /** Short, to-the-point answer as expected at the exam. */
  modelAnswer: string
  /** Rubric: each item is something a grader looks for. Points split evenly across items. */
  keyPoints: string[]
}

/** Calculation with a numeric result. */
export interface NumericQuestion extends Base {
  type: 'numeric'
  answer: number
  /** Absolute tolerance, default 0. */
  tolerance?: number
  unit?: string
  explanation: string
}

export type Question = McqQuestion | TrueFalseQuestion | OpenQuestion | NumericQuestion

export interface Flashcard {
  id: string
  front: string
  back: string
}

export interface ChapterBank {
  questions: Question[]
  flashcards: Flashcard[]
}

export interface ChapterMeta {
  slug: string
  number: number
  title: string
  short: string
  description: string
  /** Source PDFs (relative to repo root) the chapter is based on. */
  sources: string[]
}
