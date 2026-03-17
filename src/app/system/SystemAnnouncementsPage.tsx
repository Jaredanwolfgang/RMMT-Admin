import { useCallback, useEffect, useState } from 'react'
import { api, getData } from '@/lib/api'
import type { Announcement } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

export function SystemAnnouncementsPage() {
  const [list, setList] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saveLoading, setSaveLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const loadList = useCallback(async () => {
    try {
      const res = await api.get('/announcement/list')
      setList(getData<Announcement[]>(res))
    } catch {
      setList([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadList()
  }, [loadList])

  const openCreate = () => {
    setEditingId(null)
    setTitle('')
    setContent('')
    setFormOpen(true)
  }

  const openEdit = (a: Announcement) => {
    setEditingId(a.id)
    setTitle(a.title)
    setContent(a.content ?? '')
    setFormOpen(true)
  }

  const handleSave = async () => {
    const t = title.trim()
    if (!t) return
    setSaveLoading(true)
    try {
      if (editingId != null) {
        await api.put(`/announcement/${editingId}`, { title: t, content: content.trim() })
      } else {
        await api.post('/announcement', { title: t, content: content.trim() })
      }
      setFormOpen(false)
      loadList()
    } finally {
      setSaveLoading(false)
    }
  }

  const handleDelete = async () => {
    if (deleteId == null) return
    setDeleteLoading(true)
    try {
      await api.delete(`/announcement/${deleteId}`)
      setDeleteId(null)
      loadList()
    } finally {
      setDeleteLoading(false)
    }
  }

  if (loading) return <div className="text-muted-foreground">加载中...</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">发布公告</h1>
        <Button onClick={openCreate}>新建公告</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>公告列表</CardTitle>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <p className="text-sm text-muted-foreground">暂无公告，点击「新建公告」添加。</p>
          ) : (
            <ul className="space-y-3">
              {list.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start justify-between gap-4 rounded-lg border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{a.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {a.created_at}
                      {a.updated_at !== a.created_at && ` · 更新于 ${a.updated_at}`}
                    </div>
                    {a.content && (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {a.content}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(a)}>
                      编辑
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleteId(a.id)}
                    >
                      删除
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId != null ? '编辑公告' : '新建公告'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>标题</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="公告标题"
              />
            </div>
            <div className="grid gap-2">
              <Label>内容（支持 Markdown）</Label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="公告内容"
                rows={6}
                className="resize-y"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saveLoading || !title.trim()}>
              {saveLoading ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">删除后不可恢复，是否继续？</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteLoading}>
              {deleteLoading ? '删除中...' : '删除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
