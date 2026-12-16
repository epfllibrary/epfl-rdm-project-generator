// templates.js — All file templates (content always in English)
// Contenu EPFL personnalisable via config.js et checklists.js

import { STATE } from "./state.js";
import { evaluateState } from "./rules.js";
import CONFIG from "./config.js";
import {
  buildChecklistCollection,
  buildChecklistQuality,
  buildChecklistArchiving,
  buildChecklistEthics,
} from "./checklists.js";

const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const slug = s => (s || "project")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // données → donnees
  .toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");

// Copyright holder for generated license files: PI/lead contributor, then project, then institution.
function copyrightHolder(state) {
  const contributors = Array.isArray(state.contributors) ? state.contributors : [];
  const lead = contributors.find(c => c.role === "Project leader" || c.role === "Principal investigator") || contributors[0];
  const name = lead ? `${lead.firstName || ""} ${lead.lastName || ""}`.trim() : "";
  return name || state.projectName || CONFIG.institution.name;
}

// ── Naming convention system (Phase 3) ──────────────────────────────────────────
export const NAMING_PRESETS = {
  rdm:    { pattern: "{project}_{type}_{date}_v{version}.{ext}", sep: "_" },
  date_first: { pattern: "{date}_{project}_{type}_v{version}.{ext}", sep: "_" },
  type_first: { pattern: "{type}_{project}_{version}_{date}.{ext}", sep: "_" },
  hyphen: { pattern: "{project}-{type}-v{version}-{date}.{ext}", sep: "-" },
};

export function getNamingPattern(state) {
  const preset = NAMING_PRESETS[state.namingPattern];
  return preset ? preset.pattern : NAMING_PRESETS.rdm.pattern;
}

export function applyNaming(pattern, vars) {
  let r = pattern;
  for (const [k, v] of Object.entries(vars)) {
    // An explicit empty value must remove the placeholder (e.g. no version),
    // not leave "{version}" in the generated file name.
    const value = v === undefined || v === null ? "" : String(v);
    r = r.replace(new RegExp(`\\{${k}\\}`, 'g'), value);
  }
  return r;
}

export function generateNamingExamples(state) {
  const p = slug(state.projectName || "project");
  const d = today().replace(/-/g, "");
  const pattern = getNamingPattern(state);
  // Use the first data row's identifier if available, else fallback
  const firstId = Array.isArray(state.dataDescription) && state.dataDescription[0]?.identifier
    ? slug(state.dataDescription[0].identifier) : "raw_tabular";
  return {
    raw:      applyNaming(pattern, { project: p, type: firstId, date: d, version: "01", ext: "csv" }),
    processed: applyNaming(pattern, { project: p, type: "processed_merged", date: d, version: "02", ext: "parquet" }),
    fig:      applyNaming(pattern, { project: p, type: "fig01_distribution", date: d, version: "01", ext: "svg" }),
    notebook: applyNaming(pattern, { project: p, type: "analysis_exploration", date: d, version: "01", ext: "ipynb" }),
    script:   applyNaming(pattern, { project: p, type: "preprocessing", date: d, version: "01", ext: "py" }),
  };
}

