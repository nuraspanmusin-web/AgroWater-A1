import { compareStrategies, quotaSweep, type AllocationItem, type AllocationObjective, type AllocationResult, type SweepPoint } from '@/domain/hydrology';

export interface SolveRequest {
  items: AllocationItem[];
  quota: number;
  objective: AllocationObjective;
}

export interface SolveResponse {
  results: AllocationResult[];
  sweep: SweepPoint[];
}

/**
 * Solver port (Dependency Inversion): the feature depends on this interface.
 * The default adapter runs the domain optimiser in the browser; it can be replaced
 * by a Web Worker or a server-side LP/MILP solver without touching UI or slice code.
 */
export interface AllocationSolver {
  solve(request: SolveRequest): Promise<SolveResponse>;
}

export const localAllocationSolver: AllocationSolver = {
  async solve({ items, quota, objective }) {
    return { results: compareStrategies(items, quota, objective), sweep: quotaSweep(items, objective, 20) };
  },
};
