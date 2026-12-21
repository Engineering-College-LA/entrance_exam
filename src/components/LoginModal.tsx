import { useState } from 'react'
import { COLORS } from '../constants'
import { useLang } from '../context/LangContext'
import { loginByPhone } from '../lib/olympiadPortal'
import { Styles } from '../styles'

export function LoginModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: (phone: string, student: Record<string, string>) => void
}) {
  const { lang } = useLang()
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const tr = (ru: string, ky: string, en: string) =>
    lang === 'ru' ? ru : lang === 'ky' ? ky : en

  // Login is by phone number only (no SMS): the number must belong to an
  // olympiad registration.
  const handleLogin = async () => {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 9) {
      setError(tr('Введите корректный номер телефона', 'Телефон номерин туура киргизиңиз', 'Enter a valid phone number'))
      return
    }
    setError('')
    setChecking(true)
    const { student, error: loginError } = await loginByPhone(phone)
    setChecking(false)
    if (loginError) {
      setError(tr('Не удалось войти. Попробуйте снова', 'Кирүү мүмкүн болбоду. Кайра аракет кылыңыз', 'Could not log in. Please try again'))
      return
    }
    if (!student) {
      setError(
        tr(
          'Этот номер не найден среди зарегистрированных участников',
          'Бул номер катталган катышуучулардын арасында табылган жок',
          'This number is not registered',
        ),
      )
      return
    }
    onSuccess(phone, student)
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1500,
        background: 'rgba(11,31,58,.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          ...Styles.card,
          position: 'relative',
          width: '100%',
          maxWidth: 380,
          padding: 28,
          animation: 'fadeInUp 0.25s ease both',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 800, color: COLORS.text, marginBottom: 4 }}>
          {tr('Вход в личный кабинет', 'Жеке кабинетке кирүү', 'Log in')}
        </div>
        <div style={{ fontSize: 13, color: COLORS.muted, marginBottom: 20 }}>
          {tr(
            'Введите номер, указанный при регистрации',
            'Катталууда көрсөткөн номериңизди киргизиңиз',
            'Enter the number you registered with',
          )}
        </div>

        <label style={Styles.label}>{tr('Номер телефона', 'Телефон номери', 'Phone number')}</label>
        <input
          type="tel"
          autoFocus
          placeholder="0700 123 456"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
          style={{ ...Styles.input, marginBottom: error ? 8 : 20 }}
        />
        {error && (
          <div style={{ fontSize: 12, color: COLORS.danger, marginBottom: 12 }}>{error}</div>
        )}
        <button
          type="button"
          onClick={handleLogin}
          disabled={checking}
          style={{ ...Styles.btnPrimary(), width: '100%', opacity: checking ? 0.7 : 1 }}
        >
          {checking ? tr('Проверка…', 'Текшерилүүдө…', 'Checking…') : tr('Войти', 'Кирүү', 'Log in')}
        </button>

        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'none',
            border: 'none',
            color: COLORS.muted,
            fontSize: 18,
            cursor: 'pointer',
            lineHeight: 1,
          }}
          aria-label="Close"
        >
          ×
        </button>
      </div>
    </div>
  )
}
