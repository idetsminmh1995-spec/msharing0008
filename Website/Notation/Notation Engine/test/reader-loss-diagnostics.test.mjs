import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import {
  midiToScoreWithDiagnostics,
  readAbc,
  readMei,
  readMidiFile,
  readMuseScore,
  readMusicFile,
} from "../dist/index.js";

const diagnostic = (result, code) => result.diagnostics.find((entry) => entry.code === code);

test("MuseScore names a spanner, articulation and ornament outside the model", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <Spanner type="LyricsLine" id="sp1"><next/></Spanner>
    <Chord id="ch1"><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note>
      <Articulation id="ar1"><subtype>articUnknown</subtype></Articulation>
      <Ornament id="or1"><subtype>ornamentUnknown</subtype></Ornament>
    </Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  assert.equal(diagnostic(result, "MUSESCORE_UNSUPPORTED_SPANNER")?.severity, "warning");
  assert.equal(diagnostic(result, "MUSESCORE_UNSUPPORTED_SPANNER")?.path, "sp1");
  assert.equal(diagnostic(result, "MUSESCORE_UNSUPPORTED_ARTICULATION")?.path, "ar1");
  assert.equal(diagnostic(result, "MUSESCORE_UNSUPPORTED_ORNAMENT")?.path, "or1");
});

test("MuseScore supported articulations do not warn", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note>
      <Articulation><subtype>articAccentAbove</subtype></Articulation>
      <Articulation><subtype>fermata</subtype></Articulation>
    </Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  assert.equal(result.diagnostics.some((entry) => entry.code.startsWith("MUSESCORE_UNSUPPORTED_")), false);
});

test("Guitar Pro 6+ non-numeric property and ignored RSE/effects/lyrics are reported", () => {
  const gpif = `<?xml version="1.0"?><GPIF><Score>
    <Track id="track1"><Name>Guitar</Name><Bar id="bar1"><Voice><Beat><Notes><Note id="note1">
      <String>0</String><Fret>0</Fret><Properties><Property name="Bend">full</Property></Properties>
    </Note></Notes></Beat></Voice></Bar></Track>
    <RSE/><Effects/><Lyrics>la</Lyrics><MasterBar id="mb1"/>
  </Score></GPIF>`;
  const result = readMusicFile(zipSync({ "score.gpif": strToU8(gpif) }), { filename: "score.gpx" });
  assert.equal(diagnostic(result, "GPIF_PROPERTY_VALUE_ASSUMED")?.severity, "warning");
  assert.equal(diagnostic(result, "GPIF_PROPERTY_VALUE_ASSUMED")?.path, "note1");
  assert.equal(diagnostic(result, "GPIF_RSE_IGNORED")?.severity, "info");
  assert.equal(diagnostic(result, "GPIF_EFFECTS_IGNORED")?.severity, "info");
  assert.equal(diagnostic(result, "GPIF_LYRICS_AS_TEXT")?.severity, "info");
});

test("MEI controls outside the model are reported with their xml:id", () => {
  const source = `<?xml version="1.0"?><mei><music><body><mdiv><score>
    <scoreDef meter.count="4" meter.unit="4"/>
    <section><measure n="1"><staff n="1"><layer>
      <note pname="C" oct="5" dur="4" xml:id="n1"/>
      <fermata xml:id="f1"/>
      <repeatMark xml:id="r1"/>
    </layer></staff></measure></section>
  </score></mdiv></body></music></mei>`;
  const result = readMei(source);
  assert.equal(diagnostic(result, "MEI_UNSUPPORTED_CONTROL")?.severity, "warning");
  assert.equal(diagnostic(result, "MEI_UNSUPPORTED_CONTROL")?.path, "f1");
});

test("ABC decorations and grace groups are reported, not silently skipped", () => {
  const source = `X:1\nT:Loss\nM:4/4\nL:1/4\nK:C\n!trill!C D {g}E F |]\n`;
  const result = readAbc(source);
  assert.equal(diagnostic(result, "ABC_UNSUPPORTED_DECORATION")?.severity, "warning");
  assert.equal(diagnostic(result, "ABC_UNSUPPORTED_GRACE")?.severity, "warning");
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].events.length, 4);
});

test("MIDI notation states that its preview is generated", () => {
  const bytes = new Uint8Array(readFileSync(fileURLToPath(new URL("./fixtures/simple.mid", import.meta.url))));
  const midi = readMidiFile(bytes).midi;
  assert.ok(midi !== undefined);
  const converted = midiToScoreWithDiagnostics(midi);
  assert.equal(diagnostic(converted, "MIDI_PREVIEW_APPROXIMATED")?.severity, "info");
});

test("supported inputs keep their warning set clean", () => {
  const abc = readAbc(`X:1\nT:Clean\nM:4/4\nL:1/4\nK:C\nC D E F |]\n`);
  assert.equal(abc.diagnostics.some((entry) => entry.code.startsWith("ABC_UNSUPPORTED_")), false);
  const mei = readMei(`<?xml version="1.0"?><mei><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"/><section><measure n="1"><staff n="1"><layer><note pname="C" oct="5" dur="4"/></layer></staff></measure></section></score></mdiv></body></music></mei>`);
  assert.equal(mei.diagnostics.some((entry) => entry.code.startsWith("MEI_UNSUPPORTED_")), false);
});
