// config.js — Personnalisez cette application pour votre institution
// ================================================================
// Éditez ce fichier pour adapter l'application à votre organisation.
// Tous les champs sont documentés. Modifiez sans toucher au reste du code.

const APP_CONFIG = {
  // ── Institution ──────────────────────────────────────────────
  institution: {
    name: "EPFL",
    shortName: "EPFL",
    logo: "assets/logo-epfl-wordmark.png", // laissez vide pour afficher le nom en texte
    email: "researchdata@epfl.ch",
    website: "https://go.epfl.ch/rdm",
    websiteLabel: "go.epfl.ch/rdm",
    // Contacts et services cités dans les documents générés
    dpoEmail: "dpo@epfl.ch",
    ethicsEmail: "research@epfl.ch",
    ethicsCommittee: "EPFL HREC",
    ttoEmail: "tto@epfl.ch",
    storageService: "EPFL NAS",
    authService: "GASPAR",
  },

  // ── Dépôt de préservation à long terme ───────────────────────
  preservationRepository: { name: "ACOUA", url: "https://go.epfl.ch/acoua" },

  // ── Langues de l'interface ────────────────────────────────────
  // Les traductions disponibles sont dans i18n.js.
  languages: ["fr", "en"],
  defaultLang: "en",

  // ── Ressources incluses dans le ZIP ──────────────────────────
  // funders : la ressource n'est incluse que pour ces financeurs.
  // options : la ressource n'est incluse que si ces options sont actives.
  resources: [
    { file: "Fast_Guides_EPFL.pdf", label: "RDM Fast Guides" },
    { file: "DPA_Template.docx", label: "DPA Template" },
    { file: "DMP_SNSF.odt", label: "SNSF DMP Template", funders: ["SNSF"] },
    { file: "DMP_SNSF_EPFL_Help.pdf", label: "EPFL SNSF DMP Help", funders: ["SNSF"] },
    { file: "DMP_EPFL.odt", label: "EPFL DMP Template", funders: ["Other"] },
    { file: "DMP_ERC.docx", label: "ERC DMP Template", funders: ["ERC"] },
    { file: "DMP_H2020.pdf", label: "H2020 DMP Template", funders: ["HorizonEU"] },
    { file: "DMP_NIH_DMS.docx", label: "NIH DMP Template", funders: ["NIH"] },
    { file: "RDM_Strategy_EPFL.docx", label: "RDM Strategy EPFL Template", options: ["multiTeam"] },
  ],
};

export default APP_CONFIG;
