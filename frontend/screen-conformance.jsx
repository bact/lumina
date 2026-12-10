/*
SPDX-FileContributor: Arthit Suriyawongkul
SPDX-FileCopyrightText: 2026-present Arthit Suriyawongkul
SPDX-FileType: SOURCE
SPDX-License-Identifier: Apache-2.0
*/
// Lumina frontend -- standards, API helpers, the standard picker and the
// Generate & check screen. The result view every check screen shares is
// ArtifactResult (result-view.jsx).
//
// Every screen renders only what the API returns: the standard list comes
// from GET /api/v1/standards, results are SbomCheckResponse objects, and a
// failed request shows the server's own error `detail`.

const { useState: _useSC, useRef: _useRef, useEffect: _useEffect } = React;

// The one place standard ids get human labels and a short description of
// what the check covers. Which standards exist, and which are ready, comes
// from GET /api/v1/standards; an id missing here is shown by its id.
const STANDARD_INFO = {
  ntia: {
    short: "NTIA", // for tags where the label is too long
    label: "NTIA Minimum Elements",
    covers: "NTIA 2021 minimum elements: the seven data fields (supplier, component name, version, other unique identifiers, dependency relationship, SBOM author, timestamp). Per-rule results.",
    href: "https://www.ntia.gov/report/2021/minimum-elements-software-bill-materials-sbom",
  },
  bsi: {
    short: "BSI", // for tags where the label is too long
    sbomSpecs: ["spdx3"], // the SBOM specifications the checker covers for it (omitted: any)
    label: "BSI TR-03183-2",
    covers: "BSI TR-03183-2 v2.1 SBOM content requirements (section 5.2). Per-rule, SPDX 3 only: elements SPDX 3.0.1 cannot show are listed as not checked.",
    href: "https://www.bsi.bund.de/SharedDocs/Downloads/EN/BSI/Publications/TechGuidelines/TR03183/BSI-TR-03183-2_v2_1_0.html",
  },
  g7ai: {
    short: "G7", // for tags where the label is too long
    sbomSpecs: ["spdx3"], // the SBOM specifications the checker covers for it (omitted: any)
    label: "G7 SBOM for AI",
    covers: "G7 2026 SBOM for AI minimum elements. Partial, SPDX 3 only: rules the checker cannot check are listed as not checked.",
    href: "https://www.bsi.bund.de/SharedDocs/Downloads/EN/BSI/KI/SBOM-for-AI_minimum-elements.pdf",
  },
  cisa2026: {
    short: "CISA 2026", // for tags where the label is too long
    sbomSpecs: ["spdx3"], // the SBOM specifications the checker covers for it (omitted: any)
    label: "CISA 2026 Minimum Elements",
    covers: "CISA 2026 minimum elements. Partial, SPDX 3 only: rules the checker cannot check are listed as not checked.",
    href: "https://www.cisa.gov/sites/default/files/2026-07/2026_cisa_sbom_minimum_elements_508c.pdf",
  },
  fsct2024: {
    short: "FSCT 2024", // for tags where the label is too long
    label: "FSCT 2024 (CISA Framing)",
    covers: "2024 CISA Framing Software Component Transparency, minimum expectation. Partial.",
    href: "https://www.cisa.gov/resources-tools/resources/framing-software-component-transparency-2024",
  },
  mof: {
    short: "MOF", // for tags where the label is too long
    label: "Model Openness Framework",
    covers: "Not supported by the checker; the API refuses it with HTTP 501.",
    href: "https://isitopen.ai/",
  },
};

// Preselected on the check screens when the API lists it as ready.
const DEFAULT_STANDARD = "cisa2026";