// ── README enrichi (Phase 1 — modèle McMaster) ─────────────────────────────────
export function buildReadme(state, ctx, lang = "en") {
  const p = state.projectName || "my_project";
  const fill = "To be completed";
  const d = today().replace(/-/g,"");
  const slug = s => (s || "").toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
  const unit = state.unit || fill;
  const description = state.projectDescription || fill;
  const methodology = state.methodology || "";
  const keywords = state.keywords || "";
  // publication removed — replaced by options checkboxes
  const dataDesc = Array.isArray(state.dataDescription) ? state.dataDescription : [];
  const dtList = ctx.dataFolders.map(d => d.label).join(", ") || fill;
  const grantNumber = state.grantNumber || "";
  const funderLabel = ctx.funderMeta?.label || fill;
  const contributors = Array.isArray(state.contributors) ? state.contributors : [];
  const leadRole = contributors.find(c => c.role === "Project leader" || c.role === "Project manager");
  const creator = leadRole ? `${leadRole.firstName || ""} ${leadRole.lastName || ""}`.trim() : fill;
  const pi = creator;
  const examples = generateNamingExamples(state);
  const pattern = getNamingPattern(state);

  return `# ${p}

> **${pi}** — ${unit}
> ${today()}

**Dataset creator:** ${creator}

---

## Description

${description}

${methodology ? `## Methodology\n\n${methodology}\n` : ""}
${keywords ? `**Keywords:** ${keywords}\n` : ""}
## Data

${dataDesc.length ? `| Type | Format | Volume | Sensitive | Personal | Identifier |
|---|---|---|---|---|---|
${dataDesc.map(r => `| ${r.typeLabel || r.type || "—"} | ${r.format || "—"} | ${r.volume || "—"} | ${r.sensitive ? "Yes (sensitive)" : "No"} | ${r.personal ? "Yes (personal)" : "No"} | ${r.identifier || "—"} |`).join("\n")}
` : `${dtList}`}

**Naming convention:** \`${pattern}\`

**License:** ${state.dataLicense || "CC BY 4.0"} — see LICENSE.md

## Project structure

\`\`\`
00_Admin/         Protocols, DMP, administrative documents
01_Raw_Data/      Raw Data — DO NOT MODIFY
02_Processed_Data/ Cleaned data, ready for analysis
03_Analysis/      Scripts, notebooks, statistical analyses
04_Results/       Figures, tables, reports
05_Publications/  Manuscripts, posters, presentations
06_Code/          Source code, pipelines, software
Documentation/    Guides, best practices, SOPs
Checklists/       RDM checklists
Resources/        ${CONFIG.institution.name} resources (guides, templates)
\`\`\`

See [NAMING_CONVENTIONS.md](NAMING_CONVENTIONS.md) for complete naming rules.

## Naming convention

Pattern: \`${pattern}\`

| File | Description |
|---|---|
| \`${examples.raw}\` | Raw tabular data |
| \`${examples.processed}\` | Processed data |
| \`${examples.fig}\` | Figure |
| \`${examples.notebook}\` | Notebook |

${contributors.length ? `## Contributors\n\n| Last name | First name | Email | ORCID | Role |\n|---|---|---|---|---|\n${contributors.map(c => `| ${c.lastName || ""} | ${c.firstName || ""} | ${c.email || "—"} | ${c.orcid || "—"} | ${c.role || "—"} |`).join("\n")}\n\n` : ""}## Funding

${grantNumber ? `Grant ${grantNumber} — ` : ""}${funderLabel}
`;
}

// ── NAMING CONVENTIONS (Phase 3 — généré dynamiquement) ─────────────────────────
export function buildNamingConventions(state, ctx, lang = "en") {
  const p = slug(state.projectName || "project");
  const d = today().replace(/-/g,"");
  const pattern = getNamingPattern(state);
  const ex = generateNamingExamples(state);
  const sep = NAMING_PRESETS[state.namingPattern]?.sep || "_";
  const sepDesc = sep === "_" ? "underscores" : "hyphens";

  return `# Naming convention — ${state.projectName || "my_project"}

## General pattern

\`\`\`
${pattern}
\`\`\`

All elements in **lowercase**, separated by **${sepDesc}**. No spaces, accents or special characters.

---

## Examples

### Raw data
\`\`\`
${ex.raw}
${applyNaming(pattern, { project: p, type: "raw_images", date: d, version: "01", ext: "zip" })}
${applyNaming(pattern, { project: p, type: "raw_survey", date: d, version: "01", ext: "xlsx" })}
\`\`\`

### Processed data
\`\`\`
${applyNaming(pattern, { project: p, type: "processed_tabular", date: d, version: "01", ext: "csv" })}
${ex.processed}
\`\`\`

### Scripts and analysis
\`\`\`
${ex.notebook}
${ex.script}
${applyNaming(pattern, { project: p, type: "analysis_report", date: d, version: "01", ext: "pdf" })}
\`\`\`

### Results and figures
\`\`\`
${ex.fig}
${applyNaming(pattern, { project: p, type: "fig02_heatmap", date: d, version: "01", ext: "png" })}
${applyNaming(pattern, { project: p, type: "table01_descriptive", date: d, version: "01", ext: "csv" })}
\`\`\`

### Publications
\`\`\`
${applyNaming(pattern, { project: p, type: "manuscript_main", date: d, version: "03", ext: "docx" })}
${applyNaming(pattern, { project: p, type: "poster_CONFERENCENAME", date: d, version: "01", ext: "pdf" })}
${applyNaming(pattern, { project: p, type: "slides_seminar", date: d, version: "01", ext: "pptx" })}
\`\`\`

${state.multisite ? `### Multi-sites
\`\`\`
${applyNaming(pattern, { project: `${p}_SITEA`, type: "raw_tabular", date: d, version: "01", ext: "csv" })}
${applyNaming(pattern, { project: `${p}_SITEB`, type: "raw_tabular", date: d, version: "01", ext: "csv" })}
\`\`\`

` : ""}${Array.isArray(state.dataDescription) && state.dataDescription.some(d => d.sensitive || d.personal) ? `### Participants (sensitive data)
\`\`\`
${applyNaming(pattern, { project: p, type: "P001_raw_survey", date: d, version: "01", ext: "csv" })} ← Pseudonymised data
${applyNaming(pattern, { project: p, type: "P001_P050_comparison", date: d, version: "01", ext: "csv" })}
\`\`\`
> Never include identifiable information in file names! Use pseudonymized IDs (P001, P002, etc.) and never real names or initials.

` : ""}---

## Versioning

| Notation | Meaning |
|---|---|
| \`_v01\` → \`_v02\` | Major revision (method change, reprocessing) |
| \`_v01a\` → \`_v01b\` | Minor correction (bug fix, typo) |
| \`_DRAFT\` | Document in progress |
| \`_FINAL\` | Final version before submission |

**Absolute rule: never overwrite raw data. Always create a new version.**

---

## Recommended formats by data type

| Type | Raw format | Processed format |
|---|---|---|
| Tabular | CSV (UTF-8) | CSV, Parquet, Feather |
| Images | TIFF | PNG, TIFF |
| Documents | PDF/A | Markdown, PDF |
| Text | TXT (UTF-8) | JSON, CSV |
| Code | Native | — |
| Genomics | FASTQ, BAM | VCF, BED |
| Spatial | GeoTIFF, Shapefile | GeoJSON, GPKG |
`;
}

