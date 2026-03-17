import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { QuestionnaireItem } from '@/types/api'

interface DashboardStats {
  questionnaireCount: number
  studentCount: number
  teamCount: number
  answeredCount: number
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [itemsRes, studentsRes, teamsRes] = await Promise.all([
          api.get('/questionnaire/list'),
          api.get('/student/list'),
          api.get('/team/list'),
        ])
        if (cancelled) return
        const items = getData<QuestionnaireItem[]>(itemsRes)
        const studentsData = getData<{ students: { has_answered_questionnaire: boolean }[] }>(studentsRes)
        const teamsData = getData<{ teams: unknown[] }>(teamsRes)
        const students = studentsData.students
        setStats({
          questionnaireCount: items.length,
          studentCount: students.length,
          teamCount: teamsData.teams.length,
          answeredCount: students.filter((s) => s.has_answered_questionnaire).length,
        })
      } catch {
        if (!cancelled) setStats(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  if (loading) return <div className="text-muted-foreground">加载中...</div>
  if (!stats) return <div className="text-destructive">加载失败</div>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">仪表盘</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">问卷题目数</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.questionnaireCount}</p>
            <Link to="/system/questionnaire">
              <Button variant="link" className="p-0 h-auto">管理问卷</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">学生总数</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.studentCount}</p>
            <Link to="/student">
              <Button variant="link" className="p-0 h-auto">学生列表</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">已完成问卷</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.answeredCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">队伍数</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.teamCount}</p>
            <Link to="/team">
              <Button variant="link" className="p-0 h-auto">队伍管理</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
