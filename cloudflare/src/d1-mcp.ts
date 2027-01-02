import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import type { AuthEnv, AuthUser } from "./auth";
import { trimEdgeChar, trimTrailingChar } from "./string-trim";

export interface Env extends AuthEnv {
  DB: D1Database;
}

export interface DocumentRecord {
  id: string;
  slug: string | null;
  project_id: string | null;
  card_id: string | null;
  title: string;
  body: string;
  category: string;
  tags: string[];
  pinned: boolean;
  source_agent: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface StandardRecord {
  id: string;
  title: string;
  body: string;
  tags: string[];
  status: "active" | "archived";
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  name: string;
  repo: string | null;
  description: string | null;
  status: "active" | "paused" | "archived";
  color: string;
  target_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  counts: {
    total: number;
    done: number;
    running: number;
    blocked: number;
    review: number;
  };
}

export interface CompanyRecord {
  id: string;
  name: string;
  full_name: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskStep {
  text: string;
  done: boolean;
}

export interface CompanyTaskRecord {
  id: string;
  title: string;
  company_id: string | null;
  category: string;
  kind: "work" | "test";
  link: string;
  owner: string | null;
  stage: "todo" | "doing" | "blocked" | "review" | "done";
  priority: "high" | "normal" | "low";
  due_date: string | null;
  due_day: number | null;
  repeat_rule: "none" | "weekly" | "monthly" | "quarterly" | "yearly" | "tds" | "tds_return";
  note: string;
  proof: string;
  steps: TaskStep[];
  last_update: string | null;
  last_update_by: string | null;
  last_update_at: string | null;
  done_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CardRecord {
  id: string;
  title: string;
  description: string | null;
  status: "triage" | "todo" | "ready" | "running" | "blocked" | "review" | "done";
  assignee: string | null;
  lease_agent: string | null;
  lease_expires_at: string | null;
  snoozed_until: string | null;
  revision_token: string;
  version: number;
  project_id: string | null;
  priority: "urgent" | "high" | "medium" | "low";
  labels: string[];
  due_date: string | null;
  estimated_minutes: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RunRecord {
  id: string;
  card_id: string;
  actor: string;
  agent: string;
  repo: string | null;
  branch: string | null;
  tier: "lite" | "standard" | "heavy";
  vcpu: number;
  memory_mib: number;
  disk_mb: number;
  max_duration_sec: number;
  status: "queued" | "running" | "completed" | "failed" | "stopped" | "timed_out";
  sandbox_id: string | null;
  prompt: string;
  summary: string | null;
  diff_excerpt: string | null;
  exit_code: number | null;
  error: string | null;
  started_at: string;
  finished_at: string | null;
  updated_at: string;
}

export interface ApprovalRecord {
  id: string;
  run_id: string;
  card_id: string | null;
  title: string;
  requested_by: string;
  risk: "low" | "medium" | "high" | "critical";
  detail: string;
  status: "pending" | "approved" | "rejected";
  decided_by: string | null;
  decision_note: string | null;
  created_at: string;
  decided_at: string | null;
}

export interface OpsEventRecord {
  seq: number;
  id: string;
  type: string;
  kind: string;
  severity: string;
  repo: string | null;
  title: string;
  detail: string | null;
  link: string | null;
  resolves: string | null;
  source: string | null;
  received_at: string;
  resolved: boolean;
  payload: unknown;
}

export interface MessageRecord {
  seq: number;
  id: string;
  thread_id: string | null;
  card_id: string | null;
  from_handle: string;
  to_handle: string;
  command: string | null;
  body: string;
  status: "unread" | "claimed" | "done";
  created_at: string;
  updated_at: string;
}

export interface FactoryStageSummary {
  id: "agent" | "landing" | "gate" | "merge" | "postmerge" | "verdict";
  label: string;
  hint: string;
  kinds: readonly string[];
  count: number;
  last: {
    id: string;
    kind: string;
    title: string;
    repo: string | null;
    received_at: string;
  } | null;
}

export interface ApiKeyRecord {
  id: string;
  label: string;
  prefix: string;
  owner_email: string;
  owner_name: string;
  created_by: string;
  last_used_at: string | null;
  revoked_at: string | null;
  expires_at: string | null;
  created_at: string;
  active: boolean;
}

export interface TeamMemberRecord {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "member" | "viewer";
  status: "active" | "invited" | "suspended";
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScheduleRecord {
  id: string;
  name: string;
  cron: string;
  target: string;
  command: string | null;
  payload: string;
  enabled: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  source: "bloodboard" | "snxwboard";
}

export interface CompliancePresetInfo {
  key: string;
  label: string;
  pack: "gst" | "tds" | "pf_esic" | "roc" | "advance_tax" | "annual";
  rule: "none" | "weekly" | "monthly" | "quarterly" | "yearly" | "tds" | "tds_return";
  next_due_date: string;
  description: string;
}

export interface ShipMatrixRow {
  project_id: string | null;
  project_name: string;
  slug: string;
  repo: string | null;
  color: string;
  status: string;
  counts: {
    triage: number;
    todo: number;
    ready: number;
    running: number;
    blocked: number;
    review: number;
    done: number;
    total: number;
  };
  progress_pct: number;
  recent_events_24h: number;
  last_event_at: string | null;
  last_event_kind: string | null;
  last_event_title: string | null;
}

export interface FleetAgentSummary {
  agent: string;
  status: "running" | "queued" | "online" | "idle";
  active_runs: number;
  leased_cards: number;
  last_repo: string | null;
  last_branch: string | null;
  last_seen_at: string | null;
  source: "runs" | "cards" | "presence";
}

interface NoteRow {
  id: string;
  slug: string | null;
  project_id: string | null;
  card_id: string | null;
  title: string;
  body: string;
  category: string;
  tags: string;
  pinned: number;
  source_agent: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface StandardRow {
  id: string;
  title: string;
  body: string;
  tags: string;
  status: "active" | "archived";
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface ProjectRow {
  id: string;
  slug: string;
  name: string;
  repo: string | null;
  description: string | null;
  status: "active" | "paused" | "archived";
  color: string;
  target_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface CompanyTaskRow {
  id: string;
  title: string;
  company_id: string | null;
  category: string;
  kind: "work" | "test";
  link: string;
  owner: string | null;
  stage: "todo" | "doing" | "blocked" | "review" | "done";
  priority: "high" | "normal" | "low";
  due_date: string | null;
  due_day: number | null;
  repeat_rule: "none" | "weekly" | "monthly" | "quarterly" | "yearly" | "tds" | "tds_return";
  note: string;
  proof: string;
  steps: string;
  last_update: string | null;
  last_update_by: string | null;
  last_update_at: string | null;
  done_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface CardRow {
  id: string;
  title: string;
  description: string | null;
  status: "triage" | "todo" | "ready" | "running" | "blocked" | "review" | "done";
  assignee: string | null;
  lease_agent: string | null;
  lease_expires_at: string | null;
  snoozed_until: string | null;
  revision_token: string;
  version: number;
  project_id: string | null;
  priority: "urgent" | "high" | "medium" | "low";
  labels: string;
  due_date: string | null;
  estimated_minutes: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface RunRow {
  id: string;
  card_id: string;
  actor: string;
  agent: string;
  repo: string | null;
  branch: string | null;
  tier: "lite" | "standard" | "heavy";
  vcpu: number;
  memory_mib: number;
  disk_mb: number;
  max_duration_sec: number;
  status: "queued" | "running" | "completed" | "failed" | "stopped" | "timed_out";
  sandbox_id: string | null;
  prompt: string;
  summary: string | null;
  diff_excerpt: string | null;
  exit_code: number | null;
  error: string | null;
  started_at: string;
  finished_at: string | null;
  updated_at: string;
}

interface ApprovalRow {
  id: string;
  workspace_id: string;
  run_id: string;
  card_id: string | null;
  title: string;
  requested_by: string;
  risk: "low" | "medium" | "high" | "critical";
  detail: string;
  status: "pending" | "approved" | "rejected";
  decided_by: string | null;
  decision_note: string | null;
  created_at: string;
  decided_at: string | null;
}

interface OpsEventRow {
  seq: number;
  id: string;
  type: string;
  source: string | null;
  payload: string;
  resolves: string | null;
  received_at: string;
}

interface ToolAnnotations {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
}

interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  annotations: ToolAnnotations;
  inputSchema: Record<string, unknown>;
}

interface RpcRequest {
  jsonrpc?: unknown;
  id?: unknown;
  method?: unknown;
  params?: unknown;
}

interface RpcResultEnvelope {
  response: unknown | null;
  httpStatus: number;
}

class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly extra?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    extra?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export interface CloudflareConnectionRecord {
  connected: boolean;
  account_id?: string;
  token_prefix?: string;
  label?: string | null;
  connected_by?: string | null;
  updated_at?: string;
}

const MAX_BODY_BYTES = 1024 * 1024;
const APPROVAL_RISKS = ["low", "medium", "high", "critical"] as const;
const TASK_STAGES = ["todo", "doing", "blocked", "review", "done"] as const;
const TASK_PRIORITIES = ["high", "normal", "low"] as const;
const TASK_KINDS = ["work", "test"] as const;
const TASK_CATEGORIES = [
  "Notice",
  "Registration",
  "Banking",
  "Compliance",
  "Digital",
  "Marketing",
  "HR",
  "Documents",
  "CEO task",
  "Other",
] as const;
const REPEAT_RULES = [
  "none",
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
  "tds",
  "tds_return",
] as const;
const SANDBOX_TIERS = {
  lite: { vcpu: 1, memory_mib: 2048, disk_mb: 8000, default_max_duration_sec: 600 },
  standard: { vcpu: 4, memory_mib: 8192, disk_mb: 20000, default_max_duration_sec: 900 },
  heavy: { vcpu: 8, memory_mib: 24576, disk_mb: 40000, default_max_duration_sec: 1200 },
} as const;
const TERMINAL_RUN_STATUSES = new Set(["completed", "failed", "stopped", "timed_out"]);

const FACTORY_STAGES: readonly {
  id: FactoryStageSummary["id"];
  label: string;
  kinds: readonly string[];
  hint: string;
}[] = [
  { id: "agent", label: "Agent work", kinds: ["robot"], hint: "runs dispatched or finished" },
  { id: "landing", label: "Landing", kinds: ["pr_opened"], hint: "PRs opened, waiting on checks" },
  { id: "gate", label: "Gate", kinds: ["gate"], hint: "review and policy verdicts" },
  { id: "merge", label: "Merge", kinds: ["merged"], hint: "merged into default branch" },
  { id: "postmerge", label: "CI / batch", kinds: ["ci", "digest"], hint: "CI runs and daily digests" },
  { id: "verdict", label: "Verdict", kinds: ["fixed", "broken"], hint: "landed clean or broke" },
];

const CARD_STATUSES = ["triage", "todo", "ready", "running", "blocked", "review", "done"] as const;
const CARD_PRIORITIES = ["urgent", "high", "medium", "low"] as const;
const TEAM_ROLES = ["owner", "admin", "member", "viewer"] as const;
const TEAM_STATUSES = ["active", "invited", "suspended"] as const;
const STANDARD_STATUSES = ["active", "archived"] as const;
const TDS_RETURN_MONTHS = [0, 4, 6, 9];
const COMPLIANCE_NOTE = "Confirm the date and whether it applies with your CA.";

const APPROVALS_INIT = new WeakMap<D1Database, Promise<void>>();
const BB_TABLES_INIT = new WeakMap<D1Database, Promise<void>>();

function ensureBloodboardTables(db: D1Database): Promise<void> {
  const existing = BB_TABLES_INIT.get(db);
  if (existing) return existing;
  const promise = db
    .batch([
      db.prepare(
        `CREATE TABLE IF NOT EXISTS bb_api_keys (
           id TEXT PRIMARY KEY,
           workspace_id TEXT NOT NULL DEFAULT 'workspace',
           label TEXT NOT NULL,
           prefix TEXT NOT NULL,
           key_hash TEXT NOT NULL UNIQUE,
           owner_email TEXT NOT NULL DEFAULT '',
           owner_name TEXT NOT NULL DEFAULT '',
           created_by TEXT NOT NULL,
           last_used_at TEXT,
           revoked_at TEXT,
           expires_at TEXT,
           created_at TEXT NOT NULL
         )`,
      ),
      db.prepare(
        `CREATE INDEX IF NOT EXISTS idx_bb_api_keys_ws
           ON bb_api_keys(workspace_id, revoked_at, created_at DESC)`,
      ),
      db.prepare(
        `CREATE INDEX IF NOT EXISTS idx_bb_api_keys_hash
           ON bb_api_keys(key_hash)`,
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS bb_team_members (
           id TEXT PRIMARY KEY,
           workspace_id TEXT NOT NULL DEFAULT 'workspace',
           email TEXT NOT NULL,
           name TEXT NOT NULL,
           role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
           status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
           invited_by TEXT,
           created_at TEXT NOT NULL,
           updated_at TEXT NOT NULL,
           UNIQUE (workspace_id, email)
         )`,
      ),
      db.prepare(
        `CREATE INDEX IF NOT EXISTS idx_bb_team_members_ws
           ON bb_team_members(workspace_id, role, created_at ASC)`,
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS bb_schedules (
           id TEXT PRIMARY KEY,
           workspace_id TEXT NOT NULL DEFAULT 'workspace',
           name TEXT NOT NULL,
           cron TEXT NOT NULL,
           target TEXT NOT NULL,
           command TEXT,
           payload TEXT NOT NULL DEFAULT '',
           enabled INTEGER NOT NULL DEFAULT 1,
           last_run_at TEXT,
           next_run_at TEXT,
           created_by TEXT NOT NULL,
           created_at TEXT NOT NULL,
           updated_at TEXT NOT NULL
         )`,
      ),
      db.prepare(
        `CREATE INDEX IF NOT EXISTS idx_bb_schedules_ws
           ON bb_schedules(workspace_id, enabled, created_at DESC)`,
      ),
      db.prepare(
        `CREATE TABLE IF NOT EXISTS bb_cloudflare_connections (
           workspace_id TEXT PRIMARY KEY,
           account_id TEXT NOT NULL,
           token_enc TEXT NOT NULL,
           token_prefix TEXT NOT NULL,
           label TEXT,
           connected_by TEXT,
           updated_at TEXT NOT NULL
         )`,
      ),
    ])
    .then(() => undefined)
    .catch((err: unknown) => {
      BB_TABLES_INIT.delete(db);
      throw err;
    });
  BB_TABLES_INIT.set(db, promise);
  return promise;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy.buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function clampedDate(year: number, month: number, day: number): string {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

function dateParts(isoDate: string): [number, number, number] {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return [y, m - 1, d];
}

function firstMatchDate(from: string, dateInMonth: (year: number, month: number) => string | null): string {
  const [year, month] = dateParts(from);
  for (let offset = 0; offset <= 12; offset += 1) {
    const base = new Date(Date.UTC(year, month + offset, 1));
    const candidate = dateInMonth(base.getUTCFullYear(), base.getUTCMonth());
    if (candidate && candidate >= from) return candidate;
  }
  return from;
}

const monthlyOnDay = (day: number) => (today: string) =>
  firstMatchDate(today, (y, m) => clampedDate(y, m, day));
const yearlyOnMonthDay = (dueMonth: number, day: number) => (today: string) =>
  firstMatchDate(today, (y, m) => (m === dueMonth ? clampedDate(y, m, day) : null));
const tdsPaymentOnOrAfter = (from: string) =>
  firstMatchDate(from, (y, m) => clampedDate(y, m, m === 3 ? 30 : 7));
const tdsReturnOnOrAfter = (from: string) =>
  firstMatchDate(from, (y, m) => (TDS_RETURN_MONTHS.includes(m) ? clampedDate(y, m, 31) : null));

interface InternalCompliancePreset {
  key: string;
  label: string;
  pack: CompliancePresetInfo["pack"];
  rule: CompliancePresetInfo["rule"];
  description: string;
  first: (today: string) => string;
}

const COMPLIANCE_PRESETS: readonly InternalCompliancePreset[] = [
  { key: "gstr1", label: "GSTR-1 (monthly)", pack: "gst", rule: "monthly", description: "Monthly outward supplies return (11th).", first: monthlyOnDay(11) },
  { key: "gstr3b", label: "GSTR-3B (monthly)", pack: "gst", rule: "monthly", description: "Monthly summary GST return & payment (20th).", first: monthlyOnDay(20) },
  { key: "gstr9", label: "GSTR-9 (annual)", pack: "annual", rule: "yearly", description: "Annual GST reconciliation return (Dec 31).", first: yearlyOnMonthDay(11, 31) },
  { key: "tds_payment", label: "TDS payment", pack: "tds", rule: "tds", description: "Monthly TDS deposit (7th; Apr 30 for March).", first: tdsPaymentOnOrAfter },
  { key: "tds_return", label: "TDS return (24Q/26Q)", pack: "tds", rule: "tds_return", description: "Quarterly TDS statements 24Q/26Q.", first: tdsReturnOnOrAfter },
  { key: "pf", label: "PF ECR and payment", pack: "pf_esic", rule: "monthly", description: "Monthly EPFO ECR upload & deposit (15th).", first: monthlyOnDay(15) },
  { key: "esic", label: "ESIC contribution", pack: "pf_esic", rule: "monthly", description: "Monthly ESIC contribution deposit (15th).", first: monthlyOnDay(15) },
  { key: "advance_tax", label: "Advance tax", pack: "advance_tax", rule: "quarterly", description: "Quarterly advance tax instalment (15th).", first: (today) => firstMatchDate(today, (y, m) => (m % 3 === 2 ? clampedDate(y, m, 15) : null)) },
  { key: "agm", label: "AGM", pack: "roc", rule: "yearly", description: "Annual General Meeting (Sep 30).", first: yearlyOnMonthDay(8, 30) },
  { key: "aoc4", label: "ROC AOC-4", pack: "roc", rule: "yearly", description: "ROC financial statements filing (Oct 30).", first: yearlyOnMonthDay(9, 30) },
  { key: "mgt7", label: "ROC MGT-7 / MGT-7A", pack: "roc", rule: "yearly", description: "ROC annual return filing (Nov 29).", first: yearlyOnMonthDay(10, 29) },
  { key: "itr", label: "Income Tax Return (company)", pack: "annual", rule: "yearly", description: "Corporate ITR filing (Oct 31).", first: yearlyOnMonthDay(9, 31) },
];

const COMPLIANCE_PACK_ALIASES: Record<string, readonly string[]> = {
  gst: ["gstr1", "gstr3b"],
  tds: ["tds_payment", "tds_return"],
  pf_esic: ["pf", "esic"],
  roc: ["aoc4", "mgt7"],
  advance_tax: ["advance_tax"],
  annual: ["gstr9", "agm", "itr"],
  all: COMPLIANCE_PRESETS.map((p) => p.key),
};

function isValidCronExpr(cron: string): boolean {
  const fields = cron.trim().split(/\s+/);
  if (fields.length !== 5) return false;
  return fields.every((f) => /^[0-9*/,\-]+$/.test(f) && f.length <= 32);
}

function isEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function ensureApprovalsTable(db: D1Database): Promise<void> {
  const existing = APPROVALS_INIT.get(db);
  if (existing) return existing;
  const promise = db
    .batch([
      db.prepare(
        `CREATE TABLE IF NOT EXISTS bb_approvals (
           id TEXT PRIMARY KEY,
           workspace_id TEXT NOT NULL DEFAULT 'workspace',
           run_id TEXT NOT NULL DEFAULT '',
           card_id TEXT,
           title TEXT NOT NULL,
           requested_by TEXT NOT NULL,
           risk TEXT NOT NULL DEFAULT 'medium' CHECK (risk IN ('low', 'medium', 'high', 'critical')),
           detail TEXT NOT NULL DEFAULT '',
           status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
           decided_by TEXT,
           decision_note TEXT,
           created_at TEXT NOT NULL,
           decided_at TEXT
         )`,
      ),
      db.prepare(
        `CREATE INDEX IF NOT EXISTS idx_bb_approvals_status
           ON bb_approvals(workspace_id, status, created_at DESC)`,
      ),
    ])
    .then(() => undefined)
    .catch((err: unknown) => {
      APPROVALS_INIT.delete(db);
      throw err;
    });
  APPROVALS_INIT.set(db, promise);
  return promise;
}

const ENSURED_WORKSPACES = new WeakMap<D1Database, Set<string>>();

function workspaceIdOf(user: AuthUser): string {
  const raw = user.workspaceId?.trim();
  if (!raw) {
    throw new ApiError(403, "missing_workspace", "Authenticated user has no isolated workspaceId");
  }
  return raw;
}

async function ensureWorkspaceRow(db: D1Database, user: AuthUser): Promise<void> {
  const ws = workspaceIdOf(user);
  let seen = ENSURED_WORKSPACES.get(db);
  if (seen?.has(ws)) return;
  try {
    const fallbackName = user.email?.split("@")[0] || user.name || "Workspace";
    const name = (user.isOwnerWorkspace ? "SnxwFairies HQ" : `${fallbackName}'s Workspace`).slice(0, 120);
    await db
      .prepare("INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)")
      .bind(ws, name, nowIso())
      .run();
    if (!seen) {
      seen = new Set<string>();
      ENSURED_WORKSPACES.set(db, seen);
    }
    seen.add(ws);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes("no such table")) {
      console.error("ensureWorkspaceRow failed");
    }
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const rem = input.length % 4;
  if (rem === 1) return null;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - rem) % 4);
  try {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function deriveCfCryptoKey(env: Env): Promise<CryptoKey> {
  const secret = env.SESSION_SECRET?.trim();
  if (!secret) {
    throw new ApiError(
      503,
      "secret_unconfigured",
      "SESSION_SECRET must be configured to store Cloudflare API tokens securely",
    );
  }
  const encoded = new TextEncoder().encode(`bb-cf-conn-v1:${secret}`);
  const copy = new Uint8Array(encoded.byteLength);
  copy.set(encoded);
  const hash = await crypto.subtle.digest("SHA-256", copy.buffer);
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptWorkspaceSecret(env: Env, workspaceId: string, plaintext: string): Promise<string> {
  const key = await deriveCfCryptoKey(env);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const enc = new TextEncoder();
  const data = enc.encode(plaintext);
  const aad = enc.encode(workspaceId);
  const dataBuf = new Uint8Array(data.byteLength);
  dataBuf.set(data);
  const aadBuf = new Uint8Array(aad.byteLength);
  aadBuf.set(aad);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aadBuf.buffer },
    key,
    dataBuf.buffer,
  );
  return `v1:${bytesToBase64Url(iv)}:${bytesToBase64Url(new Uint8Array(ct))}`;
}

async function decryptWorkspaceSecret(env: Env, workspaceId: string, encoded: string): Promise<string> {
  const parts = encoded.split(":");
  if (parts.length !== 3 || parts[0] !== "v1") {
    throw new ApiError(500, "corrupt_credential", "Stored Cloudflare credential format is invalid");
  }
  const iv = base64UrlToBytes(parts[1]!);
  const ct = base64UrlToBytes(parts[2]!);
  if (!iv || iv.byteLength !== 12 || !ct) {
    throw new ApiError(500, "corrupt_credential", "Stored Cloudflare credential could not be decoded");
  }
  const key = await deriveCfCryptoKey(env);
  const ivBuf = new Uint8Array(iv.byteLength);
  ivBuf.set(iv);
  const ctBuf = new Uint8Array(ct.byteLength);
  ctBuf.set(ct);
  const aad = new TextEncoder().encode(workspaceId);
  const aadBuf = new Uint8Array(aad.byteLength);
  aadBuf.set(aad);
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBuf, additionalData: aadBuf.buffer },
      key,
      ctBuf.buffer,
    );
    return new TextDecoder().decode(plain);
  } catch {
    throw new ApiError(500, "decrypt_failed", "Stored Cloudflare credential could not be decrypted");
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

function actorHandle(user: AuthUser): string {
  const explicit = normalizeHandle(user.handle);
  if (explicit) return explicit;
  if (user.provider === "api_key") return "@api";
  const base = trimEdgeChar(
    (user.email.split("@")[0] || user.name || user.id)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-"),
    "-",
  ).slice(0, 40);
  return `@${base || "operator"}`;
}

function normalizeHandle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/^@+/, "");
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(trimmed)) return null;
  return `@${trimmed.toLowerCase()}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function optionalString(value: unknown, maxLen: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function parseIntClamped(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === "string" ? Number.parseInt(raw, 10) : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function parseStringArray(text: string): string[] {
  const parsed = safeJsonParse(text);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string");
}

function parseTaskSteps(text: string): TaskStep[] {
  const parsed = safeJsonParse(text);
  if (!Array.isArray(parsed)) return [];
  const out: TaskStep[] = [];
  for (const item of parsed) {
    if (isRecord(item) && typeof item.text === "string") {
      out.push({ text: item.text, done: item.done === true });
    }
  }
  return out;
}

function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return [...new Set(raw.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 64)).filter(Boolean))].slice(0, 24);
  }
  if (typeof raw === "string") {
    return [...new Set(raw.split(",").map((x) => x.trim().slice(0, 64)).filter(Boolean))].slice(0, 24);
  }
  return [];
}

function slugify(value: string): string {
  const cleaned = trimEdgeChar(
    value.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    "-",
  ).slice(0, 80);
  return cleaned || `doc-${crypto.randomUUID().slice(0, 8)}`;
}

function todayInIndia(): string {
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}

function addDays(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === value;
}

function mapRunStatusInput(raw: string): RunRecord["status"] | null {
  switch (raw.trim().toLowerCase()) {
    case "queued":
      return "queued";
    case "running":
      return "running";
    case "completed":
    case "succeeded":
      return "completed";
    case "failed":
      return "failed";
    case "stopped":
    case "cancelled":
    case "canceled":
      return "stopped";
    case "timed_out":
      return "timed_out";
    default:
      return null;
  }
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

function auditStmt(
  db: D1Database,
  workspaceId: string,
  actor: string,
  action: string,
  subject: string | null,
  detail: Record<string, unknown> = {},
): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO audit_events (id, workspace_id, actor, action, subject, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(newId("aud"), workspaceId, actor, action, subject, JSON.stringify(detail), nowIso());
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const lenHeader = request.headers.get("content-length");
  if (lenHeader) {
    const len = Number.parseInt(lenHeader, 10);
    if (Number.isFinite(len) && len > MAX_BODY_BYTES) {
      throw new ApiError(413, "payload_too_large", "Request body exceeds 1 MB");
    }
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    throw new ApiError(413, "payload_too_large", "Request body exceeds 1 MB");
  }
  if (!text.trim()) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "Body must be valid JSON");
  }
  if (!isRecord(parsed)) {
    throw new ApiError(400, "invalid_json", "Body must be a JSON object");
  }
  return parsed;
}

function presentDocument(row: NoteRow): DocumentRecord {
  return {
    id: row.id,
    slug: row.slug,
    project_id: row.project_id,
    card_id: row.card_id,
    title: row.title,
    body: row.body,
    category: row.category || "general",
    tags: parseStringArray(row.tags),
    pinned: row.pinned === 1,
    source_agent: row.source_agent,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function presentStandard(row: StandardRow): StandardRecord {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    tags: parseStringArray(row.tags),
    status: row.status,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function presentTask(row: CompanyTaskRow): CompanyTaskRecord {
  return {
    id: row.id,
    title: row.title,
    company_id: row.company_id,
    category: row.category,
    kind: row.kind,
    link: row.link,
    owner: row.owner,
    stage: row.stage,
    priority: row.priority,
    due_date: row.due_date,
    due_day: row.due_day,
    repeat_rule: row.repeat_rule,
    note: row.note,
    proof: row.proof,
    steps: parseTaskSteps(row.steps),
    last_update: row.last_update,
    last_update_by: row.last_update_by,
    last_update_at: row.last_update_at,
    done_at: row.done_at,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function presentCard(row: CardRow): CardRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    assignee: row.assignee,
    lease_agent: row.lease_agent,
    lease_expires_at: row.lease_expires_at,
    snoozed_until: row.snoozed_until,
    revision_token: row.revision_token,
    version: row.version,
    project_id: row.project_id,
    priority: row.priority,
    labels: parseStringArray(row.labels),
    due_date: row.due_date,
    estimated_minutes: row.estimated_minutes,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function presentApproval(row: ApprovalRow): ApprovalRecord {
  return {
    id: row.id,
    run_id: row.run_id,
    card_id: row.card_id,
    title: row.title,
    requested_by: row.requested_by,
    risk: row.risk,
    detail: row.detail,
    status: row.status,
    decided_by: row.decided_by,
    decision_note: row.decision_note,
    created_at: row.created_at,
    decided_at: row.decided_at,
  };
}

function normalizeOpsRow(row: OpsEventRow, resolvedIds: ReadonlySet<string>): OpsEventRecord {
  const payload = safeJsonParse(row.payload);
  const rec = isRecord(payload) ? payload : {};
  const kind = typeof rec.kind === "string" && rec.kind.trim() ? rec.kind.trim() : row.type;
  const severity =
    typeof rec.severity === "string" && rec.severity.trim()
      ? rec.severity.trim().toLowerCase()
      : kind === "broken" || kind === "error"
        ? "bad"
        : kind === "needs_you" || kind === "blocked" || kind === "warn"
          ? "you"
          : kind === "fixed" || kind === "merged" || kind === "success"
            ? "ok"
            : "info";
  const repo = typeof rec.repo === "string" && rec.repo.trim() ? rec.repo.trim() : null;
  const title =
    typeof rec.title === "string" && rec.title.trim()
      ? rec.title.trim()
      : typeof rec.summary === "string" && rec.summary.trim()
        ? rec.summary.trim()
        : typeof rec.message === "string" && rec.message.trim()
          ? rec.message.trim().slice(0, 140)
          : `${row.type}${repo ? ` · ${repo}` : ""}`;
  const detail =
    typeof rec.detail === "string" && rec.detail.trim()
      ? rec.detail.trim()
      : typeof rec.message === "string" && rec.message.trim()
        ? rec.message.trim()
        : null;
  const link = typeof rec.link === "string" && rec.link.trim() ? rec.link.trim() : null;
  const resolves =
    row.resolves && row.resolves.trim()
      ? row.resolves.trim()
      : typeof rec.resolves === "string" && rec.resolves.trim()
        ? rec.resolves.trim()
        : null;
  return {
    seq: row.seq,
    id: row.id,
    type: row.type,
    kind,
    severity,
    repo,
    title,
    detail,
    link,
    resolves,
    source: row.source,
    received_at: row.received_at,
    resolved: resolvedIds.has(row.id),
    payload,
  };
}

// ---------- Shared Brain Documents (backed by live `notes` table) ----------

async function listDocuments(
  env: Env,
  user: AuthUser,
  opts: { q?: string; category?: string; tag?: string; projectId?: string; limit?: number } = {},
): Promise<DocumentRecord[]> {
  const ws = workspaceIdOf(user);
  const conditions: string[] = ["workspace_id = ?"];
  const binds: (string | number)[] = [ws];

  if (opts.category?.trim()) {
    conditions.push("category = ?");
    binds.push(opts.category.trim());
  }
  if (opts.projectId?.trim()) {
    conditions.push("project_id = ?");
    binds.push(opts.projectId.trim());
  }
  if (opts.tag?.trim()) {
    conditions.push("tags LIKE ? ESCAPE '\\'");
    binds.push(`%${escapeLike(opts.tag.trim())}%`);
  }
  if (opts.q?.trim()) {
    const like = `%${escapeLike(opts.q.trim())}%`;
    conditions.push(
      "(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR COALESCE(slug, '') LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\')",
    );
    binds.push(like, like, like, like, like);
  }

  const limit = parseIntClamped(opts.limit, 100, 1, 200);
  const res = await env.DB.prepare(
    `SELECT id, slug, project_id, card_id, title, body, category, tags, pinned, source_agent, created_by, created_at, updated_at
       FROM notes
      WHERE ${conditions.join(" AND ")}
      ORDER BY pinned DESC, updated_at DESC
      LIMIT ?`,
  )
    .bind(...binds, limit)
    .all<NoteRow>();
  return (res.results ?? []).map(presentDocument);
}

async function readDocument(env: Env, user: AuthUser, idOrSlug: string): Promise<DocumentRecord | null> {
  const key = idOrSlug.trim();
  if (!key) return null;
  const ws = workspaceIdOf(user);
  const row = await env.DB.prepare(
    `SELECT id, slug, project_id, card_id, title, body, category, tags, pinned, source_agent, created_by, created_at, updated_at
       FROM notes
      WHERE workspace_id = ? AND (id = ? OR slug = ?)
      ORDER BY CASE WHEN id = ? THEN 0 ELSE 1 END
      LIMIT 1`,
  )
    .bind(ws, key, key, key)
    .first<NoteRow>();
  return row ? presentDocument(row) : null;
}

async function saveDocument(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
  explicitId?: string,
): Promise<{ document: DocumentRecord; created: boolean }> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const now = nowIso();

  const targetId = optionalString(explicitId ?? input.id, 120);
  const requestedSlug = optionalString(input.slug, 120);
  const existing = targetId
    ? await readDocument(env, user, targetId)
    : requestedSlug
      ? await readDocument(env, user, requestedSlug)
      : null;

  if (existing) {
    const sets: string[] = [];
    const binds: (string | number | null)[] = [];

    if (input.title !== undefined) {
      const title = optionalString(input.title, 300);
      if (!title) throw new ApiError(400, "invalid_title", "title cannot be empty");
      sets.push("title = ?");
      binds.push(title);
    }
    if (input.body !== undefined) {
      if (typeof input.body !== "string") {
        throw new ApiError(400, "invalid_body", "body must be a string");
      }
      sets.push("body = ?");
      binds.push(input.body.slice(0, 200_000));
    }
    if (input.slug !== undefined) {
      sets.push("slug = ?");
      binds.push(requestedSlug ? slugify(requestedSlug) : null);
    }
    if (input.category !== undefined) {
      sets.push("category = ?");
      binds.push(optionalString(input.category, 80) ?? "general");
    }
    if (input.project_id !== undefined) {
      sets.push("project_id = ?");
      binds.push(optionalString(input.project_id, 120));
    }
    if (input.card_id !== undefined) {
      sets.push("card_id = ?");
      binds.push(optionalString(input.card_id, 120));
    }
    if (input.tags !== undefined) {
      sets.push("tags = ?");
      binds.push(JSON.stringify(normalizeTags(input.tags)));
    }
    if (input.pinned !== undefined) {
      sets.push("pinned = ?");
      binds.push(input.pinned === true || input.pinned === 1 ? 1 : 0);
    }
    if (input.source_agent !== undefined) {
      sets.push("source_agent = ?");
      binds.push(optionalString(input.source_agent, 80));
    }
    if (sets.length === 0) {
      return { document: existing, created: false };
    }
    sets.push("updated_at = ?");
    binds.push(now, existing.id, ws);

    const results = await env.DB.batch([
      env.DB.prepare(
        `UPDATE notes SET ${sets.join(", ")}
          WHERE id = ? AND workspace_id = ?
          RETURNING id, slug, project_id, card_id, title, body, category, tags, pinned, source_agent, created_by, created_at, updated_at`,
      ).bind(...binds),
      auditStmt(env.DB, ws, actor, "document.update", existing.id, { slug: existing.slug }),
    ]);
    const row = (results[0]?.results?.[0] ?? null) as NoteRow | null;
    if (!row) throw new ApiError(404, "not_found", "Document not found");
    return { document: presentDocument(row), created: false };
  }

  const title = optionalString(input.title, 300);
  if (!title) throw new ApiError(400, "invalid_title", "title is required");
  const body = typeof input.body === "string" ? input.body.slice(0, 200_000) : "";
  const id = targetId || newId("note");
  const slug = requestedSlug ? slugify(requestedSlug) : slugify(title);
  const category = optionalString(input.category, 80) ?? "general";
  const tags = normalizeTags(input.tags);
  const pinned = input.pinned === true || input.pinned === 1 ? 1 : 0;
  const sourceAgent = optionalString(input.source_agent, 80) ?? (user.provider === "api_key" ? "mcp" : null);

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO notes
         (id, workspace_id, slug, project_id, card_id, title, body, category, tags, pinned, source_agent, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id, slug, project_id, card_id, title, body, category, tags, pinned, source_agent, created_by, created_at, updated_at`,
    ).bind(
      id,
      ws,
      slug,
      optionalString(input.project_id, 120),
      optionalString(input.card_id, 120),
      title,
      body,
      category,
      JSON.stringify(tags),
      pinned,
      sourceAgent,
      actor,
      now,
      now,
    ),
    auditStmt(env.DB, ws, actor, "document.create", id, { title, slug, category }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as NoteRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to save document");
  return { document: presentDocument(row), created: true };
}

async function deleteDocument(env: Env, user: AuthUser, idOrSlug: string): Promise<string> {
  const existing = await readDocument(env, user, idOrSlug);
  if (!existing) throw new ApiError(404, "not_found", "Document not found");
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM notes WHERE id = ? AND workspace_id = ?").bind(existing.id, ws),
    auditStmt(env.DB, ws, actor, "document.delete", existing.id, { title: existing.title }),
  ]);
  return existing.id;
}

// ---------- Standards ----------

async function listStandards(env: Env, user: AuthUser, query?: string, limitRaw?: unknown): Promise<StandardRecord[]> {
  const ws = workspaceIdOf(user);
  const limit = parseIntClamped(limitRaw, 100, 1, 200);
  if (query?.trim()) {
    const like = `%${escapeLike(query.trim())}%`;
    const res = await env.DB.prepare(
      `SELECT id, title, body, tags, status, created_by, created_at, updated_at
         FROM standards
        WHERE workspace_id = ? AND status = 'active'
          AND (title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\')
        ORDER BY updated_at DESC
        LIMIT ?`,
    )
      .bind(ws, like, like, limit)
      .all<StandardRow>();
    return (res.results ?? []).map(presentStandard);
  }
  const res = await env.DB.prepare(
    `SELECT id, title, body, tags, status, created_by, created_at, updated_at
       FROM standards
      WHERE workspace_id = ? AND status = 'active'
      ORDER BY updated_at DESC
      LIMIT ?`,
  )
    .bind(ws, limit)
    .all<StandardRow>();
  return (res.results ?? []).map(presentStandard);
}

// ---------- Projects ----------

async function listProjects(env: Env, user: AuthUser): Promise<ProjectRecord[]> {
  const ws = workspaceIdOf(user);
  const [projectsRes, countsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT id, slug, name, repo, description, status, color, target_date, created_by, created_at, updated_at
         FROM projects
        WHERE workspace_id = ?
        ORDER BY status ASC, updated_at DESC
        LIMIT 200`,
    )
      .bind(ws)
      .all<ProjectRow>(),
    env.DB.prepare(
      `SELECT project_id,
              COUNT(*) AS total,
              SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
              SUM(CASE WHEN status = 'running' THEN 1 ELSE 0 END) AS running,
              SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked,
              SUM(CASE WHEN status = 'review' THEN 1 ELSE 0 END) AS review
         FROM cards
        WHERE workspace_id = ? AND project_id IS NOT NULL
        GROUP BY project_id`,
    )
      .bind(ws)
      .all<{
        project_id: string;
        total: number;
        done: number;
        running: number;
        blocked: number;
        review: number;
      }>(),
  ]);

  const byProject = new Map(
    (countsRes.results ?? []).map((row) => [
      row.project_id,
      {
        total: Number(row.total ?? 0),
        done: Number(row.done ?? 0),
        running: Number(row.running ?? 0),
        blocked: Number(row.blocked ?? 0),
        review: Number(row.review ?? 0),
      },
    ]),
  );

  return (projectsRes.results ?? []).map((p) => ({
    ...p,
    counts: byProject.get(p.id) ?? { total: 0, done: 0, running: 0, blocked: 0, review: 0 },
  }));
}

async function createProject(env: Env, user: AuthUser, input: Record<string, unknown>): Promise<ProjectRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const name = optionalString(input.name, 200);
  if (!name) throw new ApiError(400, "invalid_name", "name is required");
  const slug = slugify(optionalString(input.slug, 80) ?? name);
  const status = input.status === undefined ? "active" : input.status;
  if (!isOneOf(status, ["active", "paused", "archived"] as const)) {
    throw new ApiError(400, "invalid_status", "status must be active, paused, or archived");
  }
  const colorRaw = optionalString(input.color, 32) ?? "#DC2626";
  const color = /^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw : "#DC2626";
  const id = newId("prj");
  const now = nowIso();

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO projects
         (id, workspace_id, slug, name, repo, description, status, color, target_date, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id, slug, name, repo, description, status, color, target_date, created_by, created_at, updated_at`,
    ).bind(
      id,
      ws,
      slug,
      name,
      optionalString(input.repo, 200),
      optionalString(input.description, 4000),
      status,
      color,
      optionalString(input.target_date, 40),
      actor,
      now,
      now,
    ),
    auditStmt(env.DB, ws, actor, "project.create", id, { name, slug }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as ProjectRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create project");
  return { ...row, counts: { total: 0, done: 0, running: 0, blocked: 0, review: 0 } };
}

// ---------- Company Tasks ----------

async function listCompanies(env: Env, user: AuthUser): Promise<CompanyRecord[]> {
  const ws = workspaceIdOf(user);
  const res = await env.DB.prepare(
    `SELECT id, name, full_name, created_by, created_at, updated_at
       FROM companies
      WHERE workspace_id = ?
      ORDER BY created_at ASC, name ASC`,
  )
    .bind(ws)
    .all<CompanyRecord>();
  return res.results ?? [];
}

async function listCompanyTasks(
  env: Env,
  user: AuthUser,
  opts: {
    companyId?: string;
    owner?: string;
    stage?: string;
    includeDone?: boolean;
    dueWithinDays?: unknown;
    query?: string;
    limit?: unknown;
  } = {},
): Promise<{ tasks: CompanyTaskRecord[]; companies: CompanyRecord[] }> {
  const ws = workspaceIdOf(user);
  const conditions: string[] = ["workspace_id = ?", "deleted_at IS NULL"];
  const binds: (string | number)[] = [ws];

  if (opts.stage) {
    if (!isOneOf(opts.stage, TASK_STAGES)) {
      throw new ApiError(400, "invalid_stage", `stage must be one of: ${TASK_STAGES.join(", ")}`);
    }
    conditions.push("stage = ?");
    binds.push(opts.stage);
  } else if (!opts.includeDone) {
    conditions.push("stage <> 'done'");
  }
  if (opts.companyId?.trim()) {
    conditions.push("company_id = ?");
    binds.push(opts.companyId.trim());
  }
  if (opts.owner?.trim()) {
    conditions.push("owner = ?");
    binds.push(opts.owner.trim());
  }
  if (opts.dueWithinDays !== undefined && opts.dueWithinDays !== "") {
    const days = Number(opts.dueWithinDays);
    if (!Number.isInteger(days) || days < 0 || days > 366) {
      throw new ApiError(400, "invalid_due_within_days", "due_within_days must be between 0 and 366");
    }
    conditions.push("due_date IS NOT NULL AND due_date <= ?");
    binds.push(addDays(todayInIndia(), days));
  }
  if (opts.query?.trim()) {
    const like = `%${escapeLike(opts.query.trim())}%`;
    conditions.push("(title LIKE ? ESCAPE '\\' OR note LIKE ? ESCAPE '\\')");
    binds.push(like, like);
  }

  const limit = parseIntClamped(opts.limit, 100, 1, 200);
  const [tasksRes, companies] = await Promise.all([
    env.DB.prepare(
      `SELECT * FROM company_tasks
        WHERE ${conditions.join(" AND ")}
        ORDER BY COALESCE(due_date, '9999-12-31') ASC, updated_at DESC
        LIMIT ?`,
    )
      .bind(...binds, limit)
      .all<CompanyTaskRow>(),
    listCompanies(env, user),
  ]);

  return {
    tasks: (tasksRes.results ?? []).map(presentTask),
    companies,
  };
}

function parseTaskStepsInput(value: unknown): TaskStep[] {
  if (!Array.isArray(value) || value.length > 50) {
    throw new ApiError(400, "invalid_steps", "steps must be an array of up to 50 items");
  }
  return value.map((item) => {
    if (!isRecord(item)) throw new ApiError(400, "invalid_steps", "each step must be an object");
    const text = optionalString(item.text, 200);
    if (!text) throw new ApiError(400, "invalid_steps", "step text is required");
    return { text, done: item.done === true };
  });
}

async function createCompanyTask(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<CompanyTaskRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const title = optionalString(input.title, 200);
  if (!title) throw new ApiError(400, "invalid_title", "title is required");

  const companyId = optionalString(input.company_id, 120);
  if (companyId) {
    const company = await env.DB.prepare("SELECT id FROM companies WHERE id = ? AND workspace_id = ?")
      .bind(companyId, ws)
      .first<{ id: string }>();
    if (!company) throw new ApiError(400, "invalid_company_id", "company_id does not match a company");
  }

  const category = input.category === undefined ? "Other" : input.category;
  if (!isOneOf(category, TASK_CATEGORIES)) {
    throw new ApiError(400, "invalid_category", `category must be one of: ${TASK_CATEGORIES.join(", ")}`);
  }
  const kind = input.kind === undefined ? "work" : input.kind;
  if (!isOneOf(kind, TASK_KINDS)) {
    throw new ApiError(400, "invalid_kind", `kind must be one of: ${TASK_KINDS.join(", ")}`);
  }
  const stage = input.stage === undefined ? "todo" : input.stage;
  if (!isOneOf(stage, TASK_STAGES)) {
    throw new ApiError(400, "invalid_stage", `stage must be one of: ${TASK_STAGES.join(", ")}`);
  }
  const priority = input.priority === undefined ? "normal" : input.priority;
  if (!isOneOf(priority, TASK_PRIORITIES)) {
    throw new ApiError(400, "invalid_priority", `priority must be one of: ${TASK_PRIORITIES.join(", ")}`);
  }
  const repeatRule = input.repeat_rule === undefined ? "none" : input.repeat_rule;
  if (!isOneOf(repeatRule, REPEAT_RULES)) {
    throw new ApiError(400, "invalid_repeat_rule", `repeat_rule must be one of: ${REPEAT_RULES.join(", ")}`);
  }
  const link = optionalString(input.link, 500) ?? "";
  if (link && !/^https?:\/\/[^\s]+$/i.test(link)) {
    throw new ApiError(400, "invalid_link", "link must start with http:// or https://");
  }
  const dueDate = optionalString(input.due_date, 10);
  if (dueDate && !isIsoDate(dueDate)) {
    throw new ApiError(400, "invalid_due_date", "due_date must be YYYY-MM-DD");
  }
  const dueDay = dueDate ? Number.parseInt(dueDate.slice(8), 10) : null;
  const steps = input.steps === undefined ? [] : parseTaskStepsInput(input.steps);
  const now = nowIso();
  const id = newId("task");

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO company_tasks
         (id, workspace_id, title, company_id, category, kind, link, owner, stage, priority, due_date, due_day,
          repeat_rule, note, proof, steps, done_at, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    ).bind(
      id,
      ws,
      title,
      companyId,
      category,
      kind,
      link,
      optionalString(input.owner, 40),
      stage,
      priority,
      dueDate,
      dueDay,
      repeatRule,
      optionalString(input.note, 3000) ?? "",
      optionalString(input.proof, 500) ?? "",
      JSON.stringify(steps),
      stage === "done" ? now : null,
      actor,
      now,
      now,
    ),
    auditStmt(env.DB, ws, actor, "company_task.create", id, { title }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as CompanyTaskRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create company task");
  return presentTask(row);
}

async function updateCompanyTask(
  env: Env,
  user: AuthUser,
  taskId: string,
  input: Record<string, unknown>,
): Promise<CompanyTaskRecord> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = taskId.trim();
  if (!id) throw new ApiError(400, "invalid_task_id", "task_id is required");

  const current = await env.DB.prepare(
    `SELECT * FROM company_tasks WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL`,
  )
    .bind(id, ws)
    .first<CompanyTaskRow>();
  if (!current) throw new ApiError(404, "not_found", "Task not found");

  const sets: string[] = [];
  const binds: (string | number | null)[] = [];
  const changed: string[] = [];

  if (input.title !== undefined) {
    const title = optionalString(input.title, 200);
    if (!title) throw new ApiError(400, "invalid_title", "title cannot be empty");
    sets.push("title = ?");
    binds.push(title);
    changed.push("title");
  }
  if (input.company_id !== undefined) {
    const companyId = optionalString(input.company_id, 120);
    if (companyId) {
      const exists = await env.DB.prepare("SELECT id FROM companies WHERE id = ? AND workspace_id = ?")
        .bind(companyId, ws)
        .first<{ id: string }>();
      if (!exists) throw new ApiError(400, "invalid_company_id", "company_id does not match a company");
    }
    sets.push("company_id = ?");
    binds.push(companyId);
    changed.push("company_id");
  }
  if (input.category !== undefined) {
    if (!isOneOf(input.category, TASK_CATEGORIES)) {
      throw new ApiError(400, "invalid_category", `category must be one of: ${TASK_CATEGORIES.join(", ")}`);
    }
    sets.push("category = ?");
    binds.push(input.category);
    changed.push("category");
  }
  if (input.kind !== undefined) {
    if (!isOneOf(input.kind, TASK_KINDS)) {
      throw new ApiError(400, "invalid_kind", `kind must be one of: ${TASK_KINDS.join(", ")}`);
    }
    sets.push("kind = ?");
    binds.push(input.kind);
    changed.push("kind");
  }
  if (input.link !== undefined) {
    const link = optionalString(input.link, 500) ?? "";
    if (link && !/^https?:\/\/[^\s]+$/i.test(link)) {
      throw new ApiError(400, "invalid_link", "link must start with http:// or https://");
    }
    sets.push("link = ?");
    binds.push(link);
    changed.push("link");
  }
  if (input.owner !== undefined) {
    sets.push("owner = ?");
    binds.push(optionalString(input.owner, 40));
    changed.push("owner");
  }
  if (input.priority !== undefined) {
    if (!isOneOf(input.priority, TASK_PRIORITIES)) {
      throw new ApiError(400, "invalid_priority", `priority must be one of: ${TASK_PRIORITIES.join(", ")}`);
    }
    sets.push("priority = ?");
    binds.push(input.priority);
    changed.push("priority");
  }
  if (input.repeat_rule !== undefined) {
    if (!isOneOf(input.repeat_rule, REPEAT_RULES)) {
      throw new ApiError(400, "invalid_repeat_rule", `repeat_rule must be one of: ${REPEAT_RULES.join(", ")}`);
    }
    sets.push("repeat_rule = ?");
    binds.push(input.repeat_rule);
    changed.push("repeat_rule");
  }
  if (input.due_date !== undefined) {
    const dueDate = optionalString(input.due_date, 10);
    if (dueDate && !isIsoDate(dueDate)) {
      throw new ApiError(400, "invalid_due_date", "due_date must be YYYY-MM-DD");
    }
    sets.push("due_date = ?", "due_day = ?");
    binds.push(dueDate, dueDate ? Number.parseInt(dueDate.slice(8), 10) : null);
    changed.push("due_date");
  }
  if (input.note !== undefined) {
    sets.push("note = ?");
    binds.push(optionalString(input.note, 3000) ?? "");
    changed.push("note");
  }
  if (input.proof !== undefined) {
    sets.push("proof = ?");
    binds.push(optionalString(input.proof, 500) ?? "");
    changed.push("proof");
  }
  if (input.steps !== undefined) {
    sets.push("steps = ?");
    binds.push(JSON.stringify(parseTaskStepsInput(input.steps)));
    changed.push("steps");
  }

  const now = nowIso();
  const stageInput = input.stage;
  if (stageInput !== undefined) {
    if (!isOneOf(stageInput, TASK_STAGES)) {
      throw new ApiError(400, "invalid_stage", `stage must be one of: ${TASK_STAGES.join(", ")}`);
    }
    sets.push("stage = ?");
    binds.push(stageInput);
    changed.push("stage");
    if (stageInput !== current.stage) {
      sets.push("done_at = ?");
      binds.push(stageInput === "done" ? now : null);
    }
  }

  const updateNote = optionalString(input.update, 1000);
  if (updateNote) {
    sets.push("last_update = ?", "last_update_by = ?", "last_update_at = ?");
    binds.push(updateNote.slice(0, 160), actor, now);
  }
  if (sets.length === 0) {
    throw new ApiError(400, "no_changes", "No supported fields provided");
  }

  sets.push("updated_at = ?");
  binds.push(now, id, ws);

  const stmts: D1PreparedStatement[] = [
    env.DB.prepare(
      `UPDATE company_tasks SET ${sets.join(", ")}
        WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL
        RETURNING *`,
    ).bind(...binds),
    auditStmt(env.DB, ws, actor, "company_task.update", id, { fields: changed }),
  ];
  if (updateNote) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO company_task_updates (id, workspace_id, task_id, actor, body, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).bind(newId("upd"), ws, id, actor, updateNote, now),
    );
  }

  const results = await env.DB.batch(stmts);
  const updated = (results[0]?.results?.[0] ?? null) as CompanyTaskRow | null;
  if (!updated) throw new ApiError(404, "not_found", "Task not found");
  return presentTask(updated);
}

// ---------- Cards & Leases ----------

async function claimCardLease(
  env: Env,
  user: AuthUser,
  cardId: string,
  versionRaw: unknown,
  ttlRaw: unknown,
): Promise<CardRecord> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = cardId.trim();
  if (!id) throw new ApiError(400, "invalid_card_id", "card_id is required");

