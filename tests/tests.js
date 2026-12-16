// tests/tests.js — Unit tests for EPFL RDM Project Generator
// Run: node tests/tests.js
//
// NB: i18n.js reads localStorage at module level, so we mock it
// before the dynamic import. All other modules are imported statically.

// ── Mock localStorage for Node.js (needed by i18n.js) ──────────────────────────
if (typeof globalThis.localStorage === "undefined") {
  const _store = {};
  globalThis.localStorage = {
    getItem: (k) => _store[k] ?? null,
    setItem: (k, v) => { _store[k] = String(v); },
    removeItem: (k) => { delete _store[k]; },
    clear: () => { Object.keys(_store).forEach((k) => delete _store[k]); },
  };
}

// ── Static imports (no browser deps) ──────────────────────────────────────────
import { RULES, evaluateState } from "../rules.js";
import { STATE, getDefaultFolders } from "../app.js";
import { serializeState } from "../state.js";
import * as T from "../templates.js";
import {
  makeDirEntry,
  makeFileEntry,
  buildZipBuffer,
} from "../zipgen.js";

// ── Dynamic import for i18n (depends on localStorage mock) ────────────────────
const { t, setLang, getLang } = await import("../i18n.js");
const { stateFromConfigFile, saveSession, loadSession, clearSession } = await import("../form.js");

// ── Test harness ──────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;
let total = 0;

function assert(condition, name) {
  total++;
  if (condition) {
    passed++;
    console.log(`  \u2705 ${name}`);
  } else {
    failed++;
    console.error(`  \u274c ${name}`);
  }
}

function assertEqual(actual, expected, name) {
  total++;
  if (actual === expected) {
    passed++;
    console.log(`  \u2705 ${name}`);
  } else {
    failed++;
    console.error(
      `  \u274c ${name} \u2014 expected "${expected}", got "${String(actual).substring(0, 200)}"`,
    );
  }
}

function assertIncludes(str, substr, name) {
  total++;
  if (str.includes(substr)) {
    passed++;
    console.log(`  \u2705 ${name}`);
  } else {
    failed++;
    console.error(
      `  \u274c ${name} \u2014 expected "${substr}" in "${str.substring(0, 120)}..."`,
    );
  }
}

// ── 1. rules.js — evaluateState ────────────────────────────────────────────────
console.log("\n\u{1F4E6} rules.js — evaluateState");

const emptyConfig = {
  funder: null,
  dataDescription: [],
  humanData: false,
  multisite: false,
  multiTeam: false,
};

// Test 1: config minimale (vide)
(function testEmptyConfig() {
  const ctx = evaluateState(emptyConfig);

  // activeFolders should be empty
  assert(ctx.activeFolders.length === 0, "empty: activeFolders is empty");

  // dataFolders defaults to ["tabular"]
  assert(ctx.dataFolders.length === 1, "empty: dataFolders has 1 entry");
  assert(ctx.dataFolders[0].key === "tabular", "empty: dataFolders[0].key === tabular");
  assertEqual(
    ctx.dataFolders[0].label,
    "Tabular / CSV",
    "empty: dataFolders[0].label === Tabular / CSV",
  );

  // funderMeta should be Other when funder is null
  assertEqual(
    ctx.funderMeta.label,
    "Other / Internal",
    "empty: funderMeta.label === Other / Internal",
  );

  // Fast Guides and DPA Template are active (condition: projectName !== "" — undefined !== "" → true)
  assert(
    ctx.activeResources.some((r) => r.file === "Fast_Guides_EPFL.pdf"),
    "empty: Fast_Guides_EPFL.pdf resource is active",
  );
  assert(
    ctx.activeResources.some((r) => r.file === "DPA_Template.docx"),
    "empty: DPA_Template.docx resource is active",
  );
})();

// Test 2: multi-site activé
(function testMultisite() {
  const state = { ...emptyConfig, multisite: true };
  const ctx = evaluateState(state);

  assert(
    ctx.activeFolders.some((f) => f.id === "multisite"),
    "multisite: activeFolders contains 'multisite'",
  );
  assert(
    ctx.activeFolders.some((f) => f.id === "external_collab"),
    "multisite: activeFolders contains 'external_collab'",
  );
  // multisite folder has subfolders
  const msFolder = ctx.activeFolders.find((f) => f.id === "multisite");
  assert(
    msFolder.folders.includes("Multi_Site/site_A"),
    "multisite: contains Multi_Site/site_A subfolder",
  );

  // Check dmpSections
  assert(
    RULES.dmpSections.multisite(state) === true,
    "multisite: dmpSections.multisite === true",
  );
})();

// Test 3: données humaines
(function testHumanData() {
  const state = { ...emptyConfig, humanData: true };
  const ctx = evaluateState(state);

  assert(
    ctx.activeFolders.some((f) => f.id === "clinical"),
    "humanData: activeFolders contains 'clinical'",
  );
  const clinicalFolder = ctx.activeFolders.find((f) => f.id === "clinical");
  assertEqual(
    clinicalFolder.label,
    "Données cliniques",
    "humanData: clinical folder label is 'Données cliniques'",
  );

  // dmpSections.ethics should be true
  assert(
    RULES.dmpSections.ethics(state) === true,
    "humanData: dmpSections.ethics === true",
  );
})();

