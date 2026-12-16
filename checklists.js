// checklists.js — RDM checklist templates
// Extrait de templates.js pour permettre la personnalisation par les forks.

import CONFIG from "./config.js";

const projectName = state => state.projectName || "my_project";
const funderLabel = ctx => ctx?.funderMeta?.label || "Other";

// ── CHECKLIST COLLECTION ────────────────────────────────────────────
export function buildChecklistCollection(state, ctx) {
  return `# Checklist — Data Collection
## Project: ${projectName(state)} | Funder: ${funderLabel(ctx)}

### Before collection
- [ ] DMP drafted or updated (EPFL template: go.epfl.ch/rdm-fastguide11)
- [ ] Approved protocol in \`00_Admin/protocols/\`
- [ ] Informed consent obtained (if human subjects)
- [ ] EPFL HREC ethical approval confirmed — reference number noted [10]
- [ ] If personal/sensitive data: DPIA completed, VPSI/DSPS consulted [8]
- [ ] Instruments/equipment calibrated and certification documented
- [ ] Folder structure created (see EPFL starter template: go.epfl.ch/rdm-fastguide01)
- [ ] Naming convention defined & communicated to all team members (ISO 8601 dates, no spaces, ≤32 chars)
- [ ] Storage solution selected: EPFL NAS / MyNAS / RCP-NAS / SWITCHdrive [1]
- [ ] Automatic backup configured (Atempo Lina or equivalent), tested, and verified
- [ ] Data dictionary prepared with all variables listed
- [ ] Collection sheet / CRF prepared (if applicable)
- [ ] ELN / LIMS set up if applicable (eln.epfl.ch, SLIMS, openBIS)

### During Collection
- [ ] Log completed for each session (date, operator, conditions, anomalies)
- [ ] Participant/sample IDs verified before entry
- [ ] Files named according to convention **immediately** upon creation
- [ ] Immediate saving to \`01_Raw_Data/<data_folder>/\`
- [ ] Visual quality control performed in real time (if possible)
- [ ] Anomalies and incidents documented in the log / ELN

### After Collection
- [ ] File integrity verified — MD5/SHA-256 checksums calculated and saved
- [ ] Metadata completed in the data dictionary
- [ ] Raw data **protected as read-only** (\`chmod 444\` or equivalent)
- [ ] Secondary backup confirmed and validated
- [ ] Entry created in the datasets registry (\`00_Admin/\`)
- [ ] Notification to the PI if large/critical data is collected
`;
}

// ── CHECKLIST QUALITY ──────────────────────────────────────────────
export function buildChecklistQuality(state) {
  return `# Checklist — Data Quality Control
## Project: ${projectName(state)}

### Structural Check
- [ ] Column names consistent with the data dictionary
- [ ] No duplicates verified
- [ ] Missing values coded according to convention (-999 / NA / empty)
- [ ] Correct data types (dates in ISO 8601, numbers without spaces)
- [ ] Text file encoding verified (UTF-8)
- [ ] No unexpected special characters in the values

### Value Check
- [ ] Value ranges checked (min/max according to protocol)
- [ ] Outliers identified and documented (quality_flag)
- [ ] Temporal consistency verified (dates within the correct range)
- [ ] Condition codes correct according to the protocol
- [ ] Inter-variable consistency verified (e.g., end_date > start_date)

### Completeness Check
- [ ] Number of subjects/observations compliant with protocol
- [ ] All required variables completed
- [ ] Acceptable rate of missing values (< X% according to protocol)

### Documentation
- [ ] QC script uploaded to \`03_Analysis/statistical/\`
- [ ] QC report generated and archived in \`04_Results/reports/\`
- [ ] Decisions on documented outliers
- [ ] README updated with data cleaning steps & transformations applied [18]
- [ ] If personal data involved: anonymization/pseudonymization verified before any sharing [8]
`;
}

// ── CHECKLIST ARCHIVING ─────────────────────────────────────────────
export function buildChecklistArchiving(state, ctx) {
  return `# Checklist — Data Archiving
## Project: ${projectName(state)} | Funder: ${funderLabel(ctx)}

### Final Dataset Preparation
- [ ] Selection of data to archive (documented criteria)
- [ ] Conversion to long-term open formats: CSV, TIFF, PDF/A, XML, NetCDF [4]
- [ ] Final README written (description, structure, methods, licenses) — template: go.epfl.ch/rdm-readme
- [ ] Finalized and verified data dictionary
- [ ] Complete metadata in English (title, authors, keywords, abstract)
- [ ] DOIs of associated publications available
- [ ] Personal/sensitive data anonymized (irreversible) [8]

### Deposit
- [ ] Selected repository:  Zenodo / disciplinary repository
- [ ] Account created and verified on the deposit platform
- [ ] Embargo configured if necessary (duration: ${ctx?.funderMeta?.dmpTemplate === "snsf" ? "max 12 months" : "12 months recommended"})
- [ ] License specified: ${state.dataLicense || "CC BY 4.0"}
- [ ] DOI reserved (if the platform allows it)
- [ ] Submission completed and confirmed by email

### Post-submission
- [ ] Active DOI verified
- [ ] DOI link added to the project README
- [ ] DOI mentioned in the article (Data Availability Statement section)
- [ ] Notification sent to ${CONFIG.institution.email}
- [ ] Funder requirements verified:
${(ctx?.funderMeta?.requirements || []).map(r => `  - [ ] ${r}`).join("\n")}
`;
}