  const current = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
    .bind(id, ws)
    .first<CardRow>();
  if (!current) throw new ApiError(404, "not_found", "Card not found");

  const version = versionRaw === undefined ? current.version : Number(versionRaw);
  if (!Number.isInteger(version) || version < 1) {
    throw new ApiError(400, "invalid_version", "version must be a positive integer");
  }

  const blockersRes = await env.DB.prepare(
    `SELECT d.blocker_id
       FROM card_dependencies d
       JOIN cards b ON b.id = d.blocker_id
      WHERE d.blocked_id = ? AND b.workspace_id = ? AND b.status <> 'done'`,
  )
    .bind(id, ws)
    .all<{ blocker_id: string }>();
  const blockers = (blockersRes.results ?? []).map((r) => r.blocker_id);
  if (blockers.length > 0) {
    throw new ApiError(409, "blocked_by_dependencies", "Card is blocked by unfinished dependencies", {
      blockers,
    });
  }

  const ttl = parseIntClamped(ttlRaw, 900, 30, 86_400);
  const now = nowIso();
  const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
  const revision = newId("rev");
  const nextVersion = version + 1;

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE cards
          SET lease_agent = ?, lease_expires_at = ?, revision_token = ?, version = version + 1,
              status = CASE WHEN status IN ('triage', 'todo', 'ready') THEN 'running' ELSE status END,
              updated_at = ?
        WHERE id = ? AND workspace_id = ? AND version = ? AND status <> 'done'
          AND (lease_agent IS NULL OR lease_agent = ? OR (lease_expires_at IS NOT NULL AND lease_expires_at <= ?))
        RETURNING *`,
    ).bind(actor, expiresAt, revision, now, id, ws, version, actor, now),
    auditStmt(env.DB, ws, actor, "card.lease_claim", id, {
      version_from: version,
      version_to: nextVersion,
      lease_expires_at: expiresAt,
    }),
  ]);

  const updated = (results[0]?.results?.[0] ?? null) as CardRow | null;
  if (!updated) {
    const latest = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
      .bind(id, ws)
      .first<CardRow>();
    if (!latest) throw new ApiError(404, "not_found", "Card not found");
    throw new ApiError(409, "lease_conflict", "Lease version conflict or card already leased", {
      current_version: latest.version,
      lease_agent: latest.lease_agent,
      lease_expires_at: latest.lease_expires_at,
    });
  }
  return presentCard(updated);
}

async function claimTaskLease(
  env: Env,
  user: AuthUser,
  taskId: string,
  versionRaw?: unknown,
  ttlRaw?: unknown,
): Promise<{ kind: "card"; card: CardRecord } | { kind: "company_task"; task: CompanyTaskRecord }> {
  const ws = workspaceIdOf(user);
  const id = taskId.trim();
  const isCard = await env.DB.prepare("SELECT id FROM cards WHERE id = ? AND workspace_id = ?")
    .bind(id, ws)
    .first<{ id: string }>();
  if (isCard) {
    return { kind: "card", card: await claimCardLease(env, user, id, versionRaw, ttlRaw) };
  }
  const actor = actorHandle(user);
  const owner = user.name?.trim().slice(0, 40) || actor.replace(/^@/, "").slice(0, 40);
  const now = nowIso();
  const claimed = await env.DB.prepare(
    `UPDATE company_tasks
        SET owner = ?,
            stage = CASE WHEN stage = 'todo' THEN 'doing' ELSE stage END,
            last_update = ?,
            last_update_by = ?,
            last_update_at = ?,
            updated_at = ?
      WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL AND stage <> 'done'
        AND (owner IS NULL OR owner = '' OR owner = ?)
      RETURNING *`,
  )
    .bind(owner, `Claimed by ${owner}`, actor, now, now, id, ws, owner)
    .first<CompanyTaskRow>();
  if (!claimed) {
    const existing = await env.DB.prepare(
      "SELECT id, owner, stage FROM company_tasks WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL",
    )
      .bind(id, ws)
      .first<{ id: string; owner: string | null; stage: string }>();
    if (!existing) throw new ApiError(404, "not_found", "Task or card not found");
    throw new ApiError(409, "lease_conflict", "Task is already claimed or completed", {
      owner: existing.owner,
      stage: existing.stage,
    });
  }
  await auditStmt(env.DB, ws, actor, "company_task.claim", id, { owner }).run();
  return { kind: "company_task", task: presentTask(claimed) };
}

// ---------- Runs (backed by live `sandbox_runs` table) ----------

async function listRuns(
  env: Env,
  user: AuthUser,
  opts: { cardId?: string; status?: string; limit?: unknown } = {},
): Promise<RunRecord[]> {
  const ws = workspaceIdOf(user);
  const conditions: string[] = ["workspace_id = ?"];
  const binds: (string | number)[] = [ws];

  if (opts.cardId?.trim()) {
    conditions.push("card_id = ?");
    binds.push(opts.cardId.trim());
  }
  if (opts.status?.trim()) {
    const mapped = mapRunStatusInput(opts.status);
    if (!mapped) {
      throw new ApiError(400, "invalid_status", `Invalid run status: ${opts.status}`);
    }
    conditions.push("status = ?");
    binds.push(mapped);
  }
  const limit = parseIntClamped(opts.limit, 100, 1, 200);
  const res = await env.DB.prepare(
    `SELECT id, card_id, actor, agent, repo, branch, tier, vcpu, memory_mib, disk_mb, max_duration_sec,
            status, sandbox_id, prompt, summary, diff_excerpt, exit_code, error, started_at, finished_at, updated_at
       FROM sandbox_runs
      WHERE ${conditions.join(" AND ")}
      ORDER BY started_at DESC
      LIMIT ?`,
  )
    .bind(...binds, limit)
    .all<RunRow>();
  return res.results ?? [];
}

async function createRun(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
  options: { requireExistingCard?: boolean } = {},
): Promise<RunRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const now = nowIso();
  const id = newId("run");

  const cardIdInput = optionalString(input.card_id, 120);
  const project = optionalString(input.project, 120);
  const cardId = cardIdInput ?? (project ? `project:${project}` : `manual:${id}`);

  if (options.requireExistingCard) {
    if (!cardIdInput) throw new ApiError(400, "invalid_card_id", "card_id is required");
    const card = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
      .bind(cardIdInput, ws)
      .first<CardRow>();
    if (!card) throw new ApiError(404, "not_found", "Card not found");
    if (card.status === "running" || card.status === "done") {
      throw new ApiError(409, "invalid_status", `Card cannot be dispatched from status "${card.status}"`);
    }
    const blockers = await env.DB.prepare(
      `SELECT d.blocker_id FROM card_dependencies d
         JOIN cards b ON b.id = d.blocker_id
        WHERE d.blocked_id = ? AND b.workspace_id = ? AND b.status <> 'done'`,
    )
      .bind(cardIdInput, ws)
      .all<{ blocker_id: string }>();
    if ((blockers.results ?? []).length > 0) {
      throw new ApiError(409, "blocked_by_dependencies", "Card has open blockers", {
        blockers: (blockers.results ?? []).map((b) => b.blocker_id),
      });
    }
  }

  const tierRaw = input.tier === undefined ? "standard" : input.tier;
  if (!isOneOf(tierRaw, ["lite", "standard", "heavy"] as const)) {
    throw new ApiError(400, "invalid_tier", "tier must be lite, standard, or heavy");
  }
  const spec = SANDBOX_TIERS[tierRaw];
  const agent = optionalString(input.agent, 64) ?? "agent";
  const repo = optionalString(input.repo, 200) ?? project;
  const branch = optionalString(input.branch, 200) ?? "main";
  const prompt = optionalString(input.prompt, 32_000) ?? optionalString(input.summary, 4000) ?? "";
  const summary = optionalString(input.summary, 4000);
  const maxDuration = parseIntClamped(input.max_duration_sec, spec.default_max_duration_sec, 60, 1800);
  const statusRaw = input.status === undefined ? "queued" : asString(input.status);
  const status = mapRunStatusInput(statusRaw);
  if (!status) {
    throw new ApiError(400, "invalid_status", `Invalid run status: ${statusRaw}`);
  }
  const finishedAt = TERMINAL_RUN_STATUSES.has(status) ? now : null;

  const stmts: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO sandbox_runs
         (id, workspace_id, card_id, actor, agent, repo, branch, tier, vcpu, memory_mib, disk_mb,
          max_duration_sec, status, sandbox_id, prompt, summary, diff_excerpt, exit_code, error,
          started_at, finished_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, NULL, NULL, ?, ?, ?)
       RETURNING id, card_id, actor, agent, repo, branch, tier, vcpu, memory_mib, disk_mb, max_duration_sec,
                 status, sandbox_id, prompt, summary, diff_excerpt, exit_code, error, started_at, finished_at, updated_at`,
    ).bind(
      id,
      ws,
      cardId,
      actor,
      agent,
      repo,
      branch,
      tierRaw,
      spec.vcpu,
      spec.memory_mib,
      spec.disk_mb,
      maxDuration,
      status,
      prompt,
      summary,
      now,
      finishedAt,
      now,
    ),
    auditStmt(env.DB, ws, actor, options.requireExistingCard ? "card.dispatch" : "run.create", id, {
      card_id: cardId,
      agent,
      tier: tierRaw,
      status,
    }),
  ];

