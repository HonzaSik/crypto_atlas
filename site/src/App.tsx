import { MDXProvider } from '@mdx-js/react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { mdxComponents } from './components/mdx/index.tsx'
import { Layout } from './components/Layout.tsx'
import ChapterPage from './pages/ChapterPage.tsx'
import CheatSheetPage from './pages/CheatSheetPage.tsx'
import ExamPage from './pages/ExamPage.tsx'
import FlashcardsPage from './pages/FlashcardsPage.tsx'
import GlossaryPage from './pages/GlossaryPage.tsx'
import HomePage from './pages/HomePage.tsx'
import NotesPage from './pages/NotesPage.tsx'
import PracticePage from './pages/PracticePage.tsx'
import SettingsPage from './pages/SettingsPage.tsx'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="font-mono text-sm text-gold">404</p>
      <h1 className="mt-2 text-4xl">Page not found</h1>
      <p className="mt-3 text-muted">That address does not lead anywhere in the atlas.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent shadow-card hover:opacity-90">Back to home</Link>
    </div>
  )
}

export default function App() {
  return (
    <MDXProvider components={mdxComponents as never}>
      <HashRouter>
        <ScrollTop />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="chapter/:slug" element={<ChapterPage />} />
            <Route path="practice" element={<PracticePage />} />
            <Route path="flashcards" element={<FlashcardsPage />} />
            <Route path="exam" element={<ExamPage />} />
            <Route path="glossary" element={<GlossaryPage />} />
            <Route path="cheatsheet" element={<CheatSheetPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </MDXProvider>
  )
}
