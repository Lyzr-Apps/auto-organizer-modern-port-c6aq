'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  FiFolder,
  FiFolderPlus,
  FiFile,
  FiFileText,
  FiImage,
  FiCode,
  FiArchive,
  FiGrid,
  FiCopy,
  FiDownload,
  FiPlus,
  FiChevronRight,
  FiChevronDown,
  FiClock,
  FiTrash2,
  FiLoader,
  FiCheck,
  FiAlertCircle,
  FiLayers,
  FiActivity,
  FiHash,
  FiArrowRight,
  FiX,
  FiMenu,
} from 'react-icons/fi'
import { VscFilePdf } from 'react-icons/vsc'

// ============================================================
// Types
// ============================================================

interface FileItem {
  originalName: string
  targetPath: string
  fileType: string
  category: string
  suggestedName: string
}

interface FolderItem {
  name: string
  path: string
  fileCount: number
  files: FileItem[]
}

interface CategoryItem {
  name: string
  count: number
}

interface SummaryData {
  totalFiles: number
  categories: CategoryItem[]
  organizationDate: string
}

interface AgentResponse {
  folders: FolderItem[]
  summary: SummaryData
}

interface Session {
  id: string
  date: string
  inputText: string
  preferences: { groupByType: boolean; suggestRenames: boolean }
  result: AgentResponse | null
  fileCount: number
}

// ============================================================
// Constants
// ============================================================

const AGENT_ID = '699964a02361782dde9da38e'
const STORAGE_KEY = 'filesort_sessions'
const MAX_SESSIONS = 20

// ============================================================
// Sample Data
// ============================================================

const SAMPLE_INPUT = `quarterly_report_Q3_2024.pdf
meeting_notes_jan15.docx
budget_2024_final.xlsx
team_photo_retreat.jpg
logo_draft_v3.png
app_backend_server.py
index.html
styles.css
client_contract_smith.pdf
invoice_0042.pdf
presentation_Q4_goals.pptx
database_backup_nov.zip
profile_pic_sarah.jpeg
README.md
analytics_dashboard.tsx
expense_report_oct.xlsx
screenshot_2024-01-20.png
project_proposal_draft2.docx
vacation_photo_beach.jpg
config.json`