// Example URLs for the Generate & check screen (the demo script, working-docs/demo.md).
// Each fills the URL field and picks the standard the demo uses for it; the
// result is still whatever the server generates and checks. `subject` is the
// card's text (example-list.jsx); `note` adds what the card does not say.
const DEMO_EXAMPLES = [
  { subject: "distilbert", standard: "g7ai", url: "https://huggingface.co/distilbert/distilbert-base-cased-distilled-squad", note: "a dataset linked by trainedOn" },
  { subject: "phi4", standard: "g7ai", url: "https://huggingface.co/microsoft/phi-4", note: "no dataset" },
  { subject: "mistral", standard: "g7ai", url: "https://huggingface.co/mistralai/Mistral-Small-4-119B-2603", note: "the largest here" },
  { subject: "granite", standard: "g7ai", url: "https://huggingface.co/ibm-granite/granite-4.2-30b", note: "a base model linked by descendantOf" },
  { subject: "sony", standard: "g7ai", url: "https://huggingface.co/sonyinteractive/grooming-risk-classifier", note: "text classification" },
  { subject: "openjai", standard: "g7ai", url: "https://huggingface.co/JTS-AI/OpenJAI-v1.0-14B", note: "text generation" },
  { subject: "mage", standard: "g7ai", url: "https://huggingface.co/microsoft/Mage-VL-Cowork", note: "image-text-to-text, with a base model" },
  { subject: "emnist", standard: "g7ai", url: "https://huggingface.co/tanganke/clip-vit-base-patch32_emnist_letters", note: "a small Keras file; a dataset linked by trainedOn and a base model" },
  { subject: "ocr", standard: "g7ai", url: "https://huggingface.co/iapp/OpenThai2.2-OCR-Text-20261127", note: "image-to-text OCR; ONNX files, no parameter count" },
  { subject: "qwengguf", standard: "g7ai", url: "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF", note: "a quantised model with a base model" },
  { subject: "aki", standard: "g7ai", url: "https://huggingface.co/Sony/AKI-4B-phi-3.5-mini", note: "image-text-to-text; two datasets linked by trainedOn, a base model, and a non-commercial licence" },
  { subject: "citras", standard: "g7ai", url: "https://huggingface.co/hitachi-nlp/citras-fm", note: "a time series model, not a language model; a non-commercial licence" },
  { subject: "diafill", standard: "g7ai", url: "https://huggingface.co/sbintuitions/diafill-llm-jp-3.1-13b-instruct4", note: "PyTorch .bin files, no parameter count; a Japanese fine-tune with a base model" },
  { subject: "sentiment", standard: "g7ai", url: "https://github.com/bact/sentimentdemo", note: "the model file is hashed" },
  { subject: "pythainlp", standard: "g7ai", url: "https://github.com/PyThaiNLP/pythainlp", note: "slowest, about 12 s" },
  { subject: "pythainlpgl", standard: "g7ai", url: "https://gitlab.com/pythainlp/pythainlp", note: "a GitLab mirror of the project above, about 18 s" },
  { subject: "olmocr", standard: "cisa2026", url: "https://codeberg.org/graemeconradie/olmocr", note: "an OCR toolkit for LLM datasets on Codeberg, with a large dependency tree" },
  { subject: "piper", standard: "cisa2026", url: "https://codeberg.org/tazz4843/piper1-gpl", note: "a neural text-to-speech engine on Codeberg, GPL-2.0-or-later" },
  { subject: "amp", standard: "cisa2026", url: "https://bitbucket.org/andrewpeterson/amp", note: "atomistic machine learning on Bitbucket, built with meson-python" },
  { subject: "halo", standard: "cisa2026", url: "https://bitbucket.org/awetzel/halo_analysis", note: "astronomy research code on Bitbucket" },
  { subject: "srhtcore", standard: "cisa2026", url: "https://git.sr.ht/~sircmpwn/core.sr.ht", note: "the shared core of SourceHut, on SourceHut" },
  { subject: "flask", standard: "cisa2026", url: "https://github.com/pallets/flask", note: "a plain Python project" },
  { subject: "etsisdk", standard: "cisa2026", url: "https://labs.etsi.org/rep/ocf/sdk", note: "a Python project on a GitLab server" },
].map(ex => ({ ...ex, key: ex.url }));

const standardLabel = (id) => (STANDARD_INFO[id] && STANDARD_INFO[id].label) || id;

// Rule clusters per standard (the cluster segment of the rule id), in order.
// A cluster the result has but this table lacks is still shown, by its code.
const RULE_CLUSTERS = {
  ntia: [
    { code: "DF", name: "Data fields" },
  ],
  bsi: [
    { code: "DOC",  name: "SBOM document" },
    { code: "COMP", name: "Components" },
  ],
  g7ai: [
    { code: "MD",  name: "Metadata" },
    { code: "SLP", name: "System-level properties" },
    { code: "MDL", name: "Models" },
    { code: "DP",  name: "Dataset properties" },
    { code: "INF", name: "Infrastructure" },
    { code: "SP",  name: "Security properties" },
    { code: "KPI", name: "Key performance indicators" },
  ],
  cisa2026: [
    { code: "META", name: "SBOM metadata" },
    { code: "COMP", name: "Component data" },
    { code: "PP",   name: "Practices and processes" },
  ],
  fsct2024: [
    { code: "META", name: "SBOM meta-information" },
    { code: "COMP", name: "Component attributes" },
  ],
};

