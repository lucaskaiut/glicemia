import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  ChevronDown,
  KeyRound,
  ListOrdered,
  LogOut,
  Monitor,
  Moon,
  MoreHorizontal,
  Plus,
  ScrollText,
  Settings2,
  Smartphone,
  Sun,
  Webhook,
} from 'lucide-react'
import { NewReadingModal } from '@/modules/glucose/components/NewReadingModal'
import { useLogout } from '@/modules/auth/hooks/useAuth'
import { Permission } from '@/shared/constants/permissions'
import { usePermissions } from '@/shared/hooks/usePermissions'
import { useSessionStore } from '@/shared/stores/session.store'
import { useThemeStore, type ThemePreference } from '@/shared/stores/theme.store'
import { useUiStore } from '@/shared/stores/ui.store'
import {
  Avatar,
  Dropdown,
  DropdownItem,
  DropdownSeparator,
  Loading,
  ThemeToggle,
} from '@/shared/design-system'
import { cn } from '@/shared/utils/cn'

interface NavEntry {
  to: string
  label: string
  icon: LucideIcon
  permission?: Permission
  end?: boolean
}

const PRIMARY_NAV: NavEntry[] = [
  { to: '/', label: 'Panorama', icon: Activity, permission: Permission.GLUCOSE_READ, end: true },
  { to: '/medicoes', label: 'Medições', icon: ListOrdered, permission: Permission.GLUCOSE_READ },
  { to: '/aparelhos', label: 'Aparelhos', icon: Smartphone, permission: Permission.GLUCOSE_READ },
]

const SETTINGS_NAV: NavEntry[] = [
  { to: '/api-tokens', label: 'Tokens de API', icon: KeyRound, permission: Permission.API_TOKEN_READ },
  { to: '/webhooks', label: 'Webhooks', icon: Webhook, permission: Permission.WEBHOOK_READ },
  { to: '/audit', label: 'Auditoria', icon: ScrollText, permission: Permission.AUDIT_VIEW },
]

function Wordmark() {
  return (
    <NavLink to="/" className="flex items-center gap-2.5" aria-label="Glicemia — início">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <rect width="32" height="32" rx="6" className="fill-primary" />
        <path d="M16 6c-4.5 6-7 9.6-7 13a7 7 0 0 0 14 0c0-3.4-2.5-7-7-13z" className="fill-background" />
        <path d="M12.5 19.5h7" className="stroke-accent" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[1.35rem] leading-none font-medium tracking-tight text-foreground">
        Glicemia
      </span>
    </NavLink>
  )
}

function TopNavLink({ entry, onNavigate }: { entry: NavEntry; onNavigate?: () => void }) {
  return (
    <NavLink
      to={entry.to}
      end={entry.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'relative flex h-full items-center gap-2 px-1 text-sm font-medium transition-colors',
          'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:transition-colors',
          isActive
            ? 'text-foreground after:bg-accent'
            : 'text-muted after:bg-transparent hover:text-foreground',
        )
      }
    >
      <entry.icon className="size-4" aria-hidden="true" />
      {entry.label}
    </NavLink>
  )
}

function SettingsMenu({ entries }: { entries: NavEntry[] }) {
  const navigate = useNavigate()

  if (entries.length === 0) return null

  return (
    <Dropdown
      label="Ajustes"
      trigger={
        <span className="flex h-9 items-center gap-1.5 px-1 text-sm font-medium text-muted transition-colors hover:text-foreground">
          <Settings2 className="size-4" aria-hidden="true" />
          Ajustes
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </span>
      }
    >
      {entries.map((entry) => (
        <DropdownItem key={entry.to} icon={entry.icon} onSelect={() => navigate(entry.to)}>
          {entry.label}
        </DropdownItem>
      ))}
    </Dropdown>
  )
}

function UserMenu() {
  const user = useSessionStore((state) => state.user)
  const logout = useLogout()

  if (!user) return null

  return (
    <Dropdown
      label="Menu do usuário"
      trigger={
        <span className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-surface-2">
          <Avatar name={user.name} size="sm" />
          <span className="hidden max-w-32 truncate text-[13px] font-medium text-foreground md:block">
            {user.name.split(' ')[0]}
          </span>
        </span>
      }
    >
      <div className="px-3 py-2">
        <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </div>
      <DropdownSeparator />
      <DropdownItem icon={LogOut} danger onSelect={() => logout.mutate()}>
        Sair da conta
      </DropdownItem>
    </Dropdown>
  )
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: LucideIcon }> = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

const SHORT_LABELS: Record<string, string> = {
  '/': 'Início',
}

function TabLink({ entry }: { entry: NavEntry }) {
  return (
    <NavLink
      to={entry.to}
      end={entry.end}
      className={({ isActive }) =>
        cn(
          'flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
          isActive ? 'text-primary' : 'text-muted active:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
              isActive && 'bg-primary-soft',
            )}
          >
            <entry.icon className="size-5" aria-hidden="true" strokeWidth={isActive ? 2.25 : 1.75} />
          </span>
          {SHORT_LABELS[entry.to] ?? entry.label}
        </>
      )}
    </NavLink>
  )
}

