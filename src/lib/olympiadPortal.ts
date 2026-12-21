import { supabase } from './supabase'

export type OlympiadAnswer = {
  n: number
  title: string
  answer: string | null
  points: number
}

export type OlympiadResult = {
  result_id: number
  first_name: string
  last_name: string
  competition: string | null
  actual_points: number
  total_points: number
  true_answers: number | null
  false_answers: number | null
  empty_answers: number | null
  score_pct: number | null
  passed: boolean | null
  award: string | null
  rank: number | null
  rank_total: number | null
  duration_sec: number | null
  started_at: string | null
  finished_at: string | null
  answers: OlympiadAnswer[]
}

type RegistrationRow = {
  id: string
  first_name: string
  last_name: string
  phone: string
  school: string | null
  grade: string | null
  region: string | null
  class_type: string | null
  parent_name: string | null
  parent_phone: string | null
  teacher_name: string | null
  teacher_phone: string | null
}

/** Looks the phone number up among olympiad registrations (no SMS). */
export async function loginByPhone(
  phone: string,
): Promise<{ student: Record<string, string> | null; error?: Error }> {
  if (!supabase) return { student: null, error: new Error('Supabase is not configured') }
  const { data, error } = await supabase.rpc('olympiad_portal_login', { p_phone: phone })
  if (error) return { student: null, error: new Error(error.message) }
  const row = (data as RegistrationRow[] | null)?.[0]
  if (!row) return { student: null }
  return {
    student: {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      phone: row.phone,
      school: row.school ?? '',
      grade: row.grade ?? '',
      region: row.region ?? '',
      classType: row.class_type ?? '',
      parentName: row.parent_name ?? '',
      parentPhone: row.parent_phone ?? '',
      teacherName: row.teacher_name ?? '',
      teacherPhone: row.teacher_phone ?? '',
    },
  }
}

export async function fetchOlympiadResults(
  phone: string,
): Promise<{ results: OlympiadResult[]; error?: Error }> {
  if (!supabase) return { results: [], error: new Error('Supabase is not configured') }
  const { data, error } = await supabase.rpc('olympiad_portal_results', { p_phone: phone })
  if (error) return { results: [], error: new Error(error.message) }
  return {
    results: ((data as OlympiadResult[] | null) ?? []).map((r) => ({
      ...r,
      actual_points: Number(r.actual_points),
      total_points: Number(r.total_points),
      score_pct: r.score_pct == null ? null : Number(r.score_pct),
      answers: Array.isArray(r.answers) ? r.answers : [],
    })),
  }
}
