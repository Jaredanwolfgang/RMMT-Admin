import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api, getData } from '@/lib/api'
import type { StudentDetail, QuestionnaireItem, QuestionnaireAnswer } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function StudentQuestionnairePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [items, setItems] = useState<QuestionnaireItem[]>([])
  const [answers, setAnswers] = useState<Record<string, { answer: string; weight: number }>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let cancelled = false
    Promise.all([
      api.get('/student/info', { params: { student_id: id } }),
      api.get('/questionnaire/list'),
    ])
      .then(async ([infoRes, itemsRes]) => {
        const infoData = getData<{ student: StudentDetail }>(infoRes)
        const itemsList = getData<QuestionnaireItem[]>(itemsRes)
        if (cancelled) return
        const s = infoData.student
        setStudent(s)
        setItems(itemsList)
        const initial: Record<string, { answer: string; weight: number }> = {}
        const existingByItem: Record<string, QuestionnaireAnswer> = {}
        for (const a of s.questionnaire_answers ?? []) {
          existingByItem[a.item_id] = a
        }
        for (const item of itemsList) {
          const ex = existingByItem[item.id]
          const defaultWeight = Number(item.weight) >= 0 ? Number(item.weight) : 0
          initial[item.id] = ex
            ? { answer: ex.answer, weight: ex.weight }
            : { answer: '', weight: defaultWeight }
        }
        setAnswers(initial)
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
      await api.post('/student/questionnaire', {
        student_id: Number(id),
        questionnaire_answers: answers,
      })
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
      <h1 className="text-2xl font-semibold">代填问卷 - {student?.name}（{id}）</h1>
      <Card>
        <CardHeader>
          <CardTitle>问卷</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {items.map((item) => {
              const a = answers[item.id] ?? { answer: '', weight: Number(item.weight) || 0 }
              const weightDisabled = Number(item.weight) < 0
              return (
                <div key={item.id} className="space-y-2">
                  <Label>
                    {item.title}
                    {Number(item.weight) >= 0 && (
                      <span className="ml-2 text-muted-foreground">权重 {item.weight}</span>
                    )}
                  </Label>
                  {item.type === 'textarea' || item.data_type === 'text' ? (
                    <Textarea
                      value={a.answer}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [item.id]: { ...prev[item.id], answer: e.target.value },
                        }))
                      }
                      rows={3}
                    />
                  ) : (
                    <Input
                      value={a.answer}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [item.id]: { ...prev[item.id], answer: e.target.value },
                        }))
                      }
                    />
                  )}
                  {Number(item.weight) >= 0 && (
                    <div className="flex items-center gap-2">
                      <Label className="text-muted-foreground">权重</Label>
                      <Input
                        type="number"
                        min={0}
                        step={0.1}
                        className="w-24"
                        disabled={weightDisabled}
                        value={a.weight}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [item.id]: {
                              ...prev[item.id],
                              weight: parseFloat(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              )
            })}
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
