"use strict";

const ACK_STORAGE_KEY = "chatsense_flaw_inspector_ack_v1";
let currentReport = null;

function loadAckSet() {
  try {
    const raw = localStorage.getItem(ACK_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveAckSet(ackSet) {
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(Array.from(ackSet)));
  } catch {
    // Ignore storage quota errors
  }
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = String(val);
}

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function updateKpiHighlight(selectedSev) {
  document.querySelectorAll(".kpi-card").forEach((card) => {
    card.classList.toggle("is-active", card.dataset.sev === selectedSev);
  });
}

function renderSummary(report) {
  const s = report.summary;
  setText(
    "target-meta",
    `Target: ${report.target_workspace} · Audited ${report.audited_at} (${report.duration_ms} ms)`
  );
  setText("kpi-flaws", s.total_flaws);
  setText("kpi-checks", `of ${s.total_checks} checks (${s.passed_checks} passed)`);
  setText("kpi-critical", s.by_severity.Critical || 0);
  setText("kpi-high", s.by_severity.High || 0);
  setText("kpi-medium", s.by_severity.Medium || 0);
  setText("kpi-low", s.by_severity.Low || 0);
}

function renderDeepRuntime(deep) {
  const panel = document.getElementById("deep-runtime-panel");
  const out = document.getElementById("deep-runtime-output");
  if (!deep) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  out.replaceChildren();

  if (!deep.ok) {
    out.appendChild(makeEl("p", "detail-text", `Deep runtime check failed: ${deep.error}`));
    return;
  }

  const grid = makeEl("div", "probe-grid");
  const stats = makeEl("div", "probe-box");
  stats.appendChild(makeEl("h3", "", "Walkthrough Metrics"));
  const ul = makeEl("ul", "probe-list");
  [
    `Duration: ${deep.duration_sec}s`,
    `Sample chat parsed messages: ${deep.analyzed_messages}`,
    `AI messages before sign out: ${deep.ai_messages_before_signout}`,
    `AI messages after sign out: ${deep.ai_messages_after_signout} (leaked if > 1)`,
    `Unhandled exceptions: ${(deep.runtime_exceptions || []).length}`,
  ].forEach((line) => ul.appendChild(makeEl("li", "", line)));
  stats.appendChild(ul);
  grid.appendChild(stats);

  const warns = makeEl("div", "probe-box");
  warns.appendChild(
    makeEl("h3", "", `Captured Streamlit Warnings (${(deep.streamlit_warnings || []).length})`)
  );
  if ((deep.streamlit_warnings || []).length === 0) {
    warns.appendChild(makeEl("p", "detail-text", "No Streamlit warnings captured."));
  } else {
    const wList = makeEl("ul", "probe-list");
    deep.streamlit_warnings.forEach((w) => {
      wList.appendChild(makeEl("li", "", w.split("\n")[0]));
    });
    warns.appendChild(wList);
  }
  grid.appendChild(warns);
  out.appendChild(grid);
}

function renderFindings() {
  if (!currentReport) return;
  const search = document.getElementById("search-input").value.trim().toLowerCase();
  const cat = document.getElementById("category-select").value;
  const sev = document.getElementById("severity-select").value;
  const status = document.getElementById("status-select").value;
  const ackSet = loadAckSet();

  const filtered = currentReport.findings.filter((f) => {
    if (status !== "ALL" && f.status !== status) return false;
    if (cat !== "ALL" && f.category !== cat) return false;
    if (sev !== "ALL" && f.severity !== sev) return false;
    if (search) {
      const hay = `${f.id} ${f.title} ${f.file} ${f.category} ${f.summary} ${f.evidence} ${f.remediation}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  setText("results-counter", `Showing ${filtered.length} of ${currentReport.findings.length} checks`);
  const list = document.getElementById("findings-list");
  list.replaceChildren();

  if (filtered.length === 0) {
    const emptyMsg =
      status === "FAIL" && currentReport.summary.total_flaws === 0
        ? `0 flaws detected — all ${currentReport.summary.total_checks} checks passed! Change Status to 'All Checks' or 'Passed Checks Only' to inspect every passing verification.`
        : "No matching flaws for the current filter criteria.";
    list.appendChild(makeEl("div", "empty-state", emptyMsg));
    return;
  }

  filtered.forEach((f) => {
    const isAck = ackSet.has(f.id);
    const card = makeEl("article", `flaw-card sev-${f.severity}${isAck ? " is-resolved" : ""}`);

    const head = makeEl("div", "flaw-head");
    const left = makeEl("div", "");
    const badges = makeEl("div", "flaw-badges");
    badges.appendChild(makeEl("span", "badge", f.id));
    badges.appendChild(makeEl("span", `badge badge-${f.severity}`, f.severity));
    badges.appendChild(makeEl("span", `badge badge-${f.status}`, f.status));
    badges.appendChild(makeEl("span", "badge", f.category));
    badges.appendChild(makeEl("span", "badge", f.line ? `${f.file}:${f.line}` : f.file));
    left.appendChild(badges);

    const titleEl = makeEl("h3", "flaw-title", f.title);
    left.appendChild(titleEl);
    head.appendChild(left);

    const ackLabel = makeEl("label", "ack-label");
    const ackBox = document.createElement("input");
    ackBox.type = "checkbox";
    ackBox.checked = isAck;
    ackBox.addEventListener("change", () => {
      const next = loadAckSet();
      if (ackBox.checked) next.add(f.id);
      else next.delete(f.id);
      saveAckSet(next);
      card.classList.toggle("is-resolved", ackBox.checked);
    });
    ackLabel.appendChild(ackBox);
    ackLabel.appendChild(document.createTextNode("Reviewed"));
    head.appendChild(ackLabel);

    card.appendChild(head);
    card.appendChild(makeEl("p", "flaw-summary", f.summary));

    const grid = makeEl("div", "flaw-detail-grid");
    const evBox = makeEl("div", "detail-box");
    evBox.appendChild(makeEl("span", "detail-title", "Verified Evidence"));
    evBox.appendChild(makeEl("p", "detail-text", f.evidence));
    grid.appendChild(evBox);

    const remBox = makeEl("div", "detail-box");
    remBox.appendChild(makeEl("span", "detail-title", "Recommended Fix"));
    remBox.appendChild(makeEl("p", "detail-text", f.remediation));
    grid.appendChild(remBox);
    card.appendChild(grid);

    if (f.snippet) {
      const pre = makeEl("pre", "code-block");
      const code = makeEl("code", "", f.snippet);
      pre.appendChild(code);
      card.appendChild(pre);
    }

    list.appendChild(card);
  });
}

async function runAudit(deep) {
  const btnAudit = document.getElementById("btn-run-audit");
  const btnDeep = document.getElementById("btn-run-deep");
  btnAudit.disabled = true;
  btnDeep.disabled = true;
  setText("results-counter", deep ? "Running full audit + Streamlit AppTest..." : "Running audit...");

  try {
    const resp = await fetch(`/api/audit?deep=${deep ? "true" : "false"}`, { method: "POST" });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const data = await resp.json();
    currentReport = data;
    renderSummary(data);
    renderDeepRuntime(data.deep_runtime);
    renderFindings();
  } catch (err) {
    setText("results-counter", `Audit request failed: ${err.message}`);
  } finally {
    btnAudit.disabled = false;
    btnDeep.disabled = false;
  }
}

async function runLiveProbe() {
  const btn = document.getElementById("btn-probe");
  const out = document.getElementById("probe-output");
  const targetUrl = document.getElementById("probe-target-url").value.trim();
  const cdpUrl = document.getElementById("probe-cdp-url").value.trim();
  btn.disabled = true;
  out.hidden = false;
  out.textContent = "Probing local server and Chrome DevTools endpoint...";

  try {
    const resp = await fetch("/api/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_url: targetUrl, cdp_url: cdpUrl }),
    });
    const data = await resp.json();
    out.replaceChildren();

    if (!data.ok) {
      out.appendChild(makeEl("p", "detail-text", data.error || "Probe failed."));
      return;
    }

    const grid = makeEl("div", "probe-grid");

    const httpBox = makeEl("div", "probe-box");
    httpBox.appendChild(makeEl("h3", "", "HTTP & Security Headers"));
    if (data.http.reachable) {
      const ul = makeEl("ul", "probe-list");
      [
        `Status: HTTP ${data.http.status_code}`,
        `HTML <title>: ${data.http.title || "Missing"}`,
        `HTML <html lang>: ${data.http.html_lang || "Missing"}`,
        `Missing security headers: ${(data.http.missing_security_headers || []).join(", ") || "None"}`,
        data.http.streamlit_health ? `Streamlit health: ${data.http.streamlit_health.status} (${data.http.streamlit_health.body})` : null,
      ]
        .filter(Boolean)
        .forEach((line) => ul.appendChild(makeEl("li", "", line)));
      httpBox.appendChild(ul);
    } else {
      httpBox.appendChild(makeEl("p", "detail-text", `Target unreachable: ${data.http.error}`));
    }
    grid.appendChild(httpBox);

    const cdpBox = makeEl("div", "probe-box");
    cdpBox.appendChild(makeEl("h3", "", "Chrome DevTools Protocol (CDP)"));
    if (data.cdp.connected && data.cdp.dom_audit) {
      const d = data.cdp.dom_audit;
      const ul = makeEl("ul", "probe-list");
      [
        `Attached page: ${d.url}`,
        `Document lang: ${d.lang || "Missing"}`,
        `Horizontal overflow: ${d.overflowPx}px`,
        `Orphaned inputs: ${d.orphanedInputsCount}`,
        `Headings detected: ${(d.headings || []).map((h) => h.tag).join(" -> ") || "None"}`,
      ].forEach((line) => ul.appendChild(makeEl("li", "", line)));
      cdpBox.appendChild(ul);
    } else {
      cdpBox.appendChild(makeEl("p", "detail-text", data.cdp.hint || "CDP not connected."));
    }
    grid.appendChild(cdpBox);

    out.appendChild(grid);

    if ((data.live_findings || []).length > 0) {
      const lfTitle = makeEl("h3", "probe-findings-title", "Live Probe Findings");
      out.appendChild(lfTitle);
      const lfList = makeEl("ul", "probe-list");
      data.live_findings.forEach((lf) => {
        lfList.appendChild(makeEl("li", "", `[${lf.severity}] ${lf.title} — ${lf.detail}`));
      });
      out.appendChild(lfList);
    }
  } catch (err) {
    out.textContent = `Probe failed: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportJson() {
  if (!currentReport) return;
  downloadFile("chatsense_flaw_report.json", JSON.stringify(currentReport, null, 2), "application/json");
}

function exportMarkdown() {
  if (!currentReport) return;
  const s = currentReport.summary;
  const lines = [
    "# ChatSense Flaw Inspection Report",
    "",
    `- **Audited:** ${currentReport.audited_at}`,
    `- **Workspace:** \`${currentReport.target_workspace}\``,
    `- **Total Flaws:** ${s.total_flaws} / ${s.total_checks} checks (Critical: ${s.by_severity.Critical}, High: ${s.by_severity.High}, Medium: ${s.by_severity.Medium}, Low: ${s.by_severity.Low})`,
    "",
  ];
  currentReport.findings
    .filter((f) => f.status === "FAIL")
    .forEach((f) => {
      lines.push(`## [${f.severity}] ${f.id}: ${f.title}`);
      lines.push(`- **Category:** ${f.category}`);
      lines.push(`- **Location:** \`${f.file}${f.line ? `:${f.line}` : ""}\``);
      lines.push(`- **Summary:** ${f.summary}`);
      lines.push(`- **Evidence:** ${f.evidence}`);
      lines.push(`- **Fix:** ${f.remediation}`);
      lines.push("");
    });
  downloadFile("chatsense_flaw_report.md", lines.join("\n"), "text/markdown");
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-run-audit").addEventListener("click", () => runAudit(false));
  document.getElementById("btn-run-deep").addEventListener("click", () => runAudit(true));
  document.getElementById("btn-probe").addEventListener("click", runLiveProbe);
  document.getElementById("btn-export-json").addEventListener("click", exportJson);
  document.getElementById("btn-export-md").addEventListener("click", exportMarkdown);

  document.getElementById("search-input").addEventListener("input", renderFindings);
  document.getElementById("category-select").addEventListener("change", renderFindings);
  document.getElementById("severity-select").addEventListener("change", (e) => {
    updateKpiHighlight(e.target.value);
    renderFindings();
  });
  document.getElementById("status-select").addEventListener("change", renderFindings);

  document.querySelectorAll(".kpi-card").forEach((card) => {
    card.addEventListener("click", () => {
      const sev = card.dataset.sev;
      document.getElementById("severity-select").value = sev;
      document.getElementById("status-select").value = "FAIL";
      updateKpiHighlight(sev);
      renderFindings();
    });
  });

  runAudit(false);
});
