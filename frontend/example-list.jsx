/*
SPDX-FileContributor: Arthit Suriyawongkul
SPDX-FileCopyrightText: 2026-present Arthit Suriyawongkul
SPDX-FileType: SOURCE
SPDX-License-Identifier: Apache-2.0
*/
// Lumina frontend -- the "Try an example" list shared by Generate & check,
// Upload SBOM and Import SARIF.
//
// One card per example, always the same template (so the cards can be scanned
// by eye): a heading, then a body.
//
//   <name>                       the repository, model or file the example is about
//   <what it is>                 "<Format> model · <size> parameters", "Project · <models>", ...
//   From <source>                Hugging Face, GitHub, a local file, ...
//
// A subject has the same text on every page. Where the standard is the
// visitor's choice (Generate, Upload) the card does not show one; on Import
// SARIF a log belongs to one standard, so the card names it (`showStandard`).
// The list is a disclosure: open at first, collapsed by the screen once a check
// is started (more room, less distraction), and the visitor can open it again.

const { useState: _useSE, useRef: _useRefE } = React;

// What each example is about. kind: model | project | image (the group it is
// listed in). Fields not stated by the files are not invented: a size is the
// parameter count the SBOM holds, so a model whose SBOM holds none (the Keras
// one) shows no size. A project's name is owner/repository as its host
// writes them in the repository path, without the host (the source line names
// it) or the host's own decorations: no SourceHut "~", no "rep/" install path.
const EXAMPLE_SUBJECTS = {
  distilbert: { kind: "model", name: "distilbert/distilbert-base-cased-distilled-squad", format: "Safetensors", size: "65M", extra: "with a dataset", source: "Hugging Face", look: "the dataset's own licence" },
  phi4:       { kind: "model", name: "microsoft/phi-4", format: "Safetensors", size: "14.7B", source: "Hugging Face", look: "no dataset linked" },
  mistral:    { kind: "model", name: "mistralai/Mistral-Small-4-119B-2603", format: "Safetensors", size: "119B", source: "Hugging Face", look: "no dataset; the largest here" },
  granite:    { kind: "model", name: "ibm-granite/granite-4.2-30b", format: "Safetensors", size: "29.3B", source: "Hugging Face", look: "a descendantOf base model" },
  sony:       { kind: "model", name: "sonyinteractive/grooming-risk-classifier", format: "Safetensors", size: "303M", source: "Hugging Face", look: "the text-classification domain" },
  openjai:    { kind: "model", name: "JTS-AI/OpenJAI-v1.0-14B", format: "Safetensors", size: "14.8B", source: "Hugging Face", look: "the text-generation domain" },
  qwengguf:   { kind: "model", name: "Qwen/Qwen2.5-0.5B-Instruct-GGUF", format: "GGUF", size: "630M", source: "Hugging Face", look: "the parameter count read from GGUF" },
  aki:        { kind: "model", name: "Sony/AKI-4B-phi-3.5-mini", format: "Safetensors", size: "4.3B", extra: "with two datasets and a base model", source: "Hugging Face", look: "dataset licences differ from the model's" },
  citras:     { kind: "model", name: "hitachi-nlp/citras-fm", format: "Safetensors", size: "7.2M", extra: "time series forecasting", source: "Hugging Face", look: "a non-commercial licence" },
  diafill:    { kind: "model", name: "sbintuitions/diafill-llm-jp-3.1-13b-instruct4", format: "PyTorch", extra: "Japanese dialogue, with a base model", source: "Hugging Face", look: "no parameter count" },
  mage:       { kind: "model", name: "microsoft/Mage-VL-Cowork", format: "Safetensors", size: "4.7B", source: "Hugging Face", look: "a descendantOf base model" },
  emnist:     { kind: "model", name: "tanganke/clip-vit-base-patch32_emnist_letters", format: "Keras v3", extra: "with a dataset and a base model", source: "Hugging Face", look: "no licence, no parameter count" },
  ocr:        { kind: "model", name: "iapp/OpenThai2.2-OCR-Text-20261127", format: "ONNX", extra: "Thai and English OCR", source: "Hugging Face", look: "no dataset or base model either" },
  tiny:       { kind: "model", name: "phi-tiny-random", format: "Safetensors", size: "80K", source: "a local file" },
  sentiment:  { kind: "project", name: "bact/sentimentdemo", models: "fastText model", source: "GitHub", look: "the model file's hash" },
  pythainlp:  { kind: "project", name: "PyThaiNLP/pythainlp", models: "ONNX and CRFsuite models", source: "GitHub", look: "eight model files; about 12 s" },
  pythainlpgl:{ kind: "project", name: "pythainlp/pythainlp", models: "ONNX models", source: "GitLab", look: "the GitHub project, via GitLab" },
  olmocr:     { kind: "project", name: "graemeconradie/olmocr", models: "no AI model", source: "Codeberg", look: "a large dependency tree" },
  piper:      { kind: "project", name: "tazz4843/piper1-gpl", models: "no AI model", source: "Codeberg", look: "a GPL-2.0-or-later licence" },
  amp:        { kind: "project", name: "andrewpeterson/amp", models: "no AI model", source: "Bitbucket", look: "built with meson-python" },
  halo:       { kind: "project", name: "awetzel/halo_analysis", models: "no AI model", source: "Bitbucket", look: "astronomy research code" },
  srhtcore:   { kind: "project", name: "sircmpwn/core.sr.ht", models: "no AI model", source: "SourceHut", look: "a host other than GitHub" },
  flask:      { kind: "project", name: "pallets/flask", models: "no AI model", source: "GitHub", look: "a baseline: plain Python, no AI" },
  etsisdk:    { kind: "project", name: "ocf/sdk", models: "no AI model", source: "ETSI GitLab", look: "a self-hosted GitLab server" },
  chainguard: { kind: "image", name: "Chainguard image", source: "Chainguard (apko)", look: "SPDX 2, not SPDX 3" },
};
const EXAMPLE_GROUPS = [
  { kind: "model", label: "Models" },
  { kind: "project", label: "Projects" },
  { kind: "image", label: "Container images" },
];

