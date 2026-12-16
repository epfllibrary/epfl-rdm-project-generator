// config.js — Personnalisez cette application pour votre institution
// ================================================================
// Éditez ce fichier pour adapter l'application à votre organisation.
// Tous les champs sont documentés. Modifiez sans toucher au reste du code.

const APP_CONFIG = {
  // ── Institution ──────────────────────────────────────────────
  institution: {
    name: "EPFL",
    shortName: "EPFL",
    email: "researchdata@epfl.ch",
    website: "https://go.epfl.ch/rdm",
    websiteLabel: "go.epfl.ch/rdm",
  },

  // ── Langues ──────────────────────────────────────────────────
  languages: ["fr", "en"],
  defaultLang: "en",

  // ── Couleurs (variables CSS) ─────────────────────────────────
  // Les vraies variables CSS sont dans style.css (:root).
  // Mettez à jour style.css pour modifier les couleurs.
  colors: {
    primary: "#E1001A",
    secondary: "#0F6E56",
    background: "#F5F3EF",
    ink: "#141412",
  },

  // ── Financeurs par défaut ────────────────────────────────────
  // Les données des financeurs sont dans rules.js (RULES.funders).
  // Les traductions sont dans i18n.js (clés funder.*).
  funders: { /* voir rules.js */ },

  // ── Ressources incluses dans le ZIP ──────────────────────────
  // Mettez vos fichiers dans assets/resources/ et ajoutez une entrée ici.
  // Toutes les ressources listées ici sont incluses dès qu'un nom de projet est saisi.
  resources: [
    { file: "Fast_Guides_EPFL.pdf", label: "RDM Fast Guides" },
    { file: "DPA_Template.docx", label: "DPA Template" },
    { file: "DMP_SNSF.odt", label: "SNSF DMP Template" },
    { file: "DMP_SNSF_EPFL_Help.pdf", label: "EPFL SNSF DMP Help" },
    { file: "DMP_EPFL.odt", label: "EPFL DMP Template" },
    { file: "DMP_ERC.docx", label: "ERC DMP Template" },
    { file: "DMP_H2020.pdf", label: "H2020 DMP Template" },
    { file: "DMP_NIH_DMS.docx", label: "NIH DMP Template" },
    { file: "RDM_Strategy_EPFL.docx", label: "RDM Strategy EPFL Template" },
  ],

  // ── Dossiers racine par défaut ───────────────────────────────
  rootFolders: [
    "00_Admin", "01_Raw_Data", "02_Processed_Data", "03_Analysis",
    "04_Results", "05_Publications", "06_Code",
    "Documentation", "Checklists", "Resources",
  ],
};

export default APP_CONFIG;
