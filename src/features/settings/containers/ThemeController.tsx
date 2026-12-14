import { useEffect } from 'react';
import { useResolvedTheme } from '../hooks/useResolvedTheme';

/** Side-effect component: mirrors the theme setting onto <html data-theme>. */
export function ThemeController() {
  const theme = useResolvedTheme();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return null;
}
