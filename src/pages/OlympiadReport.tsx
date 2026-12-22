import { useEffect, useState } from 'react'
import { COLORS } from '../constants'
import { Breadcrumb, ScoreRing, StatBox, TopicBar } from '../components/primitives'
import { useLang } from '../context/LangContext'
import { useIsMobile } from '../hooks/examHooks'
import { fetchOlympiadResults, type OlympiadResult } from '../lib/olympiadPortal'
import { olympiadQuestionInfo, olympiadTopicBreakdown } from '../lib/olympiadTopics'
import { GradingService, TimeService } from '../services/examServices'
import { Styles } from '../styles'

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'done'; result: OlympiadResult | null }

/** Full olympiad report, in the same style as the entrance exam report. */
export function OlympiadReport({
  phone,
  student,
  onBack,
}: {
  phone: string
  student: Record<string, string>
  onBack: () => void
}) {
  const { t } = useLang()
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    if (!phone) return
    void fetchOlympiadResults(phone).then(({ results, error }) => {
      if (cancelled) return
      setState(error ? { kind: 'error' } : { kind: 'done', result: results[0] ?? null })
    })
    return () => {
      cancelled = true
    }
  }, [phone])

  const backButton = (
    <button type="button" onClick={onBack} style={{ ...Styles.btnGhost, marginTop: 8 }}>
      {t('olympiadReport.back')}
    </button>
  )

  if (!phone || state.kind !== 'done' || !state.result) {
    const msg = !phone
      ? t('results.loginHint')
      : state.kind === 'loading'
        ? t('results.loading')
        : state.kind === 'error'
          ? t('results.error')
          : t('results.empty')
    return (
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '48px 20px' }}>
        <div style={{ ...Styles.card, padding: 28, color: COLORS.muted, fontSize: 14 }}>{msg}</div>
        {backButton}
      </div>
    )
  }

  return <ReportBody result={state.result} student={student} backButton={backButton} />
}

