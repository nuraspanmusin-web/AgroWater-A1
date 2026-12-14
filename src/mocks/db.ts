import type { Field } from '@/domain/hydrology';
import { storage } from '@/shared/lib';
import { seedFields, seedScenarios, seedTasks, seedUsers, type SeedUser } from './seed';
import type { IrrigationTask, Scenario } from '@/shared/api/contracts';

const KEY = 'agrowater.mockdb.v2';

interface Tables {
  users: SeedUser[];
  fields: Field[];
  tasks: IrrigationTask[];
  scenarios: Scenario[];
}

const fresh = (): Tables => structuredClone({ users: seedUsers, fields: seedFields, tasks: seedTasks, scenarios: seedScenarios });

let tables: Tables = storage.get<Tables | null>(KEY, null) ?? fresh();

/** In-memory "database" of the mock backend, persisted to localStorage between reloads. */
export const db = {
  get tables(): Tables {
    return tables;
  },
  commit() {
    storage.set(KEY, tables);
  },
  reset() {
    tables = fresh();
    storage.remove(KEY);
  },
};
