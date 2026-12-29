/** Opt-in controls for the dashboard preset. See gallery/dashboard.html for the markup. */
export interface LicenseFields {
  badge: 'L' | 'D' | 'C' | 'B' | 'A' | 'B5' | 'Elite';
  title: string;
  value: string;
  number: string;
  next: string;
  gap?: string;
  remaining?: string;
}
export function createLicense(elements: {
  chip: HTMLButtonElement;
  card: HTMLElement;
  summary: HTMLElement;
  header?: HTMLElement | null;
}): { update(fields: LicenseFields): void };

export function createRoadmap(root: HTMLElement):
  (phase: HTMLDetailsElement, row?: HTMLElement | null) => void;
export function initTargetChoosers(choosers: Iterable<HTMLDetailsElement>, header?: HTMLElement | null): void;
export function foldExplanations(notes: Iterable<HTMLElement>): void;
export function foldList(list: HTMLElement, rows: number, count: number, noun: string): void;
export interface TickerItem { title: string; detail: string }
export function renderTicker(track: HTMLElement, items: TickerItem[], empty: TickerItem): void;

export interface HistorySeries {
  key: string;
  group: string;
  label: string;
  color: string;
  of?: string | null;
  field?: string;
  bytes?: boolean;
}
export interface HistoryPoint {
  ts: string;
  [field: string]: unknown;
}
export function createHistoryChart(options: {
  prefix: string;
  storageKey: string;
  series: HistorySeries[];
  defaults: string[];
  inspector?: HTMLInputElement;
  output?: HTMLElement;
}): { update(data: HistoryPoint[], definitions?: HistorySeries[]): void };
export function matchingSeries(scope: 'all' | 'game'): HistorySeries[];
export function matchingPoints(runs: Record<string, unknown>[]): HistoryPoint[];
