// form.js — Form binding, table sync, and import/export logic

import { STATE, resetState, serializeState } from "./state.js";
import { goToStep, getStep } from "./app.js";
import { DATA_TYPE_KEYS, DATA_TYPE_LABELS_EN, normalizeDataType } from "./rules.js";
import { t, setLang, applyLang } from "./i18n.js";

// ── XSS prevention ──────────────────────────────────────────────────────────
export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

// Escapes for use inside an HTML attribute (escapeHtml leaves quotes intact).
function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// ── Form field binding ───────────────────────────────────────────────────────
export function bindInput(id, stateKey) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("input", () => {
    STATE[stateKey] = el.value.trim();
  });
}

export function bindChip(containerId, stateKey, multi = true) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll("[data-v]").forEach(chip => {
    chip.addEventListener("click", () => {
      const v = chip.dataset.v;
      if (!multi) {
        container.querySelectorAll("[data-v]").forEach(c => c.classList.remove("on"));
        chip.classList.add("on");
        STATE[stateKey] = v;
      } else {
        chip.classList.toggle("on");
        const arr = Array.isArray(STATE[stateKey]) ? STATE[stateKey] : (STATE[stateKey] = []);
        const idx = arr.indexOf(v);
        if (idx === -1) arr.push(v); else arr.splice(idx, 1);
      }
    });
  });
}

export function bindToggle(containerId, stateKey) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll("[data-v]").forEach(btn => {
    btn.addEventListener("click", () => {
      container.querySelectorAll("[data-v]").forEach(b => b.classList.remove("on"));
      btn.classList.add("on");
      STATE[stateKey] = btn.dataset.v;
    });
  });
}

export function bindRadio(containerId, stateKey) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll("[data-v]").forEach(card => {
    card.addEventListener("click", () => {
      container.querySelectorAll("[data-v]").forEach(c => c.classList.remove("on"));
      card.classList.add("on");
      STATE[stateKey] = card.dataset.v;
    });
  });
}

export function bindCheckbox(id, stateKey) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("change", () => {
    STATE[stateKey] = el.checked;
  });
}

export function bindSelect(id, stateKey) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("change", () => {
    STATE[stateKey] = el.value;
  });
}

// ── Data table sync ──────────────────────────────────────────────────────────
export function renderDataTypeOptions() {
  const dl = document.getElementById("datalist-types");
  if (!dl) return;
  dl.innerHTML = DATA_TYPE_KEYS
    .map(k => `<option value="${escapeAttr(t("data_type." + k))}"></option>`)
    .join("");
}

function displayType(value) {
  const key = normalizeDataType(value);
  return key ? t("data_type." + key) : (value || "");
}

export function refreshDataTypeInputs() {
  renderDataTypeOptions();
  document.querySelectorAll("#data-table-body .dt-type").forEach(input => {
    const key = normalizeDataType(input.value);
    if (key) input.value = t("data_type." + key);
  });
  markUnknownDataTypes();
}

function markUnknownDataTypes() {
  document.querySelectorAll("#data-table-body .dt-type").forEach(input => {
    const v = input.value.trim();
    const unknown = v !== "" && !normalizeDataType(v);
    input.classList.toggle("unknown-type", unknown);
    input.title = unknown ? t("form.type.unknown") : "";
  });
}

export function syncDataTable() {
  const rows = document.querySelectorAll("#data-table-body tr");
  STATE.dataDescription = Array.from(rows).map(tr => {
    const rawType = tr.querySelector(".dt-type")?.value || "";
    const typeKey = normalizeDataType(rawType);
    return {
      type: typeKey || rawType,
      typeLabel: typeKey ? DATA_TYPE_LABELS_EN[typeKey] : rawType,
      format: tr.querySelector(".dt-format")?.value || "",
      volume: tr.querySelector(".dt-volume")?.value || "",
      sensitive: tr.querySelector(".dt-sensitive")?.checked || false,
      personal: tr.querySelector(".dt-personal")?.checked || false,
      identifier: tr.querySelector(".dt-id")?.value || "",
      origin: tr.querySelector(".dt-origin")?.value || "generated",
    };
  }).filter(r => r.type || r.identifier);
  markUnknownDataTypes();
  window._rdm.updateLicenseSections();
  syncReusedTable();
  window._rdm.renderFolderTree();
}