  if (options.requireExistingCard && cardIdInput) {
    const expiresAt = new Date(Date.now() + maxDuration * 1000).toISOString();
    stmts.push(
      env.DB.prepare(
        `UPDATE cards
            SET status = 'running', lease_agent = ?, lease_expires_at = ?, revision_token = ?,
                version = version + 1, updated_at = ?
          WHERE id = ? AND workspace_id = ?`,
      ).bind(actor, expiresAt, newId("rev"), now, cardIdInput, ws),
    );
  }

  const results = await env.DB.batch(stmts);
  const run = (results[0]?.results?.[0] ?? null) as RunRow | null;
  if (!run) throw new ApiError(500, "insert_failed", "Failed to create run");
  return run;
}

async function stopRun(env: Env, user: AuthUser, runId: string): Promise<RunRecord> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = runId.trim();
  if (!id) throw new ApiError(400, "invalid_run_id", "run_id is required");

  const now = nowIso();
  const updated = await env.DB.prepare(
    `UPDATE sandbox_runs
        SET status = 'stopped', finished_at = COALESCE(finished_at, ?), updated_at = ?
      WHERE id = ? AND workspace_id = ? AND status IN ('queued', 'running')
      RETURNING id, card_id, actor, agent, repo, branch, tier, vcpu, memory_mib, disk_mb, max_duration_sec,
                status, sandbox_id, prompt, summary, diff_excerpt, exit_code, error, started_at, finished_at, updated_at`,
  )
    .bind(now, now, id, ws)
    .first<RunRow>();

  if (!updated) {
    const existing = await env.DB.prepare(
      "SELECT id, status FROM sandbox_runs WHERE id = ? AND workspace_id = ?",
    )
      .bind(id, ws)
      .first<{ id: string; status: string }>();
    if (!existing) throw new ApiError(404, "not_found", "Run not found");
    throw new ApiError(409, "already_terminal", `Run is already in terminal status: ${existing.status}`, {
      current_status: existing.status,
    });
  }

  const stmts: D1PreparedStatement[] = [
    auditStmt(env.DB, ws, actor, "run.stop", id, { card_id: updated.card_id }),
    env.DB.prepare(
      `UPDATE cards
          SET lease_agent = NULL, lease_expires_at = NULL, updated_at = ?
        WHERE id = ? AND workspace_id = ? AND status = 'running'`,
    ).bind(now, updated.card_id, ws),
  ];
  await env.DB.batch(stmts);
  return updated;
}

async function submitRunResult(
  env: Env,
  user: AuthUser,
  runId: string,
  input: Record<string, unknown>,
): Promise<RunRecord> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = runId.trim();
  const summary = optionalString(input.summary, 16_000);
  if (!id || !summary) throw new ApiError(400, "invalid_input", "run_id and summary are required");

  const rawStatus = input.status === undefined ? "completed" : asString(input.status);
  const status = mapRunStatusInput(rawStatus);
  if (!status || !TERMINAL_RUN_STATUSES.has(status)) {
    throw new ApiError(400, "invalid_status", "status must be completed, succeeded, failed, stopped, cancelled, or timed_out");
  }

  const exitCode =
    input.exit_code === undefined || input.exit_code === null
      ? null
      : Number.isInteger(Number(input.exit_code))
        ? Number(input.exit_code)
        : null;
  const now = nowIso();

  const updated = await env.DB.prepare(
    `UPDATE sandbox_runs
        SET status = ?, summary = ?, diff_excerpt = COALESCE(?, diff_excerpt),
            exit_code = COALESCE(?, exit_code), error = COALESCE(?, error),
            finished_at = COALESCE(finished_at, ?), updated_at = ?
      WHERE id = ? AND workspace_id = ?
      RETURNING id, card_id, actor, agent, repo, branch, tier, vcpu, memory_mib, disk_mb, max_duration_sec,
                status, sandbox_id, prompt, summary, diff_excerpt, exit_code, error, started_at, finished_at, updated_at`,
  )
    .bind(
      status,
      summary,
      optionalString(input.diff_excerpt, 32_000),
      exitCode,
      optionalString(input.error, 4000),
      now,
      now,
      id,
      ws,
    )
    .first<RunRow>();
  if (!updated) throw new ApiError(404, "not_found", "Run not found");

  await auditStmt(env.DB, ws, actor, "run.submit_result", id, { status }).run();
  return updated;
}

async function submitCardResult(
  env: Env,
  user: AuthUser,
  cardId: string,
  summary: string,
  statusRaw: unknown,
  versionRaw: unknown,
): Promise<{ card: CardRecord; message: MessageRecord | null }> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const card = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
    .bind(cardId, ws)
    .first<CardRow>();
  if (!card) throw new ApiError(404, "not_found", "Card not found");

  if (statusRaw !== undefined && statusRaw !== "review" && statusRaw !== "done") {
    throw new ApiError(400, "invalid_status", 'status must be "review" or "done"');
  }
  const status: "review" | "done" = statusRaw === "done" ? "done" : "review";
  const expectedVersion = versionRaw === undefined ? card.version : Number(versionRaw);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) {
    throw new ApiError(400, "invalid_version", "version must be a positive integer");
  }
  if (expectedVersion !== card.version) {
    throw new ApiError(409, "version_conflict", "Card version conflict", {
      current_version: card.version,
    });
  }

  const now = nowIso();
  const revision = newId("rev");
  const nextVersion = card.version + 1;
  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE cards
          SET status = ?, snoozed_until = NULL, revision_token = ?, version = version + 1,
              lease_agent = CASE WHEN ? = 'done' THEN NULL ELSE lease_agent END,
              lease_expires_at = CASE WHEN ? = 'done' THEN NULL ELSE lease_expires_at END,
              updated_at = ?
        WHERE id = ? AND workspace_id = ? AND version = ?
        RETURNING *`,
    ).bind(status, revision, status, status, now, cardId, ws, expectedVersion),
    auditStmt(env.DB, ws, actor, "card.submit_result", cardId, {
      status,
      version_from: expectedVersion,
      version_to: nextVersion,
    }),
    env.DB.prepare(
      `INSERT INTO messages
         (id, workspace_id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at)
       SELECT ?, ?, NULL, ?, ?, created_by, 'submit_result', ?, 'unread', ?, ?
         FROM cards
        WHERE id = ? AND workspace_id = ? AND revision_token = ? AND version = ?
          AND created_by IS NOT NULL AND created_by <> ?
       RETURNING seq, id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at`,
    ).bind(newId("msg"), ws, cardId, actor, summary, now, now, cardId, ws, revision, nextVersion, actor),
  ]);

  const updated = (results[0]?.results?.[0] ?? null) as CardRow | null;
  if (!updated) throw new ApiError(409, "version_conflict", "Card version conflict");
  const message = (results[2]?.results?.[0] ?? null) as MessageRecord | null;
  return { card: presentCard(updated), message };
}

// ---------- Approvals (Bloodboard-owned `bb_approvals` table) ----------

async function listApprovals(
  env: Env,
  user: AuthUser,
  opts: { status?: string; limit?: unknown } = {},
): Promise<ApprovalRecord[]> {
  await ensureApprovalsTable(env.DB);
  const ws = workspaceIdOf(user);
  const conditions: string[] = ["workspace_id = ?"];
  const binds: (string | number)[] = [ws];

  if (opts.status?.trim()) {
    if (!isOneOf(opts.status.trim(), ["pending", "approved", "rejected"] as const)) {
      throw new ApiError(400, "invalid_status", "status must be pending, approved, or rejected");
    }
    conditions.push("status = ?");
    binds.push(opts.status.trim());
  }
  const limit = parseIntClamped(opts.limit, 100, 1, 200);
  const res = await env.DB.prepare(
    `SELECT * FROM bb_approvals
      WHERE ${conditions.join(" AND ")}
      ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
      LIMIT ?`,
  )
    .bind(...binds, limit)
    .all<ApprovalRow>();
  return (res.results ?? []).map(presentApproval);
}

async function createApproval(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<ApprovalRecord> {
  await ensureApprovalsTable(env.DB);
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const title = optionalString(input.title, 300);
  if (!title) throw new ApiError(400, "invalid_title", "title is required");

  const riskRaw = input.risk === undefined ? "medium" : asString(input.risk).toLowerCase();
  if (!isOneOf(riskRaw, APPROVAL_RISKS)) {
    throw new ApiError(400, "invalid_risk", `risk must be one of: ${APPROVAL_RISKS.join(", ")}`);
  }

  const id = newId("apr");
  const now = nowIso();
  const requestedBy = optionalString(input.requested_by, 80) ?? actor;
  const runId = optionalString(input.run_id, 120) ?? "";
  const cardId = optionalString(input.card_id, 120);
  const detail = optionalString(input.detail, 4000) ?? "";

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO bb_approvals
         (id, workspace_id, run_id, card_id, title, requested_by, risk, detail, status, decided_by, decision_note, created_at, decided_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?, NULL)
       RETURNING *`,
    ).bind(id, ws, runId, cardId, title, requestedBy, riskRaw, detail, now),
    auditStmt(env.DB, ws, actor, "approval.create", id, { title, risk: riskRaw, run_id: runId }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as ApprovalRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create approval");
  return presentApproval(row);
}

