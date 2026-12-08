import { Download, RotateCcw, Upload } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '../components/ui/Button.tsx'
import { Card } from '../components/ui/Card.tsx'
import { downloadProgress, importProgress, resetProgress } from '../lib/progress.ts'
import { toast } from '../lib/toast.ts'

export default function SettingsPage() {
  const file = useRef<HTMLInputElement>(null)
  const onFile = async (f?: File) => {
    if (!f) return
    try { importProgress(await f.text()); toast('Progress imported') } catch (e) { toast(`Import failed: ${(e as Error).message}`, 5000) }
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-4xl">Settings &amp; about</h1>
      <Card className="space-y-3 p-5">
        <h2 className="smallcaps text-muted">Your progress</h2>
        <p className="text-sm text-muted">Stored only in this browser (localStorage). Export a backup to move it between devices.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={downloadProgress}><Download size={14} /> Export JSON</Button>
          <Button onClick={() => file.current?.click()}><Upload size={14} /> Import JSON</Button>
          <Button onClick={() => { if (confirm('Delete all progress, flashcard boxes and exam history?')) { resetProgress(); toast('Progress reset') } }}><RotateCcw size={14} /> Reset all</Button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
        </div>
      </Card>
      <Card className="space-y-2 p-5 text-sm">
        <h2 className="smallcaps text-muted">About</h2>
        <p className="text-muted">PV079 Applied Crypto Atlas: unofficial study material for the Masaryk University course PV079 Applied Cryptography, built from lecture slides and the Handbook of Applied Cryptography (<a className="text-accent underline" href="https://cacr.uwaterloo.ca/hac/" target="_blank" rel="noreferrer">cacr.uwaterloo.ca/hac</a>). Verify anything critical against the official slides.</p>
      </Card>
    </div>
  )
}