export function addDataRow() {
  const tbody = document.getElementById("data-table-body");
  const tr = document.createElement("tr");
  tr.innerHTML = `<td><input type="text" class="dt-id" placeholder="tabular_data"/></td><td><input type="text" class="dt-type" placeholder="${t("form.type.ph")}" data-i18n-ph="form.type.ph" list="datalist-types"/></td><td><input type="text" class="dt-format" placeholder="CSV, Parquet"/></td><td><input type="text" class="dt-volume" placeholder="${t("form.volume.ph")}" data-i18n-ph="form.volume.ph"/></td><td style="text-align:center"><input type="checkbox" class="dt-sensitive" aria-label="${t("data_table.sensitive")}"/></td><td style="text-align:center"><input type="checkbox" class="dt-personal" aria-label="${t("data_table.personal")}"/></td><td><select class="dt-origin" style="width:100%;padding:4px 6px;font-size:11px;border:1px solid var(--line-2);border-radius:var(--r)"><option value="generated" data-i18n="form.origin.generated">${t("form.origin.generated")}</option><option value="reused" data-i18n="form.origin.reused">${t("form.origin.reused")}</option></select></td><td><button class="btn-icon" onclick="this.closest('tr').remove();_rdm.syncDataTable()" title="${t("form.delete")}" data-i18n-title="form.delete">✕</button></td>`;
  tbody.appendChild(tr);
  tr.querySelector(".dt-id").focus();
}

// ── Code table sync ──────────────────────────────────────────────────────────
export function syncCodeTable() {
  const rows = document.querySelectorAll("#code-table-body tr");
  STATE.codeDescription = Array.from(rows).map(tr => ({
    language: tr.querySelector(".ct-lang")?.value || "",
    repository: tr.querySelector(".ct-repo")?.value || "",
    identifier: tr.querySelector(".ct-id")?.value || "",
    origin: tr.querySelector(".ct-origin")?.value || "generated",
  })).filter(r => r.identifier);
  window._rdm.updateLicenseSections();
  syncReusedTable();
  const opts = document.getElementById("code-options");
  if (opts) opts.style.display = STATE.codeDescription.length > 0 ? "block" : "none";
  window._rdm.renderFolderTree();
}

export function addCodeRow() {
  const tbody = document.getElementById("code-table-body");
  const tr = document.createElement("tr");
  tr.innerHTML = `<td><input type="text" class="ct-id" placeholder="src_analysis"/></td><td><input type="text" class="ct-lang" placeholder="Python 3" list="datalist-langs"/></td><td><input type="text" class="ct-repo" placeholder="gitlab.epfl.ch/…"/></td><td><select class="ct-origin" style="width:100%;padding:4px 6px;font-size:11px;border:1px solid var(--line-2);border-radius:var(--r)"><option value="generated" data-i18n="form.origin.generated">${t("form.origin.generated")}</option><option value="reused" data-i18n="form.origin.reused">${t("form.origin.reused")}</option></select></td><td><button class="btn-icon" onclick="this.closest('tr').remove();_rdm.syncCodeTable()" title="${t("form.delete")}" data-i18n-title="form.delete">✕</button></td>`;
  tbody.appendChild(tr);
  tr.querySelector(".ct-id").focus();
}