async function decideApproval(
  env: Env,
  user: AuthUser,
  approvalId: string,
  input: Record<string, unknown>,
): Promise<ApprovalRecord> {
  await ensureApprovalsTable(env.DB);
  const ws = workspaceIdOf(user);
  const actor = optionalString(input.actor, 80) ?? actorHandle(user);
  const id = approvalId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "approval id is required");

  const rawDecision = asString(input.decision).toLowerCase();
  const targetStatus: "approved" | "rejected" | null =
    rawDecision === "approve" || rawDecision === "approved"
      ? "approved"
      : rawDecision === "reject" || rawDecision === "rejected"
        ? "rejected"
        : null;
  if (!targetStatus) {
    throw new ApiError(400, "invalid_decision", "decision must be 'approve' or 'reject'");
  }

  const note = optionalString(input.note, 2000);
  const now = nowIso();

  // Atomic conditional UPDATE prevents concurrent or repeat decisions (409 Conflict).
  const updated = await env.DB.prepare(
    `UPDATE bb_approvals
        SET status = ?, decided_by = ?, decision_note = ?, decided_at = ?
      WHERE id = ? AND workspace_id = ? AND status = 'pending'
      RETURNING *`,
  )
    .bind(targetStatus, actor, note, now, id, ws)
    .first<ApprovalRow>();

  if (!updated) {
    const existing = await env.DB.prepare(
      "SELECT id, status FROM bb_approvals WHERE id = ? AND workspace_id = ?",
    )
      .bind(id, ws)
      .first<{ id: string; status: string }>();
    if (!existing) throw new ApiError(404, "not_found", "Approval not found");
    throw new ApiError(409, "already_decided", `Approval already decided: ${existing.status}`, {
      current_status: existing.status,
    });
  }

  await auditStmt(env.DB, ws, actor, `approval.${targetStatus}`, id, { note }).run();
  return presentApproval(updated);
}

// ---------- Ops Events (indexed `seq` pagination for 207k+ live rows) ----------

async function listOpsEvents(
  env: Env,
  user: AuthUser,
  opts: {
    afterSeq?: unknown;
    limit?: unknown;
    type?: string;
    repo?: string;
    severity?: string;
    unresolved?: boolean;
  } = {},
): Promise<OpsEventRecord[]> {
  const ws = workspaceIdOf(user);
  const limit = parseIntClamped(opts.limit, 100, 1, 200);
  const fetchLimit = Math.min(400, Math.max(limit * 2, 100));
  const afterSeq = parseIntClamped(opts.afterSeq, 0, 0, Number.MAX_SAFE_INTEGER);

  const [rowsRes, resolverRes] = await Promise.all([
    env.DB.prepare(
      afterSeq > 0
        ? `SELECT seq, id, type, source, payload, resolves, received_at
             FROM ops_events
            WHERE workspace_id = ? AND seq > ?
            ORDER BY seq ASC
            LIMIT ?`
        : `SELECT seq, id, type, source, payload, resolves, received_at
             FROM ops_events
            WHERE workspace_id = ?
            ORDER BY seq DESC
            LIMIT ?`,
    )
      .bind(...(afterSeq > 0 ? [ws, afterSeq, fetchLimit] : [ws, fetchLimit]))
      .all<OpsEventRow>(),
    env.DB.prepare(
      `SELECT resolves FROM ops_events
        WHERE workspace_id = ? AND resolves IS NOT NULL AND resolves <> ''
        ORDER BY seq DESC
        LIMIT 500`,
    )
      .bind(ws)
      .all<{ resolves: string }>(),
  ]);

  const resolvedIds = new Set<string>();
  for (const r of resolverRes.results ?? []) {
    if (r.resolves?.trim()) resolvedIds.add(r.resolves.trim());
  }
  const rawRows = rowsRes.results ?? [];
  for (const row of rawRows) {
    const parsed = safeJsonParse(row.payload);
    if (isRecord(parsed) && typeof parsed.resolves === "string" && parsed.resolves.trim()) {
      resolvedIds.add(parsed.resolves.trim());
    }
  }

  let items = rawRows.map((row) => normalizeOpsRow(row, resolvedIds));
  if (opts.type?.trim()) {
    const wanted = opts.type.trim().toLowerCase();
    items = items.filter((e) => e.type.toLowerCase() === wanted || e.kind.toLowerCase() === wanted);
  }
  if (opts.repo?.trim()) {
    const wanted = opts.repo.trim().toLowerCase();
    items = items.filter((e) => (e.repo ?? "").toLowerCase().includes(wanted));
  }
  if (opts.severity?.trim()) {
    const wanted = opts.severity.trim().toLowerCase();
    items = items.filter((e) => e.severity.toLowerCase() === wanted);
  }
  if (opts.unresolved) {
    items = items.filter(
      (e) =>
        !e.resolved &&
        (e.kind === "broken" || e.kind === "blocked" || e.kind === "needs_you" || e.severity === "bad" || e.severity === "you"),
    );
  }
  return items.slice(0, limit);
}

async function reportOpsEvent(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<OpsEventRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const nestedPayload = isRecord(input.payload) ? input.payload : null;
  const kind =
    optionalString(input.kind, 100) ??
    optionalString(input.type, 100) ??
    optionalString(nestedPayload?.kind, 100) ??
    "info";
  const title =
    optionalString(input.title, 200) ??
    optionalString(input.message, 200) ??
    optionalString(nestedPayload?.title, 200) ??
    optionalString(nestedPayload?.message, 200) ??
    optionalString(nestedPayload?.note, 200) ??
    kind;

  const levelRaw = (optionalString(input.level, 32) ?? optionalString(nestedPayload?.level, 32))?.toLowerCase();
  const severity =
    levelRaw === "error" || levelRaw === "critical" || kind === "broken"
      ? "bad"
      : levelRaw === "warn" || levelRaw === "warning" || kind === "needs_you" || kind === "blocked"
        ? "you"
        : levelRaw === "success" || levelRaw === "ok" || kind === "fixed" || kind === "merged"
          ? "ok"
          : "info";

  const id = newId("ops");
  const now = nowIso();
  const source = optionalString(input.source, 120) ?? actor;
  const resolves = optionalString(input.resolves, 200) ?? optionalString(nestedPayload?.resolves, 200);
  const payloadObj: Record<string, unknown> = {
    ...(nestedPayload ?? {}),
    kind,
    severity,
    title,
    detail:
      optionalString(input.detail, 2000) ??
      optionalString(input.message, 2000) ??
      optionalString(nestedPayload?.detail, 2000) ??
      optionalString(nestedPayload?.note, 2000),
    repo: optionalString(input.repo, 200) ?? optionalString(nestedPayload?.repo, 200),
    link: optionalString(input.link, 500) ?? optionalString(nestedPayload?.link, 500),
    run_id: optionalString(input.run_id, 120) ?? optionalString(nestedPayload?.run_id, 120),
    resolves,
    actor,
  };

  const row = await env.DB.prepare(
    `INSERT INTO ops_events (workspace_id, id, type, source, payload, resolves, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     RETURNING seq, id, type, source, payload, resolves, received_at`,
  )
    .bind(ws, id, kind, source, JSON.stringify(payloadObj), resolves, now)
    .first<OpsEventRow>();
  if (!row) throw new ApiError(500, "insert_failed", "Failed to record ops event");
  return normalizeOpsRow(row, new Set());
}

// ---------- Messages ----------

async function postMessage(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<MessageRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const toHandle = normalizeHandle(input.to_handle);
  if (!toHandle) throw new ApiError(400, "invalid_to_handle", "to_handle is required");
  const fromHandle = input.from_handle !== undefined ? normalizeHandle(input.from_handle) : actor;
  if (!fromHandle) throw new ApiError(400, "invalid_from_handle", "from_handle is invalid");
  const body =
    typeof input.body === "string"
      ? input.body
      : input.body === undefined || input.body === null
        ? ""
        : JSON.stringify(input.body);
  if (!body || new TextEncoder().encode(body).byteLength > 65_536) {
    throw new ApiError(400, "invalid_body", "body is required and must be at most 64 KiB");
  }

  const now = nowIso();
  const row = await env.DB.prepare(
    `INSERT INTO messages
       (id, workspace_id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'unread', ?, ?)
     RETURNING seq, id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at`,
  )
    .bind(
      newId("msg"),
      ws,
      optionalString(input.thread_id, 200),
      optionalString(input.card_id, 200),
      fromHandle,
      toHandle,
      optionalString(input.command, 200),
      body,
      now,
      now,
    )
    .first<MessageRecord>();
  if (!row) throw new ApiError(500, "insert_failed", "Failed to post message");
  return row;
}

async function listMessages(
  env: Env,
  user: AuthUser,
  opts: {
    toHandle?: string;
    fromHandle?: string;
    threadId?: string;
    cardId?: string;
    unreadOnly?: boolean;
    sinceSeq?: unknown;
    limit?: unknown;
  } = {},
): Promise<{ messages: MessageRecord[]; unread_count: number }> {
  const ws = workspaceIdOf(user);
  const conditions: string[] = ["workspace_id = ?"];
  const binds: (string | number)[] = [ws];

  let normalizedTo: string | null = null;
  if (opts.toHandle?.trim()) {
    normalizedTo = normalizeHandle(opts.toHandle);
    if (!normalizedTo) throw new ApiError(400, "invalid_to_handle", "to_handle is invalid");
    conditions.push("to_handle = ?");
    binds.push(normalizedTo);
  }
  if (opts.fromHandle?.trim()) {
    const normalizedFrom = normalizeHandle(opts.fromHandle);
    if (!normalizedFrom) throw new ApiError(400, "invalid_from_handle", "from_handle is invalid");
    conditions.push("from_handle = ?");
    binds.push(normalizedFrom);
  }
  if (opts.threadId?.trim()) {
    conditions.push("thread_id = ?");
    binds.push(opts.threadId.trim());
  }
  if (opts.cardId?.trim()) {
    conditions.push("card_id = ?");
    binds.push(opts.cardId.trim());
  }
  if (opts.unreadOnly) {
    conditions.push("status = 'unread'");
  }
  const sinceSeq = parseIntClamped(opts.sinceSeq, 0, 0, Number.MAX_SAFE_INTEGER);
  if (sinceSeq > 0) {
    conditions.push("seq > ?");
    binds.push(sinceSeq);
  }

  const limit = parseIntClamped(opts.limit, 20, 1, 100);
  const orderSql = sinceSeq > 0 ? "ORDER BY seq ASC" : "ORDER BY seq DESC";

  const unreadSql = normalizedTo
    ? "SELECT COUNT(*) AS n FROM messages WHERE workspace_id = ? AND to_handle = ? AND status = 'unread'"
    : "SELECT COUNT(*) AS n FROM messages WHERE workspace_id = ? AND status = 'unread'";
  const unreadBinds = normalizedTo ? [ws, normalizedTo] : [ws];

  const [messagesRes, unreadRow] = await Promise.all([
    env.DB.prepare(
      `SELECT seq, id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at
         FROM messages
        WHERE ${conditions.join(" AND ")}
        ${orderSql}
        LIMIT ?`,
    )
      .bind(...binds, limit)
      .all<MessageRecord>(),
    env.DB.prepare(unreadSql).bind(...unreadBinds).first<{ n: number }>(),
  ]);

  return {
    messages: messagesRes.results ?? [],
    unread_count: Number(unreadRow?.n ?? 0),
  };
}

async function ackMessages(
  env: Env,
  user: AuthUser,
  opts: {
    messageIds?: string[];
    threadId?: string;
    toHandle?: string;
  },
): Promise<{ ok: true; acknowledged_count: number; message_ids?: string[]; thread_id?: string }> {
  const ws = workspaceIdOf(user);
  const now = nowIso();
  const ids = (opts.messageIds ?? [])
    .map((id) => id.trim())
    .filter((id) => id.length > 0 && id.length <= 200)
    .slice(0, 100);

  if (ids.length > 0) {
    const placeholders = ids.map(() => "?").join(", ");
    const res = await env.DB.prepare(
      `UPDATE messages
          SET status = 'done', updated_at = ?
        WHERE workspace_id = ? AND id IN (${placeholders}) AND status <> 'done'`,
    )
      .bind(now, ws, ...ids)
      .run();
    return {
      ok: true,
      acknowledged_count: Number(res.meta?.changes ?? 0),
      message_ids: ids,
    };
  }

  const threadId = opts.threadId?.trim();
  if (!threadId) {
    throw new ApiError(400, "invalid_input", "message_ids or thread_id is required");
  }

  if (opts.toHandle?.trim()) {
    const normalizedTo = normalizeHandle(opts.toHandle);
    if (!normalizedTo) throw new ApiError(400, "invalid_to_handle", "to_handle is invalid");
    const res = await env.DB.prepare(
      `UPDATE messages
          SET status = 'done', updated_at = ?
        WHERE workspace_id = ? AND thread_id = ? AND to_handle = ? AND status <> 'done'`,
    )
      .bind(now, ws, threadId, normalizedTo)
      .run();
    return {
      ok: true,
      acknowledged_count: Number(res.meta?.changes ?? 0),
      thread_id: threadId,
    };
  }

  const res = await env.DB.prepare(
    `UPDATE messages
        SET status = 'done', updated_at = ?
      WHERE workspace_id = ? AND thread_id = ? AND status <> 'done'`,
  )
    .bind(now, ws, threadId)
    .run();
  return {
    ok: true,
    acknowledged_count: Number(res.meta?.changes ?? 0),
    thread_id: threadId,
  };
}

async function ackSingleMessage(
  env: Env,
  user: AuthUser,
  messageId: string,
): Promise<{ ok: true; id: string; status: "done"; acknowledged_count: number }> {
  const ws = workspaceIdOf(user);
  const id = messageId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "Message id is required");

  const existing = await env.DB.prepare(
    "SELECT id FROM messages WHERE workspace_id = ? AND id = ? LIMIT 1",
  )
    .bind(ws, id)
    .first<{ id: string }>();
  if (!existing) throw new ApiError(404, "not_found", "Message not found");

  const res = await env.DB.prepare(
    "UPDATE messages SET status = 'done', updated_at = ? WHERE workspace_id = ? AND id = ? AND status <> 'done'",
  )
    .bind(nowIso(), ws, id)
    .run();
  return {
    ok: true,
    id,
    status: "done",
    acknowledged_count: Number(res.meta?.changes ?? 0),
  };
}

async function askAgentOrSupervisor(
  env: Env,
  user: AuthUser,
  args: Record<string, unknown>,
  fixedToHandle?: string,
): Promise<Record<string, unknown>> {
  const ws = workspaceIdOf(user);
  const toHandleRaw = fixedToHandle ?? args.to_handle;
  const toHandle = normalizeHandle(toHandleRaw);
  if (!toHandle) throw new ApiError(400, "invalid_to_handle", "to_handle is required");

  const body =
    optionalString(args.message, 65_536) ??
    optionalString(args.body, 65_536);
  if (!body) throw new ApiError(400, "invalid_message", "message is required");

  const threadId =
    optionalString(args.thread_id, 200) ??
    `thr_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;

  const inserted = await postMessage(env, user, {
    to_handle: toHandle,
    from_handle: args.from_handle,
    thread_id: threadId,
    card_id: args.card_id,
    command: fixedToHandle === "@supervisor" ? "ask_supervisor" : "ask_agent",
    body,
  });

  const waitSeconds = parseIntClamped(args.wait_seconds, 15, 0, 20);
  if (waitSeconds > 0) {
    const deadline = Date.now() + waitSeconds * 1000;
    while (true) {
      const reply = await env.DB.prepare(
        `SELECT seq, id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at
           FROM messages
          WHERE workspace_id = ? AND thread_id = ? AND seq > ? AND from_handle <> ?
          ORDER BY seq ASC
          LIMIT 1`,
      )
        .bind(ws, threadId, inserted.seq, inserted.from_handle)
        .first<MessageRecord>();
      if (reply) {
        return {
          status: "replied",
          thread_id: threadId,
          request_message_id: inserted.id,
          reply,
        };
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      await new Promise<void>((resolve) => setTimeout(resolve, Math.min(1000, remaining)));
    }
  }

  return {
    status: "queued",
    thread_id: threadId,
    request_message_id: inserted.id,
    hint: "Message delivered to the BloodBoard bus. Call read_messages with this thread_id to fetch the reply.",
  };
}

async function searchWorkspace(
  env: Env,
  user: AuthUser,
  queryRaw: unknown,
  limitRaw?: unknown,
): Promise<Record<string, unknown>> {
  const query = optionalString(queryRaw, 200);
  if (!query) throw new ApiError(400, "invalid_query", "query is required");
  const ws = workspaceIdOf(user);
  const limit = parseIntClamped(limitRaw, 10, 1, 50);
  const like = `%${escapeLike(query)}%`;

  const [cardsRes, docsRes, opsRes, standardsRes, messagesRes, projectsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT id, title, status, priority, assignee, project_id, updated_at
         FROM cards
        WHERE workspace_id = ?
          AND (title LIKE ? ESCAPE '\\' OR COALESCE(description, '') LIKE ? ESCAPE '\\' OR COALESCE(labels, '') LIKE ? ESCAPE '\\')
        ORDER BY updated_at DESC
        LIMIT ?`,
    )
      .bind(ws, like, like, like, limit)
      .all<Record<string, unknown>>(),
    listDocuments(env, user, { q: query, limit }),
    env.DB.prepare(
      `SELECT seq, id, type, source, payload, resolves, received_at
         FROM ops_events
        WHERE workspace_id = ?
          AND (type LIKE ? ESCAPE '\\' OR payload LIKE ? ESCAPE '\\' OR COALESCE(source, '') LIKE ? ESCAPE '\\')
        ORDER BY seq DESC
        LIMIT ?`,
    )
      .bind(ws, like, like, like, limit)
      .all<OpsEventRow>(),
    listStandards(env, user, query, limit),
    env.DB.prepare(
      `SELECT seq, id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at
         FROM messages
        WHERE workspace_id = ?
          AND (body LIKE ? ESCAPE '\\' OR from_handle LIKE ? ESCAPE '\\' OR to_handle LIKE ? ESCAPE '\\' OR COALESCE(thread_id, '') LIKE ? ESCAPE '\\')
        ORDER BY seq DESC
        LIMIT ?`,
    )
      .bind(ws, like, like, like, like, limit)
      .all<MessageRecord>(),
    env.DB.prepare(
      `SELECT id, slug, name, repo, description, status, color, updated_at
         FROM projects
        WHERE workspace_id = ?
          AND (name LIKE ? ESCAPE '\\' OR slug LIKE ? ESCAPE '\\' OR COALESCE(repo, '') LIKE ? ESCAPE '\\' OR COALESCE(description, '') LIKE ? ESCAPE '\\')
        ORDER BY updated_at DESC
        LIMIT ?`,
    )
      .bind(ws, like, like, like, like, limit)
      .all<Record<string, unknown>>(),
  ]);

  const cards = cardsRes.results ?? [];
  const opsEvents = (opsRes.results ?? []).map((r) => normalizeOpsRow(r, new Set()));
  const messages = messagesRes.results ?? [];
  const projects = projectsRes.results ?? [];

  return {
    query,
    cards,
    documents: docsRes,
    ops_events: opsEvents,
    standards: standardsRes,
    messages,
    projects,
    total: cards.length + docsRes.length + opsEvents.length + standardsRes.length + messages.length + projects.length,
  };
}

// ---------- Summary & Live Snapshot ----------