// ── DATA DICTIONARY ───────────────────────────────────────────────────────────
export function buildDataDictionary(state, ctx) {
  const rows = [
    "variable_name,data_type,unit,description,allowed_values,missing_value,notes",
    "subject_id,string,,Anonymized Subject/Object Identifier,Format P001-P999,N/A,Generated by the anonymization protocol",
    "date_collect,date,YYYY-MM-DD,Collection Date (ISO 8601),,N/A,",
    "operator,string,,Operator/Researcher Initials,,N/A,",
    "batch_id,string,,Batch or Session Identifier,,N/A,",
    "condition,string,,Experimental Condition or Group,,N/A,To be listed in the allowed_values column",
    "measure_1,float,[unit],Primary Measure (describe),,-999,-999 = not measured / N/A",
    "measure_2,float,[unit],Secondary Measure (describe),,-999,",
    "quality_flag,integer,,Measurement quality indicator,\"0=ok,1=suspect,2=rejected\",,",
    "notes,string,,Free observations,,empty=none,",
  ];

  if (ctx.dataFolders.some(d => d.key === "genomics")) {
    rows.push("sample_id,string,,Biological sample ID,,N/A,");
    rows.push("sequencing_platform,string,,Sequence platform,,N/A,Illumina / PacBio / Oxford Nanopore");
    rows.push("read_depth,integer,X,Sequencing depth,,N/A,");
  }
  if (ctx.dataFolders.some(d => d.key === "images")) {
    rows.push("image_id,string,,Image ID,,N/A,");
    rows.push("resolution_xy,string,px,Image resolution (ex: 1024x768),,N/A,");
    rows.push("magnification,float,X,Magnification,,N/A,");
    rows.push("staining,string,,Color/Contrast method,,N/A,");
  }
  if (ctx.dataFolders.some(d => d.key === "survey")) {
    rows.push("questionnaire_version,string,,Questionnaire version,,N/A,");
    rows.push("completion_time,integer,min,Completion time,,N/A,");
    rows.push("language,string,,Questionnaire language,,N/A,");
  }

  return rows.join("\n");
}

// ── CHECKLISTS ── (déplacées vers checklists.js pour personnalisation)
export { buildChecklistCollection, buildChecklistQuality, buildChecklistArchiving, buildChecklistEthics } from "./checklists.js";

// ── GUIDE ANONYMISATION ───────────────────────────────────────────────────────
export function buildAnonymizationGuide(state) {
  return `# Data anonymization guide
## Project: ${state.projectName || "my_project"}

> This guide is based on the recommendations of the EDPB (formerly Article 29 Working Party), the Swiss Federal Act on Data Protection (FADP),
> and ${CONFIG.institution.name} best practices. For complex situations, please contact ${CONFIG.institution.email}.

---

## 1. Distinguishing between Pseudonymization and Anonymization

| Appearance | Pseudonymization | Complete Anonymization |
|---|---|---|
| Personal Data? | **Yes** (Art. 4 GDPR) | No |
| Re-identification Possible? | Yes (with key) | No (in principle) |
| Applicable to the project | Processing in progress | Sharing / Publication |
| Matching key | Stored separately | Destroyed |

---

## 2. Identifiers to be processed

### Direct identifiers (to be systematically removed)
- Last names, first names, initials
- Addresses (postal, email)
- Telephone numbers
- Official identification numbers (social security, passport, etc.)
- Biometric data
- Facial photographs

### Indirect identifiers (to be evaluated)
- Full date of birth → keep the year or age range
- Precise postal code → keep the region/canton
- Rare profession → group into categories
- Combinations of variables that could identify an individual

---

## 3. ${CONFIG.institution.name} standard procedure

### Step 1 — Inventory
1. List all variables containing personal data
2. Assess the risk of re-identification (k-anonymity)
3. Document in the data dictionary (column "personal_data: yes/no")

### Step 2 — Pseudonymization (processing in progress)
\`\`\`python
import pandas as pd, hashlib, secrets

def pseudonymize(df, id_col, salt=None):
    if salt is None:
        salt = secrets.token_hex(16)
    def hash_id(raw_id):
        return hashlib.sha256(f"{salt}{raw_id}".encode()).hexdigest()[:10]
    df = df.copy()
    mapping = {id: hash_id(id) for id in df[id_col].unique()}
    df[id_col] = df[id_col].map(mapping)
    return df, mapping, salt

df_raw = pd.read_csv("01_Raw_Data/surveys_raw/data.csv")
df_pseudo, mapping, salt = pseudonymize(df_raw, "participant_id")
# Save corresponding table separately
pd.DataFrame(mapping.items(), columns=["original","pseudo"]).to_csv(
    "Sensitive_Data/access_log/id_mapping_RESTRICTED.csv", index=False)
# Save pseudonymized
df_pseudo.to_csv("02_Processed_Data/surveys_cleaned/data_pseudo.csv", index=False)
\`\`\`

### Step 3 — k-anonymity check
\`\`\`python
def check_k_anonymity(df, quasi_identifiers, k=5):
    groups = df.groupby(quasi_identifiers).size()
    violations = groups[groups < k]
    print(f"k-anonymity violations (k={k}): {len(violations)}")
    return violations

check_k_anonymity(df_pseudo, ["age_group", "canton", "profession_group"])
\`\`\`

### Step 4 — Documentation
- [ ] Anonymized variables listed in the data dictionary
- [ ] Anonymization protocol archived in \`00_Admin/protocols/\`
- [ ] Third-party validation performed

---

## 4. Resources
- EDPB — Recommendation 05/2014 on anonymization techniques
- EDÖB / IFPDT — Guide on anonymization (en.edoeb.admin.ch)
- DPO: ${CONFIG.institution.dpoEmail}
`;
}

// ── DATA TRANSFER AGREEMENT ───────────────────────────────────────────────────
export function buildDataTransferAgreement(state) {
  return `# Data Transfer Agreement — Template
## Project: ${state.projectName || "my_project"}

**BETWEEN:**
- Party A (sender): ${CONFIG.institution.name}, ${state.unit || "[unit]"}, represented by [PI — to be completed]
- Party B (recipient): [Partner institution, representative]

**Date:** ${today()}

---

## 1. Purpose of the transfer

Description of the data transferred:
- Type: [To be completed for the project]
- Format: [CSV / TIFF / FASTQ / other]
- Volume: [To be specified]
- Period covered: [dates]
- Purpose: [Collaborative analysis / validation / meta-analysis]

---

## 2. Conditions of use

The transferred data may only be used for:
- [ ] The purpose described above
- [ ] By the authorised persons listed in Annex A
- [ ] For the duration of the project (until [date])

**Prohibited:**
- Re-identification of subjects
- Transfer to unauthorised third parties
- Commercial use without prior agreement

---

## 3. Security and confidentiality

- Transfer through a secure channel (encrypted SFTP / SWITCHdrive / institutional solution)
- Storage on secure infrastructure only
- Encryption at rest for sensitive data
- Immediate reporting of any incident to [PI email — to be completed]

---

## 4. Intellectual property and publications

- The data remain the property of the originating institution
- Any publication using these data must acknowledge both parties
- Publication embargo to be agreed: [X months]
- Co-authorship: [according to contribution — ICMJE criteria recommended]

---

## 5. End of transfer

At the end of the project or agreement:
- The data are destroyed or returned (at Party A's choice)
- Written confirmation of destruction provided within [X] days

---

## Signatures

| Party A (${CONFIG.institution.name}) | Party B ([Institution]) |
|---|---|
| Name: [PI — to be completed] | Name: [To be completed] |
| Date: | Date: |
| Signature: | Signature: |

---
*This template must be reviewed by the ${CONFIG.institution.name} legal service before signature.*
`;
}