// ── Reused sources sync ──────────────────────────────────────────────────────
export function syncReusedTable() {
  const tbody = document.getElementById("reused-table-body");
  const section = document.getElementById("reused-section");
  const empty = document.getElementById("reused-empty");
  if (!tbody) return;
  const reused = {};
  STATE.dataDescription.forEach(row => {
    if (row.origin === "reused" && row.identifier) {
      reused[row.identifier] = {
        doi: "", link: "", sourceLicense: "CC-BY-4.0", citation: "",
        sourceTable: "data",
        ...(STATE.reusedSources[row.identifier] || {}),
        sourceTable: "data",
      };
    }
  });
  STATE.codeDescription.forEach(row => {
    if (row.origin === "reused" && row.identifier) {
      reused[row.identifier] = {
        doi: "", link: "", sourceLicense: "MIT", citation: "",
        sourceTable: "code",
        ...(STATE.reusedSources[row.identifier] || {}),
        sourceTable: "code",
      };
    }
  });
  Object.entries(STATE.reusedSources).forEach(([id, data]) => {
    if (data.manual) reused[id] = data;
  });
  STATE.reusedSources = reused;

  const ids = Object.keys(reused);
  if (ids.length === 0) {
    tbody.innerHTML = "";
    if (section) section.style.display = "none";
    window._rdm.updateLicenseWarnings();
    return;
  }
  if (section) section.style.display = "block";
  if (empty) empty.style.display = "none";
  tbody.innerHTML = ids.map(id => {
    const r = reused[id];
    const icon = r.sourceTable === "code" ? "[Code]" : "[Data]";
    const safeId = escapeAttr(id);
    const displayId = escapeHtml(id);
    const safeDoi = escapeAttr(r.doi || "");
    const safeLink = escapeAttr(r.link || "");
    const safeCitation = escapeAttr(r.citation || "");
    return `<tr>
      <td><span class="rs-id" role="button" tabindex="0" style="cursor:pointer;color:var(--teal);text-decoration:underline" title="${t("form.view_source")}" data-i18n-title="form.view_source" data-id="${safeId}">${icon} ${displayId}</span></td>
      <td><input type="text" class="rs-doi" value="${safeDoi}" placeholder="10.5281/zenodo.…" style="width:100%;padding:4px 6px;font-size:11px;border:1px solid var(--line-2);border-radius:var(--r)"/></td>
      <td><input type="text" class="rs-link" value="${safeLink}" placeholder="https://github.com/…" style="width:100%;padding:4px 6px;font-size:11px;border:1px solid var(--line-2);border-radius:var(--r)"/></td>
      <td><select class="rs-license" style="width:100%;padding:4px 6px;font-size:11px;border:1px solid var(--line-2);border-radius:var(--r)">
        <optgroup label="Creative Commons">
          <option value="CC0-1.0">CC0 1.0</option>
          <option value="CC-BY-4.0">CC BY 4.0</option>
          <option value="CC-BY-SA-4.0">CC BY-SA 4.0</option>
          <option value="CC-BY-ND-4.0">CC BY-ND 4.0</option>
          <option value="CC-BY-NC-4.0">CC BY-NC 4.0</option>
          <option value="CC-BY-NC-SA-4.0">CC BY-NC-SA 4.0</option>
          <option value="CC-BY-NC-ND-4.0">CC BY-NC-ND 4.0</option>
          <option value="CC-BY-2.0">CC BY 2.0</option>
        </optgroup>
        <optgroup label="Open Database">
          <option value="ODbL-1.0">ODbL 1.0</option>
        </optgroup>
        <optgroup label="Open Source">
          <option value="MIT">MIT</option>
          <option value="Apache-2.0">Apache 2.0</option>
          <option value="GPL-3.0">GPL v3</option>
          <option value="BSD-3-Clause">BSD 3-Clause</option>
        </optgroup>
        <option value="restricted">${t("form.restricted")}</option>
      </select></td>
      <td><input type="text" class="rs-citation" value="${safeCitation}" placeholder="${t("form.citation.ph")}" data-i18n-ph="form.citation.ph" style="width:100%;padding:4px 6px;font-size:11px;border:1px solid var(--line-2);border-radius:var(--r)"/></td>
      <td><button class="btn-icon rs-remove" data-id="${safeId}" title="${t("form.delete")}" data-i18n-title="form.delete" aria-label="${t("form.delete")}">✕</button></td>
    </tr>`;
  }).join("");

  tbody.querySelectorAll("tr").forEach(tr => {
    const idSpan = tr.querySelector(".rs-id[data-id]");
    const rowSel = tr.querySelector(".rs-license");
    if (idSpan && rowSel) {
      const key = idSpan.dataset.id;
      if (reused[key]?.sourceLicense) rowSel.value = reused[key].sourceLicense;
    }
  });

  window._rdm.updateLicenseWarnings();
}

