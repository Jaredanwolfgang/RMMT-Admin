import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getData } from '@/lib/api'
import type { StudentListItem } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

export function StudentListPage() {
  const [students, setStudents] = useState<StudentListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filterAnswered, setFilterAnswered] = useState<'all' | 'yes' | 'no'>('all')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await api.get('/student/list')
        const d = getData<{ students: StudentListItem[] }>(res)
        if (!cancelled) setStudents(d.students)
      } catch {
        if (!cancelled) setStudents([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  const filtered =
    filterAnswered === 'all'
      ? students
      : filterAnswered === 'yes'
        ? students.filter((s) => s.has_answered_questionnaire)
        : students.filter((s) => !s.has_answered_questionnaire)

  if (loading) return <div className="text-muted-foreground">加载中...</div>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">学生列表</h1>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>学生</CardTitle>
          <div className="flex items-center gap-2">
            <Label className="text-sm text-muted-foreground">问卷</Label>
            <select
              className="rounded-md border px-2 py-1 text-sm"
              value={filterAnswered}
              onChange={(e) => setFilterAnswered(e.target.value as 'all' | 'yes' | 'no')}
            >
              <option value="all">全部</option>
              <option value="yes">已完成</option>
              <option value="no">未完成</option>
            </select>
            <Link to="/student/import">
              <Button size="sm">批量导入</Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>学号</TableHead>
                <TableHead>姓名</TableHead>
                <TableHead>性别</TableHead>
                <TableHead>队伍</TableHead>
                <TableHead>已完成问卷</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.id}</TableCell>
                  <TableCell>{s.name}</TableCell>
                  <TableCell>{s.gender === 1 ? '男' : '女'}</TableCell>
                  <TableCell>{s.team?.description ?? '-'}</TableCell>
                  <TableCell>{s.has_answered_questionnaire ? '是' : '否'}</TableCell>
                  <TableCell>
                    <Link to={`/student/${s.id}/edit`}>
                      <Button variant="outline" size="sm">编辑</Button>
                    </Link>
                    <Link to={`/student/${s.id}/questionnaire`} className="ml-2">
                      <Button variant="ghost" size="sm">问卷</Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