const SAMPLE_RESULT: AgentResponse = {
  folders: [
    {
      name: 'Documents/PDFs',
      path: '/Documents/PDFs',
      fileCount: 3,
      files: [
        { originalName: 'quarterly_report_Q3_2024.pdf', targetPath: '/Documents/PDFs/quarterly_report_Q3_2024.pdf', fileType: 'pdf', category: 'Documents', suggestedName: 'Q3-2024-Quarterly-Report.pdf' },
        { originalName: 'client_contract_smith.pdf', targetPath: '/Documents/PDFs/client_contract_smith.pdf', fileType: 'pdf', category: 'Documents', suggestedName: 'Contract-Smith-Client.pdf' },
        { originalName: 'invoice_0042.pdf', targetPath: '/Documents/PDFs/invoice_0042.pdf', fileType: 'pdf', category: 'Documents', suggestedName: 'Invoice-0042.pdf' },
      ],
    },
    {
      name: 'Documents/Word',
      path: '/Documents/Word',
      fileCount: 2,
      files: [
        { originalName: 'meeting_notes_jan15.docx', targetPath: '/Documents/Word/meeting_notes_jan15.docx', fileType: 'docx', category: 'Documents', suggestedName: 'Meeting-Notes-Jan-15.docx' },
        { originalName: 'project_proposal_draft2.docx', targetPath: '/Documents/Word/project_proposal_draft2.docx', fileType: 'docx', category: 'Documents', suggestedName: 'Project-Proposal-v2.docx' },
      ],
    },
    {
      name: 'Documents/Spreadsheets',
      path: '/Documents/Spreadsheets',
      fileCount: 2,
      files: [
        { originalName: 'budget_2024_final.xlsx', targetPath: '/Documents/Spreadsheets/budget_2024_final.xlsx', fileType: 'xlsx', category: 'Documents', suggestedName: 'Budget-2024-Final.xlsx' },
        { originalName: 'expense_report_oct.xlsx', targetPath: '/Documents/Spreadsheets/expense_report_oct.xlsx', fileType: 'xlsx', category: 'Documents', suggestedName: 'Expense-Report-October.xlsx' },
      ],
    },
    {
      name: 'Documents/Presentations',
      path: '/Documents/Presentations',
      fileCount: 1,
      files: [
        { originalName: 'presentation_Q4_goals.pptx', targetPath: '/Documents/Presentations/presentation_Q4_goals.pptx', fileType: 'pptx', category: 'Documents', suggestedName: 'Q4-Goals-Presentation.pptx' },
      ],
    },
    {
      name: 'Images/Photos',
      path: '/Images/Photos',
      fileCount: 3,
      files: [
        { originalName: 'team_photo_retreat.jpg', targetPath: '/Images/Photos/team_photo_retreat.jpg', fileType: 'jpg', category: 'Images', suggestedName: 'Team-Retreat-Photo.jpg' },
        { originalName: 'profile_pic_sarah.jpeg', targetPath: '/Images/Photos/profile_pic_sarah.jpeg', fileType: 'jpeg', category: 'Images', suggestedName: 'Profile-Sarah.jpeg' },
        { originalName: 'vacation_photo_beach.jpg', targetPath: '/Images/Photos/vacation_photo_beach.jpg', fileType: 'jpg', category: 'Images', suggestedName: 'Vacation-Beach.jpg' },
      ],
    },
    {
      name: 'Images/Graphics',
      path: '/Images/Graphics',
      fileCount: 2,
      files: [
        { originalName: 'logo_draft_v3.png', targetPath: '/Images/Graphics/logo_draft_v3.png', fileType: 'png', category: 'Images', suggestedName: 'Logo-Draft-v3.png' },
        { originalName: 'screenshot_2024-01-20.png', targetPath: '/Images/Graphics/screenshot_2024-01-20.png', fileType: 'png', category: 'Images', suggestedName: 'Screenshot-2024-01-20.png' },
      ],
    },
    {
      name: 'Code/Frontend',
      path: '/Code/Frontend',
      fileCount: 3,
      files: [
        { originalName: 'index.html', targetPath: '/Code/Frontend/index.html', fileType: 'html', category: 'Code', suggestedName: 'index.html' },
        { originalName: 'styles.css', targetPath: '/Code/Frontend/styles.css', fileType: 'css', category: 'Code', suggestedName: 'styles.css' },
        { originalName: 'analytics_dashboard.tsx', targetPath: '/Code/Frontend/analytics_dashboard.tsx', fileType: 'tsx', category: 'Code', suggestedName: 'AnalyticsDashboard.tsx' },
      ],
    },
    {
      name: 'Code/Backend',
      path: '/Code/Backend',
      fileCount: 1,
      files: [
        { originalName: 'app_backend_server.py', targetPath: '/Code/Backend/app_backend_server.py', fileType: 'py', category: 'Code', suggestedName: 'backend-server.py' },
      ],
    },
    {
      name: 'Code/Config',
      path: '/Code/Config',
      fileCount: 2,
      files: [
        { originalName: 'README.md', targetPath: '/Code/Config/README.md', fileType: 'md', category: 'Code', suggestedName: 'README.md' },
        { originalName: 'config.json', targetPath: '/Code/Config/config.json', fileType: 'json', category: 'Code', suggestedName: 'config.json' },
      ],
    },
    {
      name: 'Archives',
      path: '/Archives',
      fileCount: 1,
      files: [
        { originalName: 'database_backup_nov.zip', targetPath: '/Archives/database_backup_nov.zip', fileType: 'zip', category: 'Archives', suggestedName: 'DB-Backup-November.zip' },
      ],
    },
  ],
  summary: {
    totalFiles: 20,
    categories: [
      { name: 'Documents', count: 8 },
      { name: 'Images', count: 5 },
      { name: 'Code', count: 6 },
      { name: 'Archives', count: 1 },
    ],
    organizationDate: '2024-11-15',
  },
}