export function syncReusedMeta() {
  const rows = document.querySelectorAll("#reused-table-body tr");
  rows.forEach(tr => {
    const idSpan = tr.querySelector("[data-id]");
    if (!idSpan) return;
    const id = idSpan.dataset.id;
    if (!id) return;
    STATE.reusedSources[id] = STATE.reusedSources[id] || {};
    STATE.reusedSources[id].doi = tr.querySelector(".rs-doi")?.value || "";
    STATE.reusedSources[id].link = tr.querySelector(".rs-link")?.value || "";
    STATE.reusedSources[id].sourceLicense = tr.querySelector(".rs-license")?.value || "CC-BY-4.0";
    STATE.reusedSources[id].citation = tr.querySelector(".rs-citation")?.value || "";
  });
  window._rdm.updateLicenseWarnings();
}

export function scrollToSource(id) {
  if (!id) return;
  const dtInput = Array.from(document.querySelectorAll("#data-table-body .dt-id")).find(el => el.value === id);
  if (dtInput) { dtInput.closest("tr").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  const ctInput = Array.from(document.querySelectorAll("#code-table-body .ct-id")).find(el => el.value === id);
  if (ctInput) { ctInput.closest("tr").scrollIntoView({ behavior: "smooth", block: "center" }); }
}

export function removeReusedSource(id) {
  if (!id) return;
  delete STATE.reusedSources[id];
  // Reset the origin of the matching rows. We compare the live .value property:
  // the HTML value attribute is never updated when the user types.
  document.querySelectorAll("#data-table-body .dt-id").forEach(input => {
    if (input.value !== id) return;
    const sel = input.closest("tr")?.querySelector(".dt-origin");
    if (sel) sel.value = "generated";
  });
  document.querySelectorAll("#code-table-body .ct-id").forEach(input => {
    if (input.value !== id) return;
    const sel = input.closest("tr")?.querySelector(".ct-origin");
    if (sel) sel.value = "generated";
  });
  syncDataTable();
  syncCodeTable();
  syncReusedTable();
}

export function addManualSource() {
  const id = "src_" + Date.now().toString(36);
  STATE.reusedSources[id] = { doi: "", link: "", sourceLicense: "CC-BY-4.0", citation: "", sourceTable: "data", manual: true };
  syncReusedTable();
  setTimeout(() => {
    const input = document.querySelector("#reused-table-body tr:last-child .rs-doi");
    if (input) input.focus();
  }, 100);
}

// ── Contributors sync ────────────────────────────────────────────────────────
export function syncContributors() {
  const rows = document.querySelectorAll("#contributors-body tr");
  STATE.contributors = Array.from(rows).map(tr => ({
    lastName: tr.querySelector(".ct-last")?.value || "",
    firstName: tr.querySelector(".ct-first")?.value || "",
    email: tr.querySelector(".ct-email")?.value || "",
    orcid: tr.querySelector(".ct-orcid")?.value || "",
    ror: tr.querySelector(".ct-ror")?.value || "",
    role: tr.querySelector(".ct-role")?.value || "",
  })).filter(r => r.lastName || r.firstName);
}

export function addContributorRow() {
  const tbody = document.getElementById("contributors-body");
  const tr = document.createElement("tr");
  tr.innerHTML = `<td><input type="text" class="ct-last" placeholder="Doe"/></td><td><input type="text" class="ct-first" placeholder="Jane"/></td><td><input type="email" class="ct-email" placeholder="jane.doe@epfl.ch"/></td><td><input type="text" class="ct-orcid" placeholder="0000-0000-0000-0000"/></td><td><input type="text" class="ct-ror" placeholder="https://ror.org/..."/></td><td><select class="ct-role" style="width:100%;padding:6px 8px;font-size:12px;border:1px solid var(--line-2);border-radius:var(--r)"><option value="">—</option><option value="Project leader" data-i18n="role.project_leader">Project leader</option><option value="Principal investigator">Principal investigator</option><option value="Project manager" data-i18n="role.project_manager">Project manager</option><option value="Data collector" data-i18n="role.data_collector">Data collector</option><option value="Data curator" data-i18n="role.data_curator">Data curator</option><option value="Data manager" data-i18n="role.data_manager">Data manager</option><option value="Researcher" data-i18n="role.researcher">Researcher</option><option value="Supervisor" data-i18n="role.supervisor">Supervisor</option><option value="Contact person" data-i18n="role.contact_person">Contact person</option><option value="Producer" data-i18n="role.producer">Producer</option><option value="Editor" data-i18n="role.editor">Editor</option><option value="Distributor" data-i18n="role.distributor">Distributor</option><option value="Sponsor" data-i18n="role.sponsor">Sponsor</option><option value="Hosting institution" data-i18n="role.hosting_institution">Hosting institution</option><option value="Other" data-i18n="role.other">Other</option></select></td><td><button class="btn-icon" onclick="this.closest('tr').remove();_rdm.syncContributors()" title="${t("form.delete")}" data-i18n-title="form.delete">✕</button></td>`;
  tbody.appendChild(tr);
  tr.querySelector(".ct-last").focus();
}

// ── Import / Export ──────────────────────────────────────────────────────────
// Accepts both generated formats: rdm_config.json ({ state }) and
// config_rdm.json ({ project, data, compliance, technical }).
export function stateFromConfigFile(data) {
  if (!data || typeof data !== "object") return null;
  if (data.state && typeof data.state === "object" && !Array.isArray(data.state)) return data.state;
  if (!data.project) return null;
  const types = Array.isArray(data.data?.types) ? data.data.types : [];
  return {
    projectName: data.project.name || "",
    unit: data.project.unit || "",
    multisite: !!data.project.multisite,
    humanData: !!data.project.human_data,
    multiTeam: !!data.project.multi_team,
    funder: data.compliance?.funder || null,
    dataLicense: data.compliance?.data_license || "CC-BY-4.0",
    codeLicense: data.compliance?.code_license || "MIT",
    generateNotebook: !!data.technical?.generate_notebook,
    generateGitignore: !!data.technical?.generate_gitignore,
    dataDescription: types.map(type => ({
      type, format: "", volume: "", identifier: "",
      sensitive: !!data.data?.sensitive, personal: !!data.data?.personal,
      origin: "generated",
    })),
  };
}

export function exportConfig() {
  const blob = new Blob([JSON.stringify(serializeState(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(STATE.projectName || "project").replace(/[^a-zA-Z0-9_-]/g, "_")}_rdm_config.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ── Session persistence (local only) ───────────────────────────────────────
const SESSION_KEY = "rdm_session_v1";
const SESSION_VERSION = 1;

function hasUserData() {
  return !!(STATE.projectName || STATE.projectDescription || STATE.methodology || STATE.keywords || STATE.funder ||
    (STATE.dataDescription && STATE.dataDescription.length) ||
    (STATE.codeDescription && STATE.codeDescription.length) ||
    (STATE.contributors && STATE.contributors.length) ||
    Object.keys(STATE.reusedSources || {}).length);
}

// Saves the current draft in this browser. Never erases an existing draft
// just because the form happens to be empty.
export function saveSession() {
  if (!hasUserData()) return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      version: SESSION_VERSION,
      savedAt: new Date().toISOString(),
      step: getStep(),
      maxStep: (typeof window !== "undefined" ? window._rdm?._maxStep : 0) || 0,
      state: structuredClone(STATE),
    }));
  } catch (e) {
    console.warn("[RDM] Session save failed:", e);
  }
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== SESSION_VERSION || !data.state) return null;
    return data;
  } catch { return null; }
}

