# Content guide – PV079 Applied Cryptography study site

This is the contract between content writers and the app. Writers produce files; the app renders them.

## Files per chapter

```
src/content/chapters/<slug>/index.mdx      # the study text
src/content/chapters/<slug>/questions.ts   # question bank + flashcards
```

Slugs, titles and sources are fixed in `src/content/chapters.ts`. Do not edit that file.

The chapter title (H1) is rendered by the app from `chapters.ts`: **do not write an H1** in `index.mdx`.
Start with an intro paragraph, then `##` sections and `###` subsections. `##`/`###` headings feed the
table of contents, so keep them short (≤ 6 words).

## Validation (run before you finish)

```
node scripts/check-mdx.mjs src/content/chapters/<slug>/index.mdx
node scripts/check-banks.ts <slug>
```

Both must pass with no errors.

## MDX rules (MDX is stricter than Markdown)

- `<` followed by a letter starts a JSX tag. In prose write `&lt;` or put comparisons in math: `$a < b$`.
- `{` and `}` in prose start a JS expression. Escape as `\{` `\}` or put them in math/inline code.
- Math: `$inline$` and `$$ block $$` (KaTeX). Block math: put `$$` on its own lines.
- Inline code and fenced code blocks are safe for any characters.
- GFM tables, task lists, strikethrough, footnotes work.
- Components below are available **globally – do not import them**.
- JSX props: strings `title="..."`, everything else in braces: `ids={["rng-03","rng-04"]}`.
- Markdown inside a component needs a blank line after the opening tag and before the closing tag:

```mdx
<Callout type="exam" title="Exam trap">

Rijndael supports block sizes 128/160/192/224/256 bits; **AES fixes the block to 128 bits**.

</Callout>
```

## Diagrams: Mermaid code fences

Use fenced code with language `mermaid`. Prefer `sequenceDiagram` for protocols and `flowchart LR` for
constructions (Merkle–Damgård, CBC, etc.). Keep labels short; quote labels with special characters:
`A["E_K(x)"]`. Do not use HTML in labels.

````mdx
```mermaid
sequenceDiagram
  participant A as Alice
  participant B as Bob
  B->>A: r_B
  A->>B: E_K(r_B, "B")
```
````

## Components

### `<Callout type="..." title="...">` – highlighted box

`type`: `note` (default), `tip`, `warning`, `danger`, `exam` (what the exam asks / typical trap),
`example` (worked example), `history` (real-world incident). `title` optional.

### `<Definition term="Collision resistance">` – formal definition

Rendered as a card; the term is also collected into the glossary.

```mdx
<Definition term="Second-preimage resistance">

Given $m$, it is infeasible to find $m' \ne m$ with $H(m') = H(m)$.

</Definition>
```

### `<KeyPoints>` – takeaway list

Children: a Markdown bullet list. Put one at the end of each `##` section ("what to remember").

### `<Deep title="...">` – collapsible deep dive

For details beyond what the exam needs (derivations, history, extra examples). Collapsed by default.

### `<Timeline items={[...]} />` – events

```mdx
<Timeline items={[
  { year: "2008", title: "Debian OpenSSL", text: "Entropy removed → only 32 768 possible keys." },
  { year: "2010", title: "Sony PS3", text: "Reused ECDSA nonce → private key recovered." },
]} />
```

`text` is Markdown (math allowed; double backslashes inside JS strings: `"$\\frac{a}{b}$"`).

### `<Compare title="..." left="A" right="B" rows={[...]} />` – side-by-side contrast

```mdx
<Compare title="Key transport vs key agreement" left="Key transport" right="Key agreement" rows={[
  ["Who creates the key", "One party", "Both contribute"],
  ["Example", "RSA key transport", "Diffie–Hellman"],
]} />
```

Each row: `[aspect, left, right]`, cells are Markdown. Use for every compare/contrast pair the exam could ask.

### `<Quiz ids={["rng-03", "rng-07"]} />` – inline self-check