function BottomNav({
  primary,
  canCreate,
  moreOpen,
  onMore,
  onCreate,
}: {
  primary: NavEntry[]
  canCreate: boolean
  moreOpen: boolean
  onMore: () => void
  onCreate: () => void
}) {
  const half = Math.ceil(primary.length / 2)
  const left = canCreate ? primary.slice(0, half) : primary
  const right = canCreate ? primary.slice(half) : []

  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-stretch px-2">
        {left.map((entry) => (
          <TabLink key={entry.to} entry={entry} />
        ))}

        {canCreate && (
          <div className="flex flex-1 items-start justify-center">
            <button
              type="button"
              onClick={onCreate}
              aria-label="Registrar nova medição"
              className="-mt-5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-pop ring-4 ring-background transition-transform active:scale-95"
            >
              <Plus className="size-7" strokeWidth={2.25} aria-hidden="true" />
            </button>
          </div>
        )}

        {right.map((entry) => (
          <TabLink key={entry.to} entry={entry} />
        ))}

        <button
          type="button"
          onClick={onMore}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={cn(
            'flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
            moreOpen ? 'text-primary' : 'text-muted active:text-foreground',
          )}
        >
          <span
            className={cn(
              'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
              moreOpen && 'bg-primary-soft',
            )}
          >
            <MoreHorizontal className="size-5" aria-hidden="true" />
          </span>
          Mais
        </button>
      </div>
    </nav>
  )
}

function MoreSheet({ open, onClose, entries }: { open: boolean; onClose: () => void; entries: NavEntry[] }) {
  const user = useSessionStore((state) => state.user)
  const logout = useLogout()
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="animate-fade-in absolute inset-0 bg-overlay" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mais opções"
        className="animate-sheet-in absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-surface pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-pop"
      >
        <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-surface-3" />
        </div>

        {user && (
          <div className="flex items-center gap-3 px-5 py-3">
            <Avatar name={user.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>
        )}

        {entries.length > 0 && (
          <ul className="mx-3 mt-1 overflow-hidden rounded-xl border border-border">
            {entries.map((entry) => (
              <li key={entry.to} className="border-b border-border last:border-b-0">
                <NavLink
                  to={entry.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex h-13 items-center gap-3 px-4 text-[15px] active:bg-surface-2',
                      isActive ? 'font-medium text-primary' : 'text-foreground',
                    )
                  }
                >
                  <entry.icon className="size-5 text-muted" aria-hidden="true" />
                  {entry.label}
                </NavLink>
              </li>
            ))}
          </ul>
        )}

        <div className="mx-3 mt-4">
          <p className="px-1 pb-2 text-xs font-medium tracking-wide text-muted uppercase">Tema</p>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                aria-pressed={theme === option.value}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1.5 rounded-xl border text-[13px] font-medium transition-colors',
                  theme === option.value
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-border text-muted active:bg-surface-2',
                )}
              >
                <option.icon className="size-5" aria-hidden="true" />
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-3 mt-4">
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-border text-[15px] font-medium text-danger active:bg-danger-soft"
          >
            <LogOut className="size-5" aria-hidden="true" />
            Sair da conta
          </button>
        </div>
      </div>
    </div>
  )
}

export function AppLayout() {
  const { can } = usePermissions()
  const [moreOpen, setMoreOpen] = useState(false)
  const newReadingOpen = useUiStore((state) => state.newReadingOpen)
  const openNewReading = useUiStore((state) => state.openNewReading)
  const closeNewReading = useUiStore((state) => state.closeNewReading)

  const allowed = (entry: NavEntry) => !entry.permission || can(entry.permission)
  const primary = PRIMARY_NAV.filter(allowed)
  const settings = SETTINGS_NAV.filter(allowed)
  const canCreate = can(Permission.GLUCOSE_CREATE)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 md:h-16 md:gap-8">
          <Wordmark />

          <nav className="hidden h-full items-stretch gap-6 md:flex" aria-label="Menu principal">
            {primary.map((entry) => (
              <TopNavLink key={entry.to} entry={entry} />
            ))}
            <div className="flex items-center">
              <SettingsMenu entries={settings} />
            </div>
          </nav>

          <div className="ml-auto hidden items-center gap-1.5 md:flex">
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 md:pt-8">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <BottomNav
        primary={primary}
        canCreate={canCreate}
        moreOpen={moreOpen}
        onMore={() => setMoreOpen((open) => !open)}
        onCreate={openNewReading}
      />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} entries={settings} />
      {canCreate && <NewReadingModal open={newReadingOpen} onClose={closeNewReading} />}
    </div>
  )
}