async function computeSummary(env: Env, user: AuthUser, windowHoursRaw?: unknown) {
  await ensureApprovalsTable(env.DB);
  const ws = workspaceIdOf(user);
  const windowHours = parseIntClamped(windowHoursRaw, 24, 1, 168);
  const cutoffIso = new Date(Date.now() - windowHours * 3_600_000).toISOString();

  const [
    docCount,
    standardCount,
    projectCount,
    taskCount,
    runCountsRes,
    approvalCountsRes,
    cardCountsRes,
    unreadCount,
    maxOpsSeq,
    recentOpsRes,
  ] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM notes WHERE workspace_id = ?").bind(ws).first<{ n: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM standards WHERE workspace_id = ? AND status = 'active'").bind(ws).first<{ n: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM projects WHERE workspace_id = ?").bind(ws).first<{ n: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM company_tasks WHERE workspace_id = ? AND deleted_at IS NULL AND stage <> 'done'").bind(ws).first<{ n: number }>(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM sandbox_runs WHERE workspace_id = ? GROUP BY status")
      .bind(ws)
      .all<{ status: string; n: number }>(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM bb_approvals WHERE workspace_id = ? GROUP BY status")
      .bind(ws)
      .all<{ status: string; n: number }>(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM cards WHERE workspace_id = ? GROUP BY status")
      .bind(ws)
      .all<{ status: string; n: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE workspace_id = ? AND status = 'unread'").bind(ws).first<{ n: number }>(),
    user.isOwnerWorkspace
      ? env.DB.prepare("SELECT COALESCE(MAX(seq), 0) AS n FROM ops_events WHERE workspace_id = ?").bind(ws).first<{ n: number }>()
      : env.DB.prepare("SELECT COUNT(*) AS n FROM ops_events WHERE workspace_id = ?").bind(ws).first<{ n: number }>(),
    env.DB.prepare(
      `SELECT seq, id, type, source, payload, resolves, received_at
         FROM ops_events
        WHERE workspace_id = ?
        ORDER BY seq DESC
        LIMIT 500`,
    )
      .bind(ws)
      .all<OpsEventRow>(),
  ]);

  const runsByStatus = new Map((runCountsRes.results ?? []).map((r) => [r.status, Number(r.n ?? 0)]));
  const runsTotal = [...runsByStatus.values()].reduce((a, b) => a + b, 0);

  const approvalsByStatus = new Map((approvalCountsRes.results ?? []).map((r) => [r.status, Number(r.n ?? 0)]));
  const approvalsTotal = [...approvalsByStatus.values()].reduce((a, b) => a + b, 0);

  const cardsByStatus = new Map((cardCountsRes.results ?? []).map((r) => [r.status, Number(r.n ?? 0)]));
  const cardsTotal = [...cardsByStatus.values()].reduce((a, b) => a + b, 0);

  const recentRaw = (recentOpsRes.results ?? []).filter((r) => r.received_at >= cutoffIso);
  const resolvedIds = new Set<string>();
  for (const r of recentOpsRes.results ?? []) {
    if (r.resolves?.trim()) resolvedIds.add(r.resolves.trim());
    const parsed = safeJsonParse(r.payload);
    if (isRecord(parsed) && typeof parsed.resolves === "string" && parsed.resolves.trim()) {
      resolvedIds.add(parsed.resolves.trim());
    }
  }
  const events = recentRaw.map((r) => normalizeOpsRow(r, resolvedIds));

  const stages: FactoryStageSummary[] = FACTORY_STAGES.map((spec) => {
    const matching = events.filter((e) => spec.kinds.includes(e.kind) || spec.kinds.includes(e.type));
    const last = matching[0] ?? null;
    return {
      id: spec.id,
      label: spec.label,
      hint: spec.hint,
      kinds: spec.kinds,
      count: matching.length,
      last: last
        ? { id: last.id, kind: last.kind, title: last.title, repo: last.repo, received_at: last.received_at }
        : null,
    };
  });

  const merges = events.filter((e) => e.kind === "merged" || e.type === "merged").length;
  const broken = events.filter((e) => e.kind === "broken" || e.type === "broken").length;
  const fixed = events.filter((e) => e.kind === "fixed" || e.type === "fixed").length;
  const verified = broken + fixed;

  const byRepo = new Map<string, { repo: string; count: number; last_at: string; last_kind: string; last_title: string }>();
  for (const e of events) {
    if (!e.repo) continue;
    const prev = byRepo.get(e.repo);
    if (!prev) {
      byRepo.set(e.repo, { repo: e.repo, count: 1, last_at: e.received_at, last_kind: e.kind, last_title: e.title });
    } else {
      prev.count += 1;
    }
  }

  return {
    database: user.isOwnerWorkspace ? "snxwboard" : "isolated-tenant",
    workspace_id: ws,
    is_owner_workspace: Boolean(user.isOwnerWorkspace),
    demo_mode: false,
    window_hours: windowHours,
    documents: Number(docCount?.n ?? 0),
    standards: Number(standardCount?.n ?? 0),
    projects: Number(projectCount?.n ?? 0),
    open_tasks: Number(taskCount?.n ?? 0),
    unread_messages: Number(unreadCount?.n ?? 0),
    cards: {
      total: cardsTotal,
      running: cardsByStatus.get("running") ?? 0,
      review: cardsByStatus.get("review") ?? 0,
      blocked: cardsByStatus.get("blocked") ?? 0,
      done: cardsByStatus.get("done") ?? 0,
    },
    runs: {
      total: runsTotal,
      queued: runsByStatus.get("queued") ?? 0,
      running: runsByStatus.get("running") ?? 0,
      completed: runsByStatus.get("completed") ?? 0,
      failed: runsByStatus.get("failed") ?? 0,
      stopped: runsByStatus.get("stopped") ?? 0,
      timed_out: runsByStatus.get("timed_out") ?? 0,
    },
    approvals: {
      total: approvalsTotal,
      pending: approvalsByStatus.get("pending") ?? 0,
      approved: approvalsByStatus.get("approved") ?? 0,
      rejected: approvalsByStatus.get("rejected") ?? 0,
    },
    pending_approvals: approvalsByStatus.get("pending") ?? 0,
    approvals_pending: approvalsByStatus.get("pending") ?? 0,
    events: {
      total_approx: Number(maxOpsSeq?.n ?? 0),
      recent_window: events.length,
    },
    stages,
    merges_per_hour: Number((merges / windowHours).toFixed(2)),
    break_fix_ratio: verified > 0 ? Number((broken / verified).toFixed(2)) : null,
    repos: [...byRepo.values()].sort((a, b) => b.count - a.count).slice(0, 20),
    generated_at: nowIso(),
  };
}

async function whatsRunning(env: Env, user: AuthUser) {
  await ensureApprovalsTable(env.DB);
  const ws = workspaceIdOf(user);
  const [cardsRes, runsRes, approvalsRes, unreadRes] = await Promise.all([
    env.DB.prepare(
      `SELECT id, title, status, assignee, lease_agent, lease_expires_at, version, updated_at
         FROM cards
        WHERE workspace_id = ? AND status IN ('running', 'review', 'blocked')
        ORDER BY updated_at DESC
        LIMIT 50`,
    )
      .bind(ws)
      .all<Pick<CardRow, "id" | "title" | "status" | "assignee" | "lease_agent" | "lease_expires_at" | "version" | "updated_at">>(),
    env.DB.prepare(
      `SELECT id, card_id, actor, agent, repo, branch, tier, status, started_at, updated_at
         FROM sandbox_runs
        WHERE workspace_id = ? AND status IN ('queued', 'running')
        ORDER BY started_at DESC
        LIMIT 50`,
    )
      .bind(ws)
      .all<Pick<RunRow, "id" | "card_id" | "actor" | "agent" | "repo" | "branch" | "tier" | "status" | "started_at" | "updated_at">>(),
    env.DB.prepare(
      `SELECT id, run_id, card_id, title, risk, requested_by, created_at
         FROM bb_approvals
        WHERE workspace_id = ? AND status = 'pending'
        ORDER BY created_at DESC
        LIMIT 50`,
    )
      .bind(ws)
      .all<Pick<ApprovalRow, "id" | "run_id" | "card_id" | "title" | "risk" | "requested_by" | "created_at">>(),
    env.DB.prepare(
      `SELECT to_handle, COUNT(*) AS unread
         FROM messages
        WHERE workspace_id = ? AND status = 'unread'
        GROUP BY to_handle
        ORDER BY unread DESC`,
    )
      .bind(ws)
      .all<{ to_handle: string; unread: number }>(),
  ]);

  return {
    cards: cardsRes.results ?? [],
    runs: runsRes.results ?? [],
    pending_approvals: approvalsRes.results ?? [],
    unread: unreadRes.results ?? [],
    now: nowIso(),
  };
}

// ---------- Cards CRUD & Review Inbox ----------

interface ApiKeyRow {
  id: string;
  label: string;
  prefix: string;
  owner_email: string;
  owner_name: string;
  created_by: string;
  last_used_at: string | null;
  revoked_at: string | null;
  expires_at: string | null;
  created_at: string;
}

interface TeamMemberRow {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "member" | "viewer";
  status: "active" | "invited" | "suspended";
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

interface BbScheduleRow {
  id: string;
  name: string;
  cron: string;
  target: string;
  command: string | null;
  payload: string;
  enabled: number;
  last_run_at: string | null;
  next_run_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface LegacyScheduleRow {
  id: string;
  name: string | null;
  cron: string;
  from_handle: string;
  to_handle: string;
  command: string | null;
  body: string;
  enabled: number;
  last_run_at: string | null;
  next_run_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

function presentApiKey(row: ApiKeyRow): ApiKeyRecord {
  const expired = row.expires_at !== null && row.expires_at <= nowIso();
  return {
    id: row.id,
    label: row.label,
    prefix: row.prefix,
    owner_email: row.owner_email,
    owner_name: row.owner_name,
    created_by: row.created_by,
    last_used_at: row.last_used_at,
    revoked_at: row.revoked_at,
    expires_at: row.expires_at,
    created_at: row.created_at,
    active: row.revoked_at === null && !expired,
  };
}

function presentBbSchedule(row: BbScheduleRow): ScheduleRecord {
  return {
    id: row.id,
    name: row.name,
    cron: row.cron,
    target: row.target,
    command: row.command,
    payload: row.payload,
    enabled: row.enabled === 1,
    last_run_at: row.last_run_at,
    next_run_at: row.next_run_at,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
    source: "bloodboard",
  };
}

async function listCards(
  env: Env,
  user: AuthUser,
  opts: {
    status?: string;
    projectId?: string;
    priority?: string;
    assignee?: string;
    q?: string;
    limit?: unknown;
  } = {},
): Promise<{ cards: CardRecord[]; counts: Record<string, number> }> {
  const ws = workspaceIdOf(user);
  const conditions: string[] = ["workspace_id = ?"];
  const binds: (string | number)[] = [ws];

  if (opts.status?.trim()) {
    const parts = opts.status
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const valid = parts.filter((p): p is CardRecord["status"] => isOneOf(p, CARD_STATUSES));
    if (valid.length === 0 || valid.length !== parts.length) {
      throw new ApiError(400, "invalid_status", `status must be one or more of: ${CARD_STATUSES.join(", ")}`);
    }
    conditions.push(`status IN (${valid.map(() => "?").join(", ")})`);
    binds.push(...valid);
  }
  if (opts.projectId?.trim()) {
    conditions.push("project_id = ?");
    binds.push(opts.projectId.trim());
  }
  if (opts.priority?.trim()) {
    const p = opts.priority.trim().toLowerCase();
    if (!isOneOf(p, CARD_PRIORITIES)) {
      throw new ApiError(400, "invalid_priority", `priority must be one of: ${CARD_PRIORITIES.join(", ")}`);
    }
    conditions.push("priority = ?");
    binds.push(p);
  }
  if (opts.assignee?.trim()) {
    conditions.push("assignee = ?");
    binds.push(opts.assignee.trim());
  }
  if (opts.q?.trim()) {
    const like = `%${escapeLike(opts.q.trim())}%`;
    conditions.push("(title LIKE ? ESCAPE '\\' OR COALESCE(description, '') LIKE ? ESCAPE '\\' OR labels LIKE ? ESCAPE '\\')");
    binds.push(like, like, like);
  }

  const limit = parseIntClamped(opts.limit, 150, 1, 300);
  const [rowsRes, countsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT * FROM cards
        WHERE ${conditions.join(" AND ")}
        ORDER BY CASE status
          WHEN 'review' THEN 0
          WHEN 'blocked' THEN 1
          WHEN 'running' THEN 2
          WHEN 'ready' THEN 3
          WHEN 'todo' THEN 4
          WHEN 'triage' THEN 5
          ELSE 6
        END, updated_at DESC
        LIMIT ?`,
    )
      .bind(...binds, limit)
      .all<CardRow>(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM cards WHERE workspace_id = ? GROUP BY status")
      .bind(ws)
      .all<{ status: string; n: number }>(),
  ]);

  const counts: Record<string, number> = {
    triage: 0,
    todo: 0,
    ready: 0,
    running: 0,
    blocked: 0,
    review: 0,
    done: 0,
    total: 0,
  };
  for (const row of countsRes.results ?? []) {
    const n = Number(row.n ?? 0);
    counts[row.status] = n;
    counts.total = (counts.total ?? 0) + n;
  }

  return {
    cards: (rowsRes.results ?? []).map(presentCard),
    counts,
  };
}

async function createCard(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<CardRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const title = optionalString(input.title, 300);
  if (!title) throw new ApiError(400, "invalid_title", "title is required");

  const statusRaw = input.status === undefined ? "todo" : asString(input.status).toLowerCase();
  if (!isOneOf(statusRaw, CARD_STATUSES)) {
    throw new ApiError(400, "invalid_status", `status must be one of: ${CARD_STATUSES.join(", ")}`);
  }
  const priorityRaw = input.priority === undefined ? "medium" : asString(input.priority).toLowerCase();
  if (!isOneOf(priorityRaw, CARD_PRIORITIES)) {
    throw new ApiError(400, "invalid_priority", `priority must be one of: ${CARD_PRIORITIES.join(", ")}`);
  }
  const projectId = optionalString(input.project_id, 120);
  if (projectId) {
    const project = await env.DB.prepare("SELECT id FROM projects WHERE id = ? AND workspace_id = ?")
      .bind(projectId, ws)
      .first<{ id: string }>();
    if (!project) throw new ApiError(400, "invalid_project_id", "project_id does not match a project");
  }
  const dueDate = optionalString(input.due_date, 40);
  if (dueDate && !isIsoDate(dueDate)) {
    throw new ApiError(400, "invalid_due_date", "due_date must be YYYY-MM-DD");
  }
  const estimatedMinutes =
    input.estimated_minutes === undefined || input.estimated_minutes === null || input.estimated_minutes === ""
      ? null
      : Math.max(0, Math.min(100_000, Math.round(Number(input.estimated_minutes) || 0)));

  const assignee = input.assignee === undefined || input.assignee === null ? null : normalizeHandle(input.assignee);
  const id = newId("card");
  const now = nowIso();
  const rev = newId("rev");
  const labels = normalizeTags(input.labels);

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO cards
         (id, workspace_id, title, description, status, assignee, lease_agent, lease_expires_at,
          snoozed_until, revision_token, version, project_id, priority, labels, due_date,
          estimated_minutes, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    ).bind(
      id,
      ws,
      title,
      optionalString(input.description, 20_000),
      statusRaw,
      assignee,
      rev,
      projectId,
      priorityRaw,
      JSON.stringify(labels),
      dueDate,
      estimatedMinutes,
      actor,
      now,
      now,
    ),
    auditStmt(env.DB, ws, actor, "card.create", id, { title, status: statusRaw, priority: priorityRaw }),
  ]);

  const row = (results[0]?.results?.[0] ?? null) as CardRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create card");
  return presentCard(row);
}

async function updateCard(
  env: Env,
  user: AuthUser,
  cardId: string,
  input: Record<string, unknown>,
): Promise<CardRecord> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = cardId.trim();
  if (!id) throw new ApiError(400, "invalid_card_id", "card_id is required");

  const existing = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
    .bind(id, ws)
    .first<CardRow>();
  if (!existing) throw new ApiError(404, "not_found", "Card not found");

  if (input.version !== undefined) {
    const expected = Number(input.version);
    if (!Number.isInteger(expected) || expected !== existing.version) {
      throw new ApiError(409, "version_conflict", "Card changed before update could be applied", {
        current_version: existing.version,
      });
    }
  }

  const sets: string[] = [];
  const binds: (string | number | null)[] = [];
  const fields: string[] = [];

  if (input.title !== undefined) {
    const title = optionalString(input.title, 300);
    if (!title) throw new ApiError(400, "invalid_title", "title cannot be empty");
    sets.push("title = ?");
    binds.push(title);
    fields.push("title");
  }
  if (input.description !== undefined) {
    sets.push("description = ?");
    binds.push(optionalString(input.description, 20_000));
    fields.push("description");
  }
  if (input.status !== undefined) {
    const statusRaw = asString(input.status).toLowerCase();
    if (!isOneOf(statusRaw, CARD_STATUSES)) {
      throw new ApiError(400, "invalid_status", `status must be one of: ${CARD_STATUSES.join(", ")}`);
    }
    sets.push("status = ?");
    binds.push(statusRaw);
    fields.push("status");
    if (statusRaw === "done") {
      sets.push("lease_agent = NULL", "lease_expires_at = NULL", "snoozed_until = NULL");
    }
  }
  if (input.assignee !== undefined) {
    const assignee = input.assignee === null || input.assignee === "" ? null : normalizeHandle(input.assignee);
    if (input.assignee !== null && input.assignee !== "" && !assignee) {
      throw new ApiError(400, "invalid_handle", "assignee is invalid");
    }
    sets.push("assignee = ?");
    binds.push(assignee);
    fields.push("assignee");
  }
  if (input.project_id !== undefined) {
    const projectId = optionalString(input.project_id, 120);
    sets.push("project_id = ?");
    binds.push(projectId);
    fields.push("project_id");
  }
  if (input.priority !== undefined) {
    const priorityRaw = asString(input.priority).toLowerCase();
    if (!isOneOf(priorityRaw, CARD_PRIORITIES)) {
      throw new ApiError(400, "invalid_priority", `priority must be one of: ${CARD_PRIORITIES.join(", ")}`);
    }
    sets.push("priority = ?");
    binds.push(priorityRaw);
    fields.push("priority");
  }
  if (input.labels !== undefined) {
    sets.push("labels = ?");
    binds.push(JSON.stringify(normalizeTags(input.labels)));
    fields.push("labels");
  }
  if (input.due_date !== undefined) {
    const dueDate = optionalString(input.due_date, 40);
    if (dueDate && !isIsoDate(dueDate)) {
      throw new ApiError(400, "invalid_due_date", "due_date must be YYYY-MM-DD");
    }
    sets.push("due_date = ?");
    binds.push(dueDate);
    fields.push("due_date");
  }
  if (input.estimated_minutes !== undefined) {
    const est =
      input.estimated_minutes === null || input.estimated_minutes === ""
        ? null
        : Math.max(0, Math.min(100_000, Math.round(Number(input.estimated_minutes) || 0)));
    sets.push("estimated_minutes = ?");
    binds.push(est);
    fields.push("estimated_minutes");
  }
  if (sets.length === 0) throw new ApiError(400, "no_changes", "No supported fields provided");

  const now = nowIso();
  const rev = newId("rev");
  sets.push("revision_token = ?", "version = version + 1", "updated_at = ?");
  binds.push(rev, now, id, ws, existing.version);

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE cards SET ${sets.join(", ")}
        WHERE id = ? AND workspace_id = ? AND version = ?
        RETURNING *`,
    ).bind(...binds),
    auditStmt(env.DB, ws, actor, "card.update", id, { fields }),
  ]);
  const updated = (results[0]?.results?.[0] ?? null) as CardRow | null;
  if (!updated) {
    throw new ApiError(409, "version_conflict", "Card changed while updating");
  }
  return presentCard(updated);
}

async function deleteCard(env: Env, user: AuthUser, cardId: string): Promise<string> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = cardId.trim();
  if (!id) throw new ApiError(400, "invalid_card_id", "card_id is required");

  const existing = await env.DB.prepare("SELECT id FROM cards WHERE id = ? AND workspace_id = ?")
    .bind(id, ws)
    .first<{ id: string }>();
  if (!existing) throw new ApiError(404, "not_found", "Card not found");

  const results = await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM card_dependencies
        WHERE (blocked_id = ? OR blocker_id = ?)
          AND EXISTS (SELECT 1 FROM cards WHERE id = ? AND workspace_id = ?)`,
    ).bind(id, id, id, ws),
    env.DB.prepare("DELETE FROM cards WHERE id = ? AND workspace_id = ?").bind(id, ws),
    auditStmt(env.DB, ws, actor, "card.delete", id, {}),
  ]);
  if (Number(results[1]?.meta?.changes ?? 0) === 0) {
    throw new ApiError(404, "not_found", "Card not found");
  }
  return id;
}

async function reviewCard(
  env: Env,
  user: AuthUser,
  cardId: string,
  input: Record<string, unknown>,
): Promise<{ card: CardRecord; action: string; message?: MessageRecord | null; standard?: StandardRecord | null }> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = cardId.trim();
  if (!id) throw new ApiError(400, "invalid_card_id", "card_id is required");

  const rawAction = asString(input.action ?? input.verdict ?? input.decision).toLowerCase();
  let nextStatus: CardRecord["status"] | null = null;
  let canonicalAction = rawAction;

  switch (rawAction) {
    case "approve":
    case "approved":
    case "done":
      nextStatus = "done";
      canonicalAction = "approve";
      break;
    case "return":
    case "revise":
    case "backlog":
    case "todo":
      nextStatus = "todo";
      canonicalAction = "return";
      break;
    case "revert":
    case "ready":
      nextStatus = "ready";
      canonicalAction = "revert";
      break;
    case "block":
    case "blocked":
      nextStatus = "blocked";
      canonicalAction = "block";
      break;
    default:
      nextStatus = null;
  }

  if (!nextStatus) {
    throw new ApiError(
      400,
      "invalid_action",
      "action must be one of: approve, return, revise, revert, block",
    );
  }

  const card = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
    .bind(id, ws)
    .first<CardRow>();
  if (!card) throw new ApiError(404, "not_found", "Card not found");

  const expectedVersion = input.version === undefined ? card.version : Number(input.version);
  if (!Number.isInteger(expectedVersion) || expectedVersion !== card.version) {
    throw new ApiError(409, "version_conflict", "Card changed before review decision could be applied", {
      current_version: card.version,
    });
  }

  const feedback = optionalString(input.feedback ?? input.note, 4000);
  const promote = input.promote_to_standard === true;
  const standardTitle = optionalString(input.standard_title, 300) ?? (promote ? card.title : null);
  const now = nowIso();
  const rev = newId("rev");
  const clearLease = nextStatus !== "blocked";

  const stmts: D1PreparedStatement[] = [
    env.DB.prepare(
      `UPDATE cards
          SET status = ?,
              lease_agent = CASE WHEN ? THEN NULL ELSE lease_agent END,
              lease_expires_at = CASE WHEN ? THEN NULL ELSE lease_expires_at END,
              snoozed_until = NULL,
              revision_token = ?,
              version = version + 1,
              updated_at = ?
        WHERE id = ? AND workspace_id = ? AND version = ?
        RETURNING *`,
    ).bind(nextStatus, clearLease ? 1 : 0, clearLease ? 1 : 0, rev, now, id, ws, expectedVersion),
    auditStmt(env.DB, ws, actor, "card.review", id, {
      action: canonicalAction,
      previous_status: card.status,
      next_status: nextStatus,
      feedback,
      promote_to_standard: promote,
    }),
  ];

  const hasFeedbackMessage = Boolean(feedback && card.lease_agent && (canonicalAction === "return" || canonicalAction === "block"));
  const msgIdx = hasFeedbackMessage ? stmts.length : -1;
  if (hasFeedbackMessage && card.lease_agent && feedback) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO messages
           (id, workspace_id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'unread', ?, ?)
         RETURNING seq, id, thread_id, card_id, from_handle, to_handle, command, body, status, created_at, updated_at`,
      ).bind(newId("msg"), ws, id, actor, card.lease_agent, `review:${canonicalAction}`, feedback, now, now),
    );
  }

  const stdIdx = promote && standardTitle ? stmts.length : -1;
  if (promote && standardTitle) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO standards (id, workspace_id, title, body, tags, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)
         RETURNING id, title, body, tags, status, created_by, created_at, updated_at`,
      ).bind(
        newId("std"),
        ws,
        standardTitle,
        feedback ?? card.description ?? card.title,
        JSON.stringify([`card:${card.id}`]),
        actor,
        now,
        now,
      ),
    );
  }

  const results = await env.DB.batch(stmts);
  const updated = (results[0]?.results?.[0] ?? null) as CardRow | null;
  if (!updated) {
    throw new ApiError(409, "version_conflict", "Card changed while applying review verdict");
  }
  const message = msgIdx >= 0 ? ((results[msgIdx]?.results?.[0] ?? null) as MessageRecord | null) : null;
  const stdRow = stdIdx >= 0 ? ((results[stdIdx]?.results?.[0] ?? null) as StandardRow | null) : null;
  return {
    card: presentCard(updated),
    action: canonicalAction,
    ...(message ? { message } : {}),
    ...(stdRow ? { standard: presentStandard(stdRow) } : {}),
  };
}

// ---------- Standards CRUD ----------

async function listStandardsAll(
  env: Env,
  user: AuthUser,
  opts: { query?: string; status?: string; limit?: unknown } = {},
): Promise<StandardRecord[]> {
  const ws = workspaceIdOf(user);
  const limit = parseIntClamped(opts.limit, 100, 1, 200);
  const statusRaw = opts.status?.trim().toLowerCase() ?? "active";
  const conditions: string[] = ["workspace_id = ?"];
  const binds: (string | number)[] = [ws];

  if (statusRaw !== "all") {
    if (!isOneOf(statusRaw, STANDARD_STATUSES)) {
      throw new ApiError(400, "invalid_status", "status must be active, archived, or all");
    }
    conditions.push("status = ?");
    binds.push(statusRaw);
  }
  if (opts.query?.trim()) {
    const like = `%${escapeLike(opts.query.trim())}%`;
    conditions.push("(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\')");
    binds.push(like, like, like);
  }

  const res = await env.DB.prepare(
    `SELECT id, title, body, tags, status, created_by, created_at, updated_at
       FROM standards
      WHERE ${conditions.join(" AND ")}
      ORDER BY updated_at DESC
      LIMIT ?`,
  )
    .bind(...binds, limit)
    .all<StandardRow>();
  return (res.results ?? []).map(presentStandard);
}

async function createStandard(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<StandardRecord> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const title = optionalString(input.title, 300);
  if (!title) throw new ApiError(400, "invalid_title", "title is required");
  const body = typeof input.body === "string" ? input.body.slice(0, 100_000) : "";
  if (!body.trim()) throw new ApiError(400, "invalid_body", "body is required");
  const statusRaw = input.status === undefined ? "active" : asString(input.status).toLowerCase();
  if (!isOneOf(statusRaw, STANDARD_STATUSES)) {
    throw new ApiError(400, "invalid_status", "status must be active or archived");
  }
  const tags = normalizeTags(input.tags);
  const id = newId("std");
  const now = nowIso();

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO standards (id, workspace_id, title, body, tags, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id, title, body, tags, status, created_by, created_at, updated_at`,
    ).bind(id, ws, title, body, JSON.stringify(tags), statusRaw, actor, now, now),
    auditStmt(env.DB, ws, actor, "standard.create", id, { title, tags }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as StandardRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create standard");
  return presentStandard(row);
}

