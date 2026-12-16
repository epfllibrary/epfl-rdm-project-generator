// rules.js — Moteur de règles conditionnelles
// Toute la logique de personnalisation est ici, configurable sans toucher au reste

import CONFIG from "./config.js";

// ── Data types ────────────────────────────────────────────────────────────────
// Stable internal keys are stored in STATE; labels are translated in the UI
// (i18n keys "data_type.<key>") and English is used in generated documents.
export const DATA_TYPE_KEYS = [
  "tabular", "images", "video", "audio", "text", "genomics",
  "survey", "3d", "spatial", "simulation", "large",
];

export const DATA_TYPE_LABELS_EN = {
  tabular: "Tabular / CSV",
  images: "Images / Microscopy",
  video: "Video",
  audio: "Audio / Signal",
  text: "Text / Corpus",
  genomics: "Genomics / NGS",
  survey: "Surveys / Questionnaires",
  "3d": "3D / Point cloud / Mesh",
  spatial: "Spatial / GIS",
  simulation: "Simulation outputs",
  large: "Large datasets (> 1 TB)",
};

// Labels stored by older versions of the app (French) and English variants.
const LEGACY_TYPE_LABELS = {
  "Tabulaire / CSV": "tabular", "Images / Microscopie": "images",
  "Vidéo / Time-lapse": "video", "Vidéo": "video", "Audio / Signal": "audio",
  "Texte / Corpus": "text", "Génomique / NGS": "genomics",
  "Enquêtes / Questionnaires": "survey", "Enquêtes": "survey",
  "3D / Point cloud / Mesh": "3d", "3D / Mesh": "3d",
  "Spatial / GIS": "spatial", "Sorties de simulation": "simulation",
  "Données massives (> 1 TB)": "large", "Données massives": "large",
  "Tabular / CSV": "tabular", "Images / Microscopy": "images",
  "Video": "video", "Text / Corpus": "text", "Genomics / NGS": "genomics",
  "Surveys / Questionnaires": "survey", "Surveys": "survey",
  "Simulation outputs": "simulation", "Large datasets (> 1 TB)": "large",
};

// Accepts an internal key or a legacy label and returns the internal key (or "").
export function normalizeDataType(value) {
  if (!value) return "";
  if (DATA_TYPE_KEYS.includes(value)) return value;
  return LEGACY_TYPE_LABELS[String(value).trim()] || "";
}

const hasLargeData = s => Array.isArray(s.dataDescription) &&
  s.dataDescription.some(d => normalizeDataType(d.type) === "large");

