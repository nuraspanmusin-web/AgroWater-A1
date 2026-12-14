/** Public API of the `allocation` feature. */
export { createScenariosApi, type ScenariosApi } from './api/scenariosApi';
export { localAllocationSolver, type AllocationSolver, type SolveRequest, type SolveResponse } from './lib/solver';
export { buildAllocationItems } from './lib/buildItems';
export {
  allocationSlice,
  runAllocation,
  saveScenario,
  fetchScenarios,
  scenariosInvalidated,
  selectAllocationRun,
  type AllocationDeps,
  type AllocationState,
} from './model/allocationSlice';
export { AllocationWorkspace } from './containers/AllocationWorkspace';