function ReportBody({
  result: r,
  student,
  backButton,
}: {
  result: OlympiadResult
  student: Record<string, string>
  backButton: React.ReactNode
}) {
  const { lang, t } = useLang()
  const isMobile = useIsMobile()
  const pct = Math.round(
    r.score_pct ?? (r.total_points > 0 ? (r.actual_points / r.total_points) * 100 : 0),
  )
  const grade = GradingService.grade(pct)
  const topics = olympiadTopicBreakdown(r.answers)
  const time = r.duration_sec != null ? TimeService.format(r.duration_sec) : null
  const correct = r.true_answers ?? r.answers.filter((a) => a.points > 0).length
  const empty = r.empty_answers ?? r.answers.filter((a) => !a.answer).length
  const total = r.answers.length || correct + (r.false_answers ?? 0) + empty
  const wrong = r.false_answers ?? total - correct - empty
  const name = `${student.firstName || r.first_name} ${student.lastName || r.last_name}`.trim()
  // The olympiad has its own pass mark, so show passed / not passed when the
  // platform gives it, and the general grade scale only as a fallback.
  const ringColor = r.passed == null ? grade.color : r.passed ? COLORS.success : COLORS.danger

  const badge = (text: string, color: string) => (
    <span
      style={{
        display: 'inline-block',
        background: `color-mix(in srgb, ${color} 13%, transparent)`,
        color,
        border: `1px solid color-mix(in srgb, ${color} 27%, transparent)`,
        borderRadius: 3,
        padding: '4px 14px',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: 1,
      }}
    >
      {text}
    </span>
  )

  const cardHeader = (title: string, right?: string) => (
    <div
      style={{
        padding: '14px 22px',
        background: 'var(--c-off)',
        borderBottom: `1px solid ${COLORS.border}`,
        fontWeight: 700,
        fontSize: 13,
        color: 'var(--t-text)',
        display: 'flex',
        justifyContent: 'space-between',
      }}
    >
      <span>{title}</span>
      {right && <span style={{ fontSize: 11, fontWeight: 400, color: COLORS.muted }}>{right}</span>}
    </div>
  )

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '48px 20px' }}>
      <Breadcrumb
        items={[
          { text: 'college.edu.kg' },
          { text: t('page.profile') },
          { text: t('olympiadReport.breadcrumb'), highlight: true, color: COLORS.success },
        ]}
      />
      <div
        style={{
          background: `linear-gradient(135deg,${COLORS.navy} 0%,#0a2240 100%)`,
          borderRadius: 10,
          padding: isMobile ? '32px 20px' : '44px 40px',
          marginBottom: 24,
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -100,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 500,
            height: 500,
            borderRadius: '50%',
            background: 'radial-gradient(circle,rgba(27,140,94,.12) 0%,transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div style={{ fontSize: 36, marginBottom: 12 }}>🏆</div>
        <h2 style={{ fontWeight: 800, fontSize: 26, color: COLORS.white, marginBottom: 6 }}>
          {t('olympiadReport.title')}
        </h2>
        <p style={{ color: '#8fa3c0', fontSize: 14 }}>
          {t('report.desc')}{' '}
          <span style={{ color: COLORS.accent, fontWeight: 600 }}>{name}</span>
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '28px 0 16px' }}>
          <ScoreRing pct={pct} color={ringColor} />
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {r.passed == null
            ? badge(t(grade.labelKey), grade.color)
            : badge(r.passed ? t('results.passed') : t('results.failed'), ringColor)}
        </div>
        <div style={{ color: '#8fa3c0', fontSize: 13, marginTop: 14 }}>
          {t('results.points')}: <b style={{ color: COLORS.white }}>{fmt(r.actual_points)} / {fmt(r.total_points)}</b>
          {r.rank != null && (
            <>
              {' · '}
              {t('results.rank')}:{' '}
              <b style={{ color: COLORS.white }}>
                {r.rank}
                {r.rank_total ? ` / ${r.rank_total}` : ''}
              </b>
            </>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : `repeat(${empty > 0 ? 5 : 4},1fr)`,
          gap: 14,
          marginBottom: 24,
        }}
      >
        <StatBox value={correct} label={t('report.correct')} color={COLORS.success} />
        <StatBox value={wrong} label={t('report.incorrect')} color={COLORS.danger} />
        {empty > 0 && <StatBox value={empty} label={t('results.skipped')} color={COLORS.muted} />}
        <StatBox value={total} label={t('report.total')} color="var(--t-text)" />
        <StatBox value={time ? `${time.mm}:${time.ss}` : '—'} label={t('report.timeused')} color={COLORS.blue} />
      </div>

      {topics.length > 0 && (
        <div style={{ ...Styles.card, marginBottom: 24, overflow: 'hidden', boxShadow: 'none' }}>
          {cardHeader(t('report.topics'))}
          {topics.map((tp) => (
            <TopicBar key={tp.nameKey} nameKey={tp.nameKey} pct={tp.pct} />
          ))}
        </div>
      )}

      {r.answers.length > 0 && (
        <div style={{ ...Styles.card, marginBottom: 24, overflow: 'hidden', boxShadow: 'none' }}>
          {cardHeader(t('olympiadReport.questions'), t('results.legend'))}
          {r.answers.map((a) => {
            const info = olympiadQuestionInfo(a, lang)
            const ok = a.points > 0
            const color = !a.answer ? COLORS.muted : ok ? COLORS.success : COLORS.danger
            return (
              <div
                key={a.n}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '11px 22px',
                  borderBottom: `1px solid ${COLORS.border}`,
                }}
              >
                <div style={{ width: 24, fontFamily: 'monospace', fontSize: 12, color: COLORS.muted }}>{a.n}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: COLORS.text }}>{info.name}</div>
                  <div style={{ fontSize: 11, color: COLORS.muted }}>{t(info.topicKey)}</div>
                </div>
                <div style={{ fontSize: 12, color: COLORS.muted, whiteSpace: 'nowrap' }}>
                  {t('olympiadReport.yourAnswer')}: <b style={{ color }}>{a.answer ?? '—'}</b>
                </div>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: `color-mix(in srgb, ${color} 15%, transparent)`,
                    color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {!a.answer ? '–' : ok ? '✓' : '✗'}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {backButton}
    </div>
  )
}

function fmt(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
