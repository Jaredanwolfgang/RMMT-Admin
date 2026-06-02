import { useEffect, useState, useCallback } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { api, getData } from '@/lib/api'
import type { QuestionnaireItem } from '@/types/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { GripVertical, Trash2, LoaderCircle, Plus, X, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type PageBoard = 'choice' | 'text'

type QuestionnairePage = {
  id: number
  title: string
  remark?: string | null
  index: number
  items: QuestionnaireItem[]
}

function parseParamsToOptionsAndRemark(params: string | undefined): { options: string[]; remark: string } {
  try {
    const p = typeof params === 'string' ? JSON.parse(params || '{}') : params || {}
    const options = Array.isArray(p.options) ? p.options : []
    const remark = typeof p.remark === 'string' ? p.remark : ''
    return { options, remark }
  } catch {
    return { options: [], remark: '' }
  }
}

function buildParamsFromOptionsAndRemark(
  options: string[],
  remark: string,
  existingParams: string | undefined
): string {
  try {
    const existing = typeof existingParams === 'string' ? JSON.parse(existingParams || '{}') : {}
    return JSON.stringify({ ...existing, options, remark })
  } catch {
    return JSON.stringify({ options, remark })
  }
}

const QUESTION_TYPES = [
  { type: 'text', label: '单行文本' },
  { type: 'textarea', label: '多行文本' },
  { type: 'number', label: '数值' },
  { type: 'select', label: '单选' },
  { type: 'checkbox', label: '多选' },
] as const

const TEXT_QUESTION_TYPES = new Set(['text', 'textarea', 'input'])

const PAGE_BOARDS: { key: PageBoard; title: string; emptyText: string }[] = [
  { key: 'choice', title: '选择题', emptyText: '暂无选择题分页' },
  { key: 'text', title: '文本题', emptyText: '暂无文本题分页' },
]

function isTextQuestionType(type?: string) {
  return TEXT_QUESTION_TYPES.has((type || '').toLowerCase())
}

function getPageBoard(page: QuestionnairePage): PageBoard {
  if (page.title.includes('文本')) return 'text'
  if (page.items.length > 0 && page.items.every((item) => isTextQuestionType(item.type))) return 'text'
  return 'choice'
}

function parseParamsOptions(params?: string): string[] {
  try {
    if (!params) return []
    const p = typeof params === 'string' ? JSON.parse(params) : params
    const options = p?.options ?? p?.data ?? []
    return Array.isArray(options) ? options : []
  } catch {
    return []
  }
}

function QuestionPreview({ item }: { item: QuestionnaireItem }) {
  const type = (item.type || 'text').toLowerCase()
  const options = parseParamsOptions(item.params)
  return (
    <div className="pointer-events-none flex w-full flex-col gap-2">
      <Label className="text-sm font-medium">{item.title || '（无标题）'}</Label>
      {type === 'text' || type === 'input' ? (
        <Input disabled placeholder="预览" className="bg-muted/50" />
      ) : type === 'textarea' ? (
        <Textarea disabled placeholder="预览" rows={2} className="bg-muted/50" />
      ) : type === 'number' || type === 'integer' ? (
        <Input type="number" disabled placeholder="预览" className="bg-muted/50" />
      ) : type === 'select' || type === 'radio' ? (
        <select disabled className="h-10 w-full rounded-md border bg-muted/50 px-3 text-sm">
          <option>预览{options.length ? `（${options.length} 项）` : ''}</option>
        </select>
      ) : type === 'checkbox' ? (
        <div className="flex items-center gap-2">
          <input type="checkbox" disabled className="rounded" />
          <span className="text-muted-foreground text-sm">多选{options.length ? `（${options.length} 项）` : ''}</span>
        </div>
      ) : (
        <Input disabled placeholder="预览" className="bg-muted/50" />
      )}
    </div>
  )
}

