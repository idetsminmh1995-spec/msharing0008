# Part W — Sequential AI Coding Prompts

ဤဖိုင်သည် `Notation Plan/PLAN.md` ၏ Part W.13 အတိုင်း AI coding agent ကို အဆင့်လိုက် အလုပ်ခိုင်းရန်ဖြစ်သည်။

## အသုံးပြုပုံ

1. Prompt 0 ကို အရင်ပေးပါ။
2. Agent က report ပြန်ပေးလာလျှင် report နှင့် actual diff/test evidence ကို စစ်ပါ။
3. Phase ၏ Gate မပြည့်သေးလျှင် အဲဒီ Phase ကိုပဲ ပြန်ပြင်ခိုင်းပါ။
4. Gate ပြည့်မှ နောက် Phase prompt ကို ပေးပါ။
5. Prompt အားလုံးကို တစ်ခါတည်း မပေးပါနှင့်။ Agent ကို Phase ကျော်လုပ်ခွင့် မပေးပါနှင့်။

## Shared rules — every phase must follow

- Repository: `idetsminmh1995-spec/msharing0008`
- Branch: `main` (သို့မဟုတ် user က သတ်မှတ်ပေးထားသော working branch)။
- Source of truth: `Website/Notation/Notation Plan/PLAN.md` — အထူးသဖြင့် Part W နှင့် W.13။
- Primary scope: `Website/Notation/Notation Engine/` နှင့် Part W အတွက် တိုက်ရိုက်လိုအပ်သော documentation/tests/build outputs သာ။
- Notation Lab UI, Video Engine, Sound Engine, host app နှင့် unrelated Website modules ကို မပြင်ရ။ W.12.4 အတွက် deployment reference ပြင်ရန် မဖြစ်မနေလိုလျှင် အနည်းဆုံး exact change ကို အရင်ရှင်းပြပါ။
- လက်ရှိ source ကို အရင်ဖတ်ပါ။ Plan ထဲက status ကို current implementation ဟု မျက်စိမှိတ်မယုံပါနှင့်။
- User မတောင်းဆိုလျှင် commit/push မလုပ်ပါနှင့်။
- Test ဖျက်ခြင်း၊ skip လုပ်ခြင်း၊ assertion လျှော့ခြင်းဖြင့် failure ကို မဖုံးကွယ်ရ။
- SoundFont/audio playback, MusicXML parser, OMR, export, ordinary text/lyrics rendering နှင့် unrelated working features များကို မဖျက်ရ။
- Phase တစ်ခုတည်းကိုသာ လုပ်ပါ။ နောက် Phase ကို မစတင်ပါနှင့်။
- အဆုံးတွင် changed files, tests/commands/results, unresolved issues, gate result နှင့် ဆက်လုပ်နိုင်/မနိုင်ကို ရှင်းလင်းစွာ report လုပ်ပါ။

---

## Prompt 0 — Baseline and dependency audit (audit only)

```text
You are working on the M Sharing Notation Engine.

Read and follow:
- Website/Notation/Notation Plan/PLAN.md
- Part W, especially W.12 and W.13 Phase 0

TASK: Perform Phase 0 only — baseline and full Bravura/font dependency audit.

Do not modify source code, tests, build scripts, assets, documentation, or configuration in this phase. This is an audit-only task.

1. Confirm repository, branch, HEAD commit, working-tree status, package manager, Node version, and available scripts.
2. Run or inspect the current verification baseline. If tests cannot run, state the exact blocker. Do not modify anything to make the baseline pass.
3. Search the entire relevant repository for Bravura, music-font, SMuFL private-use character, font metrics, font provider, font-face, font URL, and font-copy references.
4. Classify every meaningful result:
   a. production runtime artwork lookup
   b. metrics / anchors / engraving defaults
   c. ordinary text, lyrics, titles, chord letters, general typography
   d. CSS / browser font loading / font asset
   e. package, build, dist, website bundle, deployment copy
   f. tests, fixtures, generated docs, notices, historical notes
5. Trace real caller-to-output paths for renderNamedGlyph, requireGlyph, svgGlyphText, drawTextScaledGlyph, svgText, mixed-ink rendering, fontFamily/musicFont config, provider registration/reset, and any direct SMuFL character output.
6. Inspect Original Glyph inventory, registry, geometry, metrics provider, mapping coverage, renderer reachability, fontless tests, visual fixtures, and generated specimen/coverage reports.
7. Identify duplicate providers/tables/renderers, unreachable branches, obsolete config, stale scripts, and misleading documentation — but do not remove them.
8. Explicitly list systems that must be protected: ordinary text/lyrics, SoundFont/audio, MusicXML parsing, OMR, export, public API, and host integration.
9. Produce an audit matrix with: file, symbol/line, caller, runtime/build role, evidence, risk, proposed action, and required regression test.
10. End with a prioritized migration sequence and a Phase 0 gate decision.

STOP after the audit. Do not start Phase 1 or make edits.

Acceptance gate:
- Every production Bravura dependency has an identified caller and output path.
- Text-only and non-glyph dependencies are separated.
- Existing Original Glyph coverage and gaps are evidence-based.
- Baseline and blockers are documented.
- No files changed.
```

