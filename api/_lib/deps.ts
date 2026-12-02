import { createSupabaseSessionRepo } from './sessionRepo.js';
import type { ServiceDeps } from './sessionService.js';

/** Dependencies thật cho handler (tests thay bằng repo trong bộ nhớ qua vi.mock). */
export function getServiceDeps(): ServiceDeps {
  return { repo: createSupabaseSessionRepo() };
}
