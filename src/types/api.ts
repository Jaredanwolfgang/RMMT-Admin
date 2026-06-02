export interface AdminUser {
  id: number
  email: string
  username?: string
}

export interface StudentListItem {
  id: number
  name: string
  team_id: number | null
  team?: { id: number; description: string } | null
  last_logged_at: string | null
  gender: number
  created_at: string
  has_answered_questionnaire: boolean
}

export interface Team {
  id: number
  gender: number
  description: string | null
  created_at: string
  students?: { id: number; name: string }[]
}

export interface QuestionnaireItem {
  id: string
  title: string
  weight: number
  data_type?: string
  params?: string
  type: string
  index: number
  page_id?: number
  index_in_page?: number
  updated_at?: string
  created_at?: string
}

export interface QuestionnaireAnswer {
  item_id: string
  answer: string
  weight: number
  item?: QuestionnaireItem
}

export interface StudentDetail {
  id: number
  name: string
  last_logged_at: string | null
  contact: string | null
  team_id: number | null
  questionnaire_answers?: QuestionnaireAnswer[]
  gender: number
  team?: Team | null
}

export interface SystemSettingItem {
  id: number
  key: string
  value: string
}

export interface Announcement {
  id: number
  title: string
  content: string | null
  created_at: string
  updated_at: string
}

export interface ApiResponse<T = unknown> {
  code: number
  msg?: string
  data: T
}
