/**
 * Public API of the dashboard module.
 *   import { DashboardModule, createLocalDashboardBackend } from './dashboard';
 */
export { DashboardModule, type DashboardModuleProps } from './DashboardModule';
export { createLocalDashboardBackend, type LocalDashboardOptions } from './backend/local';
export { createSupabaseDashboardBackend, type SupabaseDashboardOptions } from './backend/supabase';
export type * from './backend/types';
export { dashboardDictionaries, type DashboardLocale, type DashboardStrings } from './strings';