// ============================================================
// Helpers
// ============================================================

function getFileIcon(fileType: string) {
  const type = (fileType ?? '').toLowerCase()
  if (type === 'pdf') return <VscFilePdf className="w-4 h-4 text-red-500" />
  if (['doc', 'docx'].includes(type)) return <FiFileText className="w-4 h-4 text-blue-500" />
  if (['xls', 'xlsx', 'csv'].includes(type)) return <FiGrid className="w-4 h-4 text-green-600" />
  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp'].includes(type)) return <FiImage className="w-4 h-4 text-purple-500" />
  if (['zip', 'rar', 'tar', 'gz', '7z'].includes(type)) return <FiArchive className="w-4 h-4 text-amber-600" />
  if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'go', 'rs', 'rb', 'php', 'html', 'css', 'scss', 'json', 'xml', 'yaml', 'yml', 'md', 'sh'].includes(type)) return <FiCode className="w-4 h-4 text-teal-500" />
  if (['ppt', 'pptx'].includes(type)) return <FiLayers className="w-4 h-4 text-orange-500" />
  return <FiFile className="w-4 h-4 text-muted-foreground" />
}

function getCategoryColor(category: string): string {
  const cat = (category ?? '').toLowerCase()
  if (cat.includes('document')) return 'bg-blue-100 text-blue-700 border-blue-200'
  if (cat.includes('image')) return 'bg-purple-100 text-purple-700 border-purple-200'
  if (cat.includes('code')) return 'bg-teal-100 text-teal-700 border-teal-200'
  if (cat.includes('archive')) return 'bg-amber-100 text-amber-700 border-amber-200'
  if (cat.includes('presentation')) return 'bg-orange-100 text-orange-700 border-orange-200'
  return 'bg-secondary text-secondary-foreground'
}

function generateSessionId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr
  }
}

function buildMarkdown(data: AgentResponse): string {
  let md = '# FileSort Organization Plan\n\n'
  if (data?.summary) {
    md += `**Total Files:** ${data.summary.totalFiles ?? 0}\n`
    md += `**Date:** ${data.summary.organizationDate ?? 'N/A'}\n\n`
    if (Array.isArray(data.summary.categories)) {
      md += '## Categories\n\n'
      data.summary.categories.forEach((c) => {
        md += `- **${c?.name ?? 'Unknown'}**: ${c?.count ?? 0} files\n`
      })
      md += '\n'
    }
  }
  if (Array.isArray(data?.folders)) {
    md += '## Folder Structure\n\n'
    data.folders.forEach((folder) => {
      md += `### ${folder?.name ?? 'Unknown'} (${folder?.fileCount ?? 0} files)\n\n`
      md += `Path: \`${folder?.path ?? 'N/A'}\`\n\n`
      if (Array.isArray(folder?.files)) {
        md += '| Original Name | Suggested Name | Type |\n'
        md += '|---|---|---|\n'
        folder.files.forEach((file) => {
          md += `| ${file?.originalName ?? ''} | ${file?.suggestedName ?? ''} | ${file?.fileType ?? ''} |\n`
        })
        md += '\n'
      }
    })
  }
  return md
}

function buildClipboardText(data: AgentResponse): string {
  let text = 'FileSort Organization Plan\n'
  text += '='.repeat(30) + '\n\n'
  if (data?.summary) {
    text += `Total Files: ${data.summary.totalFiles ?? 0}\n`
    text += `Date: ${data.summary.organizationDate ?? 'N/A'}\n\n`
  }
  if (Array.isArray(data?.folders)) {
    data.folders.forEach((folder) => {
      text += `[${folder?.name ?? 'Unknown'}] (${folder?.fileCount ?? 0} files)\n`
      if (Array.isArray(folder?.files)) {
        folder.files.forEach((file) => {
          const renamed = file?.suggestedName && file.suggestedName !== file.originalName
            ? ` -> ${file.suggestedName}` : ''
          text += `  - ${file?.originalName ?? 'Unknown'}${renamed}\n`
        })
      }
      text += '\n'
    })
  }
  return text
}