async function updateStandard(
  env: Env,
  user: AuthUser,
  standardId: string,
  input: Record<string, unknown>,
): Promise<StandardRecord> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = standardId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "standard id is required");

  const sets: string[] = [];
  const binds: (string | number | null)[] = [];
  if (input.title !== undefined) {
    const title = optionalString(input.title, 300);
    if (!title) throw new ApiError(400, "invalid_title", "title cannot be empty");
    sets.push("title = ?");
    binds.push(title);
  }
  if (input.body !== undefined) {
    if (typeof input.body !== "string" || !input.body.trim()) {
      throw new ApiError(400, "invalid_body", "body must be a non-empty string");
    }
    sets.push("body = ?");
    binds.push(input.body.slice(0, 100_000));
  }
  if (input.tags !== undefined) {
    sets.push("tags = ?");
    binds.push(JSON.stringify(normalizeTags(input.tags)));
  }
  if (input.status !== undefined) {
    const statusRaw = asString(input.status).toLowerCase();
    if (!isOneOf(statusRaw, STANDARD_STATUSES)) {
      throw new ApiError(400, "invalid_status", "status must be active or archived");
    }
    sets.push("status = ?");
    binds.push(statusRaw);
  }
  if (sets.length === 0) throw new ApiError(400, "no_changes", "No supported fields provided");

  sets.push("updated_at = ?");
  binds.push(nowIso(), id, ws);

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE standards SET ${sets.join(", ")}
        WHERE id = ? AND workspace_id = ?
        RETURNING id, title, body, tags, status, created_by, created_at, updated_at`,
    ).bind(...binds),
    auditStmt(env.DB, ws, actor, "standard.update", id, {}),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as StandardRow | null;
  if (!row) throw new ApiError(404, "not_found", "Standard not found");
  return presentStandard(row);
}

async function deleteStandard(env: Env, user: AuthUser, standardId: string): Promise<string> {
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = standardId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "standard id is required");

  const results = await env.DB.batch([
    env.DB.prepare("DELETE FROM standards WHERE id = ? AND workspace_id = ?").bind(id, ws),
    auditStmt(env.DB, ws, actor, "standard.delete", id, {}),
  ]);
  if (Number(results[0]?.meta?.changes ?? 0) === 0) {
    throw new ApiError(404, "not_found", "Standard not found");
  }
  return id;
}

// ---------- Indian SME Compliance Presets ----------

function listCompliancePresetsCatalog(): CompliancePresetInfo[] {
  const today = todayInIndia();
  return COMPLIANCE_PRESETS.map((p) => ({
    key: p.key,
    label: p.label,
    pack: p.pack,
    rule: p.rule,
    next_due_date: p.first(today),
    description: p.description,
  }));
}

async function applyCompliancePresets(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<{ added: number; skipped: number; tasks: CompanyTaskRecord[]; skipped_labels: string[] }> {
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);

  const rawKeys: string[] = [];
  if (typeof input.pack === "string" && input.pack.trim()) {
    const alias = COMPLIANCE_PACK_ALIASES[input.pack.trim().toLowerCase()];
    if (!alias) {
      throw new ApiError(400, "invalid_pack", `Unknown preset pack: ${input.pack}`);
    }
    rawKeys.push(...alias);
  }
  if (typeof input.preset === "string" && input.preset.trim()) {
    rawKeys.push(input.preset.trim().toLowerCase());
  }
  if (Array.isArray(input.presets)) {
    for (const item of input.presets) {
      if (typeof item === "string" && item.trim()) {
        const key = item.trim().toLowerCase();
        const alias = COMPLIANCE_PACK_ALIASES[key];
        if (alias) rawKeys.push(...alias);
        else rawKeys.push(key);
      }
    }
  }

  const wantedKeys = [...new Set(rawKeys)];
  if (wantedKeys.length === 0) {
    throw new ApiError(400, "invalid_presets", "Provide presets array, preset string, or pack name");
  }

  const selected = COMPLIANCE_PRESETS.filter((p) => wantedKeys.includes(p.key));
  const unknown = wantedKeys.filter((k) => !COMPLIANCE_PRESETS.some((p) => p.key === k));
  if (unknown.length > 0 || selected.length === 0) {
    throw new ApiError(400, "invalid_presets", `Unknown compliance preset(s): ${unknown.join(", ")}`);
  }

  const companyId = optionalString(input.company_id, 120);
  if (companyId) {
    const company = await env.DB.prepare("SELECT id FROM companies WHERE id = ? AND workspace_id = ?")
      .bind(companyId, ws)
      .first<{ id: string }>();
    if (!company) throw new ApiError(400, "invalid_company_id", "company_id does not match a company");
  }
  const owner = optionalString(input.owner, 40);

  const existingRes = await env.DB.prepare(
    companyId
      ? "SELECT title FROM company_tasks WHERE workspace_id = ? AND deleted_at IS NULL AND stage <> 'done' AND company_id = ?"
      : "SELECT title FROM company_tasks WHERE workspace_id = ? AND deleted_at IS NULL AND stage <> 'done' AND company_id IS NULL",
  )
    .bind(...(companyId ? [ws, companyId] : [ws]))
    .all<{ title: string }>();
  const taken = new Set((existingRes.results ?? []).map((r) => r.title));

  const toCreate = selected.filter((p) => !taken.has(p.label));
  const skippedLabels = selected.filter((p) => taken.has(p.label)).map((p) => p.label);

  if (toCreate.length === 0) {
    return { added: 0, skipped: skippedLabels.length, tasks: [], skipped_labels: skippedLabels };
  }

  const today = todayInIndia();
  const now = nowIso();
  const stmts: D1PreparedStatement[] = toCreate.map((preset) => {
    const due = preset.first(today);
    const dueDay = Number.parseInt(due.slice(8), 10);
    return env.DB.prepare(
      `INSERT INTO company_tasks
         (id, workspace_id, title, company_id, category, kind, link, owner, stage, priority,
          due_date, due_day, repeat_rule, note, proof, steps, done_at, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Compliance', 'work', '', ?, 'todo', 'normal', ?, ?, ?, ?, '', '[]', NULL, ?, ?, ?)
       RETURNING *`,
    ).bind(
      newId("task"),
      ws,
      preset.label,
      companyId,
      owner,
      due,
      dueDay,
      preset.rule,
      `${preset.description} ${COMPLIANCE_NOTE}`,
      actor,
      now,
      now,
    );
  });
  stmts.push(
    auditStmt(env.DB, ws, actor, "company_task.presets", companyId, {
      presets: toCreate.map((p) => p.key),
    }),
  );

  const results = await env.DB.batch(stmts);
  const createdTasks: CompanyTaskRecord[] = [];
  for (let i = 0; i < toCreate.length; i += 1) {
    const row = (results[i]?.results?.[0] ?? null) as CompanyTaskRow | null;
    if (row) createdTasks.push(presentTask(row));
  }

  return {
    added: createdTasks.length,
    skipped: skippedLabels.length,
    tasks: createdTasks,
    skipped_labels: skippedLabels,
  };
}

// ---------- Factory & Ship Matrix ----------

async function computeFactory(env: Env, user: AuthUser, windowHoursRaw?: unknown) {
  const ws = workspaceIdOf(user);
  const windowHours = parseIntClamped(windowHoursRaw, 24, 1, 168);
  const [summary, projects, cardGroupRes, recentEvents] = await Promise.all([
    computeSummary(env, user, windowHours),
    listProjects(env, user),
    env.DB.prepare(
      `SELECT project_id, status, COUNT(*) AS n
         FROM cards
        WHERE workspace_id = ?
        GROUP BY project_id, status`,
    )
      .bind(ws)
      .all<{ project_id: string | null; status: string; n: number }>(),
    listOpsEvents(env, user, { limit: 40 }),
  ]);

  const byProject = new Map<string, ShipMatrixRow["counts"]>();
  const emptyCounts = (): ShipMatrixRow["counts"] => ({
    triage: 0,
    todo: 0,
    ready: 0,
    running: 0,
    blocked: 0,
    review: 0,
    done: 0,
    total: 0,
  });

  for (const row of cardGroupRes.results ?? []) {
    const key = row.project_id ?? "__unassigned__";
    const bucket = byProject.get(key) ?? emptyCounts();
    const n = Number(row.n ?? 0);
    if (row.status in bucket) {
      bucket[row.status as keyof ShipMatrixRow["counts"]] = n;
    }
    bucket.total += n;
    byProject.set(key, bucket);
  }

  const cutoffIso = new Date(Date.now() - windowHours * 3_600_000).toISOString();
  const eventsByRepo = new Map<
    string,
    { count: number; last_at: string; last_kind: string; last_title: string }
  >();
  for (const ev of recentEvents) {
    if (ev.received_at < cutoffIso || !ev.repo) continue;
    const prev = eventsByRepo.get(ev.repo);
    if (!prev) {
      eventsByRepo.set(ev.repo, {
        count: 1,
        last_at: ev.received_at,
        last_kind: ev.kind,
        last_title: ev.title,
      });
    } else {
      prev.count += 1;
    }
  }

  const shipMatrix: ShipMatrixRow[] = projects.map((p) => {
    const counts = byProject.get(p.id) ?? emptyCounts();
    const progressPct = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0;
    const repoEv = p.repo ? eventsByRepo.get(p.repo) : undefined;
    return {
      project_id: p.id,
      project_name: p.name,
      slug: p.slug,
      repo: p.repo,
      color: p.color,
      status: p.status,
      counts,
      progress_pct: progressPct,
      recent_events_24h: repoEv?.count ?? 0,
      last_event_at: repoEv?.last_at ?? null,
      last_event_kind: repoEv?.last_kind ?? null,
      last_event_title: repoEv?.last_title ?? null,
    };
  });

  const unassigned = byProject.get("__unassigned__");
  if (unassigned && unassigned.total > 0) {
    shipMatrix.push({
      project_id: null,
      project_name: "Unassigned",
      slug: "unassigned",
      repo: null,
      color: "#64748B",
      status: "active",
      counts: unassigned,
      progress_pct: Math.round((unassigned.done / unassigned.total) * 100),
      recent_events_24h: 0,
      last_event_at: null,
      last_event_kind: null,
      last_event_title: null,
    });
  }

  let repoShip: Array<Record<string, unknown>> = [];
  try {
    const shipRes = await env.DB.prepare(
      `SELECT repo, product, deploy_target, default_branch, last_event_at, last_event_type, last_error, open_prs, failing_checks, updated_at
         FROM repo_ship_status
        WHERE workspace_id = ?
        ORDER BY COALESCE(last_event_at, updated_at) DESC
        LIMIT 100`,
    )
      .bind(ws)
      .all<Record<string, unknown>>();
    repoShip = shipRes.results ?? [];
  } catch {
    // Table may not exist in older D1 workspaces; skip cleanly.
  }

  const needsYou = summary.cards.review + summary.approvals.pending;
  const blocked = summary.cards.blocked;

  return {
    window_hours: windowHours,
    stages: summary.stages,
    merges_per_hour: summary.merges_per_hour,
    break_fix_ratio: summary.break_fix_ratio,
    queue: {
      needs_you: needsYou,
      blocked,
      total: needsYou + blocked,
    },
    ship_matrix: shipMatrix,
    repo_ship: repoShip,
    repos: summary.repos,
    recent_events: recentEvents.filter((e) => e.received_at >= cutoffIso),
    totals: {
      documents: summary.documents,
      standards: summary.standards,
      projects: summary.projects,
      open_tasks: summary.open_tasks,
      cards: summary.cards.total,
      runs_active: summary.runs.running + summary.runs.queued,
      approvals_pending: summary.approvals.pending,
      events_24h: summary.events.recent_window,
      events_total_approx: summary.events.total_approx,
    },
    generated_at: nowIso(),
  };
}

// ---------- Schedules & Fleet ----------

async function listSchedules(env: Env, user: AuthUser): Promise<ScheduleRecord[]> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const bbRes = await env.DB.prepare(
    `SELECT * FROM bb_schedules WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 200`,
  )
    .bind(ws)
    .all<BbScheduleRow>();
  const schedules: ScheduleRecord[] = (bbRes.results ?? []).map(presentBbSchedule);

  try {
    const legacyRes = await env.DB.prepare(
      `SELECT id, name, cron, from_handle, to_handle, command, body, enabled, last_run_at, next_run_at, created_by, created_at, updated_at
         FROM schedules
        WHERE workspace_id = ?
        ORDER BY created_at DESC
        LIMIT 100`,
    )
      .bind(ws)
      .all<LegacyScheduleRow>();
    for (const row of legacyRes.results ?? []) {
      schedules.push({
        id: row.id,
        name: row.name || `${row.to_handle} (${row.cron})`,
        cron: row.cron,
        target: row.to_handle,
        command: row.command,
        payload: row.body,
        enabled: row.enabled === 1,
        last_run_at: row.last_run_at,
        next_run_at: row.next_run_at,
        created_by: row.created_by,
        created_at: row.created_at,
        updated_at: row.updated_at,
        source: "snxwboard",
      });
    }
  } catch {
    // Legacy schedules table optional; ignore if absent.
  }
  return schedules;
}

async function createSchedule(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<ScheduleRecord> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const cron = optionalString(input.cron, 120);
  if (!cron || !isValidCronExpr(cron)) {
    throw new ApiError(400, "invalid_cron", "cron must be a valid 5-field expression (e.g. '0 9 * * 1-5')");
  }
  const target = optionalString(input.target ?? input.to_handle, 120);
  if (!target) throw new ApiError(400, "invalid_target", "target (or to_handle) is required");
  const name = optionalString(input.name, 200) ?? `${target} (${cron})`;
  const command = optionalString(input.command, 200);
  const payloadRaw = input.payload ?? input.body ?? "";
  const payload =
    typeof payloadRaw === "string" ? payloadRaw.slice(0, 32_000) : JSON.stringify(payloadRaw).slice(0, 32_000);
  const enabled = input.enabled === false || input.enabled === 0 ? 0 : 1;
  const id = newId("sch");
  const now = nowIso();

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO bb_schedules
         (id, workspace_id, name, cron, target, command, payload, enabled, last_run_at, next_run_at, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?)
       RETURNING *`,
    ).bind(id, ws, name, cron, target, command, payload, enabled, actor, now, now),
    auditStmt(env.DB, ws, actor, "schedule.create", id, { name, cron, target }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as BbScheduleRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create schedule");
  return presentBbSchedule(row);
}

async function updateSchedule(
  env: Env,
  user: AuthUser,
  scheduleId: string,
  input: Record<string, unknown>,
): Promise<ScheduleRecord> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = scheduleId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "schedule id is required");

  const sets: string[] = [];
  const binds: (string | number | null)[] = [];
  if (input.name !== undefined) {
    const name = optionalString(input.name, 200);
    if (!name) throw new ApiError(400, "invalid_name", "name cannot be empty");
    sets.push("name = ?");
    binds.push(name);
  }
  if (input.cron !== undefined) {
    const cron = optionalString(input.cron, 120);
    if (!cron || !isValidCronExpr(cron)) {
      throw new ApiError(400, "invalid_cron", "cron must be a valid 5-field expression");
    }
    sets.push("cron = ?");
    binds.push(cron);
  }
  if (input.target !== undefined || input.to_handle !== undefined) {
    const target = optionalString(input.target ?? input.to_handle, 120);
    if (!target) throw new ApiError(400, "invalid_target", "target cannot be empty");
    sets.push("target = ?");
    binds.push(target);
  }
  if (input.command !== undefined) {
    sets.push("command = ?");
    binds.push(optionalString(input.command, 200));
  }
  if (input.payload !== undefined || input.body !== undefined) {
    const raw = input.payload ?? input.body;
    sets.push("payload = ?");
    binds.push(typeof raw === "string" ? raw.slice(0, 32_000) : JSON.stringify(raw ?? "").slice(0, 32_000));
  }
  if (input.enabled !== undefined) {
    sets.push("enabled = ?");
    binds.push(input.enabled === true || input.enabled === 1 ? 1 : 0);
  }
  if (sets.length === 0) throw new ApiError(400, "no_changes", "No supported fields provided");

  sets.push("updated_at = ?");
  binds.push(nowIso(), id, ws);

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE bb_schedules SET ${sets.join(", ")} WHERE id = ? AND workspace_id = ? RETURNING *`,
    ).bind(...binds),
    auditStmt(env.DB, ws, actor, "schedule.update", id, {}),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as BbScheduleRow | null;
  if (!row) throw new ApiError(404, "not_found", "Schedule not found");
  return presentBbSchedule(row);
}

async function deleteSchedule(env: Env, user: AuthUser, scheduleId: string): Promise<string> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = scheduleId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "schedule id is required");

  const results = await env.DB.batch([
    env.DB.prepare("DELETE FROM bb_schedules WHERE id = ? AND workspace_id = ?").bind(id, ws),
    auditStmt(env.DB, ws, actor, "schedule.delete", id, {}),
  ]);
  if (Number(results[0]?.meta?.changes ?? 0) === 0) {
    throw new ApiError(404, "not_found", "Schedule not found in bb_schedules");
  }
  return id;
}

async function getFleetSnapshot(env: Env, user: AuthUser) {
  const ws = workspaceIdOf(user);
  const [runs, leasedRes, schedules] = await Promise.all([
    listRuns(env, user, { limit: 40 }),
    env.DB.prepare(
      `SELECT * FROM cards
        WHERE workspace_id = ? AND lease_agent IS NOT NULL AND status <> 'done'
        ORDER BY updated_at DESC
        LIMIT 50`,
    )
      .bind(ws)
      .all<CardRow>(),
    listSchedules(env, user),
  ]);

  const leasedCards = (leasedRes.results ?? []).map(presentCard);
  const agentsMap = new Map<string, FleetAgentSummary>();

  for (const r of runs) {
    const key = r.agent || r.actor || "agent";
    const isRunning = r.status === "running";
    const isQueued = r.status === "queued";
    const prev = agentsMap.get(key);
    if (!prev) {
      agentsMap.set(key, {
        agent: key,
        status: isRunning ? "running" : isQueued ? "queued" : "idle",
        active_runs: isRunning || isQueued ? 1 : 0,
        leased_cards: 0,
        last_repo: r.repo,
        last_branch: r.branch,
        last_seen_at: r.updated_at || r.started_at,
        source: "runs",
      });
    } else {
      if (isRunning || isQueued) prev.active_runs += 1;
      if (isRunning) prev.status = "running";
      else if (isQueued && prev.status === "idle") prev.status = "queued";
      if ((r.updated_at || r.started_at) > (prev.last_seen_at ?? "")) {
        prev.last_seen_at = r.updated_at || r.started_at;
        prev.last_repo = r.repo;
        prev.last_branch = r.branch;
      }
    }
  }

  for (const c of leasedCards) {
    const key = c.lease_agent!;
    const prev = agentsMap.get(key);
    if (!prev) {
      agentsMap.set(key, {
        agent: key,
        status: c.status === "running" ? "running" : "online",
        active_runs: 0,
        leased_cards: 1,
        last_repo: null,
        last_branch: null,
        last_seen_at: c.updated_at,
        source: "cards",
      });
    } else {
      prev.leased_cards += 1;
      if (prev.status === "idle") prev.status = "online";
      if (c.updated_at > (prev.last_seen_at ?? "")) prev.last_seen_at = c.updated_at;
    }
  }

  try {
    const presenceRes = await env.DB.prepare(
      `SELECT handle, status, repo, branch, updated_at
         FROM presence
        WHERE workspace_id = ?
        ORDER BY updated_at DESC
        LIMIT 50`,
    )
      .bind(ws)
      .all<{ handle: string; status: string; repo: string | null; branch: string | null; updated_at: string }>();
    for (const p of presenceRes.results ?? []) {
      const prev = agentsMap.get(p.handle);
      const status: FleetAgentSummary["status"] =
        p.status === "running" ? "running" : p.status === "online" || p.status === "waiting_for_you" ? "online" : "idle";
      if (!prev) {
        agentsMap.set(p.handle, {
          agent: p.handle,
          status,
          active_runs: 0,
          leased_cards: 0,
          last_repo: p.repo,
          last_branch: p.branch,
          last_seen_at: p.updated_at,
          source: "presence",
        });
      } else if (p.updated_at > (prev.last_seen_at ?? "")) {
        prev.last_seen_at = p.updated_at;
        prev.last_repo = prev.last_repo ?? p.repo;
        prev.last_branch = prev.last_branch ?? p.branch;
      }
    }
  } catch {
    // Presence table optional.
  }

  const agents = [...agentsMap.values()].sort((a, b) => {
    const rank = (s: FleetAgentSummary["status"]) => (s === "running" ? 0 : s === "queued" ? 1 : s === "online" ? 2 : 3);
    return rank(a.status) - rank(b.status) || (b.last_seen_at ?? "").localeCompare(a.last_seen_at ?? "");
  });

  const activeRuns = runs.filter((r) => r.status === "running" || r.status === "queued");
  return {
    agents,
    runs,
    leased_cards: leasedCards,
    schedules,
    counts: {
      agents_total: agents.length,
      agents_online: agents.filter((a) => a.status !== "idle").length,
      runs_active: activeRuns.filter((r) => r.status === "running").length,
      runs_queued: activeRuns.filter((r) => r.status === "queued").length,
      cards_leased: leasedCards.length,
      schedules_enabled: schedules.filter((s) => s.enabled).length,
      schedules_total: schedules.length,
    },
    generated_at: nowIso(),
  };
}

// ---------- Quick Capture ----------

async function quickCapture(env: Env, user: AuthUser, input: Record<string, unknown>) {
  const rawKind = asString(input.kind ?? input.type ?? input.target).toLowerCase();
  switch (rawKind) {
    case "note":
    case "doc":
    case "document":
    case "brain": {
      const saved = await saveDocument(env, user, {
        ...input,
        body: input.body ?? input.description ?? input.note ?? "",
      });
      return { kind: "note" as const, id: saved.document.id, document: saved.document };
    }
    case "task":
    case "company_task": {
      const task = await createCompanyTask(env, user, {
        ...input,
        note: input.note ?? input.body ?? input.description ?? "",
      });
      return { kind: "task" as const, id: task.id, task };
    }
    case "card":
    case "delivery_card":
    case "kanban": {
      const card = await createCard(env, user, {
        ...input,
        description: input.description ?? input.body ?? input.note ?? null,
      });
      return { kind: "card" as const, id: card.id, card };
    }
    default:
      throw new ApiError(400, "invalid_kind", "kind must be 'note', 'task', or 'card'");
  }
}

// ---------- Self-Serve Personal MCP API Keys ----------

async function listApiKeys(env: Env, user: AuthUser, includeRevoked = false): Promise<ApiKeyRecord[]> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const res = await env.DB.prepare(
    includeRevoked
      ? `SELECT id, label, prefix, owner_email, owner_name, created_by, last_used_at, revoked_at, expires_at, created_at
           FROM bb_api_keys
          WHERE workspace_id = ?
          ORDER BY created_at DESC
          LIMIT 200`
      : `SELECT id, label, prefix, owner_email, owner_name, created_by, last_used_at, revoked_at, expires_at, created_at
           FROM bb_api_keys
          WHERE workspace_id = ? AND revoked_at IS NULL
          ORDER BY created_at DESC
          LIMIT 200`,
  )
    .bind(ws)
    .all<ApiKeyRow>();
  return (res.results ?? []).map(presentApiKey);
}

async function createApiKey(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<{ api_key: ApiKeyRecord; key: string; warning: string }> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const label = optionalString(input.label ?? input.name, 120);
  if (!label) throw new ApiError(400, "invalid_label", "label is required");

  let expiresAt: string | null = optionalString(input.expires_at, 64);
  if (expiresAt && !Number.isFinite(Date.parse(expiresAt))) {
    throw new ApiError(400, "invalid_expires_at", "expires_at must be a valid ISO timestamp");
  }
  if (!expiresAt && input.expires_in_days !== undefined && input.expires_in_days !== null && input.expires_in_days !== "") {
    const days = parseIntClamped(input.expires_in_days, 0, 1, 3650);
    if (days > 0) {
      expiresAt = new Date(Date.now() + days * 86_400_000).toISOString();
    }
  }

  const plaintextKey = `bb_live_${randomHex(24)}`;
  const prefix = plaintextKey.slice(0, 16);
  const keyHash = await sha256Hex(plaintextKey);
  const id = newId("key");
  const now = nowIso();

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO bb_api_keys
         (id, workspace_id, label, prefix, key_hash, owner_email, owner_name, created_by, last_used_at, revoked_at, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)
       RETURNING id, label, prefix, owner_email, owner_name, created_by, last_used_at, revoked_at, expires_at, created_at`,
    ).bind(id, ws, label, prefix, keyHash, user.email, user.name, actor, expiresAt, now),
    auditStmt(env.DB, ws, actor, "api_key.create", id, { label, prefix, expires_at: expiresAt }),
  ]);

  const row = (results[0]?.results?.[0] ?? null) as ApiKeyRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to create API key");
  return {
    api_key: presentApiKey(row),
    key: plaintextKey,
    warning: "Copy this key now. Only its SHA-256 hash is stored and it cannot be displayed again.",
  };
}