export const RULES = {

  // ── Règles sur la structure des dossiers ──────────────────────────────────
  folders: [
    {
      id: "sensitive_data",
      condition: s => (Array.isArray(s.dataDescription) && s.dataDescription.some(d => d.sensitive || d.personal)),
      folders: ["Sensitive_Data/raw_restricted", "Sensitive_Data/anonymized", "Sensitive_Data/consent_forms", "Sensitive_Data/access_log"],
      label: "Données sensibles / GDPR"
    },
    {
      id: "multisite",
      condition: s => s.multisite,
      folders: ["Multi_Site/site_A", "Multi_Site/site_B", "Multi_Site/site_C", "Multi_Site/harmonization", "Multi_Site/data_transfer_logs"],
      label: "Multi-site"
    },
    {
      id: "external_collab",
      condition: s => s.multiTeam || s.multisite,
      folders: ["External_Collab/incoming", "External_Collab/outgoing", "External_Collab/agreements"],
      label: "Collaboration externe"
    },
    {
      id: "hpc",
      condition: s => hasLargeData(s),
      folders: ["HPC_Jobs/scripts", "HPC_Jobs/logs", "HPC_Jobs/configs"],
      label: "Calcul HPC"
    },
    {
      id: "clinical",
      condition: s => s.humanData,
      folders: ["Clinical/CRF_templates", "Clinical/adverse_events", "Clinical/protocol_amendments"],
      label: "Données cliniques"
    }
  ],

  // ── Règles sur les sous-dossiers de données ───────────────────────────────
  dataSubfolders: {
    tabular:    { raw: "tabular_csv",         proc: "tabular_cleaned",     label: DATA_TYPE_LABELS_EN.tabular },
    images:     { raw: "images",              proc: "images_processed",    label: DATA_TYPE_LABELS_EN.images },
    video:      { raw: "video",               proc: "video_processed",     label: DATA_TYPE_LABELS_EN.video },
    audio:      { raw: "audio_signals",       proc: "audio_processed",     label: DATA_TYPE_LABELS_EN.audio },
    text:       { raw: "text_corpus",         proc: "text_processed",      label: DATA_TYPE_LABELS_EN.text },
    genomics:   { raw: "genomics_raw",        proc: "genomics_aligned",    label: DATA_TYPE_LABELS_EN.genomics },
    survey:     { raw: "surveys_raw",         proc: "surveys_cleaned",     label: DATA_TYPE_LABELS_EN.survey },
    "3d":       { raw: "3d_raw",              proc: "3d_processed",        label: DATA_TYPE_LABELS_EN["3d"] },
    spatial:    { raw: "spatial_raw",         proc: "spatial_processed",   label: DATA_TYPE_LABELS_EN.spatial },
    simulation: { raw: "simulation_inputs",   proc: "simulation_outputs",  label: DATA_TYPE_LABELS_EN.simulation },
    large:      { raw: "large_datasets",      proc: "large_processed",     label: DATA_TYPE_LABELS_EN.large },
  },

  // ── Règles sur le contenu DMP ─────────────────────────────────────────────
  dmpSections: {
    ethics: s => s.humanData || (Array.isArray(s.dataDescription) && s.dataDescription.some(d => d.sensitive || d.personal)),
    security: s => Array.isArray(s.dataDescription) && s.dataDescription.some(d => d.sensitive || d.personal),
    fair: s => s.funder === "HorizonEU" || s.funder === "ERC",
    openaccess: s => false,
    multisite: s => s.multisite,
    hpc: s => hasLargeData(s)
  },

  // ── Métadonnées funders ───────────────────────────────────────────────────
  funders: {
    SNSF: {
      label: "SNSF / FNS",
      dmpTemplate: "snsf",
      requirements: [
        "DMP submitted with funding application, updated at mid-term",
        "Data sharing plan (Open Research Data)",
        "Deposit in a recognised repository (Zenodo, Yareta, domain repository)",
        "Minimum metadata in English",
        "10-year minimum retention after publication"
      ],
      openDataPolicy: "Open Research Data — sharing required unless justified exceptions",
      dmpDeadline: "At the time of the funding application"
    },
    HorizonEU: {
      label: "Horizon Europe",
      dmpTemplate: "horizon",
      requirements: [
        "DMP submitted within 6 months of project start",
        "Updated at mid-term and at project end",
        "FAIR principles mandatory",
        "Open access to publications and data by default",
        "Deposit in a FAIR-certified repository",
        "Metadata available immediately even if data under embargo"
      ],
      openDataPolicy: "Open by default — exceptions possible (IPR, confidentiality, security)",
      dmpDeadline: "6 months after project start"
    },
    ERC: {
      label: "ERC",
      dmpTemplate: "horizon",
      requirements: [
        "DMP submitted within 6 months (same structure as Horizon Europe)",
        "Open access to publications mandatory",
        "Research data underlying publications must be accessible",
        "FAIR principles",
        "Deposit in a certified repository"
      ],
      openDataPolicy: "Open access publications mandatory, data strongly encouraged",
      dmpDeadline: "6 months after project start"
    },
    NIH: {
      label: "NIH",
      dmpTemplate: "nih",
      requirements: [
        "Data Management and Sharing Plan (DMSP) mandatory since 2023",
        "Data sharing budget included in the application",
        "Sharing within 12 months of project end",
        "NIH-approved repository",
        "Metadata in standardised format"
      ],
      openDataPolicy: "Final data sharing mandatory",
      dmpDeadline: "Submitted with the funding application"
    },
    Other: {
      label: "Other / Internal",
      dmpTemplate: "generic",
      requirements: [
        "Check the specific requirements of your funder",
        "RDM best practices recommended"
      ],
      openDataPolicy: "To be defined per contract",
      dmpDeadline: "To be defined"
    }
  }
};

// ── Évaluateur de règles ──────────────────────────────────────────────────────
export function evaluateState(state) {
  const activeFolders = RULES.folders.filter(r => r.condition(state));
  const activeResources = CONFIG.resources.filter(r => {
    if (state.projectName === "") return false;
    if (Array.isArray(r.funders) && !r.funders.includes(state.funder)) return false;
    if (Array.isArray(r.options) && !r.options.every(o => state[o])) return false;
    return true;
  });
  const funderMeta    = RULES.funders[state.funder] || RULES.funders.Other;
  // Derive dataFolders from the dataDescription table
  let typeKeys = [];
  if (Array.isArray(state.dataDescription) && state.dataDescription.length) {
    typeKeys = state.dataDescription.map(d => normalizeDataType(d.type)).filter(Boolean);
  }
  // Deduplicate: two table rows of the same type must not create duplicate folders.
  const dataFolders   = [...new Set(typeKeys.length ? typeKeys : ["tabular"])]
                          .filter(t => RULES.dataSubfolders[t])
                          .map(t => ({ key: t, ...RULES.dataSubfolders[t] }));

  const hasCode = Array.isArray(state.codeDescription) && state.codeDescription.length > 0;

  return { activeFolders, activeResources, funderMeta, dataFolders, hasCode };
}
