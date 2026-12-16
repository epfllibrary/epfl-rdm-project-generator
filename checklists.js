// checklists.js — RDM checklist templates
// Extrait de templates.js pour permettre la personnalisation par les forks.

import CONFIG from "./config.js";

// ── CHECKLIST COLLECTION ────────────────────────────────────────────
export function buildChecklistCollection(state) {
  const p = state.projectName || "my_project";
  return `# Checklist — Data collection
## Project: ${p}

### Before collection
- [ ] Approved protocol in \`00_Admin/protocols/\`
- [ ] Informed consent obtained (if human subjects)
- [ ] Ethical approval confirmed with reference number noted
- [ ] Instruments/equipment calibrated and certification documented
- [ ] Folder structure created and naming verified by the team
- [ ] Automatic backup configured, tested, and verified
- [ ] Naming convention communicated to all team members
- [ ] Data dictionary prepared with all variables listed
- [ ] Collection sheet / CRF prepared (if applicable)

### During Collection
- [ ] Log completed for each session (date, operator, conditions, anomalies)
- [ ] Participant/sample IDs verified before entry
- [ ] Files named according to convention **immediately** upon creation
- [ ] Immediate saving to \`01_Raw_Data/<data_folder>/\`
- [ ] Visual quality control performed in real time (if possible)
- [ ] Anomalies and incidents documented in the log

### After Collection
- [ ] File integrity verified — MD5/SHA-256 checksums calculated and saved
- [ ] Metadata completed in the data dictionary
- [ ] Raw data **protected as read-only** (\`chmod 444\` or equivalent)
- [ ] Secondary backup confirmed and validated
- [ ] Entry created in the datasets registry (see \`00_Admin/\`)
- [ ] Notification to the PI if large/critical data is collected
`;
}

// ── CHECKLIST QUALITY ──────────────────────────────────────────────
export function buildChecklistQuality(state) {
  return `# Checklist — Data quality control
## Project: ${state.projectName || "my_projet"}

### Structural Check
- [ ] Column names consistent with the data dictionary
- [ ] No duplicates verified
- [ ] Missing values ​​coded according to convention (-999 / NA / empty)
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
- [ ] Number of Subjects/observations compliant with protocol
- [ ] All required variables completed
- [ ] Acceptable rate of missing values ​​(< X% according to protocol)

### Documentation
- [ ] QC script uploaded to \`03_Analysis/statistical/\`
- [ ] QC report generated and archived in \`04_Results/reports/\`
- [ ] Decisions on documented outliers
`;
}

// ── CHECKLIST ARCHIVING ─────────────────────────────────────────────
export function buildChecklistArchiving(state, ctx) {
  return `# Checklist — Data archiving
## Project: ${state.projectName || "my_project"} | Funder: ${ctx.funderMeta.label}

### Final Dataset Preparation
- [ ] Selection of data to archive (documented criteria)
- [ ] Conversion to long-term formats: CSV, TIFF, PDF/A, XML
- [ ] Final README written (description, structure, methods, licenses)
- [ ] Finalized and verified data dictionary
- [ ] Complete metadata in English (title, authors, keywords, abstract)
- [ ] DOIs of associated publications available

### Deposit
- [ ] Selected repository:  Zenodo / disciplinary repository
- [ ] Account created and verified on the deposit platform
- [ ] Embargo configured if necessary (duration: ${ctx.funderMeta.dmpTemplate === "snsf" ? "max 12 months" : "12 months recommended"})
- [ ] License specified: ${state.dataLicense || "CC BY 4.0"}
- [ ] DOI reserved (if the platform allows it)
- [ ] Submission completed and confirmed by email

### Post-submission
- [ ] Active DOI verified
- [ ] DOI link added to the project README
- [ ] DOI mentioned in the article (Data Availability Statement section)
- [ ] Notification sent to ${CONFIG.institution.email}
- [ ] Funder requirements verified:
${ctx.funderMeta.requirements.map(r => `  - [ ] ${r}`).join("\n")}
`;
}

// ── CHECKLIST ETHICS ────────────────────────────────────────────────
export function buildChecklistEthics(state) {
  return `# Checklist — Ethics and conformity
## Project: ${state.projectName || "my_project"}

### Initial Assessment
- [ ] Nature of personal/sensitive data identified
- [ ] Legal basis for processing determined (GDPR Art. 6 / LPD)
- [ ] ${CONFIG.institution.name} DPO consulted if necessary (dpo@${CONFIG.institution.email.split('@')[1] || "epfl.ch"})
- [ ] Competent ethics committee identified (CER-VD / CCER / other)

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
