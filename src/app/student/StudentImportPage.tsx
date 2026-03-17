import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getData } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function StudentImportPage() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failToImport, setFailToImport] = useState<string[]>([])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setFailToImport([])
    const lines = text
      .trim()
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    if (lines.length === 0) {
      setError('请输入至少一行')
      return
    }
    setLoading(true)
    try {
      const data = getData<{ fail_to_import: string[] }>(
        await api.post('/student/import', { students: lines })
      )
      setFailToImport(data.fail_to_import ?? [])
      if ((data.fail_to_import?.length ?? 0) === 0) {
        navigate('/student', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">批量导入学生</h1>
      <Card>
        <CardHeader>
          <CardTitle>导入格式</CardTitle>
          <p className="text-sm text-muted-foreground">
            每行一条：学号 姓名 性别 密码（空格分隔），例如：10001 张三 1 mypassword
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>学生列表</Label>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="10001 张三 1 pass&#10;10002 李四 2 pass"
                rows={10}
                className="font-mono text-sm"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {failToImport.length > 0 && (
              <p className="text-sm text-amber-600">以下行未导入：{failToImport.join(', ')}</p>
            )}
            <Button type="submit" disabled={loading}>
              {loading ? '导入中...' : '导入'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
