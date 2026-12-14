import type { Field, RegionId, WeatherDay } from '@/domain/hydrology';

/**
 * API contract (DTOs) — the single typed description of the REST API.
 * Both the client feature APIs and the mock backend depend on it, never on each other.
 */
export type UserRole = 'admin' | 'agronomist' | 'viewer';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  position: string;
  organization: string;
  phone?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type TaskStatus = 'planned' | 'inProgress' | 'done';
export type TaskType = 'irrigation' | 'inspection' | 'maintenance';

export interface IrrigationTask {
  id: string;
  title: string;
  fieldId: string;
  type: TaskType;
  status: TaskStatus;
  dueDate: string;
  /** Planned gross volume, m³ (irrigation tasks) */
  volume?: number;
  assignee: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeatherResponse {
  region: RegionId;
  latitude: number;
  date: string;
  days: WeatherDay[];
}

export interface Scenario {
  id: string;
  name: string;
  createdAt: string;
  author: string;
  params: { quota: number; horizonDays: number; objective: string; simulationDate: string };
  summary: Array<{ strategy: string; totalRevenue: number; meanRelativeYield: number; fairness: number; totalAllocated: number }>;
}

export type FieldInput = Omit<Field, 'id' | 'createdAt' | 'updatedAt'>;
export type TaskInput = Omit<IrrigationTask, 'id' | 'createdAt' | 'updatedAt'>;
