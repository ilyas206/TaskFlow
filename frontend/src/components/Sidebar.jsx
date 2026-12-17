import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { EllipsisVertical, FolderKanban, LayoutDashboard, ListChecks, LogOut, Moon, Sun, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import wordmark from '../assets/wordmark.png'
import TasksAccordion from './TasksAccordion'
import UserAvatar from './UserAvatar'
import QuickSearch from './QuickSearch'

const navItems = [
  { to: '/', label: 'Tableau de bord', mobileLabel: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/projets', label: 'Projets', icon: FolderKanban },
  { to: '/taches', label: 'Tâches', icon: ListChecks, accordion: true },
  { to: '/utilisateurs', label: 'Utilisateurs', icon: Users, managerOnly: true },
]

export default function Sidebar() {
  const { user, isManager, logout } = useAuth()
  const { isDarkMode, toggleDarkMode } = useTheme()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileMenuRef = useRef(null)

  async function handleLogout() {
    setMobileMenuOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    if (!mobileMenuOpen) return undefined

    function handlePointerDown(event) {
      if (!mobileMenuRef.current?.contains(event.target)) {
        setMobileMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileMenuOpen])

  // Managers see all items. Employees do not see the manager-only link.
  const visibleItems = navItems.filter((item) => !item.managerOnly || isManager)

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-surface bg-card px-4 shadow-sm lg:hidden">
        <Link to='/'>
          <img src={wordmark} alt="Logo" className="h-8 w-auto object-contain" />
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <div id="mobile-quick-search-slot" className="size-10" />
          <div ref={mobileMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label="Options du compte"
              aria-expanded={mobileMenuOpen}
              className="rounded-xl p-2 text-muted hover:bg-surface hover:text-ink"
            >
              <EllipsisVertical size={18} />
            </button>
            {mobileMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-surface bg-card p-3 shadow-xl">
                <div className="mb-2 flex items-center gap-3 px-1 py-2">
                  <UserAvatar user={user} />
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{user?.name}</p>
                </div>
                <ThemeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-red-100 hover:text-red-600"
                >
                  <LogOut size={18} />
                  Déconnexion
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <aside className="hidden w-64 shrink-0 flex-col justify-between rounded-3xl bg-card p-5 shadow-sm lg:flex">
        <div>
          <img src={wordmark} alt="Logo" className="mx-auto w-8/10 pb-10" />
          <QuickSearch />
          <nav className="flex flex-col gap-1" aria-label="Navigation principale">
            {visibleItems.map(({ to, label, icon: Icon, end, accordion }) => accordion ? (
              <TasksAccordion key={to} />
            ) : (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-600'
                      : 'text-muted hover:bg-surface hover:text-ink'
                  }`
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-3 border-y border-surface px-1 py-2">
            <UserAvatar user={user} />
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{user?.name}</p>
          </div>
          <ThemeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
          <LogoutButton onClick={handleLogout} />
        </div>
      </aside>

      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-surface bg-card px-2 pb-3 pt-2 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] lg:hidden"
      >
        {visibleItems.map(({ to, label, mobileLabel, icon: Icon, end, accordion }) => accordion ? (
          <div key={to} className="flex min-w-0 flex-1 justify-center">
            <TasksAccordion mobile />
          </div>
        ) : (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={label}
            aria-label={label}
            className={({ isActive }) =>
              `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10px] font-medium transition ${
                isActive ? 'bg-brand-50 text-brand-600' : 'text-muted hover:bg-surface hover:text-ink'
              }`
            }
          >
            <Icon size={20} aria-hidden="true" />
            <span className="text-[9px] leading-none">{mobileLabel ?? label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}

function ThemeToggle({ isDarkMode, onToggle }) {
  const Icon = isDarkMode ? Sun : Moon
  const text = isDarkMode ? 'Clair' : 'Sombre'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Mode sombre"
      aria-pressed={isDarkMode}
      className="mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-surface hover:text-ink"
    >
      <Icon size={18} className={isDarkMode ? 'text-amber-400' : 'text-slate-400'} />
      Mode {text}
    </button>
  )
}

function LogoutButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition hover:bg-red-100 hover:text-red-600"
    >
      <LogOut size={18} />
      Déconnexion
    </button>
  )
}