// Test 4: multi-team
(function testMultiTeam() {
  const state = { ...emptyConfig, multiTeam: true };
  const ctx = evaluateState(state);

  assert(
    ctx.activeResources.some((r) => r.file === "RDM_Strategy_EPFL.docx"),
    "multiTeam: RDM_Strategy_EPFL.docx resource is active",
  );
  assert(
    ctx.activeFolders.some((f) => f.id === "external_collab"),
    "multiTeam: activeFolders contains 'external_collab'",
  );
})();

// Test 5: data types via dataDescription
(function testDataTypes() {
  const state = {
    ...emptyConfig,
    dataDescription: [
      { type: "Tabulaire / CSV", identifier: "tabular_data" },
      { type: "Images / Microscopie", identifier: "microscopy" },
    ],
  };
  const ctx = evaluateState(state);

  assert(ctx.dataFolders.length === 2, "dataTypes: dataFolders has 2 entries");
  assert(
    ctx.dataFolders.some((d) => d.key === "tabular"),
    "dataTypes: contains tabular",
  );
  assert(
    ctx.dataFolders.some((d) => d.key === "images"),
    "dataTypes: contains images",
  );
})();

// Test 6: dataDescription (nouveau format tableau)
(function testDataDescription() {
  const state = {
    ...emptyConfig,
    dataDescription: [
      { type: "Tabulaire / CSV", format: "CSV", volume: "500 GB" },
    ],
  };
  const ctx = evaluateState(state);

  assert(ctx.dataFolders.length === 1, "dataDesc: dataFolders has 1 entry");
  assert(
    ctx.dataFolders[0].key === "tabular",
    "dataDesc: dataFolders[0].key === tabular (mapped from label)",
  );
  assertEqual(
    ctx.dataFolders[0].raw,
    "tabular_csv",
    "dataDesc: dataFolders[0].raw === tabular_csv",
  );
})();

// Test 6b: two rows of the same type must not duplicate data folders
(function testDuplicateDataTypes() {
  const state = {
    ...emptyConfig,
    dataDescription: [
      { type: "Tabulaire / CSV", identifier: "a" },
      { type: "Tabulaire / CSV", identifier: "b" },
    ],
  };
  const ctx = evaluateState(state);
  assert(ctx.dataFolders.length === 1, "dataTypes: duplicate types produce a single folder");
})();

// Test 6c: internal keys and legacy/English labels resolve identically
(function testDataTypeKeys() {
  const row = (type) => evaluateState({ ...emptyConfig, dataDescription: [{ type }] }).dataFolders[0].key;
  assertEqual(row("images"), "images", "dataTypes: internal key accepted");
  assertEqual(row("Images / Microscopie"), "images", "dataTypes: legacy French label accepted");
  assertEqual(row("Images / Microscopy"), "images", "dataTypes: English label accepted");
})();

// Test 7: dataDescription with sensitive/personal
(function testSensitiveDataDesc() {
  const state = {
    ...emptyConfig,
    dataDescription: [
      { type: "Images / Microscopie", sensitive: true, personal: false },
    ],
  };
  const ctx = evaluateState(state);

  assert(
    ctx.activeFolders.some((f) => f.id === "sensitive_data"),
    "sensitiveDataDesc: activeFolders contains 'sensitive_data'",
  );
  // data folders should include "images"
  assert(
    ctx.dataFolders.some((d) => d.key === "images"),
    "sensitiveDataDesc: dataFolders contains images",
  );

  // dmpSections.ethics/.security now check dataDescription array (consistency fix)
  assert(
    RULES.dmpSections.ethics(state) === true,
    "sensitiveDataDesc: dmpSections.ethics === true (via dataDescription)",
  );
  assert(
    RULES.dmpSections.security(state) === true,
    "sensitiveDataDesc: dmpSections.security === true (via dataDescription)",
  );
})();

// Test 8: SNSF funder
(function testSnsf() {
  const state = { ...emptyConfig, funder: "SNSF" };
  const ctx = evaluateState(state);

  assertEqual(
    ctx.funderMeta.label,
    "SNSF / FNS",
    "SNSF: funderMeta.label === SNSF / FNS",
  );
  assert(
    ctx.funderMeta.requirements.length > 0,
    "SNSF: requirements not empty",
  );
  assertEqual(
    ctx.funderMeta.dmpTemplate,
    "snsf",
    "SNSF: dmpTemplate === snsf",
  );
  assert(
    ctx.funderMeta.requirements.some((r) => r.includes("DMP")),
    "SNSF: requirements mention DMP",
  );
  // All resources are active when projectName is defined (config.js flat list)
  assert(
    ctx.activeResources.some((r) => r.file === "DMP_SNSF.odt"),
    "SNSF: DMP_SNSF.odt resource active",
  );
  assert(
    ctx.activeResources.some((r) => r.file === "DMP_SNSF_EPFL_Help.pdf"),
    "SNSF: DMP_SNSF_EPFL_Help.pdf resource active",
  );
})();

