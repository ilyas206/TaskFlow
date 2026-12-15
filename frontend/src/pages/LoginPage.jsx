import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import FieldError from '../components/FieldError'
import wordmark from '../assets/wordmark.png'
import hero from '../assets/hero.png'

export default function LoginPage() {
  const { user, login, isLoggingIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)

  // Already logged in: skip the login form
  if (user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)

    try {
      await login(email, password)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError)
    }
  }

  return (
    <div className="grid min-h-dvh bg-surface lg:h-dvh lg:min-h-0 lg:grid-cols-2 lg:overflow-hidden">
      <main className="flex min-h-dvh items-center justify-center px-6 py-12 sm:px-10 lg:h-dvh lg:min-h-0 lg:overflow-y-auto lg:px-12">
        <div className="w-full max-w-md">
          <img src={wordmark} alt="TaskFlow" className="mb-10 lg:mb-5 h-auto w-36" />

          <h1 className="text-2xl font-bold text-ink">Bienvenue sur Task<span className='text-brand-500'>Flow</span></h1>
          <p className="mt-1 text-sm text-muted">Retrouvez votre espace de travail, vos projets et vos tâches.</p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
            <label className="flex flex-col gap-2 text-sm font-medium text-ink">
              Adresse e-mail
              <span className="relative">
                <Mail size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nom@entreprise.com"
                  className="w-full rounded-xl border-2 border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-brand-500"
                />
              </span>
              <FieldError error={error} field="email" />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-ink">
              Mot de passe
              <span className="relative">
                <LockKeyhole size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border-2 border-gray-200 py-2.5 pl-10 pr-11 text-sm outline-none transition focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((isVisible) => !isVisible)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                >
                  {showPassword
                    ? <EyeOff size={16} aria-hidden="true" />
                    : <Eye size={16} aria-hidden="true" />}
                </button>
              </span>
              <FieldError error={error} field="password" />
            </label>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingIn ? 'Connexion...' : 'Se connecter'}
              {!isLoggingIn && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>
        </div>
      </main>

      <aside className="relative hidden h-dvh min-h-0 items-center justify-center overflow-hidden bg-[#241b91] lg:flex">
        <img
          src={hero}
          alt="Tableau Kanban TaskFlow illustrant la gestion de projets, des tâches et de la progression d’équipe"
          className="h-full w-full object-cover"
        />
      </aside>
    </div>
  )
}