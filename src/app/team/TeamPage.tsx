import { useEffect, useState } from 'react'
import { api, getData } from '@/lib/api'
import type { Team } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

export function TeamPage() {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [newDesc, setNewDesc] = useState('')
  const [newGender, setNewGender] = useState(1)
  const [createLoading, setCreateLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const [tRes] = await Promise.all([
        api.get('/team/list'),
      ])
      setTeams(getData<{ teams: Team[] }>(tRes).teams)
    } catch {
      setTeams([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setCreateLoading(true)
    try {
      await api.post('/team/create', { description: newDesc || null, gender: newGender })
      setCreateOpen(false)
      setNewDesc('')
      setNewGender(1)
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败')
    } finally {
      setCreateLoading(false)
    }
  }

  const kick = async (studentId: number) => {
    try {
      await api.post('/team/kick', { student_id: studentId })
      load()
    } catch {}
  }

  const deleteTeam = async (teamId: number) => {
    if (!confirm('确定删除该队伍？')) return
    try {
      await api.delete('/team/delete', { data: { team_id: teamId } })
      load()
    } catch {}
  }

  if (loading) return <div className="text-muted-foreground">加载中...</div>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">队伍管理</h1>
      <div className="flex justify-end">
        <Button onClick={() => setCreateOpen(true)}>新建队伍</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((team) => (
          <Card key={team.id}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-base">
                队伍 {team.id}（{team.gender === 1 ? '男' : '女'}）
              </CardTitle>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => deleteTeam(team.id)}
              >
                删除
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{team.description ?? '无描述'}</p>
              <ul className="mt-2 space-y-1">
                {(team.students ?? []).map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-sm">
                    <span>{s.name}（{s.id}）</span>
                    <Button variant="ghost" size="sm" onClick={() => kick(s.id)}>
                      移出
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建队伍</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label>描述</Label>
              <Input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="可选"
              />
            </div>
            <div className="space-y-2">
              <Label>性别</Label>
              <select
                className="rounded-md border px-2 py-1"
                value={newGender}
                onChange={(e) => setNewGender(Number(e.target.value))}
              >
                <option value={1}>男</option>
                <option value={2}>女</option>
              </select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                取消
              </Button>
              <Button type="submit" disabled={createLoading}>
                {createLoading ? '创建中...' : '创建'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