// Test 8b: resources are filtered by funder and options
(function testResourceFiltering() {
  const snsf = evaluateState({ ...emptyConfig, projectName: "p", funder: "SNSF" });
  assert(snsf.activeResources.some((r) => r.file === "DMP_SNSF.odt"), "resources: SNSF template included for SNSF");
  assert(!snsf.activeResources.some((r) => r.file === "DMP_NIH_DMS.docx"), "resources: NIH template excluded for SNSF");
  assert(snsf.activeResources.some((r) => r.file === "Fast_Guides_EPFL.pdf"), "resources: generic guide always included");

  const team = evaluateState({ ...emptyConfig, projectName: "p", multiTeam: true });
  assert(team.activeResources.some((r) => r.file === "RDM_Strategy_EPFL.docx"), "resources: strategy included when multiTeam");
  const noTeam = evaluateState({ ...emptyConfig, projectName: "p" });
  assert(!noTeam.activeResources.some((r) => r.file === "RDM_Strategy_EPFL.docx"), "resources: strategy excluded without multiTeam");
})();

// Test 9: HorizonEU funder
(function testHorizonEU() {
  const state = { ...emptyConfig, funder: "HorizonEU" };
  const ctx = evaluateState(state);

  assertEqual(
    ctx.funderMeta.label,
    "Horizon Europe",
    "HorizonEU: funderMeta.label === Horizon Europe",
  );
  assertEqual(
    ctx.funderMeta.dmpTemplate,
    "horizon",
    "HorizonEU: dmpTemplate === horizon",
  );
  assert(
    ctx.funderMeta.requirements.length > 0,
    "HorizonEU: requirements not empty",
  );
  assert(
    ctx.activeResources.some((r) => r.file === "DMP_H2020.pdf"),
    "HorizonEU: DMP_H2020.pdf resource active",
  );
})();

// Test 10: NIH funder with massive data types
(function testNih() {
  const state = {
    ...emptyConfig,
    funder: "NIH",
    dataDescription: [
      { type: "Données massives (> 1 TB)", identifier: "large_data" },
    ],
  };
  const ctx = evaluateState(state);

  assertEqual(ctx.funderMeta.label, "NIH", "NIH: funderMeta.label === NIH");
  assertEqual(
    ctx.funderMeta.dmpTemplate,
    "nih",
    "NIH: dmpTemplate === nih",
  );
  // HPC folder should be active (massive data types)
  assert(
    ctx.activeFolders.some((f) => f.id === "hpc"),
    "NIH+large: activeFolders contains 'hpc'",
  );
  // dataFolders should include "large"
  assert(
    ctx.dataFolders.some((d) => d.key === "large"),
    "NIH+large: dataFolders contains large",
  );
  // NIH resource active
  assert(
    ctx.activeResources.some((r) => r.file === "DMP_NIH_DMS.docx"),
    "NIH: DMP_NIH_DMS.docx resource active",
  );
})();

// ── 2. templates.js — Content generation ───────────────────────────────────────
console.log("\n\u{1F4E6} templates.js");

const testState = {
  projectName: "test_project",
  unit: "LSMS",
  funder: "SNSF",
  codeDescription: [
    { type: "Script", language: "Python 3", identifier: "src_analysis" },
  ],
  dataLicense: "CC-BY-4.0",
  codeLicense: "MIT",
  projectDescription: "A test project",
  methodology: "We test things",
  keywords: "test, demo",
  dataDescription: [
    { type: "Tabulaire / CSV", identifier: "tabular_data" },
    { type: "Images / Microscopie", identifier: "microscopy" },
  ],
  namingPattern: "rdm",
  contributors: [
    { firstName: "Jane", lastName: "Doe", role: "Project leader" },
  ],
};
const testCtx = evaluateState(testState);

// Test 11: buildReadme generates without error
(function testBuildReadme() {
  const readme = T.buildReadme(testState, testCtx);
  assert(typeof readme === "string", "readme: returns a string");
  assert(readme.length > 50, "readme: string has substantial length");
  assertIncludes(readme, "test_project", "readme: contains project name");
  assertIncludes(readme, "Jane Doe", "readme: contains creator");
  assertIncludes(readme, "LSMS", "readme: contains unit");
  assertIncludes(readme, "SNSF / FNS", "readme: contains funder label");
})();

