import { Moon, Sun } from 'lucide-react';
import { useThunkDispatch } from '@/shared/lib';
import { useResolvedTheme } from '../hooks/useResolvedTheme';
import { themeChanged } from '../model/settingsSlice';

export function ThemeToggle() {
  const dispatch = useThunkDispatch();
  const theme = useResolvedTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      className="icon-btn"
      onClick={() => dispatch(themeChanged(next))}
      aria-label={next === 'dark' ? 'Тёмная тема' : 'Светлая тема'}
      title="Сменить тему"
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
