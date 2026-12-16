// validation.js — License compatibility and form validation
// Single source of truth for all validation logic

import { STATE } from "./state.js";
import { getStep, goToStep } from "./app.js";

// ── License compatibility check (pure function) ──────────────────────────────
export function checkLicenseCompatibility(reusedSources, dataLicense, codeLicense) {
  const strongCopyleft = ["GPL-2.0", "GPL-3.0", "AGPL-3.0"];
  const ncLicenses = ["CC-BY-NC-4.0", "CC-BY-NC-SA-4.0", "CC-BY-NC-ND-4.0"];
  const restricted = ["restricted"];
  let dataWarnings = [], codeWarnings = [];
  let dataCompatItems = [], codeCompatItems = [];

  Object.entries(reusedSources || {}).forEach(([id, r]) => {
    if (!r.sourceLicense) return;
    const isData = r.sourceTable === "data" || r.sourceTable === "data_manual";
    const srcLic = r.sourceLicense;
    let status = "Compatible";
    let isIncompat = false;

    if (isData) {
      if (ncLicenses.includes(srcLic) && dataLicense === "CC-BY-4.0") {
        status = "Incompatible avec CC BY 4.0";
        isIncompat = true;
        dataWarnings.push(id);
      } else if (restricted.includes(srcLic) && !restricted.includes(dataLicense)) {
        status = "Incompatible (accès restreint)";
        isIncompat = true;
        dataWarnings.push(id);
      }
      dataCompatItems.push({ id, lic: srcLic, status, isIncompat });
    } else {
      if (strongCopyleft.includes(srcLic) && !strongCopyleft.includes(codeLicense)) {
        status = "Incompatible avec " + codeLicense;
        isIncompat = true;
        codeWarnings.push(id);
      } else if (restricted.includes(srcLic) && !restricted.includes(codeLicense)) {
        status = "Incompatible (accès restreint)";
        isIncompat = true;
        codeWarnings.push(id);
      }
      codeCompatItems.push({ id, lic: srcLic, status, isIncompat });
    }
  });

  return { dataWarnings, codeWarnings, dataCompatItems, codeCompatItems };
}

// ── Validation rules by step ─────────────────────────────────────────────────
export const STEP_RULES = [
  // Étape 0 — Onboarding (pas de validation)
  () => [],
  // Étape 1 — Projet & financement
  () => {
    const errors = [];
    if (!STATE.projectName.trim()) errors.push({ id: "proj-name",    msg: t("val.name") });
    if (!STATE.unit.trim())        errors.push({ id: "proj-unit",    msg: t("val.unit") });
    if (!STATE.funder)             errors.push({ id: "funder-radios", msg: t("val.funder") });
    if (!STATE.projectDescription.trim()) errors.push({ id: "proj-desc", msg: t("val.desc") });
    if (!STATE.keywords.trim())          errors.push({ id: "proj-keywords", msg: t("val.keywords") });
    return errors;
  },
  // Étape 2 — Données & code
  () => {
    const errors = [];
    const dataRows = Array.isArray(STATE.dataDescription) ? STATE.dataDescription : [];
    const codeRows = Array.isArray(STATE.codeDescription) ? STATE.codeDescription : [];
    if (!dataRows.length && !codeRows.length) {
      errors.push({ id: "data-table", msg: t("val.datatypes") });
    }
    dataRows.forEach((r, i) => {
      if (r.type && !r.identifier) errors.push({ id: "data-table", msg: t("val.row.id", i+1) });
      if (r.type && !r.format)  errors.push({ id: "data-table", msg: t("val.row.format", i+1) });
      if (r.type && !r.volume)  errors.push({ id: "data-table", msg: t("val.row.volume", i+1) });
    });
    codeRows.forEach((r, i) => {
      if (r.identifier && !r.language) errors.push({ id: "code-table", msg: t("val.row.lang", i+1) });
    });
    return errors;
  },
  // Étape 3 — Licences (vérifier compatibilité)
  () => {
    const errors = [];
    const dataLic = STATE.dataLicense || "CC-BY-4.0";
    const codeLic = STATE.codeLicense || "MIT";
    const { dataWarnings, codeWarnings } = checkLicenseCompatibility(STATE.reusedSources, dataLic, codeLic);
    // Compatibility issues are warnings: they are displayed but do not
    // prevent the user from generating the project knowingly.
    if (dataWarnings.length > 0) {
      errors.push({ id: "compat-warn-data", msg: t("lic.compat.warn", dataWarnings.length), warning: true });
    }
    if (codeWarnings.length > 0) {
      errors.push({ id: "compat-warn-code", msg: t("lic.compat.warn", codeWarnings.length), warning: true });
    }
    return errors;
  },
  // Étape 4 — Résultat (pas de validation)
  () => [],
];

