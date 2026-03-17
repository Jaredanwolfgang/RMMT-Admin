import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api, getData } from '@/lib/api'
import type { StudentDetail } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function StudentEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [teams, setTeams] = useState<{ id: number; description: string | null }[]>([])
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [gender, setGender] = useState<string>('1')
  const [password, setPassword] = useState('')
  const [teamId, setTeamId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let cancelled = false
    Promise.all([
      api.get('/student/info', { params: { student_id: id } }),
      api.get('/team/list'),
    ])
      .then(async ([infoRes, teamsRes]) => {
        const [infoData, teamsData] = [
          getData<{ student: StudentDetail }>(infoRes),
          getData<{ teams: { id: number; description: string | null }[] }>(teamsRes),
        ]
        if (cancelled) return
        const s = infoData.student
        setStudent(s)
        setName(s.name)
        setContact(s.contact ?? '')
        setGender(String(s.gender))
        setTeamId(s.team_id != null ? String(s.team_id) : '')
        setTeams(teamsData.teams)
      })
      .catch(() => {
        if (!cancelled) setError('加载失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setError('')
    setSaving(true)
    try {
      const res = await api.post('/student/update', {
        id: Number(id),
        name,
        contact: contact || null,
        gender: Number(gender),
        password: password || undefined,
        team_id: teamId ? Number(teamId) : null,
      })
      if (res.data.code !== 200) throw new Error(res.data.msg || '保存失败')
      navigate('/student', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-muted-foreground">加载中...</div>
  if (error && !student) return <div className="text-destructive">{error}</div>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">编辑学生</h1>
      <Card>
        <CardHeader>
          <CardTitle>学号 {id}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>姓名</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>联系方式</Label>
              <Input value={contact} onChange={(e) => setContact(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>性别</Label>
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">男</SelectItem>
                  <SelectItem value="2">女</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>队伍（不选则无队伍）</Label>
              <Select value={teamId} onValueChange={setTeamId}>
                <SelectTrigger>
                  <SelectValue placeholder="无" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">无</SelectItem>
                  {teams.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.description ?? `队伍 ${t.id}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>新密码（不填则不修改）</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="留空表示不修改"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
