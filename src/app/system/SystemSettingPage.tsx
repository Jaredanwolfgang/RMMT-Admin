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

const STYLE_KEYS = {
  loginBgUrl: 'login_bg_url',
  studentGuideBgColor: 'student_guide_bg_color',
  studentLogoUrl: 'student_logo_url',
} as const

const HIDDEN_KEYS = new Set([
  ...STEP_KEYS,
  'tips',
  STYLE_KEYS.loginBgUrl,
  STYLE_KEYS.studentGuideBgColor,
  STYLE_KEYS.studentLogoUrl,
])

const DISPLAY_NAME_BY_KEY: Record<string, string> = {
  team_max_student_count: '宿舍最大人数',
  student_nav_system_name: '学生端导航栏系统名称',
}

export function SystemSettingPage() {
  const [settings, setSettings] = useState<SystemSettingItem[]>([])
  const [editing, setEditing] = useState<Record<string, string>>({})
  const [styleEditing, setStyleEditing] = useState<Record<string, string>>({
    [STYLE_KEYS.loginBgUrl]: '',
    [STYLE_KEYS.studentGuideBgColor]: '',
    [STYLE_KEYS.studentLogoUrl]: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [styleSaving, setStyleSaving] = useState(false)
  const [error, setError] = useState('')
  const [styleError, setStyleError] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await api.get('/system_setting/list')
        const all = getData<SystemSettingItem[]>(res)
        const list = all.filter((s) => !HIDDEN_KEYS.has(s.key))
        if (!list.some((s) => s.key === 'student_nav_system_name')) {
          list.push({
            id: -1,
            key: 'student_nav_system_name',
            value: '',
          })
        }
        setSettings(list)
        const init: Record<string, string> = {}
        for (const s of list) init[s.key] = s.value ?? ''
        setEditing(init)

        const styleInit: Record<string, string> = {
          [STYLE_KEYS.loginBgUrl]: '',
          [STYLE_KEYS.studentGuideBgColor]: '',
          [STYLE_KEYS.studentLogoUrl]: '',
        }
        for (const s of all) {
          if (s.key in styleInit) styleInit[s.key] = s.value ?? ''
        }
        setStyleEditing(styleInit)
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
        const list = getData<SystemSettingItem[]>(res).filter((s) => !HIDDEN_KEYS.has(s.key))
        if (!list.some((s) => s.key === 'student_nav_system_name')) {
          list.push({
            id: -1,
            key: 'student_nav_system_name',
            value: '',
          })
        }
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

  const handleSaveStyle = async (e: React.FormEvent) => {
    e.preventDefault()
    setStyleError('')
    setStyleSaving(true)
    try {
      await api.post('/system_setting/update', styleEditing)
      const res = await api.get('/system_setting/list')
      const all = getData<SystemSettingItem[]>(res)
      const styleInit: Record<string, string> = {
        [STYLE_KEYS.loginBgUrl]: '',
        [STYLE_KEYS.studentGuideBgColor]: '',
        [STYLE_KEYS.studentLogoUrl]: '',
      }
      for (const s of all) {
        if (s.key in styleInit) styleInit[s.key] = s.value ?? ''
      }
      setStyleEditing(styleInit)
    } catch (err) {
      setStyleError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setStyleSaving(false)
    }
  }

  const uploadStyleImage = async (kind: 'login_bg' | 'student_logo', file: File) => {
    setStyleError('')
    if (!/image\/(png|jpeg)/.test(file.type)) {
      setStyleError('仅支持 png/jpg/jpeg 格式')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setStyleError('图片最大 10MB')
      return
    }
    const fd = new FormData()
    fd.append('file', file)
    try {
      const res = await api.post(`/system_style/upload?kind=${kind}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const out = getData<{ url: string }>(res)
      const key = kind === 'login_bg' ? STYLE_KEYS.loginBgUrl : STYLE_KEYS.studentLogoUrl
      setStyleEditing((prev) => ({ ...prev, [key]: out.url }))
    } catch (err) {
      setStyleError(err instanceof Error ? err.message : '上传失败')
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
              <div key={s.key} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label className="w-48 shrink-0">{DISPLAY_NAME_BY_KEY[s.key] ?? s.key}</Label>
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

      <Card>
        <CardHeader>
          <CardTitle>系统样式</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveStyle} className="space-y-6">
            <div className="space-y-2">
              <Label>登陆界面背景（jpg/png，最大 10MB）</Label>
              <Input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadStyleImage('login_bg', f)
                  e.currentTarget.value = ''
                }}
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label className="w-48 shrink-0">当前背景 URL</Label>
                <Input
                  className="flex-1 font-mono text-sm"
                  value={styleEditing[STYLE_KEYS.loginBgUrl] ?? ''}
                  onChange={(e) => setStyleEditing((p) => ({ ...p, [STYLE_KEYS.loginBgUrl]: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>学生端背景颜色（色彩代码，例如：#F6F7FB）</Label>
              <Input
                className="font-mono text-sm"
                value={styleEditing[STYLE_KEYS.studentGuideBgColor] ?? ''}
                onChange={(e) => setStyleEditing((p) => ({ ...p, [STYLE_KEYS.studentGuideBgColor]: e.target.value }))}
                placeholder="#F6F7FB"
              />
              <div className="rounded-md border p-3 text-sm">
                <div className="text-muted-foreground mb-2">预览</div>
                <div
                  className="h-10 rounded"
                  style={{ backgroundColor: styleEditing[STYLE_KEYS.studentGuideBgColor] || undefined }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>学生端 logo（jpg/png，最大 10MB）</Label>
              <Input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadStyleImage('student_logo', f)
                  e.currentTarget.value = ''
                }}
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Label className="w-48 shrink-0">当前 logo URL</Label>
                <Input
                  className="flex-1 font-mono text-sm"
                  value={styleEditing[STYLE_KEYS.studentLogoUrl] ?? ''}
                  onChange={(e) => setStyleEditing((p) => ({ ...p, [STYLE_KEYS.studentLogoUrl]: e.target.value }))}
                />
              </div>
            </div>

            {styleError && <p className="text-sm text-destructive">{styleError}</p>}
            <Button type="submit" disabled={styleSaving}>
              {styleSaving ? '保存中...' : '保存'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
