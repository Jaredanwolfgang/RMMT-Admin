import { useEffect, useState } from 'react'
import { api, getData } from '@/lib/api'
import type { SystemSettingItem } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const STEP_KEYS = [
  'step_1_start_at', 'step_1_end_at',
  'step_2_start_at', 'step_2_end_at',
  'step_3_start_at', 'step_3_end_at',
]

export function SystemSettingPage() {
  const [settings, setSettings] = useState<SystemSettingItem[]>([])
  const [editing, setEditing] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await api.get('/system_setting/list')
        const list = getData<SystemSettingItem[]>(res).filter((s) => !STEP_KEYS.includes(s.key))
        setSettings(list)
        const init: Record<string, string> = {}
        for (const s of list) init[s.key] = s.value ?? ''
        setEditing(init)
      } catch {
        setSettings([])
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.post('/system_setting/update', editing)
      setLoading(true)
      try {
        const res = await api.get('/system_setting/list')
        const list = getData<SystemSettingItem[]>(res).filter((s) => !STEP_KEYS.includes(s.key))
        setSettings(list)
        const init: Record<string, string> = {}
        for (const s of list) init[s.key] = s.value ?? ''
        setEditing(init)
      } finally {
        setLoading(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-muted-foreground">加载中...</div>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">系统设置</h1>
      <Card>
        <CardHeader>
          <CardTitle>键值设置</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {settings.map((s) => (
              <div key={s.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label className="w-48 shrink-0">{s.key}</Label>
                <Input
                  className="flex-1 font-mono text-sm"
                  value={editing[s.key] ?? ''}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...prev, [s.key]: e.target.value }))
                  }
                />
              </div>
            ))}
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