// Test 11b: README markdown tables are well formed
(function testReadmeTables() {
  const readme = T.buildReadme(testState, testCtx);
  const lines = readme.split("\n");
  const header = lines.findIndex((l) => l.startsWith("| Type | Format | Volume"));
  assert(header !== -1, "readme: data table header present");
  const columns = (l) => l.split("|").length;
  assertEqual(
    columns(lines[header]),
    columns(lines[header + 1]),
    "readme: data table header and separator have the same column count",
  );
  assertIncludes(readme, "**Naming convention:**", "readme: naming convention rendered as text");
  assertIncludes(readme, "**License:**", "readme: license rendered as text");
})();

// Test 11c: naming examples never contain unresolved placeholders
(function testNamingPlaceholders() {
  const examples = T.generateNamingExamples(testState);
  Object.entries(examples).forEach(([key, value]) => {
    assert(!value.includes("{"), `naming: ${key} example has no unresolved placeholder`);
  });
})();

// Test 12: buildNamingConventions generates
(function testBuildNamingConventions() {
  const naming = T.buildNamingConventions(testState, testCtx);
  assert(typeof naming === "string", "naming: returns a string");
  assertIncludes(naming, "General pattern", "naming: contains 'General pattern'");
  assertIncludes(
    naming,
    "test_project",
    "naming: contains project name",
  );
})();

// Test 13: buildDmpStarter generates
(function testBuildDmpStarter() {
  const dmp = T.buildDmpStarter(testState, testCtx);
  assert(typeof dmp === "string", "dmp: returns a string");
  assertIncludes(dmp, "DMP Starter", "dmp: contains 'DMP Starter'");
  assertIncludes(dmp, "test_project", "dmp: contains project name");
})();

// Test 14: buildLicense generates
(function testBuildLicense() {
  const license = T.buildLicense(testState);
  assert(typeof license === "string", "license: returns a string");
  assertIncludes(license, "LICENSE", "license: contains 'LICENSE'");
  assertIncludes(
    license,
    "Creative Commons Attribution 4.0",
    "license: contains CC-BY-4.0 name",
  );
  assertIncludes(license, "MIT License", "license: contains MIT License");
})();

// Test 14b: license variants never crash or silently claim another license
(function testLicenseVariants() {
  const cc2 = T.buildLicense({ ...testState, dataLicense: "CC-BY-2.0" });
  assertIncludes(cc2, "CC BY 2.0", "license: CC-BY-2.0 is rendered as CC BY 2.0");
  const odbl = T.buildLicense({ ...testState, dataLicense: "ODbL-1.0" });
  assertIncludes(odbl, "Open Database License", "license: ODbL is rendered");
  const fallback = T.buildLicense({ projectName: "p", codeLicense: "MIT", codeDescription: [], dataDescription: [] });
  assert(typeof fallback === "string", "license: missing dataLicense does not crash");
})();

// Test 15: buildNamingConventions with custom naming pattern
(function testCustomNamingPattern() {
  const customState = { ...testState, namingPattern: "date_first" };
  const customCtx = evaluateState(customState);
  const naming2 = T.buildNamingConventions(customState, customCtx);
  assertIncludes(
    naming2,
    "{date}",
    "naming date_first: pattern includes {date}",
  );
  assertIncludes(
    naming2,
    "{date}_{project}",
    "naming date_first: pattern starts with {date}_{project}",
  );
  // The "separated by underscores" text should appear
  assertIncludes(
    naming2,
    "underscores",
    "naming date_first: mentions underscores separator",
  );
})();

// Test 16: buildReadme with sensitive data
(function testReadmeSensitive() {
  const sensState = {
    ...testState,
    dataDescription: [{ type: "Images", format: "TIFF", sensitive: true }],
  };
  const sensCtx = evaluateState(sensState);
  const readme2 = T.buildReadme(sensState, sensCtx);
  assertIncludes(
    readme2,
    "Images",
    "readme sensitive: data table includes 'Images' type",
  );
  assertIncludes(
    readme2,
    "TIFF",
    "readme sensitive: data table includes 'TIFF' format",
  );
  // The sensitive_data folder is active in ctx
  assert(
    sensCtx.activeFolders.some((f) => f.id === "sensitive_data"),
    "readme sensitive: ctx has sensitive_data active folder",
  );
})();

// Test 16b: buildChecklistEthics (sensitive data checklist)
(function testBuildChecklistEthics() {
  const ethics = T.buildChecklistEthics(testState);
  assert(typeof ethics === "string", "ethics checklist: returns a string");
  assertIncludes(
    ethics,
    "Ethics and conformity",
    "ethics checklist: contains title",
  );
  assertIncludes(
    ethics,
    "test_project",
    "ethics checklist: contains project name",
  );
})();

// Test 16c: buildChecklistArchiving
(function testBuildChecklistArchiving() {
  const archiving = T.buildChecklistArchiving(testState, testCtx);
  assert(
    typeof archiving === "string",
    "archiving checklist: returns a string",
  );
  assertIncludes(
    archiving,
    "Data Archiving",
    "archiving checklist: contains title",
  );
  assertIncludes(
    archiving,
    "SNSF / FNS",
    "archiving checklist: contains funder label",
  );
  assertIncludes(
    archiving,
    "max 12 months",
    "archiving checklist: SNSF embargo is max 12 months",
  );
})();

