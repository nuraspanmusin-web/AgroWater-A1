import { useSelector } from 'react-redux';
import { useMediaQuery } from '@/shared/hooks';
import { selectTheme } from '../model/settingsSlice';

export function useResolvedTheme(): 'light' | 'dark' {
  const mode = useSelector(selectTheme);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  return mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
}
