/** Runtime knobs of the mock backend, controlled from Settings → «Режим разработчика». */
export interface MockServerConfig {
  /** Artificial latency per request, ms */
  latencyMs: number;
  /** Probability 0..1 that a data request fails with 503 */
  errorRate: number;
}

export const mockConfig: MockServerConfig = { latencyMs: 450, errorRate: 0 };

export function configureMockServer(patch: Partial<MockServerConfig>) {
  Object.assign(mockConfig, patch);
}