function DesignerBlock({
  item,
  onSelect,
  onDelete,
  isSelected,
  canMoveToPrevPage,
  canMoveToNextPage,
  onMoveToPrevPage,
  onMoveToNextPage,
}: {
  item: QuestionnaireItem
  onSelect: () => void
  onDelete: () => void
  isSelected: boolean
  canMoveToPrevPage: boolean
  canMoveToNextPage: boolean
  onMoveToPrevPage: () => void
  onMoveToNextPage: () => void
}) {
  const [mouseOver, setMouseOver] = useState(false)
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  if (isDragging) return null

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative flex min-h-[120px] flex-col rounded-md ring-1 ring-accent ring-inset transition-colors',
        isSelected && 'ring-2 ring-primary',
        'hover:ring-accent'
      )}
      onMouseEnter={() => setMouseOver(true)}
      onMouseLeave={() => setMouseOver(false)}
      onClick={(e) => {
        e.stopPropagation()
        const target = e.target as HTMLElement
        if (target.closest('[data-no-select="true"]')) return
        onSelect()
      }}
    >
      <div className="absolute right-0 top-0 z-10 flex h-full items-stretch" data-no-select="true">
        <button
          type="button"
          className="cursor-grab touch-none rounded rounded-l-none border bg-background p-2 hover:bg-muted"
          aria-label="拖拽排序"
          {...attributes}
          {...listeners}
          data-no-select="true"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div
          className="flex h-full w-9 flex-col overflow-hidden rounded rounded-l-none border-l-0 border bg-background"
          data-no-select="true"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={cn(
              'flex h-1/2 items-center justify-center border-b',
              canMoveToPrevPage ? 'hover:bg-muted' : 'cursor-not-allowed text-muted-foreground/50'
            )}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (!canMoveToPrevPage) return
              onMoveToPrevPage()
            }}
            disabled={!canMoveToPrevPage}
            aria-label="移动到上一分页"
          >
            {canMoveToPrevPage ? <ChevronUp className="h-4 w-4" /> : null}
          </button>
          <button
            type="button"
            className={cn(
              'flex h-1/2 items-center justify-center',
              canMoveToNextPage ? 'hover:bg-muted' : 'cursor-not-allowed text-muted-foreground/50'
            )}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (!canMoveToNextPage) return
              onMoveToNextPage()
            }}
            disabled={!canMoveToNextPage}
            aria-label="移动到下一分页"
          >
            {canMoveToNextPage ? <ChevronDown className="h-4 w-4" /> : null}
          </button>
        </div>
        {mouseOver && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-full rounded-l-none border-l-0 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onDelete()
            }}
            aria-label="删除"
            data-no-select="true"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
      {mouseOver && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded bg-muted/90 px-3 py-1 text-center text-xs text-muted-foreground">
          点击编辑属性或拖拽移动
        </div>
      )}
      <div
        className={cn(
          'flex flex-1 items-center rounded-md bg-accent/40 px-4 py-3 pr-24',
          mouseOver && 'opacity-30'
        )}
      >
        <QuestionPreview item={item} />
      </div>
    </div>
  )
}