// ── AUTRES TEMPLATES TECHNIQUES ───────────────────────────────────────────────
export function buildGitignore(state) {
  return `# === Sensitive data — NEVER commit ===
Sensitive_Data/raw_restricted/
Sensitive_Data/access_log/
*.key
*.pem
.env
.env.*
secrets/
*_RESTRICTED*

# === Large files (use ${CONFIG.institution.storageService} or DVC) ===
*.parquet
*.h5
*.hdf5
*.zarr
*.nc
*.npy
*.npz
*.bam
*.fastq
*.fastq.gz
01_Raw_Data/**/*.zip
01_Raw_Data/**/*.tar.gz
01_Raw_Data/**/*.tiff

# === Python / Jupyter ===
__pycache__/
*.pyc
*.pyo
.ipynb_checkpoints/
*.egg-info/
.venv/
venv/
env/
.conda/
dist/
build/
.pytest_cache/
.mypy_cache/
*.so

# === System ===
.DS_Store
.DS_Store?
Thumbs.db
desktop.ini
*.tmp
*.bak
*.swp
*~
.Trash-*

# === Editors ===
.vscode/
.idea/
*.sublime-project
*.sublime-workspace

# === Logs ===
logs/
*.log
`;
}

export function buildChangelog(state) {
  return `# Changelog — ${state.projectName || "my_project"}

All notable changes are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/)

---

## [Unpublished]

## [0.1.0] — ${today()}

### Added
- Initial RDM project structure
- DMP templates, README, data dictionary
- RDM checklists
- Starter scripts
`;
}

export function buildNotebook(name, state) {
  const titles = {
    "01_exploration":   "Data Exploration",
    "02_preprocessing": "Preprocessing",
    "03_analysis":      "Main Analysis"
  };
  const p = state.projectName || "my_project";
  return JSON.stringify({
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: { display_name: "Python 3", language: "python", name: "python3" },
      language_info: { name: "python", version: "3.11.0" }
    },
    cells: [
      {
        cell_type: "markdown", metadata: {},
        source: [`# ${titles[name] || name}\n\n**Project:** ${p}  \n**Date:** ${today()}  \n**Author:** [PI — to be completed]\n\n---\n`]
      },
      {
        cell_type: "code", metadata: {}, outputs: [], execution_count: null,
        source: [
          "from pathlib import Path\n\n",
          "import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\nimport seaborn as sns\n\n",
          "# Paths relative to 03_Analysis/notebooks/\nROOT = Path('../..')\nRAW = ROOT / '01_Raw_Data'\nPROC = ROOT / '02_Processed_Data'\nRESULTS = ROOT / '04_Results'\n\n",
          "def load_csv(relative_path):\n",
          "    \"\"\"Load a CSV from raw/ or processed/ data.\n\n    Example: load_csv('raw/tabular_csv/my_file.csv')\n    \"\"\"\n",
          "    path = Path(relative_path)\n    base = RAW if path.parts[0] == 'raw' else PROC\n    return pd.read_csv(base.joinpath(*path.parts[1:]))\n\n",
          "print('Environment ready')\nprint(f'pandas: {pd.__version__} | numpy: {np.__version__}')"
        ]
      },
      {
        cell_type: "markdown", metadata: {},
        source: ["## 1. Load data\n"]
      },
      {
        cell_type: "code", metadata: {}, outputs: [], execution_count: null,
        source: ["# df = load_csv('raw/tabular_csv/my_file.csv')\n# df.head()"]
      },
      {
        cell_type: "markdown", metadata: {},
        source: ["## 2. Explore\n"]
      },
      {
        cell_type: "code", metadata: {}, outputs: [], execution_count: null,
        source: ["# df.info()\n# df.describe(include='all')"]
      },
      {
        cell_type: "markdown", metadata: {},
        source: ["## 3. Analyze\n\n*Develop the analysis here.*\n"]
      },
      {
        cell_type: "markdown", metadata: {},
        source: ["## 4. Save results\n"]
      },
      {
        cell_type: "code", metadata: {}, outputs: [], execution_count: null,
        source: [
          "fig, ax = plt.subplots(figsize=(6, 4))\n",
          "# sns.histplot(df['my_variable'], ax=ax)\n",
          "ax.set_title('Distribution')\nfig.tight_layout()\n\n",
          "out = RESULTS / 'figures' / 'fig01_distribution.png'\nout.parent.mkdir(parents=True, exist_ok=True)\nfig.savefig(out, dpi=150)\nprint(f'Saved: {out}')"
        ]
      }
    ]
  }, null, 2);
}