## Prompt 1 — Glyph inventory and coverage closure

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 1. Read the Phase 0 audit report, but verify all important findings against current source.

TASK: Perform Phase 1 only — reconcile the glyph inventory, mapping, renderer coverage, and required glyph gaps.

1. Compare Glyph-Inventory.md, Glyph-Coverage.md, Glyph-System.md, ORIGINAL_GLYPH_INVENTORY, geometry definitions, mapping tables, renderer call sites, MusicXML-Support.md, and tests.
2. Reconcile contradictory states: checklist marked complete without implementation, implementation present while checklist says missing, glyph defined but unreachable, mapping exists without geometry, and geometry exists without a real rendering context.
3. For every required supported symbol, record:
   - MusicXML source element/attribute or semantic source
   - stable internal GlyphId
   - optional SMuFL interoperability name
   - geometry definition
   - metrics/anchors required
   - supported render contexts
   - test fixture and expected SVG evidence
   - unsupported/diagnostic behavior, if applicable
4. Separate true glyph artwork from spans or layout primitives such as slurs, ties, beams, tuplets, hairpins, and pedal lines. Do not force non-glyph geometry into the glyph registry without a sound architectural reason.
5. Implement only genuinely missing Original Glyph geometry/mapping needed by the agreed required inventory. Reuse the existing Original Glyph architecture; do not create another glyph system.
6. Add/update focused unit and integration tests for every changed item.
7. Update inventory/coverage documentation only from verified source and tests.

Do not migrate production defaults, remove Bravura, change build/deployment assets, or perform broad cleanup in this phase.

STOP after Phase 1.

Acceptance gate:
- Every required production glyph has an explicit implemented or unsupported decision.
- Implemented glyphs have geometry, mapping, reachable render context, and tests.
- Unsupported symbols have stable diagnostics and are not falsely marked complete.
- Existing unrelated tests remain intact.
- Report exact changed files and test results.
```

## Prompt 2 — Original provider and metrics independence

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 2. Verify the Phase 1 result before proceeding.

TASK: Perform Phase 2 only — make the existing Original Glyph provider and metrics independent of Bravura while preserving the N.5 provider contract.

1. Read the N.5 MusicFontMetricsProvider contract and all implementations/callers.
2. Reuse that contract. Do not create a second metrics architecture or duplicate provider registry.
3. Make the M Sharing Original Glyph provider the deterministic production provider/default where this phase requires it, without yet removing unrelated legacy assets unless strictly necessary for a test.
4. Ensure Original metrics are derived from M Sharing-owned geometry or explicitly authored M Sharing values. Never copy, estimate from, rename, or transform Bravura metrics/anchors.
5. Audit advance width, side bearings, bounding boxes, baseline, ascent/descent, optical center, notehead/stem/beam anchors, accidental/articulation/dynamic anchors, and any span attachment metadata.
6. Test initialization order, registration, reset behavior, repeated renders, config isolation, and any shared mutable state.
7. Add tests proving Original rendering does not read Bravura JSON metadata, metrics, codepoints, or provider state.
8. Add layout regression tests for staff spacing, note spacing, accidental columns, stems/beams, collisions, skyline/system/page layout, cross-staff notation, tablature, and style overrides where relevant.

Do not remove the Bravura binary, CSS, website copy step, or perform dead-code cleanup in this phase.

STOP after Phase 2.

Acceptance gate:
- Original provider satisfies the existing N.5 contract.
- No Bravura-derived metric or anchor is used by Original rendering.
- Provider state is deterministic and tested.
- Layout regressions are not introduced.
```