// ── CHECKLIST PUBLICATION (Zenodo EPFL Community) ───────────────────
export function buildChecklistPublication(state, ctx) {
  return `# Checklist — Data & Code Publication (Zenodo EPFL Community)
## Project: ${projectName(state)} | Funder: ${funderLabel(ctx)}

### Pre-deposit — Preparation
- [ ] Dataset/code is the **final product** (cold data, not active research)
- [ ] All temporary files, empty folders, superfluous versions removed
- [ ] Files in open formats; proprietary formats accompanied by open-format versions
- [ ] Personal & sensitive data anonymized (R5 — MUST for acceptance)
- [ ] License chosen: CC-BY-4.0 / CC0 (data), MIT / BSD / GPL (code)
- [ ] README in root directory with: authors, methods, file organization, formats, access info
- [ ] Data dictionary / codebook included if tabular data
- [ ] Funder acknowledgement identified
- [ ] Related publication DOIs collected

### Deposit on Zenodo
- [ ] Deposit initiated via: https://zenodo.org/deposit/new?c=epfl (pre-selects EPFL Community)
- [ ] Curation policy available here: https://zenodo.org/communities/epfl/curation-policy. All **M** points should be fulfilled for acceptance in the community
- [ ] **M1:** At least one author is affiliated with EPFL at the time of the submission or creation of the submitted work.
- [ ] **M2:** Contact information for at least one EPFL author is provided, preferably through an ORCID identifier.
- [ ] **M3:** The content of the submitted work must be accessible for review, i.e. Open Access, or Restricted after an access request has been granted to the reviewers. Embargoed works will be reviewed after the embargo expires.
- [ ] **M4:** The Description of the submitted work is sufficiently detailed. Mere references to external articles or to other external resources are not sufficient descriptions.
- [ ] **M5:** The submitted work includes a clearly identifiable README file, typically in the root directory. This is not required for works consisting in one single document (ex. publication, poster, or presentation).
- [ ] **M6:** The main DOI has been assigned by Zenodo. Entering an existing DOI as the main identifier is allowed only if the submitted work is an exact copy of a digital object that has already received its DOI on another platform. For example, supplementary data to a journal article should NOT re-use the journal article DOI.
- [ ] **R1:** All authors are identified by their ORCID.
- [ ] **R2:** The main title is human-readable on the same level as conventional publications: filenames or coded expressions are deprecated.
- [ ] **R3:** If existing, references to related publications (e.g., article, source code, other datasets, etc.) are specified in the "Related works" field. If available, references are designated by their respective DOIs.
- [ ] **R4:** If related grants require an acknowledgement, they are listed using “Funding/Grants” fields.
- [ ] **R5:** Any personal and sensitive data has been anonymized.
- [ ] **N1:** The submitted work has been cleaned up (e.g., there are no temporary files, no unnecessary empty files or folders, no superfluous file versions, etc.).
- [ ] **N2:** Permissive licenses are preferred. CC0, CC-BY-4.0, CC-BY-SA-4.0 for data and MIT, BSD, GPL for code are suggested.
- [ ] **N3:** The README file contains detailed information about the work creation (authors, time, place, methodologies…), content (file organization and naming, formats, relevant standards…), sharing and access, etc.
- [ ] **N4:** If the submission is related to a PhD thesis, the supervisor is specified.
- [ ] **N5:** Files are available in open formats. If proprietary formats are present, the work also includes versions of the files converted to open formats, with the least possible loss of information.
- [ ] **N6:** Where applicable, sources from which the work is derived are specified in the “References” field.
- [ ] **N7:** Keywords are entered as separated fields in the “Keywords and subjects” field.
- [ ] EPFL Community selected in "Communities" field

### Cross-linking & visibility
- [ ] Dataset DOI cited in the article (Data Availability Statement)
- [ ] Article DOI referenced in the dataset "Related works"
- [ ] Dataset visible on: zenodo.org/communities/epfl
- [ ] Dataset visible on: Infoscience (search by title/DOI)
- [ ] Data Availability Statement in article includes: location, access conditions, license, ethical info

### Code-specific (if applicable)
- [ ] Code versioned (Git) before publication
- [ ] README with: install instructions, dependencies, usage examples
- [ ] Software license specified (MIT, BSD, GPL — not CC)
- [ ] DOI generated for the code release (Zenodo or GitHub↔Zenodo integration)
`;
}

// ── CHECKLIST ETHICS ────────────────────────────────────────────────
export function buildChecklistEthics(state) {
  return `# Checklist — Ethics and conformity
## Project: ${projectName(state)}

### Initial Assessment
- [ ] Nature of personal/sensitive data identified
- [ ] Legal basis for processing determined (GDPR Art. 6 / LPD)
- [ ] DPO consulted if necessary (${CONFIG.institution.dpoEmail})
- [ ] Competent ethics committee identified (${CONFIG.institution.ethicsCommittee} / other)

### Ethical Approval
- [ ] Protocol submitted to the ethics committee
- [ ] Approval received — reference number: [_____________]
- [ ] Conditions of approval documented and met

### Informed Consent
- [ ] Consent form drafted and validated
- [ ] Form approved by the ethics committee
- [ ] Documented consent collection procedure
- [ ] Signed forms archived in \`Sensitive_Data/consent_forms/\`
- [ ] Consent withdrawal procedure implemented

### Anonymization / Pseudonymization
- [ ] Documented anonymization protocol
- [ ] Personally identifiable data replaced with pseudonymized codes
- [ ] Secure lookup table (restricted access, encrypted)
- [ ] K-anonymity evaluated (k ≥ 5 recommended)
- [ ] Re-identification test performed
- [ ] Anonymized data transferred to \`02_Processed_Data/\`

### Security
- [ ] Data-at-rest encryption configured
- [ ] Role-based access control implemented
- [ ] Access logging enabled for sensitive data
- [ ] Data security training completed by the team
- [ ] Security incident response plan available
`;
}
