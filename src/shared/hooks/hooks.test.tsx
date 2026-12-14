import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDebounce } from './useDebounce';
import { useDisclosure } from './useDisclosure';
import { useLocalStorage } from './useLocalStorage';

describe('shared hooks', () => {
  it('useDebounce delays updates', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 300), { initialProps: { v: 'a' } });
    rerender({ v: 'ab' });
    expect(result.current).toBe('a');
    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toBe('ab');
    vi.useRealTimers();
  });

  it('useLocalStorage persists the value', () => {
    const { result } = renderHook(() => useLocalStorage('k', 1));
    act(() => result.current[1]((p) => p + 1));
    expect(result.current[0]).toBe(2);
    expect(JSON.parse(localStorage.getItem('k')!)).toBe(2);
  });

  it('useDisclosure toggles', () => {
    const { result } = renderHook(() => useDisclosure());
    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.close());
    expect(result.current.isOpen).toBe(false);
  });
});