// ─── Switching the standard of a finished result ───────────────────────
// A result that carries its SBOM (`sbom.text`, the original bytes) can be
// checked against another minimum elements standard from that text: the user
// does not generate, download or upload anything again. What the first run
// did to *generate* the SBOM (generator, its log and warnings) stays with the
// new result; the SBOM itself is not regenerated.
const canRecheck = (result) => !!(result && result.sbom && typeof result.sbom.text === "string");

async function recheckSbom(previous, standardId) {
  const sbom = previous.sbom;
  const form = new FormData();
  form.append("file", new Blob([sbom.text], { type: "application/octet-stream" }), sbom.filename || "sbom.json");
  form.append("standard", standardId);
  const next = await postForResult("/api/v1/sbom/check", { body: form });
  const run = previous.run || {};
  if (run.generator) {
    next.run.generator = run.generator;
    next.run.notifications = [
      ...(run.notifications || []).filter(n => n.descriptor_id === "pitloom.log"),
      ...(next.run.notifications || []),
    ];
  }
  if (previous.generation_log) next.generation_log = previous.generation_log;
  return next;
}

// ─── API helpers ───────────────────────────────────────────────────────
// The explanation a failed response carries: FastAPI's `detail` (a string,
// or a list of validation errors), else the body text, else the status text.
async function apiErrorMessage(response) {
  const text = await response.text().catch(() => "");
  let detail = "";
  try {
    const body = JSON.parse(text);
    if (typeof body.detail === "string") detail = body.detail;
    else if (Array.isArray(body.detail)) {
      detail = body.detail.map(d => {
        const where = Array.isArray(d.loc) ? d.loc.join(".") + ": " : "";
        const why = d.ctx && d.ctx.error ? ` (${d.ctx.error})` : "";
        return where + (d.msg || JSON.stringify(d)) + why;
      }).join("\n");
    } else if (body.detail !== undefined) detail = JSON.stringify(body.detail);
  } catch (e) {
    detail = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
  }
  return `HTTP ${response.status}${response.statusText ? " " + response.statusText : ""}${detail ? ": " + detail : ""}`;
}

// POST and return the SbomCheckResponse, or throw with the server's detail.
async function postForResult(url, init) {
  const response = await fetch(url, { method: "POST", ...init });
  if (!response.ok) throw new Error(await apiErrorMessage(response));
  return response.json();
}

// GET /api/v1/standards -> { standards: [{ id, ready }], error }.
function useStandards() {
  const [state, setState] = _useSC({ standards: null, error: "" });
  _useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await fetch("/api/v1/standards");
        if (!response.ok) throw new Error(await apiErrorMessage(response));
        const body = await response.json();
        if (!body || !Array.isArray(body.standards)) throw new Error("The list of minimum elements standards is malformed.");
        if (alive) setState({ standards: body.standards, error: "" });
      } catch (err) {
        if (alive) setState({ standards: null, error: String(err.message || err) });
      }
    })();
    return () => { alive = false; };
  }, []);
  return state;
}

// The selected standard id: until the user picks, DEFAULT_STANDARD when
// it is ready, else the first ready one.
function useSelectedStandard(standards) {
  const [picked, setPicked] = _useSC(null);
  const ready = (standards || []).filter(r => r.ready).map(r => r.id);
  if (picked && ready.includes(picked)) return [picked, setPicked];
  return [ready.includes(DEFAULT_STANDARD) ? DEFAULT_STANDARD : ready[0] || null, setPicked];
}

// ─── StandardPicker -- radio chips for the standards the API lists ──
function StandardPicker({ state, value, onChange, disabled }) {
  if (state.error) return <ErrorCard title="Could not load the list of minimum elements standards">{state.error}</ErrorCard>;
  if (!state.standards) return <div style={{ fontSize: 12.5, color: "var(--ink-3)" }}>Loading minimum elements standards…</div>;
  // One tab stop: the chosen standard, else the first usable one. The arrow
  // keys, Home and End then move focus between the usable chips; Enter or Space
  // chooses. Choosing is manual (not "arrow chooses") because it can start a new
  // check of the SBOM on screen.
  const usable = state.standards.filter(r => r.ready).map(r => r.id);
  const stopId = usable.includes(value) ? value : usable[0];
  const moveFocus = (e) => {
    const radios = [...e.currentTarget.querySelectorAll("[role=radio]:not([aria-disabled=true])")];
    const i = radios.indexOf(document.activeElement);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = null;
    if (i >= 0 && step) next = (i + step + radios.length) % radios.length;
    else if (i >= 0 && e.key === "Home") next = 0;
    else if (i >= 0 && e.key === "End") next = radios.length - 1;
    if (next === null) return;
    e.preventDefault();
    radios[next].focus();
  };
  return (
    <>
    <span id="standard-hint" className="sr-only">Use the arrow keys to move between standards, and Enter or Space to choose one.</span>
    <div role="radiogroup" aria-label="Minimum elements standard" aria-describedby="standard-hint" onKeyDown={moveFocus}
      style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {state.standards.map(r => (
        <StandardTag key={r.id} role="radio" ariaChecked={value === r.id} active={value === r.id}
          disabled={!r.ready} tabStop={r.id === stopId}
          ariaLabel={r.ready ? standardLabel(r.id) : `${standardLabel(r.id)} (not supported)`}
          onClick={() => { if (!disabled) onChange(r.id); }}>
          {standardLabel(r.id)}{r.ready ? null : " (not supported)"}
        </StandardTag>
      ))}
    </div>
    </>
  );
}