export function clearSession() {
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

// Fills STATE from a parsed config/session object (allowlist + coercion).
function loadStateObject(incoming, { includeCustomFolders = false } = {}) {
  const allowedKeys = new Set(Object.keys(STATE));
  Object.entries(incoming).forEach(([key, value]) => {
    if (!allowedKeys.has(key)) return;
    if (key === "_customFolders" && !includeCustomFolders) return;
    STATE[key] = value;
  });
  ["contributors", "dataDescription", "codeDescription"].forEach(k => {
    if (!Array.isArray(STATE[k])) STATE[k] = [];
    STATE[k] = STATE[k].filter(row => row && typeof row === "object");
  });
  if (!STATE.reusedSources || typeof STATE.reusedSources !== "object" || Array.isArray(STATE.reusedSources)) {
    STATE.reusedSources = {};
  }
  if (STATE._customFolders && typeof STATE._customFolders === "object" && !Array.isArray(STATE._customFolders)) {
    const clean = {};
    Object.entries(STATE._customFolders).forEach(([path, active]) => {
      if (typeof path === "string" && typeof active === "boolean") clean[path] = active;
    });
    STATE._customFolders = clean;
  } else {
    STATE._customFolders = {};
  }
  // Coerce scalar fields so a malformed file cannot crash later steps.
  ["projectName", "unit", "grantNumber", "projectDescription", "methodology", "keywords",
   "namingPattern", "dataLicense", "codeLicense"].forEach(k => {
    if (typeof STATE[k] !== "string") STATE[k] = String(STATE[k] ?? "");
  });
  ["multisite", "humanData", "multiTeam", "generateNotebook", "generateGitignore"].forEach(k => {
    STATE[k] = !!STATE[k];
  });
  if (typeof STATE.funder !== "string") STATE.funder = null;
}

// Rebuilds every form control from STATE.
export function applyStateToUI({ step = 1, maxStep = 1 } = {}) {
  document.getElementById("contributors-body").innerHTML = "";
  document.getElementById("data-table-body").innerHTML = "";
  document.getElementById("code-table-body").innerHTML = "";
  document.getElementById("reused-table-body").innerHTML = "";
  const contribCount = STATE.contributors?.length || 1;
  for (let i = 0; i < contribCount; i++) addContributorRow();
  const dataCount = STATE.dataDescription?.length || 1;
  for (let i = 0; i < dataCount; i++) addDataRow();
  const codeCount = STATE.codeDescription?.length || 1;
  for (let i = 0; i < codeCount; i++) addCodeRow();
  const contribRows = document.querySelectorAll("#contributors-body tr");
  contribRows.forEach((tr, i) => {
    if (STATE.contributors?.[i]) {
      const c = STATE.contributors[i];
      const inputs = tr.querySelectorAll("input, select");
      if (inputs[0]) inputs[0].value = c.lastName || "";
      if (inputs[1]) inputs[1].value = c.firstName || "";
      if (inputs[2]) inputs[2].value = c.email || "";
      if (inputs[3]) inputs[3].value = c.orcid || "";
      if (inputs[4]) inputs[4].value = c.ror || "";
      if (inputs[5]) inputs[5].value = c.role || "";
    }
  });
  const dataRows = document.querySelectorAll("#data-table-body tr");
  dataRows.forEach((tr, i) => {
    if (STATE.dataDescription?.[i]) {
      const d = STATE.dataDescription[i];
      if (tr.querySelector(".dt-id")) tr.querySelector(".dt-id").value = d.identifier || "";
      if (tr.querySelector(".dt-type")) tr.querySelector(".dt-type").value = displayType(d.type);
      if (tr.querySelector(".dt-format")) tr.querySelector(".dt-format").value = d.format || "";
      if (tr.querySelector(".dt-volume")) tr.querySelector(".dt-volume").value = d.volume || "";
      if (tr.querySelector(".dt-sensitive")) tr.querySelector(".dt-sensitive").checked = !!d.sensitive;
      if (tr.querySelector(".dt-personal")) tr.querySelector(".dt-personal").checked = !!d.personal;
      if (tr.querySelector(".dt-origin")) tr.querySelector(".dt-origin").value = d.origin || "generated";
    }
  });
  const codeRows = document.querySelectorAll("#code-table-body tr");
  codeRows.forEach((tr, i) => {
    if (STATE.codeDescription?.[i]) {
      const c = STATE.codeDescription[i];
      if (tr.querySelector(".ct-id")) tr.querySelector(".ct-id").value = c.identifier || "";
      if (tr.querySelector(".ct-lang")) tr.querySelector(".ct-lang").value = c.language || "";
      if (tr.querySelector(".ct-repo")) tr.querySelector(".ct-repo").value = c.repository || "";
      if (tr.querySelector(".ct-origin")) tr.querySelector(".ct-origin").value = c.origin || "generated";
    }
  });
  syncContributors();
  syncDataTable();
  syncCodeTable();
  syncReusedTable();
  window._rdm.updateLicenseSections();
  if (document.getElementById("proj-name")) document.getElementById("proj-name").value = STATE.projectName || "";
  if (document.getElementById("proj-unit")) document.getElementById("proj-unit").value = STATE.unit || "";
  if (document.getElementById("proj-desc")) document.getElementById("proj-desc").value = STATE.projectDescription || "";
  if (document.getElementById("proj-method")) document.getElementById("proj-method").value = STATE.methodology || "";
  if (document.getElementById("proj-keywords")) document.getElementById("proj-keywords").value = STATE.keywords || "";
  if (document.getElementById("proj-grant")) document.getElementById("proj-grant").value = STATE.grantNumber || "";
  if (document.getElementById("data-license")) document.getElementById("data-license").value = STATE.dataLicense || "CC-BY-4.0";
  if (document.getElementById("code-license")) document.getElementById("code-license").value = STATE.codeLicense || "MIT";
  if (document.getElementById("cb-multisite")) document.getElementById("cb-multisite").checked = !!STATE.multisite;
  if (document.getElementById("cb-humandata")) document.getElementById("cb-humandata").checked = !!STATE.humanData;
  if (document.getElementById("cb-multiteam")) document.getElementById("cb-multiteam").checked = !!STATE.multiTeam;
  if (document.getElementById("cb-notebook")) document.getElementById("cb-notebook").checked = !!STATE.generateNotebook;
  if (document.getElementById("cb-gitignore")) document.getElementById("cb-gitignore").checked = !!STATE.generateGitignore;
  const namingRadios = document.querySelectorAll("#naming-radios [data-v]");
  namingRadios.forEach(el => el.classList.toggle("on", el.dataset.v === (STATE.namingPattern || "rdm")));
  document.querySelectorAll("#funder-radios [data-v]").forEach(el => {
    el.classList.toggle("on", !!STATE.funder && el.dataset.v === STATE.funder);
  });
  const funderInfo = document.getElementById("funder-info");
  if (STATE.funder) {
    window._rdm.updateFunderUI(STATE.funder);
  } else if (funderInfo) {
    funderInfo.style.display = "none";
    funderInfo.innerHTML = "";
  }
  window._rdm.updateNamingPreview();
  applyLang();
  window._rdm._maxStep = Math.max(maxStep, step);
  goToStep(step);
  window._rdm.updateSidebarMax();
  window._rdm.updateDynamicTexts();
}

// Restores a saved session (clamped to the last editable step: the result
// screen is rebuilt by the user, not restored).
export function restoreSession(saved) {
  if (!saved || !saved.state) return false;
  try {
    resetState();
    loadStateObject(saved.state, { includeCustomFolders: true });
    const step = Math.min(Math.max(Number(saved.step) || 0, 0), 3);
    const maxStep = Math.min(Math.max(Number(saved.maxStep) || step, step), 3);
    applyStateToUI({ step, maxStep });
    saveSession();
    return true;
  } catch (e) {
    console.error("[RDM] Session restore failed:", e);
    return false;
  }
}

export function importConfig(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      const incoming = stateFromConfigFile(data);
      if (!incoming) throw new Error("Invalid config file");
      // An import replaces the current session instead of merging into it.
      resetState();
      loadStateObject(incoming);
      applyStateToUI({ step: 1, maxStep: 1 });
      saveSession();
    } catch(err) {
      alert(t("import.error"));
      console.error("[RDM] Import error:", err);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

export function startNew() {
  if (!confirm(t("confirm.new"))) return;
  clearSession();
  resetState();

  // Rebuild dynamic tables
  document.getElementById("contributors-body").innerHTML = "";
  addContributorRow();
  document.getElementById("data-table-body").innerHTML = "";
  addDataRow();
  document.getElementById("code-table-body").innerHTML = "";
  addCodeRow();
  document.getElementById("reused-table-body").innerHTML = "";

  // Clear static fields
  document.querySelectorAll("input[type=text], input[type=email], textarea").forEach(el => el.value = "");
  document.querySelectorAll("input[type=checkbox]").forEach(el => el.checked = false);
  document.querySelectorAll("select").forEach(el => el.selectedIndex = 0);

  // Restore the defaults clobbered by the generic select reset
  document.getElementById("data-license").value = STATE.dataLicense;
  document.getElementById("code-license").value = STATE.codeLicense;

  // Reset visual "on" states
  document.querySelectorAll(".chip.on, .radio-card.on, .toggle-btn.on, .funder-card.on").forEach(el => el.classList.remove("on"));
  document.querySelector('#naming-radios [data-v="rdm"]')?.classList.add("on");
  document.querySelector('#quiz-data-q1 [data-v="any"]')?.classList.add("on");
  document.querySelector('#quiz-data-q2 [data-v="yes"]')?.classList.add("on");
  document.querySelector('#quiz-code-q1 [data-v="os"]')?.classList.add("on");
  document.querySelector('#quiz-code-q2 [data-v="perm"]')?.classList.add("on");
  document.querySelector('#quiz-code-q3 [data-v="no"]')?.classList.add("on");

  const funderInfo = document.getElementById("funder-info");
  if (funderInfo) { funderInfo.style.display = "none"; funderInfo.innerHTML = ""; }
  const codeOptions = document.getElementById("code-options");
  if (codeOptions) codeOptions.style.display = "none";

  window._rdm.updateQuizDataReco?.();
  window._rdm.updateQuizCodeReco?.();
  window._rdm.updateLicenseSections?.();
  window._rdm.updateLicenseWarnings?.();
  window._rdm.updateNamingPreview?.();

  window._rdm._maxStep = 0;
  goToStep(0);
  window._rdm.updateSidebarMax();
  window._rdm.updateDynamicTexts();
}

// ── Language switching ─────────────────────────────────────────────────────────
export function switchLang(lang) {
  setLang(lang);
  applyLang();
  refreshDataTypeInputs();
  window._rdm.updateDynamicTexts();
  document.getElementById("lang-fr").classList.toggle("active", lang === "fr");
  document.getElementById("lang-en").classList.toggle("active", lang === "en");
}