// Test 16c-2: buildChecklistCollection
(function testBuildChecklistCollection() {
  const coll = T.buildChecklistCollection(testState, testCtx);
  assertIncludes(coll, "SNSF / FNS", "collection checklist: contains funder label");
  assertIncludes(coll, "<data_folder>", "collection checklist: data folder placeholder");
  assertIncludes(coll, "DPIA", "collection checklist: contains DPIA step");
})();

// Test 16c-3: buildChecklistPublication
(function testBuildChecklistPublication() {
  const pub = T.buildChecklistPublication(testState, testCtx);
  assertIncludes(pub, "Zenodo EPFL Community", "publication checklist: contains Zenodo community title");
  assertIncludes(pub, "SNSF / FNS", "publication checklist: contains funder label");
  assertIncludes(pub, "M1:", "publication checklist: contains curation criteria");
})();

// Test 16d: buildDataDictionary with images data
(function testBuildDataDictionary() {
  const dict = T.buildDataDictionary(testState, testCtx);
  assert(typeof dict === "string", "data dictionary: returns a string");
  assertIncludes(
    dict,
    "variable_name",
    "data dictionary: contains header row",
  );
  assertEqual(
    dict.split("\n")[0],
    "variable_name,data_type,unit,description,allowed_values,missing_value,notes",
    "data dictionary: header has no spaces after commas",
  );
  // testCtx has images → should include image_id
  assertIncludes(
    dict,
    "image_id",
    "data dictionary: contains image_id (from images data type)",
  );
  assertIncludes(
    dict,
    "resolution_xy",
    "data dictionary: contains resolution_xy",
  );
})();

// Test 16e: buildConfig
(function testBuildConfig() {
  const config = T.buildConfig(testState, testCtx);
  assert(typeof config === "string", "config: returns a string");
  assertIncludes(config, "rdm_generator_version", "config: contains version");
  assertIncludes(config, "test_project", "config: contains project name");
  // Parse and verify structure
  const parsed = JSON.parse(config);
  assert(
    parsed.project.name === "test_project",
    "config parsed: project.name is test_project",
  );
  assert(
    parsed.compliance.funder === "SNSF",
    "config parsed: compliance.funder is SNSF",
  );
  assert(
    Array.isArray(parsed.data.types) && parsed.data.types.length === 2,
    "config parsed: data.types has 2 entries",
  );
})();

// Test 16f: buildChangelog
(function testBuildChangelog() {
  const changelog = T.buildChangelog(testState);
  assert(typeof changelog === "string", "changelog: returns a string");
  assertIncludes(changelog, "Changelog", "changelog: contains title");
  assertIncludes(
    changelog,
    "test_project",
    "changelog: contains project name",
  );
  assertIncludes(changelog, "0.1.0", "changelog: contains version 0.1.0");
})();

// Test 16f-bis: citation, codemeta and requirements metadata
(function testMetadataFiles() {
  const cff = T.buildCitation(testState, testCtx);
  assertIncludes(cff, "cff-version: 1.2.0", "citation: cff-version present");
  assertIncludes(cff, "family-names:", "citation: author family name present");
  assertIncludes(cff, "Jane", "citation: author first name present");
  assertIncludes(cff, "test_project", "citation: project title present");

  const codemeta = JSON.parse(T.buildCodemeta(testState, testCtx));
  assertEqual(codemeta["@type"], "SoftwareSourceCode", "codemeta: type is SoftwareSourceCode");
  assert(codemeta.author.length === 1, "codemeta: one author");
  assert(codemeta.programmingLanguage.includes("Python 3"), "codemeta: programming language included");

  const req = T.buildRequirements(testState, testCtx);
  assertIncludes(req, "pandas", "requirements: contains pandas");
})();

// Test 16g: buildGitignore
(function testBuildGitignore() {
  const gitignore = T.buildGitignore(testState);
  assert(typeof gitignore === "string", "gitignore: returns a string");
  assertIncludes(
    gitignore,
    "Sensitive_Data/raw_restricted/",
    "gitignore: contains Sensitive_Data exclusions",
  );
  assertIncludes(
    gitignore,
    "__pycache__",
    "gitignore: contains Python cache exclusions",
  );
})();

// Test 16h: buildAnonymizationGuide
(function testBuildAnonymizationGuide() {
  const guide = T.buildAnonymizationGuide(testState);
  assert(typeof guide === "string", "anon guide: returns a string");
  assertIncludes(
    guide,
    "anonymization",
    "anon guide: contains 'anonymization'",
  );
  assertIncludes(
    guide,
    "test_project",
    "anon guide: contains project name",
  );
})();