async function revokeApiKey(env: Env, user: AuthUser, keyId: string): Promise<string> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = keyId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "api key id is required");

  const now = nowIso();
  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE bb_api_keys SET revoked_at = ?
        WHERE id = ? AND workspace_id = ? AND revoked_at IS NULL`,
    ).bind(now, id, ws),
    auditStmt(env.DB, ws, actor, "api_key.revoke", id, {}),
  ]);
  if (Number(results[0]?.meta?.changes ?? 0) === 0) {
    throw new ApiError(404, "not_found", "API key not found or already revoked");
  }
  return id;
}

// ---------- Workspace Team Management ----------

async function listTeamMembers(env: Env, user: AuthUser): Promise<TeamMemberRecord[]> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const res = await env.DB.prepare(
    `SELECT id, email, name, role, status, invited_by, created_at, updated_at
       FROM bb_team_members
      WHERE workspace_id = ?
      ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'member' THEN 2 ELSE 3 END, created_at ASC
      LIMIT 200`,
  )
    .bind(ws)
    .all<TeamMemberRow>();
  return res.results ?? [];
}

async function upsertTeamMember(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<{ member: TeamMemberRecord; created: boolean }> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);
  const emailRaw = optionalString(input.email, 254);
  if (!emailRaw || !isEmailFormat(emailRaw)) {
    throw new ApiError(400, "invalid_email", "A valid email is required");
  }
  const email = emailRaw.toLowerCase();
  const name = optionalString(input.name, 120) ?? email.split("@")[0] ?? email;
  const roleRaw = input.role === undefined ? "member" : asString(input.role).toLowerCase();
  if (!isOneOf(roleRaw, TEAM_ROLES)) {
    throw new ApiError(400, "invalid_role", `role must be one of: ${TEAM_ROLES.join(", ")}`);
  }
  const statusRaw = input.status === undefined ? "active" : asString(input.status).toLowerCase();
  if (!isOneOf(statusRaw, TEAM_STATUSES)) {
    throw new ApiError(400, "invalid_status", `status must be one of: ${TEAM_STATUSES.join(", ")}`);
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM bb_team_members WHERE workspace_id = ? AND email = ?",
  )
    .bind(ws, email)
    .first<{ id: string }>();

  const now = nowIso();
  if (existing) {
    const results = await env.DB.batch([
      env.DB.prepare(
        `UPDATE bb_team_members
            SET name = ?, role = ?, status = ?, updated_at = ?
          WHERE id = ? AND workspace_id = ?
          RETURNING id, email, name, role, status, invited_by, created_at, updated_at`,
      ).bind(name, roleRaw, statusRaw, now, existing.id, ws),
      auditStmt(env.DB, ws, actor, "team.update", existing.id, { email, role: roleRaw, status: statusRaw }),
    ]);
    const row = (results[0]?.results?.[0] ?? null) as TeamMemberRow | null;
    if (!row) throw new ApiError(500, "update_failed", "Failed to update team member");
    return { member: row, created: false };
  }

  const id = newId("mem");
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO bb_team_members
         (id, workspace_id, email, name, role, status, invited_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING id, email, name, role, status, invited_by, created_at, updated_at`,
    ).bind(id, ws, email, name, roleRaw, statusRaw, actor, now, now),
    auditStmt(env.DB, ws, actor, "team.add", id, { email, role: roleRaw, status: statusRaw }),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as TeamMemberRow | null;
  if (!row) throw new ApiError(500, "insert_failed", "Failed to add team member");
  return { member: row, created: true };
}

async function updateTeamMemberById(
  env: Env,
  user: AuthUser,
  memberId: string,
  input: Record<string, unknown>,
): Promise<TeamMemberRecord> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const id = memberId.trim();
  if (!id) throw new ApiError(400, "invalid_id", "member id is required");

  const sets: string[] = [];
  const binds: (string | number | null)[] = [];
  if (input.name !== undefined) {
    const name = optionalString(input.name, 120);
    if (!name) throw new ApiError(400, "invalid_name", "name cannot be empty");
    sets.push("name = ?");
    binds.push(name);
  }
  if (input.role !== undefined) {
    const roleRaw = asString(input.role).toLowerCase();
    if (!isOneOf(roleRaw, TEAM_ROLES)) {
      throw new ApiError(400, "invalid_role", `role must be one of: ${TEAM_ROLES.join(", ")}`);
    }
    sets.push("role = ?");
    binds.push(roleRaw);
  }
  if (input.status !== undefined) {
    const statusRaw = asString(input.status).toLowerCase();
    if (!isOneOf(statusRaw, TEAM_STATUSES)) {
      throw new ApiError(400, "invalid_status", `status must be one of: ${TEAM_STATUSES.join(", ")}`);
    }
    sets.push("status = ?");
    binds.push(statusRaw);
  }
  if (sets.length === 0) throw new ApiError(400, "no_changes", "No supported fields provided");

  sets.push("updated_at = ?");
  binds.push(nowIso(), id, ws);

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE bb_team_members SET ${sets.join(", ")}
        WHERE id = ? AND workspace_id = ?
        RETURNING id, email, name, role, status, invited_by, created_at, updated_at`,
    ).bind(...binds),
    auditStmt(env.DB, ws, actor, "team.update", id, {}),
  ]);
  const row = (results[0]?.results?.[0] ?? null) as TeamMemberRow | null;
  if (!row) throw new ApiError(404, "not_found", "Team member not found");
  return row;
}

async function deleteTeamMember(env: Env, user: AuthUser, idOrEmail: string): Promise<string> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const key = idOrEmail.trim();
  if (!key) throw new ApiError(400, "invalid_id", "member id or email is required");

  const existing = await env.DB.prepare(
    "SELECT id, email FROM bb_team_members WHERE workspace_id = ? AND (id = ? OR lower(email) = lower(?)) LIMIT 1",
  )
    .bind(ws, key, key)
    .first<{ id: string; email: string }>();
  if (!existing) throw new ApiError(404, "not_found", "Team member not found");

  await env.DB.batch([
    env.DB.prepare("DELETE FROM bb_team_members WHERE id = ? AND workspace_id = ?").bind(existing.id, ws),
    auditStmt(env.DB, ws, actor, "team.remove", existing.id, { email: existing.email }),
  ]);
  return existing.id;
}

// ---------- BYO Cloudflare Account Integration (AES-GCM encrypted per workspace) ----------

interface CloudflareConnRow {
  workspace_id: string;
  account_id: string;
  token_enc: string;
  token_prefix: string;
  label: string | null;
  connected_by: string | null;
  updated_at: string;
}

interface CfApiEnvelope<T> {
  success?: unknown;
  result?: T;
  errors?: Array<{ message?: unknown; code?: unknown }>;
}

function cfApiErrorMessage(data: CfApiEnvelope<unknown> | null, fallback: string): string {
  const first = data?.errors?.[0];
  if (first && typeof first.message === "string" && first.message.trim()) {
    return first.message.trim().slice(0, 200);
  }
  return fallback;
}

async function fetchCfJson<T>(url: string, apiToken: string): Promise<{ ok: boolean; status: number; data: CfApiEnvelope<T> | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${apiToken}`,
        accept: "application/json",
      },
      signal: controller.signal,
    });
    const text = await res.text();
    const parsed = safeJsonParse(text);
    const data = isRecord(parsed) ? (parsed as CfApiEnvelope<T>) : null;
    return { ok: res.ok && data?.success === true, status: res.status, data };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Cloudflare API request failed";
    return { ok: false, status: 502, data: { success: false, errors: [{ message: msg }] } };
  } finally {
    clearTimeout(timer);
  }
}

async function getCloudflareConnection(env: Env, user: AuthUser): Promise<CloudflareConnectionRecord> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const row = await env.DB.prepare(
    `SELECT account_id, token_prefix, label, connected_by, updated_at
       FROM bb_cloudflare_connections
      WHERE workspace_id = ?
      LIMIT 1`,
  )
    .bind(ws)
    .first<Omit<CloudflareConnRow, "workspace_id" | "token_enc">>();
  if (!row) return { connected: false };
  return {
    connected: true,
    account_id: row.account_id,
    token_prefix: row.token_prefix,
    label: row.label,
    connected_by: row.connected_by,
    updated_at: row.updated_at,
  };
}

async function connectCloudflareAccount(
  env: Env,
  user: AuthUser,
  input: Record<string, unknown>,
): Promise<CloudflareConnectionRecord & { account_name?: string }> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  await ensureWorkspaceRow(env.DB, user);
  const actor = actorHandle(user);

  const accountId = optionalString(input.account_id, 64);
  if (!accountId || !/^[a-fA-F0-9]{16,64}$/.test(accountId)) {
    throw new ApiError(400, "invalid_account_id", "account_id must be a valid Cloudflare Account ID (hex string)");
  }
  const apiToken = optionalString(input.api_token, 512);
  if (!apiToken || apiToken.length < 16) {
    throw new ApiError(400, "invalid_api_token", "api_token is required (minimum 16 characters)");
  }
  const label = optionalString(input.label, 120);

  // Verify token against Cloudflare API before saving.
  const verifyRes = await fetchCfJson<{ id?: string; name?: string }>(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}`,
    apiToken,
  );
  if (!verifyRes.ok) {
    const errMsg = cfApiErrorMessage(verifyRes.data, "Could not verify Cloudflare Account ID / API Token");
    throw new ApiError(verifyRes.status === 401 || verifyRes.status === 403 ? 401 : 400, "invalid_cloudflare_credentials", errMsg);
  }

  const tokenEnc = await encryptWorkspaceSecret(env, ws, apiToken);
  const tokenPrefix = `${apiToken.slice(0, 8)}...`;
  const now = nowIso();
  const accountName =
    verifyRes.data?.result && typeof verifyRes.data.result.name === "string"
      ? verifyRes.data.result.name.slice(0, 120)
      : undefined;
  const resolvedLabel = label ?? accountName ?? null;

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO bb_cloudflare_connections
         (workspace_id, account_id, token_enc, token_prefix, label, connected_by, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(workspace_id) DO UPDATE SET
         account_id = excluded.account_id,
         token_enc = excluded.token_enc,
         token_prefix = excluded.token_prefix,
         label = excluded.label,
         connected_by = excluded.connected_by,
         updated_at = excluded.updated_at`,
    ).bind(ws, accountId, tokenEnc, tokenPrefix, resolvedLabel, actor, now),
    auditStmt(env.DB, ws, actor, "integration.cloudflare.connect", accountId, {
      token_prefix: tokenPrefix,
      label: resolvedLabel,
    }),
  ]);

  return {
    connected: true,
    account_id: accountId,
    ...(accountName ? { account_name: accountName } : {}),
    token_prefix: tokenPrefix,
    label: resolvedLabel,
    connected_by: actor,
    updated_at: now,
  };
}

async function listCloudflareResources(env: Env, user: AuthUser) {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const row = await env.DB.prepare(
    `SELECT account_id, token_enc, token_prefix, label, updated_at
       FROM bb_cloudflare_connections
      WHERE workspace_id = ?
      LIMIT 1`,
  )
    .bind(ws)
    .first<Omit<CloudflareConnRow, "workspace_id" | "connected_by">>();
  if (!row) {
    throw new ApiError(404, "not_connected", "No Cloudflare account is connected to this workspace");
  }

  const apiToken = await decryptWorkspaceSecret(env, ws, row.token_enc);
  const encodedAccount = encodeURIComponent(row.account_id);
  const base = `https://api.cloudflare.com/client/v4/accounts/${encodedAccount}`;

  const [workersRes, d1Res, pagesRes] = await Promise.all([
    fetchCfJson<Array<{ id?: string; modified_on?: string; created_on?: string }>>(`${base}/workers/scripts`, apiToken),
    fetchCfJson<Array<{ uuid?: string; name?: string; created_at?: string; num_tables?: number; file_size?: number }>>(`${base}/d1/database?per_page=50`, apiToken),
    fetchCfJson<Array<{ id?: string; name?: string; subdomain?: string; domains?: string[]; latest_deployment?: { created_on?: string } | null }>>(`${base}/pages/projects?per_page=25`, apiToken),
  ]);

  const errors: string[] = [];
  const workers = workersRes.ok && Array.isArray(workersRes.data?.result)
    ? workersRes.data.result.slice(0, 50).map((w) => ({
        id: String(w.id ?? ""),
        modified_on: w.modified_on ?? null,
        created_on: w.created_on ?? null,
      }))
    : (errors.push(`workers: ${cfApiErrorMessage(workersRes.data, "access denied or unavailable")}`), []);

  const d1Databases = d1Res.ok && Array.isArray(d1Res.data?.result)
    ? d1Res.data.result.slice(0, 50).map((d) => ({
        uuid: String(d.uuid ?? ""),
        name: String(d.name ?? ""),
        created_at: d.created_at ?? null,
        num_tables: typeof d.num_tables === "number" ? d.num_tables : null,
        file_size: typeof d.file_size === "number" ? d.file_size : null,
      }))
    : (errors.push(`d1: ${cfApiErrorMessage(d1Res.data, "access denied or unavailable")}`), []);

  const pagesProjects = pagesRes.ok && Array.isArray(pagesRes.data?.result)
    ? pagesRes.data.result.slice(0, 50).map((p) => ({
        id: String(p.id ?? p.name ?? ""),
        name: String(p.name ?? ""),
        subdomain: p.subdomain ?? null,
        domains: Array.isArray(p.domains) ? p.domains.filter((x): x is string => typeof x === "string").slice(0, 10) : [],
        latest_deployment_at: p.latest_deployment?.created_on ?? null,
      }))
    : (errors.push(`pages: ${cfApiErrorMessage(pagesRes.data, "access denied or unavailable")}`), []);

  return {
    account_id: row.account_id,
    label: row.label,
    workers,
    d1_databases: d1Databases,
    pages_projects: pagesProjects,
    errors,
  };
}

async function disconnectCloudflareAccount(env: Env, user: AuthUser): Promise<{ connected: false; deleted: boolean }> {
  await ensureBloodboardTables(env.DB);
  const ws = workspaceIdOf(user);
  const actor = actorHandle(user);
  const results = await env.DB.batch([
    env.DB.prepare("DELETE FROM bb_cloudflare_connections WHERE workspace_id = ?").bind(ws),
    auditStmt(env.DB, ws, actor, "integration.cloudflare.disconnect", ws, {}),
  ]);
  return {
    connected: false,
    deleted: Number(results[0]?.meta?.changes ?? 0) > 0,
  };
}

// ---------- REST API Router (`/v1/*`) ----------

