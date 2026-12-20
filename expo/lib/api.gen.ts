// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface CreateHabitInput {
  name: string;
  description: string | null;
  category: string;
  color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink";
  trackingType: "check" | "number" | "duration";
  target: number;
  unit: string | null;
  scheduleType: "daily" | "weekdays" | "weekends" | "custom";
  /**
   * @maxItems 7
   */
  scheduleDays: number[];
  timeOfDay: "morning" | "afternoon" | "evening" | "night";
  startDate: string;
}
export interface CreateHabitOutput {
  id: string;
  name: string;
  description: string | null;
  category: string;
  color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
  trackingType: "check" | "number" | "duration" | "__unknown__";
  target: number;
  unit: string | null;
  scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
  scheduleDays: number[];
  timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
  startDate: string;
  status: "active" | "paused" | "archived" | "__unknown__";
}
export function createHabit(input: CreateHabitInput): Promise<CreateHabitOutput> {
  return api.post<CreateHabitOutput>(`/api/public/habits`, input).then((data) => _knownEnums(data, {"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}}) as CreateHabitOutput);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteHabitInput {
  id: string;
}
export interface DeleteHabitOutput {
  ok: boolean;
}
export function deleteHabit(input: DeleteHabitInput): Promise<DeleteHabitOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteHabitOutput>(`/api/public/habits/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetDayInput {
  date: string;
}
export interface GetDayOutput {
  date: string;
  items: {
    habit: {
      id: string;
      name: string;
      description: string | null;
      category: string;
      color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
      trackingType: "check" | "number" | "duration" | "__unknown__";
      target: number;
      unit: string | null;
      scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
      scheduleDays: number[];
      timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
      startDate: string;
      status: "active" | "paused" | "archived" | "__unknown__";
    };
    log: {
      status: "completed" | "in_progress" | "skipped" | "__unknown__";
      value: number;
      note: string | null;
    } | null;
  }[];
  summary: {
    scheduled: number;
    completed: number;
    inProgress: number;
    skipped: number;
    pending: number;
    percent: number | null;
  };
  streak: {
    current: number;
    longest: number;
  };
  week: {
    date: string;
    percent: number | null;
  }[];
  habitCount: number;
}
export function getDay(input: GetDayInput): Promise<GetDayOutput> {
  return api.get<GetDayOutput>(`/api/public/day` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"items":{"items":{"props":{"habit":{"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}},"log":{"anyOf":{"object":{"props":{"status":{"enum":["completed","in_progress","skipped"]}}}}}}}}}}) as GetDayOutput);
}

export interface GetProfileOutput {
  fullName: string | null;
  timezone: string;
  wakeTime: string | null;
  sleepTime: string | null;
  focusAreas: string[];
  peakTime: ("morning" | "afternoon" | "evening" | "night" | "__unknown__") | null;
  onboardedAt: string | null;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`).then((data) => _knownEnums(data, {"props":{"peakTime":{"anyOf":{"string":{"enum":["morning","afternoon","evening","night"]}}}}}) as GetProfileOutput);
}

export interface ListHabitsOutput {
  habits: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
    trackingType: "check" | "number" | "duration" | "__unknown__";
    target: number;
    unit: string | null;
    scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
    scheduleDays: number[];
    timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
    startDate: string;
    status: "active" | "paused" | "archived" | "__unknown__";
  }[];
}
export function listHabits(): Promise<ListHabitsOutput> {
  return api.get<ListHabitsOutput>(`/api/public/habits`).then((data) => _knownEnums(data, {"props":{"habits":{"items":{"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}}}}}) as ListHabitsOutput);
}

export interface SetHabitLogInput {
  habitId: string;
  date: string;
  status: ("completed" | "in_progress" | "skipped") | null;
  value?: number;
  note?: string | null;
}
export interface SetHabitLogOutput {
  log: {
    status: "completed" | "in_progress" | "skipped" | "__unknown__";
    value: number;
    note: string | null;
  } | null;
}
export function setHabitLog(input: SetHabitLogInput): Promise<SetHabitLogOutput> {
  return api.put<SetHabitLogOutput>(`/api/public/habit-logs`, input).then((data) => _knownEnums(data, {"props":{"log":{"anyOf":{"object":{"props":{"status":{"enum":["completed","in_progress","skipped"]}}}}}}}) as SetHabitLogOutput);
}

export interface UpdateHabitInput {
  id: string;
  name?: string;
  description?: string | null;
  category?: string;
  color?: "blue" | "cyan" | "violet" | "green" | "orange" | "pink";
  trackingType?: "check" | "number" | "duration";
  target?: number;
  unit?: string | null;
  scheduleType?: "daily" | "weekdays" | "weekends" | "custom";
  /**
   * @maxItems 7
   */
  scheduleDays?: number[];
  timeOfDay?: "morning" | "afternoon" | "evening" | "night";
  status?: "active" | "paused" | "archived";
}
export interface UpdateHabitOutput {
  id: string;
  name: string;
  description: string | null;
  category: string;
  color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
  trackingType: "check" | "number" | "duration" | "__unknown__";
  target: number;
  unit: string | null;
  scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
  scheduleDays: number[];
  timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
  startDate: string;
  status: "active" | "paused" | "archived" | "__unknown__";
}
export function updateHabit(input: UpdateHabitInput): Promise<UpdateHabitOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateHabitOutput>(`/api/public/habits/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}}) as UpdateHabitOutput);
}

export interface UpdateProfileInput {
  fullName?: string | null;
  timezone?: string;
  wakeTime?: string | null;
  sleepTime?: string | null;
  /**
   * @maxItems 8
   */
  focusAreas?: string[];
  peakTime?: ("morning" | "afternoon" | "evening" | "night") | null;
  onboarded?: true;
}
export interface UpdateProfileOutput {
  fullName: string | null;
  timezone: string;
  wakeTime: string | null;
  sleepTime: string | null;
  focusAreas: string[];
  peakTime: ("morning" | "afternoon" | "evening" | "night" | "__unknown__") | null;
  onboardedAt: string | null;
}
export function updateProfile(input: UpdateProfileInput = {}): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input).then((data) => _knownEnums(data, {"props":{"peakTime":{"anyOf":{"string":{"enum":["morning","afternoon","evening","night"]}}}}}) as UpdateProfileOutput);
}