// Test 16j: getDefaultFolders returns expected folders
(function testGetDefaultFolders() {
  const ctx = evaluateState(testState);
  const folders = getDefaultFolders(testState, ctx);
  assert(folders.length > 10, "getDefaultFolders: returns many folders");
  const adminProtocols = folders.find(f => f.path === "00_Admin/protocols");
  assert(adminProtocols !== undefined, "getDefaultFolders: contains 00_Admin/protocols");
  assert(adminProtocols.active === true, "getDefaultFolders: admin/protocols is active by default");
  // hasCode is true in testState → 06_Code folders should be active
  const codeSrc = folders.find(f => f.path === "06_Code/src");
  assert(codeSrc !== undefined && codeSrc.active === true, "getDefaultFolders: 06_Code/src is active when hasCode");
  // Test with empty state (no code)
  const emptyCtx = evaluateState(emptyConfig);
  const emptyFolders = getDefaultFolders(emptyConfig, emptyCtx);
  const emptyCodeSrc = emptyFolders.find(f => f.path === "06_Code/src");
  assert(emptyCodeSrc !== undefined && emptyCodeSrc.active === false, "getDefaultFolders: 06_Code/src is inactive when no code");
  // Sensitive data folders
  const sensState = { ...emptyConfig, dataDescription: [{ type: "Images", sensitive: true }] };
  const sensCtx = evaluateState(sensState);
  const sensFolders = getDefaultFolders(sensState, sensCtx);
  assert(sensFolders.some(f => f.path === "Sensitive_Data/raw_restricted"), "getDefaultFolders: sensitive_data adds Sensitive_Data/raw_restricted");
})();

// Test 16k: buildDmpStarter with licenses in FAIR section
(function testDmpStarterLicenses() {
  const dmp = T.buildDmpStarter(testState, testCtx);
  assertIncludes(dmp, "Creative Commons Attribution 4.0", "dmp FAIR: contains CC-BY-4.0 full name");
  assertIncludes(dmp, "MIT License", "dmp FAIR: contains MIT License full name");
  // Check that the licenses appear in the Reusable section of FAIR
  assertIncludes(dmp, "Reusable:", "dmp FAIR: contains 'Reusable:' sub-section");
  assertIncludes(dmp, "Clear licensing", "dmp FAIR: contains 'Clear licensing' text");
})();

// Test 16l: buildDmpStarter with reused sources
(function testDmpStarterReusedSources() {
  const stateWithReused = {
    ...testState,
    reusedSources: {
      "ext_dataset_1": { doi: "10.5281/zenodo.12345", sourceLicense: "CC-BY-4.0", sourceTable: "data" },
      "ext_code_1": { doi: "10.5281/zenodo.67890", sourceLicense: "MIT", sourceTable: "code" },
    },
  };
  const ctxWithReused = evaluateState(stateWithReused);
  const dmp = T.buildDmpStarter(stateWithReused, ctxWithReused);
  assertIncludes(dmp, "Reused sources", "dmp reused: contains section title");
  assertIncludes(dmp, "ext_dataset_1", "dmp reused: contains reused source identifier");
  assertIncludes(dmp, "ext_code_1", "dmp reused: contains code source identifier");
  assertIncludes(dmp, "Creative Commons Attribution 4.0", "dmp reused: contains full license name");
  assertIncludes(dmp, "MIT License", "dmp reused: contains MIT full name");
  assertIncludes(dmp, "Compatibility note", "dmp reused: contains compatibility note");
})();

// Test 16i: buildNotebook
(function testBuildNotebook() {
  const notebook = T.buildNotebook("01_exploration", testState);
  assert(typeof notebook === "string", "notebook: returns a string");
  const parsed = JSON.parse(notebook);
  assert(parsed.nbformat === 4, "notebook: nbformat is 4");
  assert(
    parsed.cells.length > 0,
    "notebook: has cells",
  );
  assert(
    parsed.metadata.kernelspec.display_name === "Python 3",
    "notebook: kernelspec is Python 3",
  );
})();

// Test 16i-bis: notebook is self-contained (no import of modules that are never generated)
(function testNotebookSelfContained() {
  const nb = JSON.parse(T.buildNotebook("01_exploration", testState));
  const source = nb.cells
    .map((c) => (Array.isArray(c.source) ? c.source.join("") : c.source))
    .join("\n");
  assert(!source.includes("from utils import"), "notebook: no import of the missing utils module");
  assertIncludes(source, "def load_csv", "notebook: defines its own loader");
})();

// ── 3. zipgen.js — ZIP generation ──────────────────────────────────────────────
console.log("\n\u{1F4E6} zipgen.js");

// Test 17: makeDirEntry creates proper entry
(function testMakeDirEntry() {
  const dirEntry = makeDirEntry("test/folder/");

  assertEqual(dirEntry.name, "test/folder/", "dirEntry: name ends with /");
  assert(dirEntry.isDir === true, "dirEntry: isDir is true");
  assert(
    dirEntry.content instanceof Uint8Array,
    "dirEntry: content is Uint8Array",
  );
  assert(dirEntry.content.length === 0, "dirEntry: content is empty");
})();