Renders the given questions from this chapter's `questions.ts` inline. Put 1 quiz with 2–4 questions after
most `##` sections. The full chapter bank is shown automatically at the end of the chapter – do not add it.

### `<Formula title="..." >` – boxed important formula with explanation

```mdx
<Formula title="Birthday bound">

$$ P[\text{collision}] \approx 1 - e^{-k^2/2N} $$

With $N = 2^n$ outputs, a collision is expected after about $2^{n/2}$ evaluations.

</Formula>
```

### Interactive widgets (use where they help; no props unless listed)

| Component | Props | Where |
|---|---|---|
| `<EntropyCalculator />` | – | RNG, passwords: charset size × length → bits; brute-force time |
| `<BirthdayCalculator />` | – | hashes, IV/nonce collisions: n bits & k samples → collision probability |
| `<XorPlayground />` | – | stream ciphers, OTP, keystream reuse ($c_1 \oplus c_2 = m_1 \oplus m_2$) |
| `<LfsrSimulator taps={[4,3]} seed="1001" />` | `taps` (1-based, Fibonacci form), `seed` bit string | LFSRs, period |
| `<ModesVisualizer />` | – | block cipher modes: ECB vs CBC vs CTR on a bitmap image |
| `<RsaToy />` | – | RSA keygen/encrypt/decrypt/sign with small primes |
| `<DiffieHellmanToy />` | – | DH with small numbers, plus MITM toggle |
| `<PowerTraceDemo />` | – | SPA on square-and-multiply: simulated trace reveals exponent bits |

## questions.ts

```ts
import type { ChapterBank } from '../../types.ts'

export default {
  questions: [
    {
      id: 'rng-01', type: 'open', category: 'principle', difficulty: 2, points: 4,
      prompt: 'Why must the ECDSA nonce $k$ never repeat?',
      modelAnswer: 'From two signatures with the same $k$ ... (short, to the point)',
      keyPoints: ['Two equations, two unknowns ($k$, $x$)', 'Solve for $k$, then private key $x$'],
    },
    { id: 'rng-02', type: 'mcq', category: 'definition', difficulty: 1,
      prompt: '...', options: ['...', '...', '...', '...'], answer: 2, explanation: '...' },
    { id: 'rng-03', type: 'tf', category: 'property', difficulty: 1,
      prompt: '...', answer: false, explanation: '...' },
    { id: 'rng-04', type: 'numeric', category: 'calculation', difficulty: 2,
      prompt: 'A password has 8 characters from 62 symbols. Entropy in bits (1 decimal)?',
      answer: 47.6, tolerance: 0.1, unit: 'bits', explanation: '$8 \\log_2 62 \\approx 47.6$' },
  ],
  flashcards: [
    { id: 'rng-f01', front: 'TRNG vs PRNG', back: '...' },
  ],
} satisfies ChapterBank
```

- Types and categories: see `src/content/types.ts`. Use all relevant categories.
- IDs: `<slug>-NN` for questions, `<slug>-fNN` for flashcards. Unique.
- **Backslashes in JS strings must be doubled**: `'$\\oplus$'`, `'$\\frac{a}{b}$'`. The checker catches most mistakes.
- Strings are Markdown; use `` `code` ``, **bold**, lists (`\n- item`) as needed.
- `mcq`: 4 options, exactly one correct unless `answer` is an array (then say "Select all that apply" in prompt). Distractors must be plausible but unambiguously wrong.
- `open`: written like the real exam – short, specific, the answer targets exactly what is asked.
  `points` 2–6. `keyPoints` = grading rubric (2–5 items), each a specific fact the grader wants.
- `numeric`: give the tolerance, unit, and a worked solution in `explanation`.

## Accuracy

Everything must be correct. Prefer the lecture slides' framing and numbers. Where slides and the book
(Handbook chapters in `additional_materials/`) differ, note it. Do not invent historical numbers, dates or
attack complexities: use only facts you find in the sources or know with certainty.
