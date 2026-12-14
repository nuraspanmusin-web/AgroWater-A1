import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useThunkDispatch } from '@/shared/lib';
import { fetchTasks, selectAllTasks, type TasksState } from '../model/tasksSlice';

export function useTasks() {
  const dispatch = useThunkDispatch();
  const tasks = useSelector(selectAllTasks);
  const status = useSelector((s: { tasks: TasksState }) => s.tasks.status);
  const error = useSelector((s: { tasks: TasksState }) => s.tasks.error);
  useEffect(() => {
    dispatch(fetchTasks());
  }, [dispatch]);
  const reload = useCallback(() => dispatch(fetchTasks({ force: true })), [dispatch]);
  return { tasks, status, error, reload };
}