// Test 17b: makeDirEntry adds trailing slash if missing
(function testMakeDirEntryNoSlash() {
  const dirEntry = makeDirEntry("test/folder");
  assertEqual(
    dirEntry.name,
    "test/folder/",
    "dirEntry no-slash: trailing slash added",
  );
})();

// Test 18: makeFileEntry creates proper entry
(function testMakeFileEntry() {
  const fileEntry = makeFileEntry("test/file.txt", "hello world");

  assertEqual(fileEntry.name, "test/file.txt", "fileEntry: name is correct");
  assert(fileEntry.isDir === false, "fileEntry: isDir is false");
  assert(
    fileEntry.content instanceof Uint8Array,
    "fileEntry: content is Uint8Array",
  );
  // "hello world" is 11 bytes in UTF-8
  assert(fileEntry.content.length === 11, "fileEntry: content has 11 bytes");
})();

// Test 19: buildZipBuffer returns valid ZIP
(function testBuildZipBuffer() {
  const entries = [
    makeDirEntry("test/"),
    makeFileEntry("test/hello.txt", "Hello World"),
    makeFileEntry("test/data.csv", "a,b,c\n1,2,3"),
  ];
  const zipBuffer = buildZipBuffer(entries);

  assert(
    zipBuffer instanceof Uint8Array,
    "zipBuffer: is instance of Uint8Array",
  );
  assert(zipBuffer.length > 50, "zipBuffer: has substantial length");
  // ZIP local file header signature: PK\03\04
  assert(
    zipBuffer[0] === 0x50 && zipBuffer[1] === 0x4b,
    "zipBuffer: starts with PK (0x50 0x4B)",
  );
  // The first 4 bytes should be PK\x03\x04
  assert(
    zipBuffer[0] === 0x50 && zipBuffer[1] === 0x4b && zipBuffer[2] === 0x03 && zipBuffer[3] === 0x04,
    "zipBuffer: starts with ZIP local header signature (PK\\x03\\x04)",
  );
  // Verify central directory and EOCD are present by checking last ~22 bytes for EOCD signature
  const last22 = zipBuffer.slice(-22);
  // EOCD signature: PK\x05\x06 = 0x50 0x4b 0x05 0x06
  assert(
    last22[0] === 0x50 && last22[1] === 0x4b && last22[2] === 0x05 && last22[3] === 0x06,
    "zipBuffer: ends with EOCD signature (PK\\x05\\x06)",
  );
  // EOCD has the number of entries at offset 10 in the record
  const entryCount = last22[8] | (last22[9] << 8);
  assert(entryCount === 3, "zipBuffer: EOCD reports 3 entries");
})();

// Test 19b: non-ASCII names set the UTF-8 flag
(function testZipUtf8Flag() {
  const zip = buildZipBuffer([makeFileEntry("données.txt", "x")]);
  const flags = zip[6] | (zip[7] << 8);
  assertEqual(flags, 0x0800, "zipBuffer: UTF-8 flag set for non-ASCII names");
})();

// ── 4. i18n.js — Translations ──────────────────────────────────────────────────
console.log("\n\u{1F4E6} i18n.js");

// Test 20: t() returns correct translation
(function testTranslations() {
  // Set to English
  setLang("en");
  assertEqual(getLang(), "en", "i18n: getLang returns 'en' after setLang('en')");
  assertEqual(
    t("btn.next"),
    "Next step",
    "i18n: t('btn.next') in EN returns 'Next step'",
  );

  // Set to French
  setLang("fr");
  assertEqual(getLang(), "fr", "i18n: getLang returns 'fr' after setLang('fr')");
  assertEqual(
    t("btn.next"),
    "Étape suivante",
    "i18n: t('btn.next') in FR returns 'Étape suivante'",
  );

  // Test a few more keys
  assertEqual(
    t("btn.download"),
    "Télécharger le projet (.zip)",
    "i18n: t('btn.download') in FR",
  );

  setLang("en");
  assertEqual(
    t("btn.prev"),
    "Previous step",
    "i18n: t('btn.prev') in EN returns 'Previous step'",
  );
})();

// Test 21: t() returns key for missing translations (with console.warn)
(function testMissingKey() {
  setLang("en");

  // Capture console.warn
  const originalWarn = console.warn;
  let warned = false;
  console.warn = (...args) => {
    if (args[0] && args[0].includes("Missing key: nonexistent_key_xyz")) {
      warned = true;
    }
  };

  const result = t("nonexistent_key_xyz");
  assertEqual(
    result,
    "nonexistent_key_xyz",
    "i18n: missing key returns the key itself",
  );
  assert(warned, "i18n: missing key triggers console.warn");

  // Restore
  console.warn = originalWarn;
})();

// Test 22: t() with template arguments
(function testTWithArgs() {
  setLang("en");
  // "topbar.step" is a function (c, t) => `Step ${c} of ${t}`
  const result = t("topbar.step", 2, 5);
  assertEqual(result, "Step 2 of 5", "i18n: t('topbar.step', 2, 5) in EN");

  setLang("fr");
  const resultFr = t("topbar.step", 2, 5);
  assertEqual(
    resultFr,
    "Étape 2 / 5",
    "i18n: t('topbar.step', 2, 5) in FR",
  );
})();

