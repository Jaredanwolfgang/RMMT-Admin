import { useState } from 'react'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function SystemResetPage() {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) {
      setError('请输入当前管理员密码')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/system_reset/perform', { password })
      if (res.data.code !== 200) throw new Error(res.data.msg || '重置失败')
      setDone(true)
      setPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : '重置失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">一键重置</h1>
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">危险操作</CardTitle>
          <p className="text-sm text-muted-foreground">
            将删除所有学生、队伍、问卷答案、匹配数据等，仅保留问卷题目与系统设置。请谨慎操作。
          </p>
        </CardHeader>
        <CardContent>
          {done ? (
            <p className="text-green-600">重置已完成。</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>当前管理员密码</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="输入密码以确认"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" variant="destructive" disabled={loading}>
                {loading ? '执行中...' : '确认重置'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
