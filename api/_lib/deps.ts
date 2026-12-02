import { createSupabaseSessionRepo } from './sessionRepo';
import type { ServiceDeps } from './sessionService';

/** Dependencies thật cho handler (tests thay bằng repo trong bộ nhớ qua vi.mock). */
export function getServiceDeps(): ServiceDeps {
  return { repo: createSupabaseSessionRepo() };
}
