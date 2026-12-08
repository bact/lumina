---
Created: 2026-10-20
Last-Modified: 2026-12-08
SPDX-FileContributor: Arthit Suriyawongkul
SPDX-FileCopyrightText: 2026-present Arthit Suriyawongkul
SPDX-FileType: DOCUMENTATION
SPDX-License-Identifier: CC0-1.0
---

# Lumina roadmap

A summary, not a copy: each item with more detail links to the note that holds
it. See also [design.md](design.md) (architecture), [demo.md](demo.md) (demo
guide) and [deployment-options.md](deployment-options.md).

## Done (2026-10-18 to 2026-10-21)

- [x] **Per-rule results** for NTIA, G7 SBOM for AI, CISA 2026, FSCT 2024 and
  BSI TR-03183-2, all from `ntia-conformance-checker`; a rule's evidence shows
  the SBOM elements and lines behind it.
- [x] **Three input screens**: Generate & check (a Git or Hugging Face URL),
  Upload SBOM and Import SARIF, with real example files and URLs, shown as a
  collapsible grid of cards.
- [x] **Git URLs handled by Pitloom** (#55): clone URLs and page URLs of
  GitHub, GitLab, Gitea/Forgejo/Codeberg, Bitbucket and SourceHut; redirects
  followed hop by hop through Lumina's SSRF guard; Pitloom's log lines reach
  the generator log.
- [x] **Generator log** and an SBOM source view (windowed for large files).
- [x] **Author and tool**: Pitloom Web is the SBOM's author (a software agent) and
  Pitloom its tool; needs Pitloom's software-agent supplier fix (#312).
- [x] **Accessibility rounds** on every screen (keyboard, screen reader,
  contrast), checked by `scripts/ui-smoke.mjs` and axe-core.
- [x] **Locales**: the app shell and each screen's heading in English, German,
  Japanese, Thai, French and Irish.
- [x] **Pinned**: Pitloom 0.25.2 and LicenseID 0.10.1 (PyPI) and the checker by commit (`2355afc`),
  so builds do not move.
- [x] **Internal docs in `working-docs/`**, user docs kept to `README.md` and
  `INSTALL.md`.

## Open

- [ ] **Check the demo on the real machine**: build the Docker images (never
  built where the demo guide was written), run `licenseid update`, and
  compare the counts in [demo.md](demo.md) with the app's. The counts were
  re-measured on 2026-10-28, and again on 2026-12-04 with Pitloom 0.25.2 and LicenseID 0.10.1,
  through the API (not Docker) with the licence database and the pinned
  checker.
- [ ] **Trust list for model files**: `LUMINA_TRUST_MODEL_FILES=1` trusts
  every repository, which suits a limited demo only. Planned instead: an
  operator-set list of patterns (never a request option), such as
  `github.com/PyThaiNLP/*` for every repository of a GitHub organisation or
  `gitlab.com/pythainlp/*` for a GitLab group, or one exact repository URL.
  A repository that matches gets `trust_model_files=True`; any other stays
  unread (listed and hashed). It needs the same URL parsing as the SSRF guard
  in `generate.py`, and a test per host that a pattern does not match a
  look-alike name (`github.com/PyThaiNLP-evil/x`).
- [ ] **Native-speaker review** of the Thai and Irish text and of the German
  and Japanese page titles.
- [ ] **Tag the checker pin** (`2355afc` has no tag and lives on unmerged
  checker branches); then move the pin to the tag.
- [ ] **More standards**: EU CRA, EO 14028, FDA PMP, ISO/IEC 5230. None is in
  the API; the steps to add one are in `AGENTS.md`, "Adding a standard".
- [ ] **Translate whole screens**, not only the shell and headings.
- [ ] **Stage 2 job queue** (a worker and Redis behind `JobQueue`): see
  [design.md](design.md#staged-backends).
- [ ] **Cloudflare**: designed, not built; the demo option is a static
  frontend on Cloudflare with the API elsewhere. See
  [design.md](design.md#cloudflare-designed-not-built).
- [x] **A non-GitHub example** in "Try an example":
  `gitlab.com/pythainlp/pythainlp` is a card now, run on a pre-0.21.0
  Pitloom commit (2026-10-27: 18 s, three ONNX models, G7 SBOM for AI 27 of 38
  rules present). More examples (the page forms of GitLab, Bitbucket and
  others) can be added now that 0.21.0 is out. An example must
  be a real run: the licence and the model format are read from the result, not
  from a list. Checked 2026-10-23 by running Pitloom's `loom project` on each:
  - **Usable:** `gitlab.com/pythainlp/pythainlp` (a GitLab mirror of PyThaiNLP):
    11 s, three ONNX models (`deepcut_onnx`, `thai2rom_encoder_onnx`,
    `thai2rom_decoder_onnx`), Apache-2.0.
  - **Usable as projects with no AI model:** `gitlab.com/ncz-os/mnemos-embedkit`
    (Apache-2.0, not MIT) and `gitlab.com/armbiant/yolo-ultralytics` (AGPL-3.0):
    neither repository holds a model file.
  - **Removed:** `gitlab.com/gitlab-org/spamcheck` (answers with a sign-in
    redirect: gone or private); the two Hugging Face Spaces of the first list
    (`kenhktsui/fasttext-language-identification`, `espnet/silero-vad`) do not
    exist.
  - **Added 2026-11-20 (Pitloom 0.24.0), one Git server each besides GitHub and
    GitLab:** Codeberg (`graemeconradie/olmocr`, `tazz4843/piper1-gpl`), Bitbucket
    (`andrewpeterson/amp`, `awetzel/halo_analysis`) and SourceHut
    (`~sircmpwn/core.sr.ht`), each a real run, none holding a model file. Tried and
    left out: `codeberg.org/entai2965/ocr_tools` (no `pyproject.toml`, `setup.cfg`
    or `setup.py`: Pitloom reads Python projects only), `bitbucket.org/presik/presik_pos`
    (asks for credentials: private or gone), and others on the same hosts
    that work but add little (`wjwillemse/nifigator`, `timcera/astronomia`,
    `zzzeek/mako`, three more `*.sr.ht` projects). Codeberg's search API
    refuses anonymous searches ("high influx of requests"), so the candidates came
    from a web search.
  - **Searched and not usable:** about 2,500 public GitLab projects, 180
    Codeberg repositories and 390 Hugging Face Spaces, for a Python project
    holding a model file in a package folder. Models kept in Git LFS are
    pointer files after the clone, and Spaces seldom have a `pyproject.toml`
    (Pitloom's note on Spaces: `working-docs/design/hugging-face-spaces-support.md`
    in its repository, PR #350).
- [ ] **A PyPI package as input** (`pypi.org/project/<name>`): waits for
  Pitloom's `loom pypi`, which is on its roadmap and not built (Pitloom #313).
