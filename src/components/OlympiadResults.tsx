import { useEffect, useState } from 'react'
import { COLORS } from '../constants'
import { useLang } from '../context/LangContext'
import { fetchOlympiadResults, type OlympiadResult } from '../lib/olympiadPortal'
import { TimeService } from '../services/examServices'
import { Styles } from '../styles'
import { StatBox } from './primitives'

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'done'; results: OlympiadResult[] }

export function OlympiadResults({
  phone,
  onOpenReport,
}: {
  phone: string
  onOpenReport?: () => void
}) {
  const { t } = useLang()
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    void fetchOlympiadResults(phone).then(({ results, error }) => {
      if (cancelled) return
      setState(error ? { kind: 'error' } : { kind: 'done', results })
    })
    return () => {
      cancelled = true
    }
  }, [phone])

  if (state.kind === 'loading') return <Muted>{t('results.loading')}</Muted>
  if (state.kind === 'error') return <Muted>{t('results.error')}</Muted>
  if (state.results.length === 0) return <Muted>{t('results.empty')}</Muted>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {state.results.map((r) => (
        <ResultCard key={r.result_id} result={r} onOpenReport={onOpenReport} />
      ))}
    </div>
  )
}

function Muted({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 13, color: COLORS.muted }}>{children}</div>
}

function ResultCard({
  result: r,
  onOpenReport,
}: {
  result: OlympiadResult
  onOpenReport?: () => void
}) {
  const { t } = useLang()
  const pct =
    r.score_pct ?? (r.total_points > 0 ? Math.round((r.actual_points / r.total_points) * 100) : 0)
  const passedColor = r.passed ? COLORS.success : COLORS.danger
  const time = r.duration_sec != null ? TimeService.format(r.duration_sec) : null

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: COLORS.muted, fontWeight: 600, marginBottom: 4 }}>
            {t('results.points')}
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, color: COLORS.text, lineHeight: 1 }}>
            {formatNum(r.actual_points)}
            <span style={{ fontSize: 18, color: COLORS.muted, fontWeight: 700 }}>
              {' '}/ {formatNum(r.total_points)}
            </span>
            <span style={{ fontSize: 14, color: COLORS.muted, fontWeight: 600, marginLeft: 10 }}>
              {Math.round(pct)}%
            </span>
          </div>
        </div>
        {r.passed != null && (
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: passedColor,
              border: `1px solid ${passedColor}`,
              borderRadius: 999,
              padding: '6px 14px',
            }}
          >
            {r.passed ? t('results.passed') : t('results.failed')}
          </span>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
          gap: 10,
          marginBottom: 20,
        }}
      >
        {r.rank != null && (
          <StatBox
            value={r.rank_total ? `${r.rank} / ${r.rank_total}` : r.rank}
            label={t('results.rank')}
            color={COLORS.text}
          />
        )}
        {r.true_answers != null && (
          <StatBox value={r.true_answers} label={t('results.correct')} color={COLORS.success} />
        )}
        {r.false_answers != null && (
          <StatBox value={r.false_answers} label={t('results.wrong')} color={COLORS.danger} />
        )}
        {r.empty_answers != null && (
          <StatBox value={r.empty_answers} label={t('results.skipped')} color={COLORS.muted} />
        )}
        {time && <StatBox value={`${time.mm}:${time.ss}`} label={t('results.time')} color={COLORS.text} />}
      </div>

      {onOpenReport && (
        <button type="button" onClick={onOpenReport} style={{ ...Styles.btnPrimary(), width: '100%' }}>
          {t('olympiadReport.open')}
        </button>
      )}
    </div>
  )
}

function formatNum(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
