/**
 * Bloodboard Extra Power Views Module
 * -----------------------------------
 * Modular vanilla JS + CSS fragment embedded into `ui.ts` to provide full
 * SnxwBoard parity views with zero external CDNs, strict `esc()` XSS escaping,
 * and Obsidian (#0B0F17) + Crimson (#EF4444) visual craft.
 *
 * Exported JS functions (global inside `ui.ts` client script IIFE):
 *  - renderReviewInbox(body)
 *  - renderDeliveryBoard(body)
 *  - renderShipMatrix(body)
 *  - renderFleetSchedules(body)
 *  - renderStandardsSettings(body)
 *  - openCompliancePresetsModal(defaultProjectId)
 *  - openNewCardModal(defaultStage)
 *  - openNewApiKeyModal()
 *  - setSettingsTab(tab)
 *  - loadExtraData()
 *  - loadCards(), loadFactory(), loadFleet(), loadSchedules(), loadTeam(), loadApiKeys(), loadCloudflareIntegration()
 *  - reviewInboxPendingCount()
 *  - handleReviewInboxKeydown(ev)
 */

export const EXTRA_VIEWS_STYLES = `
/* ---------- EXTRA VIEWS (SNXWBOARD PARITY) ---------- */
.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 19px;
  padding: 0 5px;
  border-radius: 4px;
  border: 1px solid var(--border-hover);
  background: var(--bg-subtle);
  box-shadow: inset 0 -1px 0 rgba(0, 0, 0, 0.45);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 600;
  color: var(--text-2);
  line-height: 1;
}
.hotkey-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: rgba(13, 19, 30, 0.72);
  font-size: 11px;
  color: var(--muted);
}
.hotkey-item { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }

/* Review Inbox */
.review-split {
  display: grid;
  grid-template-columns: minmax(270px, 340px) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.review-queue {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: calc(100vh - 210px);
  overflow-y: auto;
  padding-right: 2px;
}
.review-item {
  width: 100%;
  text-align: left;
  padding: 11px 12px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--surface);
  transition: border-color 120ms ease, background 120ms ease, box-shadow 120ms ease;
}
.review-item:hover { border-color: var(--border-hover); background: var(--surface-elev); }
.review-item.active {
  border-color: var(--accent-line);
  background: var(--surface-elev);
  box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.14);
}
.review-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.review-item-title { margin-top: 6px; font-size: 13px; font-weight: 600; color: var(--text); line-height: 1.35; }
.review-item-meta { margin-top: 6px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 11px; color: var(--dim); }
.review-detail {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.review-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}
.review-detail-title { font-size: 17px; font-weight: 700; letter-spacing: -0.02em; color: var(--text); }
.verdict-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.diff-box {
  background: #070A10;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 0;
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 1.55;
  overflow-x: auto;
  max-height: 280px;
}
.diff-line { padding: 0 12px; white-space: pre; color: #CBD5E1; }
.diff-line.add { background: rgba(16, 185, 129, 0.13); color: #A7F3D0; }
.diff-line.del { background: rgba(239, 68, 68, 0.14); color: #FECACA; }
.diff-line.hunk { background: rgba(56, 189, 248, 0.1); color: #7DD3FC; }
.review-actions-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
}
.review-check {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
  user-select: none;
}
.review-check input[type="checkbox"] { accent-color: var(--accent); width: 14px; height: 14px; cursor: pointer; }

/* Delivery Board Kanban */
.kanban-board {
  display: grid;
  grid-template-columns: repeat(5, minmax(230px, 1fr));
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 10px;
  align-items: start;
}
.kanban-col {
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  min-height: 360px;
  max-height: calc(100vh - 205px);
}
.kanban-col-head {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kanban-col-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: -0.01em;
}
.kanban-col-body {
  padding: 9px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  flex: 1;
}
.kanban-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  transition: border-color 120ms ease, background 120ms ease;
}
.kanban-card:hover { border-color: var(--border-hover); background: var(--surface-elev); }
.kanban-card.stage-blocked { border-left: 2px solid var(--accent); }
.kanban-card.stage-review { border-left: 2px solid var(--amber); }
.kanban-card.stage-running { border-left: 2px solid var(--sky); }
.kanban-card.stage-done { border-left: 2px solid var(--emerald); }
.kanban-card-title { font-size: 12.5px; font-weight: 600; color: var(--text); line-height: 1.35; cursor: pointer; }
.kanban-card-title:hover { color: #FCA5A5; }
.kanban-card-sum { font-size: 11.5px; color: var(--muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.kanban-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
}
.kanban-move-group { display: inline-flex; align-items: center; gap: 4px; }
.kanban-arrow {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  color: var(--muted);
  font-size: 11px;
  display: inline-grid;
  place-items: center;
}
.kanban-arrow:hover:not(:disabled) { border-color: var(--accent-line); color: var(--text); background: var(--surface-active); }
.kanban-empty {
  padding: 20px 10px;
  text-align: center;
  font-size: 11.5px;
  color: var(--dim);
  border: 1px dashed var(--border);
  border-radius: 8px;
}

/* Ship Matrix & Factory Funnel */
.funnel-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
.funnel-step {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 12px 13px;
  text-align: left;
  transition: border-color 120ms ease, background 120ms ease;
}
.funnel-step:hover { border-color: var(--border-hover); background: var(--surface-elev); }
.funnel-label { font-size: 11px; font-weight: 600; color: var(--muted); display: flex; align-items: center; justify-content: space-between; }
.funnel-count { margin-top: 5px; font-size: 22px; font-weight: 700; color: var(--text); font-variant-numeric: tabular-nums; line-height: 1.1; }
.funnel-track { margin-top: 8px; height: 5px; border-radius: 999px; background: rgba(148, 163, 184, 0.14); overflow: hidden; }
.funnel-fill { height: 100%; border-radius: 999px; transition: width 240ms ease; }
.funnel-pct { margin-top: 4px; font-size: 10.5px; color: var(--dim); font-family: var(--mono); }

.data-table-wrap {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow-x: auto;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 12px;
  min-width: 680px;
}
.data-table th {
  padding: 10px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  background: var(--bg-subtle);
  white-space: nowrap;
}
.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-2);
  vertical-align: middle;
}
.data-table tbody tr:last-child td { border-bottom: none; }
.data-table tbody tr:hover td { background: rgba(255, 255, 255, 0.025); }
.num-cell { text-align: right; font-family: var(--mono); font-variant-numeric: tabular-nums; }
.matrix-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 21px;
  padding: 0 7px;
  border-radius: 6px;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.matrix-num.zero { color: var(--dim); background: transparent; }

/* Ops Timeline */
.ops-timeline {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0;
  padding-left: 20px;
}
.ops-timeline::before {
  content: '';
  position: absolute;
  left: 6px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: var(--border-hover);
}
.tl-item {
  position: relative;
  padding: 8px 0 10px 12px;
  border-bottom: 1px solid var(--border-subtle);
}
.tl-item:last-child { border-bottom: none; }
.tl-node {
  position: absolute;
  left: -17px;
  top: 13px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--sky);
  border: 2px solid var(--surface);
  box-shadow: 0 0 0 1px var(--border-hover);
}
.tl-node.err { background: var(--accent); }
.tl-node.ok { background: var(--emerald); }
.tl-node.warn { background: var(--amber); }
.tl-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.tl-summary { margin-top: 3px; font-size: 12px; color: var(--text-2); }

/* Fleet Cards */
.fleet-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}
.fleet-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.fleet-card-meta {
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  padding: 7px 9px;
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* API Key Copy-Once Banner */
.secret-banner {
  border: 1px solid var(--accent-line);
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.12), rgba(17, 24, 39, 0.92));
  border-radius: var(--radius);
  padding: 14px 16px;
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.secret-banner-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.secret-banner-title { font-size: 13px; font-weight: 700; color: #FECACA; display: inline-flex; align-items: center; gap: 7px; }
.secret-key-box {
  background: #070A10;
  border: 1px solid var(--accent-line);
  border-radius: 7px;
  padding: 9px 12px;
  font-family: var(--mono);
  font-size: 12px;
  color: #F9FAFB;
  word-break: break-all;
  user-select: all;
}

/* Compliance Presets */
.preset-packs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
.preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.preset-card {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-subtle);
  cursor: pointer;
  transition: border-color 110ms ease, background 110ms ease;
}
.preset-card:hover { border-color: var(--border-hover); background: var(--surface-elev); }
.preset-card.selected { border-color: var(--accent-line); background: var(--accent-soft); }
.preset-card input[type="checkbox"] { margin-top: 2px; accent-color: var(--accent); width: 14px; height: 14px; flex-shrink: 0; }
.preset-name { font-size: 12.5px; font-weight: 600; color: var(--text); display: block; line-height: 1.25; }
.preset-meta { font-size: 10.5px; color: var(--muted); display: block; margin-top: 2px; font-family: var(--mono); }

.inline-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
  align-items: end;
}
.modal-card.wide { max-width: 680px; }

@media (max-width: 980px) {
  .review-split { grid-template-columns: 1fr; }
  .funnel-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .preset-grid { grid-template-columns: 1fr; }
}
`;