## Prompt 3 — Production renderer migration to Original Glyphs

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 3. Verify Phases 1 and 2 before proceeding.

TASK: Perform Phase 3 only — migrate all supported production music-symbol rendering call sites to the existing Original Glyph registry and geometry.

1. Trace every music-symbol rendering call site, including noteheads, rests, clefs, accidentals, flags, articulations, dynamics, ornaments, time-signature digits, repeat dots, metronome marks, percussion, tablature, chord/mixed-ink notation, and any other currently supported symbol.
2. Route supported music symbols through the Original Glyph registry/geometry and existing renderer contract.
3. Original lookup must happen before any font-provider lookup. If an Original glyph exists, rendering must not call requireGlyph or request a font character.
4. Inspect mixed text/music rendering carefully. Music symbols must use Original geometry; ordinary prose, lyrics, titles, and chord letters must remain ordinary text.
5. Preserve current layout/engraving contracts, style overrides, stable SVG attributes, deterministic output, and public API.
6. Add integration tests that parse MusicXML, resolve semantic notation, map glyphs, layout, and render SVG.
7. Cover piano grand staff, drums/percussion, guitar/bass TAB, strings, generic pitched instruments, multiple parts/staves/voices, and representative dynamics/ornaments/repeats/time signatures.
8. Add a test that detects any supported music-symbol call site still bypassing the Original renderer.

Do not remove the Bravura font asset or perform broad cleanup in this phase.

STOP after Phase 3.

Acceptance gate:
- All supported production music-symbol call sites use Original artwork.
- Original glyph lookup works without requiring Bravura provider state.
- Text and lyric rendering remain correct.
- Unit, integration, and representative visual tests pass.
```

## Prompt 4 — Remove Bravura runtime fallback and provider coupling

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 4. Verify Phase 3 evidence before proceeding.

TASK: Perform Phase 4 only — remove Bravura from production runtime glyph lookup and fallback behavior.

1. Search all production runtime paths again; do not rely solely on the Phase 0 report.
2. Remove silent fallback from Original Glyph rendering to Bravura/font glyphs.
3. When a required or optional glyph is unsupported, preserve the established stable diagnostic and explicit unsupported behavior. Never silently omit it or substitute a misleading glyph.
4. Remove Bravura-specific provider defaults, metadata imports, codepoint/character dependencies, and obsolete glyph config options only after verifying no remaining caller.
5. Preserve N.5 public contracts if they are still used by other supported providers or API consumers. Do not break public API merely to remove Bravura.
6. Keep ordinary text fonts, lyrics, titles, chord letters, and general typography working.
7. Add fontless runtime tests with Bravura metadata/provider unavailable. Test all representative instrument families and mixed text/music rendering.
8. Confirm no production music-symbol path requests a Bravura character or depends on Bravura provider state.

Do not delete the WOFF2 asset or website deployment-copy step in this phase unless a test harness specifically needs a temporary isolated fixture. Do not perform unrelated cleanup.

STOP after Phase 4.

Acceptance gate:
- Production notation rendering works with Bravura runtime data unavailable.
- No silent Bravura fallback remains.
- Unsupported glyph diagnostics are stable.
- Ordinary text and lyrics still render.
- Public API and host contracts remain compatible.
```

## Prompt 5 — Remove Bravura assets and build/deployment coupling

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 5. Verify Phase 4 fontless runtime tests before proceeding.

TASK: Perform Phase 5 only — remove Bravura font assets and build/deployment dependencies.

1. Prove by tests that production rendering/build no longer requires Bravura WOFF2, JSON metrics/metadata, CSS font-face, runtime loader, or remote font request.
2. Identify every tracked and generated Bravura asset/reference in package assets, dist, website bundle, source maps, CSS, scripts, and deployment copy paths.
3. Remove the font binary and related copy/build steps only after the proof above passes.
4. Update sync-website-bundle.mjs and related tests so a clean checkout without Bravura succeeds.
5. Ensure clean build output, generated dist, website engine bundle, source maps, and deployment assets contain no Bravura binary, production metrics payload, font URL, or font request.
6. Update THIRD-PARTY-NOTICES.md and license/attribution files to reflect what is actually shipped. Do not remove notices for other dependencies.
7. Keep unrelated host application fonts/styles untouched. If an external deployment reference must change, explain the exact file and why it is required before changing it.

Do not perform broad dead-code cleanup in this phase.

STOP after Phase 5.

