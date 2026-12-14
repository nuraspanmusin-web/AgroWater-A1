import { Activity, Bell, CalendarDays, Droplets, LayoutDashboard, ListChecks, LogOut, Map, Menu, Network, Settings, User, Waves } from 'lucide-react';
import { Suspense, useCallback, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ROLE_LABELS, useAuth, usePermission } from '@/features/auth';
import { NotificationBell, selectUnreadCount } from '@/features/notifications';
import { devPanelToggled, selectDevPanelOpen, selectSimulationDate, ThemeToggle } from '@/features/settings';
import { useOnClickOutside } from '@/shared/hooks';
import { cn, formatDate, useThunkDispatch } from '@/shared/lib';
import { PageLoader } from '@/shared/ui';
import { DevPanel } from '../devtools/DevPanel';
import { ErrorBoundary } from '../ErrorBoundary';

const NAV = [
  { to: '/', label: 'Дашборд', icon: LayoutDashboard, end: true },
  { to: '/fields', label: 'Поля', icon: Map },
  { to: '/tasks', label: 'Задачи', icon: ListChecks },
  { to: '/allocation', label: 'Распределение воды', icon: Waves },
  { to: '/notifications', label: 'Уведомления', icon: Bell, badge: true },
  { to: '/architecture', label: 'Архитектура', icon: Network },
];

export function AppLayout() {
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const devOpen = useSelector(selectDevPanelOpen);
  const unread = useSelector(selectUnreadCount);
  const canDev = usePermission('devtools:use');

  return (
    <div className={cn('shell', devOpen && 'shell--dev')}>
      <aside className={cn('sidebar', navOpen && 'is-open')} aria-label="Основная навигация">
        <Link to="/" className="brand" onClick={() => setNavOpen(false)}>
          <span className="brand__logo">
            <Droplets size={18} />
          </span>
          <span>
            <b>AgroWater</b>
            <small>водные ресурсы агросистем</small>
          </span>
        </Link>
        <nav className="nav">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('nav__link', isActive && 'is-active')} onClick={() => setNavOpen(false)}>
              <Icon size={18} />
              <span>{label}</span>
              {badge && unread > 0 && <span className="nav__badge">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <nav className="nav nav--bottom">
          <NavLink to="/settings" className={({ isActive }) => cn('nav__link', isActive && 'is-active')} onClick={() => setNavOpen(false)}>
            <Settings size={18} /> <span>Настройки</span>
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => cn('nav__link', isActive && 'is-active')} onClick={() => setNavOpen(false)}>
            <User size={18} /> <span>Профиль</span>
          </NavLink>
        </nav>
      </aside>
      {navOpen && <div className="sidebar-backdrop" onClick={() => setNavOpen(false)} />}

      <div className="main">
        <Header onMenu={() => setNavOpen((v) => !v)} canDev={canDev} devOpen={devOpen} />
        <main className="content" id="main">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      {devOpen && canDev && <DevPanel />}
    </div>
  );
}

function Header({ onMenu, canDev, devOpen }: { onMenu: () => void; canDev: boolean; devOpen: boolean }) {
  const dispatch = useThunkDispatch();
  const simDate = useSelector(selectSimulationDate);
  return (
    <header className="topbar">
      <button className="icon-btn topbar__menu" onClick={onMenu} aria-label="Меню">
        <Menu size={20} />
      </button>
      <Link to="/settings" className="sim-chip" title="Дата моделирования — изменить в настройках">
        <CalendarDays size={15} />
        <span>
          Модельная дата: <b>{formatDate(simDate, { day: 'numeric', month: 'long', year: 'numeric' })}</b>
        </span>
      </Link>
      <div className="topbar__spacer" />
      {canDev && (
        <button
          className={cn('icon-btn', devOpen && 'is-active')}
          onClick={() => dispatch(devPanelToggled())}
          aria-label="Монитор Redux"
          aria-pressed={devOpen}
          title="Монитор Redux (действия и состояние)"
        >
          <Activity size={18} />
        </button>
      )}
      <ThemeToggle />
      <NotificationBell />
      <UserMenu />
    </header>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOnClickOutside(ref, close, open);
  if (!user) return null;
  return (
    <div className="dropdown" ref={ref}>
      <button className="user-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu">
        <span className="avatar">{user.name.slice(0, 1)}</span>
        <span className="user-btn__text">
          <b>{user.name}</b>
          <small>{ROLE_LABELS[user.role]}</small>
        </span>
      </button>
      {open && (
        <div className="dropdown__panel" role="menu">
          <div className="dropdown__head">
            <b>{user.name}</b>
            <div className="faint" style={{ fontSize: 'var(--fs-xs)' }}>
              {user.email}
            </div>
          </div>
          <Link role="menuitem" className="dropdown__item" to="/profile" onClick={close}>
            <User size={16} /> Профиль
          </Link>
          <Link role="menuitem" className="dropdown__item" to="/settings" onClick={close}>
            <Settings size={16} /> Настройки
          </Link>
          <button role="menuitem" className="dropdown__item" onClick={logout}>
            <LogOut size={16} /> Выйти
          </button>
        </div>
      )}
    </div>
  );
}