// ─── Generate & check (Mode 1) ─────────────────────────────────────────
// Paste a Git repository or Hugging Face Hub URL; the backend generates an
// SBOM (Pitloom, server-side) and checks it against a standard:
//   POST /api/v1/artifact/check  -> { job_id }
//   GET  /api/v1/jobs/{job_id}   -> { status, result?, error? }
function ImportScreen() {
  const { t } = useLocale();
  const standardList = useStandards();
  const [standardId, setStandardId] = useSelectedStandard(standardList.standards);
  const [url, setUrl] = _useSC("");
  const [phase, setPhase] = _useSC("idle"); // idle | running | done | error
  const [result, setResult] = _useSC(null); // SbomCheckResponse
  const [errorMsg, setErrorMsg] = _useSC("");
  const [rechecking, setRechecking] = _useSC(false); // the running phase is a re-check
  const [chosenExample, setChosenExample] = _useSC(null); // the example that filled the form, while it still does
  const [examplesOpen, setExamplesOpen] = _useSC(true); // the list is open until a check is started
  const aliveRef = _useRef(true);
  _useEffect(() => () => { aliveRef.current = false; }, []);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function run() {
    const artifactUrl = url.trim();
    if (!artifactUrl || !standardId) return;
    setExamplesOpen(false);
    setPhase("running"); setResult(null); setErrorMsg("");
    try {
      const { job_id } = await postForResult("/api/v1/artifact/check", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artifact_url: artifactUrl, standard_id: standardId }),
      });
      // Poll until the job finishes. Jobs are minutes-long at most; a ~2.5s
      // interval keeps the UI responsive without hammering the API.
      while (aliveRef.current) {
        await sleep(2500);
        const poll = await fetch(`/api/v1/jobs/${encodeURIComponent(job_id)}`);
        if (!poll.ok) throw new Error(await apiErrorMessage(poll));
        const rec = await poll.json();
        if (rec.status === "done") {
          if (!aliveRef.current) return;
          setResult(rec.result); setPhase("done"); return;
        }
        if (rec.status === "error") throw new Error(rec.error || "The generation job failed.");
      }
    } catch (err) {
      if (!aliveRef.current) return;
      setErrorMsg(String(err.message || err)); setPhase("error");
    }
  }

  // With a finished result in hand, picking another standard checks the same
  // SBOM again (nothing is cloned or generated again); else it just selects.
  async function pick(id) {
    if (phase === "running" || id === standardId) return;
    setStandardId(id);
    if (!(phase === "done" && canRecheck(result))) { setResult(null); setPhase("idle"); return; }
    const previous = result, previousId = standardId;
    setPhase("running"); setResult(null); setErrorMsg(""); setRechecking(true);
    try {
      const next = await recheckSbom(previous, id);
      if (!aliveRef.current) return;
      setResult(next); setPhase("done");
    } catch (err) {
      if (!aliveRef.current) return;
      // The earlier result and standard stay (a generated SBOM over the upload
      // size limit, say, cannot be sent again); the reason is shown above them.
      setStandardId(previousId); setResult(previous); setPhase("done");
      setErrorMsg(`Could not check this SBOM against ${standardLabel(id)}; the earlier result is shown.\n${String(err.message || err)}`);
    } finally {
      if (aliveRef.current) setRechecking(false);
    }
  }

  // Said (and shown) while the form still holds what the example put there.
  const exampleReady = chosenExample && standardList.standards && standardList.standards.some(r => r.id === chosenExample.standard && r.ready);
  const exampleNote = chosenExample && url === chosenExample.url && (!exampleReady || standardId === chosenExample.standard)
    ? `Example chosen: ${exampleTitle(chosenExample.subject)} (${chosenExample.note}). The URL field now holds ${chosenExample.url}` +
      (exampleReady ? ` and ${standardLabel(chosenExample.standard)} is selected.` : ".") : "";

  return (
    <ScreenFrame eyebrow={t("nav.generate")} title={t("screen.generate.title")}
      intro="Paste a Git repository's clone URL or a Hugging Face Hub model URL. Pitloom Web generates an SBOM for it (server-side, with Pitloom) and checks it against the minimum elements standard you pick. You can switch the standard afterwards without generating again.">
      <StandardPicker state={standardList} value={standardId} onChange={pick} disabled={phase === "running"} />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <TextField
          icon="link"
          placeholder="https://github.com/owner/repo  ·  https://huggingface.co/org/model"
          label="Artefact URL"
          value={url}
          onChange={setUrl}
          onKeyDown={(e) => { if (e.key === "Enter" && phase !== "running") run(); }}
          disabled={phase === "running"}
          aria-describedby="url-hint"
          style={{ flex: "1 1 260px", minWidth: 0 }}
        />
        <Button variant="primary" icon={phase === "running" ? "loader" : "play"}
          onClick={run} disabled={phase === "running" || !url.trim() || !standardId}>
          {phase === "running" ? "Working…" : "Generate & check"}
        </Button>
      </div>

      <p id="url-hint" style={{ margin: 0, fontSize: 12.5, color: "var(--ink-3)" }}>
        Use the repository's clone URL (the one the host's Clone button shows). To check one branch, tag or folder
        instead, paste the address of that page; the Generator log says what Pitloom Web read.
      </p>

      <ExampleList idPrefix="example-generate" examples={DEMO_EXAMPLES} open={examplesOpen} onOpenChange={setExamplesOpen}
        disabled={phase === "running"} note={exampleNote} chosenKey={exampleNote ? chosenExample.key : undefined}
        onChoose={(ex) => {
          setUrl(ex.url); setResult(null); setPhase("idle");
          const known = standardList.standards && standardList.standards.find(r => r.id === ex.standard);
          if (known && known.ready) setStandardId(ex.standard);
          setChosenExample(ex);
        }} />
      <ResultAnnouncer result={phase === "done" ? result : null} />

      {phase === "running" && (
        <div role="status" style={{ fontSize: 12.5, color: "var(--ink-3)", display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="loader" size={14} style={{ color: "var(--ink-3)" }} />
          {rechecking
            ? "Checking the same SBOM against the other standard. Nothing is generated again."
            : "Cloning & generating the SBOM, then checking conformance. A large repository can take a couple of minutes."}
        </div>
      )}

      {phase === "error" && <ErrorCard>{errorMsg}</ErrorCard>}
      {phase === "done" && errorMsg && <ErrorCard title="Could not switch the standard">{errorMsg}</ErrorCard>}
      {phase === "done" && result && <ArtifactResult result={result} />}

      <MarginNote title="What gets generated?">
        Pitloom Web generates the SBOM on the server with{" "}
        <a href="https://github.com/bact/pitloom" target="_blank" rel="noopener noreferrer" style={{ color: "var(--ink)", borderBottom: "1px solid var(--ink-4)", paddingBottom: 1, textDecoration: "none" }}>Pitloom</a>{" "}
        (SPDX 3 JSON-LD). For a Git URL it shallow-clones the repository and reads its Python packaging metadata; for a Hugging Face URL it reads model metadata through the Hugging Face API &mdash; no model files are downloaded. Already have an SBOM or a SARIF log? Use <em>Upload SBOM</em> or <em>Import SARIF</em>.
      </MarginNote>
    </ScreenFrame>
  );
}

// ─── ScreenFrame -- heading + column every check screen uses ──────────
function ScreenFrame({ eyebrow, title, intro, children }) {
  const { locale } = useLocale();
  return (
    <div className="screen-frame" style={{ padding: "32px 48px", display: "flex", flexDirection: "column", gap: 20, maxWidth: 880, margin: "0 auto" }}>
      <div>
        <div lang={locale}>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 style={{ margin: "6px 0 4px", fontSize: 32, fontWeight: 500, letterSpacing: "-0.018em" }}>{title}</h1>
        </div>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--ink-3)" }}>{intro}</p>
      </div>
      {children}
    </div>
  );
}

Object.assign(window, {
  STANDARD_INFO, RULE_CLUSTERS, DEFAULT_STANDARD, DEMO_EXAMPLES, standardLabel, apiErrorMessage, postForResult, canRecheck, recheckSbom,
  useStandards, useSelectedStandard, StandardPicker, ScreenFrame,
  ImportScreen,
});