// Test 23: t() when lang is null (edge case)
(function testTLangNull() {
  // We can't easily test the `if (!_lang) return key` branch since _lang
  // is module-private and initialized to "en" via localStorage mock.
  // This test verifies that setLang works with any value.
  setLang("en");
  assertEqual(getLang(), "en", "i18n: getLang after reset to en");
})();

// ── 5. reusedSources tests ─────────────────────────────────────────────────────
console.log("\n\u{1F4E6} reusedSources");

// Test 24: reusedSources exists in default STATE
(function testReusedSourcesDefault() {
  assert(
    STATE.hasOwnProperty("reusedSources"),
    "reusedSources: STATE has reusedSources property",
  );
  assert(
    typeof STATE.reusedSources === "object" && !Array.isArray(STATE.reusedSources),
    "reusedSources: is an object (dictionary)",
  );
  assertEqual(
    Object.keys(STATE.reusedSources).length,
    0,
    "reusedSources: starts empty",
  );
})();

// Test 25: can add manual source to reusedSources
(function testAddSource() {
  const id = "src_test123";
  STATE.reusedSources[id] = {
    doi: "10.5281/zenodo.12345",
    link: "https://github.com/example/repo",
    sourceLicense: "CC-BY-4.0",
    citation: "Author (2024). Title.",
    sourceTable: "data",
    manual: true,
  };
  assert(
    STATE.reusedSources[id] !== undefined,
    "reusedSources: manual source added successfully",
  );
  assertEqual(
    STATE.reusedSources[id].doi,
    "10.5281/zenodo.12345",
    "reusedSources: doi stored correctly",
  );
  assertEqual(
    STATE.reusedSources[id].sourceLicense,
    "CC-BY-4.0",
    "reusedSources: sourceLicense stored correctly",
  );
  assertEqual(
    STATE.reusedSources[id].manual,
    true,
    "reusedSources: manual flag stored correctly",
  );
  
  // Clean up
  delete STATE.reusedSources[id];
  assert(
    STATE.reusedSources[id] === undefined,
    "reusedSources: source deleted correctly",
  );
})();

// Test 26: reusedSources survives Object.assign (discardSession pattern)
(function testReusedSourcesReset() {
  // Simulate adding a source
  STATE.reusedSources["test_id"] = { doi: "10.1234/test", sourceTable: "data" };
  
  // Simulate discardSession reset
  Object.assign(STATE, {
    reusedSources: {},
  });
  
  assertEqual(
    Object.keys(STATE.reusedSources).length,
    0,
    "reusedSources: reset via Object.assign works",
  );
})();

// Test 27: serializeState excludes UI-only data
(function testSerializeState() {
  STATE._customFolders = { Documentation: false };
  const payload = serializeState();
  assert(payload.state._customFolders === undefined, "serializeState: _customFolders excluded");
  assertEqual(payload.version, "2.0.0", "serializeState: version included");
  STATE._customFolders = {};
})();

// Test 28: both generated configuration formats are importable
(function testConfigFormats() {
  const direct = stateFromConfigFile({ state: { projectName: "p1" } });
  assertEqual(direct.projectName, "p1", "config: rdm_config format parsed");

  const project = stateFromConfigFile({
    project: { name: "p2", unit: "U", multisite: true },
    data: { types: ["Tabulaire / CSV"], sensitive: true },
    compliance: { funder: "SNSF", data_license: "CC-BY-4.0", code_license: "MIT" },
    technical: { generate_notebook: true },
  });
  assertEqual(project.projectName, "p2", "config: config_rdm format parsed");
  assertEqual(project.dataDescription.length, 1, "config: data types imported");
  assert(project.dataDescription[0].sensitive, "config: sensitive flag imported");
  assert(project.multisite, "config: multisite imported");
  assert(stateFromConfigFile({ foo: 1 }) === null, "config: invalid file rejected");
})();

// Test 29: session save / load / clear round-trip
(function testSessionPersistence() {
  clearSession();
  STATE.projectName = "session_project";
  STATE.dataDescription = [{ type: "tabular", identifier: "tab" }];
  saveSession();
  const saved = loadSession();
  assert(saved !== null, "session: saved session can be loaded");
  assertEqual(saved.state.projectName, "session_project", "session: state persisted");
  assertEqual(saved.version, 1, "session: version persisted");
  clearSession();
  assert(loadSession() === null, "session: clear removes the saved session");
})();

// ── Results ────────────────────────────────────────────────────────────────────
const success = failed === 0;
console.log(
  `\n\u{1F4CA} Results: ${passed}/${total} passed, ${failed} failed${failed > 0 ? " \u274c" : " \u2705"}`,
);
if (!success) process.exit(1);