// ── Validation functions ─────────────────────────────────────────────────────
export function validateStep(step, { show = true } = {}) {
  if (step >= STEP_RULES.length) return true;
  const errors = STEP_RULES[step]();
  const blocking = errors.filter(e => !e.warning);
  if (show) errors.forEach(showError);
  if (blocking.length) {
    if (show) {
      const firstEl = document.getElementById(blocking[0].id);
      if (firstEl) firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return false;
  }
  return true;
}

export function validate() {
  clearAllErrors();
  return validateStep(getStep());
}

// Validates every step up to `step` (used before generating the result).
// Navigates to the first step with a blocking error, if any.
export function validateUpTo(step) {
  clearAllErrors();
  for (let s = 0; s <= step; s++) {
    if (!validateStep(s)) {
      goToStep(s);
      const firstEl = document.querySelector(`#step-${s} .has-error`);
      if (firstEl) firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
  }
  return true;
}

export function showError({ id, msg }) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.dataset.prevDisplay === undefined) el.dataset.prevDisplay = el.style.display;
  el.style.display = "block";
  el.classList.add("has-error");
  el.setAttribute("aria-invalid", "true");
  // Anchor the message to this element (not to the first error of the card).
  let err = el.nextElementSibling;
  if (!err || !err.classList.contains("field-error")) {
    err = document.createElement("div");
    err.className = "field-error";
    err.setAttribute("role", "alert");
    el.insertAdjacentElement("afterend", err);
  }
  err.id = `${id}-error`;
  el.setAttribute("aria-describedby", err.id);
  err.textContent = err.textContent ? `${err.textContent} · ${msg}` : msg;
}

export function clearError(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("has-error");
  el.removeAttribute("aria-invalid");
  el.removeAttribute("aria-describedby");
  if (el.dataset.prevDisplay !== undefined) {
    el.style.display = el.dataset.prevDisplay;
    delete el.dataset.prevDisplay;
  }
  const err = el.nextElementSibling;
  if (err && err.classList.contains("field-error")) err.remove();
}

export function clearAllErrors() {
  document.querySelectorAll(".has-error").forEach(el => {
    el.classList.remove("has-error");
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
    if (el.dataset.prevDisplay !== undefined) {
      el.style.display = el.dataset.prevDisplay;
      delete el.dataset.prevDisplay;
    }
  });
  document.querySelectorAll(".field-error").forEach(el => el.remove());
  document.querySelectorAll(".license-compat-warning").forEach(el => el.style.display = "none");
}

// ── i18n helper (needed by STEP_RULES for validation messages) ───────────────
// Minimal t() — the full t() from i18n.js is used at runtime in the browser.
// In Node tests, t() returns the key (or a fallback).
let _t = (key) => {
  // In browser context, use the global t function
  if (typeof window !== "undefined" && window._rdm && window._rdm.t) {
    return window._rdm.t(key);
  }
  // In test context, return the key
  return key;
};

export function setValidationT(fn) { _t = fn; }
function t(key) { return _t(key); }
