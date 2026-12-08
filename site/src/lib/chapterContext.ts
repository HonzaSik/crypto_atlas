import { createContext, useContext } from 'react'
import type { ChapterBank } from '../content/types.ts'

export interface ChapterCtx { slug: string; bank: ChapterBank | null }
export const ChapterContext = createContext<ChapterCtx>({ slug: '', bank: null })
export const useChapterCtx = () => useContext(ChapterContext)
