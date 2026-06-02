import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api, getData } from '@/lib/api'
import type { StudentDetail, QuestionnaireItem, QuestionnaireAnswer } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

type QuestionnairePage = {
  id: number
  title: string
  remark?: string | null
  index: number
  items: QuestionnaireItem[]
}

function normalizeAnswerText(raw?: string): string {
  if (!raw || raw.trim() === '') return '未填写'
  const text = raw.trim()
  try {
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) {
      return parsed.length > 0 ? parsed.join('、') : '未填写'
    }
    if (parsed && typeof parsed === 'object') {
      return JSON.stringify(parsed)
    }
    return String(parsed)
  } catch {
    return text
  }
}

export function StudentQuestionnairePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [pages, setPages] = useState<QuestionnairePage[]>([])
  const [loading, setLoading] = useState(true)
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
        const questionnaireData = getData<{ pages?: QuestionnairePage[] }>(itemsRes)
        if (cancelled) return
        const s = infoData.student
        setStudent(s)
        setPages(questionnaireData.pages ?? [])
      })
      .catch(() => {
        if (!cancelled) setError('加载失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [id])

  const answersByItem: Record<string, QuestionnaireAnswer> = {}
  for (const answer of student?.questionnaire_answers ?? []) {
    answersByItem[answer.item_id] = answer
  }

  if (loading) return <div className="text-muted-foreground">加载中...</div>
  if (error && !student) return <div className="text-destructive">{error}</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{student?.name} 的问卷结果（{id}）</h1>
        <Button variant="outline" onClick={() => navigate('/student')}>
          返回学生列表
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>问卷填写结果</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {pages.length === 0 && (
            <div className="text-muted-foreground">暂无问卷题目</div>
          )}

          {pages.map((page) => (
            <div key={page.id} className="space-y-3 border rounded-lg p-4">
              <div className="border-b pb-2">
                <div className="font-medium">{page.title}</div>
                {page.remark && <div className="text-sm text-muted-foreground mt-1">{page.remark}</div>}
              </div>
              <div className="space-y-3">
                {page.items.map((item) => {
                  const answer = answersByItem[item.id]
                  const answerText = normalizeAnswerText(answer?.answer)
                  const weightToShow = answer?.weight ?? item.weight
                  return (
                    <div key={item.id} className="space-y-1">
                      <div className="text-sm font-medium flex flex-wrap items-center gap-2">
                        <span>{item.title}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-700">
                          权重 {Number(weightToShow).toFixed(2)}
                        </span>
                      </div>
                      <div className="rounded-md bg-muted/40 px-3 py-2 text-sm whitespace-pre-wrap break-all">
                        {answerText}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
