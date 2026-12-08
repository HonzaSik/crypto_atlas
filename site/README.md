# PV079 Applied Crypto Atlas

Study site for PV079 Applied Cryptography: read chapters, then self-test (quick checks, exam-style open questions, flashcards, mock exam).

## Run

```
npm install
npm run dev      # dev server
npm run build    # tsc + vite build -> dist/ (HashRouter: works from any static host)
npx oxlint src
```

## Structure

- `src/content/` chapters (`chapters/<slug>/{index.mdx,questions.ts}`), registry `chapters.ts`, schema `types.ts`. See `CONTENT_GUIDE.md`.
- `src/lib/` progress store (localStorage, `useSyncExternalStore`), content loaders (`import.meta.glob`, lazy), theme, labels.
- `src/components/ui/` primitives (Card, Badge, Button, Tabs, ProgressRing, Widget).
- `src/components/questions/` Mcq/TrueFalse/Numeric/Open cards and `QuestionList`.
- `src/components/mdx/` MDX components (Callout, Definition, ..., code/mermaid `pre`), registered globally in `mdx/index.tsx`.
- `src/components/widgets/` interactive widgets.
- `src/pages/` routes. `src/App.tsx` router + `MDXProvider`.

## Add an MDX component or widget

1. Create the component (widgets in `src/components/widgets/`).
2. Add it to the `mdxComponents` object in `src/components/mdx/index.tsx`; MDX files then use it without imports.
3. Document it in `CONTENT_GUIDE.md`.

Glossary terms are extracted at runtime by regex from `<Definition term="...">` in each `index.mdx` (loaded with `?raw`). `vite.config.ts` skips MDX compilation for `?raw` imports.