export const EXTRA_VIEWS_SCRIPT = `
  /* ---------- EXTRA VIEWS (SNXWBOARD PARITY) ---------- */
  var _BB_EXTRA_STYLE_ID = 'bb-extra-views-styles';
  var _BB_KANBAN_STAGES = [
    { key: 'backlog', label: 'Backlog', apiStatus: 'todo', dot: 'dot-sky', aliases: ['backlog', 'ready', 'todo', 'triage', 'queued'] },
    { key: 'running', label: 'Running', apiStatus: 'running', dot: 'dot-emerald dot-pulse', aliases: ['running', 'doing', 'in_progress', 'active'] },
    { key: 'review', label: 'Review', apiStatus: 'review', dot: 'dot-amber', aliases: ['review', 'needs_you', 'pending_review', 'awaiting_review'] },
    { key: 'blocked', label: 'Blocked', apiStatus: 'blocked', dot: 'dot-red', aliases: ['blocked', 'failed', 'error', 'changes_requested'] },
    { key: 'done', label: 'Done', apiStatus: 'done', dot: 'dot-emerald', aliases: ['done', 'shipped', 'completed', 'closed', 'approved'] }
  ];

  var _BB_REPEAT_LABELS = {
    none: 'Once',
    weekly: 'Weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    yearly: 'Yearly',
    tds: 'Monthly (7th / Apr 30)',
    tds_return: 'Quarterly (Qtr end + 31d)'
  };

  function _bbClampedDate(year, month, day) {
    var lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(day, lastDay))).toISOString().slice(0, 10);
  }

  function _bbParts(dateStr) {
    var p = String(dateStr).split('-');
    return [Number(p[0]), Number(p[1]) - 1, Number(p[2])];
  }

  function _bbFirstMatch(fromStr, dateInMonth) {
    var pt = _bbParts(fromStr);
    for (var offset = 0; offset <= 12; offset++) {
      var base = new Date(Date.UTC(pt[0], pt[1] + offset, 1));
      var cand = dateInMonth(base.getUTCFullYear(), base.getUTCMonth());
      if (cand && cand >= fromStr) return cand;
    }
    return fromStr;
  }

  function _bbTodayIndia() {
    return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  }

  function _bbMonthlyOn(day) {
    return function (today) {
      return _bbFirstMatch(today, function (y, m) { return _bbClampedDate(y, m, day); });
    };
  }

  function _bbYearlyOn(dueMonth, day) {
    return function (today) {
      return _bbFirstMatch(today, function (y, m) { return m === dueMonth ? _bbClampedDate(y, m, day) : null; });
    };
  }

  var _BB_COMPLIANCE_PRESETS = [
    { key: 'gstr1', pack: 'gst', label: 'GSTR-1 (monthly)', rule: 'monthly', first: _bbMonthlyOn(11) },
    { key: 'gstr3b', pack: 'gst', label: 'GSTR-3B (monthly)', rule: 'monthly', first: _bbMonthlyOn(20) },
    { key: 'gstr9', pack: 'gst', label: 'GSTR-9 (annual)', rule: 'yearly', first: _bbYearlyOn(11, 31) },
    { key: 'tds_payment', pack: 'tds', label: 'TDS payment', rule: 'tds', first: function (t) { return _bbFirstMatch(t, function (y, m) { return _bbClampedDate(y, m, m === 3 ? 30 : 7); }); } },
    { key: 'tds_return', pack: 'tds', label: 'TDS return (24Q / 26Q)', rule: 'tds_return', first: function (t) { return _bbFirstMatch(t, function (y, m) { return (m === 0 || m === 4 || m === 6 || m === 9) ? _bbClampedDate(y, m, 31) : null; }); } },
    { key: 'pf', pack: 'payroll', label: 'PF ECR & payment', rule: 'monthly', first: _bbMonthlyOn(15) },
    { key: 'esic', pack: 'payroll', label: 'ESIC contribution', rule: 'monthly', first: _bbMonthlyOn(15) },
    { key: 'advance_tax', pack: 'tax', label: 'Advance tax', rule: 'quarterly', first: function (t) { return _bbFirstMatch(t, function (y, m) { return (m % 3 === 2) ? _bbClampedDate(y, m, 15) : null; }); } },
    { key: 'itr', pack: 'tax', label: 'Income Tax Return (company)', rule: 'yearly', first: _bbYearlyOn(9, 31) },
    { key: 'agm', pack: 'roc', label: 'ROC AGM', rule: 'yearly', first: _bbYearlyOn(8, 30) },
    { key: 'aoc4', pack: 'roc', label: 'ROC AOC-4', rule: 'yearly', first: _bbYearlyOn(9, 30) },
    { key: 'mgt7', pack: 'roc', label: 'ROC MGT-7 / MGT-7A', rule: 'yearly', first: _bbYearlyOn(10, 29) }
  ];

  function ensureExtraState() {
    if (!state.cards) state.cards = [];
    if (!state.factory) state.factory = null;
    if (!state.fleet) state.fleet = [];
    if (!state.schedules) state.schedules = [];
    if (!state.team) state.team = [];
    if (!state.apiKeys) state.apiKeys = [];
    if (!state.reviewFilter) state.reviewFilter = 'all';
    if (typeof state.reviewShowAll !== 'boolean') state.reviewShowAll = false;
    if (typeof state.reviewSelectedKey !== 'string') state.reviewSelectedKey = '';
    if (typeof state.reviewFeedback !== 'string') state.reviewFeedback = '';
    if (typeof state.reviewPromoteStd !== 'boolean') state.reviewPromoteStd = false;
    if (!state.kanbanQuery) state.kanbanQuery = '';
    if (!state.kanbanAssignee) state.kanbanAssignee = 'all';
    if (!state.shipQuery) state.shipQuery = '';
    if (!state.shipFilter) state.shipFilter = 'all';
    if (!state.expandedTimelineIds) state.expandedTimelineIds = {};
    if (typeof state.scheduleFormOpen !== 'boolean') state.scheduleFormOpen = false;
    if (!state.settingsTab) state.settingsTab = 'standards';
    if (!state.stdCategoryFilter) state.stdCategoryFilter = 'all';
    if (!state.stdQuery) state.stdQuery = '';
    if (typeof state.editingStdId !== 'string') state.editingStdId = '';
    if (!state.confirmDeleteId) state.confirmDeleteId = '';
    if (!state.newlyCreatedApiKey) state.newlyCreatedApiKey = null;
    if (!state.cfIntegration) state.cfIntegration = null;
    if (!state.cfResources) state.cfResources = null;
    if (typeof state.cfResourcesLoading !== 'boolean') state.cfResourcesLoading = false;
  }

  function ensureExtraViewStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(_BB_EXTRA_STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = _BB_EXTRA_STYLE_ID;
    style.textContent = ${JSON.stringify(EXTRA_VIEWS_STYLES)};
    document.head.appendChild(style);
  }

  /* ---------- NORMALIZERS ---------- */
  function _bbNormalizeStage(raw) {
    var v = String(raw || 'backlog').toLowerCase().trim();
    for (var i = 0; i < _BB_KANBAN_STAGES.length; i++) {
      var st = _BB_KANBAN_STAGES[i];
      if (st.key === v || st.aliases.indexOf(v) >= 0) return st.key;
    }
    return 'backlog';
  }

  function _bbStageMeta(key) {
    var norm = _bbNormalizeStage(key);
    for (var i = 0; i < _BB_KANBAN_STAGES.length; i++) {
      if (_BB_KANBAN_STAGES[i].key === norm) return _BB_KANBAN_STAGES[i];
    }
    return _BB_KANBAN_STAGES[0];
  }

  function _bbVerdictBadge(verdict, reviewer) {
    var v = String(verdict || 'pending').toLowerCase();
    var cls = 'pill';
    var label = 'Pending';
    if (v === 'approved' || v === 'pass' || v === 'passed') { cls = 'pill pill-emerald'; label = 'Approved'; }
    else if (v === 'warning' || v === 'warn' || v === 'caution') { cls = 'pill pill-amber'; label = 'Warning'; }
    else if (v === 'changes_requested' || v === 'failed' || v === 'reject' || v === 'rejected' || v === 'block' || v === 'blocked') { cls = 'pill pill-red'; label = 'Changes Requested'; }
    else { cls = 'pill pill-sky'; label = v === 'pending' ? 'Pending' : v; }
    var prefix = reviewer ? esc(reviewer) + ': ' : '';
    return '<span class="' + cls + '">' + prefix + esc(label) + '</span>';
  }

  function _bbIsCardSnoozed(card) {
    if (!card || !card.snoozed_until) return false;
    var t = Date.parse(card.snoozed_until);
    return isFinite(t) && t > Date.now();
  }

  function _bbCardNeedsDecision(card) {
    var st = _bbNormalizeStage(card.stage || card.status);
    return (st === 'review' || st === 'blocked') && !_bbIsCardSnoozed(card);
  }

  function _bbCardAssignee(card) {
    return card.assignee_handle || card.assignee || card.owner || '';
  }

  function _bbCardBranch(card) {
    return card.branch || card.active_branch || '';
  }

  function _bbCardRepo(card) {
    return card.repo || card.project_id || card.product || '';
  }

  function _bbIcon(name, fallback) {
    return (typeof ICONS === 'object' && ICONS && ICONS[name]) ? ICONS[name] : (fallback || '');
  }

  function _bbRenderDiff(diffText) {
    var lines = String(diffText || '').split('\\n');
    return '<div class="diff-box">' + lines.map(function (ln) {
      var cls = 'diff-line';
      if (ln.indexOf('@@') === 0) cls += ' hunk';
      else if (ln.indexOf('+') === 0 && ln.indexOf('+++') !== 0) cls += ' add';
      else if (ln.indexOf('-') === 0 && ln.indexOf('---') !== 0) cls += ' del';
      return '<div class="' + cls + '">' + esc(ln || ' ') + '</div>';
    }).join('') + '</div>';
  }

  function _bbParseErr(res, fallback) {
    if (res && res.status === 409) return (res.data && (res.data.error || res.data.message)) || 'Conflict (409): item was updated elsewhere. Refreshing.';
    return (res && res.data && (res.data.error || res.data.message)) || (fallback + ' (HTTP ' + (res ? res.status : '?') + ')');
  }

  /* ---------- EXTRA DATA LOADERS ---------- */
  function loadCards() {
    ensureExtraState();
    return apiFetch('/v1/cards').then(function (res) {
      if (res.ok) state.cards = extractList(res.data, ['cards']);
      updateReviewBadge();
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadFactory() {
    ensureExtraState();
    return apiFetch('/v1/factory').then(function (res) {
      if (res.ok) state.factory = res.data || {};
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadFleet() {
    ensureExtraState();
    return apiFetch('/v1/fleet').then(function (res) {
      if (res.ok) {
        state.fleet = extractList(res.data, ['fleet', 'presence', 'workers', 'nodes', 'agents', 'runs']);
      }
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadSchedules() {
    ensureExtraState();
    return apiFetch('/v1/schedules').then(function (res) {
      if (res.ok) state.schedules = extractList(res.data, ['schedules', 'jobs']);
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadTeam() {
    ensureExtraState();
    return apiFetch('/v1/team').then(function (res) {
      if (res.ok) state.team = extractList(res.data, ['members', 'team', 'users']);
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadApiKeys() {
    ensureExtraState();
    return apiFetch('/v1/api-keys').then(function (res) {
      if (res.ok) state.apiKeys = extractList(res.data, ['api_keys', 'keys']);
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadCloudflareIntegration() {
    ensureExtraState();
    return apiFetch('/v1/integrations/cloudflare').then(function (res) {
      if (res.ok) state.cfIntegration = res.data || { connected: false };
      return res;
    }).catch(function () { return { ok: false, status: 0, data: null }; });
  }

  function loadCloudflareResources() {
    ensureExtraState();
    state.cfResourcesLoading = true;
    return apiFetch('/v1/integrations/cloudflare/resources').then(function (res) {
      state.cfResourcesLoading = false;
      if (res.ok) state.cfResources = res.data || { workers: [], d1_databases: [], pages_projects: [] };
      else toast(_bbParseErr(res, 'Failed to load Cloudflare resources'), 'err');
      return res;
    }).catch(function () {
      state.cfResourcesLoading = false;
      return { ok: false, status: 0, data: null };
    });
  }

  function loadExtraData() {
    return Promise.all([
      loadCards(),
      loadFactory(),
      loadFleet(),
      loadSchedules(),
      loadTeam(),
      loadApiKeys(),
      loadCloudflareIntegration()
    ]).then(function () {
      updateReviewBadge();
    });
  }

  function reviewInboxPendingCount() {
    ensureExtraState();
    var cCount = 0;
    for (var i = 0; i < state.cards.length; i++) {
      if (_bbCardNeedsDecision(state.cards[i])) cCount++;
    }
    var aCount = 0;
    for (var j = 0; j < (state.approvals || []).length; j++) {
      if (String(state.approvals[j].status || 'pending').toLowerCase() === 'pending') aCount++;
    }
    return cCount + aCount;
  }

  function updateReviewBadge() {
    var badge = document.getElementById('nav-review-badge');
    if (!badge) return;
    var n = reviewInboxPendingCount();
    badge.textContent = String(n);
    badge.className = 'nav-badge' + (n > 0 ? ' warn' : '');
  }

  function _bbRefreshCurrentOr(fn) {
    if (typeof renderActiveView === 'function') renderActiveView();
    else if (typeof fn === 'function') {
      var body = document.getElementById('pane-body');
      if (body) fn(body);
    }
  }

  /* =========================================================
   * 1. REVIEW INBOX
   * ========================================================= */
  function _bbBuildReviewQueue() {
    ensureExtraState();
    var items = [];
    var cards = state.cards || [];
    var approvals = state.approvals || [];

    if (state.reviewFilter !== 'approvals') {
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var needs = _bbCardNeedsDecision(c);
        if (!needs && !state.reviewShowAll) continue;
        items.push({
          key: 'card:' + c.id,
          kind: 'card',
          id: c.id,
          urgent: needs,
          stage: _bbNormalizeStage(c.stage || c.status),
          title: c.title || c.id,
          subtitle: c.summary || c.description || '',
          created_at: c.updated_at || c.created_at || '',
          raw: c
        });
      }
    }

    if (state.reviewFilter !== 'cards') {
      for (var j = 0; j < approvals.length; j++) {
        var a = approvals[j];
        var pending = String(a.status || 'pending').toLowerCase() === 'pending';
        if (!pending && !state.reviewShowAll) continue;
        items.push({
          key: 'approval:' + a.id,
          kind: 'approval',
          id: a.id,
          urgent: pending,
          stage: pending ? 'review' : String(a.status || 'done').toLowerCase(),
          title: a.title || a.action || a.summary || a.id,
          subtitle: a.description || a.reason || a.rationale || '',
          created_at: a.created_at || a.updated_at || '',
          raw: a
        });
      }
    }

    items.sort(function (x, y) {
      if (x.urgent !== y.urgent) return x.urgent ? -1 : 1;
      if (x.stage === 'blocked' && y.stage !== 'blocked') return -1;
      if (y.stage === 'blocked' && x.stage !== 'blocked') return 1;
      return String(y.created_at || '').localeCompare(String(x.created_at || ''));
    });
    return items;
  }

  function _bbReviewCardAction(cardId, action) {
    var feedback = (state.reviewFeedback || '').trim();
    var cardObj = (state.cards || []).filter(function (c) { return String(c.id) === String(cardId); })[0] || null;
    var targetStatus = action === 'approve' ? 'done' : (action === 'block' ? 'blocked' : 'todo');
    var payload = {
      action: action,
      verdict: action === 'approve' ? 'approved' : (action === 'block' ? 'changes_requested' : 'warning'),
      status: targetStatus,
      stage: targetStatus
    };
    if (cardObj && typeof cardObj.version === 'number') payload.version = cardObj.version;
    if (feedback) payload.feedback = feedback;
    if (state.reviewPromoteStd && feedback) {
      payload.promote_to_standard = true;
      payload.standard_title = feedback.slice(0, 80);
    }
    return apiFetch('/v1/cards/' + encodeURIComponent(cardId) + '/review', {
      method: 'POST',
      body: payload
    }).then(function (res) {
      if (res.ok) {
        var msg = action === 'approve' ? 'Card approved' : (action === 'block' ? 'Card marked blocked' : 'Card returned to backlog');
        toast(msg, 'ok');
        state.reviewFeedback = '';
        state.reviewPromoteStd = false;
        return Promise.all([loadCards(), loadFactory()]).then(function () {
          if (state.view === 'review') _bbRefreshCurrentOr(renderReviewInbox);
        });
      }
      if (res.status === 409) {
        toast(_bbParseErr(res, 'Review conflict'), 'warn');
        return loadCards().then(function () {
          if (state.view === 'review') _bbRefreshCurrentOr(renderReviewInbox);
        });
      }
      // Fallback to PATCH /v1/cards/:id if endpoint returns 404/405
      if (res.status === 404 || res.status === 405) {
        return apiFetch('/v1/cards/' + encodeURIComponent(cardId), {
          method: 'PATCH',
          body: { status: payload.status, stage: payload.stage, verdict: payload.verdict, feedback: payload.feedback }
        }).then(function (r2) {
          if (r2.ok) {
            toast('Card updated', 'ok');
            state.reviewFeedback = '';
            return loadCards().then(function () {
              if (state.view === 'review') _bbRefreshCurrentOr(renderReviewInbox);
            });
          }
          toast(_bbParseErr(r2, 'Review action failed'), 'err');
        });
      }
      toast(_bbParseErr(res, 'Review action failed'), 'err');
    });
  }

  function _bbReviewApprovalDecide(approvalId, decision) {
    var note = (state.reviewFeedback || '').trim();
    return apiFetch('/v1/approvals/' + encodeURIComponent(approvalId) + '/decide', {
      method: 'POST',
      body: { decision: decision, status: decision, note: note || undefined }
    }).then(function (res) {
      if (res.ok) {
        toast(decision === 'approved' ? 'Approval granted' : 'Approval rejected', 'ok');
        state.reviewFeedback = '';
        return loadApprovals().then(function () {
          updateReviewBadge();
          if (state.view === 'review') _bbRefreshCurrentOr(renderReviewInbox);
        });
      }
      if (res.status === 409) {
        toast(_bbParseErr(res, 'Already decided'), 'warn');
      } else {
        toast(_bbParseErr(res, 'Decision failed'), 'err');
      }
      return loadApprovals().then(function () {
        updateReviewBadge();
        if (state.view === 'review') _bbRefreshCurrentOr(renderReviewInbox);
      });
    });
  }

  function handleReviewInboxKeydown(ev) {
    if (!state.user || state.view !== 'review') return false;
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable)) return false;
    if (document.getElementById('modal-backdrop')) return false;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return false;

    var key = String(ev.key || '').toLowerCase();
    var queue = _bbBuildReviewQueue();
    if (!queue.length) return false;

    var idx = -1;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].key === state.reviewSelectedKey) { idx = i; break; }
    }
    if (idx < 0) idx = 0;

    if (key === 'j') {
      ev.preventDefault();
      var nextIdx = Math.min(queue.length - 1, idx + 1);
      state.reviewSelectedKey = queue[nextIdx].key;
      _bbRefreshCurrentOr(renderReviewInbox);
      return true;
    }
    if (key === 'k') {
      ev.preventDefault();
      var prevIdx = Math.max(0, idx - 1);
      state.reviewSelectedKey = queue[prevIdx].key;
      _bbRefreshCurrentOr(renderReviewInbox);
      return true;
    }
    if (key === 'a') {
      ev.preventDefault();
      var curA = queue[idx];
      if (curA.kind === 'card') _bbReviewCardAction(curA.id, 'approve');
      else _bbReviewApprovalDecide(curA.id, 'approved');
      return true;
    }
    if (key === 'r') {
      ev.preventDefault();
      var curR = queue[idx];
      if (curR.kind === 'card') _bbReviewCardAction(curR.id, 'return');
      else _bbReviewApprovalDecide(curR.id, 'rejected');
      return true;
    }
    return false;
  }

  function _bbBindReviewKeysOnce() {
    if (typeof window === 'undefined' || window.__bbReviewKeysBound) return;
    window.__bbReviewKeysBound = true;
    document.addEventListener('keydown', function (ev) {
      handleReviewInboxKeydown(ev);
    });
  }

  function renderReviewInbox(body) {
    ensureExtraViewStyles();
    ensureExtraState();
    _bbBindReviewKeysOnce();

    var queue = _bbBuildReviewQueue();
    var cardDecisionCount = state.cards.filter(_bbCardNeedsDecision).length;
    var approvalPendingCount = (state.approvals || []).filter(function (a) { return String(a.status || 'pending').toLowerCase() === 'pending'; }).length;

    var selected = null;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].key === state.reviewSelectedKey) { selected = queue[i]; break; }
    }
    if (!selected && queue.length) {
      selected = queue[0];
      state.reviewSelectedKey = selected.key;
    }

    var toolbarHtml =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<div class="seg-pills">'
      + '<button type="button" class="seg-pill' + (state.reviewFilter === 'all' ? ' active' : '') + '" data-rv-filter="all">All (' + (cardDecisionCount + approvalPendingCount) + ')</button>'
      + '<button type="button" class="seg-pill' + (state.reviewFilter === 'cards' ? ' active' : '') + '" data-rv-filter="cards">Cards (' + cardDecisionCount + ')</button>'
      + '<button type="button" class="seg-pill' + (state.reviewFilter === 'approvals' ? ' active' : '') + '" data-rv-filter="approvals">Approvals (' + approvalPendingCount + ')</button>'
      + '</div>'
      + '<button type="button" class="btn btn-sm' + (state.reviewShowAll ? ' btn-danger' : '') + '" id="rv-toggle-all">' + (state.reviewShowAll ? 'Showing All' : 'Needs Decision Only') + '</button>'
      + '</div>'
      + '<div class="hotkey-bar" aria-label="Keyboard shortcuts">'
      + '<span class="hotkey-item"><span class="kbd">j</span><span class="kbd">k</span> navigate</span>'
      + '<span class="hotkey-item"><span class="kbd">a</span> approve</span>'
      + '<span class="hotkey-item"><span class="kbd">r</span> return / reject</span>'
      + '</div>'
      + '</div>';

    if (!queue.length) {
      body.innerHTML = toolbarHtml
        + '<div class="empty-state">'
        + '<div class="empty-icon">' + _bbIcon('approvals', '✓') + '</div>'
        + '<div class="empty-title">Decision inbox is clear</div>'
        + '<div class="empty-desc">No cards in <code class="mono">review</code> / <code class="mono">blocked</code> state and no pending approval gates in D1.</div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">'
        + '<button type="button" class="btn btn-sm" id="rv-empty-board">Open Delivery Board</button>'
        + '<button type="button" class="btn btn-sm" id="rv-empty-refresh">Refresh Queue</button>'
        + '</div>'
        + '</div>';
      _bbWireReviewToolbar(body);
      var eb = document.getElementById('rv-empty-board');
      if (eb) eb.onclick = function () { if (typeof navigate === 'function') navigate('board', true); };
      var er = document.getElementById('rv-empty-refresh');
      if (er) er.onclick = function () { Promise.all([loadCards(), loadApprovals()]).then(function () { renderReviewInbox(body); }); };
      return;
    }

    var queueHtml = queue.map(function (item) {
      var isAct = selected && selected.key === item.key;
      var kindPill = item.kind === 'approval'
        ? '<span class="pill pill-red">Approval</span>'
        : '<span class="pill ' + (item.stage === 'blocked' ? 'pill-red' : 'pill-amber') + '">' + esc(item.stage) + '</span>';
      var raw = item.raw;
      var verdictHtml = item.kind === 'card' && (raw.verdict || raw.reviewer_verdict)
        ? _bbVerdictBadge(raw.verdict || raw.reviewer_verdict, raw.reviewer || '')
        : '';
      var metaWho = item.kind === 'approval' ? (raw.requested_by || raw.actor || 'agent') : (_bbCardAssignee(raw) || 'unassigned');
      return '<button type="button" class="review-item' + (isAct ? ' active' : '') + '" data-rv-key="' + esc(item.key) + '">'
        + '<div class="review-item-top">' + kindPill + '<span class="mono" style="font-size:10.5px;color:var(--dim)">' + esc(formatTime(item.created_at)) + '</span></div>'
        + '<div class="review-item-title">' + esc(item.title) + '</div>'
        + '<div class="review-item-meta"><span>' + esc(metaWho) + '</span>' + verdictHtml + '</div>'
        + '</button>';
    }).join('');

    var detailHtml = '';
    if (selected) {
      var r = selected.raw;
      if (selected.kind === 'card') {
        var repo = _bbCardRepo(r);
        var branch = _bbCardBranch(r);
        var assignee = _bbCardAssignee(r);
        var diff = r.diff || r.patch || '';
        var linkedRuns = (state.runs || []).filter(function (rn) { return rn.card_id && String(rn.card_id) === String(r.id); });
        detailHtml =
          '<div class="review-detail">'
          + '<div class="review-detail-head">'
          + '<div style="min-width:0;flex:1">'
          + '<div class="row-title-line" style="margin-bottom:6px">'
          + statusPill(r.stage || r.status || 'review')
          + _bbVerdictBadge(r.verdict || r.reviewer_verdict || 'pending', r.reviewer || 'Reviewer')
          + (r.priority ? '<span class="pill mono">' + esc(r.priority) + '</span>' : '')
          + '</div>'
          + '<div class="review-detail-title">' + esc(r.title || r.id) + '</div>'
          + '</div>'
          + '<span class="mono" style="font-size:11px;color:var(--dim)">' + esc(r.id) + '</span>'
          + '</div>'
          + '<div class="row-meta" style="margin-top:0">'
          + (assignee ? '<span class="pill mono">' + esc(assignee) + '</span>' : '')
          + (repo ? '<span class="pill pill-sky mono">' + esc(repo) + '</span>' : '')
          + (branch ? '<span class="pill mono">' + esc(branch) + '</span>' : '')
          + (r.updated_at || r.created_at ? '<span>Updated ' + esc(formatTime(r.updated_at || r.created_at)) + '</span>' : '')
          + '</div>'
          + (r.summary || r.description || r.note
              ? '<div style="font-size:13px;color:var(--text-2);line-height:1.55;white-space:pre-wrap">' + esc(r.summary || r.description || r.note) + '</div>'
              : '<div style="font-size:12px;color:var(--dim)">No summary provided on this card.</div>')
          + (r.review_note || r.feedback
              ? '<div style="padding:10px 12px;border-radius:8px;border:1px solid var(--amber-line);background:var(--amber-soft);font-size:12px;color:#FDE68A"><strong>Reviewer note:</strong> ' + esc(r.review_note || r.feedback) + '</div>'
              : '')
          + (diff ? '<div><div class="field-label">Attached Diff</div>' + _bbRenderDiff(diff) + '</div>' : '')
          + (linkedRuns.length
              ? '<div><div class="field-label">Linked Agent Runs (' + linkedRuns.length + ')</div><div class="list-stack">'
                + linkedRuns.slice(0, 4).map(function (rn) {
                    return '<div class="row-card" style="padding:8px 11px"><div class="row-main"><div class="row-title-line"><span class="mono" style="font-size:12px;font-weight:600">' + esc(rn.agent || rn.id) + '</span>' + statusPill(rn.status) + '</div><div class="row-sub truncate">' + esc(rn.summary || rn.branch || rn.id) + '</div></div></div>';
                  }).join('')
                + '</div></div>'
              : '')
          + '<div class="field-group">'
          + '<label class="field-label" for="rv-feedback-input">Decision Feedback (optional)</label>'
          + '<textarea class="textarea" id="rv-feedback-input" style="min-height:70px" placeholder="Add review notes or reason for returning to backlog…">' + esc(state.reviewFeedback) + '</textarea>'
          + '</div>'
          + '<div class="review-actions-bar">'
          + '<label class="review-check"><input type="checkbox" id="rv-promote-std"' + (state.reviewPromoteStd ? ' checked' : '') + ' /><span>Promote feedback to a Standard</span></label>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
          + '<button type="button" class="btn btn-danger btn-sm" id="rv-act-block">Block</button>'
          + '<button type="button" class="btn btn-sm" id="rv-act-return">Return to Backlog <span class="kbd" style="margin-left:3px">r</span></button>'
          + '<button type="button" class="btn btn-emerald btn-sm" id="rv-act-approve">Approve <span class="kbd" style="margin-left:3px">a</span></button>'
          + '</div>'
          + '</div>'
          + '</div>';
      } else {
        var isPending = String(r.status || 'pending').toLowerCase() === 'pending';
        var payloadStr = '';
        if (r.payload || r.details || r.metadata) {
          payloadStr = typeof prettyJson === 'function' ? prettyJson(r.payload || r.details || r.metadata) : JSON.stringify(r.payload || r.details || r.metadata, null, 2);
        }
        detailHtml =
          '<div class="review-detail">'
          + '<div class="review-detail-head">'
          + '<div style="min-width:0;flex:1">'
          + '<div class="row-title-line" style="margin-bottom:6px">'
          + statusPill(r.status || 'pending')
          + '<span class="pill pill-red">Approval Gate</span>'
          + (r.risk || r.severity ? '<span class="pill pill-amber mono">' + esc(r.risk || r.severity) + '</span>' : '')
          + '</div>'
          + '<div class="review-detail-title">' + esc(r.title || r.action || r.id) + '</div>'
          + '</div>'
          + '<span class="mono" style="font-size:11px;color:var(--dim)">' + esc(r.id) + '</span>'
          + '</div>'
          + '<div class="row-meta" style="margin-top:0">'
          + '<span>Requested by <strong style="color:var(--text-2)">' + esc(r.requested_by || r.actor || 'agent') + '</strong></span>'
          + '<span>' + esc(formatTime(r.created_at)) + '</span>'
          + (r.target ? '<span class="pill mono">' + esc(r.target) + '</span>' : '')
          + '</div>'
          + (r.description || r.reason || r.rationale
              ? '<div style="font-size:13px;color:var(--text-2);line-height:1.55;white-space:pre-wrap">' + esc(r.description || r.reason || r.rationale) + '</div>'
              : '')
          + (payloadStr ? '<div><div class="field-label">Approval Context Payload</div><pre class="code-block" style="max-height:240px;overflow:auto">' + esc(payloadStr) + '</pre></div>' : '')
          + (isPending
              ? '<div class="field-group">'
                + '<label class="field-label" for="rv-feedback-input">Decision Note (optional)</label>'
                + '<textarea class="textarea" id="rv-feedback-input" style="min-height:66px" placeholder="Optional rationale recorded atomically with your decision…">' + esc(state.reviewFeedback) + '</textarea>'
                + '</div>'
                + '<div class="review-actions-bar">'
                + '<span style="font-size:11px;color:var(--dim)">Atomic D1 lock prevents double-decisions (409 Conflict).</span>'
                + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
                + '<button type="button" class="btn btn-danger btn-sm" id="rv-app-reject">Reject <span class="kbd" style="margin-left:3px">r</span></button>'
                + '<button type="button" class="btn btn-emerald btn-sm" id="rv-app-approve">Approve <span class="kbd" style="margin-left:3px">a</span></button>'
                + '</div>'
                + '</div>'
              : '<div style="font-size:12px;color:var(--dim)">Already decided by ' + esc(r.decided_by || 'operator') + ' &middot; ' + esc(formatTime(r.decided_at || r.updated_at)) + '</div>')
          + '</div>';
      }
    }

    body.innerHTML = toolbarHtml
      + '<div class="review-split">'
      + '<div class="review-queue">' + queueHtml + '</div>'
      + '<div>' + detailHtml + '</div>'
      + '</div>';

    _bbWireReviewToolbar(body);

    var qBtns = body.querySelectorAll('[data-rv-key]');
    for (var k = 0; k < qBtns.length; k++) {
      qBtns[k].onclick = function () {
        state.reviewSelectedKey = this.getAttribute('data-rv-key');
        renderReviewInbox(body);
      };
    }

    var fb = document.getElementById('rv-feedback-input');
    if (fb) fb.addEventListener('input', function () { state.reviewFeedback = this.value; });
    var pr = document.getElementById('rv-promote-std');
    if (pr) pr.addEventListener('change', function () { state.reviewPromoteStd = !!this.checked; });

    if (selected && selected.kind === 'card') {
      var bApprove = document.getElementById('rv-act-approve');
      var bReturn = document.getElementById('rv-act-return');
      var bBlock = document.getElementById('rv-act-block');
      if (bApprove) bApprove.onclick = function () { _bbReviewCardAction(selected.id, 'approve'); };
      if (bReturn) bReturn.onclick = function () { _bbReviewCardAction(selected.id, 'return'); };
      if (bBlock) bBlock.onclick = function () { _bbReviewCardAction(selected.id, 'block'); };
    } else if (selected && selected.kind === 'approval') {
      var aApprove = document.getElementById('rv-app-approve');
      var aReject = document.getElementById('rv-app-reject');
      if (aApprove) aApprove.onclick = function () { _bbReviewApprovalDecide(selected.id, 'approved'); };
      if (aReject) aReject.onclick = function () { _bbReviewApprovalDecide(selected.id, 'rejected'); };
    }
  }

  function _bbWireReviewToolbar(body) {
    var fBtns = body.querySelectorAll('[data-rv-filter]');
    for (var i = 0; i < fBtns.length; i++) {
      fBtns[i].onclick = function () {
        state.reviewFilter = this.getAttribute('data-rv-filter');
        renderReviewInbox(body);
      };
    }
    var tog = document.getElementById('rv-toggle-all');
    if (tog) tog.onclick = function () {
      state.reviewShowAll = !state.reviewShowAll;
      renderReviewInbox(body);
    };
  }

  /* =========================================================
   * 2. DELIVERY BOARD (5-COLUMN KANBAN)
   * ========================================================= */
  function _bbMoveCardStage(cardId, nextStage) {
    var meta = _bbStageMeta(nextStage);
    var cardObj = (state.cards || []).filter(function (c) { return String(c.id) === String(cardId); })[0] || null;
    var body = { stage: meta.apiStatus, status: meta.apiStatus };
    if (cardObj && typeof cardObj.version === 'number') body.version = cardObj.version;
    return apiFetch('/v1/cards/' + encodeURIComponent(cardId), {
      method: 'PATCH',
      body: body
    }).then(function (res) {
      if (res.ok) {
        toast('Moved card to ' + meta.label, 'ok');
        return Promise.all([loadCards(), loadFactory()]).then(function () {
          if (state.view === 'board') _bbRefreshCurrentOr(renderDeliveryBoard);
        });
      }
      if (res.status === 409) {
        toast(_bbParseErr(res, 'Stage conflict'), 'warn');
        return loadCards().then(function () {
          if (state.view === 'board') _bbRefreshCurrentOr(renderDeliveryBoard);
        });
      }
      toast(_bbParseErr(res, 'Stage move failed'), 'err');
    });
  }

  function _bbOpenCardDetailModal(card) {
    var st = _bbNormalizeStage(card.stage || card.status);
    var opts = _BB_KANBAN_STAGES.map(function (col) {
      return '<option value="' + esc(col.key) + '"' + (col.key === st ? ' selected' : '') + '>' + esc(col.label) + '</option>';
    }).join('');
    openModal(
      card.title || card.id,
      '<div class="verdict-row">'
      + statusPill(st)
      + _bbVerdictBadge(card.verdict || card.reviewer_verdict || 'pending', card.reviewer || 'Reviewer')
      + (card.priority ? '<span class="pill mono">' + esc(card.priority) + '</span>' : '')
      + '</div>'
      + '<div class="row-meta" style="margin-top:0">'
      + '<span class="mono">' + esc(card.id) + '</span>'
      + (_bbCardAssignee(card) ? '<span class="pill mono">' + esc(_bbCardAssignee(card)) + '</span>' : '')
      + (_bbCardRepo(card) ? '<span class="pill pill-sky mono">' + esc(_bbCardRepo(card)) + '</span>' : '')
      + (_bbCardBranch(card) ? '<span class="pill mono">' + esc(_bbCardBranch(card)) + '</span>' : '')
      + '</div>'
      + '<div style="font-size:13px;color:var(--text-2);white-space:pre-wrap;line-height:1.55">' + esc(card.summary || card.description || card.note || 'No description yet.') + '</div>'
      + '<div class="field-group"><label class="field-label" for="mcd-stage">Move Stage</label><select class="select" id="mcd-stage">' + opts + '</select></div>',
      '<button type="button" class="btn" id="mcd-review">Open in Review Inbox</button>'
      + '<button type="button" class="btn btn-primary" id="mcd-save">Save Stage</button>',
      function () {
        document.getElementById('mcd-review').onclick = function () {
          closeModal();
          state.reviewSelectedKey = 'card:' + card.id;
          state.reviewShowAll = true;
          if (typeof navigate === 'function') navigate('review', true);
        };
        document.getElementById('mcd-save').onclick = function () {
          var next = document.getElementById('mcd-stage').value;
          closeModal();
          if (next !== st) _bbMoveCardStage(card.id, next);
        };
      }
    );
  }

  function openNewCardModal(defaultStage) {
    ensureExtraViewStyles();
    ensureExtraState();
    var initStage = _bbNormalizeStage(defaultStage || 'backlog');
    var stageOpts = _BB_KANBAN_STAGES.map(function (col) {
      return '<option value="' + esc(col.key) + '"' + (col.key === initStage ? ' selected' : '') + '>' + esc(col.label) + '</option>';
    }).join('');
    var projOpts = '<option value="">Unassigned</option>' + (state.projects || []).map(function (p) {
      var id = p.id || p.slug || p.name;
      return '<option value="' + esc(id) + '">' + esc(p.name || p.title || id) + '</option>';
    }).join('');

    openModal(
      'New Delivery Card',
      '<div class="field-group"><label class="field-label" for="mc-title">Title</label><input class="input" id="mc-title" placeholder="Ship GST filing webhook retry guard" autofocus /></div>'
      + '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mc-stage">Column / Stage</label><select class="select" id="mc-stage">' + stageOpts + '</select></div>'
      + '<div class="field-group"><label class="field-label" for="mc-priority">Priority</label><select class="select" id="mc-priority"><option value="normal">normal</option><option value="high">high</option><option value="urgent">urgent</option><option value="low">low</option></select></div>'
      + '</div>'
      + '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mc-project">Project / Product</label><select class="select" id="mc-project">' + projOpts + '</select></div>'
      + '<div class="field-group"><label class="field-label" for="mc-assignee">Assignee Handle</label><input class="input mono" id="mc-assignee" placeholder="@builder-1" value="@builder-1" /></div>'
      + '</div>'
      + '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="mc-repo">Repository (optional)</label><input class="input mono" id="mc-repo" placeholder="owner/repo" /></div>'
      + '<div class="field-group"><label class="field-label" for="mc-branch">Branch (optional)</label><input class="input mono" id="mc-branch" placeholder="feat/..." /></div>'
      + '</div>'
      + '<div class="field-group"><label class="field-label" for="mc-summary">Summary / Acceptance Criteria</label><textarea class="textarea" id="mc-summary" placeholder="Concrete definition of done…"></textarea></div>',
      '<button type="button" class="btn" id="mc-cancel">Cancel</button><button type="button" class="btn btn-primary" id="mc-submit">Create Card</button>',
      function () {
        document.getElementById('mc-cancel').onclick = closeModal;
        document.getElementById('mc-submit').onclick = function () {
          var title = document.getElementById('mc-title').value.trim();
          if (!title) { toast('Card title is required', 'warn'); return; }
          var btn = this;
          btn.disabled = true;
          var stageMeta = _bbStageMeta(document.getElementById('mc-stage').value);
          var assigneeVal = document.getElementById('mc-assignee').value.trim() || undefined;
          var summaryVal = document.getElementById('mc-summary').value.trim() || '';
          apiFetch('/v1/cards', {
            method: 'POST',
            body: {
              title: title,
              stage: stageMeta.apiStatus,
              status: stageMeta.apiStatus,
              priority: document.getElementById('mc-priority').value,
              project_id: document.getElementById('mc-project').value || undefined,
              assignee_handle: assigneeVal,
              assignee: assigneeVal,
              repo: document.getElementById('mc-repo').value.trim() || undefined,
              branch: document.getElementById('mc-branch').value.trim() || undefined,
              summary: summaryVal,
              description: summaryVal
            }
          }).then(function (res) {
            if (res.ok) {
              closeModal();
              toast('Card created', 'ok');
              return Promise.all([loadCards(), loadFactory()]).then(function () {
                if (state.view === 'board' || state.view === 'review' || state.view === 'ship') _bbRefreshCurrentOr(renderDeliveryBoard);
              });
            }
            toast(_bbParseErr(res, 'Create card failed'), 'err');
          }).finally(function () { btn.disabled = false; });
        };
      }
    );
  }

  function renderDeliveryBoard(body) {
    ensureExtraViewStyles();
    ensureExtraState();

    var allCards = state.cards || [];
    var assigneeMap = {};
    for (var i = 0; i < allCards.length; i++) {
      var h = _bbCardAssignee(allCards[i]);
      if (h) assigneeMap[h] = true;
    }
    var assignees = Object.keys(assigneeMap).sort();

    var q = state.kanbanQuery.trim().toLowerCase();
    var filtered = allCards.filter(function (c) {
      if (state.kanbanAssignee !== 'all' && _bbCardAssignee(c) !== state.kanbanAssignee) return false;
      if (!q) return true;
      var hay = [c.title, c.summary, c.description, _bbCardRepo(c), _bbCardBranch(c), _bbCardAssignee(c), c.id].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });

    var assigneeOpts = '<option value="all">All Assignees</option>' + assignees.map(function (a) {
      return '<option value="' + esc(a) + '"' + (state.kanbanAssignee === a ? ' selected' : '') + '>' + esc(a) + '</option>';
    }).join('');

    var colsHtml = _BB_KANBAN_STAGES.map(function (col, colIdx) {
      var colCards = filtered.filter(function (c) { return _bbNormalizeStage(c.stage || c.status) === col.key; });
      var cardsHtml = colCards.length
        ? colCards.map(function (c) {
            var assignee = _bbCardAssignee(c);
            var repo = _bbCardRepo(c);
            var branch = _bbCardBranch(c);
            var moveOpts = _BB_KANBAN_STAGES.map(function (opt) {
              return '<option value="' + esc(opt.key) + '"' + (opt.key === col.key ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
            }).join('');
            var prevKey = colIdx > 0 ? _BB_KANBAN_STAGES[colIdx - 1].key : '';
            var nextKey = colIdx < _BB_KANBAN_STAGES.length - 1 ? _BB_KANBAN_STAGES[colIdx + 1].key : '';
            return '<article class="kanban-card stage-' + esc(col.key) + '">'
              + '<div style="display:flex;align-items:flex-start;gap:7px">'
              + (typeof priorityDot === 'function' ? priorityDot(c.priority) : '')
              + '<div class="kanban-card-title" data-open-card="' + esc(c.id) + '" style="flex:1">' + esc(c.title || c.id) + '</div>'
              + '</div>'
              + (c.summary || c.description ? '<div class="kanban-card-sum">' + esc(c.summary || c.description) + '</div>' : '')
              + ((repo || branch || assignee || c.verdict)
                  ? '<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center">'
                    + (assignee ? '<span class="tag-chip">' + esc(assignee) + '</span>' : '')
                    + (repo ? '<span class="tag-chip" style="color:#7DD3FC">' + esc(repo) + '</span>' : '')
                    + (branch ? '<span class="tag-chip">' + esc(branch) + '</span>' : '')
                    + (c.verdict ? _bbVerdictBadge(c.verdict, '') : '')
                    + '</div>'
                  : '')
              + '<div class="kanban-card-foot">'
              + '<select class="select select-sm" data-move-card="' + esc(c.id) + '" aria-label="Move card stage" style="max-width:108px">' + moveOpts + '</select>'
              + '<div class="kanban-move-group">'
              + '<button type="button" class="kanban-arrow" data-step-card="' + esc(c.id) + '" data-step-to="' + esc(prevKey) + '" title="Move left"' + (prevKey ? '' : ' disabled') + '>&larr;</button>'
              + '<button type="button" class="kanban-arrow" data-step-card="' + esc(c.id) + '" data-step-to="' + esc(nextKey) + '" title="Move right"' + (nextKey ? '' : ' disabled') + '>&rarr;</button>'
              + '</div>'
              + '</div>'
              + '</article>';
          }).join('')
        : '<div class="kanban-empty">No cards in ' + esc(col.label) + '</div>';

      return '<section class="kanban-col" aria-label="' + esc(col.label) + '">'
        + '<div class="kanban-col-head">'
        + '<span class="kanban-col-title"><span class="dot ' + col.dot + '"></span><span>' + esc(col.label) + '</span></span>'
        + '<div style="display:flex;align-items:center;gap:6px">'
        + '<span class="nav-badge">' + colCards.length + '</span>'
        + '<button type="button" class="kanban-arrow" data-add-col="' + esc(col.key) + '" title="Add card to ' + esc(col.label) + '">+</button>'
        + '</div>'
        + '</div>'
        + '<div class="kanban-col-body">' + cardsHtml + '</div>'
        + '</section>';
    }).join('');

    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<input class="input input-sm" id="kb-search" type="search" placeholder="Search cards, repo, branch…" value="' + esc(state.kanbanQuery) + '" style="width:230px" />'
      + '<select class="select select-sm" id="kb-assignee" aria-label="Filter by assignee">' + assigneeOpts + '</select>'
      + '<span class="mono" style="font-size:11px;color:var(--dim)">' + filtered.length + ' / ' + allCards.length + ' cards</span>'
      + '</div>'
      + '<div class="toolbar-group">'
      + '<button type="button" class="btn btn-primary btn-sm" id="kb-new-card">' + _bbIcon('plus', '+') + '<span>New Card</span></button>'
      + '</div>'
      + '</div>'
      + '<div class="kanban-board">' + colsHtml + '</div>';

    var kbNew = document.getElementById('kb-new-card');
    if (kbNew) kbNew.onclick = function () { openNewCardModal('backlog'); };

    var kbSearch = document.getElementById('kb-search');
    if (kbSearch) kbSearch.addEventListener('input', function () {
      state.kanbanQuery = this.value;
      var pos = this.selectionStart;
      renderDeliveryBoard(body);
      var inp = document.getElementById('kb-search');
      if (inp) { inp.focus(); if (pos != null) inp.setSelectionRange(pos, pos); }
    });

    var kbAssignee = document.getElementById('kb-assignee');
    if (kbAssignee) kbAssignee.onchange = function () {
      state.kanbanAssignee = this.value;
      renderDeliveryBoard(body);
    };

    var addColBtns = body.querySelectorAll('[data-add-col]');
    for (var a = 0; a < addColBtns.length; a++) {
      addColBtns[a].onclick = function () { openNewCardModal(this.getAttribute('data-add-col')); };
    }

    var moveSelects = body.querySelectorAll('[data-move-card]');
    for (var m = 0; m < moveSelects.length; m++) {
      moveSelects[m].onchange = function () {
        _bbMoveCardStage(this.getAttribute('data-move-card'), this.value);
      };
    }

    var stepBtns = body.querySelectorAll('[data-step-card]');
    for (var s = 0; s < stepBtns.length; s++) {
      stepBtns[s].onclick = function () {
        var to = this.getAttribute('data-step-to');
        if (to) _bbMoveCardStage(this.getAttribute('data-step-card'), to);
      };
    }

    var openBtns = body.querySelectorAll('[data-open-card]');
    for (var o = 0; o < openBtns.length; o++) {
      openBtns[o].onclick = function () {
        var id = this.getAttribute('data-open-card');
        var found = allCards.filter(function (c) { return String(c.id) === String(id); })[0];
        if (found) _bbOpenCardDetailModal(found);
      };
    }
  }

  /* =========================================================
   * 3. SHIP MATRIX & FACTORY
   * ========================================================= */
  function _bbEventTone(evType) {
    var t = String(evType || '').toLowerCase();
    if (t.indexOf('error') >= 0 || t.indexOf('fail') >= 0 || t.indexOf('block') >= 0 || t.indexOf('alert') >= 0) return 'err';
    if (t.indexOf('deploy') >= 0 || t.indexOf('ship') >= 0 || t.indexOf('ok') >= 0 || t.indexOf('approv') >= 0 || t.indexOf('done') >= 0 || t.indexOf('complete') >= 0) return 'ok';
    if (t.indexOf('warn') >= 0 || t.indexOf('review') >= 0 || t.indexOf('stale') >= 0) return 'warn';
    return '';
  }

  function renderShipMatrix(body) {
    ensureExtraViewStyles();
    ensureExtraState();

    var f = state.factory || {};
    var stageCounts = { backlog: 0, running: 0, review: 0, blocked: 0, done: 0 };

    var rawPipeline = f.pipeline || f.stages || f.stage_counts || f.funnel || null;
    if (rawPipeline && typeof rawPipeline === 'object' && !Array.isArray(rawPipeline)) {
      stageCounts.backlog = Number(rawPipeline.backlog || 0) + Number(rawPipeline.triage || 0) + Number(rawPipeline.todo || 0) + Number(rawPipeline.ready || 0);
      stageCounts.running = Number(rawPipeline.running || rawPipeline.doing || rawPipeline.active || 0);
      stageCounts.review = Number(rawPipeline.review || rawPipeline.needs_you || 0);
      stageCounts.blocked = Number(rawPipeline.blocked || rawPipeline.failed || 0);
      stageCounts.done = Number(rawPipeline.done || rawPipeline.shipped || rawPipeline.completed || 0);
    } else if (Array.isArray(rawPipeline)) {
      for (var p = 0; p < rawPipeline.length; p++) {
        var pk = _bbNormalizeStage(rawPipeline[p].stage || rawPipeline[p].status || rawPipeline[p].key);
        stageCounts[pk] += Number(rawPipeline[p].count || rawPipeline[p].total || 0);
      }
    } else {
      var cardsSrc = state.cards || [];
      for (var ci = 0; ci < cardsSrc.length; ci++) {
        stageCounts[_bbNormalizeStage(cardsSrc[ci].stage || cardsSrc[ci].status)]++;
      }
    }

    var totalStage = stageCounts.backlog + stageCounts.running + stageCounts.review + stageCounts.blocked + stageCounts.done;
    var denom = Math.max(1, totalStage);

    var matrixRows = [];
    if (Array.isArray(f.ship_matrix)) matrixRows = f.ship_matrix;
    else if (Array.isArray(f.matrix)) matrixRows = f.matrix;
    else if (Array.isArray(f.products)) matrixRows = f.products;
    else if (Array.isArray(f.repos)) matrixRows = f.repos;
    else if (Array.isArray(f.projects)) matrixRows = f.projects;

    // Fallback: derive product rows from projects + cards if backend has no matrix yet
    if (!matrixRows.length && ((state.projects || []).length || (state.cards || []).length)) {
      var byProd = {};
      var projs = state.projects || [];
      for (var pr = 0; pr < projs.length; pr++) {
        var pId = projs[pr].id || projs[pr].slug || projs[pr].name;
        byProd[pId] = {
          product: projs[pr].name || projs[pr].title || pId,
          repo: projs[pr].repo || projs[pr].slug || pId,
          backlog: 0, running: 0, review: 0, blocked: 0, done: 0,
          state: projs[pr].status || 'ok',
          last_activity: projs[pr].updated_at || ''
        };
      }
      var allC = state.cards || [];
      for (var c2 = 0; c2 < allC.length; c2++) {
        var key = _bbCardRepo(allC[c2]) || 'general';
        if (!byProd[key]) byProd[key] = { product: key, repo: key, backlog: 0, running: 0, review: 0, blocked: 0, done: 0, state: 'ok', last_activity: '' };
        var sk = _bbNormalizeStage(allC[c2].stage || allC[c2].status);
        byProd[key][sk]++;
        if (allC[c2].updated_at && String(allC[c2].updated_at) > String(byProd[key].last_activity || '')) {
          byProd[key].last_activity = allC[c2].updated_at;
        }
      }
      matrixRows = Object.keys(byProd).map(function (k) { return byProd[k]; });
    }

    var sq = state.shipQuery.trim().toLowerCase();
    var filteredMatrix = matrixRows.filter(function (row) {
      var st = String(row.state || row.health || (Number(row.blocked || 0) > 0 ? 'blocked' : 'ok')).toLowerCase();
      if (state.shipFilter === 'blocked' && st !== 'blocked' && st !== 'error' && Number(row.blocked || 0) === 0) return false;
      if (state.shipFilter === 'active' && Number(row.running || 0) + Number(row.review || 0) === 0) return false;
      if (state.shipFilter === 'ok' && st !== 'ok' && st !== 'healthy') return false;
      if (!sq) return true;
      var hay = [row.product, row.name, row.project, row.repo, row.deploy_target].join(' ').toLowerCase();
      return hay.indexOf(sq) >= 0;
    });

    var funnelDefs = [
      { key: 'backlog', label: 'Backlog', color: '#38BDF8', dot: 'dot-sky' },
      { key: 'running', label: 'Running', color: '#10B981', dot: 'dot-emerald' },
      { key: 'review', label: 'Review', color: '#F59E0B', dot: 'dot-amber' },
      { key: 'blocked', label: 'Blocked', color: '#EF4444', dot: 'dot-red' },
      { key: 'done', label: 'Done', color: '#10B981', dot: 'dot-emerald' }
    ];

    var funnelHtml = funnelDefs.map(function (d) {
      var cnt = stageCounts[d.key] || 0;
      var pct = Math.round((cnt / denom) * 100);
      return '<button type="button" class="funnel-step" data-ship-jump="' + esc(d.key) + '">'
        + '<div class="funnel-label"><span>' + esc(d.label) + '</span><span class="dot ' + d.dot + '"></span></div>'
        + '<div class="funnel-count">' + cnt + '</div>'
        + '<div class="funnel-track"><div class="funnel-fill" style="width:' + pct + '%;background:' + d.color + '"></div></div>'
        + '<div class="funnel-pct">' + (totalStage ? pct + '% of pipeline' : '0% (empty)') + '</div>'
        + '</button>';
    }).join('');

    function cellPill(val, bg, fg) {
      var n = Number(val || 0);
      if (n <= 0) return '<span class="matrix-num zero">&mdash;</span>';
      return '<span class="matrix-num" style="background:' + bg + ';color:' + fg + '">' + n + '</span>';
    }

    var tableRowsHtml = filteredMatrix.length
      ? filteredMatrix.map(function (row) {
          var label = row.project_name || row.product || row.name || row.project || row.repo || 'Unknown';
          var sub = row.repo && row.repo !== label ? row.repo : (row.deploy_target || row.slug || '');
          var sc = row.counts || row.stages || row;
          var b = Number(sc.backlog || 0) + Number(sc.triage || 0) + Number(sc.todo || 0) + Number(sc.ready || 0);
          var rn = Number(sc.running || sc.doing || 0);
          var rv = Number(sc.review || sc.needs_you || 0);
          var bl = Number(sc.blocked || sc.failed || 0);
          var dn = Number(sc.done || sc.shipped || sc.completed || 0);
          var health = String(row.state || row.health || (bl > 0 ? 'blocked' : 'ok')).toLowerCase();
          var healthPill = health === 'error' || health === 'blocked'
            ? '<span class="pill pill-red">' + esc(health) + '</span>'
            : (health === 'stale' || health === 'warning'
                ? '<span class="pill pill-amber">' + esc(health) + '</span>'
                : '<span class="pill pill-emerald">' + esc(health === 'ok' ? 'healthy' : health) + '</span>');
          return '<tr>'
            + '<td><div style="font-weight:600;color:var(--text)">' + esc(label) + '</div>' + (sub ? '<div class="mono" style="font-size:10.5px;color:var(--dim)">' + esc(sub) + '</div>' : '') + '</td>'
            + '<td class="num-cell">' + cellPill(b, 'rgba(56,189,248,0.14)', '#7DD3FC') + '</td>'
            + '<td class="num-cell">' + cellPill(rn, 'rgba(16,185,129,0.14)', '#6EE7B7') + '</td>'
            + '<td class="num-cell">' + cellPill(rv, 'rgba(245,158,11,0.15)', '#FCD34D') + '</td>'
            + '<td class="num-cell">' + cellPill(bl, 'rgba(239,68,68,0.16)', '#FCA5A5') + '</td>'
            + '<td class="num-cell">' + cellPill(dn, 'rgba(16,185,129,0.12)', '#6EE7B7') + '</td>'
            + '<td>' + healthPill + '</td>'
            + '<td class="mono" style="font-size:11px;color:var(--dim);white-space:nowrap">' + esc(formatTime(row.last_activity || row.updated_at || row.last_event_at)) + '</td>'
            + '</tr>';
        }).join('')
      : '<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--dim)">No products or repositories match this filter.</td></tr>';

    var timelineEvents = Array.isArray(f.recent_events) && f.recent_events.length
      ? f.recent_events
      : (Array.isArray(f.events) && f.events.length ? f.events : (state.events || []));
    timelineEvents = timelineEvents.slice(0, 14);

    var ev24 = (f.telemetry && (f.telemetry.events_24h != null ? f.telemetry.events_24h : f.telemetry.total_24h))
      || f.events_24h
      || timelineEvents.length;

    var timelineHtml = timelineEvents.length
      ? '<div class="ops-timeline">' + timelineEvents.map(function (ev, idx) {
          var eid = String(ev.id || ev.seq || idx);
          var evKind = ev.type || ev.event_type || ev.kind || 'event';
          var tone = _bbEventTone(evKind);
          var expanded = !!state.expandedTimelineIds[eid];
          var summary = ev.summary || ev.title || ev.message || (ev.payload && (ev.payload.note || ev.payload.summary || ev.payload.message)) || '';
          var rawPayload = ev.payload != null ? (typeof prettyJson === 'function' ? prettyJson(ev.payload) : JSON.stringify(ev.payload, null, 2)) : '';
          return '<div class="tl-item">'
            + '<span class="tl-node' + (tone ? ' ' + tone : '') + '"></span>'
            + '<div class="tl-head">'
            + '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">'
            + '<span class="pill ' + (tone === 'err' ? 'pill-red' : tone === 'ok' ? 'pill-emerald' : tone === 'warn' ? 'pill-amber' : 'pill-sky') + ' mono">' + esc(evKind) + '</span>'
            + '<span class="mono" style="font-size:11px;color:var(--muted)">' + esc(ev.source || 'system') + '</span>'
            + '</div>'
            + '<div style="display:flex;align-items:center;gap:8px">'
            + '<span class="mono" style="font-size:10.5px;color:var(--dim)">' + esc(formatTime(ev.received_at || ev.created_at)) + '</span>'
            + (rawPayload ? '<button type="button" class="btn btn-ghost btn-sm" style="padding:2px 6px;font-size:10.5px" data-tl-toggle="' + esc(eid) + '">' + (expanded ? 'Hide' : 'JSON') + '</button>' : '')
            + '</div>'
            + '</div>'
            + (summary ? '<div class="tl-summary">' + esc(summary) + '</div>' : '')
            + (expanded && rawPayload ? '<pre class="event-payload">' + esc(rawPayload) + '</pre>' : '')
            + '</div>';
        }).join('') + '</div>'
      : '<div class="empty-state compact"><div class="empty-title">No recent telemetry events</div><div class="empty-desc" style="margin-bottom:0">Ops events emitted in the last 24h will appear on this timeline.</div></div>';

    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<span class="pill pill-emerald"><span class="dot dot-emerald"></span>' + esc(String(matrixRows.length)) + ' products</span>'
      + '<span class="pill pill-sky">' + esc(String(totalStage)) + ' pipeline cards</span>'
      + '<span class="pill">' + esc(String(ev24)) + ' events (24h)</span>'
      + '</div>'
      + '<button type="button" class="btn btn-sm" id="ship-refresh">' + _bbIcon('refresh', '↻') + '<span>Refresh Factory</span></button>'
      + '</div>'
      + '<div class="funnel-grid">' + funnelHtml + '</div>'
      + '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<input class="input input-sm" id="ship-search" type="search" placeholder="Filter product or repo…" value="' + esc(state.shipQuery) + '" style="width:230px" />'
      + '<div class="seg-pills">'
      + '<button type="button" class="seg-pill' + (state.shipFilter === 'all' ? ' active' : '') + '" data-sh-filter="all">All</button>'
      + '<button type="button" class="seg-pill' + (state.shipFilter === 'active' ? ' active' : '') + '" data-sh-filter="active">Active</button>'
      + '<button type="button" class="seg-pill' + (state.shipFilter === 'blocked' ? ' active' : '') + '" data-sh-filter="blocked">Blocked</button>'
      + '<button type="button" class="seg-pill' + (state.shipFilter === 'ok' ? ' active' : '') + '" data-sh-filter="ok">Healthy</button>'
      + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="data-table-wrap" style="margin-bottom:18px">'
      + '<table class="data-table">'
      + '<thead><tr><th>Product / Repo</th><th class="num-cell">Backlog</th><th class="num-cell">Running</th><th class="num-cell">Review</th><th class="num-cell">Blocked</th><th class="num-cell">Done</th><th>Health</th><th>Last Activity</th></tr></thead>'
      + '<tbody>' + tableRowsHtml + '</tbody>'
      + '</table>'
      + '</div>'
      + '<section class="card">'
      + '<div class="card-header"><span class="card-title">Recent Ops Timeline</span><button type="button" class="btn btn-ghost btn-sm" id="ship-open-events">Full Stream &rarr;</button></div>'
      + timelineHtml
      + '</section>';

    document.getElementById('ship-refresh').onclick = function () {
      Promise.all([loadFactory(), loadCards(), loadEvents()]).then(function () { renderShipMatrix(body); toast('Factory refreshed', 'ok'); });
    };
    document.getElementById('ship-open-events').onclick = function () { if (typeof navigate === 'function') navigate('events', true); };

    var sInp = document.getElementById('ship-search');
    if (sInp) sInp.addEventListener('input', function () {
      state.shipQuery = this.value;
      var pos = this.selectionStart;
      renderShipMatrix(body);
      var el = document.getElementById('ship-search');
      if (el) { el.focus(); if (pos != null) el.setSelectionRange(pos, pos); }
    });

    var sfBtns = body.querySelectorAll('[data-sh-filter]');
    for (var i = 0; i < sfBtns.length; i++) {
      sfBtns[i].onclick = function () { state.shipFilter = this.getAttribute('data-sh-filter'); renderShipMatrix(body); };
    }

    var jumpBtns = body.querySelectorAll('[data-ship-jump]');
    for (var j = 0; j < jumpBtns.length; j++) {
      jumpBtns[j].onclick = function () { if (typeof navigate === 'function') navigate('board', true); };
    }

    var tlBtns = body.querySelectorAll('[data-tl-toggle]');
    for (var t = 0; t < tlBtns.length; t++) {
      tlBtns[t].onclick = function () {
        var id = this.getAttribute('data-tl-toggle');
        state.expandedTimelineIds[id] = !state.expandedTimelineIds[id];
        renderShipMatrix(body);
      };
    }
  }

  /* =========================================================
   * 4. FLEET & SCHEDULES
   * ========================================================= */
  function _bbStopFleetRun(runId) {
    return apiFetch('/v1/runs/' + encodeURIComponent(runId) + '/stop', { method: 'POST', body: {} }).then(function (res) {
      if (res.ok) {
        toast('Stop signal sent', 'ok');
        return Promise.all([loadFleet(), loadRuns()]).then(function () {
          if (state.view === 'fleet') _bbRefreshCurrentOr(renderFleetSchedules);
        });
      }
      toast(_bbParseErr(res, 'Stop failed'), 'err');
    });
  }

  function renderFleetSchedules(body) {
    ensureExtraViewStyles();
    ensureExtraState();

    var workers = (state.fleet && state.fleet.length) ? state.fleet : (state.runs || []);
    var schedules = state.schedules || [];
    var onlineCount = workers.filter(function (w) {
      var s = String(w.status || '').toLowerCase();
      return s === 'online' || s === 'running' || s === 'active' || s === 'waiting' || s === 'queued';
    }).length;

    var workersTableHtml = workers.length
      ? '<div class="data-table-wrap" style="margin-bottom:20px">'
        + '<table class="data-table">'
        + '<thead><tr><th>Worker / Handle</th><th>Status</th><th>Machine / Tier</th><th>Repo / Branch</th><th>Task / Card</th><th>Last Seen</th><th style="text-align:right">Action</th></tr></thead>'
        + '<tbody>'
        + workers.map(function (w) {
            var st = String(w.status || 'offline').toLowerCase();
            var canStop = st === 'running' || st === 'queued';
            return '<tr>'
              + '<td><div class="mono" style="font-weight:600;color:var(--text)">' + esc(w.handle || w.agent || w.name || w.id) + '</div>'
              + (w.role ? '<div style="font-size:10.5px;color:var(--dim);text-transform:uppercase">' + esc(w.role) + '</div>' : (w.source ? '<div style="font-size:10.5px;color:var(--dim)">' + esc(w.source) + '</div>' : '')) + '</td>'
              + '<td>' + statusPill(st) + (w.stale ? ' <span class="pill pill-red">stale</span>' : '') + '</td>'
              + '<td class="mono" style="font-size:11.5px">' + esc(w.machine_name || w.host || w.tier || (w.active_runs != null ? w.active_runs + ' runs' : 'cloudflare')) + '</td>'
              + '<td class="mono" style="font-size:11px"><div>' + esc(w.active_repo || w.last_repo || w.repo || '—') + '</div>' + (w.active_branch || w.last_branch || w.branch ? '<div style="color:var(--dim)">' + esc(w.active_branch || w.last_branch || w.branch) + '</div>' : '') + '</td>'
              + '<td class="mono" style="font-size:11px">' + esc(w.current_card_id || w.card_id || (w.leased_cards != null ? w.leased_cards + ' leased' : '—')) + '</td>'
              + '<td class="mono" style="font-size:11px;color:var(--dim);white-space:nowrap">' + esc(formatTime(w.last_seen_at || w.last_seen || w.heartbeat_at || w.updated_at || w.started_at || w.created_at)) + '</td>'
              + '<td style="text-align:right">' + (canStop && w.id ? '<button type="button" class="btn btn-danger btn-sm" data-fl-stop="' + esc(w.id) + '">Stop</button>' : '<span style="color:var(--dim);font-size:11px">—</span>') + '</td>'
              + '</tr>';
          }).join('')
        + '</tbody></table></div>'
      : '<div class="empty-state compact" style="margin-bottom:20px"><div class="empty-title">No active agents or worker runs</div><div class="empty-desc" style="margin-bottom:0">Connected workers and sandbox runs from <code class="mono">/v1/fleet</code> appear here live.</div></div>';

    var schedFormHtml = state.scheduleFormOpen
      ? '<form class="card" id="sched-add-form" style="margin-bottom:14px">'
        + '<div class="card-header"><span class="card-title">New Scheduled Job</span><button type="button" class="btn btn-ghost btn-sm" id="sched-form-close">Cancel</button></div>'
        + '<div class="inline-form-grid" style="margin-bottom:10px">'
        + '<div class="field-group"><label class="field-label" for="sch-name">Name</label><input class="input input-sm" id="sch-name" placeholder="Weekday PR Sweep" /></div>'
        + '<div class="field-group"><label class="field-label" for="sch-cron">UTC Cron (5-field)</label><input class="input input-sm mono" id="sch-cron" value="0 9 * * 1-5" placeholder="0 9 * * 1-5" required /></div>'
        + '<div class="field-group"><label class="field-label" for="sch-handle">Target Handle</label><input class="input input-sm mono" id="sch-handle" value="@builder-1" placeholder="@builder-1" required /></div>'
        + '<div class="field-group"><label class="field-label" for="sch-cmd">Command</label><select class="select" id="sch-cmd" style="padding:6px 26px 6px 9px;font-size:12px"><option value="/review">/review</option><option value="/audit">/audit</option><option value="/status">/status</option><option value="">None</option></select></div>'
        + '</div>'
        + '<div class="field-group" style="margin-bottom:10px"><label class="field-label" for="sch-body">Instructions / Message Body</label><input class="input input-sm" id="sch-body" placeholder="Check open PRs, failing CI, and stale tasks across active repos." required /></div>'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
        + '<button type="button" class="btn btn-sm" data-cron-preset="0 9 * * 1-5">Weekdays 09:00</button>'
        + '<button type="button" class="btn btn-sm" data-cron-preset="0 * * * *">Hourly</button>'
        + '<button type="button" class="btn btn-sm" data-cron-preset="*/15 * * * *">Every 15m</button>'
        + '</div>'
        + '<button type="submit" class="btn btn-primary btn-sm" id="sch-submit">Save Schedule</button>'
        + '</div>'
        + '</form>'
      : '';

    var schedListHtml = schedules.length
      ? '<div class="data-table-wrap">'
        + '<table class="data-table">'
        + '<thead><tr><th>Job</th><th>Cron (UTC)</th><th>Target</th><th>Command</th><th>Instructions</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>'
        + '<tbody>'
        + schedules.map(function (sc) {
            var sid = String(sc.id || '');
            var isConf = state.confirmDeleteId === 'sched:' + sid;
            var bodyTxt = typeof sc.payload === 'string' ? sc.payload : (sc.body || sc.prompt || (sc.payload && sc.payload.body) || '');
            return '<tr>'
              + '<td style="font-weight:600;color:var(--text)">' + esc(sc.name || sc.id) + '</td>'
              + '<td><span class="pill mono">' + esc(sc.cron || sc.schedule || '—') + '</span></td>'
              + '<td class="mono" style="font-size:11.5px;color:#7DD3FC">' + esc(sc.target || sc.to_handle || sc.agent || '—') + '</td>'
              + '<td>' + (sc.command ? '<span class="pill pill-violet mono">' + esc(sc.command) + '</span>' : '<span style="color:var(--dim)">—</span>') + '</td>'
              + '<td style="max-width:280px"><div class="truncate" title="' + esc(bodyTxt) + '">' + esc(bodyTxt || '—') + '</div></td>'
              + '<td>' + statusPill(sc.enabled === false ? 'stopped' : (sc.status || 'active')) + '</td>'
              + '<td style="text-align:right;white-space:nowrap">'
              + (isConf
                  ? '<button type="button" class="btn btn-danger btn-sm" data-sch-del-yes="' + esc(sid) + '">Confirm</button> <button type="button" class="btn btn-sm" data-sch-del-no="1">No</button>'
                  : '<button type="button" class="btn btn-ghost btn-sm" data-sch-del="' + esc(sid) + '" title="Delete schedule">' + _bbIcon('trash', 'Del') + '</button>')
              + '</td>'
              + '</tr>';
          }).join('')
        + '</tbody></table></div>'
      : '<div class="empty-state compact"><div class="empty-title">No scheduled jobs configured</div><div class="empty-desc" style="margin-bottom:10px">Create cron-as-message jobs to dispatch recurring checks directly to agents.</div><button type="button" class="btn btn-primary btn-sm" id="sch-empty-add">' + _bbIcon('plus', '+') + '<span>Add Schedule</span></button></div>';

    body.innerHTML =
      '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<span style="font-size:14px;font-weight:700;color:var(--text)">Live Fleet</span>'
      + '<span class="pill pill-emerald"><span class="dot dot-emerald dot-pulse"></span>' + onlineCount + ' / ' + workers.length + ' active</span>'
      + '</div>'
      + '<button type="button" class="btn btn-sm" id="fl-refresh">' + _bbIcon('refresh', '↻') + '<span>Refresh</span></button>'
      + '</div>'
      + workersTableHtml
      + '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<span style="font-size:14px;font-weight:700;color:var(--text)">Scheduled Jobs</span>'
      + '<span class="pill">' + schedules.length + ' jobs</span>'
      + '</div>'
      + '<button type="button" class="btn btn-primary btn-sm" id="sched-toggle-form">' + _bbIcon('plus', '+') + '<span>' + (state.scheduleFormOpen ? 'Close Form' : 'Add Schedule') + '</span></button>'
      + '</div>'
      + schedFormHtml
      + schedListHtml;

    document.getElementById('fl-refresh').onclick = function () {
      Promise.all([loadFleet(), loadSchedules(), loadRuns()]).then(function () { renderFleetSchedules(body); });
    };
    document.getElementById('sched-toggle-form').onclick = function () {
      state.scheduleFormOpen = !state.scheduleFormOpen;
      renderFleetSchedules(body);
    };
    var emptyAdd = document.getElementById('sch-empty-add');
    if (emptyAdd) emptyAdd.onclick = function () { state.scheduleFormOpen = true; renderFleetSchedules(body); };

    var stopBtns = body.querySelectorAll('[data-fl-stop]');
    for (var i = 0; i < stopBtns.length; i++) {
      stopBtns[i].onclick = function () { _bbStopFleetRun(this.getAttribute('data-fl-stop')); };
    }

    var form = document.getElementById('sched-add-form');
    if (form) {
      document.getElementById('sched-form-close').onclick = function () { state.scheduleFormOpen = false; renderFleetSchedules(body); };
      var cronBtns = body.querySelectorAll('[data-cron-preset]');
      for (var cp = 0; cp < cronBtns.length; cp++) {
        cronBtns[cp].onclick = function () { document.getElementById('sch-cron').value = this.getAttribute('data-cron-preset'); };
      }
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var cron = document.getElementById('sch-cron').value.trim();
        var msg = document.getElementById('sch-body').value.trim();
        var handle = document.getElementById('sch-handle').value.trim();
        if (!cron || !msg || !handle) { toast('Cron, target handle, and instructions are required', 'warn'); return; }
        var btn = document.getElementById('sch-submit');
        btn.disabled = true;
        apiFetch('/v1/schedules', {
          method: 'POST',
          body: {
            name: document.getElementById('sch-name').value.trim() || undefined,
            cron: cron,
            target: handle,
            to_handle: handle,
            command: document.getElementById('sch-cmd').value || undefined,
            payload: msg,
            body: msg,
            enabled: true
          }
        }).then(function (res) {
          if (res.ok) {
            toast('Schedule created', 'ok');
            state.scheduleFormOpen = false;
            return loadSchedules().then(function () { renderFleetSchedules(body); });
          }
          toast(_bbParseErr(res, 'Schedule creation failed'), 'err');
        }).finally(function () { btn.disabled = false; });
      });
    }

    var delBtns = body.querySelectorAll('[data-sch-del]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].onclick = function () { state.confirmDeleteId = 'sched:' + this.getAttribute('data-sch-del'); renderFleetSchedules(body); };
    }
    var delNo = body.querySelectorAll('[data-sch-del-no]');
    for (var dn = 0; dn < delNo.length; dn++) {
      delNo[dn].onclick = function () { state.confirmDeleteId = ''; renderFleetSchedules(body); };
    }
    var delYes = body.querySelectorAll('[data-sch-del-yes]');
    for (var dy = 0; dy < delYes.length; dy++) {
      delYes[dy].onclick = function () {
        var sid = this.getAttribute('data-sch-del-yes');
        apiFetch('/v1/schedules/' + encodeURIComponent(sid), { method: 'DELETE' }).then(function (res) {
          state.confirmDeleteId = '';
          if (res.ok) {
            toast('Schedule deleted', 'ok');
            return loadSchedules().then(function () { renderFleetSchedules(body); });
          }
          toast(_bbParseErr(res, 'Delete failed'), 'err');
        });
      };
    }
  }

  /* =========================================================
   * 5. STANDARDS, TEAM & API KEYS
   * ========================================================= */
  function setSettingsTab(tab) {
    ensureExtraState();
    if (tab === 'standards' || tab === 'team' || tab === 'keys' || tab === 'cloudflare') state.settingsTab = tab;
    if (state.view === 'settings' || state.view === 'standards') _bbRefreshCurrentOr(renderStandardsSettings);
  }

  function _bbDownloadJson(filename, obj) {
    try {
      var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast('Exported ' + filename, 'ok');
    } catch (e) {
      toast('Export failed', 'err');
    }
  }

  function openNewApiKeyModal() {
    ensureExtraViewStyles();
    ensureExtraState();
    openModal(
      'Generate MCP API Key',
      '<div class="field-group"><label class="field-label" for="mak-label">Key Label</label><input class="input" id="mak-label" placeholder="Claude Desktop — Workstation" autofocus /></div>'
      + '<p style="font-size:11.5px;color:var(--dim);line-height:1.45">Only the SHA-256 hash and prefix are stored in D1 (<code class="mono">bb_api_keys</code>). The plaintext key is displayed <strong>once</strong> after creation.</p>',
      '<button type="button" class="btn" id="mak-cancel">Cancel</button><button type="button" class="btn btn-primary" id="mak-submit">Generate Key</button>',
      function () {
        document.getElementById('mak-cancel').onclick = closeModal;
        document.getElementById('mak-submit').onclick = function () {
          var label = document.getElementById('mak-label').value.trim();
          if (!label) { toast('Key label is required', 'warn'); return; }
          var btn = this;
          btn.disabled = true;
          apiFetch('/v1/api-keys', { method: 'POST', body: { label: label, name: label } }).then(function (res) {
            if (res.ok) {
              var created = res.data || {};
              var plaintext = created.key || created.token || created.plaintext || created.secret || (created.api_key && (created.api_key.key || created.api_key.plaintext)) || '';
              if (plaintext) {
                state.newlyCreatedApiKey = { label: label, key: plaintext };
              }
              closeModal();
              state.settingsTab = 'keys';
              toast('API key generated — copy it now', 'ok');
              return loadApiKeys().then(function () {
                if (typeof navigate === 'function' && state.view !== 'settings' && state.view !== 'standards') {
                  navigate('settings', true);
                } else {
                  _bbRefreshCurrentOr(renderStandardsSettings);
                }
              });
            }
            toast(_bbParseErr(res, 'Key generation failed'), 'err');
          }).finally(function () { btn.disabled = false; });
        };
      }
    );
  }

  function _bbRenderStandardsTab(body) {
    var stds = state.standards || [];
    var catMap = {};
    function stdCat(st) {
      if (st.category) return String(st.category).toLowerCase();
      var tg = typeof parseTags === 'function' ? parseTags(st.tags) : [];
      return tg.length ? String(tg[0]).toLowerCase() : 'general';
    }
    for (var i = 0; i < stds.length; i++) {
      catMap[stdCat(stds[i])] = true;
    }
    var cats = Object.keys(catMap).sort();
    var q = state.stdQuery.trim().toLowerCase();
    var filtered = stds.filter(function (s) {
      var c = stdCat(s);
      if (state.stdCategoryFilter !== 'all' && c !== state.stdCategoryFilter) return false;
      if (!q) return true;
      return [s.title, s.body, s.content, c, s.id].join(' ').toLowerCase().indexOf(q) >= 0;
    });

    var listHtml = filtered.length
      ? '<div class="list-stack">' + filtered.map(function (s) {
          var sid = String(s.id || '');
          var isEditing = state.editingStdId === sid;
          var isDelConf = state.confirmDeleteId === 'std:' + sid;
          if (isEditing) {
            return '<div class="card" style="border-color:var(--accent-line)">'
              + '<div class="field-row" style="margin-bottom:10px">'
              + '<div class="field-group"><label class="field-label">Title</label><input class="input input-sm" id="std-edit-title" value="' + esc(s.title || '') + '" /></div>'
              + '<div class="field-group"><label class="field-label">Category</label><input class="input input-sm mono" id="std-edit-cat" value="' + esc(s.category || 'general') + '" /></div>'
              + '</div>'
              + '<div class="field-group" style="margin-bottom:10px"><label class="field-label">Body (Markdown)</label><textarea class="textarea" id="std-edit-body">' + esc(s.body != null ? s.body : (s.content || '')) + '</textarea></div>'
              + '<div style="display:flex;justify-content:flex-end;gap:8px">'
              + '<button type="button" class="btn btn-sm" id="std-edit-cancel">Cancel</button>'
              + '<button type="button" class="btn btn-primary btn-sm" data-std-save="' + esc(sid) + '">Save Changes</button>'
              + '</div></div>';
          }
          return '<article class="row-card">'
            + '<div class="row-main">'
            + '<div class="row-title-line"><span class="row-title">' + esc(s.title || s.name || sid) + '</span><span class="pill pill-sky mono">' + esc(stdCat(s)) + '</span></div>'
            + '<div class="row-sub" style="white-space:pre-wrap;margin-top:6px">' + esc(s.body != null ? s.body : (s.content || '')) + '</div>'
            + '<div class="row-meta"><span class="mono">' + esc(sid) + '</span><span>Updated ' + esc(formatTime(s.updated_at || s.created_at)) + '</span></div>'
            + '</div>'
            + '<div class="row-actions">'
            + (isDelConf
                ? '<button type="button" class="btn btn-danger btn-sm" data-std-del-yes="' + esc(sid) + '">Confirm Delete</button><button type="button" class="btn btn-sm" data-std-del-no="1">Cancel</button>'
                : '<button type="button" class="btn btn-sm" data-std-edit="' + esc(sid) + '">Edit</button><button type="button" class="btn btn-ghost btn-sm" data-std-del="' + esc(sid) + '" title="Delete standard">' + _bbIcon('trash', 'Del') + '</button>')
            + '</div>'
            + '</article>';
        }).join('') + '</div>'
      : '<div class="empty-state compact"><div class="empty-title">No standards found</div><div class="empty-desc" style="margin-bottom:0">Add operational rules and engineering standards below to inject into every MCP agent session.</div></div>';

    return '<form class="card" id="std-new-form" style="margin-bottom:14px">'
      + '<div class="card-header"><span class="card-title">Add Standard / Rule</span><button type="button" class="btn btn-sm" id="std-export-btn">Export JSON</button></div>'
      + '<div class="field-row" style="margin-bottom:10px">'
      + '<div class="field-group"><label class="field-label" for="std-new-title">Title</label><input class="input input-sm" id="std-new-title" placeholder="Zero-downtime D1 migration rule" required /></div>'
      + '<div class="field-group"><label class="field-label" for="std-new-cat">Category</label><input class="input input-sm mono" id="std-new-cat" value="engineering" placeholder="engineering, security, delivery…" /></div>'
      + '</div>'
      + '<div class="field-group" style="margin-bottom:10px"><label class="field-label" for="std-new-body">Rule Text (Markdown)</label><textarea class="textarea" id="std-new-body" style="min-height:70px" placeholder="State the concrete rule agents and humans must follow…" required></textarea></div>'
      + '<div style="display:flex;justify-content:flex-end"><button type="submit" class="btn btn-primary btn-sm" id="std-new-submit">' + _bbIcon('plus', '+') + '<span>Create Standard</span></button></div>'
      + '</form>'
      + '<div class="toolbar">'
      + '<div class="toolbar-group">'
      + '<input class="input input-sm" id="std-search" type="search" placeholder="Search standards…" value="' + esc(state.stdQuery) + '" style="width:220px" />'
      + '<div class="seg-pills">'
      + '<button type="button" class="seg-pill' + (state.stdCategoryFilter === 'all' ? ' active' : '') + '" data-st-cat="all">All (' + stds.length + ')</button>'
      + cats.map(function (c) { return '<button type="button" class="seg-pill' + (state.stdCategoryFilter === c ? ' active' : '') + '" data-st-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('')
      + '</div>'
      + '</div>'
      + '</div>'
      + listHtml;
  }

  function _bbRenderTeamTab() {
    var members = state.team || [];
    var rows = members.length
      ? '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Member</th><th>Email</th><th>Role</th><th>Status</th><th>Added</th><th style="text-align:right">Action</th></tr></thead><tbody>'
        + members.map(function (m) {
            var mid = String(m.id || m.email || '');
            var isDel = state.confirmDeleteId === 'team:' + mid;
            var ini = typeof initials === 'function' ? initials(m.name, m.email) : String(m.name || m.email || 'M').slice(0, 2).toUpperCase();
            return '<tr>'
              + '<td><div style="display:flex;align-items:center;gap:9px"><span class="user-avatar" style="width:26px;height:26px;font-size:10px">' + esc(ini) + '</span><span style="font-weight:600;color:var(--text)">' + esc(m.name || m.email || mid) + '</span></div></td>'
              + '<td class="mono" style="font-size:11.5px">' + esc(m.email || '—') + '</td>'
              + '<td><span class="pill ' + (m.role === 'owner' ? 'pill-red' : m.role === 'admin' ? 'pill-amber' : 'pill-sky') + ' mono">' + esc(m.role || 'member') + '</span></td>'
              + '<td>' + statusPill(m.status || 'active') + '</td>'
              + '<td class="mono" style="font-size:11px;color:var(--dim)">' + esc(formatTime(m.created_at || m.added_at)) + '</td>'
              + '<td style="text-align:right;white-space:nowrap">'
              + (isDel
                  ? '<button type="button" class="btn btn-danger btn-sm" data-tm-del-yes="' + esc(mid) + '">Remove</button> <button type="button" class="btn btn-sm" data-tm-del-no="1">No</button>'
                  : '<button type="button" class="btn btn-ghost btn-sm" data-tm-del="' + esc(mid) + '" title="Remove member">' + _bbIcon('trash', 'Del') + '</button>')
              + '</td>'
              + '</tr>';
          }).join('')
        + '</tbody></table></div>'
      : '<div class="empty-state compact"><div class="empty-title">No workspace members listed yet</div><div class="empty-desc" style="margin-bottom:0">Invite teammates by email above to manage workspace roles in <code class="mono">bb_team_members</code>.</div></div>';

    return '<form class="card" id="team-add-form" style="margin-bottom:14px">'
      + '<div class="card-header"><span class="card-title">Add Team Member</span></div>'
      + '<div class="inline-form-grid">'
      + '<div class="field-group"><label class="field-label" for="tm-name">Name</label><input class="input input-sm" id="tm-name" placeholder="Full Name" /></div>'
      + '<div class="field-group"><label class="field-label" for="tm-email">Email</label><input class="input input-sm mono" id="tm-email" type="email" placeholder="teammate@snxwfairies.com" required /></div>'
      + '<div class="field-group"><label class="field-label" for="tm-role">Role</label><select class="select" id="tm-role" style="padding:6px 26px 6px 9px;font-size:12px"><option value="member">member</option><option value="admin">admin</option><option value="viewer">viewer</option><option value="owner">owner</option></select></div>'
      + '<button type="submit" class="btn btn-primary btn-sm" id="tm-submit" style="height:31px">' + _bbIcon('plus', '+') + '<span>Add Member</span></button>'
      + '</div></form>'
      + rows;
  }

  function _bbRenderApiKeysTab() {
    var keys = state.apiKeys || [];
    var bannerHtml = '';
    if (state.newlyCreatedApiKey && state.newlyCreatedApiKey.key) {
      var nk = state.newlyCreatedApiKey;
      var mcpJson = JSON.stringify({ mcpServers: { bloodboard: { url: 'https://snxwboard.app/mcp', headers: { Authorization: 'Bearer ' + nk.key } } } }, null, 2);
      bannerHtml =
        '<div class="secret-banner" role="alert">'
        + '<div class="secret-banner-head">'
        + '<span class="secret-banner-title">' + _bbIcon('key', '🔑') + '<span>Copy your new API key now — shown once only (' + esc(nk.label || 'MCP Key') + ')</span></span>'
        + '<button type="button" class="btn btn-ghost btn-sm" id="ak-dismiss-banner">Dismiss</button>'
        + '</div>'
        + '<div class="secret-key-box mono" id="ak-new-value">' + esc(nk.key) + '</div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
        + '<button type="button" class="btn btn-primary btn-sm" id="ak-copy-raw">' + _bbIcon('copy', '') + '<span>Copy API Key</span></button>'
        + '<button type="button" class="btn btn-sm" id="ak-copy-mcp">' + _bbIcon('copy', '') + '<span>Copy MCP JSON Config</span></button>'
        + '</div>'
        + '<div style="font-size:11px;color:#FCA5A5">Stored in D1 as SHA-256 hash only. Once dismissed, this plaintext value cannot be retrieved.</div>'
        + '</div>';
      state._bbLastMcpConfigSnippet = mcpJson;
    }

    var tableHtml = keys.length
      ? '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Label</th><th>Key Prefix</th><th>Created By</th><th>Created</th><th>Last Used</th><th>Status</th><th style="text-align:right">Action</th></tr></thead><tbody>'
        + keys.map(function (k) {
            var kid = String(k.id || '');
            var isRevoked = Boolean(k.revoked_at || k.revoked || k.active === false || String(k.status || '').toLowerCase() === 'revoked');
            var isDel = state.confirmDeleteId === 'key:' + kid;
            var prefix = k.prefix || k.key_prefix || 'bb_live_••••';
            return '<tr>'
              + '<td style="font-weight:600;color:var(--text)">' + esc(k.label || k.name || kid) + '</td>'
              + '<td><span class="pill mono">' + esc(prefix) + '&hellip;</span></td>'
              + '<td class="mono" style="font-size:11px;color:var(--muted)">' + esc(k.created_by || k.owner || k.user_email || '—') + '</td>'
              + '<td class="mono" style="font-size:11px;color:var(--dim)">' + esc(formatTime(k.created_at)) + '</td>'
              + '<td class="mono" style="font-size:11px;color:var(--dim)">' + esc(k.last_used_at ? formatTime(k.last_used_at) : 'Never') + '</td>'
              + '<td>' + (isRevoked ? '<span class="pill pill-red">revoked</span>' : '<span class="pill pill-emerald">active</span>') + '</td>'
              + '<td style="text-align:right;white-space:nowrap">'
              + (isRevoked
                  ? '<span style="color:var(--dim);font-size:11px">—</span>'
                  : (isDel
                      ? '<button type="button" class="btn btn-danger btn-sm" data-ak-del-yes="' + esc(kid) + '">Confirm Revoke</button> <button type="button" class="btn btn-sm" data-ak-del-no="1">No</button>'
                      : '<button type="button" class="btn btn-danger btn-sm" data-ak-del="' + esc(kid) + '">Revoke</button>'))
              + '</td>'
              + '</tr>';
          }).join('')
        + '</tbody></table></div>'
      : '<div class="empty-state compact"><div class="empty-title">No personal MCP API keys yet</div><div class="empty-desc" style="margin-bottom:0">Generate a self-serve <code class="mono">bb_live_...</code> key above for Claude Desktop, Cursor, or CI agents.</div></div>';

    return bannerHtml
      + '<form class="card" id="ak-gen-form" style="margin-bottom:14px">'
      + '<div class="card-header"><span class="card-title">Self-Serve MCP API Keys</span><span class="card-meta">SHA-256 hashed in D1 &middot; zero plaintext storage</span></div>'
      + '<div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">'
      + '<div class="field-group" style="flex:1;min-width:220px"><label class="field-label" for="ak-label-input">Key Label</label><input class="input input-sm" id="ak-label-input" placeholder="e.g. Claude Code — WS2" required /></div>'
      + '<button type="submit" class="btn btn-primary btn-sm" id="ak-gen-btn" style="height:31px">' + _bbIcon('key', '') + '<span>Generate Key</span></button>'
      + '</div></form>'
      + tableHtml;
  }

  function _bbRenderCloudflareTab() {
    var cf = state.cfIntegration || { connected: false };
    var res = state.cfResources || null;
    var u = state.user || {};
    var wsLabel = u.isOwnerWorkspace ? 'SnxwFairies HQ' : ('Isolated Workspace · ' + (u.workspaceId || 'tenant'));
    var deployUrl = 'https://deploy.workers.cloudflare.com/?url=https://github.com/SnxwFairies-Public-Innovations/bloodboard/tree/main/cloudflare';

    var heroCard =
      '<div class="card" style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">'
      + '<div style="min-width:0;flex:1">'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
      + '<span style="font-size:14px;font-weight:700;color:var(--text)">Cloudflare Account (BYO)</span>'
      + (cf.connected ? '<span class="pill pill-emerald"><span class="dot dot-emerald"></span>Connected</span>' : '<span class="pill">Not connected</span>')
      + '<span class="pill mono">' + esc(wsLabel) + '</span>'
      + '</div>'
      + '<p style="margin-top:5px;font-size:12px;color:var(--muted);line-height:1.45">Connect your own Cloudflare account to inspect live Workers, D1 databases, and Pages projects — scoped strictly to this workspace. API tokens are encrypted at rest with AES-GCM and never returned in plaintext.</p>'
      + '</div>'
      + '<a href="' + esc(deployUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Deploy to Your Own Cloudflare &rarr;</a>'
      + '</div>';

    if (!cf.connected) {
      return heroCard
        + '<form class="card" id="cf-connect-form">'
        + '<div class="card-header"><span class="card-title">Connect Cloudflare API Token</span><span class="card-meta">Verified live before saving</span></div>'
        + '<div class="field-row" style="margin-bottom:10px">'
        + '<div class="field-group"><label class="field-label" for="cf-account-id">Cloudflare Account ID</label><input class="input input-sm mono" id="cf-account-id" placeholder="32-char hex account ID" required /></div>'
        + '<div class="field-group"><label class="field-label" for="cf-label">Connection Label (optional)</label><input class="input input-sm" id="cf-label" placeholder="Production Cloudflare" /></div>'
        + '</div>'
        + '<div class="field-group" style="margin-bottom:10px"><label class="field-label" for="cf-api-token">API Token (read: Account, Workers, D1, Pages)</label><input class="input input-sm mono" id="cf-api-token" type="password" placeholder="Paste Cloudflare API token" autocomplete="off" required /></div>'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">'
        + '<span style="font-size:11px;color:var(--dim)">Validated against <code class="mono">api.cloudflare.com/client/v4/accounts/:id</code> server-side.</span>'
        + '<button type="submit" class="btn btn-primary btn-sm" id="cf-connect-btn">Verify &amp; Connect</button>'
        + '</div>'
        + '</form>';
    }

    var isDisconn = state.confirmDeleteId === 'cf:disconnect';
    var connCard =
      '<div class="card" style="margin-bottom:14px">'
      + '<div class="card-header">'
      + '<div><div class="card-title">' + esc(cf.label || 'Connected Cloudflare Account') + '</div>'
      + '<div class="card-meta mono" style="margin-top:2px">Account: ' + esc(cf.account_id || '—') + ' &middot; Token: ' + esc(cf.token_prefix || 'cf_••••') + '&hellip; &middot; Updated ' + esc(formatTime(cf.updated_at)) + '</div></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + '<button type="button" class="btn btn-sm" id="cf-load-res"' + (state.cfResourcesLoading ? ' disabled' : '') + '>' + (state.cfResourcesLoading ? 'Loading…' : 'Load Live Resources') + '</button>'
      + (isDisconn
          ? '<button type="button" class="btn btn-danger btn-sm" id="cf-disconn-yes">Confirm Disconnect</button><button type="button" class="btn btn-sm" id="cf-disconn-no">Cancel</button>'
          : '<button type="button" class="btn btn-danger btn-sm" id="cf-disconn-btn">Disconnect</button>')
      + '</div></div></div>';

    var resHtml = '';
    if (res) {
      var workers = Array.isArray(res.workers) ? res.workers : [];
      var d1s = Array.isArray(res.d1_databases) ? res.d1_databases : [];
      var pages = Array.isArray(res.pages_projects) ? res.pages_projects : [];

      resHtml =
        '<div class="kpi-grid" style="margin-bottom:14px">'
        + '<div class="kpi-card"><div class="kpi-label">Workers</div><div class="kpi-value">' + workers.length + '</div><div class="kpi-sub">Active scripts</div></div>'
        + '<div class="kpi-card"><div class="kpi-label">D1 Databases</div><div class="kpi-value">' + d1s.length + '</div><div class="kpi-sub">Edge SQLite</div></div>'
        + '<div class="kpi-card"><div class="kpi-label">Pages Projects</div><div class="kpi-value">' + pages.length + '</div><div class="kpi-sub">Static &amp; SSR</div></div>'
        + '</div>'
        + '<div class="overview-grid">'
        + '<section class="card"><div class="card-header"><span class="card-title">Workers (' + workers.length + ')</span></div>'
        + (workers.length
            ? '<div class="list-stack">' + workers.slice(0, 20).map(function (w) {
                var name = w.id || w.name || w.script || 'worker';
                return '<div class="row-card" style="padding:8px 11px"><div class="row-main"><div class="mono" style="font-size:12px;font-weight:600">' + esc(name) + '</div><div class="row-sub mono">' + esc(formatTime(w.modified_on || w.created_on || '')) + '</div></div></div>';
              }).join('') + '</div>'
            : '<div class="empty-state compact"><div class="empty-desc" style="margin-bottom:0">No Workers returned.</div></div>')
        + '</section>'
        + '<section class="card"><div class="card-header"><span class="card-title">D1 Databases (' + d1s.length + ')</span></div>'
        + (d1s.length
            ? '<div class="list-stack">' + d1s.slice(0, 20).map(function (d) {
                return '<div class="row-card" style="padding:8px 11px"><div class="row-main"><div class="mono" style="font-size:12px;font-weight:600">' + esc(d.name || d.uuid) + '</div><div class="row-sub mono">' + esc(d.uuid || '') + '</div></div></div>';
              }).join('') + '</div>'
            : '<div class="empty-state compact"><div class="empty-desc" style="margin-bottom:0">No D1 databases returned.</div></div>')
        + '</section>'
        + '<section class="card" style="grid-column:1 / -1"><div class="card-header"><span class="card-title">Pages Projects (' + pages.length + ')</span></div>'
        + (pages.length
            ? '<div class="tools-grid">' + pages.slice(0, 20).map(function (p) {
                var sub = p.subdomain ? ('https://' + p.subdomain) : '';
                return '<div class="tool-card"><div class="tool-name">' + esc(p.name || 'pages') + '</div><div class="tool-desc mono">' + esc(sub || p.production_branch || '—') + '</div></div>';
              }).join('') + '</div>'
            : '<div class="empty-state compact"><div class="empty-desc" style="margin-bottom:0">No Pages projects returned.</div></div>')
        + '</section>'
        + '</div>';
    } else {
      resHtml = '<div class="empty-state compact"><div class="empty-title">Resources not fetched yet</div><div class="empty-desc" style="margin-bottom:10px">Click &ldquo;Load Live Resources&rdquo; to query Workers, D1, and Pages directly from Cloudflare using your encrypted workspace token.</div><button type="button" class="btn btn-primary btn-sm" id="cf-load-res-empty">Load Live Resources</button></div>';
    }

    return heroCard + connCard + resHtml;
  }

  function _bbWireCloudflareTab(body) {
    var form = document.getElementById('cf-connect-form');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var accountId = document.getElementById('cf-account-id').value.trim();
      var apiToken = document.getElementById('cf-api-token').value.trim();
      var label = document.getElementById('cf-label').value.trim();
      if (!accountId || !apiToken) { toast('Account ID and API token are required', 'warn'); return; }
      var btn = document.getElementById('cf-connect-btn');
      btn.disabled = true;
      btn.textContent = 'Verifying…';
      apiFetch('/v1/integrations/cloudflare', {
        method: 'POST',
        body: { account_id: accountId, api_token: apiToken, label: label || undefined }
      }).then(function (res) {
        if (res.ok) {
          state.cfIntegration = Object.assign({ connected: true }, res.data || {});
          state.cfResources = null;
          toast('Cloudflare account connected', 'ok');
          return loadCloudflareResources().then(function () { renderStandardsSettings(body); });
        }
        toast(_bbParseErr(res, 'Cloudflare verification failed'), 'err');
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = 'Verify & Connect';
      });
    });

    function triggerLoad() {
      loadCloudflareResources().then(function () { renderStandardsSettings(body); });
    }
    var lr = document.getElementById('cf-load-res');
    if (lr) lr.onclick = triggerLoad;
    var lre = document.getElementById('cf-load-res-empty');
    if (lre) lre.onclick = triggerLoad;

    var db = document.getElementById('cf-disconn-btn');
    if (db) db.onclick = function () { state.confirmDeleteId = 'cf:disconnect'; renderStandardsSettings(body); };
    var dn = document.getElementById('cf-disconn-no');
    if (dn) dn.onclick = function () { state.confirmDeleteId = ''; renderStandardsSettings(body); };
    var dy = document.getElementById('cf-disconn-yes');
    if (dy) dy.onclick = function () {
      apiFetch('/v1/integrations/cloudflare', { method: 'DELETE' }).then(function (res) {
        state.confirmDeleteId = '';
        if (res.ok) {
          state.cfIntegration = { connected: false };
          state.cfResources = null;
          toast('Cloudflare account disconnected', 'ok');
          renderStandardsSettings(body);
        } else {
          toast(_bbParseErr(res, 'Disconnect failed'), 'err');
        }
      });
    };
  }

  function renderStandardsSettings(body) {
    ensureExtraViewStyles();
    ensureExtraState();

    var tab = state.settingsTab || 'standards';
    var cfConnected = !!(state.cfIntegration && state.cfIntegration.connected);
    var tabsHtml =
      '<div class="toolbar">'
      + '<div class="seg-pills">'
      + '<button type="button" class="seg-pill' + (tab === 'standards' ? ' active' : '') + '" data-set-tab="standards">Standards (' + (state.standards || []).length + ')</button>'
      + '<button type="button" class="seg-pill' + (tab === 'team' ? ' active' : '') + '" data-set-tab="team">Team (' + (state.team || []).length + ')</button>'
      + '<button type="button" class="seg-pill' + (tab === 'keys' ? ' active' : '') + '" data-set-tab="keys">MCP API Keys (' + (state.apiKeys || []).length + ')</button>'
      + '<button type="button" class="seg-pill' + (tab === 'cloudflare' ? ' active' : '') + '" data-set-tab="cloudflare">' + (cfConnected ? '<span class="dot dot-emerald" style="width:6px;height:6px;margin-right:5px"></span>' : '') + 'Cloudflare</button>'
      + '</div>'
      + '<button type="button" class="btn btn-sm" id="set-refresh">' + _bbIcon('refresh', '↻') + '<span>Refresh</span></button>'
      + '</div>';

    var contentHtml = tab === 'team'
      ? _bbRenderTeamTab()
      : (tab === 'keys'
          ? _bbRenderApiKeysTab()
          : (tab === 'cloudflare' ? _bbRenderCloudflareTab() : _bbRenderStandardsTab(body)));
    body.innerHTML = tabsHtml + contentHtml;

    var tabBtns = body.querySelectorAll('[data-set-tab]');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].onclick = function () {
        state.settingsTab = this.getAttribute('data-set-tab');
        state.confirmDeleteId = '';
        state.editingStdId = '';
        renderStandardsSettings(body);
      };
    }

    document.getElementById('set-refresh').onclick = function () {
      Promise.all([loadStandards(), loadTeam(), loadApiKeys(), loadCloudflareIntegration()]).then(function () { renderStandardsSettings(body); toast('Settings synced', 'ok'); });
    };

    if (tab === 'standards') _bbWireStandardsTab(body);
    else if (tab === 'team') _bbWireTeamTab(body);
    else if (tab === 'keys') _bbWireApiKeysTab(body);
    else _bbWireCloudflareTab(body);
  }

  function _bbWireStandardsTab(body) {
    var expBtn = document.getElementById('std-export-btn');
    if (expBtn) expBtn.onclick = function () {
      _bbDownloadJson('bloodboard-standards.json', { exported_at: new Date().toISOString(), standards: state.standards || [] });
    };

    var newForm = document.getElementById('std-new-form');
    if (newForm) newForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var title = document.getElementById('std-new-title').value.trim();
      var text = document.getElementById('std-new-body').value.trim();
      if (!title || !text) return;
      var btn = document.getElementById('std-new-submit');
      btn.disabled = true;
          apiFetch('/v1/standards', {
            method: 'POST',
            body: (function () {
              var catVal = document.getElementById('std-new-cat').value.trim() || 'general';
              return { title: title, category: catVal, tags: [catVal], body: text, content: text };
            })()
          }).then(function (res) {
        if (res.ok) {
          toast('Standard created', 'ok');
          return loadStandards().then(function () { renderStandardsSettings(body); });
        }
        toast(_bbParseErr(res, 'Create standard failed'), 'err');
      }).finally(function () { btn.disabled = false; });
    });

    var sInp = document.getElementById('std-search');
    if (sInp) sInp.addEventListener('input', function () {
      state.stdQuery = this.value;
      var pos = this.selectionStart;
      renderStandardsSettings(body);
      var el = document.getElementById('std-search');
      if (el) { el.focus(); if (pos != null) el.setSelectionRange(pos, pos); }
    });

    var catBtns = body.querySelectorAll('[data-st-cat]');
    for (var c = 0; c < catBtns.length; c++) {
      catBtns[c].onclick = function () { state.stdCategoryFilter = this.getAttribute('data-st-cat'); renderStandardsSettings(body); };
    }

    var editBtns = body.querySelectorAll('[data-std-edit]');
    for (var e = 0; e < editBtns.length; e++) {
      editBtns[e].onclick = function () { state.editingStdId = this.getAttribute('data-std-edit'); renderStandardsSettings(body); };
    }
    var editCancel = document.getElementById('std-edit-cancel');
    if (editCancel) editCancel.onclick = function () { state.editingStdId = ''; renderStandardsSettings(body); };

    var saveBtns = body.querySelectorAll('[data-std-save]');
    for (var sv = 0; sv < saveBtns.length; sv++) {
      saveBtns[sv].onclick = function () {
        var sid = this.getAttribute('data-std-save');
        var title = document.getElementById('std-edit-title').value.trim();
        var cat = document.getElementById('std-edit-cat').value.trim() || 'general';
        var btxt = document.getElementById('std-edit-body').value.trim();
        if (!title || !btxt) { toast('Title and body are required', 'warn'); return; }
        apiFetch('/v1/standards/' + encodeURIComponent(sid), {
          method: 'PUT',
          body: { title: title, category: cat, tags: [cat], body: btxt, content: btxt }
        }).then(function (res) {
          if (res.ok) {
            state.editingStdId = '';
            toast('Standard updated', 'ok');
            return loadStandards().then(function () { renderStandardsSettings(body); });
          }
          toast(_bbParseErr(res, 'Update failed'), 'err');
        });
      };
    }

    var delBtns = body.querySelectorAll('[data-std-del]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].onclick = function () { state.confirmDeleteId = 'std:' + this.getAttribute('data-std-del'); renderStandardsSettings(body); };
    }
    var delNo = body.querySelectorAll('[data-std-del-no]');
    for (var dn = 0; dn < delNo.length; dn++) {
      delNo[dn].onclick = function () { state.confirmDeleteId = ''; renderStandardsSettings(body); };
    }
    var delYes = body.querySelectorAll('[data-std-del-yes]');
    for (var dy = 0; dy < delYes.length; dy++) {
      delYes[dy].onclick = function () {
        var sid = this.getAttribute('data-std-del-yes');
        apiFetch('/v1/standards/' + encodeURIComponent(sid), { method: 'DELETE' }).then(function (res) {
          state.confirmDeleteId = '';
          if (res.ok) {
            toast('Standard deleted', 'ok');
            return loadStandards().then(function () { renderStandardsSettings(body); });
          }
          toast(_bbParseErr(res, 'Delete failed'), 'err');
        });
      };
    }
  }

  function _bbWireTeamTab(body) {
    var form = document.getElementById('team-add-form');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = document.getElementById('tm-email').value.trim();
      if (!email) return;
      var btn = document.getElementById('tm-submit');
      btn.disabled = true;
      apiFetch('/v1/team', {
        method: 'POST',
        body: { name: document.getElementById('tm-name').value.trim() || email.split('@')[0], email: email, role: document.getElementById('tm-role').value }
      }).then(function (res) {
        if (res.ok) {
          toast('Team member added', 'ok');
          return loadTeam().then(function () { renderStandardsSettings(body); });
        }
        toast(_bbParseErr(res, 'Add member failed'), 'err');
      }).finally(function () { btn.disabled = false; });
    });

    var delBtns = body.querySelectorAll('[data-tm-del]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].onclick = function () { state.confirmDeleteId = 'team:' + this.getAttribute('data-tm-del'); renderStandardsSettings(body); };
    }
    var delNo = body.querySelectorAll('[data-tm-del-no]');
    for (var dn = 0; dn < delNo.length; dn++) {
      delNo[dn].onclick = function () { state.confirmDeleteId = ''; renderStandardsSettings(body); };
    }
    var delYes = body.querySelectorAll('[data-tm-del-yes]');
    for (var dy = 0; dy < delYes.length; dy++) {
      delYes[dy].onclick = function () {
        var mid = this.getAttribute('data-tm-del-yes');
        apiFetch('/v1/team/' + encodeURIComponent(mid), { method: 'DELETE' }).then(function (res) {
          state.confirmDeleteId = '';
          if (res.ok) {
            toast('Member removed', 'ok');
            return loadTeam().then(function () { renderStandardsSettings(body); });
          }
          toast(_bbParseErr(res, 'Remove member failed'), 'err');
        });
      };
    }
  }

  function _bbWireApiKeysTab(body) {
    var form = document.getElementById('ak-gen-form');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var label = document.getElementById('ak-label-input').value.trim();
      if (!label) return;
      var btn = document.getElementById('ak-gen-btn');
      btn.disabled = true;
      apiFetch('/v1/api-keys', { method: 'POST', body: { label: label, name: label } }).then(function (res) {
        if (res.ok) {
          var d = res.data || {};
          var plaintext = d.key || d.token || d.plaintext || d.secret || (d.api_key && (d.api_key.key || d.api_key.plaintext)) || '';
          if (plaintext) state.newlyCreatedApiKey = { label: label, key: plaintext };
          toast('API key generated — copy it now', 'ok');
          return loadApiKeys().then(function () { renderStandardsSettings(body); });
        }
        toast(_bbParseErr(res, 'Key generation failed'), 'err');
      }).finally(function () { btn.disabled = false; });
    });

    var dismissBtn = document.getElementById('ak-dismiss-banner');
    if (dismissBtn) dismissBtn.onclick = function () {
      state.newlyCreatedApiKey = null;
      state._bbLastMcpConfigSnippet = '';
      renderStandardsSettings(body);
    };
    var copyRaw = document.getElementById('ak-copy-raw');
    if (copyRaw && state.newlyCreatedApiKey) copyRaw.onclick = function () {
      copyText(state.newlyCreatedApiKey.key, 'API key copied to clipboard');
    };
    var copyMcp = document.getElementById('ak-copy-mcp');
    if (copyMcp && state._bbLastMcpConfigSnippet) copyMcp.onclick = function () {
      copyText(state._bbLastMcpConfigSnippet, 'Copied MCP JSON config');
    };

    var delBtns = body.querySelectorAll('[data-ak-del]');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].onclick = function () { state.confirmDeleteId = 'key:' + this.getAttribute('data-ak-del'); renderStandardsSettings(body); };
    }
    var delNo = body.querySelectorAll('[data-ak-del-no]');
    for (var dn = 0; dn < delNo.length; dn++) {
      delNo[dn].onclick = function () { state.confirmDeleteId = ''; renderStandardsSettings(body); };
    }
    var delYes = body.querySelectorAll('[data-ak-del-yes]');
    for (var dy = 0; dy < delYes.length; dy++) {
      delYes[dy].onclick = function () {
        var kid = this.getAttribute('data-ak-del-yes');
        apiFetch('/v1/api-keys/' + encodeURIComponent(kid), { method: 'DELETE' }).then(function (res) {
          state.confirmDeleteId = '';
          if (res.ok) {
            toast('API key revoked', 'ok');
            return loadApiKeys().then(function () { renderStandardsSettings(body); });
          }
          toast(_bbParseErr(res, 'Revoke failed'), 'err');
        });
      };
    }
  }

  /* =========================================================
   * 6. INDIAN SME COMPLIANCE PRESETS MODAL
   * ========================================================= */
  function openCompliancePresetsModal(defaultProjectId) {
    ensureExtraViewStyles();
    ensureExtraState();

    var today = _bbTodayIndia();
    var chosen = { gstr1: true, gstr3b: true, tds_payment: true };

    var projOpts = '<option value="">Group-wide</option>' + (state.projects || []).map(function (p) {
      var id = p.id || p.slug || p.name;
      return '<option value="' + esc(id) + '"' + (defaultProjectId && String(defaultProjectId) === String(id) ? ' selected' : '') + '>' + esc(p.name || p.title || id) + '</option>';
    }).join('');

    var presetCardsHtml = _BB_COMPLIANCE_PRESETS.map(function (p) {
      var due = p.first(today);
      var checked = !!chosen[p.key];
      return '<label class="preset-card' + (checked ? ' selected' : '') + '" data-preset-card="' + esc(p.key) + '">'
        + '<input type="checkbox" data-preset-chk="' + esc(p.key) + '"' + (checked ? ' checked' : '') + ' />'
        + '<span>'
        + '<span class="preset-name">' + esc(p.label) + '</span>'
        + '<span class="preset-meta">Next: ' + esc(due) + ' &middot; ' + esc(_BB_REPEAT_LABELS[p.rule] || p.rule) + '</span>'
        + '</span>'
        + '</label>';
    }).join('');

    openModal(
      'Indian SME Compliance Presets',
      '<div class="field-row">'
      + '<div class="field-group"><label class="field-label" for="cp-project">Company / Project</label><select class="select" id="cp-project">' + projOpts + '</select></div>'
      + '<div class="field-group"><label class="field-label" for="cp-owner">Owner (optional)</label><input class="input" id="cp-owner" placeholder="e.g. Chirayu / CA Team" /></div>'
      + '</div>'
      + '<div class="preset-packs">'
      + '<button type="button" class="btn btn-sm" data-pack="gst">GST Pack</button>'
      + '<button type="button" class="btn btn-sm" data-pack="tds">TDS Pack</button>'
      + '<button type="button" class="btn btn-sm" data-pack="payroll">PF / ESIC</button>'
      + '<button type="button" class="btn btn-sm" data-pack="roc">ROC Pack</button>'
      + '<button type="button" class="btn btn-sm" data-pack="tax">Advance Tax / ITR</button>'
      + '<button type="button" class="btn btn-sm" data-pack="all">Select All</button>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-pack="none">Clear</button>'
      + '</div>'
      + '<div class="preset-grid">' + presetCardsHtml + '</div>'
      + '<p style="font-size:11px;color:var(--dim)">Dates computed in IST (today: <span class="mono">' + esc(today) + '</span>). Confirm exact due date and applicability with your CA.</p>',
      '<button type="button" class="btn" id="cp-cancel">Cancel</button>'
      + '<button type="button" class="btn btn-primary" id="cp-submit">Add 3 Presets</button>',
      function () {
        var modalCard = document.querySelector('.modal-card');
        if (modalCard) modalCard.classList.add('wide');

        function syncUi() {
          var count = 0;
          var chks = document.querySelectorAll('[data-preset-chk]');
          for (var i = 0; i < chks.length; i++) {
            var k = chks[i].getAttribute('data-preset-chk');
            var on = !!chosen[k];
            chks[i].checked = on;
            var card = document.querySelector('[data-preset-card="' + k + '"]');
            if (card) card.classList.toggle('selected', on);
            if (on) count++;
          }
          var submitBtn = document.getElementById('cp-submit');
          if (submitBtn) {
            submitBtn.disabled = count === 0;
            submitBtn.textContent = count === 0 ? 'Choose dates to add' : ('Add ' + count + ' Preset' + (count === 1 ? '' : 's'));
          }
        }

        var chks = document.querySelectorAll('[data-preset-chk]');
        for (var i = 0; i < chks.length; i++) {
          chks[i].onchange = function () {
            chosen[this.getAttribute('data-preset-chk')] = !!this.checked;
            syncUi();
          };
        }

        var packBtns = document.querySelectorAll('[data-pack]');
        for (var b = 0; b < packBtns.length; b++) {
          packBtns[b].onclick = function () {
            var pk = this.getAttribute('data-pack');
            if (pk === 'none') {
              chosen = {};
            } else if (pk === 'all') {
              for (var j = 0; j < _BB_COMPLIANCE_PRESETS.length; j++) chosen[_BB_COMPLIANCE_PRESETS[j].key] = true;
            } else {
              for (var j2 = 0; j2 < _BB_COMPLIANCE_PRESETS.length; j2++) {
                if (_BB_COMPLIANCE_PRESETS[j2].pack === pk) chosen[_BB_COMPLIANCE_PRESETS[j2].key] = true;
              }
            }
            syncUi();
          };
        }

        document.getElementById('cp-cancel').onclick = closeModal;
        document.getElementById('cp-submit').onclick = function () {
          var selectedKeys = Object.keys(chosen).filter(function (k) { return !!chosen[k]; });
          if (!selectedKeys.length) return;
          var btn = this;
          btn.disabled = true;
          btn.textContent = 'Adding…';
          var projVal = document.getElementById('cp-project').value || null;
          var ownerVal = document.getElementById('cp-owner').value.trim() || null;
          apiFetch('/v1/tasks/presets', {
            method: 'POST',
            body: {
              company_id: projVal,
              project_id: projVal,
              owner: ownerVal,
              presets: selectedKeys
            }
          }).then(function (res) {
            if (res.ok) {
              var rd = res.data || {};
              var cnt = typeof rd.added === 'number'
                ? rd.added
                : (Array.isArray(rd.tasks) ? rd.tasks.length : (Array.isArray(rd.created) ? rd.created.length : selectedKeys.length));
              var skipped = typeof rd.skipped === 'number' ? rd.skipped : 0;
              closeModal();
              toast('Added ' + cnt + ' compliance task' + (cnt === 1 ? '' : 's') + (skipped > 0 ? ' (' + skipped + ' skipped)' : ''), 'ok');
              return loadTasks().then(function () {
                if (typeof renderActiveView === 'function') renderActiveView();
              });
            }
            toast(_bbParseErr(res, 'Failed to add compliance presets'), 'err');
            btn.disabled = false;
            syncUi();
          });
        };
      }
    );
  }
`;