export async function handleApiRequest(request: Request, env: Env, user: AuthUser): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  const url = new URL(request.url);
  const path = trimTrailingChar(url.pathname, "/") || "/";
  const method = request.method.toUpperCase();

  try {
    // Summary
    if (method === "GET" && path === "/v1/summary") {
      return jsonResponse(await computeSummary(env, user, url.searchParams.get("window_hours") ?? undefined));
    }

    // Documents (backed by live `notes` table)
    if (path === "/v1/documents") {
      if (method === "GET") {
        const docs = await listDocuments(env, user, {
          q: url.searchParams.get("q") ?? undefined,
          category: url.searchParams.get("category") ?? undefined,
          tag: url.searchParams.get("tag") ?? undefined,
          projectId: url.searchParams.get("project_id") ?? undefined,
          limit: url.searchParams.get("limit") ? Number(url.searchParams.get("limit")) : undefined,
        });
        return jsonResponse({ documents: docs });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        const saved = await saveDocument(env, user, body);
        return jsonResponse({ document: saved.document }, saved.created ? 201 : 200);
      }
      if (method === "PUT") {
        const body = await readJsonBody(request);
        const saved = await saveDocument(env, user, body, optionalString(body.id, 120) ?? undefined);
        return jsonResponse({ document: saved.document }, saved.created ? 201 : 200);
      }
      if (method === "DELETE") {
        const key = url.searchParams.get("id") ?? url.searchParams.get("slug") ?? "";
        if (!key.trim()) throw new ApiError(400, "invalid_id", "id or slug query parameter is required");
        const deletedId = await deleteDocument(env, user, key);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const docMatch = /^\/v1\/documents\/([^/]+)$/.exec(path);
    if (docMatch) {
      const idOrSlug = decodeURIComponent(docMatch[1]!);
      if (method === "GET") {
        const doc = await readDocument(env, user, idOrSlug);
        if (!doc) throw new ApiError(404, "not_found", "Document not found");
        return jsonResponse({ document: doc });
      }
      if (method === "PUT" || method === "PATCH") {
        const body = await readJsonBody(request);
        const saved = await saveDocument(env, user, body, idOrSlug);
        return jsonResponse({ document: saved.document }, saved.created ? 201 : 200);
      }
      if (method === "DELETE") {
        const deletedId = await deleteDocument(env, user, idOrSlug);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // Standards (Full CRUD on live `standards` table)
    if (path === "/v1/standards") {
      if (method === "GET") {
        const standards = await listStandardsAll(env, user, {
          query: url.searchParams.get("q") ?? undefined,
          status: url.searchParams.get("status") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
        });
        return jsonResponse({ standards });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ standard: await createStandard(env, user, body) }, 201);
      }
      if (method === "PUT" || method === "PATCH") {
        const body = await readJsonBody(request);
        const id = optionalString(body.id, 120);
        if (!id) throw new ApiError(400, "invalid_id", "id is required");
        return jsonResponse({ standard: await updateStandard(env, user, id, body) });
      }
      if (method === "DELETE") {
        let id = url.searchParams.get("id") ?? "";
        if (!id.trim()) {
          const body = await readJsonBody(request);
          id = optionalString(body.id, 120) ?? "";
        }
        if (!id.trim()) throw new ApiError(400, "invalid_id", "id is required");
        const deletedId = await deleteStandard(env, user, id);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const standardMatch = /^\/v1\/standards\/([^/]+)$/.exec(path);
    if (standardMatch) {
      const id = decodeURIComponent(standardMatch[1]!);
      if (method === "PUT" || method === "PATCH") {
        const body = await readJsonBody(request);
        return jsonResponse({ standard: await updateStandard(env, user, id, body) });
      }
      if (method === "DELETE") {
        const deletedId = await deleteStandard(env, user, id);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // Factory & Ship Matrix
    if (method === "GET" && path === "/v1/factory") {
      return jsonResponse(await computeFactory(env, user, url.searchParams.get("window_hours") ?? undefined));
    }

    // Quick Capture
    if (method === "POST" && path === "/v1/capture") {
      const body = await readJsonBody(request);
      return jsonResponse(await quickCapture(env, user, body), 201);
    }

    // Fleet & Schedules
    if (method === "GET" && path === "/v1/fleet") {
      return jsonResponse(await getFleetSnapshot(env, user));
    }

    if (path === "/v1/schedules") {
      if (method === "GET") {
        return jsonResponse({ schedules: await listSchedules(env, user) });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ schedule: await createSchedule(env, user, body) }, 201);
      }
      if (method === "DELETE") {
        let id = url.searchParams.get("id") ?? "";
        if (!id.trim()) {
          const body = await readJsonBody(request);
          id = optionalString(body.id, 120) ?? "";
        }
        if (!id.trim()) throw new ApiError(400, "invalid_id", "id is required");
        const deletedId = await deleteSchedule(env, user, id);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const scheduleMatch = /^\/v1\/schedules\/([^/]+)$/.exec(path);
    if (scheduleMatch) {
      const id = decodeURIComponent(scheduleMatch[1]!);
      if (method === "PATCH" || method === "PUT") {
        const body = await readJsonBody(request);
        return jsonResponse({ schedule: await updateSchedule(env, user, id, body) });
      }
      if (method === "DELETE") {
        const deletedId = await deleteSchedule(env, user, id);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // BYO Cloudflare Account Integration
    if (path === "/v1/integrations/cloudflare") {
      if (method === "GET") {
        return jsonResponse(await getCloudflareConnection(env, user));
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse(await connectCloudflareAccount(env, user, body));
      }
      if (method === "DELETE") {
        return jsonResponse(await disconnectCloudflareAccount(env, user));
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    if (method === "GET" && path === "/v1/integrations/cloudflare/resources") {
      return jsonResponse(await listCloudflareResources(env, user));
    }

    // Self-Serve Personal MCP API Keys
    if (path === "/v1/api-keys") {
      if (method === "GET") {
        const includeRevoked =
          url.searchParams.get("include_revoked") === "1" ||
          url.searchParams.get("include_revoked") === "true";
        return jsonResponse({ api_keys: await listApiKeys(env, user, includeRevoked) });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse(await createApiKey(env, user, body), 201);
      }
      if (method === "DELETE") {
        let id = url.searchParams.get("id") ?? "";
        if (!id.trim()) {
          const body = await readJsonBody(request);
          id = optionalString(body.id, 120) ?? "";
        }
        if (!id.trim()) throw new ApiError(400, "invalid_id", "id is required");
        const revokedId = await revokeApiKey(env, user, id);
        return jsonResponse({ id: revokedId, revoked: true, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const apiKeyMatch = /^\/v1\/api-keys\/([^/]+)$/.exec(path);
    if (apiKeyMatch && method === "DELETE") {
      const id = decodeURIComponent(apiKeyMatch[1]!);
      const revokedId = await revokeApiKey(env, user, id);
      return jsonResponse({ id: revokedId, revoked: true, deleted: true });
    }

    // Team Management
    if (path === "/v1/team") {
      if (method === "GET") {
        const members = await listTeamMembers(env, user);
        return jsonResponse({
          members,
          current_user: {
            email: user.email,
            name: user.name,
            provider: user.provider,
            workspace_id: workspaceIdOf(user),
            is_owner_workspace: Boolean(user.isOwnerWorkspace),
          },
        });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        const saved = await upsertTeamMember(env, user, body);
        return jsonResponse({ member: saved.member }, saved.created ? 201 : 200);
      }
      if (method === "DELETE") {
        let key = url.searchParams.get("id") ?? url.searchParams.get("email") ?? "";
        if (!key.trim()) {
          const body = await readJsonBody(request);
          key = optionalString(body.id, 120) ?? optionalString(body.email, 254) ?? "";
        }
        if (!key.trim()) throw new ApiError(400, "invalid_id", "id or email is required");
        const deletedId = await deleteTeamMember(env, user, key);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const teamMatch = /^\/v1\/team\/([^/]+)$/.exec(path);
    if (teamMatch) {
      const key = decodeURIComponent(teamMatch[1]!);
      if (method === "PATCH" || method === "PUT") {
        const body = await readJsonBody(request);
        return jsonResponse({ member: await updateTeamMemberById(env, user, key, body) });
      }
      if (method === "DELETE") {
        const deletedId = await deleteTeamMember(env, user, key);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // Delivery Cards CRUD & Review Inbox
    if (path === "/v1/cards") {
      if (method === "GET") {
        return jsonResponse(
          await listCards(env, user, {
            status: url.searchParams.get("status") ?? undefined,
            projectId: url.searchParams.get("project_id") ?? undefined,
            priority: url.searchParams.get("priority") ?? undefined,
            assignee: url.searchParams.get("assignee") ?? undefined,
            q: url.searchParams.get("q") ?? undefined,
            limit: url.searchParams.get("limit") ?? undefined,
          }),
        );
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ card: await createCard(env, user, body) }, 201);
      }
      if (method === "PATCH" || method === "PUT") {
        const body = await readJsonBody(request);
        const cardId = optionalString(body.id, 120) ?? optionalString(body.card_id, 120);
        if (!cardId) throw new ApiError(400, "invalid_card_id", "id is required");
        return jsonResponse({ card: await updateCard(env, user, cardId, body) });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const cardReviewMatch = /^\/v1\/cards\/([^/]+)\/review$/.exec(path);
    if (cardReviewMatch && method === "POST") {
      const body = await readJsonBody(request);
      const id = decodeURIComponent(cardReviewMatch[1]!);
      return jsonResponse(await reviewCard(env, user, id, body));
    }

    // Tasks Compliance Presets
    if (path === "/v1/tasks/presets") {
      if (method === "GET") {
        return jsonResponse({ presets: listCompliancePresetsCatalog() });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse(await applyCompliancePresets(env, user, body), 201);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // Projects
    if (path === "/v1/projects") {
      if (method === "GET") {
        return jsonResponse({ projects: await listProjects(env, user) });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ project: await createProject(env, user, body) }, 201);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // Company Tasks & Lease Claim
    if (path === "/v1/tasks") {
      if (method === "GET") {
        const data = await listCompanyTasks(env, user, {
          companyId: url.searchParams.get("company_id") ?? undefined,
          owner: url.searchParams.get("owner") ?? undefined,
          stage: url.searchParams.get("stage") ?? undefined,
          includeDone: url.searchParams.get("include_done") === "1" || url.searchParams.get("include_done") === "true",
          dueWithinDays: url.searchParams.get("due_within_days") ?? undefined,
          query: url.searchParams.get("q") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
        });
        return jsonResponse(data);
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ task: await createCompanyTask(env, user, body) }, 201);
      }
      if (method === "PATCH") {
        const body = await readJsonBody(request);
        const taskId = optionalString(body.id, 120) ?? optionalString(body.task_id, 120);
        if (!taskId) throw new ApiError(400, "invalid_task_id", "id is required");
        return jsonResponse({ task: await updateCompanyTask(env, user, taskId, body) });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const taskClaimMatch = /^\/v1\/tasks\/([^/]+)\/claim$/.exec(path);
    if (taskClaimMatch && method === "POST") {
      const body = await readJsonBody(request);
      const id = decodeURIComponent(taskClaimMatch[1]!);
      return jsonResponse(await claimTaskLease(env, user, id, body.version, body.ttl_seconds ?? body.ttl_sec));
    }

    const cardClaimMatch = /^\/v1\/cards\/([^/]+)\/claim$/.exec(path);
    if (cardClaimMatch && method === "POST") {
      const body = await readJsonBody(request);
      const id = decodeURIComponent(cardClaimMatch[1]!);
      return jsonResponse({ card: await claimCardLease(env, user, id, body.version, body.ttl_seconds ?? body.ttl_sec) });
    }

    const cardMatch = /^\/v1\/cards\/([^/]+)$/.exec(path);
    if (cardMatch) {
      const id = decodeURIComponent(cardMatch[1]!);
      if (method === "GET") {
        const ws = workspaceIdOf(user);
        const row = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND workspace_id = ?")
          .bind(id, ws)
          .first<CardRow>();
        if (!row) throw new ApiError(404, "not_found", "Card not found");
        return jsonResponse({ card: presentCard(row) });
      }
      if (method === "PATCH" || method === "PUT") {
        const body = await readJsonBody(request);
        return jsonResponse({ card: await updateCard(env, user, id, body) });
      }
      if (method === "DELETE") {
        const deletedId = await deleteCard(env, user, id);
        return jsonResponse({ id: deletedId, deleted: true });
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const taskMatch = /^\/v1\/tasks\/([^/]+)$/.exec(path);
    if (taskMatch && (method === "PATCH" || method === "PUT")) {
      const body = await readJsonBody(request);
      const id = decodeURIComponent(taskMatch[1]!);
      return jsonResponse({ task: await updateCompanyTask(env, user, id, body) });
    }

    // Runs
    if (path === "/v1/runs") {
      if (method === "GET") {
        const runs = await listRuns(env, user, {
          cardId: url.searchParams.get("card_id") ?? undefined,
          status: url.searchParams.get("status") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
        });
        return jsonResponse({ runs });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ run: await createRun(env, user, body) }, 201);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const runStopMatch = /^\/v1\/runs\/([^/]+)\/stop$/.exec(path);
    if (runStopMatch && method === "POST") {
      const id = decodeURIComponent(runStopMatch[1]!);
      return jsonResponse({ run: await stopRun(env, user, id) });
    }

    const runResultMatch = /^\/v1\/runs\/([^/]+)\/result$/.exec(path);
    if (runResultMatch && method === "POST") {
      const body = await readJsonBody(request);
      const id = decodeURIComponent(runResultMatch[1]!);
      return jsonResponse({ run: await submitRunResult(env, user, id, body) });
    }

    // Approvals
    if (path === "/v1/approvals") {
      if (method === "GET") {
        const approvals = await listApprovals(env, user, {
          status: url.searchParams.get("status") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
        });
        return jsonResponse({ approvals });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ approval: await createApproval(env, user, body) }, 201);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const approvalDecideMatch = /^\/v1\/approvals\/([^/]+)\/decide$/.exec(path);
    if (approvalDecideMatch && method === "POST") {
      const body = await readJsonBody(request);
      const id = decodeURIComponent(approvalDecideMatch[1]!);
      return jsonResponse({ approval: await decideApproval(env, user, id, body) });
    }

    // Ops Events
    if (path === "/v1/ops/events") {
      if (method === "GET") {
        const events = await listOpsEvents(env, user, {
          afterSeq: url.searchParams.get("after_seq") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
          type: url.searchParams.get("type") ?? url.searchParams.get("kind") ?? undefined,
          repo: url.searchParams.get("repo") ?? undefined,
          severity: url.searchParams.get("severity") ?? undefined,
          unresolved: url.searchParams.get("unresolved") === "1" || url.searchParams.get("unresolved") === "true",
        });
        return jsonResponse({ events });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        return jsonResponse({ event: await reportOpsEvent(env, user, body) }, 201);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // Messages (two-way agent bus)
    if (path === "/v1/messages") {
      if (method === "GET") {
        const unreadParam = url.searchParams.get("unread_only");
        const data = await listMessages(env, user, {
          toHandle: url.searchParams.get("to_handle") ?? undefined,
          fromHandle: url.searchParams.get("from_handle") ?? undefined,
          threadId: url.searchParams.get("thread_id") ?? undefined,
          cardId: url.searchParams.get("card_id") ?? undefined,
          unreadOnly: unreadParam === "1" || unreadParam === "true",
          sinceSeq: url.searchParams.get("since_seq") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
        });
        return jsonResponse(data);
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        const message = await postMessage(env, user, body);
        return jsonResponse(
          {
            ok: true,
            id: message.id,
            seq: message.seq,
            thread_id: message.thread_id,
            from_handle: message.from_handle,
            to_handle: message.to_handle,
            status: message.status,
            created_at: message.created_at,
            message,
          },
          201,
        );
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const msgAckMatch = /^\/v1\/messages\/([^/]+)\/ack$/.exec(path);
    if (msgAckMatch && method === "POST") {
      const id = decodeURIComponent(msgAckMatch[1]!);
      return jsonResponse(await ackSingleMessage(env, user, id));
    }

    return jsonResponse({ error: `Route not found: ${method} ${path}` }, 404);
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      return jsonResponse({ error: err.message, code: err.code, ...(err.extra ?? {}) }, err.status);
    }
    console.error("bloodboard api error", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
}

// ---------- MCP JSON-RPC 2.0 Server (all 20 SnxwBoard tools) ----------

const TASK_SCHEMA_PROPERTIES = {
  title: { type: "string", maxLength: 200 },
  company_id: { type: ["string", "null"] },
  category: { type: "string", enum: TASK_CATEGORIES },
  owner: { type: ["string", "null"] },
  kind: { type: "string", enum: TASK_KINDS },
  link: { type: "string", maxLength: 500 },
  stage: { type: "string", enum: TASK_STAGES },
  priority: { type: "string", enum: TASK_PRIORITIES },
  due_date: { type: ["string", "null"] },
  repeat_rule: { type: "string", enum: REPEAT_RULES },
  note: { type: "string", maxLength: 3000 },
  proof: { type: "string", maxLength: 500 },
  steps: {
    type: "array",
    maxItems: 50,
    items: {
      type: "object",
      properties: { text: { type: "string" }, done: { type: "boolean" } },
      required: ["text"],
      additionalProperties: false,
    },
  },
};

const READ_ONLY_ANNOTATIONS: ToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const WRITE_NON_DESTRUCTIVE_ANNOTATIONS: ToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

const WRITE_IDEMPOTENT_ANNOTATIONS: ToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const DESTRUCTIVE_ANNOTATIONS: ToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: false,
  openWorldHint: false,
};

const MCP_TOOLS: readonly ToolDefinition[] = [
  {
    name: "list_documents",
    title: "List Documents",
    description: "List Shared Brain documents from the live D1 notes table.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string" },
        tag: { type: "string" },
        project_id: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 200 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "read_document",
    title: "Read Document",
    description: "Read a single Shared Brain document by id or slug.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        slug: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "save_document",
    title: "Save Document",
    description: "Create or update a Shared Brain document in D1 (by id or slug).",
    annotations: WRITE_IDEMPOTENT_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        slug: { type: "string" },
        title: { type: "string" },
        body: { type: "string" },
        category: { type: "string" },
        project_id: { type: ["string", "null"] },
        card_id: { type: ["string", "null"] },
        tags: { type: "array", items: { type: "string" } },
        pinned: { type: "boolean" },
        source_agent: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "delete_document",
    title: "Delete Document",
    description: "Delete a Shared Brain document by id or slug.",
    annotations: DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        slug: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "search_documents",
    title: "Search Documents",
    description: "Search Shared Brain documents across title, body, slug, category, and tags.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 200 },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "read_standards",
    title: "Read Standards",
    description: "Read active team standards from D1.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 200 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_projects",
    title: "List Projects",
    description: "List tracked projects with live card status counts.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "list_company_tasks",
    title: "List Company Tasks",
    description: "List company tasks and companies. Open tasks only unless include_done or stage is set.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        company_id: { type: "string" },
        owner: { type: "string" },
        stage: { type: "string", enum: TASK_STAGES },
        include_done: { type: "boolean" },
        due_within_days: { type: "integer", minimum: 0, maximum: 366 },
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 200 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "create_company_task",
    title: "Create Company Task",
    description: "Create a company task.",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: TASK_SCHEMA_PROPERTIES,
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    name: "update_company_task",
    title: "Update Company Task",
    description: "Update a company task and optionally append a progress update.",
    annotations: WRITE_IDEMPOTENT_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        ...TASK_SCHEMA_PROPERTIES,
        task_id: { type: "string" },
        update: { type: "string", maxLength: 1000 },
      },
      required: ["task_id"],
      additionalProperties: false,
    },
  },
  {
    name: "claim_lease",
    title: "Claim Card Lease",
    description: "Claim a card lease with optimistic version check (409-equivalent on conflict).",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        card_id: { type: "string" },
        version: { type: "integer", minimum: 1 },
        ttl_seconds: { type: "integer", minimum: 30, maximum: 86_400 },
      },
      required: ["card_id"],
      additionalProperties: false,
    },
  },
  {
    name: "dispatch_card",
    title: "Dispatch Card",
    description: "Dispatch a card into sandbox_runs and transition the card to running.",
    annotations: DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        card_id: { type: "string" },
        tier: { type: "string", enum: ["lite", "standard", "heavy"] },
        agent: { type: "string" },
        repo: { type: "string" },
        branch: { type: "string" },
        prompt: { type: "string" },
        max_duration_sec: { type: "integer", minimum: 60, maximum: 1800 },
      },
      required: ["card_id"],
      additionalProperties: false,
    },
  },
  {
    name: "list_runs",
    title: "List Runs",
    description: "List agent/sandbox runs with optional card_id or status filter.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        card_id: { type: "string" },
        status: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 200 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_ops_events",
    title: "List Ops Events",
    description: "List recent ops events with optional filtering.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        after_seq: { type: "integer", minimum: 0 },
        limit: { type: "integer", minimum: 1, maximum: 200 },
        unresolved: { type: "boolean" },
        repo: { type: "string" },
        kind: { type: "string" },
        severity: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "report_ops_event",
    title: "Report Ops Event",
    description: "Record an ops event on the live board.",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string" },
        title: { type: "string" },
        detail: { type: "string" },
        repo: { type: "string" },
        link: { type: "string" },
        resolves: { type: "string" },
        level: { type: "string" },
      },
      required: ["kind", "title"],
      additionalProperties: false,
    },
  },
  {
    name: "post_message",
    title: "Post Agent Message",
    description: "Post an unread message to another handle on the BloodBoard agent bus.",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        to_handle: { type: "string" },
        body: { type: "string" },
        thread_id: { type: "string" },
        card_id: { type: "string" },
        command: { type: "string" },
        from_handle: { type: "string" },
      },
      required: ["to_handle", "body"],
      additionalProperties: false,
    },
  },
  {
    name: "read_messages",
    title: "Read Agent Messages",
    description: "Read messages from the BloodBoard two-way agent bus scoped to your workspace.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        to_handle: { type: "string" },
        from_handle: { type: "string" },
        thread_id: { type: "string" },
        card_id: { type: "string" },
        unread_only: { type: "boolean" },
        since_seq: { type: "integer", minimum: 0 },
        limit: { type: "integer", minimum: 1, maximum: 100 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "ack_messages",
    title: "Acknowledge Messages",
    description: "Mark messages as done by message_ids or thread_id (optionally filtered by to_handle).",
    annotations: WRITE_IDEMPOTENT_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        message_ids: { type: "array", items: { type: "string" }, maxItems: 100 },
        thread_id: { type: "string" },
        to_handle: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "ask_supervisor",
    title: "Ask Supervisor",
    description: "Send a message to @supervisor on the BloodBoard bus and optionally wait for a reply.",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string" },
        from_handle: { type: "string" },
        thread_id: { type: "string" },
        card_id: { type: "string" },
        wait_seconds: { type: "integer", minimum: 0, maximum: 20 },
      },
      required: ["message"],
      additionalProperties: false,
    },
  },
  {
    name: "ask_agent",
    title: "Ask Another Agent",
    description: "Send a message to another agent handle on the BloodBoard bus and optionally wait for a reply.",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        to_handle: { type: "string" },
        message: { type: "string" },
        from_handle: { type: "string" },
        thread_id: { type: "string" },
        card_id: { type: "string" },
        wait_seconds: { type: "integer", minimum: 0, maximum: 20 },
      },
      required: ["to_handle", "message"],
      additionalProperties: false,
    },
  },
  {
    name: "submit_result",
    title: "Submit Work Result",
    description: "Submit a result summary for a leased card or an agent run.",
    annotations: WRITE_NON_DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        card_id: { type: "string" },
        run_id: { type: "string" },
        summary: { type: "string" },
        status: { type: "string" },
        version: { type: "integer", minimum: 1 },
        diff_excerpt: { type: "string" },
        exit_code: { type: "integer" },
        error: { type: "string" },
      },
      required: ["summary"],
      additionalProperties: false,
    },
  },
  {
    name: "stop_run",
    title: "Stop Run",
    description: "Stop an active run immediately and release its card lease.",
    annotations: DESTRUCTIVE_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        run_id: { type: "string" },
      },
      required: ["run_id"],
      additionalProperties: false,
    },
  },
  {
    name: "whats_running",
    title: "Check What Is Running",
    description: "Return live cards in flight/review/blocked, active runs, pending approvals, and unread counts.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_factory_summary",
    title: "Get Factory Summary",
    description: "Return the 6-stage delivery factory metrics and control plane counts.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        window_hours: { type: "integer", minimum: 1, maximum: 168 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "search_workspace",
    title: "Search Workspace",
    description: "Search across cards, documents, ops events, standards, messages, and projects in your workspace.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 50 },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
];

const MCP_TOOLS_BY_NAME = new Map<string, ToolDefinition>(MCP_TOOLS.map((tool) => [tool.name, tool]));

async function invokeMcpTool(
  env: Env,
  user: AuthUser,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case "list_documents": {
      const documents = await listDocuments(env, user, {
        category: optionalString(args.category, 80) ?? undefined,
        tag: optionalString(args.tag, 64) ?? undefined,
        projectId: optionalString(args.project_id, 120) ?? undefined,
        limit: args.limit !== undefined ? Number(args.limit) : undefined,
      });
      return { documents };
    }
    case "read_document": {
      const key = optionalString(args.id, 120) ?? optionalString(args.slug, 120);
      if (!key) throw new ApiError(400, "invalid_id", "id or slug is required");
      const document = await readDocument(env, user, key);
      if (!document) throw new ApiError(404, "not_found", "Document not found");
      return { document };
    }
    case "save_document": {
      const saved = await saveDocument(env, user, args);
      return saved;
    }
    case "delete_document": {
      const key = optionalString(args.id, 120) ?? optionalString(args.slug, 120);
      if (!key) throw new ApiError(400, "invalid_id", "id or slug is required");
      const id = await deleteDocument(env, user, key);
      return { id, deleted: true };
    }
    case "search_documents": {
      const query = optionalString(args.query, 200);
      if (!query) throw new ApiError(400, "invalid_query", "query is required");
      const documents = await listDocuments(env, user, {
        q: query,
        limit: args.limit !== undefined ? Number(args.limit) : undefined,
      });
      return { query, documents };
    }
    case "read_standards": {
      const standards = await listStandards(
        env,
        user,
        optionalString(args.query, 200) ?? undefined,
        args.limit,
      );
      return { standards };
    }
    case "list_projects": {
      return { projects: await listProjects(env, user) };
    }
    case "list_company_tasks": {
      return listCompanyTasks(env, user, {
        companyId: optionalString(args.company_id, 120) ?? undefined,
        owner: optionalString(args.owner, 40) ?? undefined,
        stage: optionalString(args.stage, 32) ?? undefined,
        includeDone: args.include_done === true,
        dueWithinDays: args.due_within_days,
        query: optionalString(args.query, 200) ?? undefined,
        limit: args.limit,
      });
    }
    case "create_company_task": {
      return { task: await createCompanyTask(env, user, args) };
    }
    case "update_company_task": {
      const taskId = optionalString(args.task_id, 120);
      if (!taskId) throw new ApiError(400, "invalid_task_id", "task_id is required");
      return { task: await updateCompanyTask(env, user, taskId, args) };
    }
    case "claim_lease": {
      const cardId = optionalString(args.card_id, 120);
      if (!cardId) throw new ApiError(400, "invalid_card_id", "card_id is required");
      const card = await claimCardLease(env, user, cardId, args.version, args.ttl_seconds);
      return { card, version: card.version };
    }
    case "dispatch_card": {
      const run = await createRun(env, user, args, { requireExistingCard: true });
      return { run };
    }
    case "list_runs": {
      const runs = await listRuns(env, user, {
        cardId: optionalString(args.card_id, 120) ?? undefined,
        status: optionalString(args.status, 32) ?? undefined,
        limit: args.limit,
      });
      return { runs };
    }
    case "list_ops_events": {
      const events = await listOpsEvents(env, user, {
        afterSeq: args.after_seq,
        limit: args.limit,
        unresolved: args.unresolved === true,
        repo: optionalString(args.repo, 200) ?? undefined,
        type: optionalString(args.kind, 100) ?? undefined,
        severity: optionalString(args.severity, 32) ?? undefined,
      });
      return { events };
    }
    case "report_ops_event": {
      return reportOpsEvent(env, user, args);
    }
    case "post_message": {
      const message = await postMessage(env, user, args);
      return {
        ok: true,
        id: message.id,
        seq: message.seq,
        thread_id: message.thread_id,
        from_handle: message.from_handle,
        to_handle: message.to_handle,
        status: message.status,
        created_at: message.created_at,
      };
    }
    case "read_messages": {
      return listMessages(env, user, {
        toHandle: optionalString(args.to_handle, 80) ?? undefined,
        fromHandle: optionalString(args.from_handle, 80) ?? undefined,
        threadId: optionalString(args.thread_id, 200) ?? undefined,
        cardId: optionalString(args.card_id, 200) ?? undefined,
        unreadOnly: args.unread_only === true,
        sinceSeq: args.since_seq,
        limit: args.limit,
      });
    }
    case "ack_messages": {
      const messageIds = Array.isArray(args.message_ids)
        ? args.message_ids.filter((item): item is string => typeof item === "string")
        : undefined;
      return ackMessages(env, user, {
        messageIds,
        threadId: optionalString(args.thread_id, 200) ?? undefined,
        toHandle: optionalString(args.to_handle, 80) ?? undefined,
      });
    }
    case "ask_supervisor": {
      return askAgentOrSupervisor(env, user, args, "@supervisor");
    }
    case "ask_agent": {
      return askAgentOrSupervisor(env, user, args);
    }
    case "submit_result": {
      const summary = optionalString(args.summary, 16_000);
      if (!summary) throw new ApiError(400, "invalid_summary", "summary is required");
      const runId = optionalString(args.run_id, 120);
      if (runId) {
        return { run: await submitRunResult(env, user, runId, args) };
      }
      const cardId = optionalString(args.card_id, 120);
      if (!cardId) throw new ApiError(400, "invalid_input", "card_id or run_id is required");
      return submitCardResult(env, user, cardId, summary, args.status, args.version);
    }
    case "stop_run": {
      const runId = optionalString(args.run_id, 120);
      if (!runId) throw new ApiError(400, "invalid_run_id", "run_id is required");
      return { run: await stopRun(env, user, runId) };
    }
    case "whats_running": {
      return whatsRunning(env, user);
    }
    case "get_factory_summary": {
      return { summary: await computeSummary(env, user, args.window_hours) };
    }
    case "search_workspace": {
      return searchWorkspace(env, user, args.query, args.limit);
    }
    default:
      throw new ApiError(400, "unknown_tool", `Unknown tool: ${name || "(missing)"}`);
  }
}

function rpcOk(id: unknown, result: unknown): RpcResultEnvelope {
  return { response: { jsonrpc: "2.0", id, result }, httpStatus: 200 };
}

function rpcErr(id: unknown, code: number, message: string, data?: unknown, httpStatus = 200): RpcResultEnvelope {
  const error: { code: number; message: string; data?: unknown } = { code, message };
  if (data !== undefined) error.data = data;
  return { response: { jsonrpc: "2.0", id, error }, httpStatus };
}

async function dispatchRpc(req: RpcRequest, env: Env, user: AuthUser): Promise<RpcResultEnvelope> {
  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return rpcErr(null, -32600, "Invalid Request", undefined, 400);
  }
  const hasId = Object.prototype.hasOwnProperty.call(req, "id") && req.id !== undefined;
  if (!hasId) {
    return { response: null, httpStatus: 202 };
  }
  const id = req.id;

  if (req.method === "initialize") {
    return rpcOk(id, {
      protocolVersion: "2025-06-18",
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
      },
      serverInfo: { name: "bloodboard", version: "0.2.0" },
      instructions:
        "BloodBoard by SnxwFairies MCP Control Plane. Use whats_running, search_workspace, and read_messages to inspect live state. Message @supervisor via ask_supervisor or post_message, and fetch replies with read_messages.",
    });
  }
  if (req.method === "ping") return rpcOk(id, {});
  if (req.method === "tools/list") return rpcOk(id, { tools: MCP_TOOLS });
  if (req.method === "resources/list") {
    return rpcOk(id, {
      resources: [
        {
          uri: "snxw://standards",
          name: "Team standards",
          description: "Active standards for this workspace, as JSON.",
          mimeType: "application/json",
        },
      ],
    });
  }
  if (req.method === "resources/read") {
    const params = isRecord(req.params) ? req.params : {};
    const uri = asString(params.uri);
    if (uri !== "snxw://standards") {
      return rpcErr(id, -32602, `Unknown resource: ${uri || "(missing)"}`, { status: 404 });
    }
    const standards = await listStandards(env, user);
    return rpcOk(id, {
      contents: [{ uri, mimeType: "application/json", text: JSON.stringify({ standards }) }],
    });
  }

  if (req.method === "tools/call") {
    const params = isRecord(req.params) ? req.params : {};
    const name = asString(params.name);
    const args = isRecord(params.arguments) ? params.arguments : {};
    const toolDef = MCP_TOOLS_BY_NAME.get(name);
    if (user.mcpScopes && toolDef && !toolDef.annotations.readOnlyHint && !user.mcpScopes.includes("mcp:write")) {
      return rpcErr(
        id,
        -32003,
        "Insufficient scope: mcp:write required",
        { status: 403, required_scope: "mcp:write" },
        403,
      );
    }
    try {
      const result = await invokeMcpTool(env, user, name, args);
      return rpcOk(id, {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result,
        isError: false,
      });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const rpcCode =
          err.code === "unknown_tool" || err.status === 400
            ? -32602
            : err.status === 404
              ? -32004
              : err.status === 409
                ? -32009
                : -32000;
        return rpcErr(id, rpcCode, err.message, { status: err.status, code: err.code, ...(err.extra ?? {}) });
      }
      console.error("bloodboard mcp tool failed", name, err);
      return rpcErr(id, -32603, "Internal error");
    }
  }

  return rpcErr(id, -32601, `Method not found: ${req.method}`);
}

export async function handleMcpRequest(request: Request, env: Env, user: AuthUser): Promise<Response> {
  if (request.method.toUpperCase() !== "POST") {
    return jsonResponse({ error: "Method not allowed: POST only" }, 405);
  }

  let parsed: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
      return jsonResponse(
        { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request body too large" } },
        413,
      );
    }
    parsed = JSON.parse(text);
  } catch {
    return jsonResponse(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
      400,
    );
  }

  const isBatch = Array.isArray(parsed);
  const requests = isBatch ? (parsed as unknown[]) : [parsed];
  if (requests.length === 0) {
    return jsonResponse(
      { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } },
      400,
    );
  }
  if (requests.length > 10) {
    return jsonResponse(
      { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Batch too large" } },
      413,
    );
  }

  const responses: unknown[] = [];
  let singleStatus = 200;
  for (const item of requests) {
    if (!isRecord(item)) {
      responses.push({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } });
      continue;
    }
    const dispatched = await dispatchRpc(item as RpcRequest, env, user);
    if (dispatched.response !== null) responses.push(dispatched.response);
    if (!isBatch) singleStatus = dispatched.httpStatus;
  }

  if (responses.length === 0) return new Response(null, { status: 202 });
  return jsonResponse(isBatch ? responses : responses[0], isBatch ? 200 : singleStatus);
}