export function SystemQuestionnairePage() {
  const [pages, setPages] = useState<QuestionnairePage[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPageId, setSelectedPageId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [propertyTitle, setPropertyTitle] = useState('')
  const [propertyWeight, setPropertyWeight] = useState('')
  const [propertyOptions, setPropertyOptions] = useState<string[]>([])
  const [propertyRemark, setPropertyRemark] = useState('')
  const [propertyType, setPropertyType] = useState('text')
  const [saveLoading, setSaveLoading] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deletePageConfirmId, setDeletePageConfirmId] = useState<number | null>(null)

  const loadList = useCallback(async () => {
    try {
      const res = await api.get('/questionnaire/list')
      const data = getData<{ pages: QuestionnairePage[] }>(res)
      const ps = data.pages ?? []
      setPages(ps)
      setSelectedPageId((prev) => {
        if (prev != null && ps.some((p) => p.id === prev)) return prev
        return ps.length > 0 ? ps[0].id : null
      })
    } catch {
      setPages([])
      setSelectedPageId(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadList().catch(() => setLoading(false))
  }, [loadList])

  const currentPage = pages.find((p) => p.id === selectedPageId) ?? null
  const currentPageBoard = currentPage ? getPageBoard(currentPage) : null
  const currentBoardPages = currentPageBoard ? pages.filter((p) => getPageBoard(p) === currentPageBoard) : []
  const currentPageIndex = selectedPageId == null ? -1 : currentBoardPages.findIndex((p) => p.id === selectedPageId)
  const items = currentPage?.items ?? []
  const selectedItem = pages.flatMap((p) => p.items).find((i) => i.id === selectedId)

  const updatePage = (pageId: number, updater: (p: QuestionnairePage) => QuestionnairePage) => {
    setPages((prev) => prev.map((p) => (p.id === pageId ? updater(p) : p)))
  }

  useEffect(() => {
    if (selectedItem) {
      setPropertyTitle(selectedItem.title)
      const w = Number(selectedItem.weight)
      setPropertyWeight(w >= 0 ? String(Math.round(w)) : '-1')
      const { options, remark } = parseParamsToOptionsAndRemark(selectedItem.params)
      setPropertyOptions(options.length > 0 ? options : [''])
      setPropertyRemark(remark)
      setPropertyType(selectedItem.type ?? 'text')
    }
  }, [selectedItem?.id, selectedItem?.title, selectedItem?.weight, selectedItem?.params, selectedItem?.type])

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 10 },
  })
  const touchSensor = useSensor(PointerSensor)
  const keyboardSensor = useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  })
  const sensors = useSensors(mouseSensor, touchSensor, keyboardSensor)

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((i) => i.id === active.id)
    const newIndex = items.findIndex((i) => i.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const reordered = arrayMove(items, oldIndex, newIndex)
    if (selectedPageId != null) {
      updatePage(selectedPageId, (p) => ({ ...p, items: reordered }))
    }
    for (let i = 0; i < reordered.length; i++) {
      const it = reordered[i]
      if ((it as any).index_in_page !== i + 1) {
        try {
          await api.put(`/questionnaire/item/${it.id}`, { index_in_page: i + 1 })
        } catch {
          loadList()
          return
        }
      }
    }
    loadList()
  }

  const addPage = async (board: PageBoard) => {
    setSaveLoading(true)
    try {
      const title = board === 'text' ? '新文本题分页' : '新选择题分页'
      const res = getData<QuestionnairePage>(
        await api.post('/questionnaire/page', { title, remark: '' })
      )
      await loadList()
      setSelectedPageId(res.id)
      setSelectedId(null)
    } finally {
      setSaveLoading(false)
    }
  }

  const movePage = async (board: PageBoard, fromIndex: number, toIndex: number) => {
    const sectionPages = pages.filter((p) => getPageBoard(p) === board)
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= sectionPages.length || toIndex >= sectionPages.length) return
    const reorderedSection = arrayMove(sectionPages, fromIndex, toIndex)
    const nextPages = [...pages]
    const sectionIndexes = pages
      .map((p, idx) => (getPageBoard(p) === board ? idx : -1))
      .filter((idx) => idx >= 0)
    sectionIndexes.forEach((pageIndex, idx) => {
      nextPages[pageIndex] = reorderedSection[idx]
    })
    const reordered = nextPages.map((p, i) => ({ ...p, index: i + 1 }))
    setPages(reordered)
    setSaveLoading(true)
    try {
      for (let i = 0; i < reordered.length; i++) {
        await api.put(`/questionnaire/page/${reordered[i].id}`, { index: i + 1 })
      }
      await loadList()
    } catch {
      await loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const moveItemAcrossPage = async (itemId: string, direction: 'prev' | 'next') => {
    if (selectedPageId == null) return
    if (!currentPageBoard) return
    const sectionPages = pages.filter((p) => getPageBoard(p) === currentPageBoard)
    const fromPageIndex = sectionPages.findIndex((p) => p.id === selectedPageId)
    if (fromPageIndex < 0) return
    const toPageIndex = direction === 'prev' ? fromPageIndex - 1 : fromPageIndex + 1
    if (toPageIndex < 0 || toPageIndex >= sectionPages.length) return

    const fromPage = sectionPages[fromPageIndex]
    const toPage = sectionPages[toPageIndex]
    const fromItems = [...fromPage.items]
    const itemIndex = fromItems.findIndex((it) => it.id === itemId)
    if (itemIndex < 0) return
    const [movedItem] = fromItems.splice(itemIndex, 1)
    const toItems = [...toPage.items]
    if (direction === 'prev') {
      toItems.push({ ...movedItem, page_id: toPage.id })
    } else {
      toItems.unshift({ ...movedItem, page_id: toPage.id })
    }

    const nextPages = pages.map((p) => {
      if (p.id === fromPage.id) return { ...p, items: fromItems }
      if (p.id === toPage.id) return { ...p, items: toItems }
      return p
    })
    setPages(nextPages)
    setSaveLoading(true)
    try {
      for (let i = 0; i < fromItems.length; i++) {
        await api.put(`/questionnaire/item/${fromItems[i].id}`, {
          page_id: fromPage.id,
          index_in_page: i + 1,
        })
      }
      for (let i = 0; i < toItems.length; i++) {
        await api.put(`/questionnaire/item/${toItems[i].id}`, {
          page_id: toPage.id,
          index_in_page: i + 1,
        })
      }
      await loadList()
    } catch {
      await loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const savePageMeta = async (pageId: number, title: string, remark: string) => {
    setSaveLoading(true)
    try {
      await api.put(`/questionnaire/page/${pageId}`, { title, remark })
      loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const deletePage = async (pageId: number) => {
    setSaveLoading(true)
    try {
      await api.delete(`/questionnaire/page/${pageId}`)
      setDeletePageConfirmId(null)
      setSelectedId(null)
      await loadList()
      setSelectedPageId((prev) => {
        if (prev !== pageId) return prev
        const remaining = pages.filter((p) => p.id !== pageId)
        return remaining.length > 0 ? remaining[0].id : null
      })
    } catch (e) {
      const msg = e instanceof Error ? e.message : '删除失败'
      window.alert(msg)
      await loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const addItem = async (type: string) => {
    setSaveLoading(true)
    try {
      const title = type === 'text' ? '新题目' : type === 'number' ? '数值题' : type === 'textarea' ? '多行文本' : type === 'select' ? '单选题' : '多选题'
      const res = getData<QuestionnaireItem>(
        await api.post('/questionnaire/item', {
          title,
          type,
          weight: isTextQuestionType(type) ? 0 : 1,
          data_type: type === 'number' ? 'integer' : 'string',
          params: type === 'select' || type === 'checkbox' ? '{"options":[]}' : '{}',
          page_id: selectedPageId,
        })
      )
      loadList()
      setSelectedId(res.id)
    } catch {
      loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const saveProperties = async () => {
    if (!selectedId) return
    setSaveLoading(true)
    try {
      const weightNum = isTextQuestionType(propertyType) ? 0 : parseInt(propertyWeight, 10)
      const weight = Number.isNaN(weightNum) ? 1 : weightNum < 0 ? -1 : Math.round(weightNum)
      const selectedItem = pages.flatMap((p) => p.items).find((i) => i.id === selectedId)
      const optionsFiltered = propertyOptions.map((s) => s.trim()).filter(Boolean)
      const params =
        propertyType === 'select' || propertyType === 'checkbox'
          ? buildParamsFromOptionsAndRemark(optionsFiltered, propertyRemark, selectedItem?.params)
          : buildParamsFromOptionsAndRemark([], propertyRemark, selectedItem?.params)
      await api.put(`/questionnaire/item/${selectedId}`, {
        title: propertyTitle,
        weight,
        type: propertyType,
        params,
      })
      loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const deleteItem = async (id: string) => {
    try {
      await api.delete(`/questionnaire/item/${id}`)
      if (selectedId === id) setSelectedId(null)
      setDeleteConfirmId(null)
      loadList()
    } catch {
      loadList()
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <LoaderCircle className="h-12 w-12 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-col w-full min-h-[calc(100vh-14rem)]">
      <nav className="flex shrink-0 items-center justify-between border-b p-4">
        <h2 className="truncate font-medium">
          <span className="text-muted-foreground mr-2">问卷设计</span>
        </h2>
      </nav>
      <div className="flex flex-1 min-h-0 w-full">
        <aside className="w-[220px] shrink-0 flex flex-col gap-4 border-r border-muted bg-background p-4 overflow-y-auto">
          {PAGE_BOARDS.map((board) => {
            const boardPages = pages.filter((p) => getPageBoard(p) === board.key)
            return (
              <div key={board.key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{board.title}</p>
                  <Button size="sm" variant="outline" onClick={() => addPage(board.key)} disabled={saveLoading}>
                    <Plus className="h-4 w-4 mr-1" />
                    新建
                  </Button>
                </div>
                <div className="space-y-1">
                  {boardPages.map((p, idx) => (
                    <div
                      key={p.id}
                      className={cn(
                        'flex w-full overflow-hidden rounded-md border text-sm',
                        selectedPageId === p.id ? 'border-primary bg-primary/5' : 'border-border'
                      )}
                    >
                      <button
                        type="button"
                        className={cn(
                          'flex-1 px-3 py-2 text-left',
                          selectedPageId === p.id ? '' : 'hover:bg-muted/40'
                        )}
                        onClick={() => {
                          setSelectedPageId(p.id)
                          setSelectedId(null)
                        }}
                      >
                        <div className="font-medium truncate">{p.title}</div>
                        {p.remark ? <div className="text-xs text-muted-foreground line-clamp-1">{p.remark}</div> : null}
                      </button>
                      <div className="flex w-8 flex-col border-l">
                        <button
                          type="button"
                          className={cn(
                            'flex h-1/2 items-center justify-center border-b',
                            idx > 0 ? 'hover:bg-muted' : 'cursor-not-allowed text-muted-foreground/50'
                          )}
                          onClick={() => idx > 0 && movePage(board.key, idx, idx - 1)}
                          disabled={saveLoading || idx === 0}
                          aria-label={`${board.title}分页上移`}
                        >
                          {idx > 0 ? <ChevronUp className="h-3.5 w-3.5" /> : null}
                        </button>
                        <button
                          type="button"
                          className={cn(
                            'flex h-1/2 items-center justify-center',
                            idx < boardPages.length - 1 ? 'hover:bg-muted' : 'cursor-not-allowed text-muted-foreground/50'
                          )}
                          onClick={() => idx < boardPages.length - 1 && movePage(board.key, idx, idx + 1)}
                          disabled={saveLoading || idx === boardPages.length - 1}
                          aria-label={`${board.title}分页下移`}
                        >
                          {idx < boardPages.length - 1 ? <ChevronDown className="h-3.5 w-3.5" /> : null}
                        </button>
                      </div>
                    </div>
                  ))}
                  {boardPages.length === 0 && (
                    <div className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                      {board.emptyText}
                    </div>
                  )}
                </div>
              </div>
            )
          })}

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">添加题目</p>
            {QUESTION_TYPES.map(({ type, label }) => (
              <Button
                key={type}
                variant="outline"
                className="w-full justify-start"
                disabled={saveLoading || selectedPageId == null}
                onClick={() => addItem(type)}
              >
                {label}
              </Button>
            ))}
          </div>
        </aside>

        <div
          className="flex-1 overflow-y-auto flex items-start justify-center bg-accent/30 p-4"
          onClick={() => selectedId && setSelectedId(null)}
        >
          <div className="w-full max-w-[920px] min-h-full rounded-xl flex flex-col gap-2 bg-background/80 p-4">
            {currentPage && (
              <div className="rounded-lg border bg-background p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>分页标题</Label>
                    <Input
                      value={currentPage.title}
                      onChange={(e) => updatePage(currentPage.id, (p) => ({ ...p, title: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>分页备注（可选）</Label>
                    <Input
                      value={currentPage.remark ?? ''}
                      onChange={(e) => updatePage(currentPage.id, (p) => ({ ...p, remark: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <Button
                    size="sm"
                    onClick={() => savePageMeta(currentPage.id, currentPage.title, String(currentPage.remark ?? ''))}
                    disabled={saveLoading}
                  >
                    保存分页信息
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={saveLoading}
                    onClick={() => setDeletePageConfirmId(currentPage.id)}
                  >
                    删除分页
                  </Button>
                </div>
              </div>
            )}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={items.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
              >
                {selectedPageId == null ? (
                  <div className="flex flex-grow flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/25 py-16 text-center">
                    <p className="text-lg font-medium text-muted-foreground">
                      请先在左侧新建分页
                    </p>
                  </div>
                ) : items.length === 0 ? (
                  <div className="flex flex-grow flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/25 py-16 text-center">
                    <p className="text-lg font-medium text-muted-foreground">
                      将左侧题型拖到此处或点击左侧按钮添加
                    </p>
                  </div>
                ) : (
                  items.map((item) => (
                    <DesignerBlock
                      key={item.id}
                      item={item}
                      onSelect={() => setSelectedId(item.id)}
                      onDelete={() => setDeleteConfirmId(item.id)}
                      isSelected={selectedId === item.id}
                      canMoveToPrevPage={currentPageIndex > 0}
                      canMoveToNextPage={currentPageIndex >= 0 && currentPageIndex < pages.length - 1}
                      onMoveToPrevPage={() => moveItemAcrossPage(item.id, 'prev')}
                      onMoveToNextPage={() => moveItemAcrossPage(item.id, 'next')}
                    />
                  ))
                )}
              </SortableContext>
            </DndContext>
          </div>
        </div>
      </div>

      <Sheet open={!!selectedItem} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>题目属性</SheetTitle>
          </SheetHeader>
          {selectedItem && (
            <div className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label>标题</Label>
                <Input
                  value={propertyTitle}
                  onChange={(e) => setPropertyTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>题型</Label>
                <select
                  className="w-full rounded-md border px-3 py-2 text-sm"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                >
                  {QUESTION_TYPES.map(({ type, label }) => (
                    <option key={type} value={type}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {!isTextQuestionType(propertyType) && (
                <div className="space-y-2">
                  <Label>默认权重（整数，-1 表示不参与匹配）</Label>
                  <Input
                    type="number"
                    min={-1}
                    step={1}
                    value={propertyWeight}
                    onChange={(e) => setPropertyWeight(e.target.value)}
                  />
                </div>
              )}
              {(propertyType === 'select' || propertyType === 'checkbox') && (
                <div className="space-y-2">
                  <Label>选项</Label>
                  {propertyOptions.map((opt, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Input
                        value={opt}
                        onChange={(e) =>
                          setPropertyOptions((prev) => {
                            const next = [...prev]
                            next[idx] = e.target.value
                            return next
                          })
                        }
                        placeholder={`选项 ${idx + 1}`}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          setPropertyOptions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="删除选项"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setPropertyOptions((prev) => [...prev, ''])}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    添加选项
                  </Button>
                </div>
              )}
              <div className="space-y-2">
                <Label>备注（可选）</Label>
                <Textarea
                  value={propertyRemark}
                  onChange={(e) => setPropertyRemark(e.target.value)}
                  rows={2}
                  placeholder="题目备注说明"
                />
              </div>
              <Button onClick={saveProperties} disabled={saveLoading}>
                {saveLoading ? '保存中...' : '保存'}
              </Button>
              <Button
                variant="destructive"
                className="ml-2"
                onClick={() => {
                  setDeleteConfirmId(selectedItem.id)
                }}
              >
                删除此题
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            删除后该题及其所有学生的该题答案将被移除，是否继续？
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirmId && deleteItem(deleteConfirmId)}
            >
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deletePageConfirmId != null}
        onOpenChange={(open) => !open && setDeletePageConfirmId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除分页</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {(() => {
              const p = pages.find((x) => x.id === deletePageConfirmId)
              const count = p?.items?.length ?? 0
              return count > 0
                ? `该分页下仍有 ${count} 道题目，后端不允许删除。请先迁移或删除题目。`
                : '删除后该分页下的按页草稿答案也会一并移除，是否继续？'
            })()}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletePageConfirmId(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              disabled={
                saveLoading ||
                (() => {
                  const p = pages.find((x) => x.id === deletePageConfirmId)
                  return (p?.items?.length ?? 0) > 0
                })()
              }
              onClick={() => deletePageConfirmId != null && deletePage(deletePageConfirmId)}
            >
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