Acceptance gate:
- Clean checkout build and website bundle sync pass without Bravura assets.
- Generated/deployed engine output contains no Bravura binary or runtime dependency.
- Other third-party notices and ordinary typography are preserved.
```

## Prompt 6 — Dead, duplicate, misleading, and error-prone cleanup

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 6. Use the verified audit and completed migration results from Phases 0–5.

TASK: Perform Phase 6 only — clean up proven dead/duplicate/error-prone systems related to the glyph/font migration.

1. Re-audit candidate dead code, unreachable branches, unused exports, duplicate registry/provider/table/renderer, stale fallback, obsolete config options, stale generated artifacts, dead scripts, misleading comments/docs, and contradictory tests.
2. Before each removal, verify exact imports, callers, exports, package/build references, tests, public API use, and host integration use.
3. Remove only code proven dead or redundant. Prefer one clear source of truth over duplicate implementations.
4. For compatibility layers, add/verify migration tests before removing them.
5. Replace silent failures, stale defaults, invalid reset states, and contradictory config behavior with explicit diagnostics or documented behavior.
6. For every removal, record the reason, exact references checked, replacement path, and regression test.
7. Do not remove or refactor SoundFont/audio playback, MusicXML parser, OMR, export, ordinary text/lyrics rendering, or unrelated working systems.
8. Do not make broad architecture changes or public API breaking changes. Stop and report if a breaking change appears necessary.

STOP after Phase 6.

Acceptance gate:
- Every removed item has evidence that it is unused/redundant and a regression test or justified test update.
- No unrelated feature is removed.
- Public API/host integration remains intact.
- Full verification passes.
```

## Prompt 7 — Full acceptance, visual QA, documentation, and release evidence

```text
You are working on the M Sharing Notation Engine.

Follow PLAN.md Part W and W.13 Phase 7. Verify the actual source and diffs from Phases 0–6.

TASK: Perform Phase 7 only — final acceptance and evidence. Do not add new features or begin unrelated refactoring.

1. Run from a clean checkout/environment: npm ci, typecheck, lint, format:check, docs:check, fixtures:check, glyphs:check, full npm run verify, website bundle sync/check, and browser/visual tests.
2. Run a fontless acceptance test where Bravura WOFF2, Bravura metadata/metrics, and Bravura CSS/font-face are unavailable.
3. Exercise parse → semantic mapping → layout → SVG render → export using representative fixtures for piano grand staff, drums/percussion, guitar/bass TAB, strings, generic pitched instruments, multi-staff/voice, dynamics, ornaments, repeats, time signatures, chord symbols, and mixed text/music.
4. Inspect browser screenshots and output for readability, baseline, alignment, spacing, clipping, collisions, dark/light background, zoom/DPI, print scale, SVG/PDF export.
5. Compare performance with the recorded baseline: render duration, SVG node count, memory, bundle size, and cache behavior. Explain any regression.
6. Scan clean build and deployment outputs. Produce machine-readable evidence that Bravura production dependency, binary, font request, and runtime reference count are zero. Separate historical documentation mentions from runtime/build references.
7. Update Glyph-System.md, Glyph-Inventory.md, Glyph-Coverage.md, MusicXML-Support.md, API docs, THIRD-PARTY-NOTICES.md, and release notes only where the actual implementation requires it.
8. Reconcile every Part W checklist item with source, tests, clean build, browser/visual QA, and CI evidence. Do not mark any item complete based only on an old session note.
9. Do not claim Part W complete if any mandatory gate is missing or any required supported notation fails.

STOP after Phase 7 and provide a final acceptance report.

Acceptance gate:
- All required supported notation renders without Bravura.
- Clean verification and deployment build pass.
- Browser/visual/export and performance evidence is recorded.
- Documentation and checklists match current code.
- Part W status is Complete only if every mandatory criterion is satisfied; otherwise report exact remaining blockers.
```

---

## Agent report template (required after every phase)

```text
PHASE:
STATUS: PASS / FAIL / BLOCKED

Branch and commit:
Working-tree status before/after:

Files inspected:
Files changed:
Files removed:

Implementation summary:
Tests/commands executed:
Exact results:

Acceptance gate:
- [ ] item — evidence
- [ ] item — evidence

Known issues / unresolved risks:
Protected systems checked:
Can the next phase start? YES / NO

If NO, state the exact work required to close this phase. Do not begin the next phase.
```
