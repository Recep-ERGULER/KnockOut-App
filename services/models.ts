export type Exercise = {
  id: string; name: string; sets: number; reps: string; rest: string;
  usesWeight?: boolean; trackingType?: string; workSeconds?: number;
  description?: string; purpose?: string; exerciseKey?: string;
};
export type Program = {
  id: string; title: string; exercises: Exercise[]; isCustom?: boolean;
  description?: string; icon?: string; [key: string]: unknown;
};
export type SetRecord = {
  exerciseId: string; name: string; set: number; reps: number;
  weight: number; seconds: number; type: 'round' | 'strength';
};
export type Workout = {
  id: string; date: string; categoryId: string; categoryTitle: string;
  duration: number; weights: Record<string, number | string>; sets?: SetRecord[];
  deleted?: boolean; legacy?: boolean;
};
export type Profile = {
  displayName?: string; email?: string; weight?: string; height?: string;
  isPublic?: boolean; prs?: Record<string, number>;
  manualPrs?: Record<string, number>; stats?: { totalWorkouts: number; totalWeight: number };
  [key: string]: unknown;
};
export type Draft = {
  id: string; program: Program; index: number; set: number;
  phase: 'prepare' | 'exercise' | 'rest' | 'finished';
  phaseStartedAt: number; phaseSeconds: number; elapsed: number; startedAt: number;
  pausedAt: number | null; sets: SetRecord[];
};
export type Pending = { kind: 'workouts' | 'programs' | 'profile'; id: string; version: string };
export type Account = {
  schema: 1; profile: Profile; workouts: Workout[]; programs: Program[];
  draft: Draft | null; pending: Pending[]; cloudReady: boolean; migrationDone: boolean;
  legacyHistoryAvailable: boolean;
};
