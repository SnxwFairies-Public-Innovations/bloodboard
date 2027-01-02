import type { AuthUser } from './auth';
import { renderCookieConsentBundle } from './legal';
import { EXTRA_VIEWS_SCRIPT, EXTRA_VIEWS_STYLES } from './ui-views';

export interface RenderAppOptions {
  providers: { github: boolean; google: boolean; vercel: boolean };
  user: AuthUser | null;
}

const FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230B0F17'/%3E%3Crect x='1' y='1' width='30' height='30' rx='7' fill='none' stroke='%231F2937'/%3E%3Cpath d='M16 5C16 5 8.5 13.4 8.5 18.8C8.5 22.9 11.9 26.2 16 26.2C20.1 26.2 23.5 22.9 23.5 18.8C23.5 13.4 16 5 16 5Z' fill='%23EF4444'/%3E%3Cpath d='M11.5 16.5H20.5M10.5 20.5H21.5M14 12.5V25M18 12.5V25' stroke='%230B0F17' stroke-width='1.1' stroke-opacity='0.55'/%3E%3C/svg%3E";

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const STYLES = `
:root {
  --bg: #0B0F17;
  --bg-subtle: #0D131E;
  --surface: #111827;
  --surface-elev: #151E2E;
  --surface-hover: #1A2438;
  --surface-active: #1E293B;
  --border: #1F2937;
  --border-subtle: rgba(148, 163, 184, 0.12);
  --border-hover: #334155;
  --border-strong: #475569;
  --text: #F9FAFB;
  --text-2: #CBD5E1;
  --muted: #94A3B8;
  --dim: #64748B;
  --accent: #EF4444;
  --accent-hover: #F87171;
  --accent-soft: rgba(239, 68, 68, 0.12);
  --accent-line: rgba(239, 68, 68, 0.36);
  --emerald: #10B981;
  --emerald-soft: rgba(16, 185, 129, 0.12);
  --emerald-line: rgba(16, 185, 129, 0.32);
  --amber: #F59E0B;
  --amber-soft: rgba(245, 158, 11, 0.12);
  --amber-line: rgba(245, 158, 11, 0.36);
  --sky: #38BDF8;
  --sky-soft: rgba(56, 189, 248, 0.12);
  --sky-line: rgba(56, 189, 248, 0.32);
  --violet: #A78BFA;
  --violet-soft: rgba(167, 139, 250, 0.12);
  --violet-line: rgba(167, 139, 250, 0.32);
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --sidebar-w: 260px;
  --radius: 10px;
  --radius-sm: 7px;
  --radius-xs: 5px;
  --shadow-lg: 0 24px 64px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.04);
  --shadow-sm: 0 2px 10px rgba(0, 0, 0, 0.3);
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  height: 100%;
  background: var(--bg);
  color: var(--text);
  color-scheme: dark;
  font-family: var(--sans);
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
a { color: inherit; text-decoration: none; }
button, input, select, textarea {
  font-family: inherit;
  font-size: 13px;
  color: inherit;
  background: none;
  border: none;
}
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: 0.5; }
:focus-visible { outline: 2px solid rgba(239, 68, 68, 0.65); outline-offset: 2px; }
::selection { background: rgba(239, 68, 68, 0.28); color: #fff; }
.hidden { display: none !important; }
.mono { font-family: var(--mono); }
.tabular { font-variant-numeric: tabular-nums; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Scrollbars */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #1E293B; border-radius: 99px; border: 2px solid transparent; background-clip: content-box; }
::-webkit-scrollbar-thumb:hover { background: #334155; background-clip: content-box; }

/* Shared Brand Mark */
.brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: linear-gradient(145deg, #1E1116 0%, #111827 100%);
  border: 1px solid rgba(239, 68, 68, 0.42);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 0 0 3px rgba(239, 68, 68, 0.07);
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
}
.brand-mark.lg {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 0 0 5px rgba(239, 68, 68, 0.08), 0 12px 32px rgba(239, 68, 68, 0.16);
}

/* ---------- LOGIN VIEW ---------- */
.login-shell {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background-color: var(--bg);
  background-image:
    radial-gradient(ellipse 65% 45% at 50% -10%, rgba(239, 68, 68, 0.14), transparent 68%),
    radial-gradient(ellipse 40% 35% at 85% 95%, rgba(56, 189, 248, 0.06), transparent 65%),
    linear-gradient(rgba(31, 41, 55, 0.3) 1px, transparent 1px),
    linear-gradient(90deg, rgba(31, 41, 55, 0.3) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 44px 44px, 44px 44px;
}
.login-card {
  width: 100%;
  max-width: 416px;
  background: rgba(13, 19, 30, 0.92);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 32px 28px 26px;
  box-shadow: var(--shadow-lg);
}
.login-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 26px;
}
.login-wordmark {
  margin-top: 14px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.035em;
  color: var(--text);
}
.login-subtitle {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--muted);
  letter-spacing: -0.01em;
}
.login-runtime-pill {
  margin-top: 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: rgba(17, 24, 39, 0.75);
  color: var(--text-2);
  font-size: 11px;
  font-family: var(--mono);
}
.login-alert {
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-line);
  background: var(--accent-soft);
  color: #FCA5A5;
  font-size: 12px;
  line-height: 1.45;
}
.oauth-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.oauth-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hover);
  background: var(--surface);
  color: var(--text);
  font-weight: 500;
  font-size: 13.5px;
  transition: border-color 140ms ease, background 140ms ease, transform 100ms ease;
}
.oauth-btn:hover:not(.disabled) {
  background: var(--surface-elev);
  border-color: var(--border-strong);
}
.oauth-btn:active:not(.disabled) { transform: translateY(1px); }
.oauth-btn.primary {
  background: #F9FAFB;
  color: #0B0F17;
  border-color: #F9FAFB;
  font-weight: 600;
}
.oauth-btn.primary:hover:not(.disabled) { background: #E5E7EB; border-color: #E5E7EB; }
.oauth-btn.disabled {
  opacity: 0.62;
  cursor: not-allowed;
  background: rgba(17, 24, 39, 0.5);
  border-color: var(--border);
  color: var(--muted);
}
.oauth-btn-left { display: inline-flex; align-items: center; gap: 10px; }
.unconf-badge {
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--border-hover);
  background: rgba(30, 41, 59, 0.7);
  color: var(--muted);
}
.login-divider {
  height: 1px;
  background: var(--border);
  margin: 20px 0 14px;
}
.token-details {
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  transition: background 140ms ease, border-color 140ms ease;
}
.token-details[open] {
  border-color: var(--border);
  background: rgba(11, 15, 23, 0.65);
  padding: 10px 12px 12px;
}
.token-details summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted);
  padding: 4px 0;
  user-select: none;
}
.token-details summary::-webkit-details-marker { display: none; }
.token-details summary:hover { color: var(--text-2); }
.token-form {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.token-hint {
  font-size: 11px;
  color: var(--dim);
  line-height: 1.4;
}
.login-footer {
  margin-top: 18px;
  text-align: center;
  font-size: 11px;
  color: var(--dim);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px 10px;
}
.login-footer a, .sidebar-legal a {
  color: var(--muted);
  text-decoration: none;
}
.login-footer a:hover, .sidebar-legal a:hover {
  color: var(--text);
  text-decoration: underline;
}
.cookie-link-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  font-size: 11px;
  color: var(--muted);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.cookie-link-btn:hover { color: var(--text); }
.sidebar-legal {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 4px 2px 0;
  font-size: 10.5px;
  color: var(--dim);
}
.login-footer-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--dim); }

/* ---------- FORM CONTROLS ---------- */
.input, .select, .textarea {
  width: 100%;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 8px 11px;
  color: var(--text);
  font-size: 13px;
  transition: border-color 120ms ease, box-shadow 120ms ease;
}
.input::placeholder, .textarea::placeholder { color: var(--dim); }
.input:hover, .select:hover, .textarea:hover { border-color: var(--border-hover); }
.input:focus, .select:focus, .textarea:focus {
  outline: none;
  border-color: var(--accent-line);
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.14);
}
.select {
  appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
  background-position: calc(100% - 14px) center, calc(100% - 9px) center;
  background-size: 5px 5px, 5px 5px;
  background-repeat: no-repeat;
  padding-right: 28px;
  cursor: pointer;
}
.select-sm { padding: 4px 24px 4px 8px; font-size: 11.5px; border-radius: var(--radius-xs); width: auto; }
.input-sm { padding: 6px 10px; font-size: 12px; }
.textarea { resize: vertical; min-height: 92px; line-height: 1.5; }
.field-label { display: block; font-size: 11.5px; font-weight: 500; color: var(--muted); margin-bottom: 5px; }
.field-group { display: flex; flex-direction: column; gap: 0; }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

/* ---------- BUTTONS ---------- */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease, transform 80ms ease;
}
.btn:hover:not(:disabled) { background: var(--surface-elev); border-color: var(--border-hover); color: var(--text); }
.btn:active:not(:disabled) { transform: translateY(1px); }
.btn-sm { padding: 5px 9px; font-size: 11.5px; border-radius: var(--radius-xs); }
.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
  font-weight: 600;
}
.btn-primary:hover:not(:disabled) { background: #DC2626; border-color: #DC2626; color: #fff; }
.btn-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--muted);
}
.btn-ghost:hover:not(:disabled) { background: rgba(255, 255, 255, 0.05); color: var(--text); border-color: transparent; }
.btn-emerald {
  background: var(--emerald-soft);
  border-color: var(--emerald-line);
  color: #6EE7B7;
}
.btn-emerald:hover:not(:disabled) { background: rgba(16, 185, 129, 0.22); color: #A7F3D0; }
.btn-danger {
  background: var(--accent-soft);
  border-color: var(--accent-line);
  color: #FCA5A5;
}
.btn-danger:hover:not(:disabled) { background: rgba(239, 68, 68, 0.22); color: #FECACA; }
.btn-icon { width: 32px; height: 32px; padding: 0; }

/* ---------- BADGES & PILLS ---------- */
.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: rgba(30, 41, 59, 0.45);
  color: var(--muted);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}
.pill-emerald { background: var(--emerald-soft); border-color: var(--emerald-line); color: #6EE7B7; }
.pill-amber { background: var(--amber-soft); border-color: var(--amber-line); color: #FCD34D; }
.pill-red { background: var(--accent-soft); border-color: var(--accent-line); color: #FCA5A5; }
.pill-sky { background: var(--sky-soft); border-color: var(--sky-line); color: #7DD3FC; }
.pill-violet { background: var(--violet-soft); border-color: var(--violet-line); color: #C4B5FD; }

.dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
.dot-emerald { background: var(--emerald); box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16); }
.dot-amber { background: var(--amber); }
.dot-red { background: var(--accent); }
.dot-sky { background: var(--sky); }
.dot-muted { background: var(--dim); }
@keyframes pulseDot {
  0%, 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.45); }
  50% { box-shadow: 0 0 0 5px rgba(16, 185, 129, 0); }
}
.dot-pulse { animation: pulseDot 2s ease-in-out infinite; }

/* ---------- WORKSPACE SHELL (T3-CODE LAYOUT) ---------- */
.app-shell {
  display: flex;
  height: 100vh;
  width: 100%;
  overflow: hidden;
  background: var(--bg);
}

.sidebar {
  width: var(--sidebar-w);
  flex-shrink: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-subtle);
  border-right: 1px solid var(--border);
  z-index: 50;
  transition: transform 180ms ease;
}
.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 14px 12px;
  border-bottom: 1px solid var(--border-subtle);
}
.sidebar-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.sidebar-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  min-width: 0;
}
.sidebar-brand-name {
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--text);
}
.sidebar-conn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  color: var(--muted);
  margin-top: 2px;
}
.sidebar-close-btn { display: none; }

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 10px 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nav-section-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dim);
  padding: 10px 10px 4px;
}
.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7.5px 10px;
  border-radius: var(--radius-sm);
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  transition: background 110ms ease, color 110ms ease;
  text-align: left;
}
.nav-item:hover { background: rgba(255, 255, 255, 0.045); color: var(--text); }
.nav-item.active {
  background: var(--surface-active);
  color: var(--text);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}
.nav-item.active svg { color: var(--accent); }
.nav-item-left { display: inline-flex; align-items: center; gap: 9px; min-width: 0; }
.nav-item-left svg { flex-shrink: 0; color: var(--dim); transition: color 110ms ease; }
.nav-item:hover svg { color: var(--text-2); }
.nav-badge {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  display: inline-grid;
  place-items: center;
  font-variant-numeric: tabular-nums;
  background: rgba(148, 163, 184, 0.14);
  color: var(--text-2);
}
.nav-badge.warn { background: var(--accent); color: #fff; }

.sidebar-footer {
  border-top: 1px solid var(--border-subtle);
  padding: 10px 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.user-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: var(--radius-sm);
  background: rgba(17, 24, 39, 0.65);
  border: 1px solid var(--border-subtle);
}
.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
  background: linear-gradient(135deg, #27151A, #1E293B);
  border: 1px solid var(--accent-line);
  display: grid;
  place-items: center;
  font-size: 11.5px;
  font-weight: 700;
  color: #FCA5A5;
}
.user-meta { min-width: 0; flex: 1; }
.user-name { font-size: 12.5px; font-weight: 600; color: var(--text); line-height: 1.25; }
.user-sub { font-size: 10.5px; color: var(--dim); line-height: 1.25; margin-top: 1px; }
.user-actions { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 0 2px; }
.provider-pill {
  font-size: 10.5px;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-2);
  font-family: var(--mono);
}
.workspace-pill-wrap {
  padding: 8px 10px 4px;
}
.workspace-pill {
  width: 100%;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 9px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: rgba(17, 24, 39, 0.72);
  color: var(--text-2);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.workspace-pill.owner {
  border-color: var(--accent-line);
  background: rgba(239, 68, 68, 0.08);
  color: #FECACA;
}
.workspace-pill.isolated {
  border-color: var(--sky-line);
  background: rgba(56, 189, 248, 0.08);
  color: #BAE6FD;
}

/* Command Palette & Topbar Triggers */
.cmd-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 29px;
  padding: 0 9px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--muted);
  font-size: 12px;
  transition: border-color 120ms ease, color 120ms ease, background 120ms ease;
}
.cmd-trigger:hover {
  border-color: var(--border-hover);
  color: var(--text);
  background: var(--surface);
}
.cmd-trigger-kbd {
  font-family: var(--mono);
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--border-hover);
  background: var(--surface);
  color: var(--dim);
}
.cmdk-backdrop {
  position: fixed;
  inset: 0;
  z-index: 115;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 11vh 16px 16px;
}
.cmdk-card {
  width: 100%;
  max-width: 580px;
  background: rgba(15, 22, 34, 0.98);
  border: 1px solid var(--border-hover);
  border-radius: 14px;
  box-shadow: var(--shadow-lg), 0 0 0 1px rgba(239, 68, 68, 0.14);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 76vh;
}
.cmdk-input-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 15px;
  border-bottom: 1px solid var(--border);
  color: var(--muted);
}
.cmdk-input {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  color: var(--text);
  background: transparent;
  border: none;
  outline: none;
}
.cmdk-input::placeholder { color: var(--dim); }
.cmdk-list {
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 52vh;
}
.cmdk-group-label {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--dim);
  padding: 8px 10px 4px;
}
.cmdk-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  text-align: left;
  color: var(--text-2);
  font-size: 12.5px;
  border: 1px solid transparent;
  transition: background 80ms ease, border-color 80ms ease, color 80ms ease;
}
.cmdk-item:hover,
.cmdk-item.active {
  background: var(--surface-active);
  border-color: var(--border-hover);
  color: var(--text);
}
.cmdk-item.active .cmdk-item-icon { color: var(--accent); }
.cmdk-item-left { display: inline-flex; align-items: center; gap: 9px; min-width: 0; flex: 1; }
.cmdk-item-icon { display: inline-flex; color: var(--dim); flex-shrink: 0; }
.cmdk-item-title { font-weight: 500; }
.cmdk-item-sub { font-size: 11px; color: var(--dim); white-space: nowrap; flex-shrink: 0; }
.cmdk-empty {
  padding: 28px 16px;
  text-align: center;
  color: var(--dim);
  font-size: 12.5px;
}
.cmdk-foot {
  padding: 8px 14px;
  border-top: 1px solid var(--border);
  background: var(--bg-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 11px;
  color: var(--dim);
  flex-wrap: wrap;
}
.capture-kinds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.capture-kind-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--muted);
  text-align: left;
  transition: border-color 110ms ease, background 110ms ease, color 110ms ease;
}
.capture-kind-btn:hover { border-color: var(--border-hover); color: var(--text-2); }
.capture-kind-btn.active {
  border-color: var(--accent-line);
  background: var(--accent-soft);
  color: var(--text);
}
.capture-kind-title { font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; }
.capture-kind-sub { font-size: 10.5px; color: var(--dim); }

.sidebar-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(2px);
  z-index: 45;
}

/* ---------- MAIN PANE ---------- */
.main-pane {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.pane-topbar {
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 18px;
  border-bottom: 1px solid var(--border);
  background: rgba(11, 15, 23, 0.88);
  backdrop-filter: blur(10px);
}
.pane-topbar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.menu-btn { display: none; }
.pane-title {
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text);
}
.pane-subtitle {
  font-size: 11.5px;
  color: var(--dim);
  white-space: nowrap;
}
.pane-topbar-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

.pane-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px;
}
.pane-body.flush { padding: 0; overflow: hidden; display: flex; flex-direction: column; }

/* ---------- CARDS & GRIDS ---------- */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px;
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}
.card-title { font-size: 13px; font-weight: 600; color: var(--text); letter-spacing: -0.01em; }
.card-meta { font-size: 11.5px; color: var(--dim); }

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px 16px;
  text-align: left;
  transition: border-color 120ms ease, background 120ms ease;
}
.kpi-card:hover { border-color: var(--border-hover); background: var(--surface-elev); }
.kpi-label { font-size: 11.5px; color: var(--muted); display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.kpi-value { margin-top: 8px; font-size: 26px; font-weight: 700; letter-spacing: -0.03em; color: var(--text); font-variant-numeric: tabular-nums; line-height: 1.1; }
.kpi-sub { margin-top: 4px; font-size: 11px; color: var(--dim); }

.overview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

/* ---------- FILTER TOOLBAR ---------- */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}
.toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.seg-pills {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 3px;
  padding: 3px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  border: 1px solid var(--border);
}
.seg-pill {
  padding: 4px 10px;
  border-radius: 5px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--muted);
  transition: background 110ms ease, color 110ms ease;
}
.seg-pill:hover { color: var(--text); }
.seg-pill.active { background: var(--surface-active); color: var(--text); }

/* ---------- EMPTY STATES ---------- */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 44px 20px;
  border: 1px dashed var(--border-hover);
  border-radius: var(--radius);
  background: rgba(13, 19, 30, 0.5);
  color: var(--muted);
}
.empty-state.compact { padding: 24px 16px; }
.empty-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  color: var(--dim);
  margin-bottom: 12px;
}
.empty-title { font-size: 13.5px; font-weight: 600; color: var(--text-2); margin-bottom: 4px; }
.empty-desc { font-size: 12px; color: var(--dim); max-width: 360px; margin-bottom: 14px; }

/* ---------- SHARED BRAIN SPLIT PANE ---------- */
.brain-split {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  flex: 1;
  min-height: 0;
  height: 100%;
}
.brain-list-pane {
  border-right: 1px solid var(--border);
  background: var(--bg-subtle);
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.brain-list-head {
  padding: 12px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.brain-list-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.doc-item {
  width: 100%;
  text-align: left;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  transition: background 110ms ease, border-color 110ms ease;
}
.doc-item:hover { background: rgba(255, 255, 255, 0.035); }
.doc-item.active { background: var(--surface-active); border-color: var(--border-hover); }
.doc-item-title { font-size: 12.5px; font-weight: 600; color: var(--text); }
.doc-item-meta { margin-top: 3px; font-size: 11px; color: var(--dim); display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.doc-item-tags { margin-top: 5px; display: flex; flex-wrap: wrap; gap: 4px; }
.tag-chip {
  font-size: 10px;
  font-family: var(--mono);
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(148, 163, 184, 0.09);
  color: var(--muted);
  border: 1px solid var(--border-subtle);
}

.brain-editor-pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  background: var(--bg);
}
.editor-header {
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  background: var(--surface);
}
.editor-title-input {
  flex: 1;
  min-width: 180px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  background: transparent;
  border: none;
  padding: 4px 0;
}
.editor-title-input:focus { outline: none; }
.editor-meta-bar {
  padding: 7px 16px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  background: var(--bg-subtle);
  font-size: 11.5px;
  color: var(--dim);
}
.editor-workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
}
.editor-workspace.mode-edit { grid-template-columns: 1fr; }
.editor-workspace.mode-preview { grid-template-columns: 1fr; }
.editor-textarea {
  width: 100%;
  height: 100%;
  resize: none;
  border: none;
  border-right: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font-family: var(--mono);
  font-size: 12.5px;
  line-height: 1.65;
  padding: 18px 20px;
  outline: none;
}
.editor-workspace.mode-edit .editor-textarea { border-right: none; }
.editor-preview {
  height: 100%;
  overflow-y: auto;
  padding: 18px 24px;
  background: #0D121C;
}

/* Safe Markdown Preview */
.md { color: var(--text-2); font-size: 13.5px; line-height: 1.65; }
.md h1 { font-size: 20px; font-weight: 700; color: var(--text); margin: 0 0 12px; letter-spacing: -0.025em; border-bottom: 1px solid var(--border); padding-bottom: 6px; }
.md h2 { font-size: 16px; font-weight: 600; color: var(--text); margin: 18px 0 8px; letter-spacing: -0.02em; }
.md h3 { font-size: 14px; font-weight: 600; color: var(--text); margin: 14px 0 6px; }
.md p { margin: 0 0 10px; }
.md ul, .md ol { margin: 0 0 12px 20px; }
.md li { margin-bottom: 4px; }
.md blockquote { border-left: 3px solid var(--accent); padding: 4px 12px; margin: 10px 0; color: var(--muted); background: rgba(239, 68, 68, 0.05); border-radius: 0 6px 6px 0; }
.md code { font-family: var(--mono); font-size: 12px; background: rgba(30, 41, 59, 0.75); border: 1px solid var(--border); padding: 1px 5px; border-radius: 4px; color: #F9FAFB; }
.md pre { background: #070A10; border: 1px solid var(--border); border-radius: 8px; padding: 12px 14px; overflow-x: auto; margin: 10px 0 14px; }
.md pre code { background: none; border: none; padding: 0; font-size: 12px; color: #E2E8F0; }
.md a { color: #FCA5A5; text-decoration: underline; text-underline-offset: 2px; }
.md hr { border: none; border-top: 1px solid var(--border); margin: 16px 0; }

/* ---------- TABLES / LIST ROWS ---------- */
.list-stack { display: flex; flex-direction: column; gap: 8px; }
.row-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 12px 14px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  transition: border-color 120ms ease, background 120ms ease;
}
.row-card:hover { border-color: var(--border-hover); }
.row-main { min-width: 0; flex: 1; }
.row-title-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.row-title { font-size: 13.5px; font-weight: 600; color: var(--text); }
.row-sub { margin-top: 4px; font-size: 12px; color: var(--muted); }
.row-meta { margin-top: 7px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 11px; color: var(--dim); }
.row-actions { display: flex; align-items: center; gap: 7px; flex-shrink: 0; flex-wrap: wrap; justify-content: flex-end; }

.code-block {
  background: #070A10;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px 14px;
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1.55;
  color: #E2E8F0;
  overflow-x: auto;
  white-space: pre;
}

.events-stream {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--surface);
}
.event-row {
  border-bottom: 1px solid var(--border-subtle);
  padding: 10px 14px;
  transition: background 100ms ease;
}
.event-row:last-child { border-bottom: none; }
.event-row:hover { background: var(--surface-elev); }
.event-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.event-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.event-payload {
  margin-top: 8px;
  padding: 8px 10px;
  background: #070A10;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-family: var(--mono);
  font-size: 11.5px;
  color: #CBD5E1;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

/* ---------- MCP GRID ---------- */
.mcp-endpoint-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-line);
  background: rgba(239, 68, 68, 0.06);
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 8px;
}
.tool-card {
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
}
.tool-name { font-family: var(--mono); font-size: 12px; font-weight: 600; color: #FCA5A5; }
.tool-desc { margin-top: 3px; font-size: 11.5px; color: var(--muted); }

/* ---------- MODAL ---------- */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.68);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 100;
}
.modal-card {
  width: 100%;
  max-width: 500px;
  background: var(--surface);
  border: 1px solid var(--border-hover);
  border-radius: 14px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}
.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
}
.modal-title { font-size: 14.5px; font-weight: 600; color: var(--text); }
.modal-body { padding: 16px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; }
.modal-foot {
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  background: var(--bg-subtle);
}

/* ---------- TOASTS ---------- */
.toast-stack {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 120;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 380px;
  pointer-events: none;
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  background: var(--surface-elev);
  border: 1px solid var(--border-hover);
  box-shadow: var(--shadow-lg);
  font-size: 12.5px;
  color: var(--text);
  animation: toastIn 160ms ease-out;
}
.toast.ok { border-color: var(--emerald-line); }
.toast.warn { border-color: var(--amber-line); }
.toast.err { border-color: var(--accent-line); }
@keyframes toastIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ---------- RESPONSIVE ---------- */
@media (max-width: 960px) {
  .overview-grid { grid-template-columns: 1fr; }
  .brain-split { grid-template-columns: 1fr; }
  .brain-list-pane { max-height: 240px; border-right: none; border-bottom: 1px solid var(--border); }
  .editor-workspace { grid-template-columns: 1fr; }
  .editor-textarea { border-right: none; border-bottom: 1px solid var(--border); min-height: 220px; }
}
@media (max-width: 900px) {
  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    transform: translateX(-100%);
    box-shadow: var(--shadow-lg);
  }
  .sidebar.open { transform: translateX(0); }
  .sidebar-backdrop.open { display: block; }
  .sidebar-close-btn { display: inline-flex; }
  .menu-btn { display: inline-flex; }
  .pane-subtitle { display: none; }
  .field-row { grid-template-columns: 1fr; }
  .cmd-trigger-label, .refresh-label { display: none; }
  .capture-kinds { grid-template-columns: 1fr; }
}
`;