// ── Citation & software metadata ──────────────────────────────────────────────
const keywordList = s => String(s || "").split(",").map(k => k.trim()).filter(Boolean);
const cleanOrcid = v => String(v || "").replace(/^https?:\/\/orcid\.org\//, "");
const yamlStr = v => JSON.stringify(String(v ?? "")); // JSON strings are valid YAML

function contributorAuthors(state) {
  const contributors = Array.isArray(state.contributors) ? state.contributors : [];
  return contributors.filter(c => c && (c.lastName || c.firstName));
}

function affiliationName(state) {
  return state.unit ? `${state.unit}, ${CONFIG.institution.name}` : CONFIG.institution.name;
}

export function buildCitation(state, ctx) {
  const authors = contributorAuthors(state);
  const hasCode = Array.isArray(state.codeDescription) && state.codeDescription.length > 0;
  const license = hasCode ? (state.codeLicense || "MIT") : (state.dataLicense || "CC-BY-4.0");
  const keywords = keywordList(state.keywords);
  const repo = (state.codeDescription || []).map(c => c.repository).find(Boolean);

  const authorLines = (authors.length ? authors : [{ lastName: CONFIG.institution.name }])
    .map(c => {
      const lines = [`  - family-names: ${yamlStr(c.lastName || CONFIG.institution.name)}`];
      if (c.firstName) lines.push(`    given-names: ${yamlStr(c.firstName)}`);
      if (c.email)    lines.push(`    email: ${yamlStr(c.email)}`);
      if (c.orcid)    lines.push(`    orcid: ${yamlStr("https://orcid.org/" + cleanOrcid(c.orcid))}`);
      lines.push(`    affiliation: ${yamlStr(affiliationName(state))}`);
      return lines.join("\n");
    }).join("\n");

  const supportedLicense = !["restricted", "none"].includes(license);
  return `cff-version: 1.2.0
message: "If you use this project, please cite it using the metadata below."
title: ${yamlStr(state.projectName || "my_project")}
${state.projectDescription ? `abstract: ${yamlStr(state.projectDescription)}\n` : ""}type: ${hasCode ? "software" : "dataset"}
authors:
${authorLines}
version: 0.1.0
date-released: ${today()}
${supportedLicense ? `license: ${yamlStr(license)}\n` : `# License: ${license} (see LICENSE.md)\n`}${keywords.length ? `keywords:\n${keywords.map(k => `  - ${yamlStr(k)}`).join("\n")}\n` : ""}${repo ? `repository-code: ${yamlStr(repo)}\n` : ""}`;
}

export function buildCodemeta(state, ctx) {
  const authors = contributorAuthors(state);
  const languages = [...new Set((state.codeDescription || []).map(c => c.language).filter(Boolean))];
  const repos = [...new Set((state.codeDescription || []).map(c => c.repository).filter(Boolean))];
  const ror = authors.map(c => c.ror).find(Boolean);
  const keywords = keywordList(state.keywords);

  const meta = {
    "@context": "https://doi.org/10.5063/schema/codemeta-2.0",
    "@type": "SoftwareSourceCode",
    name: state.projectName || "my_project",
    description: state.projectDescription || "",
    version: "0.1.0",
    dateCreated: today(),
    license: state.codeLicense || "MIT",
    author: (authors.length ? authors : [{ lastName: CONFIG.institution.name }]).map(c => ({
      "@type": "Person",
      ...(c.firstName ? { givenName: c.firstName } : {}),
      familyName: c.lastName || CONFIG.institution.name,
      ...(c.email ? { email: c.email } : {}),
      ...(c.orcid ? { "@id": "https://orcid.org/" + cleanOrcid(c.orcid) } : {}),
      affiliation: {
        "@type": "Organization",
        name: affiliationName(state),
        ...(ror ? { "@id": ror } : {}),
      },
    })),
    ...(languages.length ? { programmingLanguage: languages } : {}),
    ...(repos.length ? { codeRepository: repos[0] } : {}),
    ...(keywords.length ? { keywords } : {}),
  };
  return JSON.stringify(meta, null, 2);
}

export function buildRequirements(state, ctx) {
  const languages = (state.codeDescription || []).map(c => c.language).join(" ").toLowerCase();
  const isPython = languages.includes("python") || languages === "";
  const lines = [
    `# Dependencies for ${state.projectName || "my_project"}`,
    "# Pin versions for reproducibility (e.g. pandas==2.2.0).",
    "",
  ];
  if (isPython) {
    lines.push("numpy", "pandas", "matplotlib", "seaborn");
    if (state.generateNotebook) lines.push("jupyterlab", "ipykernel", "scikit-learn");
    lines.push("", "# Add your project-specific packages below", "# torch", "# scikit-image");
  } else {
    lines.push("# List the dependencies of your project here");
  }
  return lines.join("\n") + "\n";
}

// ── config_rdm.json ───────────────────────────────────────────────────────────
export function buildConfig(state, ctx) {
  const dataDescs = Array.isArray(state.dataDescription) ? state.dataDescription : [];
  const hasSensitive = dataDescs.some(d => d.sensitive);
  const hasPersonal = dataDescs.some(d => d.personal);
  return JSON.stringify({
    rdm_generator_version: "2.0.0",
    generated: today(),
    project: {
      name: state.projectName || "my_project",
      unit: state.unit || "",
      multisite: state.multisite || false,
      human_data: state.humanData || false,
      multi_team: state.multiTeam || false,
    },
    data: {
      types: dataDescs.map(d => d.type).filter(Boolean),
      sensitive: hasSensitive,
      personal: hasPersonal,
    },
    compliance: {
      funder: state.funder || "Other",
      data_license: state.dataLicense || "CC-BY-4.0",
      code_license: state.codeLicense || "MIT",
    },
    technical: {
      generate_notebook: state.generateNotebook || false,
      generate_gitignore: state.generateGitignore || false,
    },
    institution: {
      name: CONFIG.institution.name,
      rdm_support: CONFIG.institution.email,
      rdm_guide: CONFIG.institution.website,
    }
  }, null, 2);
}

// ── LICENSE.md ────────────────────────────────────────────────────────────────
export function buildLicense(state) {
  const p = state.projectName || "my_project";
  const year = new Date().getFullYear();
  const pi = copyrightHolder(state);
  const instName = CONFIG.institution.name;

  const CC_TEXTS = {
    "CC0-1.0": {
      name: "Creative Commons Zero v1.0 Universal (CC0 1.0)",
      url: "https://creativecommons.org/publicdomain/zero/1.0/",
      summary: `The person who associated a work with this document has dedicated this work to the Commons by waiving all of his or her rights to the work under copyright law and all related or neighboring legal rights he or she had in the work, to the extent allowable by law.`,
    },
    "CC-BY-4.0": {
      name: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
      url: "https://creativecommons.org/licenses/by/4.0/",
      summary: `${p} by ${pi} is licensed under a Creative Commons Attribution 4.0 International License. \n\n You should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by/4.0/.`,
    },
    "CC-BY-2.0": {
      name: "Creative Commons Attribution 2.0 Generic (CC BY 2.0)",
      url: "https://creativecommons.org/licenses/by/2.0/",
      summary: `${p} by ${pi} is licensed under a Creative Commons Attribution 2.0 Generic License. \n\n You should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by/2.0/.`,
    },
    "ODbL-1.0": {
      name: "Open Database License (ODbL) v1.0",
      url: "https://opendatacommons.org/licenses/odbl/1-0/",
      summary: `The database contents of ${p} are made available under the Open Database License (ODbL) v1.0. You are free to share, modify and use the database, provided you attribute the source, keep derivative databases under the same license, and do not restrict others' use. Full text: https://opendatacommons.org/licenses/odbl/1-0/.`,
    },
    "CC-BY-SA-4.0": {
      name: "Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
      summary: `${p} is licensed under a Creative Commons Attribution-ShareAlike 4.0 International License. \n\n You should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by-sa/4.0/.`,
    },
    "CC-BY-ND-4.0": {
      name: "Creative Commons Attribution-NoDerivatives 4.0 International (CC BY-ND 4.0)",
      url: "https://creativecommons.org/licenses/by-nd/4.0/",
      summary: `${p} is licensed under a Creative Commons Attribution-NoDerivatives 4.0 International License.\n\nYou should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by-nd/4.0/.`,
    },
    "CC-BY-NC-4.0": {
      name: "Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)",
      url: "https://creativecommons.org/licenses/by-nc/4.0/",
      summary: `${p} is licensed under a Creative Commons Attribution-NonCommercial 4.0 International License.\n\nYou should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by-nc/4.0/.
`,
    },
    "CC-BY-NC-SA-4.0": {
      name: "Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)",
      url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
      summary: `${p} is licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. \n\n You should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by-nc-sa/4.0/.`,
    },
    "CC-BY-NC-ND-4.0": {
      name: "Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)",
      url: "https://creativecommons.org/licenses/by-nc-nd/4.0/",
      summary: `${p} is licensed under a Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International License. \n\nYou should have received a copy of the license along with this
work. If not, see https://creativecommons.org/licenses/by-nc-nd/4.0/.
`,
    },
    "restricted": {
      name: "Restricted Access — All rights reserved",
      url: null,
      summary: `This data is protected by copyright. Any reproduction, distribution, or use without explicit permission is prohibited. Contact the project PI for any access requests.`,
    },
  };

  const CODE_TEXTS = {
    "MIT": {
      name: "MIT License",
      url: "https://opensource.org/licenses/MIT",
      text: `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`,
    },
    "Apache-2.0": {
      name: "Apache License 2.0",
      url: "https://www.apache.org/licenses/LICENSE-2.0",
      text: `Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at\n\nhttps://www.apache.org/licenses/LICENSE-2.0\n\nUnless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.`,
    },
    "GPL-3.0": {
      name: "GNU General Public License v3.0",
      url: "https://www.gnu.org/licenses/gpl-3.0.en.html",
      text: `This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.\n\nThis program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.\n\nYou should have received a copy of the GNU General Public License along with this program. If not, see https://www.gnu.org/licenses/.`,
    },
    "BSD-3-Clause": {
      name: "BSD 3-Clause License",
      url: "https://opensource.org/licenses/BSD-3-Clause",
      text: `Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:\n\n1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.\n\n2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.\n\n3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.\n\nTHIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED.`,
    },
    "none": {
      name: "Proprietary — All rights reserved",
      url: null,
      text: `This code is proprietary. Any reproduction or use without explicit permission is prohibited.`,
    },
  };

  const dataLicKey = state.dataLicense || "CC-BY-4.0";
  const codeLicKey = state.codeLicense || "MIT";
  const dataLic = CC_TEXTS[dataLicKey] || {
    name: dataLicKey,
    url: null,
    summary: `The license text for ${dataLicKey} is not bundled with this generator.`,
  };
  const codeLic = CODE_TEXTS[codeLicKey] || {
    name: codeLicKey,
    url: null,
    text: `The license text for ${codeLicKey} is not bundled with this generator.`,
  };

  let codeSection = "No source code or scripts are included in this project.";
  if (Array.isArray(state.codeDescription) && state.codeDescription.length > 0) {
    codeSection = `**Licence :** ${codeLic.name}
${codeLic.url ? `**URL :** ${codeLic.url}` : ""}

${codeLic.text}

This licence applies to all files in:
- \`03_Analysis/\`
- \`06_Code/\``;
  }

  const dataScope = dataLic.url && dataLicKey !== "restricted"
    ? `This license applies to all the files in this :
- \`01_Raw_Data/\`
- \`02_Processed_Data/\`
- \`04_Results/\`

`
    : "";

  return `# LICENSE — ${p}

Copyright © ${year} ${pi}, ${instName}

---

## Research Data

**Licence :** ${dataLic.name}
${dataLic.url ? `**URL :** ${dataLic.url}` : ""}

${dataLic.summary}

${dataScope}
---

## Source code and scripts

${codeSection}
`;
}
// ── Plain license file (official text only) ─────────────────────────────────────
export function buildLicensePlain(state) {
  // Returns the official license text for the chosen code license
  // For CC-BY-2.0, the official text is at the URL (not reproduced here)
  if (state.codeLicense === "CC-BY-2.0" || state.codeLicense === "none") return null;
  const CODE_PLAIN = {
    "MIT": `MIT License

Copyright (c) ${new Date().getFullYear()} ${copyrightHolder(state)}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
    "Apache-2.0": `Apache License, Version 2.0

Copyright ${new Date().getFullYear()} ${copyrightHolder(state)}

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.`,
    "GPL-3.0": `GNU GENERAL PUBLIC LICENSE, Version 3, 29 June 2007

Copyright (C) ${new Date().getFullYear()} ${copyrightHolder(state)}

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.`,
    "BSD-3-Clause": `BSD 3-Clause License

Copyright (c) ${new Date().getFullYear()} ${copyrightHolder(state)}

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED.`,
  };
  return CODE_PLAIN[state.codeLicense] || null;
}

// ── DMP STARTER (Phase 6 — SNSF template structure) ────────────────────────────
export function buildDmpStarter(state, ctx) {
  const p = state.projectName || "my_project";
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const dataRows = Array.isArray(state.dataDescription) ? state.dataDescription : [];
  const contributors = Array.isArray(state.contributors) ? state.contributors : [];
  const firstContributor = contributors.length > 0 ? `${contributors[0].firstName || ""} ${contributors[0].lastName || ""}`.trim() : "the PI";
  const firstEmail = contributors.length > 0 && contributors[0].email ? contributors[0].email : CONFIG.institution.email;
  const hasSensitive = dataRows.some(r => r.sensitive || r.personal) || state.humanData;
  const hasHumanData = state.humanData || hasSensitive;
  const dataLic = state.dataLicense || "CC-BY-4.0";
  const codeLic = state.codeLicense || "MIT";
  const fill = "To be completed";
  const creator = firstContributor || fill;
  const reused = state.reusedSources || {};

  function licenseFullName(lic) {
    const map = {
      "CC0-1.0": "CC0 1.0 Universal (Public Domain)",
      "CC-BY-4.0": "Creative Commons Attribution 4.0 International",
      "CC-BY-SA-4.0": "Creative Commons Attribution-ShareAlike 4.0 International",
      "CC-BY-ND-4.0": "Creative Commons Attribution-NoDerivatives 4.0 International",
      "CC-BY-NC-4.0": "Creative Commons Attribution-NonCommercial 4.0 International",
      "CC-BY-NC-SA-4.0": "Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International",
      "CC-BY-NC-ND-4.0": "Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International",
      "MIT": "MIT License",
      "Apache-2.0": "Apache License 2.0",
      "GPL-3.0": "GNU General Public License v3.0",
      "BSD-3-Clause": "BSD 3-Clause License",
      "restricted": "Restricted Access (All rights reserved)",
      "none": "Proprietary / Not defined",
    };
    return map[lic] || lic;
  }

  const reusedEntries = Object.entries(reused).filter(([id, r]) => r.sourceLicense);
  const reusedSection = reusedEntries.length > 0 ? `

### 4.5 Reused sources and applicable licenses

The following third-party sources are reused in this project, each under its own license:

| Identifier | Source License | Type |
|---|---|---|
${reusedEntries.map(([id, r]) => `| ${id} | ${licenseFullName(r.sourceLicense)} | ${r.sourceTable === "code" ? "Code" : "Data"} |`).join("\n")}

**Compatibility note:** The licenses of reused sources have been checked against the project's chosen licenses (data: ${licenseFullName(dataLic)}, code: ${licenseFullName(codeLic)}). Any incompatibilities are flagged in the license compatibility section of the generator.

` : "";

  return `# DMP Starter — ${p}

> Generated on ${today()} by ${CONFIG.institution.name} RDM Project Generator  
> Complete sections marked *[To be completed]* and adapt to your project.  
> Adapt these sections to your DMP template (SNSF, Horizon Europe, NIH, ERC, etc.).

---

## 1. Data types and collection

### 1.1 Data description

| Dataset | Type | Format(s) | Volume |
|---|---|---|---|
${dataRows.map((r, i) => `| Dataset ${String.fromCharCode(65+i)} | ${r.typeLabel || r.type || "—"} | ${r.format || "—"} | ${r.volume || "—"} |`).join("\n")}

**Estimated total volume:** ${dataRows.map(r => r.volume).filter(Boolean).join(", ") || fill}

${state.projectDescription ? `**Project description:** ${state.projectDescription}\n` : ""}
${state.keywords ? `**Keywords:** ${state.keywords}\n` : ""}

---

### 1.2 Collection or generation methods

${state.methodology ? `**Methodology:** ${state.methodology}\n\n` : ""}
**File organisation:** The project follows a structured folder hierarchy (see README.md). Raw data is stored in \`01_Raw_Data/\` and is never modified. Processed data is in \`02_Processed_Data/\`.

**Naming convention:** \`${getNamingPattern(state)}\` (see NAMING_CONVENTIONS.md).

**Quality assurance:** *[Describe quality assurance processes: calibration, validation, SOPs...]*

**Software/tools:** *[List software used: name, version, source, license...]*

---

### 1.3 Documentation and associated metadata

The following documentation is included in the project package:
- **README.md** — Project description, methodology, data overview, naming, license
- **NAMING_CONVENTIONS.md** — Complete naming rules and examples
- **Data dictionary** (CSV) — Variables, units, descriptions
- **Checklists** — Data collection, quality, archiving${hasSensitive ? ", ethics" : ""}

**Metadata standards:** *[Specify metadata standard, e.g. Dublin Core, DataCite, discipline-specific]*

---

## 2. Ethics, legal aspects and security

${hasHumanData ? `### 2.1 Ethical aspects

This project involves human data. The following measures apply:
- ${state.humanData ? "Ethics authorization from competent committee (" + CONFIG.institution.ethicsCommittee + " or cantonal commission)" : fill}
- Informed consent procedures in place
- Data anonymization/pseudonymization where possible
- Restricted access to sensitive data

**Contact:** ${CONFIG.institution.ethicsCommittee} — ${CONFIG.institution.ethicsEmail} | DPO — ${CONFIG.institution.dpoEmail}

` : `### 2.1 How will Ethical Issues be Addressed and Handled?

No ethical issues are anticipated in this project.

`}
### 2.2 Data access and security

**Data access:** ${contributors.length ? `The following people have access:\n\n${contributors.map(c => `- ${c.firstName || ""} ${c.lastName || ""} (${c.role || "member"}) — ${c.email || "—"}`).join("\n")}` : "*[List who has access to which data]*"}

${hasSensitive ? `**Security:** Sensitive/personal data requires restricted access. ${CONFIG.institution.storageService} with ${CONFIG.institution.authService} authentication recommended.\n` : `**Security:** Standard ${CONFIG.institution.name} IT security measures apply.\n`}
**Backup:** ${CONFIG.institution.storageService} provides automated daily backups.

---

### 2.3 Copyright and intellectual property

**Data license:** ${dataLic}
**Software license:** ${codeLic}

${state.funder === "SNSF" ? "As recommended by " + CONFIG.institution.name + " and SNSF, data will be shared under CC-BY-4.0 unless restrictions apply." : "Licenses are indicated in LICENSE.md."}

${hasSensitive ? "**Restrictions:** Some data may be subject to privacy or contractual limitations.\n" : ""}
*[Contact ${CONFIG.institution.name} TTO for patent issues: ${CONFIG.institution.ttoEmail}]*

---

## 3. Storage and preservation

### 3.1 Storage and backup during the project

**Primary storage:** ${CONFIG.institution.storageService} — automatic daily backups, access via ${CONFIG.institution.authService}.
**Estimated storage:** ${dataRows.map(r => r.volume).filter(Boolean).join(", ") || fill}
**Backup frequency:** Daily (automated)

*[Describe additional storage: laptops, external drives, cloud services...]*

---

### 3.2 Long-term preservation plan

**Preservation platform:** [${CONFIG.preservationRepository.name}](${CONFIG.preservationRepository.url})
**Selection criteria:** Data underlying publications will be preserved.
**Preparation:** Convert to open formats, clean, document.
**Retention:** Minimum 10 years, or as required by your funder.
**Start:** End of project or at publication.

---

## 4. Sharing and reuse

### 4.1 Sharing modalities

**Repository:** [Zenodo](https://zenodo.org) — DOI, standardised metadata, FAIR-aligned.
**License:** ${dataLic}
**Timing:** At publication or project end.

---

### 4.2 Possible limitations (sensitive data)

${hasSensitive ? `**Yes.** Sensitive/personal data will be anonymised before sharing, or access restricted if anonymisation is not possible. Contact ${CONFIG.institution.email} for support.` : "No limitations anticipated. Data will be shared as openly as possible."}

---

### 4.3 FAIR compliance of the chosen repository

**Findable:** Zenodo assigns DOIs, supports rich metadata and standardised keywords. Dataset title, description, and authors are documented in English.

**Accessible:** The data will be published under the **${licenseFullName(dataLic)}** license${dataLic.startsWith("CC") ? ", which allows open access and reuse with attribution" : ""}. ${codeLic !== "none" ? `The code is provided under **${licenseFullName(codeLic)}**.` : "The code license is to be determined."} Metadata will be available immediately even if an embargo is needed.

**Interoperable:** Data is formatted in open, standardised formats (CSV, JSON, TIFF, etc.) as documented in the naming conventions. Metadata follows the DataCite schema via Zenodo.

**Reusable:** Clear licensing (${dataLic} for data, ${codeLic} for code), detailed provenance in README.md, and a completed data dictionary ensure reusability by others.

[YES] — Zenodo, DOI, rich metadata, license selection, preservation plan.
[NO] — *[Explain why if not]*

### 4.4 Non-profit organisation

[YES] — Zenodo is operated by CERN, a non-profit organisation.
[NO] — *[Explain why if not]*${reusedSection}
---

> Generated by ${CONFIG.institution.name} RDM Project Generator. Review and adapt to your project needs.  
> Support: ${CONFIG.institution.email} | ${CONFIG.institution.website}
`;
}

// ── Summary for result screen (moved from app.js) ──────────────────────────────
export function buildSummary(ctx) {
  if (!ctx) ctx = evaluateState(STATE);

  const dataCount = Array.isArray(STATE.dataDescription) ? STATE.dataDescription.filter(r => r.type || r.identifier).length : 0;
  const codeCount = Array.isArray(STATE.codeDescription) ? STATE.codeDescription.filter(r => r.identifier).length : 0;
  const hasSensitive = Array.isArray(STATE.dataDescription) && STATE.dataDescription.some(d => d.sensitive || d.personal);

  return {
    project: STATE.projectName || "—",
    unit: STATE.unit || "—",
    funder: ctx.funderMeta.label,
    hasSensitive,
    dataCount,
    codeCount,
    dataLicense: STATE.dataLicense || "CC-BY-4.0",
    codeLicense: STATE.codeLicense || "MIT",
    funderRequirements: ctx.funderMeta.requirements,
    resourceCount: ctx.activeResources.length,
    resources: ctx.activeResources.map(r => r.label),
  };
}