// ============================================================
// Error Boundary
// ============================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// Sub-Components
// ============================================================

function FolderTreeNode({
  folder,
  suggestRenames,
}: {
  folder: FolderItem
  suggestRenames: boolean
}) {
  const [isOpen, setIsOpen] = useState(true)
  const files = Array.isArray(folder?.files) ? folder.files : []

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <button className="flex items-center gap-2 w-full px-3 py-2.5 rounded-xl hover:bg-accent/60 transition-colors text-left group">
          {isOpen ? (
            <FiChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <FiChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          )}
          {isOpen ? (
            <FiFolderPlus className="w-5 h-5 text-amber-500 flex-shrink-0" />
          ) : (
            <FiFolder className="w-5 h-5 text-amber-500 flex-shrink-0" />
          )}
          <span className="font-medium text-sm text-foreground tracking-tight flex-1 truncate">
            {folder?.name ?? 'Unknown Folder'}
          </span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 font-mono">
            {folder?.fileCount ?? files.length}
          </Badge>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-6 pl-4 border-l border-border/60 space-y-0.5 pb-1">
          {files.map((file, idx) => (
            <div
              key={`${file?.originalName ?? idx}-${idx}`}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-accent/40 transition-colors group"
            >
              {getFileIcon(file?.fileType ?? '')}
              <div className="flex-1 min-w-0">
                <span className="text-sm font-mono text-foreground truncate block">
                  {file?.originalName ?? 'Unknown'}
                </span>
                {suggestRenames && file?.suggestedName && file.suggestedName !== file.originalName && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <FiArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-xs font-mono text-primary/70 truncate">
                      {file.suggestedName}
                    </span>
                  </div>
                )}
              </div>
              <span className="text-[10px] uppercase font-mono text-muted-foreground tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
                {file?.fileType ?? ''}
              </span>
            </div>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function SummaryBar({ summary }: { summary: SummaryData | null | undefined }) {
  const categories = Array.isArray(summary?.categories) ? summary.categories : []
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl bg-accent/40 border border-border/50">
      <div className="flex items-center gap-2">
        <FiHash className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">
          {summary?.totalFiles ?? 0}
        </span>
        <span className="text-sm text-muted-foreground">files</span>
      </div>
      <Separator orientation="vertical" className="h-5" />
      {categories.map((cat, i) => (
        <Badge key={`${cat?.name ?? i}-${i}`} variant="secondary" className={cn('text-xs font-medium', getCategoryColor(cat?.name ?? ''))}>
          {cat?.name ?? 'Other'}: {cat?.count ?? 0}
        </Badge>
      ))}
      {summary?.organizationDate && (
        <>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FiClock className="w-3.5 h-3.5" />
            {summary.organizationDate}
          </div>
        </>
      )}
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
      <div className="space-y-3 ml-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-48" />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
      <div className="space-y-3 ml-8">
        {[1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-52" />
          </div>
        ))}
      </div>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex items-center gap-3">
        <Skeleton className="h-5 w-5 rounded" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
      <div className="space-y-3 ml-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-44" />
          </div>
        ))}
      </div>
    </div>
  )
}

function SessionItem({
  session,
  isActive,
  onSelect,
  onDelete,
}: {
  session: Session
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-full text-left px-3 py-2.5 rounded-xl transition-all group relative',
        isActive
          ? 'bg-accent border border-border shadow-sm'
          : 'hover:bg-accent/50'
      )}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">
          {formatDate(session.date)}
        </span>
        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-mono">
          {session.fileCount}
        </Badge>
      </div>
      <p className="text-xs text-foreground/80 line-clamp-2 font-mono leading-relaxed pr-5">
        {session.inputText.split('\n').slice(0, 3).join(', ')}
      </p>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
        aria-label="Delete session"
      >
        <FiTrash2 className="w-3 h-3" />
      </button>
    </button>
  )
}

