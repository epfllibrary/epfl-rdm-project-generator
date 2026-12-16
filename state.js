// state.js — Centralized state management

const DEFAULT_STATE = {
  projectName: "", unit: "", grantNumber: "", projectDescription: "", methodology: "", keywords: "",
  funder: null, contributors: [], multisite: false, humanData: false, multiTeam: false,
  dataDescription: [], codeDescription: [], namingPattern: "rdm",
  dataLicense: "CC-BY-4.0", codeLicense: "MIT",
  generateNotebook: false, generateGitignore: false,
  reusedSources: {},
  _customFolders: {},
};

const STATE = structuredClone(DEFAULT_STATE);

// Resets STATE in place (keeps the shared reference) to the initial defaults.
export function resetState() {
  Object.keys(STATE).forEach(k => { delete STATE[k]; });
  Object.assign(STATE, structuredClone(DEFAULT_STATE));
}

// Portable snapshot used by the in-app export and the generated config file.
export function serializeState() {
  const state = structuredClone(STATE);
  delete state._customFolders; // UI-only selection, not part of the project
  return { generated: new Date().toISOString(), version: "2.0.0", state };
}

export { STATE };