// "Safetensors model · 14.7B parameters", "Project · fastText model", ...
function exampleWhat(subject) {
  const s = EXAMPLE_SUBJECTS[subject];
  if (s.kind === "model") return [`${s.format} model`, s.size && `${s.size} parameters`, s.extra].filter(Boolean).join(" · ");
  if (s.kind === "project") return `Project · ${s.models}`;
  return "Container image · SPDX 2 SBOM";
}
// "microsoft/phi-4, Safetensors model · 14.7B parameters" -- used in notes.
const exampleTitle = (subject) => `${EXAMPLE_SUBJECTS[subject].name}, ${exampleWhat(subject)}`;
const standardShort = (id) => (STANDARD_INFO[id] && STANDARD_INFO[id].short) || id;

// `examples`: [{ key, subject, standard, ... }]; `onChoose(example)`; `note`
// is what is spoken (and shown, while open) after a choice; `chosenKey` marks
// the card the form currently holds.
function ExampleList({ idPrefix, examples, open, onOpenChange, disabled, onChoose, chosenKey, note, showStandard = false, children }) {
  const regionId = `${idPrefix}-region`, headId = `${idPrefix}-head`, hintId = `${idPrefix}-hint`;
  // The cards are one tab stop (roving tabindex); the arrow keys move between
  // them, Home and End go to the first and last.
  const regionRef = _useRefE(null);
  const [active, setActive] = _useSE(0);
  const inGroup = (g) => examples.filter(ex => EXAMPLE_SUBJECTS[ex.subject].kind === g.kind)
    .sort((x, y) => EXAMPLE_SUBJECTS[x.subject].name.localeCompare(EXAMPLE_SUBJECTS[y.subject].name, "en", { sensitivity: "base" }));
  const ordered = EXAMPLE_GROUPS.flatMap(inGroup);
  function move(event, from) {
    const cards = [...regionRef.current.querySelectorAll(".example-card")];
    let to = null;
    if (event.key === "Home") to = 0;
    else if (event.key === "End") to = cards.length - 1;
    else if (event.key === "ArrowRight") to = Math.min(from + 1, cards.length - 1);
    else if (event.key === "ArrowLeft") to = Math.max(from - 1, 0);
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      // The nearest card in the next row up or down, by its position on screen.
      const here = cards[from].getBoundingClientRect(), down = event.key === "ArrowDown";
      const beyond = cards.map((c, i) => ({ i, r: c.getBoundingClientRect() }))
        .filter(({ r }) => (down ? r.top > here.bottom - 1 : r.bottom < here.top + 1));
      if (beyond.length === 0) return;
      const rowGap = Math.min(...beyond.map(({ r }) => Math.abs(r.top - here.top)));
      to = beyond.filter(({ r }) => Math.abs(r.top - here.top) === rowGap)
        .sort((a, b) => Math.abs(a.r.left - here.left) - Math.abs(b.r.left - here.left))[0].i;
    } else return;
    event.preventDefault();
    setActive(to);
    cards[to].focus();
  }
  return (
    <section aria-labelledby={headId} className="example-list">
      <h2 id={headId} className="example-head">
        <button type="button" aria-expanded={open} aria-controls={regionId} onClick={() => onOpenChange(!open)}>
          <Icon name={open ? "chevron-down" : "chevron-right"} size={14} />
          Try an example <span className="example-count">({examples.length})</span>
        </button>
      </h2>
      <div role="status" className="example-note">{open ? note : ""}</div>
      <div id={regionId} hidden={!open} ref={regionRef}>
        <p id={hintId} className="sr-only">The arrow keys move between the examples; Enter or Space chooses one.</p>
        {EXAMPLE_GROUPS.filter(g => examples.some(ex => EXAMPLE_SUBJECTS[ex.subject].kind === g.kind)).map(g => {
          const gid = `${idPrefix}-group-${g.kind}`;
          return (
            <div key={g.kind} className="example-group">
              <div id={gid} className="example-group-label">{g.label}</div>
              <ul className="example-grid" aria-labelledby={gid} aria-describedby={hintId}>
                {inGroup(g).map(ex => {
                  const s = EXAMPLE_SUBJECTS[ex.subject], at = ordered.indexOf(ex);
                  return (
                    <li key={ex.key}>
                      <button type="button" className="example-card" data-example={ex.key} disabled={disabled}
                        tabIndex={at === active ? 0 : -1} onKeyDown={(e) => move(e, at)} onFocus={() => setActive(at)}
                        aria-current={ex.key === chosenKey ? "true" : undefined} onClick={() => onChoose(ex)}>
                        <span className="example-card-head">
                          <span className="example-name">{s.name}</span>
                          {showStandard && <span className="example-tag">{standardShort(ex.standard)}</span>}
                        </span>
                        <span className="example-card-body">
                          <span className="example-what">{exampleWhat(ex.subject)}</span>
                          {s.look && <span className="example-look">Look for: {s.look}</span>}
                          <span className="example-source">From {s.source}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      {children}
    </section>
  );
}

Object.assign(window, { EXAMPLE_SUBJECTS, exampleWhat, exampleTitle, ExampleList });