function AgentStatusCard({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  return (
    <div className="px-3 py-2.5 rounded-xl border border-border/50 bg-card/50">
      <div className="flex items-center gap-2 mb-1.5">
        <FiActivity className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Agent Status</span>
      </div>
      <div className="flex items-center gap-2">
        <div className={cn('w-2 h-2 rounded-full flex-shrink-0', loading && activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
        <span className="text-xs text-foreground font-medium truncate">File Organizer</span>
      </div>
      <p className="text-[10px] text-muted-foreground mt-1">
        {loading ? 'Processing file list...' : 'Idle -- ready'}
      </p>
    </div>
  )
}

// ============================================================
// Main Page
// ============================================================

export default function Page() {
  // State
  const [inputText, setInputText] = useState('')
  const [groupByType, setGroupByType] = useState(true)
  const [suggestRenames, setSuggestRenames] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [result, setResult] = useState<AgentResponse | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Computed
  const fileCount = inputText.split('\n').filter((l) => l.trim().length > 0).length

  // Load sessions from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setSessions(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Save sessions to localStorage
  const saveSessions = useCallback((updated: Session[]) => {
    const trimmed = updated.slice(0, MAX_SESSIONS)
    setSessions(trimmed)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
    } catch {
      // ignore
    }
  }, [])

  // Handle sample mode toggle
  useEffect(() => {
    if (sampleMode) {
      setInputText(SAMPLE_INPUT)
      setResult(SAMPLE_RESULT)
      setSuggestRenames(true)
      setErrorMsg(null)
    } else {
      setInputText('')
      setResult(null)
      setSuggestRenames(false)
      setErrorMsg(null)
    }
  }, [sampleMode])

  // Organize files
  const handleOrganize = useCallback(async () => {
    if (!inputText.trim()) return
    setLoading(true)
    setErrorMsg(null)
    setResult(null)
    setActiveAgentId(AGENT_ID)

    const message = [
      `Please organize the following files${groupByType ? ' grouped by file type' : ''}${suggestRenames ? ' with rename suggestions' : ''}:`,
      '',
      inputText.trim(),
    ].join('\n')

    try {
      const response = await callAIAgent(message, AGENT_ID, {
        user_id: 'user',
        session_id: activeSessionId ?? generateSessionId(),
      })

      if (response.success) {
        let parsedData = response?.response?.result
        if (typeof parsedData === 'string') {
          try {
            parsedData = JSON.parse(parsedData)
          } catch {
            const jsonMatch = (parsedData as string).match(/\{[\s\S]*\}/)
            if (jsonMatch) {
              try {
                parsedData = JSON.parse(jsonMatch[0])
              } catch {
                setErrorMsg('Could not parse the agent response. Please try again.')
                setLoading(false)
                setActiveAgentId(null)
                return
              }
            } else {
              setErrorMsg('The agent returned a text response instead of structured data. Please try again.')
              setLoading(false)
              setActiveAgentId(null)
              return
            }
          }
        }

        const agentResult = parsedData as AgentResponse
        setResult(agentResult)

        // Save session
        const newSession: Session = {
          id: generateSessionId(),
          date: new Date().toISOString(),
          inputText: inputText.trim(),
          preferences: { groupByType, suggestRenames },
          result: agentResult,
          fileCount,
        }
        setActiveSessionId(newSession.id)
        saveSessions([newSession, ...sessions])
      } else {
        setErrorMsg(response?.error ?? 'Failed to organize files. Please try again.')
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [inputText, groupByType, suggestRenames, activeSessionId, fileCount, sessions, saveSessions])

  // Session select
  const handleSelectSession = useCallback((session: Session) => {
    setActiveSessionId(session.id)
    setInputText(session.inputText)
    setGroupByType(session.preferences.groupByType)
    setSuggestRenames(session.preferences.suggestRenames)
    setResult(session.result)
    setErrorMsg(null)
    setSampleMode(false)
    setSidebarOpen(false)
  }, [])

  // Delete session
  const handleDeleteSession = useCallback((sessionId: string) => {
    const updated = sessions.filter((s) => s.id !== sessionId)
    saveSessions(updated)
    if (activeSessionId === sessionId) {
      setActiveSessionId(null)
    }
  }, [sessions, saveSessions, activeSessionId])

  // New session
  const handleNewSession = useCallback(() => {
    setActiveSessionId(null)
    setInputText('')
    setResult(null)
    setErrorMsg(null)
    setSampleMode(false)
    setSidebarOpen(false)
    textareaRef.current?.focus()
  }, [])

  // Copy to clipboard
  const handleCopy = useCallback(async () => {
    if (!result) return
    const text = buildClipboardText(result)
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  // Download markdown
  const handleDownload = useCallback(() => {
    if (!result) return
    const md = buildMarkdown(result)
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'filesort-organization-plan.md'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [result])

  const folders = Array.isArray(result?.folders) ? result.folders : []
  const hasResult = folders.length > 0

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans" style={{ letterSpacing: '-0.01em', lineHeight: '1.55', backgroundImage: 'linear-gradient(135deg, hsl(210, 20%, 97%) 0%, hsl(220, 25%, 95%) 35%, hsl(200, 20%, 96%) 70%, hsl(230, 15%, 97%) 100%)' }}>
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 z-30 h-14 border-b border-border/60 bg-white/75 backdrop-blur-md">
          <div className="flex items-center justify-between h-full px-4 md:px-6">
            <div className="flex items-center gap-3">
              {/* Mobile sidebar toggle */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-1.5 rounded-lg hover:bg-accent transition-colors"
                aria-label="Toggle sidebar"
              >
                <FiMenu className="w-5 h-5 text-foreground" />
              </button>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm">
                  <FiFolder className="w-4 h-4 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-base font-semibold text-foreground tracking-tight leading-none">
                    FileSort
                  </h1>
                  <p className="text-[10px] text-muted-foreground tracking-wide uppercase mt-0.5">
                    Automatic File Organizer
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none hidden sm:block">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={sampleMode}
                onCheckedChange={setSampleMode}
              />
            </div>
          </div>
        </header>

        {/* Layout container */}
        <div className="flex pt-14 min-h-screen">
          {/* Sidebar overlay for mobile */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 bg-black/20 z-20 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside className={cn(
            'fixed md:sticky top-14 left-0 z-20 w-[260px] h-[calc(100vh-3.5rem)] border-r border-border/60 bg-white/60 backdrop-blur-md flex flex-col transition-transform duration-200',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          )}>
            <div className="p-3">
              <Button
                variant="outline"
                className="w-full justify-start gap-2 rounded-xl h-9 text-sm"
                onClick={handleNewSession}
              >
                <FiPlus className="w-4 h-4" />
                New Session
              </Button>
            </div>
            <Separator />
            <div className="px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                History
              </span>
            </div>
            <ScrollArea className="flex-1 px-2">
              <div className="space-y-1 pb-4">
                {sessions.length === 0 ? (
                  <div className="text-center py-8 px-4">
                    <FiClock className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">
                      No sessions yet. Organize some files to see your history here.
                    </p>
                  </div>
                ) : (
                  sessions.map((session) => (
                    <SessionItem
                      key={session.id}
                      session={session}
                      isActive={activeSessionId === session.id}
                      onSelect={() => handleSelectSession(session)}
                      onDelete={() => handleDeleteSession(session.id)}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
            <div className="p-3 border-t border-border/50">
              <AgentStatusCard activeAgentId={activeAgentId} loading={loading} />
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full">
            {/* Input Card */}
            <Card className="rounded-2xl shadow-md border-border/50 bg-white/80 backdrop-blur-sm mb-6">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FiFileText className="w-4 h-4 text-primary" />
                  File List
                  {fileCount > 0 && (
                    <Badge variant="secondary" className="ml-auto font-mono text-[10px]">
                      {fileCount} {fileCount === 1 ? 'file' : 'files'} detected
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  ref={textareaRef}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={'Paste your file names here, one per line...\n\nExample:\nquarterly_report_Q3.pdf\nmeeting_notes.docx\nteam_photo.jpg\nbudget_2024.xlsx'}
                  className="min-h-[160px] font-mono text-sm rounded-xl border-border/60 bg-background/50 resize-y"
                  disabled={loading}
                />
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="group-by-type"
                      checked={groupByType}
                      onCheckedChange={setGroupByType}
                      disabled={loading}
                    />
                    <Label htmlFor="group-by-type" className="text-sm text-foreground cursor-pointer select-none">
                      Group by type
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="suggest-renames"
                      checked={suggestRenames}
                      onCheckedChange={setSuggestRenames}
                      disabled={loading}
                    />
                    <Label htmlFor="suggest-renames" className="text-sm text-foreground cursor-pointer select-none">
                      Suggest renames
                    </Label>
                  </div>
                  <div className="flex-1" />
                  <Button
                    onClick={handleOrganize}
                    disabled={loading || fileCount === 0}
                    className="rounded-xl gap-2 px-6 shadow-sm"
                  >
                    {loading ? (
                      <>
                        <FiLoader className="w-4 h-4 animate-spin" />
                        Organizing...
                      </>
                    ) : (
                      <>
                        <FiLayers className="w-4 h-4" />
                        Organize Files
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Error */}
            {errorMsg && (
              <div className="flex items-start gap-3 p-4 mb-6 rounded-2xl border border-destructive/30 bg-destructive/5 text-sm text-destructive">
                <FiAlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium">Organization failed</p>
                  <p className="text-xs mt-0.5 opacity-80">{errorMsg}</p>
                </div>
                <button onClick={() => setErrorMsg(null)} className="p-1 rounded hover:bg-destructive/10 transition-colors flex-shrink-0">
                  <FiX className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <Card className="rounded-2xl shadow-md border-border/50 bg-white/80 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <FiLoader className="w-4 h-4 animate-spin text-primary" />
                    Analyzing files...
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <LoadingSkeleton />
                </CardContent>
              </Card>
            )}

            {/* Empty State */}
            {!loading && !hasResult && !errorMsg && (
              <Card className="rounded-2xl shadow-md border-border/50 bg-white/60 backdrop-blur-sm">
                <CardContent className="py-16 text-center">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-accent/60 flex items-center justify-center">
                    <FiFolder className="w-10 h-10 text-muted-foreground/40" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-1 tracking-tight">
                    Ready to organize
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    Paste your file names above and click Organize. FileSort will analyze them and create a logical folder structure.
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Result State */}
            {!loading && hasResult && (
              <Card className="rounded-2xl shadow-md border-border/50 bg-white/80 backdrop-blur-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <FiFolderPlus className="w-4 h-4 text-primary" />
                      Organization Plan
                    </CardTitle>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCopy}
                        className="h-8 gap-1.5 text-xs rounded-lg"
                      >
                        {copied ? (
                          <>
                            <FiCheck className="w-3.5 h-3.5 text-green-600" />
                            <span className="text-green-600">Copied!</span>
                          </>
                        ) : (
                          <>
                            <FiCopy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownload}
                        className="h-8 gap-1.5 text-xs rounded-lg"
                      >
                        <FiDownload className="w-3.5 h-3.5" />
                        Download .md
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Summary */}
                  <SummaryBar summary={result?.summary} />

                  {/* Folder Tree */}
                  <div className="space-y-0.5">
                    {folders.map((folder, idx) => (
                      <FolderTreeNode
                        key={`${folder?.path ?? idx}-${idx}`}
                        folder={folder}
                        suggestRenames={suggestRenames}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