const CLIENT_SCRIPT = `
(function () {
  'use strict';

  var BOOT = window.__BB_BOOT__ || { user: null, providers: { github: false, google: false, vercel: false } };
  var TOKEN_STORAGE_KEY = 'bb_api_token';

  var LOGO_SVG_SM = '<svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">'
    + '<path d="M16 4.5C16 4.5 8 13.4 8 19C8 23.4 11.6 27 16 27C20.4 27 24 23.4 24 19C24 13.4 16 4.5 16 4.5Z" fill="#EF4444"/>'
    + '<path d="M11 16.5H21M9.5 21H22.5M14 12.2V26M18 12.2V26" stroke="#0B0F17" stroke-width="1.2" stroke-opacity="0.58"/>'
    + '</svg>';

  var LOGO_SVG_LG = '<svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">'
    + '<path d="M16 4C16 4 7.5 13.2 7.5 19C7.5 23.7 11.3 27.5 16 27.5C20.7 27.5 24.5 23.7 24.5 19C24.5 13.2 16 4 16 4Z" fill="#EF4444"/>'
    + '<path d="M10.5 16.5H21.5M9.2 21.2H22.8M13.8 11.8V26.5M18.2 11.8V26.5" stroke="#0B0F17" stroke-width="1.25" stroke-opacity="0.58"/>'
    + '</svg>';

  var ICONS = {
    github: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55v-2.14c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.97 10.97 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>',
    google: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.45c-.24 1.26-.96 2.33-2.04 3.04l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.02H12z"/><path fill="#4285F4" d="M5.27 14.29l-.74.57-2.63 2.05C3.55 20.19 7.46 22.5 12 22.5c3.04 0 5.59-1.01 7.45-2.74l-3.3-2.56c-.91.61-2.08.98-4.15.98-3.19 0-5.9-2.15-6.87-5.05z"/><path fill="#FBBC05" d="M1.9 7.09A10.48 10.48 0 0 0 .8 12c0 1.78.43 3.46 1.1 4.91l3.37-2.62A6.27 6.27 0 0 1 4.93 12c0-.8.14-1.57.34-2.29z"/><path fill="#34A853" d="M12 5.82c1.66 0 3.15.57 4.32 1.69l3.24-3.24C17.58 2.42 15.04 1.5 12 1.5 7.46 1.5 3.55 3.81 1.9 7.09l3.37 2.62C6.1 6.81 8.81 5.82 12 5.82z"/></svg>',
    vercel: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L24 22H0L12 2Z"/></svg>',
    key: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
    overview: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    inbox: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    board: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="15" rx="1"/></svg>',
    matrix: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h18v18H3z"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
    fleet: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
    standards: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    team: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    cloud: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
    zap: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    brain: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    tasks: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    runs: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    approvals: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
    events: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    mcp: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3h-2a2 2 0 0 0-2 2v2"/><path d="M8 3h2a2 2 0 0 1 2 2"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="14" r="1"/></svg>',
    menu: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    logout: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>'
  };

  var MCP_TOOLS = [
    { name: 'list_documents', desc: 'List Shared Brain documents' },
    { name: 'read_document', desc: 'Read a document by ID or slug' },
    { name: 'save_document', desc: 'Create or update a Shared Brain doc' },
    { name: 'delete_document', desc: 'Delete a Shared Brain document' },
    { name: 'search_documents', desc: 'Full-text search across docs' },
    { name: 'read_standards', desc: 'Read active company standards' },
    { name: 'list_projects', desc: 'List registered projects' },
    { name: 'list_company_tasks', desc: 'Query tasks by project/stage' },
    { name: 'create_company_task', desc: 'Create a new company task' },
    { name: 'update_company_task', desc: 'Update task stage, owner, or notes' },
    { name: 'claim_lease', desc: 'Atomically lease a task for an agent' },
    { name: 'dispatch_card', desc: 'Dispatch work card to an agent' },
    { name: 'list_runs', desc: 'List sandbox/agent execution runs' },
    { name: 'submit_result', desc: 'Submit run summary & exit status' },
    { name: 'stop_run', desc: 'Stop an active queued/running run' },
    { name: 'whats_running', desc: 'Snapshot of active runs & leases' },
    { name: 'list_ops_events', desc: 'Stream recent ops events' },
    { name: 'report_ops_event', desc: 'Emit structured ops telemetry event' },
    { name: 'post_message', desc: 'Post inter-agent thread message' },
    { name: 'get_factory_summary', desc: 'Aggregate control plane KPIs' }
  ];

  var PATH_TO_VIEW = {
    '/': 'overview',
    '/overview': 'overview',
    '/review': 'review',
    '/inbox': 'review',
    '/board': 'board',
    '/delivery': 'board',
    '/kanban': 'board',
    '/brain': 'brain',
    '/docs': 'brain',
    '/tasks': 'tasks',
    '/matrix': 'matrix',
    '/ship': 'matrix',
    '/factory': 'matrix',
    '/projects': 'matrix',
    '/runs': 'runs',
    '/approvals': 'approvals',
    '/events': 'events',
    '/fleet': 'fleet',
    '/schedules': 'fleet',
    '/standards': 'standards',
    '/settings': 'settings',
    '/team': 'settings',
    '/keys': 'settings',
    '/api-keys': 'settings',
    '/cloudflare': 'settings',
    '/mcp': 'mcp'
  };

  var VIEW_META = {
    overview: { title: 'Overview', sub: 'Live Cloudflare D1 control plane' },
    review: { title: 'Review Inbox', sub: 'Cards & approval gates needing decision (j/k/a/r)' },
    board: { title: 'Delivery Board', sub: '5-column Kanban for active agent cards' },
    brain: { title: 'Shared Brain', sub: 'Searchable company knowledge & Markdown split preview' },
    tasks: { title: 'Company Tasks', sub: 'Projects, compliance presets, leases & stages' },
    matrix: { title: 'Projects & Ship Matrix', sub: 'Pipeline funnel, repo ship matrix & 24h telemetry' },
    runs: { title: 'Agent Runs', sub: 'Live worker threads & sandbox executions' },
    approvals: { title: 'Approvals Inbox', sub: 'Atomic owner sign-off gates' },
    events: { title: 'Ops Events', sub: 'Live audit & telemetry event stream' },
    fleet: { title: 'Fleet & Schedules', sub: 'Active workers & cron-as-message jobs' },
    standards: { title: 'Standards', sub: 'Workspace engineering rules & conventions' },
    settings: { title: 'Team & API Keys', sub: 'Members, MCP API keys & Cloudflare BYO' },
    mcp: { title: 'MCP Setup', sub: 'Connect agents to https://snxwboard.app/mcp' }
  };

  var INITIAL_PATH = window.location.pathname;
  var INITIAL_SETTINGS_TAB = INITIAL_PATH === '/standards'
    ? 'standards'
    : (INITIAL_PATH === '/cloudflare' ? 'cloudflare' : (INITIAL_PATH === '/keys' || INITIAL_PATH === '/api-keys' ? 'keys' : 'team'));

  var state = {
    user: BOOT.user || null,
    providers: BOOT.providers || { github: false, google: false, vercel: false },
    apiToken: '',
    view: PATH_TO_VIEW[INITIAL_PATH] || 'overview',
    mobileNavOpen: false,
    conn: 'connecting',
    lastSync: null,
    summary: null,
    docs: [],
    standards: [],
    cards: [],
    factory: null,
    fleet: [],
    schedules: [],
    team: [],
    apiKeys: [],
    settingsTab: INITIAL_SETTINGS_TAB,
    docScope: 'docs',
    docQuery: '',
    activeDocId: null,
    docDraft: { id: null, title: '', tags: '', body: '', isNew: false },
    docDirty: false,
    editorMode: 'split',
    confirmDeleteDoc: false,
    projects: [],
    tasks: [],
    taskFilterProject: 'all',
    taskFilterStage: 'all',
    taskQuery: '',
    runs: [],
    runFilterStatus: 'all',
    approvals: [],
    approvalFilter: 'pending',
    events: [],
    eventTypeFilter: 'all',
    eventQuery: '',
    autoRefresh: true,
    expandedRunIds: {},
    expandedEventIds: {},
    mcpSnippetTab: 'claude',
    cmdkOpen: false,
    cmdkQuery: '',
    cmdkIndex: 0,
    captureKind: 'note',
    loading: {},
    modal: null
  };

  try {
    state.apiToken = window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch (e) {
    state.apiToken = '';
  }

  /* ---------- SAFE HELPERS ---------- */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(u) {
    if (!u || typeof u !== 'string') return '';
    var trimmed = u.trim();
    if (/^https?:\\/\\//i.test(trimmed)) return trimmed;
    return '';
  }

  function initials(name, email) {
    var src = (name || email || 'BB').trim();
    var parts = src.split(/[\\s._@-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return src.slice(0, 2).toUpperCase();
  }

  function providerLabel(p) {
    if (p === 'github') return 'GitHub';
    if (p === 'google') return 'Google';
    if (p === 'vercel') return 'Vercel';
    if (p === 'api_key') return 'API Token';
    return p || 'Auth';
  }

  function formatTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts).slice(0, 19);
    var diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff >= 0 && diff < 60) return diff + 's ago';
    if (diff >= 60 && diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff >= 3600 && diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return d.toISOString().replace('T', ' ').slice(0, 16);
  }

  function parseTags(raw) {
    if (Array.isArray(raw)) return raw.map(function (t) { return String(t).trim(); }).filter(Boolean);
    if (typeof raw === 'string') {
      var s = raw.trim();
      if (!s) return [];
      if (s.charAt(0) === '[') {
        try {
          var arr = JSON.parse(s);
          if (Array.isArray(arr)) return arr.map(function (t) { return String(t).trim(); }).filter(Boolean);
        } catch (e) {}
      }
      return s.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    }
    return [];
  }

  function extractList(data, keys) {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      for (var i = 0; i < keys.length; i++) {
        if (Array.isArray(data[keys[i]])) return data[keys[i]];
      }
      if (Array.isArray(data.items)) return data.items;
      if (Array.isArray(data.data)) return data.data;
    }
    return [];
  }

  function prettyJson(v) {
    if (v == null) return '{}';
    if (typeof v === 'string') {
      try { return JSON.stringify(JSON.parse(v), null, 2); } catch (e) { return v; }
    }
    try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); }
  }

  /* ---------- SAFE MARKDOWN ---------- */
  function renderInlineMd(escaped) {
    var out = escaped;
    out = out.replace(/\`([^\`]+)\`/g, '<code>$1</code>');
    out = out.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|\\s)\\*([^*\\s][^*]*)\\*(?=\\s|$|[.,;:!?])/g, '$1<em>$2</em>');
    out = out.replace(/\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s)]+)\\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return out;
  }

  function renderMarkdown(src) {
    var text = String(src || '');
    if (!text.trim()) return '<p style="color:var(--dim)">Empty document. Start typing Markdown on the left.</p>';
    var blocks = text.split(/(\`\`\`[\\s\\S]*?\`\`\`)/g);
    var html = [];
    for (var b = 0; b < blocks.length; b++) {
      var chunk = blocks[b];
      if (!chunk) continue;
      if (chunk.indexOf('\`\`\`') === 0) {
        var inner = chunk.replace(/^\`\`\`[^\\n]*\\n?/, '').replace(/\`\`\`$/, '');
        html.push('<pre><code>' + esc(inner) + '</code></pre>');
        continue;
      }
      var lines = chunk.split('\\n');
      var inUl = false;
      var inOl = false;
      function closeLists() {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (inOl) { html.push('</ol>'); inOl = false; }
      }
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var trimmed = line.trim();
        if (!trimmed) { closeLists(); continue; }
        if (/^---+$/.test(trimmed)) { closeLists(); html.push('<hr>'); continue; }
        if (/^###\\s+/.test(trimmed)) { closeLists(); html.push('<h3>' + renderInlineMd(esc(trimmed.replace(/^###\\s+/, ''))) + '</h3>'); continue; }
        if (/^##\\s+/.test(trimmed)) { closeLists(); html.push('<h2>' + renderInlineMd(esc(trimmed.replace(/^##\\s+/, ''))) + '</h2>'); continue; }
        if (/^#\\s+/.test(trimmed)) { closeLists(); html.push('<h1>' + renderInlineMd(esc(trimmed.replace(/^#\\s+/, ''))) + '</h1>'); continue; }
        if (/^>\\s?/.test(trimmed)) { closeLists(); html.push('<blockquote>' + renderInlineMd(esc(trimmed.replace(/^>\\s?/, ''))) + '</blockquote>'); continue; }
        if (/^[-*]\\s+/.test(trimmed)) {
          if (inOl) { html.push('</ol>'); inOl = false; }
          if (!inUl) { html.push('<ul>'); inUl = true; }
          html.push('<li>' + renderInlineMd(esc(trimmed.replace(/^[-*]\\s+/, ''))) + '</li>');
          continue;
        }
        if (/^\\d+\\.\\s+/.test(trimmed)) {
          if (inUl) { html.push('</ul>'); inUl = false; }
          if (!inOl) { html.push('<ol>'); inOl = true; }
          html.push('<li>' + renderInlineMd(esc(trimmed.replace(/^\\d+\\.\\s+/, ''))) + '</li>');
          continue;
        }
        closeLists();
        html.push('<p>' + renderInlineMd(esc(line)) + '</p>');
      }
      closeLists();
    }
    return html.join('\\n');
  }

  /* ---------- TOASTS ---------- */
  function toast(msg, kind) {
    var stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    var cls = kind === 'ok' ? 'ok' : kind === 'warn' ? 'warn' : kind === 'err' ? 'err' : '';
    var dotCls = kind === 'ok' ? 'dot-emerald' : kind === 'warn' ? 'dot-amber' : kind === 'err' ? 'dot-red' : 'dot-sky';
    el.className = 'toast ' + cls;
    el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    el.innerHTML = '<span class="dot ' + dotCls + '" style="margin-top:5px"></span><div style="flex:1">' + esc(msg) + '</div>';
    stack.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 200);
    }, kind === 'warn' || kind === 'err' ? 4800 : 2800);
  }

  /* ---------- API CLIENT ---------- */
  function apiFetch(path, opts) {
    var options = Object.assign({}, opts || {});
    var headers = Object.assign({ Accept: 'application/json' }, options.headers || {});
    if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    if (state.apiToken) {
      headers['Authorization'] = 'Bearer ' + state.apiToken;
    }
    options.headers = headers;
    options.credentials = 'same-origin';
    return fetch(path, options).then(function (res) {
      return res.text().then(function (raw) {
        var json = null;
        if (raw) {
          try { json = JSON.parse(raw); } catch (e) { json = { raw: raw }; }
        }
        if (res.status === 401 && path !== '/auth/me') {
          state.user = null;
          state.apiToken = '';
          try { window.sessionStorage.removeItem(TOKEN_STORAGE_KEY); } catch (e) {}
          renderRoot();
          toast('Session expired. Please sign in again.', 'warn');
        }
        return { ok: res.ok, status: res.status, data: json };
      });
    });
  }

  function setConn(status) {
    state.conn = status;
    var el = document.getElementById('conn-indicator');
    if (!el) return;
    if (status === 'live') {
      el.innerHTML = '<span class="dot dot-emerald dot-pulse"></span><span>Live · D1</span>';
    } else if (status === 'offline') {
      el.innerHTML = '<span class="dot dot-red"></span><span>Offline</span>';
    } else {
      el.innerHTML = '<span class="dot dot-amber"></span><span>Syncing…</span>';
    }
  }

  function pendingApprovalsCount() {
    var list = state.approvals;
    if (list && list.length > 0) {
      var count = 0;
      for (var i = 0; i < list.length; i++) {
        var s = String(list[i].status || 'pending').toLowerCase();
        if (s === 'pending') count++;
      }
      return count;
    }
    if (state.summary && typeof state.summary.pending_approvals === 'number') return state.summary.pending_approvals;
    if (state.summary && typeof state.summary.approvals_pending === 'number') return state.summary.approvals_pending;
    return 0;
  }

  /* ---------- DATA LOADERS ---------- */
  function loadSummary() {
    return apiFetch('/v1/summary').then(function (res) {
      if (res.ok) {
        state.summary = res.data || {};
        state.lastSync = new Date().toISOString();
        setConn('live');
      } else if (res.status !== 401) {
        setConn('offline');
      }
      return res;
    }).catch(function () { setConn('offline'); });
  }

  function loadDocs(q) {
    var query = typeof q === 'string' ? q : state.docQuery;
    var params = ['limit=200'];
    if (query.trim()) params.push('q=' + encodeURIComponent(query.trim()));
    var url = '/v1/documents?' + params.join('&');
    return apiFetch(url).then(function (res) {
      if (res.ok) state.docs = extractList(res.data, ['documents', 'docs']);
      updateSidebarBadges();
      return res;
    });
  }

  function loadStandards() {
    return apiFetch('/v1/standards').then(function (res) {
      if (res.ok) state.standards = extractList(res.data, ['standards']);
      return res;
    });
  }

  function loadProjects() {
    return apiFetch('/v1/projects').then(function (res) {
      if (res.ok) state.projects = extractList(res.data, ['projects']);
      return res;
    });
  }

  function loadTasks() {
    var params = [];
    if (state.taskFilterProject !== 'all') params.push('project_id=' + encodeURIComponent(state.taskFilterProject));
    if (state.taskFilterStage !== 'all') params.push('status=' + encodeURIComponent(state.taskFilterStage));
    var url = '/v1/tasks' + (params.length ? '?' + params.join('&') : '');
    return apiFetch(url).then(function (res) {
      if (res.ok) state.tasks = extractList(res.data, ['tasks', 'company_tasks', 'cards']);
      return res;
    });
  }

  function loadRuns() {
    var url = '/v1/runs' + (state.runFilterStatus !== 'all' ? '?status=' + encodeURIComponent(state.runFilterStatus) : '');
    return apiFetch(url).then(function (res) {
      if (res.ok) state.runs = extractList(res.data, ['runs', 'sandbox_runs']);
      return res;
    });
  }

  function loadApprovals() {
    return apiFetch('/v1/approvals').then(function (res) {
      if (res.ok) state.approvals = extractList(res.data, ['approvals']);
      updateApprovalBadge();
      return res;
    });
  }

  function loadEvents() {
    var params = [];
    if (state.eventTypeFilter !== 'all') params.push('type=' + encodeURIComponent(state.eventTypeFilter));
    var url = '/v1/ops/events' + (params.length ? '?' + params.join('&') : '');
    return apiFetch(url).then(function (res) {
      if (res.ok) state.events = extractList(res.data, ['events', 'ops_events']);
      return res;
    });
  }

  function refreshAll(silent) {
    if (!state.user) return Promise.resolve();
    if (!silent) setConn('connecting');
    var jobs = [
      loadSummary(),
      loadApprovals(),
      loadDocs(),
      loadStandards(),
      loadProjects(),
      loadTasks(),
      loadRuns(),
      loadEvents()
    ];
    if (typeof loadExtraData === 'function') jobs.push(loadExtraData());
    return Promise.all(jobs).then(function () {
      if (state.user) {
        updateSidebarBadges();
        renderActiveView();
        var syncEl = document.getElementById('last-sync-label');
        if (syncEl && state.lastSync) syncEl.textContent = 'Synced ' + formatTime(state.lastSync);
      }
    });
  }

  function refreshCurrentView() {
    if (!state.user) return Promise.resolve();
    setConn('connecting');
    var jobs = [loadSummary(), loadApprovals()];
    if (state.view === 'brain') { jobs.push(loadDocs(), loadStandards()); }
    else if (state.view === 'review') { jobs.push(loadCards(), loadRuns()); }
    else if (state.view === 'board') { jobs.push(loadCards(), loadProjects()); }
    else if (state.view === 'matrix') { jobs.push(loadFactory(), loadCards(), loadEvents(), loadProjects()); }
    else if (state.view === 'fleet') { jobs.push(loadFleet(), loadSchedules(), loadRuns()); }
    else if (state.view === 'standards' || state.view === 'settings') {
      jobs.push(loadStandards(), loadTeam(), loadApiKeys());
      if (typeof loadCloudflareIntegration === 'function') jobs.push(loadCloudflareIntegration());
    }
    else if (state.view === 'tasks') { jobs.push(loadProjects(), loadTasks()); }
    else if (state.view === 'runs') { jobs.push(loadRuns()); }
    else if (state.view === 'events') { jobs.push(loadEvents()); }
    else if (state.view === 'overview') { jobs.push(loadRuns(), loadEvents(), loadTasks(), loadDocs(), loadCards()); }
    return Promise.all(jobs).then(function () {
      if (state.user) {
        updateSidebarBadges();
        renderActiveView();
        var syncEl = document.getElementById('last-sync-label');
        if (syncEl && state.lastSync) syncEl.textContent = 'Synced ' + formatTime(state.lastSync);
      }
    });
  }

  function updateApprovalBadge() {
    var badge = document.getElementById('nav-approvals-badge');
    if (badge) {
      var n = pendingApprovalsCount();
      badge.textContent = String(n);
      badge.className = 'nav-badge' + (n > 0 ? ' warn' : '');
    }
    if (typeof updateReviewBadge === 'function') updateReviewBadge();
  }

  function updateSidebarBadges() {
    updateApprovalBadge();
    var brainBadge = document.getElementById('nav-brain-badge');
    if (brainBadge) {
      var dCount = state.docs.length || (state.summary && typeof state.summary.documents === 'number' ? state.summary.documents : 0);
      brainBadge.textContent = String(dCount);
      brainBadge.className = 'nav-badge';
    }
  }

  function syncNavHighlight() {
    var items = document.querySelectorAll('.nav-item[data-view]');
    for (var i = 0; i < items.length; i++) {
      var dv = items[i].getAttribute('data-view');
      var active = dv === state.view;
      if (state.view === 'settings' && state.settingsTab === 'standards') {
        active = dv === 'standards';
      } else if (state.view === 'standards') {
        active = dv === 'standards';
      }
      items[i].classList.toggle('active', active);
    }
  }

  /* ---------- NAVIGATION ---------- */
  function navigate(view, push, opts) {
    if (!VIEW_META[view]) view = 'overview';
    if (view === 'standards') {
      state.settingsTab = 'standards';
    } else if (view === 'settings' && opts && opts.settingsTab) {
      state.settingsTab = opts.settingsTab;
    } else if (view === 'settings' && state.settingsTab === 'standards') {
      state.settingsTab = 'team';
    }
    state.view = view;
    state.mobileNavOpen = false;
    if (push !== false) {
      var target = view === 'overview' ? '/' : (view === 'settings' && state.settingsTab === 'cloudflare' ? '/cloudflare' : '/' + view);
      try { window.history.pushState({ view: view, settingsTab: state.settingsTab }, '', target); } catch (e) {}
    }
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
    syncNavHighlight();
    var meta = VIEW_META[view];
    var titleEl = document.getElementById('pane-title');
    var subEl = document.getElementById('pane-subtitle');
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.sub;
    var body = document.getElementById('pane-body');
    if (body) body.classList.toggle('flush', view === 'brain');
    renderActiveView();
    refreshTopbarActions();
  }

  function refreshTopbarActions() {
    var slot = document.getElementById('topbar-primary-action');
    if (!slot) return;
    if (state.view === 'brain') {
      slot.innerHTML = '<button class="btn btn-primary btn-sm" id="tb-new-doc">' + ICONS.plus + '<span>New Doc</span></button>';
      document.getElementById('tb-new-doc').onclick = startNewDocument;
    } else if (state.view === 'board') {
      slot.innerHTML = '<button class="btn btn-primary btn-sm" id="tb-new-card">' + ICONS.plus + '<span>New Card</span></button>';
      document.getElementById('tb-new-card').onclick = function () { if (typeof openNewCardModal === 'function') openNewCardModal('backlog'); };
    } else if (state.view === 'review') {
      slot.innerHTML = '<button class="btn btn-sm" id="tb-new-card-rv">' + ICONS.plus + '<span>New Card</span></button>';
      document.getElementById('tb-new-card-rv').onclick = function () { if (typeof openNewCardModal === 'function') openNewCardModal('review'); };
    } else if (state.view === 'tasks') {
      slot.innerHTML = '<button class="btn btn-sm" id="tb-presets">' + ICONS.standards + '<span>Compliance Presets</span></button>'
        + '<button class="btn btn-primary btn-sm" id="tb-new-task">' + ICONS.plus + '<span>New Task</span></button>';
      slot.style.display = 'inline-flex';
      slot.style.gap = '6px';
      document.getElementById('tb-presets').onclick = function () { if (typeof openCompliancePresetsModal === 'function') openCompliancePresetsModal(state.taskFilterProject !== 'all' ? state.taskFilterProject : undefined); };
      document.getElementById('tb-new-task').onclick = openNewTaskModal;
    } else if (state.view === 'runs' || state.view === 'fleet') {
      slot.innerHTML = '<button class="btn btn-primary btn-sm" id="tb-new-run">' + ICONS.plus + '<span>New Run</span></button>';
      document.getElementById('tb-new-run').onclick = openNewRunModal;
    } else if (state.view === 'events') {
      slot.innerHTML = '<button class="btn btn-primary btn-sm" id="tb-new-event">' + ICONS.plus + '<span>Log Event</span></button>';
      document.getElementById('tb-new-event').onclick = openNewEventModal;
    } else if (state.view === 'settings') {
      slot.innerHTML = '<button class="btn btn-primary btn-sm" id="tb-new-key">' + ICONS.key + '<span>New API Key</span></button>';
      document.getElementById('tb-new-key').onclick = function () { if (typeof openNewApiKeyModal === 'function') openNewApiKeyModal(); };
    } else if (state.view === 'mcp') {
      slot.innerHTML = '<button class="btn btn-primary btn-sm" id="tb-copy-mcp">' + ICONS.copy + '<span>Copy Endpoint</span></button>';
      document.getElementById('tb-copy-mcp').onclick = function () { copyText('https://snxwboard.app/mcp', 'Copied https://snxwboard.app/mcp'); };
    } else {
      slot.innerHTML = '';
    }
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(okMsg || 'Copied to clipboard', 'ok');
      }).catch(function () { fallbackCopy(text, okMsg); });
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast(okMsg || 'Copied to clipboard', 'ok'); } catch (e) { toast('Copy failed — copy manually', 'err'); }
    document.body.removeChild(ta);
  }

  /* ---------- STATUS HELPERS ---------- */
  function statusPill(status) {
    var s = String(status || 'unknown').toLowerCase();
    var cls = 'pill';
    var dot = '';
    if (s === 'running' || s === 'doing' || s === 'active') { cls += ' pill-emerald'; dot = '<span class="dot dot-emerald dot-pulse"></span>'; }
    else if (s === 'completed' || s === 'done' || s === 'approved') { cls += ' pill-emerald'; }
    else if (s === 'pending' || s === 'review' || s === 'queued' || s === 'ready') { cls += ' pill-amber'; }
    else if (s === 'failed' || s === 'blocked' || s === 'rejected' || s === 'error' || s === 'timed_out') { cls += ' pill-red'; }
    else if (s === 'stopped' || s === 'todo') { cls += ' pill-sky'; }
    return '<span class="' + cls + '">' + dot + esc(s) + '</span>';
  }

  function priorityDot(p) {
    var v = String(p || 'normal').toLowerCase();
    if (v === 'urgent' || v === 'high') return '<span class="dot dot-red" title="Priority: ' + esc(v) + '"></span>';
    if (v === 'low') return '<span class="dot dot-muted" title="Priority: ' + esc(v) + '"></span>';
    return '<span class="dot dot-amber" title="Priority: ' + esc(v) + '"></span>';
  }

  /* ---------- LOGIN VIEW ---------- */
  function renderLogin() {
    var params = new URLSearchParams(window.location.search);
    var errMsg = params.get('auth_error') || params.get('error') || '';
    var ghOk = !!(state.providers && state.providers.github);
    var ggOk = !!(state.providers && state.providers.google);
    var vcOk = !!(state.providers && state.providers.vercel);

    var ghBtn = ghOk
      ? '<a href="/auth/github" class="oauth-btn primary"><span class="oauth-btn-left">' + ICONS.github + '<span>Continue with GitHub</span></span><span style="font-size:12px;opacity:0.65">&rarr;</span></a>'
      : '<button type="button" class="oauth-btn disabled" disabled><span class="oauth-btn-left">' + ICONS.github + '<span>Continue with GitHub</span></span><span class="unconf-badge">Not configured</span></button>';

    var ggBtn = ggOk
      ? '<a href="/auth/google" class="oauth-btn"><span class="oauth-btn-left">' + ICONS.google + '<span>Continue with Google</span></span><span style="font-size:12px;color:var(--dim)">&rarr;</span></a>'
      : '<button type="button" class="oauth-btn disabled" disabled><span class="oauth-btn-left">' + ICONS.google + '<span>Continue with Google</span></span><span class="unconf-badge">Not configured</span></button>';

    var vcBtn = vcOk
      ? '<a href="/auth/vercel" class="oauth-btn"><span class="oauth-btn-left">' + ICONS.vercel + '<span>Continue with Vercel</span></span><span style="font-size:12px;color:var(--dim)">&rarr;</span></a>'
      : '<button type="button" class="oauth-btn disabled" disabled><span class="oauth-btn-left">' + ICONS.vercel + '<span>Continue with Vercel</span></span><span class="unconf-badge">Not configured</span></button>';

    var app = document.getElementById('app');
    app.innerHTML =
      '<div class="login-shell">'
      + '<main class="login-card">'
      + '<div class="login-head">'
      + '<div class="brand-mark lg">' + LOGO_SVG_LG + '</div>'
      + '<h1 class="login-wordmark">BloodBoard</h1>'
      + '<p class="login-subtitle">by SnxwFairies &middot; Agent Control Plane</p>'
      + '<div class="login-runtime-pill"><span class="dot dot-emerald"></span><span>Workers + D1 &middot; zero demo mode</span></div>'
      + '</div>'
      + (errMsg ? '<div class="login-alert" role="alert">' + esc(errMsg) + '</div>' : '')
      + '<div id="login-inline-error" class="login-alert hidden" role="alert"></div>'
      + '<div class="oauth-stack">' + ghBtn + ggBtn + vcBtn + '</div>'
      + '<div class="login-divider"></div>'
      + '<details class="token-details"' + (!ghOk && !ggOk && !vcOk ? ' open' : '') + '>'
      + '<summary>' + ICONS.key + '<span>Sign in with API Token</span></summary>'
      + '<form class="token-form" id="token-login-form" autocomplete="off">'
      + '<label class="field-label" for="api-token-input">Bearer API Token (personal or admin)</label>'
      + '<input class="input mono input-sm" id="api-token-input" type="password" placeholder="Paste BLOODBOARD_API_KEY or bb_live_…" required />'
      + '<p class="token-hint">Verified against <code class="mono">/auth/me</code> and kept only in this tab sessionStorage.</p>'
      + '<button class="btn btn-primary" type="submit" id="token-submit-btn">Verify &amp; Enter Workspace</button>'
      + '</form>'
      + '</details>'
      + '<div class="login-footer">'
      + '<span>snxwboard.app</span><span class="login-footer-dot"></span>'
      + '<a href="/privacy">Privacy</a>'
      + '<a href="/terms">Terms</a>'
      + '<a href="/support">Support</a>'
      + '<button type="button" class="cookie-link-btn" data-bb-open-cookies>Your Cookie Choices</button>'
      + '</div>'
      + '</main>'
      + '</div>';

    var form = document.getElementById('token-login-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var input = document.getElementById('api-token-input');
        var btn = document.getElementById('token-submit-btn');
        var errBox = document.getElementById('login-inline-error');
        var token = (input.value || '').trim();
        if (!token) return;
        btn.disabled = true;
        btn.textContent = 'Verifying…';
        errBox.classList.add('hidden');
        fetch('/auth/me', {
          headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
          credentials: 'same-origin'
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; });
        }).then(function (res) {
          if (res.ok && res.data && res.data.authenticated && res.data.user) {
            state.apiToken = token;
            state.user = res.data.user;
            if (res.data.providers) state.providers = res.data.providers;
            try { window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token); } catch (e) {}
            renderRoot();
            refreshAll(false);
            toast('Signed in with API Token', 'ok');
          } else {
            errBox.textContent = 'Invalid or rejected API token (HTTP ' + res.status + ').';
            errBox.classList.remove('hidden');
          }
        }).catch(function () {
          errBox.textContent = 'Network error while verifying API token.';
          errBox.classList.remove('hidden');
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Verify & Enter Workspace';
        });
      });
    }
  }

  /* ---------- WORKSPACE SHELL ---------- */
  function renderShell() {
    var u = state.user || { name: 'Operator', email: '', provider: 'api_key', workspaceId: 'workspace', isOwnerWorkspace: false };
    var avatarUrl = safeUrl(u.avatarUrl);
    var avatarHtml = avatarUrl
      ? '<img class="user-avatar" src="' + esc(avatarUrl) + '" alt="' + esc(u.name || 'User') + '" referrerpolicy="no-referrer" id="user-avatar-img" />'
      : '<div class="user-avatar">' + esc(initials(u.name, u.email)) + '</div>';

    var meta = VIEW_META[state.view] || VIEW_META.overview;
    var pCount = pendingApprovalsCount();
    var rCount = typeof reviewInboxPendingCount === 'function' ? reviewInboxPendingCount() : pCount;
    var bCount = state.docs.length || (state.summary && typeof state.summary.documents === 'number' ? state.summary.documents : 0);
    var isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    var kbdLabel = isMac ? '⌘K' : 'Ctrl+K';

    var wsIsOwner = Boolean(u.isOwnerWorkspace);
    var wsId = String(u.workspaceId || (wsIsOwner ? 'workspace' : 'isolated'));
    var wsPillHtml = wsIsOwner
      ? '<div class="workspace-pill-wrap"><div class="workspace-pill owner" title="Owner workspace: ' + esc(wsId) + '"><span class="dot dot-red"></span><span class="truncate">SnxwFairies HQ</span></div></div>'
      : '<div class="workspace-pill-wrap"><div class="workspace-pill isolated" title="Isolated tenant workspace: ' + esc(wsId) + '"><span class="dot dot-sky"></span><span class="truncate">Isolated Workspace &middot; ' + esc(wsId) + '</span></div></div>';

    function navBtn(id, label, icon, extra) {
      var active = state.view === id;
      if (state.view === 'settings' && state.settingsTab === 'standards') active = id === 'standards';
      return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-view="' + id + '">'
        + '<span class="nav-item-left">' + icon + '<span>' + esc(label) + '</span></span>'
        + (extra || '')
        + '</button>';
    }

    var app = document.getElementById('app');
    app.innerHTML =
      '<div class="app-shell">'
      + '<div class="sidebar-backdrop" id="sidebar-backdrop"></div>'
      + '<aside class="sidebar" id="sidebar" aria-label="Primary navigation">'
      + '<div class="sidebar-header">'
      + '<div class="sidebar-brand">'
      + '<span class="brand-mark">' + LOGO_SVG_SM + '</span>'
      + '<span class="sidebar-brand-text">'
      + '<span class="sidebar-brand-name">BloodBoard</span>'
      + '<span class="sidebar-conn" id="conn-indicator"><span class="dot dot-amber"></span><span>Connecting…</span></span>'
      + '</span>'
      + '</div>'
      + '<button type="button" class="btn btn-ghost btn-icon sidebar-close-btn" id="sidebar-close-btn" aria-label="Close navigation">' + ICONS.close + '</button>'
      + '</div>'
      + wsPillHtml
      + '<nav class="sidebar-nav">'
      + '<div class="nav-section-label">Work</div>'
      + navBtn('overview', 'Overview', ICONS.overview)
      + navBtn('review', 'Review Inbox', ICONS.inbox, '<span class="nav-badge' + (rCount > 0 ? ' warn' : '') + '" id="nav-review-badge">' + rCount + '</span>')
      + navBtn('board', 'Delivery Board', ICONS.board)
      + navBtn('brain', 'Shared Brain', ICONS.brain, '<span class="nav-badge" id="nav-brain-badge">' + bCount + '</span>')
      + navBtn('tasks', 'Company Tasks', ICONS.tasks)
      + navBtn('matrix', 'Projects & Ship Matrix', ICONS.matrix)
      + '<div class="nav-section-label">Operations</div>'
      + navBtn('runs', 'Agent Runs', ICONS.runs)
      + navBtn('approvals', 'Approvals', ICONS.approvals, '<span class="nav-badge' + (pCount > 0 ? ' warn' : '') + '" id="nav-approvals-badge">' + pCount + '</span>')
      + navBtn('events', 'Ops Events', ICONS.events)
      + navBtn('fleet', 'Fleet & Schedules', ICONS.fleet)
      + '<div class="nav-section-label">Workspace</div>'
      + navBtn('standards', 'Standards', ICONS.standards)
      + navBtn('settings', 'Team & API Keys', ICONS.team)
      + navBtn('mcp', 'MCP Setup', ICONS.mcp)
      + '</nav>'
      + '<div class="sidebar-footer">'
      + '<div class="user-card">'
      + avatarHtml
      + '<div class="user-meta">'
      + '<div class="user-name truncate">' + esc(u.name || u.email || 'Operator') + '</div>'
      + '<div class="user-sub truncate">' + esc(u.email || u.id || '') + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="user-actions">'
      + '<span class="provider-pill">' + esc(providerLabel(u.provider)) + '</span>'
      + '<button type="button" class="btn btn-ghost btn-sm" id="logout-btn">' + ICONS.logout + '<span>Sign out</span></button>'
      + '</div>'
      + '<div class="sidebar-legal">'
      + '<a href="/privacy">Privacy</a>'
      + '<a href="/terms">Terms</a>'
      + '<a href="/support">Support</a>'
      + '<button type="button" class="cookie-link-btn" data-bb-open-cookies>Your Cookie Choices</button>'
      + '</div>'
      + '</div>'
      + '</aside>'
      + '<div class="main-pane">'
      + '<header class="pane-topbar">'
      + '<div class="pane-topbar-left">'
      + '<button type="button" class="btn btn-ghost btn-icon menu-btn" id="menu-btn" aria-label="Open navigation">' + ICONS.menu + '</button>'
      + '<div style="min-width:0">'
      + '<div class="pane-title truncate" id="pane-title">' + esc(meta.title) + '</div>'
      + '<div class="pane-subtitle truncate" id="pane-subtitle">' + esc(meta.sub) + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="pane-topbar-right">'
      + '<span class="pane-subtitle mono" id="last-sync-label"></span>'
      + '<button type="button" class="cmd-trigger" id="global-cmdk-btn" title="Open Command Palette (' + esc(kbdLabel) + ')">' + ICONS.search + '<span class="cmd-trigger-label">Jump…</span><span class="cmd-trigger-kbd">' + esc(kbdLabel) + '</span></button>'
      + '<button type="button" class="btn btn-sm" id="global-capture-btn" title="Quick Capture (n)">' + ICONS.plus + '<span>Capture</span></button>'
      + '<button type="button" class="btn btn-sm" id="global-refresh-btn" title="Refresh live D1 data">' + ICONS.refresh + '<span class="refresh-label">Refresh</span></button>'
      + '<span id="topbar-primary-action" style="display:inline-flex;align-items:center;gap:6px"></span>'
      + '</div>'
      + '</header>'
      + '<main class="pane-body' + (state.view === 'brain' ? ' flush' : '') + '" id="pane-body"></main>'
      + '</div>'
      + '</div>'
      + '<div id="modal-root"></div>'
      + '<div id="cmdk-root"></div>';

    var avImg = document.getElementById('user-avatar-img');
    if (avImg) {
      avImg.onerror = function () {
        var fallback = document.createElement('div');
        fallback.className = 'user-avatar';
        fallback.textContent = initials(u.name, u.email);
        if (avImg.parentNode) avImg.parentNode.replaceChild(fallback, avImg);
      };
    }

    var navItems = document.querySelectorAll('.nav-item[data-view]');
    for (var i = 0; i < navItems.length; i++) {
      navItems[i].addEventListener('click', function () {
        navigate(this.getAttribute('data-view'), true);
      });
    }

    document.getElementById('menu-btn').onclick = function () {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.add('open');
    };
    function closeMobileNav() {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebar-backdrop').classList.remove('open');
    }
    document.getElementById('sidebar-close-btn').onclick = closeMobileNav;
    document.getElementById('sidebar-backdrop').onclick = closeMobileNav;
    document.getElementById('global-cmdk-btn').onclick = openCmdPalette;
    document.getElementById('global-capture-btn').onclick = function () { openQuickCaptureModal(); };
    document.getElementById('global-refresh-btn').onclick = function () {
      refreshAll(false).then(function () { toast('Synced with D1', 'ok'); });
    };
    document.getElementById('logout-btn').onclick = performLogout;

    refreshTopbarActions();
    renderActiveView();
  }

  function performLogout() {
    closeCmdPalette();
    closeModal();
    apiFetch('/auth/logout', { method: 'POST' }).finally(function () {
      state.user = null;
      state.apiToken = '';
      state.summary = null;
      state.docs = [];
      state.standards = [];
      state.cards = [];
      state.factory = null;
      state.fleet = [];
      state.schedules = [];
      state.team = [];
      state.apiKeys = [];
      state.tasks = [];
      state.runs = [];
      state.approvals = [];
      state.events = [];
      try { window.sessionStorage.removeItem(TOKEN_STORAGE_KEY); } catch (e) {}
      try { window.history.pushState({}, '', '/'); } catch (e) {}
      renderRoot();
    });
  }

  /* ---------- VIEW RENDERERS ---------- */
  function renderActiveView() {
    var body = document.getElementById('pane-body');
    if (!body) return;
    if (state.view === 'overview') renderOverview(body);
    else if (state.view === 'review' && typeof renderReviewInbox === 'function') renderReviewInbox(body);
    else if (state.view === 'board' && typeof renderDeliveryBoard === 'function') renderDeliveryBoard(body);
    else if (state.view === 'brain') renderBrain(body);
    else if (state.view === 'tasks') renderTasks(body);
    else if (state.view === 'matrix' && typeof renderShipMatrix === 'function') renderShipMatrix(body);
    else if (state.view === 'runs') renderRuns(body);
    else if (state.view === 'approvals') renderApprovals(body);
    else if (state.view === 'events') renderEvents(body);
    else if (state.view === 'fleet' && typeof renderFleetSchedules === 'function') renderFleetSchedules(body);
    else if (state.view === 'standards' && typeof renderStandardsSettings === 'function') { state.settingsTab = 'standards'; renderStandardsSettings(body); }
    else if (state.view === 'settings' && typeof renderStandardsSettings === 'function') renderStandardsSettings(body);
    else if (state.view === 'mcp') renderMcp(body);
    else renderOverview(body);
    syncNavHighlight();
  }

  function renderOverview(body) {
    var s = state.summary || {};
    var docCount = typeof s.documents === 'number' ? s.documents : (typeof s.documents_count === 'number' ? s.documents_count : state.docs.length);
    var taskCount = typeof s.tasks === 'number' ? s.tasks : (typeof s.open_tasks === 'number' ? s.open_tasks : state.tasks.length);
    var activeRuns = typeof s.active_runs === 'number' ? s.active_runs : state.runs.filter(function (r) { return r.status === 'running' || r.status === 'queued'; }).length;
    var pendingApp = pendingApprovalsCount();
    var reviewCount = typeof reviewInboxPendingCount === 'function' ? reviewInboxPendingCount() : pendingApp;
    var evCount = typeof s.ops_events === 'number' ? s.ops_events : (typeof s.events_count === 'number' ? s.events_count : state.events.length);

    var recentRuns = state.runs.slice(0, 5);
    var pendingList = state.approvals.filter(function (a) { return String(a.status || 'pending').toLowerCase() === 'pending'; }).slice(0, 5);
    var recentEvents = state.events.slice(0, 6);

    body.innerHTML =
      '<div class="kpi-grid">'
      + '<button class="kpi-card" data-jump="review"><div class="kpi-label"><span>Review Inbox</span>' + ICONS.inbox + '</div><div class="kpi-value" style="' + (reviewCount > 0 ? 'color:var(--accent)' : '') + '">' + reviewCount + '</div><div class="kpi-sub">Cards + approvals queue</div></button>'
      + '<button class="kpi-card" data-jump="brain"><div class="kpi-label"><span>Shared Brain Docs</span>' + ICONS.brain + '</div><div class="kpi-value">' + docCount + '</div><div class="kpi-sub">' + state.standards.length + ' active standards</div></button>'
      + '<button class="kpi-card" data-jump="tasks"><div class="kpi-label"><span>Company Tasks</span>' + ICONS.tasks + '</div><div class="kpi-value">' + taskCount + '</div><div class="kpi-sub">' + state.projects.length + ' projects tracked</div></button>'
      + '<button class="kpi-card" data-jump="runs"><div class="kpi-label"><span>Active Runs</span>' + ICONS.runs + '</div><div class="kpi-value">' + activeRuns + '</div><div class="kpi-sub">' + state.runs.length + ' total runs loaded</div></button>'
      + '<button class="kpi-card" data-jump="approvals"><div class="kpi-label"><span>Pending Approvals</span>' + ICONS.approvals + '</div><div class="kpi-value" style="' + (pendingApp > 0 ? 'color:var(--accent)' : '') + '">' + pendingApp + '</div><div class="kpi-sub">Atomic double-decision lock</div></button>'
      + '<button class="kpi-card" data-jump="events"><div class="kpi-label"><span>Ops Events</span>' + ICONS.events + '</div><div class="kpi-value">' + evCount + '</div><div class="kpi-sub">Live D1 telemetry stream</div></button>'
      + '</div>'
      + '<div class="quick-actions">'
      + '<button class="btn btn-primary btn-sm" id="ov-capture">' + ICONS.zap + '<span>Quick Capture</span></button>'
      + '<button class="btn btn-sm" id="ov-new-task">' + ICONS.plus + '<span>New Task</span></button>'
      + '<button class="btn btn-sm" id="ov-new-card">' + ICONS.board + '<span>New Card</span></button>'
      + '<button class="btn btn-sm" id="ov-presets">' + ICONS.standards + '<span>Compliance Presets</span></button>'
      + '<button class="btn btn-sm" id="ov-new-run">' + ICONS.runs + '<span>Launch Run</span></button>'
      + '<button class="btn btn-sm" id="ov-new-doc">' + ICONS.brain + '<span>New Brain Doc</span></button>'
      + '<button class="btn btn-sm" id="ov-copy-mcp">' + ICONS.copy + '<span>Copy MCP URL</span></button>'
      + '</div>'
      + '<div class="overview-grid">'
      + '<section class="card">'
      + '<div class="card-header"><span class="card-title">Pending Approvals</span><button class="btn btn-ghost btn-sm" data-jump="approvals">Open Inbox &rarr;</button></div>'
      + (pendingList.length
          ? '<div class="list-stack">' + pendingList.map(function (a) {
              return '<div class="row-card" style="padding:10px 12px"><div class="row-main"><div class="row-title" style="font-size:12.5px">' + esc(a.title || a.action || a.id) + '</div><div class="row-sub truncate">' + esc(a.requested_by || a.actor || 'agent') + ' &middot; ' + esc(formatTime(a.created_at)) + '</div></div>'
                + '<div class="row-actions">' + statusPill(a.status || 'pending') + '</div></div>';
            }).join('') + '</div>'
          : '<div class="empty-state compact"><div class="empty-title">Inbox clear</div><div class="empty-desc" style="margin-bottom:0">No pending approval gates in D1 right now.</div></div>')
      + '</section>'
      + '<section class="card">'
      + '<div class="card-header"><span class="card-title">Recent Agent Runs</span><button class="btn btn-ghost btn-sm" data-jump="runs">View All &rarr;</button></div>'
      + (recentRuns.length
          ? '<div class="list-stack">' + recentRuns.map(function (r) {
              return '<div class="row-card" style="padding:10px 12px"><div class="row-main"><div class="row-title-line"><span class="row-title mono" style="font-size:12px">' + esc(r.agent || r.id) + '</span>' + statusPill(r.status) + '</div><div class="row-sub truncate">' + esc(r.repo || r.card_id || 'Unassigned') + ' &middot; ' + esc(formatTime(r.started_at || r.created_at || r.updated_at)) + '</div></div></div>';
            }).join('') + '</div>'
          : '<div class="empty-state compact"><div class="empty-title">No runs recorded</div><div class="empty-desc" style="margin-bottom:0">Launch a worker run to track live threads here.</div></div>')
      + '</section>'
      + '<section class="card" style="grid-column:1 / -1">'
      + '<div class="card-header"><span class="card-title">Latest Ops Events</span><button class="btn btn-ghost btn-sm" data-jump="events">Open Stream &rarr;</button></div>'
      + (recentEvents.length
          ? '<div class="events-stream">' + recentEvents.map(function (ev) {
              return '<div class="event-row"><div class="event-top"><div class="event-left"><span class="pill pill-sky mono">' + esc(ev.type || 'event') + '</span><span style="font-size:12px;color:var(--text-2)">' + esc(ev.source || 'system') + '</span></div><span class="mono" style="font-size:11px;color:var(--dim)">' + esc(formatTime(ev.received_at || ev.created_at)) + '</span></div></div>';
            }).join('') + '</div>'
          : '<div class="empty-state compact"><div class="empty-title">No ops events yet</div><div class="empty-desc" style="margin-bottom:0">Events logged via <code class="mono">/v1/ops/events</code> or MCP <code class="mono">report_ops_event</code> appear here.</div></div>')
      + '</section>'
      + '</div>';

    var jumps = body.querySelectorAll('[data-jump]');
    for (var i = 0; i < jumps.length; i++) {
      jumps[i].onclick = function () { navigate(this.getAttribute('data-jump'), true); };
    }
    document.getElementById('ov-capture').onclick = function () { openQuickCaptureModal(); };
    document.getElementById('ov-new-task').onclick = openNewTaskModal;
    document.getElementById('ov-new-card').onclick = function () { if (typeof openNewCardModal === 'function') openNewCardModal('backlog'); };
    document.getElementById('ov-presets').onclick = function () { if (typeof openCompliancePresetsModal === 'function') openCompliancePresetsModal(); };
    document.getElementById('ov-new-run').onclick = openNewRunModal;
    document.getElementById('ov-new-doc').onclick = function () { navigate('brain', true); startNewDocument(); };
    document.getElementById('ov-copy-mcp').onclick = function () { copyText('https://snxwboard.app/mcp', 'Copied https://snxwboard.app/mcp'); };
  }

  /* ---------- SHARED BRAIN ---------- */
  function startNewDocument() {
    state.docScope = 'docs';
    state.activeDocId = '__new__';
    state.docDraft = { id: null, title: 'Untitled Document', tags: '', body: '# Untitled Document\\n\\n', isNew: true };
    state.docDirty = true;
    state.confirmDeleteDoc = false;
    if (state.view === 'brain') renderBrain(document.getElementById('pane-body'));
  }

  function selectDocument(doc, isStandard) {
    if (state.docDirty && state.activeDocId && state.activeDocId !== doc.id) {
      if (!window.confirm('Discard unsaved edits to the current document?')) return;
    }
    state.docScope = isStandard ? 'standards' : 'docs';
    state.activeDocId = doc.id;
    state.docDraft = {
      id: doc.id,
      title: doc.title || doc.name || doc.id || '',
      tags: parseTags(doc.tags).join(', '),
      body: doc.body != null ? String(doc.body) : (doc.content != null ? String(doc.content) : ''),
      isNew: false
    };
    state.docDirty = false;
    state.confirmDeleteDoc = false;
    renderBrain(document.getElementById('pane-body'));
  }

  function saveCurrentDocument() {
    var title = (state.docDraft.title || '').trim();
    if (!title) { toast('Document title is required', 'warn'); return; }
    var tagsArr = parseTags(state.docDraft.tags);
    var payload = { title: title, body: state.docDraft.body || '', content: state.docDraft.body || '', tags: tagsArr };
    var isNew = state.docDraft.isNew || !state.docDraft.id;
    var req = isNew
      ? apiFetch('/v1/documents', { method: 'POST', body: payload })
      : apiFetch('/v1/documents/' + encodeURIComponent(state.docDraft.id), { method: 'PUT', body: payload });
    req.then(function (res) {
      if (!res.ok) {
        toast((res.data && (res.data.error || res.data.message)) || ('Save failed (HTTP ' + res.status + ')'), 'err');
        return;
      }
      var saved = (res.data && (res.data.document || res.data)) || {};
      state.docDirty = false;
      state.docDraft.isNew = false;
      if (saved.id) { state.docDraft.id = saved.id; state.activeDocId = saved.id; }
      toast(isNew ? 'Document created in D1' : 'Document saved', 'ok');
      loadDocs().then(function () { if (state.view === 'brain') renderBrain(document.getElementById('pane-body')); });
    });
  }

  function deleteCurrentDocument() {
    if (!state.docDraft.id || state.docDraft.isNew) {
      state.activeDocId = null;
      state.docDirty = false;
      renderBrain(document.getElementById('pane-body'));
      return;
    }
    apiFetch('/v1/documents/' + encodeURIComponent(state.docDraft.id), { method: 'DELETE' }).then(function (res) {
      if (!res.ok) {
        toast((res.data && (res.data.error || res.data.message)) || ('Delete failed (HTTP ' + res.status + ')'), 'err');
        return;
      }
      toast('Document deleted', 'ok');
      state.activeDocId = null;
      state.docDirty = false;
      state.confirmDeleteDoc = false;
      loadDocs().then(function () { if (state.view === 'brain') renderBrain(document.getElementById('pane-body')); });
    });
  }

  function renderBrain(body) {
    var list = state.docScope === 'standards' ? state.standards : state.docs;
    var q = state.docQuery.trim().toLowerCase();
    if (q && state.docScope === 'standards') {
      list = list.filter(function (d) {
        return String(d.title || '').toLowerCase().indexOf(q) >= 0 || String(d.body || '').toLowerCase().indexOf(q) >= 0;
      });
    }
    var hasActive = state.activeDocId != null;
    var isStandardView = state.docScope === 'standards' && !state.docDraft.isNew;

    body.innerHTML =
      '<div class="brain-split">'
      + '<div class="brain-list-pane">'
      + '<div class="brain-list-head">'
      + '<div style="display:flex;gap:6px">'
      + '<div class="seg-pills" style="flex:1;display:flex">'
      + '<button type="button" class="seg-pill' + (state.docScope === 'docs' ? ' active' : '') + '" data-scope="docs" style="flex:1">Docs (' + state.docs.length + ')</button>'
      + '<button type="button" class="seg-pill' + (state.docScope === 'standards' ? ' active' : '') + '" data-scope="standards" style="flex:1">Standards (' + state.standards.length + ')</button>'
      + '</div>'
      + '<button type="button" class="btn btn-sm btn-icon" id="brain-new-btn" title="New document">' + ICONS.plus + '</button>'
      + '</div>'
      + '<input class="input input-sm" id="brain-search-input" type="search" placeholder="Search documents… (Cmd/Ctrl+K)" value="' + esc(state.docQuery) + '" />'
      + '</div>'
      + '<div class="brain-list-scroll">'
      + (list.length
          ? list.map(function (d) {
              var tags = parseTags(d.tags);
              var isActive = String(state.activeDocId) === String(d.id);
              return '<button type="button" class="doc-item' + (isActive ? ' active' : '') + '" data-doc-id="' + esc(d.id) + '">'
                + '<div class="doc-item-title truncate">' + esc(d.title || d.name || d.id) + '</div>'
                + '<div class="doc-item-meta"><span class="mono truncate">' + esc(d.slug || d.id) + '</span><span>' + esc(formatTime(d.updated_at || d.created_at)) + '</span></div>'
                + (tags.length ? '<div class="doc-item-tags">' + tags.slice(0, 3).map(function (t) { return '<span class="tag-chip">' + esc(t) + '</span>'; }).join('') + '</div>' : '')
                + '</button>';
            }).join('')
          : '<div class="empty-state compact" style="margin:8px 2px"><div class="empty-title">No ' + (state.docScope === 'standards' ? 'standards' : 'documents') + '</div><div class="empty-desc" style="margin-bottom:10px">' + (q ? 'No results matched your search.' : 'Create your first live Shared Brain document.') + '</div>' + (state.docScope === 'docs' ? '<button class="btn btn-primary btn-sm" id="brain-empty-new">' + ICONS.plus + '<span>New Document</span></button>' : '') + '</div>')
      + '</div>'
      + '</div>'
      + '<div class="brain-editor-pane">'
      + (hasActive
          ? '<div class="editor-header">'
            + '<input class="editor-title-input" id="doc-title-input" value="' + esc(state.docDraft.title) + '" placeholder="Document title" ' + (isStandardView ? 'readonly' : '') + ' />'
            + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">'
            + '<div class="seg-pills">'
            + '<button type="button" class="seg-pill' + (state.editorMode === 'edit' ? ' active' : '') + '" data-emode="edit">Edit</button>'
            + '<button type="button" class="seg-pill' + (state.editorMode === 'split' ? ' active' : '') + '" data-emode="split">Split</button>'
            + '<button type="button" class="seg-pill' + (state.editorMode === 'preview' ? ' active' : '') + '" data-emode="preview">Preview</button>'
            + '</div>'
            + (isStandardView
                ? '<span class="pill pill-sky">Read-only standard</span>'
                : (state.confirmDeleteDoc
                    ? '<button type="button" class="btn btn-danger btn-sm" id="doc-del-confirm">Confirm Delete</button><button type="button" class="btn btn-sm" id="doc-del-cancel">Cancel</button>'
                    : '<button type="button" class="btn btn-ghost btn-sm" id="doc-del-btn" title="Delete document">' + ICONS.trash + '</button>')
                  + '<button type="button" class="btn btn-primary btn-sm" id="doc-save-btn">' + (state.docDirty ? 'Save *' : 'Save') + '</button>')
            + '</div>'
            + '</div>'
            + '<div class="editor-meta-bar">'
            + '<span class="mono">ID: ' + esc(state.docDraft.id || 'unsaved') + '</span>'
            + '<span style="color:var(--border-strong)">|</span>'
            + '<label style="display:inline-flex;align-items:center;gap:6px;flex:1;min-width:160px">Tags: <input class="input input-sm mono" style="max-width:260px;padding:3px 7px;font-size:11px" id="doc-tags-input" value="' + esc(state.docDraft.tags) + '" placeholder="ops, brain, icp" ' + (isStandardView ? 'readonly' : '') + ' /></label>'
            + '</div>'
            + '<div class="editor-workspace mode-' + esc(state.editorMode) + '">'
            + (state.editorMode !== 'preview' ? '<textarea class="editor-textarea" id="doc-body-textarea" placeholder="Write Markdown here…" ' + (isStandardView ? 'readonly' : '') + '>' + esc(state.docDraft.body) + '</textarea>' : '')
            + (state.editorMode !== 'edit' ? '<div class="editor-preview md" id="doc-preview-pane">' + renderMarkdown(state.docDraft.body) + '</div>' : '')
            + '</div>'
          : '<div style="display:grid;place-items:center;flex:1;padding:24px"><div class="empty-state" style="max-width:440px">'
            + '<div class="empty-icon">' + ICONS.brain + '</div>'
            + '<div class="empty-title">Select or create a Shared Brain document</div>'
            + '<div class="empty-desc">Browse live Cloudflare D1 documents and standards on the left, or author a new Markdown doc right here.</div>'
            + '<button type="button" class="btn btn-primary btn-sm" id="brain-pane-new">' + ICONS.plus + '<span>New Document</span></button>'
            + '</div></div>')
      + '</div>'
      + '</div>';

    var scopeBtns = body.querySelectorAll('[data-scope]');
    for (var i = 0; i < scopeBtns.length; i++) {
      scopeBtns[i].onclick = function () {
        state.docScope = this.getAttribute('data-scope');
        state.activeDocId = null;
        state.docDirty = false;
        renderBrain(body);
      };
    }

    var searchInput = document.getElementById('brain-search-input');
    var searchTimer = null;
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.docQuery = this.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          if (state.docScope === 'docs') {
            loadDocs(state.docQuery).then(function () {
              if (state.view === 'brain') {
                var pos = document.activeElement && document.activeElement.id === 'brain-search-input' ? document.activeElement.selectionStart : null;
                renderBrain(document.getElementById('pane-body'));
                if (pos != null) {
                  var inp = document.getElementById('brain-search-input');
                  if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
                }
              }
            });
          } else {
            renderBrain(document.getElementById('pane-body'));
          }
        }, 220);
      });
    }

    var docBtns = body.querySelectorAll('[data-doc-id]');
    for (var j = 0; j < docBtns.length; j++) {
      docBtns[j].onclick = function () {
        var id = this.getAttribute('data-doc-id');
        var found = list.filter(function (x) { return String(x.id) === String(id); })[0];
        if (found) selectDocument(found, state.docScope === 'standards');
      };
    }

    var newBtn = document.getElementById('brain-new-btn');
    if (newBtn) newBtn.onclick = startNewDocument;
    var emptyNew = document.getElementById('brain-empty-new');
    if (emptyNew) emptyNew.onclick = startNewDocument;
    var paneNew = document.getElementById('brain-pane-new');
    if (paneNew) paneNew.onclick = startNewDocument;

    var modeBtns = body.querySelectorAll('[data-emode]');
    for (var m = 0; m < modeBtns.length; m++) {
      modeBtns[m].onclick = function () { state.editorMode = this.getAttribute('data-emode'); renderBrain(body); };
    }

    if (hasActive && !isStandardView) {
      var titleEl = document.getElementById('doc-title-input');
      var tagsEl = document.getElementById('doc-tags-input');
      var taEl = document.getElementById('doc-body-textarea');
      var saveBtn = document.getElementById('doc-save-btn');
      function markDirty() {
        state.docDirty = true;
        if (saveBtn) saveBtn.textContent = 'Save *';
      }
      if (titleEl) titleEl.addEventListener('input', function () { state.docDraft.title = this.value; markDirty(); });
      if (tagsEl) tagsEl.addEventListener('input', function () { state.docDraft.tags = this.value; markDirty(); });
      if (taEl) taEl.addEventListener('input', function () {
        state.docDraft.body = this.value;
        markDirty();
        var prev = document.getElementById('doc-preview-pane');
        if (prev) prev.innerHTML = renderMarkdown(this.value);
      });
      if (saveBtn) saveBtn.onclick = saveCurrentDocument;
      var delBtn = document.getElementById('doc-del-btn');
      if (delBtn) delBtn.onclick = function () { state.confirmDeleteDoc = true; renderBrain(body); };
      var delCancel = document.getElementById('doc-del-cancel');
      if (delCancel) delCancel.onclick = function () { state.confirmDeleteDoc = false; renderBrain(body); };
      var delConfirm = document.getElementById('doc-del-confirm');
      if (delConfirm) delConfirm.onclick = deleteCurrentDocument;
    }
  }

  /* ---------- COMPANY TASKS ---------- */
  function renderTasks(body) {
    var q = state.taskQuery.trim().toLowerCase();
    var filtered = state.tasks.filter(function (t) {
      if (!q) return true;
      return String(t.title || '').toLowerCase().indexOf(q) >= 0
        || String(t.owner || t.assignee || '').toLowerCase().indexOf(q) >= 0
        || String(t.project_id || t.company_id || '').toLowerCase().indexOf(q) >= 0;
    });

    var stages = ['all', 'todo', 'doing', 'blocked', 'review', 'done'];
    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<div class="seg-pills">'
      + stages.map(function (st) {
          return '<button type="button" class="seg-pill' + (state.taskFilterStage === st ? ' active' : '') + '" data-tstage="' + st + '">' + esc(st) + '</button>';
        }).join('')
      + '</div>'
      + '<select class="select select-sm" id="task-project-filter" aria-label="Filter by project">'
      + '<option value="all"' + (state.taskFilterProject === 'all' ? ' selected' : '') + '>All Projects</option>'
      + state.projects.map(function (p) {
          var pid = p.id || p.slug || p.name;
          return '<option value="' + esc(pid) + '"' + (state.taskFilterProject === String(pid) ? ' selected' : '') + '>' + esc(p.name || p.title || pid) + '</option>';
        }).join('')
      + '</select>'
      + '</div>'
      + '<div class="toolbar-group">'
      + '<input class="input input-sm" style="width:210px" id="task-search-input" type="search" placeholder="Filter tasks…" value="' + esc(state.taskQuery) + '" />'
      + '<button type="button" class="btn btn-sm" id="tasks-presets-btn">' + ICONS.standards + '<span>Compliance Presets</span></button>'
      + '</div>'
      + '</div>'
      + (filtered.length
          ? '<div class="list-stack">' + filtered.map(function (t) {
              var stage = String(t.stage || t.status || 'todo').toLowerCase();
              var lease = t.lease_agent || t.leased_by || '';
              var proj = t.project_id || t.company_id || '';
              var owner = t.owner || t.assignee || '';
              var desc = t.note || t.description || '';
              return '<div class="row-card">'
                + '<div class="row-main">'
                + '<div class="row-title-line">'
                + priorityDot(t.priority)
                + '<span class="row-title">' + esc(t.title || t.id) + '</span>'
                + statusPill(stage)
                + (proj ? '<span class="pill pill-violet mono">' + esc(proj) + '</span>' : '')
                + (lease ? '<span class="pill pill-sky mono">leased: ' + esc(lease) + '</span>' : '')
                + '</div>'
                + (desc ? '<div class="row-sub">' + esc(desc) + '</div>' : '')
                + '<div class="row-meta">'
                + '<span class="mono">' + esc(t.id || '') + '</span>'
                + (owner ? '<span>Owner: <strong style="color:var(--text-2)">' + esc(owner) + '</strong></span>' : '')
                + (t.due_date ? '<span>Due: ' + esc(t.due_date) + '</span>' : '')
                + '<span>Updated ' + esc(formatTime(t.updated_at || t.created_at)) + '</span>'
                + '</div>'
                + '</div>'
                + '<div class="row-actions">'
                + '<button type="button" class="btn btn-sm" data-claim-id="' + esc(t.id) + '">Claim Lease</button>'
                + '<select class="select select-sm" data-stage-id="' + esc(t.id) + '" aria-label="Task status">'
                + ['todo', 'doing', 'blocked', 'review', 'done'].map(function (opt) {
                    return '<option value="' + opt + '"' + (stage === opt ? ' selected' : '') + '>' + opt + '</option>';
                  }).join('')
                + '</select>'
                + '</div>'
                + '</div>';
            }).join('') + '</div>'
          : '<div class="empty-state">'
            + '<div class="empty-icon">' + ICONS.tasks + '</div>'
            + '<div class="empty-title">No company tasks found</div>'
            + '<div class="empty-desc">Create your first task in Cloudflare D1 or adjust your filters. Zero demo tasks are shown.</div>'
            + '<button type="button" class="btn btn-primary btn-sm" id="tasks-empty-new">' + ICONS.plus + '<span>New Task</span></button>'
            + '</div>');

    var stageBtns = body.querySelectorAll('[data-tstage]');
    for (var i = 0; i < stageBtns.length; i++) {
      stageBtns[i].onclick = function () {
        state.taskFilterStage = this.getAttribute('data-tstage');
        loadTasks().then(function () { if (state.view === 'tasks') renderTasks(body); });
      };
    }
    document.getElementById('task-project-filter').onchange = function () {
      state.taskFilterProject = this.value;
      loadTasks().then(function () { if (state.view === 'tasks') renderTasks(body); });
    };
    document.getElementById('task-search-input').oninput = function () {
      state.taskQuery = this.value;
      var pos = this.selectionStart;
      renderTasks(body);
      var inp = document.getElementById('task-search-input');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    };
    var presetsBtn = document.getElementById('tasks-presets-btn');
    if (presetsBtn) presetsBtn.onclick = function () {
      if (typeof openCompliancePresetsModal === 'function') {
        openCompliancePresetsModal(state.taskFilterProject !== 'all' ? state.taskFilterProject : undefined);
      }
    };
    var emptyBtn = document.getElementById('tasks-empty-new');
    if (emptyBtn) emptyBtn.onclick = openNewTaskModal;

    var claimBtns = body.querySelectorAll('[data-claim-id]');
    for (var c = 0; c < claimBtns.length; c++) {
      claimBtns[c].onclick = function () {
        var id = this.getAttribute('data-claim-id');
        var btn = this;
        btn.disabled = true;
        apiFetch('/v1/tasks/' + encodeURIComponent(id) + '/claim', {
          method: 'POST',
          body: { lease_agent: (state.user && (state.user.email || state.user.name)) || 'operator', ttl_sec: 1800 }
        }).then(function (res) {
          if (res.ok) {
            toast('Lease claimed on ' + id, 'ok');
            return loadTasks().then(function () { if (state.view === 'tasks') renderTasks(body); });
          } else if (res.status === 409) {
            toast('Lease conflict (409): already claimed by another agent.', 'warn');
            return loadTasks().then(function () { if (state.view === 'tasks') renderTasks(body); });
          } else {
            toast((res.data && (res.data.error || res.data.message)) || ('Claim failed (HTTP ' + res.status + ')'), 'err');
          }
        }).finally(function () { btn.disabled = false; });
      };
    }

    var selects = body.querySelectorAll('[data-stage-id]');
    for (var s = 0; s < selects.length; s++) {
      selects[s].onchange = function () {
        var id = this.getAttribute('data-stage-id');
        var next = this.value;
        apiFetch('/v1/tasks/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { status: next, stage: next }
        }).then(function (res) {
          if (res.ok) {
            toast('Updated ' + id + ' -> ' + next, 'ok');
            loadTasks().then(function () { if (state.view === 'tasks') renderTasks(body); });
          } else {
            toast((res.data && (res.data.error || res.data.message)) || ('Update failed (HTTP ' + res.status + ')'), 'err');
            loadTasks().then(function () { if (state.view === 'tasks') renderTasks(body); });
          }
        });
      };
    }
  }

  /* ---------- AGENT RUNS ---------- */
  function renderRuns(body) {
    var statuses = ['all', 'queued', 'running', 'completed', 'failed', 'stopped'];
    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<div class="seg-pills">'
      + statuses.map(function (st) {
          return '<button type="button" class="seg-pill' + (state.runFilterStatus === st ? ' active' : '') + '" data-rstatus="' + st + '">' + esc(st) + '</button>';
        }).join('')
      + '</div>'
      + '</div>'
      + '<span class="card-meta tabular">' + state.runs.length + ' run(s)</span>'
      + '</div>'
      + (state.runs.length
          ? '<div class="list-stack">' + state.runs.map(function (r) {
              var st = String(r.status || 'queued').toLowerCase();
              var isActive = st === 'queued' || st === 'running';
              var isOpen = !!state.expandedRunIds[r.id];
              return '<div class="row-card" style="flex-direction:column;align-items:stretch;gap:10px">'
                + '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap">'
                + '<div class="row-main">'
                + '<div class="row-title-line">'
                + '<span class="row-title mono">' + esc(r.agent || 'agent-run') + '</span>'
                + statusPill(st)
                + (r.tier ? '<span class="pill">' + esc(r.tier) + '</span>' : '')
                + (r.repo ? '<span class="pill pill-violet mono">' + esc(r.repo) + (r.branch ? ':' + esc(r.branch) : '') + '</span>' : '')
                + '</div>'
                + '<div class="row-meta">'
                + '<span class="mono">' + esc(r.id || '') + '</span>'
                + (r.card_id ? '<span>Task: <span class="mono">' + esc(r.card_id) + '</span></span>' : '')
                + (r.actor ? '<span>By: ' + esc(r.actor) + '</span>' : '')
                + '<span>Started ' + esc(formatTime(r.started_at || r.created_at)) + '</span>'
                + (r.exit_code != null ? '<span class="mono">exit ' + esc(r.exit_code) + '</span>' : '')
                + '</div>'
                + '</div>'
                + '<div class="row-actions">'
                + '<button type="button" class="btn btn-sm" data-run-toggle="' + esc(r.id) + '">' + (isOpen ? 'Hide Details' : 'Details') + '</button>'
                + (isActive ? '<button type="button" class="btn btn-danger btn-sm" data-run-stop="' + esc(r.id) + '">Stop Run</button>' : '')
                + '</div>'
                + '</div>'
                + (r.summary ? '<div class="row-sub" style="margin-top:0;color:var(--text-2)">' + esc(r.summary) + '</div>' : '')
                + (isOpen
                    ? '<div class="code-block">'
                      + esc((r.prompt ? 'PROMPT:\\n' + r.prompt + '\\n\\n' : '') + (r.error ? 'ERROR:\\n' + r.error + '\\n\\n' : '') + (r.diff_excerpt ? 'DIFF:\\n' + r.diff_excerpt : (!r.prompt && !r.error ? 'No additional output recorded for this run.' : '')))
                      + '</div>'
                    : '')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="empty-state">'
            + '<div class="empty-icon">' + ICONS.runs + '</div>'
            + '<div class="empty-title">No agent runs recorded</div>'
            + '<div class="empty-desc">Start a new run to queue work and monitor status directly from Cloudflare D1.</div>'
            + '<button type="button" class="btn btn-primary btn-sm" id="runs-empty-new">' + ICONS.plus + '<span>New Run</span></button>'
            + '</div>');

    var stBtns = body.querySelectorAll('[data-rstatus]');
    for (var i = 0; i < stBtns.length; i++) {
      stBtns[i].onclick = function () {
        state.runFilterStatus = this.getAttribute('data-rstatus');
        loadRuns().then(function () { if (state.view === 'runs') renderRuns(body); });
      };
    }
    var emptyBtn = document.getElementById('runs-empty-new');
    if (emptyBtn) emptyBtn.onclick = openNewRunModal;

    var toggles = body.querySelectorAll('[data-run-toggle]');
    for (var t = 0; t < toggles.length; t++) {
      toggles[t].onclick = function () {
        var id = this.getAttribute('data-run-toggle');
        state.expandedRunIds[id] = !state.expandedRunIds[id];
        renderRuns(body);
      };
    }

    var stops = body.querySelectorAll('[data-run-stop]');
    for (var s = 0; s < stops.length; s++) {
      stops[s].onclick = function () {
        var id = this.getAttribute('data-run-stop');
        var btn = this;
        btn.disabled = true;
        apiFetch('/v1/runs/' + encodeURIComponent(id) + '/stop', { method: 'POST', body: { reason: 'Stopped from Bloodboard UI' } }).then(function (res) {
          if (res.ok) {
            toast('Stopped run ' + id, 'ok');
            return loadRuns().then(function () { if (state.view === 'runs') renderRuns(body); });
          } else {
            toast((res.data && (res.data.error || res.data.message)) || ('Stop failed (HTTP ' + res.status + ')'), 'err');
          }
        }).finally(function () { btn.disabled = false; });
      };
    }
  }

  /* ---------- APPROVALS INBOX ---------- */
  function renderApprovals(body) {
    var filters = ['pending', 'approved', 'rejected', 'all'];
    var filtered = state.approvals.filter(function (a) {
      if (state.approvalFilter === 'all') return true;
      return String(a.status || 'pending').toLowerCase() === state.approvalFilter;
    });

    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="seg-pills">'
      + filters.map(function (f) {
          var label = f === 'pending' ? 'pending (' + pendingApprovalsCount() + ')' : f;
          return '<button type="button" class="seg-pill' + (state.approvalFilter === f ? ' active' : '') + '" data-afilter="' + f + '">' + esc(label) + '</button>';
        }).join('')
      + '</div>'
      + '<span class="card-meta">Atomic conditional updates prevent double-decisions (409 Conflict)</span>'
      + '</div>'
      + (filtered.length
          ? '<div class="list-stack">' + filtered.map(function (a) {
              var st = String(a.status || 'pending').toLowerCase();
              var isPending = st === 'pending';
              var detail = a.payload || a.detail || a.context || null;
              return '<div class="row-card" style="flex-direction:column;align-items:stretch;gap:10px">'
                + '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap">'
                + '<div class="row-main">'
                + '<div class="row-title-line">'
                + '<span class="row-title">' + esc(a.title || a.action || a.id) + '</span>'
                + statusPill(st)
                + (a.kind || a.category ? '<span class="pill">' + esc(a.kind || a.category) + '</span>' : '')
                + '</div>'
                + (a.summary || a.description || a.reason ? '<div class="row-sub">' + esc(a.summary || a.description || a.reason) + '</div>' : '')
                + '<div class="row-meta">'
                + '<span class="mono">' + esc(a.id || '') + '</span>'
                + '<span>Requested by <strong style="color:var(--text-2)">' + esc(a.requested_by || a.actor || 'agent') + '</strong></span>'
                + '<span>' + esc(formatTime(a.created_at)) + '</span>'
                + (a.decided_by ? '<span>Decided by <strong style="color:var(--text-2)">' + esc(a.decided_by) + '</strong></span>' : '')
                + '</div>'
                + '</div>'
                + (isPending
                    ? '<div class="row-actions">'
                      + '<button type="button" class="btn btn-emerald btn-sm" data-decide-id="' + esc(a.id) + '" data-decision="approved">Approve</button>'
                      + '<button type="button" class="btn btn-danger btn-sm" data-decide-id="' + esc(a.id) + '" data-decision="rejected">Reject</button>'
                      + '</div>'
                    : '')
                + '</div>'
                + (detail ? '<div class="event-payload">' + esc(prettyJson(detail)) + '</div>' : '')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="empty-state">'
            + '<div class="empty-icon">' + ICONS.approvals + '</div>'
            + '<div class="empty-title">No ' + esc(state.approvalFilter === 'all' ? '' : state.approvalFilter + ' ') + 'approvals</div>'
            + '<div class="empty-desc" style="margin-bottom:0">When agents request human sign-off for risky or irreversible actions, they queue here atomically.</div>'
            + '</div>');

    var fBtns = body.querySelectorAll('[data-afilter]');
    for (var i = 0; i < fBtns.length; i++) {
      fBtns[i].onclick = function () { state.approvalFilter = this.getAttribute('data-afilter'); renderApprovals(body); };
    }

    var dBtns = body.querySelectorAll('[data-decide-id]');
    for (var d = 0; d < dBtns.length; d++) {
      dBtns[d].onclick = function () {
        var id = this.getAttribute('data-decide-id');
        var decision = this.getAttribute('data-decision');
        var btn = this;
        btn.disabled = true;
        apiFetch('/v1/approvals/' + encodeURIComponent(id) + '/decide', {
          method: 'POST',
          body: { decision: decision, status: decision }
        }).then(function (res) {
          if (res.status === 409) {
            toast('Conflict (409): This approval was already decided by another session. Inbox refreshed.', 'warn');
            return loadApprovals().then(function () { if (state.view === 'approvals') renderApprovals(body); });
          } else if (res.ok) {
            toast('Approval marked ' + decision, 'ok');
            return loadApprovals().then(function () { if (state.view === 'approvals') renderApprovals(body); });
          } else {
            toast((res.data && (res.data.error || res.data.message)) || ('Decision failed (HTTP ' + res.status + ')'), 'err');
          }
        }).finally(function () { btn.disabled = false; });
      };
    }
  }

  /* ---------- OPS EVENTS ---------- */
  function renderEvents(body) {
    var typesMap = {};
    for (var i = 0; i < state.events.length; i++) {
      if (state.events[i].type) typesMap[state.events[i].type] = true;
    }
    var types = Object.keys(typesMap).sort();
    var q = state.eventQuery.trim().toLowerCase();
    var filtered = state.events.filter(function (ev) {
      if (state.eventTypeFilter !== 'all' && ev.type !== state.eventTypeFilter) return false;
      if (!q) return true;
      return String(ev.type || '').toLowerCase().indexOf(q) >= 0
        || String(ev.source || '').toLowerCase().indexOf(q) >= 0
        || String(ev.payload || '').toLowerCase().indexOf(q) >= 0;
    });

    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<select class="select select-sm" id="event-type-select" aria-label="Filter event type">'
      + '<option value="all"' + (state.eventTypeFilter === 'all' ? ' selected' : '') + '>All event types</option>'
      + types.map(function (tp) {
          return '<option value="' + esc(tp) + '"' + (state.eventTypeFilter === tp ? ' selected' : '') + '>' + esc(tp) + '</option>';
        }).join('')
      + '</select>'
      + '<input class="input input-sm" style="width:220px" id="event-search-input" type="search" placeholder="Search payload or source…" value="' + esc(state.eventQuery) + '" />'
      + '</div>'
      + '<div class="toolbar-group">'
      + '<button type="button" class="btn btn-sm' + (state.autoRefresh ? ' btn-emerald' : '') + '" id="event-auto-btn">' + (state.autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF') + '</button>'
      + '</div>'
      + '</div>'
      + (filtered.length
          ? '<div class="events-stream">' + filtered.map(function (ev, idx) {
              var key = ev.id || String(idx);
              var isOpen = !!state.expandedEventIds[key];
              return '<div class="event-row">'
                + '<div class="event-top">'
                + '<div class="event-left">'
                + '<span class="pill pill-sky mono">' + esc(ev.type || 'event') + '</span>'
                + '<span style="font-size:12px;color:var(--text-2)">' + esc(ev.source || 'system') + '</span>'
                + '<span class="mono" style="font-size:11px;color:var(--dim)">' + esc(ev.id || '') + '</span>'
                + '</div>'
                + '<div style="display:flex;align-items:center;gap:8px">'
                + '<span class="mono" style="font-size:11px;color:var(--dim)">' + esc(formatTime(ev.received_at || ev.created_at)) + '</span>'
                + '<button type="button" class="btn btn-ghost btn-sm" data-ev-toggle="' + esc(key) + '">' + (isOpen ? 'Hide' : 'JSON') + '</button>'
                + '</div>'
                + '</div>'
                + (isOpen ? '<div class="event-payload">' + esc(prettyJson(ev.payload)) + '</div>' : '')
                + '</div>';
            }).join('') + '</div>'
          : '<div class="empty-state">'
            + '<div class="empty-icon">' + ICONS.events + '</div>'
            + '<div class="empty-title">No matching ops events</div>'
            + '<div class="empty-desc">Log an operational event or wait for agents to emit telemetry to <code class="mono">/v1/ops/events</code>.</div>'
            + '<button type="button" class="btn btn-primary btn-sm" id="events-empty-new">' + ICONS.plus + '<span>Log Event</span></button>'
            + '</div>');

    document.getElementById('event-type-select').onchange = function () {
      state.eventTypeFilter = this.value;
      loadEvents().then(function () { if (state.view === 'events') renderEvents(body); });
    };
    document.getElementById('event-search-input').oninput = function () {
      state.eventQuery = this.value;
      var pos = this.selectionStart;
      renderEvents(body);
      var inp = document.getElementById('event-search-input');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    };
    document.getElementById('event-auto-btn').onclick = function () {
      state.autoRefresh = !state.autoRefresh;
      renderEvents(body);
    };
    var emptyBtn = document.getElementById('events-empty-new');
    if (emptyBtn) emptyBtn.onclick = openNewEventModal;

    var toggles = body.querySelectorAll('[data-ev-toggle]');
    for (var j = 0; j < toggles.length; j++) {
      toggles[j].onclick = function () {
        var k = this.getAttribute('data-ev-toggle');
        state.expandedEventIds[k] = !state.expandedEventIds[k];
        renderEvents(body);
      };
    }
  }

  /* ---------- MCP SETUP ---------- */
  function renderMcp(body) {
    var snippets = {
      claude: JSON.stringify({
        mcpServers: {
          bloodboard: {
            type: 'http',
            url: 'https://snxwboard.app/mcp',
            headers: {
              Authorization: 'Bearer <YOUR_BLOODBOARD_API_KEY>'
            }
          }
        }
      }, null, 2),
      jsonrpc: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
        params: {}
      }, null, 2),
      curl: 'curl -sS https://snxwboard.app/mcp \\\\\\n'
        + '  -H "Authorization: Bearer $BLOODBOARD_API_KEY" \\\\\\n'
        + '  -H "Content-Type: application/json" \\\\\\n'
        + '  -d \\\'{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}\\\''
    };
    var activeSnippet = snippets[state.mcpSnippetTab] || snippets.claude;

    body.innerHTML =
      '<div class="mcp-endpoint-box">'
      + '<div>'
      + '<div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:0.06em">Streamable HTTP MCP Endpoint</div>'
      + '<div class="mono" style="font-size:15px;font-weight:700;color:var(--text);margin-top:2px">https://snxwboard.app/mcp</div>'
      + '</div>'
      + '<button type="button" class="btn btn-primary btn-sm" id="mcp-copy-url">' + ICONS.copy + '<span>Copy URL</span></button>'
      + '</div>'
      + '<section class="card" style="margin-bottom:16px">'
      + '<div class="card-header">'
      + '<div class="seg-pills">'
      + '<button type="button" class="seg-pill' + (state.mcpSnippetTab === 'claude' ? ' active' : '') + '" data-mtab="claude">Claude / Cursor JSON</button>'
      + '<button type="button" class="seg-pill' + (state.mcpSnippetTab === 'jsonrpc' ? ' active' : '') + '" data-mtab="jsonrpc">JSON-RPC Payload</button>'
      + '<button type="button" class="seg-pill' + (state.mcpSnippetTab === 'curl' ? ' active' : '') + '" data-mtab="curl">cURL Smoke Test</button>'
      + '</div>'
      + '<button type="button" class="btn btn-sm" id="mcp-copy-snippet">' + ICONS.copy + '<span>Copy Snippet</span></button>'
      + '</div>'
      + '<pre class="code-block">' + esc(activeSnippet) + '</pre>'
      + '<div style="margin-top:10px;font-size:11.5px;color:var(--dim)">Authenticate headless clients with <code class="mono">Authorization: Bearer &lt;BLOODBOARD_API_KEY&gt;</code>. Never commit real tokens into repositories.</div>'
      + '</section>'
      + '<section class="card">'
      + '<div class="card-header"><span class="card-title">Registered MCP Tools (20)</span><span class="card-meta">Backed directly by Cloudflare D1</span></div>'
      + '<div class="tools-grid">'
      + MCP_TOOLS.map(function (t) {
          return '<div class="tool-card"><div class="tool-name">' + esc(t.name) + '</div><div class="tool-desc">' + esc(t.desc) + '</div></div>';
        }).join('')
      + '</div>'
      + '</section>';

    document.getElementById('mcp-copy-url').onclick = function () { copyText('https://snxwboard.app/mcp', 'Copied https://snxwboard.app/mcp'); };
    document.getElementById('mcp-copy-snippet').onclick = function () { copyText(activeSnippet, 'Copied MCP snippet'); };
    var tabs = body.querySelectorAll('[data-mtab]');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].onclick = function () { state.mcpSnippetTab = this.getAttribute('data-mtab'); renderMcp(body); };
    }
  }

  /* ---------- MODALS ---------- */
  function closeModal() {
    var root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    state.modal = null;
  }

  function openModal(title, bodyHtml, footHtml, onMount) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML =
      '<div class="modal-backdrop" id="modal-backdrop">'
      + '<div class="modal-card" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">'
      + '<div class="modal-head"><span class="modal-title">' + esc(title) + '</span><button type="button" class="btn btn-ghost btn-icon" id="modal-close-x" aria-label="Close">' + ICONS.close + '</button></div>'
      + '<div class="modal-body">' + bodyHtml + '</div>'
      + '<div class="modal-foot">' + footHtml + '</div>'
      + '</div>'
      + '</div>';
    document.getElementById('modal-close-x').onclick = closeModal;
    document.getElementById('modal-backdrop').addEventListener('click', function (ev) {
      if (ev.target.id === 'modal-backdrop') closeModal();
    });
    if (onMount) onMount();
  }

  function openNewTaskModal() {
    var projOpts = '<option value="">None</option>' + state.projects.map(function (p) {
      var id = p.id || p.slug || p.name;
      return '<option value="' + esc(id) + '">' + esc(p.name || p.title || id) + '</option>';
    }).join('');
    openModal(
      'New Company Task',
      '<div class="field-group"><label class="field-label" for="mt-title">Title</label><input class="input" id="mt-title" placeholder="Ship D1 migration audit" autofocus /></div>'
      + '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mt-project">Project</label><select class="select" id="mt-project">' + projOpts + '</select></div>'
      + '<div class="field-group"><label class="field-label" for="mt-priority">Priority</label><select class="select" id="mt-priority"><option value="normal">normal</option><option value="high">high</option><option value="low">low</option></select></div>'
      + '</div>'
      + '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mt-stage">Stage</label><select class="select" id="mt-stage"><option value="todo">todo</option><option value="doing">doing</option><option value="blocked">blocked</option><option value="review">review</option><option value="done">done</option></select></div>'
      + '<div class="field-group"><label class="field-label" for="mt-owner">Owner / Assignee</label><input class="input" id="mt-owner" placeholder="optional" /></div>'
      + '</div>'
      + '<div class="field-group"><label class="field-label" for="mt-note">Notes / Description</label><textarea class="textarea" id="mt-note" placeholder="Acceptance criteria, links, or context…"></textarea></div>',
      '<button type="button" class="btn" id="mt-cancel">Cancel</button><button type="button" class="btn btn-primary" id="mt-submit">Create Task</button>',
      function () {
        document.getElementById('mt-cancel').onclick = closeModal;
        document.getElementById('mt-submit').onclick = function () {
          var title = document.getElementById('mt-title').value.trim();
          if (!title) { toast('Task title is required', 'warn'); return; }
          var btn = this;
          btn.disabled = true;
          apiFetch('/v1/tasks', {
            method: 'POST',
            body: {
              title: title,
              project_id: document.getElementById('mt-project').value || undefined,
              company_id: document.getElementById('mt-project').value || undefined,
              priority: document.getElementById('mt-priority').value,
              stage: document.getElementById('mt-stage').value,
              status: document.getElementById('mt-stage').value,
              owner: document.getElementById('mt-owner').value.trim() || undefined,
              note: document.getElementById('mt-note').value.trim() || ''
            }
          }).then(function (res) {
            if (res.ok) {
              closeModal();
              toast('Task created', 'ok');
              loadTasks().then(function () { if (state.view === 'tasks' || state.view === 'overview') renderActiveView(); });
            } else {
              toast((res.data && (res.data.error || res.data.message)) || ('Create failed (HTTP ' + res.status + ')'), 'err');
            }
          }).finally(function () { btn.disabled = false; });
        };
      }
    );
  }

  function openNewRunModal() {
    openModal(
      'Launch Agent Run',
      '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mr-agent">Agent / Worker</label><input class="input mono" id="mr-agent" placeholder="deepseek-v4.1-flash" /></div>'
      + '<div class="field-group"><label class="field-label" for="mr-tier">Tier</label><select class="select" id="mr-tier"><option value="standard">standard</option><option value="lite">lite</option><option value="heavy">heavy</option></select></div>'
      + '</div>'
      + '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mr-repo">Repo</label><input class="input mono" id="mr-repo" placeholder="bloodboard" /></div>'
      + '<div class="field-group"><label class="field-label" for="mr-branch">Branch</label><input class="input mono" id="mr-branch" placeholder="main" /></div>'
      + '</div>'
      + '<div class="field-group"><label class="field-label" for="mr-card">Task / Card ID (optional)</label><input class="input mono" id="mr-card" placeholder="task-..." /></div>'
      + '<div class="field-group"><label class="field-label" for="mr-prompt">Prompt / Instructions</label><textarea class="textarea" id="mr-prompt" placeholder="Describe the concrete task for this agent run…"></textarea></div>',
      '<button type="button" class="btn" id="mr-cancel">Cancel</button><button type="button" class="btn btn-primary" id="mr-submit">Create Run</button>',
      function () {
        document.getElementById('mr-cancel').onclick = closeModal;
        document.getElementById('mr-submit').onclick = function () {
          var agent = document.getElementById('mr-agent').value.trim();
          if (!agent) { toast('Agent name is required', 'warn'); return; }
          var btn = this;
          btn.disabled = true;
          apiFetch('/v1/runs', {
            method: 'POST',
            body: {
              agent: agent,
              tier: document.getElementById('mr-tier').value,
              repo: document.getElementById('mr-repo').value.trim() || undefined,
              branch: document.getElementById('mr-branch').value.trim() || undefined,
              card_id: document.getElementById('mr-card').value.trim() || 'manual',
              prompt: document.getElementById('mr-prompt').value.trim()
            }
          }).then(function (res) {
            if (res.ok) {
              closeModal();
              toast('Run queued', 'ok');
              loadRuns().then(function () { if (state.view === 'runs' || state.view === 'overview') renderActiveView(); });
            } else {
              toast((res.data && (res.data.error || res.data.message)) || ('Create run failed (HTTP ' + res.status + ')'), 'err');
            }
          }).finally(function () { btn.disabled = false; });
        };
      }
    );
  }

  function openNewEventModal() {
    openModal(
      'Log Ops Event',
      '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="me-type">Event Type</label><input class="input mono" id="me-type" placeholder="deploy.verified" /></div>'
      + '<div class="field-group"><label class="field-label" for="me-source">Source</label><input class="input mono" id="me-source" placeholder="bloodboard-ui" value="bloodboard-ui" /></div>'
      + '</div>'
      + '<div class="field-group"><label class="field-label" for="me-payload">JSON Payload</label><textarea class="textarea mono" id="me-payload">{\\n  "note": ""\\n}</textarea></div>',
      '<button type="button" class="btn" id="me-cancel">Cancel</button><button type="button" class="btn btn-primary" id="me-submit">Emit Event</button>',
      function () {
        document.getElementById('me-cancel').onclick = closeModal;
        document.getElementById('me-submit').onclick = function () {
          var type = document.getElementById('me-type').value.trim();
          if (!type) { toast('Event type is required', 'warn'); return; }
          var rawPayload = document.getElementById('me-payload').value.trim() || '{}';
          var parsed = null;
          try { parsed = JSON.parse(rawPayload); } catch (e) { toast('Payload must be valid JSON', 'warn'); return; }
          var btn = this;
          btn.disabled = true;
          apiFetch('/v1/ops/events', {
            method: 'POST',
            body: {
              type: type,
              source: document.getElementById('me-source').value.trim() || 'bloodboard-ui',
              payload: parsed
            }
          }).then(function (res) {
            if (res.ok) {
              closeModal();
              toast('Ops event recorded', 'ok');
              loadEvents().then(function () { if (state.view === 'events' || state.view === 'overview') renderActiveView(); });
            } else {
              toast((res.data && (res.data.error || res.data.message)) || ('Emit failed (HTTP ' + res.status + ')'), 'err');
            }
          }).finally(function () { btn.disabled = false; });
        };
      }
    );
  }

  /* ---------- GLOBAL QUICK CAPTURE MODAL (N / + Capture) ---------- */
  function openQuickCaptureModal(defaultKind) {
    if (!state.user) return;
    closeCmdPalette();
    if (defaultKind === 'note' || defaultKind === 'task' || defaultKind === 'card') {
      state.captureKind = defaultKind;
    }
    var kind = state.captureKind || 'note';
    var projOpts = '<option value="">None / General</option>' + (state.projects || []).map(function (p) {
      var pid = p.id || p.slug || p.name;
      return '<option value="' + esc(pid) + '">' + esc(p.name || p.title || pid) + '</option>';
    }).join('');

    function renderCaptureBody() {
      var k = state.captureKind || 'note';
      var extraFields = '';
      if (k === 'note') {
        extraFields =
          '<div class="field-group"><label class="field-label" for="qc-tags">Tags (comma-separated, optional)</label><input class="input mono input-sm" id="qc-tags" placeholder="brain, ops, spec" /></div>'
          + '<div class="field-group"><label class="field-label" for="qc-body">Note Body (Markdown)</label><textarea class="textarea" id="qc-body" placeholder="Capture context, decisions, or links…"></textarea></div>';
      } else if (k === 'task') {
        extraFields =
          '<div class="field-row">'
          + '<div class="field-group"><label class="field-label" for="qc-project">Project</label><select class="select" id="qc-project">' + projOpts + '</select></div>'
          + '<div class="field-group"><label class="field-label" for="qc-priority">Priority</label><select class="select" id="qc-priority"><option value="normal">normal</option><option value="high">high</option><option value="low">low</option></select></div>'
          + '</div>'
          + '<div class="field-group"><label class="field-label" for="qc-owner">Owner (optional)</label><input class="input input-sm" id="qc-owner" placeholder="optional assignee" /></div>'
          + '<div class="field-group"><label class="field-label" for="qc-body">Notes / Acceptance Criteria</label><textarea class="textarea" id="qc-body" placeholder="Concrete next step…"></textarea></div>';
      } else {
        extraFields =
          '<div class="field-row">'
          + '<div class="field-group"><label class="field-label" for="qc-project">Project</label><select class="select" id="qc-project">' + projOpts + '</select></div>'
          + '<div class="field-group"><label class="field-label" for="qc-stage">Stage</label><select class="select" id="qc-stage"><option value="todo">Backlog (todo)</option><option value="ready">Ready</option><option value="running">Running</option><option value="review">Review</option><option value="blocked">Blocked</option></select></div>'
          + '</div>'
          + '<div class="field-row">'
          + '<div class="field-group"><label class="field-label" for="qc-priority">Priority</label><select class="select" id="qc-priority"><option value="normal">normal</option><option value="high">high</option><option value="urgent">urgent</option><option value="low">low</option></select></div>'
          + '<div class="field-group"><label class="field-label" for="qc-assignee">Assignee Handle</label><input class="input mono input-sm" id="qc-assignee" placeholder="@builder-1" /></div>'
          + '</div>'
          + '<div class="field-group"><label class="field-label" for="qc-body">Description</label><textarea class="textarea" id="qc-body" placeholder="Card details, repo/branch, or definition of done…"></textarea></div>';
      }

      return '<div class="capture-kinds" role="tablist" aria-label="Capture target">'
        + '<button type="button" class="capture-kind-btn' + (k === 'note' ? ' active' : '') + '" data-qc-kind="note"><span class="capture-kind-title">' + ICONS.brain + '<span>Brain Note</span></span><span class="capture-kind-sub">Shared Brain doc</span></button>'
        + '<button type="button" class="capture-kind-btn' + (k === 'task' ? ' active' : '') + '" data-qc-kind="task"><span class="capture-kind-title">' + ICONS.tasks + '<span>Company Task</span></span><span class="capture-kind-sub">company_tasks row</span></button>'
        + '<button type="button" class="capture-kind-btn' + (k === 'card' ? ' active' : '') + '" data-qc-kind="card"><span class="capture-kind-title">' + ICONS.board + '<span>Delivery Card</span></span><span class="capture-kind-sub">Kanban card</span></button>'
        + '</div>'
        + '<div class="field-group"><label class="field-label" for="qc-title">Title</label><input class="input" id="qc-title" placeholder="' + (k === 'note' ? 'Decision memo: ...' : (k === 'task' ? 'File GSTR-3B for ...' : 'Ship webhook retry guard')) + '" autofocus /></div>'
        + '<div id="qc-dynamic-fields" style="display:flex;flex-direction:column;gap:12px">' + extraFields + '</div>';
    }

    function mountCaptureHandlers() {
      var kindBtns = document.querySelectorAll('[data-qc-kind]');
      for (var i = 0; i < kindBtns.length; i++) {
        kindBtns[i].onclick = function () {
          var prevTitle = (document.getElementById('qc-title') || {}).value || '';
          var prevBody = (document.getElementById('qc-body') || {}).value || '';
          state.captureKind = this.getAttribute('data-qc-kind');
          var bodySlot = document.querySelector('#modal-backdrop .modal-body');
          if (bodySlot) {
            bodySlot.innerHTML = renderCaptureBody();
            var tEl = document.getElementById('qc-title');
            var bEl = document.getElementById('qc-body');
            if (tEl) { tEl.value = prevTitle; tEl.focus(); }
            if (bEl) bEl.value = prevBody;
            mountCaptureHandlers();
          }
          var subBtn = document.getElementById('qc-submit');
          if (subBtn) subBtn.textContent = 'Capture ' + (state.captureKind === 'note' ? 'Note' : (state.captureKind === 'task' ? 'Task' : 'Card'));
        };
      }
      var cancelBtn = document.getElementById('qc-cancel');
      if (cancelBtn) cancelBtn.onclick = closeModal;
      var submitBtn = document.getElementById('qc-submit');
      if (submitBtn) submitBtn.onclick = function () {
        var titleEl = document.getElementById('qc-title');
        var title = titleEl ? titleEl.value.trim() : '';
        if (!title) { toast('Title is required', 'warn'); if (titleEl) titleEl.focus(); return; }
        var k = state.captureKind || 'note';
        var bodyTxt = (document.getElementById('qc-body') || {}).value || '';
        var payload = { kind: k, type: k, title: title, body: bodyTxt.trim(), description: bodyTxt.trim(), note: bodyTxt.trim() };
        if (k === 'note') {
          var tagsRaw = (document.getElementById('qc-tags') || {}).value || '';
          payload.tags = parseTags(tagsRaw);
        } else if (k === 'task') {
          var pVal = (document.getElementById('qc-project') || {}).value || '';
          if (pVal) { payload.project_id = pVal; payload.company_id = pVal; }
          payload.priority = (document.getElementById('qc-priority') || {}).value || 'normal';
          var own = (document.getElementById('qc-owner') || {}).value || '';
          if (own.trim()) payload.owner = own.trim();
        } else {
          var cpVal = (document.getElementById('qc-project') || {}).value || '';
          if (cpVal) payload.project_id = cpVal;
          payload.status = (document.getElementById('qc-stage') || {}).value || 'todo';
          payload.stage = payload.status;
          payload.priority = (document.getElementById('qc-priority') || {}).value || 'normal';
          var asg = (document.getElementById('qc-assignee') || {}).value || '';
          if (asg.trim()) payload.assignee = asg.trim();
        }
        var btn = this;
        btn.disabled = true;
        btn.textContent = 'Saving…';
        apiFetch('/v1/capture', { method: 'POST', body: payload }).then(function (res) {
          if (res.ok) {
            closeModal();
            var label = k === 'note' ? 'Brain Note' : (k === 'task' ? 'Company Task' : 'Delivery Card');
            toast('Captured ' + label + ': ' + title, 'ok');
            var after = [loadSummary()];
            if (k === 'note') after.push(loadDocs());
            else if (k === 'task') after.push(loadTasks());
            else {
              if (typeof loadCards === 'function') after.push(loadCards());
              if (typeof loadFactory === 'function') after.push(loadFactory());
            }
            return Promise.all(after).then(function () {
              updateSidebarBadges();
              renderActiveView();
            });
          }
          toast((res.data && (res.data.error || res.data.message)) || ('Capture failed (HTTP ' + res.status + ')'), 'err');
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Capture ' + (k === 'note' ? 'Note' : (k === 'task' ? 'Task' : 'Card'));
        });
      };
    }

    openModal(
      'Quick Capture',
      renderCaptureBody(),
      '<span class="pane-subtitle" style="margin-right:auto">POST /v1/capture</span><button type="button" class="btn" id="qc-cancel">Cancel</button><button type="button" class="btn btn-primary" id="qc-submit">Capture ' + (kind === 'note' ? 'Note' : (kind === 'task' ? 'Task' : 'Card')) + '</button>',
      function () {
        mountCaptureHandlers();
        var t = document.getElementById('qc-title');
        if (t) t.focus();
      }
    );
  }

  /* ---------- GLOBAL CTRL/CMD+K COMMAND PALETTE ---------- */
  function fuzzyScore(query, text) {
    var q = String(query || '').toLowerCase().trim();
    var t = String(text || '').toLowerCase();
    if (!q) return 1;
    if (!t) return -1;
    if (t === q) return 1000;
    if (t.indexOf(q) === 0) return 500 + (100 - Math.min(100, t.length));
    var idx = t.indexOf(q);
    if (idx >= 0) return 260 - Math.min(160, idx);
    var qi = 0;
    var score = 0;
    var streak = 0;
    for (var ti = 0; ti < t.length && qi < q.length; ti++) {
      if (t[ti] === q[qi]) {
        qi++;
        streak++;
        score += 4 + streak * 3;
        if (ti === 0 || t[ti - 1] === ' ' || t[ti - 1] === '-' || t[ti - 1] === '_') score += 8;
      } else {
        streak = 0;
      }
    }
    return qi === q.length ? score : -1;
  }

  function buildCmdkItems(query) {
    var q = String(query || '').trim();
    var items = [];

    var quickActions = [
      { id: 'act:capture', group: 'Quick Actions', title: 'Quick Capture', sub: 'N', icon: ICONS.zap, keywords: 'capture note task card create new', run: function () { openQuickCaptureModal(); } },
      { id: 'act:task', group: 'Quick Actions', title: 'New Task', sub: 'Company Tasks', icon: ICONS.plus, keywords: 'new task create company', run: function () { openNewTaskModal(); } },
      { id: 'act:doc', group: 'Quick Actions', title: 'New Brain Doc', sub: 'Shared Brain', icon: ICONS.brain, keywords: 'new brain doc document markdown note', run: function () { navigate('brain', true); startNewDocument(); } },
      { id: 'act:card', group: 'Quick Actions', title: 'New Card', sub: 'Delivery Board', icon: ICONS.board, keywords: 'new card kanban delivery', run: function () { if (typeof openNewCardModal === 'function') openNewCardModal('backlog'); } },
      { id: 'act:presets', group: 'Quick Actions', title: 'Compliance Presets', sub: 'GST / TDS / ROC', icon: ICONS.standards, keywords: 'compliance presets gst tds pf esic roc tax india', run: function () { if (typeof openCompliancePresetsModal === 'function') openCompliancePresetsModal(); } },
      { id: 'act:apikey', group: 'Quick Actions', title: 'Generate API Key', sub: 'MCP Token', icon: ICONS.key, keywords: 'generate api key token mcp bb_live', run: function () { if (typeof openNewApiKeyModal === 'function') openNewApiKeyModal(); } },
      { id: 'act:cf', group: 'Quick Actions', title: 'Cloudflare Account (BYO)', sub: 'Integrations', icon: ICONS.cloud, keywords: 'cloudflare byo deploy workers d1 pages connect', run: function () { navigate('settings', true, { settingsTab: 'cloudflare' }); } },
      { id: 'act:refresh', group: 'Quick Actions', title: 'Refresh Live Data', sub: 'D1 Sync', icon: ICONS.refresh, keywords: 'refresh sync reload d1', run: function () { refreshAll(false).then(function () { toast('Synced with D1', 'ok'); }); } },
      { id: 'act:logout', group: 'Quick Actions', title: 'Sign Out', sub: 'Session', icon: ICONS.logout, keywords: 'sign out logout exit', run: function () { performLogout(); } }
    ];

    var viewItems = [
      { id: 'nav:overview', group: 'Views', title: 'Overview', sub: 'Work', icon: ICONS.overview, keywords: 'home dashboard kpi', run: function () { navigate('overview', true); } },
      { id: 'nav:review', group: 'Views', title: 'Review Inbox', sub: 'Work', icon: ICONS.inbox, keywords: 'review queue decide verdict j k a r', run: function () { navigate('review', true); } },
      { id: 'nav:board', group: 'Views', title: 'Delivery Board', sub: 'Work', icon: ICONS.board, keywords: 'kanban board cards columns', run: function () { navigate('board', true); } },
      { id: 'nav:brain', group: 'Views', title: 'Shared Brain', sub: 'Work', icon: ICONS.brain, keywords: 'docs notes markdown wiki knowledge', run: function () { navigate('brain', true); } },
      { id: 'nav:tasks', group: 'Views', title: 'Company Tasks', sub: 'Work', icon: ICONS.tasks, keywords: 'tasks todo lease compliance', run: function () { navigate('tasks', true); } },
      { id: 'nav:matrix', group: 'Views', title: 'Projects & Ship Matrix', sub: 'Work', icon: ICONS.matrix, keywords: 'factory ship matrix projects funnel repos', run: function () { navigate('matrix', true); } },
      { id: 'nav:runs', group: 'Views', title: 'Agent Runs', sub: 'Operations', icon: ICONS.runs, keywords: 'runs worker sandbox agent execution', run: function () { navigate('runs', true); } },
      { id: 'nav:approvals', group: 'Views', title: 'Approvals', sub: 'Operations', icon: ICONS.approvals, keywords: 'approvals gates sign off', run: function () { navigate('approvals', true); } },
      { id: 'nav:events', group: 'Views', title: 'Ops Events', sub: 'Operations', icon: ICONS.events, keywords: 'events logs audit telemetry stream', run: function () { navigate('events', true); } },
      { id: 'nav:fleet', group: 'Views', title: 'Fleet & Schedules', sub: 'Operations', icon: ICONS.fleet, keywords: 'fleet schedules cron workers jobs', run: function () { navigate('fleet', true); } },
      { id: 'nav:standards', group: 'Views', title: 'Standards', sub: 'Workspace', icon: ICONS.standards, keywords: 'standards rules engineering guidelines', run: function () { navigate('standards', true); } },
      { id: 'nav:settings', group: 'Views', title: 'Team & API Keys', sub: 'Workspace', icon: ICONS.team, keywords: 'team members api keys settings cloudflare', run: function () { navigate('settings', true, { settingsTab: 'team' }); } },
      { id: 'nav:mcp', group: 'Views', title: 'MCP Setup', sub: 'Workspace', icon: ICONS.mcp, keywords: 'mcp json rpc claude cursor setup tools', run: function () { navigate('mcp', true); } }
    ];

    function pushMatches(arr, maxEmpty) {
      if (!q) {
        var limit = maxEmpty || arr.length;
        for (var i = 0; i < Math.min(limit, arr.length); i++) items.push(arr[i]);
        return;
      }
      var scored = [];
      for (var j = 0; j < arr.length; j++) {
        var item = arr[j];
        var sc = fuzzyScore(q, item.title + ' ' + (item.keywords || '') + ' ' + (item.sub || ''));
        if (sc > 0) scored.push({ item: item, score: sc });
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      for (var s = 0; s < scored.length; s++) items.push(scored[s].item);
    }

    pushMatches(quickActions);
    pushMatches(viewItems);

    var docItems = [];
    for (var d = 0; d < (state.docs || []).length; d++) {
      (function (doc) {
        var tags = parseTags(doc.tags).join(' ');
        docItems.push({
          id: 'doc:' + doc.id,
          group: 'Shared Brain Docs (' + state.docs.length + ')',
          title: doc.title || doc.name || doc.id,
          sub: doc.slug || doc.id,
          icon: ICONS.brain,
          keywords: tags + ' ' + String(doc.slug || '') + ' ' + String(doc.id || ''),
          run: function () {
            navigate('brain', true);
            selectDocument(doc, false);
          }
        });
      })(state.docs[d]);
    }
    pushMatches(docItems, 8);
    if (q) {
      var stdItems = [];
      for (var st = 0; st < (state.standards || []).length; st++) {
        (function (std) {
          stdItems.push({
            id: 'std:' + std.id,
            group: 'Standards',
            title: std.title || std.name || std.id,
            sub: 'Standard',
            icon: ICONS.standards,
            keywords: parseTags(std.tags).join(' ') + ' ' + String(std.category || ''),
            run: function () {
              navigate('brain', true);
              selectDocument(std, true);
            }
          });
        })(state.standards[st]);
      }
      pushMatches(stdItems, 6);
    }
    return q ? items.slice(0, 32) : items;
  }

  function closeCmdPalette() {
    state.cmdkOpen = false;
    var root = document.getElementById('cmdk-root');
    if (root) root.innerHTML = '';
  }

  function openCmdPalette() {
    if (!state.user) return;
    closeModal();
    state.cmdkOpen = true;
    state.cmdkQuery = '';
    state.cmdkIndex = 0;
    renderCmdPalette(true);
  }

  function renderCmdPalette(focusInput) {
    var root = document.getElementById('cmdk-root');
    if (!root || !state.cmdkOpen) return;
    var items = buildCmdkItems(state.cmdkQuery);
    if (state.cmdkIndex >= items.length) state.cmdkIndex = Math.max(0, items.length - 1);

    var listHtml = '';
    if (!items.length) {
      listHtml = '<div class="cmdk-empty">No views, actions, or Shared Brain docs matched &ldquo;' + esc(state.cmdkQuery) + '&rdquo;.</div>';
    } else {
      var lastGroup = '';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.group !== lastGroup) {
          lastGroup = it.group;
          listHtml += '<div class="cmdk-group-label">' + esc(lastGroup) + '</div>';
        }
        listHtml += '<button type="button" class="cmdk-item' + (i === state.cmdkIndex ? ' active' : '') + '" data-cmdk-idx="' + i + '">'
          + '<span class="cmdk-item-left"><span class="cmdk-item-icon">' + (it.icon || '') + '</span><span class="cmdk-item-title truncate">' + esc(it.title) + '</span></span>'
          + '<span class="cmdk-item-sub mono">' + esc(it.sub || '') + '</span>'
          + '</button>';
      }
    }

    var existingInput = document.getElementById('cmdk-input');
    if (existingInput && !focusInput) {
      var listEl = document.getElementById('cmdk-list');
      if (listEl) listEl.innerHTML = listHtml;
    } else {
      root.innerHTML =
        '<div class="cmdk-backdrop" id="cmdk-backdrop">'
        + '<div class="cmdk-card" role="dialog" aria-modal="true" aria-label="Command Palette">'
        + '<div class="cmdk-input-wrap">'
        + ICONS.search
        + '<input class="cmdk-input" id="cmdk-input" type="search" placeholder="Jump to view, Shared Brain doc, or action…" value="' + esc(state.cmdkQuery) + '" autocomplete="off" />'
        + '<span class="cmd-trigger-kbd">ESC</span>'
        + '</div>'
        + '<div class="cmdk-list" id="cmdk-list">' + listHtml + '</div>'
        + '<div class="cmdk-foot">'
        + '<span><span class="cmd-trigger-kbd">&uarr;&darr;</span> navigate &nbsp; <span class="cmd-trigger-kbd">&crarr;</span> run</span>'
        + '<span class="mono">' + state.docs.length + ' docs indexed</span>'
        + '</div>'
        + '</div>'
        + '</div>';

      document.getElementById('cmdk-backdrop').addEventListener('click', function (ev) {
        if (ev.target.id === 'cmdk-backdrop') closeCmdPalette();
      });
      var inp = document.getElementById('cmdk-input');
      inp.addEventListener('input', function () {
        state.cmdkQuery = this.value;
        state.cmdkIndex = 0;
        renderCmdPalette(false);
      });
      inp.addEventListener('keydown', function (ev) {
        var curItems = buildCmdkItems(state.cmdkQuery);
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          if (curItems.length) {
            state.cmdkIndex = (state.cmdkIndex + 1) % curItems.length;
            renderCmdPalette(false);
            var actDown = document.querySelector('#cmdk-list .cmdk-item.active');
            if (actDown && actDown.scrollIntoView) actDown.scrollIntoView({ block: 'nearest' });
          }
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          if (curItems.length) {
            state.cmdkIndex = (state.cmdkIndex - 1 + curItems.length) % curItems.length;
            renderCmdPalette(false);
            var actUp = document.querySelector('#cmdk-list .cmdk-item.active');
            if (actUp && actUp.scrollIntoView) actUp.scrollIntoView({ block: 'nearest' });
          }
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          var picked = curItems[state.cmdkIndex];
          if (picked && picked.run) {
            closeCmdPalette();
            picked.run();
          }
        }
      });
      inp.focus();
    }

    var rowBtns = document.querySelectorAll('#cmdk-list [data-cmdk-idx]');
    for (var r = 0; r < rowBtns.length; r++) {
      rowBtns[r].addEventListener('mouseenter', function () {
        var idx = Number(this.getAttribute('data-cmdk-idx'));
        if (idx === state.cmdkIndex) return;
        state.cmdkIndex = idx;
        var all = document.querySelectorAll('#cmdk-list .cmdk-item');
        for (var k = 0; k < all.length; k++) all[k].classList.toggle('active', k === idx);
      });
      rowBtns[r].addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-cmdk-idx'));
        var chosen = items[idx];
        if (chosen && chosen.run) {
          closeCmdPalette();
          chosen.run();
        }
      });
    }
  }

${EXTRA_VIEWS_SCRIPT}

  /* ---------- ROOT ---------- */
  function renderRoot() {
    if (state.user) renderShell();
    else renderLogin();
  }

  window.addEventListener('popstate', function () {
    var p = window.location.pathname;
    var next = PATH_TO_VIEW[p] || 'overview';
    if (p === '/cloudflare') state.settingsTab = 'cloudflare';
    else if (p === '/keys' || p === '/api-keys') state.settingsTab = 'keys';
    else if (p === '/team') state.settingsTab = 'team';
    else if (p === '/standards') state.settingsTab = 'standards';
    if (state.user) navigate(next, false);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (state.cmdkOpen) { closeCmdPalette(); return; }
      closeModal();
      var sb = document.getElementById('sidebar');
      var bd = document.getElementById('sidebar-backdrop');
      if (sb) sb.classList.remove('open');
      if (bd) bd.classList.remove('open');
      return;
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k' && state.user) {
      ev.preventDefault();
      if (state.cmdkOpen) closeCmdPalette();
      else openCmdPalette();
      return;
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 's' && state.user && state.view === 'brain' && state.activeDocId && state.docScope === 'docs') {
      ev.preventDefault();
      saveCurrentDocument();
      return;
    }
    if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && ev.key === 'n' && state.user && !state.cmdkOpen && !document.getElementById('modal-backdrop')) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !(ev.target && ev.target.isContentEditable)) {
        ev.preventDefault();
        openQuickCaptureModal();
      }
    }
  });

  /* Boot */
  renderRoot();
  if (state.user) {
    refreshAll(false);
  } else if (state.apiToken) {
    apiFetch('/auth/me').then(function (res) {
      if (res.ok && res.data && res.data.authenticated && res.data.user) {
        state.user = res.data.user;
        renderRoot();
        refreshAll(false);
      } else {
        state.apiToken = '';
        try { window.sessionStorage.removeItem(TOKEN_STORAGE_KEY); } catch (e) {}
      }
    }).catch(function () {});
  }

  setInterval(function () {
    if (state.user && state.autoRefresh && !document.hidden) {
      refreshCurrentView();
    }
  }, 20000);
})();
`;

export function renderAppHtml(opts: RenderAppOptions): string {
  const boot = safeJsonForScript({
    providers: {
      github: Boolean(opts.providers?.github),
      google: Boolean(opts.providers?.google),
      vercel: Boolean(opts.providers?.vercel),
    },
    user: opts.user ?? null,
  });

  const cookieBanner = renderCookieConsentBundle();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>BloodBoard — by SnxwFairies</title>
<link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}" />
<style>${STYLES}</style>
<style id="bb-extra-views-styles">${EXTRA_VIEWS_STYLES}</style>
<style id="bb-cookie-consent-styles">${cookieBanner.css}</style>
</head>
<body>
<div id="app"></div>
<div id="toast-stack" class="toast-stack" aria-live="polite"></div>
${cookieBanner.html}
<script>window.__BB_BOOT__ = ${boot};</script>
<script>${CLIENT_SCRIPT}</script>
<script>${cookieBanner.script}</script>
</body>
</html>`;
}
