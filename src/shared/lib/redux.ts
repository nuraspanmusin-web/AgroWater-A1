import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { useDispatch } from 'react-redux';

/**
 * Feature-agnostic dispatch hook. Features do not know the application's RootState —
 * each feature only declares the slice of state and the dependencies (DI) it needs.
 * Thunk return types are still inferred from the thunk action creators themselves.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyThunkDispatch = ThunkDispatch<any, any, UnknownAction>;
export const useThunkDispatch = useDispatch.withTypes<AnyThunkDispatch>();

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';
