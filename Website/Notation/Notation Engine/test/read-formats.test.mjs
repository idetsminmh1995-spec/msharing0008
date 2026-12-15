import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import { buildPlaybackTimeline, exportMusicXml, layoutScore, midiToScore, midiToScoreWithDiagnostics, readAbc, readMei, readMidiFile, readMscz, readMuseScore, readMusicFile, readMusicXml } from "../dist/index.js";

const abc = readFileSync(fileURLToPath(new URL("./fixtures/simple.abc", import.meta.url)), "utf8");
const mei = readFileSync(fileURLToPath(new URL("./fixtures/simple.mei", import.meta.url)), "utf8");
const mscx = readFileSync(fileURLToPath(new URL("./fixtures/simple.mscx", import.meta.url)), "utf8");

function midiBytes() {
  const bytes = [];
  const u16 = (value) => { bytes.push((value >> 8) & 255, value & 255); };
  const u32 = (value) => { bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255); };
  const track = [
    0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
    0x00, 0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08,
    0x00, 0xff, 0x59, 0x02, 0x01, 0x00,
    0x00, 0x90, 0x3c, 0x64,
    0x60, 0x80, 0x3c, 0x40,
    0x00, 0xff, 0x2f, 0x00,
  ];
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(96);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  return new Uint8Array(bytes);
}

test("ABC reads headers, notes, octaves, and durations", () => {
  const result = readAbc(abc);
  assert.equal(result.format, "abc");
  assert.equal(result.score.title, "ABC Tune");
  assert.equal(result.score.composer, "ABC Composer");
  const measures = result.score.parts[0].staves[0].measures;
  assert.equal(measures.length, 2);
  assert.equal(measures[0].attributes.key.fifths, 1);
  assert.equal(measures[0].attributes.time.beats, 4);
  assert.equal(measures[0].attributes.tempo.beatsPerMinute, 120);
  assert.equal(measures[0].voices[0].events.length, 8);
  assert.equal(measures[0].voices[0].events[0].writtenDuration.base, 8);
  assert.equal(measures[0].voices[0].events[0].pitch.octave, 4);
  assert.equal(measures[1].voices[0].events[0].pitch.octave, 5);
  assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
});

test("MEI reads scoreDef, staffDef, notes, and rests", () => {
  const result = readMei(mei);
  assert.equal(result.format, "mei");
  assert.equal(result.score.title, "MEI Tune");
  assert.equal(result.score.composer, "MEI Composer");
  const measure = result.score.parts[0].staves[0].measures[0];
  assert.equal(measure.attributes.key.fifths, 1);
  assert.equal(measure.attributes.time.beats, 4);
  assert.equal(measure.attributes.clef.sign, "G");
  assert.equal(measure.voices[0].events.length, 3);
  assert.equal(measure.voices[0].events[2].kind, "rest");
  assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
});

test("MuseScore MSCX/MSCZ reads chords, rests, lyrics, and tpc spelling", () => {
  const result = readMuseScore(mscx);
  assert.equal(result.format, "mscx");
  assert.equal(result.score.title, "MuseScore Tune");
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 3);
  assert.equal(events[0].kind, "note");
  assert.equal(events[0].lyrics[0].text, "la");
  assert.equal(events[2].kind, "chord");
  assert.deepEqual(events[2].tones.map((tone) => tone.pitch.step), ["D", "E"]);
  const zip = zipSync({ "score.mscx": strToU8(mscx) });
  const zipped = readMscz(zip);
  assert.equal(zipped.format, "mscz");
  assert.equal(zipped.score.title, "MuseScore Tune");
});

test("MuseScore tpc accidentals keep the written octave and sounding pitch", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>59</pitch><tpc>7</tpc></Note></Chord><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>26</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].pitch, { step: "C", alter: -1, octave: 4 });
  assert.deepEqual(events[1].pitch, { step: "B", alter: 1, octave: 3 });
  const notes = buildPlaybackTimeline(result.score).notes.map((note) => note.midiNote).sort((left, right) => left - right);
  assert.deepEqual(notes, [59, 60]);
  const exported = exportMusicXml(result.score).text;
  assert.match(exported, /<step>C<\/step><alter>-1<\/alter><octave>4<\/octave>/);
  assert.match(exported, /<step>B<\/step><alter>1<\/alter><octave>3<\/octave>/);
});

test("MIDI reads tempo, time, key, and note on/off pairs", () => {
  const result = readMidiFile(midiBytes());
  assert.equal(result.format, "midi");
  assert.equal(result.midi.format, 0);
  assert.equal(result.midi.ticksPerQuarter, 96);
  assert.equal(result.midi.notes.length, 1);
  assert.equal(result.midi.notes[0].note, 60);
  assert.equal(result.midi.notes[0].startTick, 0);
  assert.equal(result.midi.notes[0].endTick, 96);
  assert.equal(result.midi.tempos[0].microsecondsPerQuarter, 500000);
  assert.deepEqual(result.midi.timeSignatures[0], { tick: 0, numerator: 4, denominator: 4 });
  assert.deepEqual(result.midi.keySignatures[0], { tick: 0, fifths: 1, mode: "major" });
});

test("readMusicFile dispatches ABC, MEI, MSCX, MSCZ, and MIDI", () => {
  assert.equal(readMusicFile(new TextEncoder().encode(abc), { filename: "tune.abc" }).format, "abc");
  assert.equal(readMusicFile(new TextEncoder().encode(mei), { filename: "tune.mei" }).format, "mei");
  assert.equal(readMusicFile(new TextEncoder().encode(mscx), { filename: "tune.mscx" }).format, "mscx");
  assert.equal(readMusicFile(zipSync({ "score.mscx": strToU8(mscx) }), { filename: "tune.mscz" }).format, "mscz");
  assert.equal(readMusicFile(midiBytes(), { filename: "tune.mid" }).format, "midi");
});

test("MusicXML honors tuplet bracket=\"no\"", () => {
  const source = `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>12</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>eighth</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification><notations><tuplet type="start" bracket="no"/></notations></note>
    <note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>eighth</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification></note>
    <note><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>eighth</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification><notations><tuplet type="stop"/></notations></note>
  </measure></part></score-partwise>`;
  const result = readMusicXml(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].writtenDuration.tuplet, { actual: 3, normal: 2, bracket: false });
  const layout = layoutScore(result.score);
  assert.equal(layout.tuplets.length, 1);
  assert.equal(layout.tuplets[0].bracket, false);
});

test("MEI reads beams, tuplets, lyrics and slur ends", () => {
  const source = `<?xml version="1.0"?><mei><meiHead><titleStmt><title>MEI Tune</title></titleStmt></meiHead><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"/><section><measure n="1"><staff n="1"><layer><tuplet num="3" numbase="2"><beam><note pname="C" oct="5" dur="8" slur="i"><verse n="1"><syl>la</syl></verse></note><note pname="D" oct="5" dur="8"/><note pname="E" oct="5" dur="8" slur="t"/></beam></tuplet></layer></staff></measure></section></score></mdiv></body></music></mei>`;
  const result = readMei(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 3);
  assert.deepEqual(events[0].writtenDuration.tuplet, { actual: 3, normal: 2 });
  assert.match(events[0].beam, /^mei-beam-1:/);
  assert.equal(events[0].lyrics[0].text, "la");
  assert.equal(events[0].slur.start, true);
  assert.equal(events[2].slur.stop, true);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_MEI_TUPLET"), false);
});

test("MuseScore reads tuplets and grace notes", () => {
  const source = `<?xml version="1.0"?><museScore><Score><metaTag name="workTitle">MuseScore Tuplets</metaTag><Staff id="1"><Measure number="1"><voice><Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><Chord><durationType>eighth</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord><Chord><durationType>eighth</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord><Chord><durationType>eighth</durationType><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord></Tuplet><Chord><grace8/><durationType>eighth</durationType><Note><pitch>65</pitch><tpc>13</tpc></Note></Chord><Chord><durationType>quarter</durationType><Note><pitch>67</pitch><tpc>15</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 5);
  assert.deepEqual(events[0].writtenDuration.tuplet, { actual: 3, normal: 2 });
  assert.equal(events[3].grace, true);
  assert.equal(events[4].grace, undefined);
  assert.deepEqual(events[3].position, events[4].position);
});

test("MEI control-event slurs attach to their target notes", () => {
  const source = `<?xml version="1.0"?><mei><meiHead><titleStmt><title>MEI Spanner</title></titleStmt></meiHead><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"/><section><measure n="1"><staff n="1"><layer><note xml:id="n1" pname="C" oct="5" dur="4"/><note xml:id="n2" pname="D" oct="5" dur="4"/></layer></staff></measure></section><control><slur startid="#n1" endid="#n2"/></control></score></mdiv></body></music></mei>`;
  const result = readMei(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].slur.start, true);
  assert.equal(events[1].slur.stop, true);
});

test("MuseScore clef types keep C-clef lines and octave changes", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><Clef><concertClefType>C4</concertClefType></Clef><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure><Measure number="2"><Clef><concertClefType>F8vb</concertClefType></Clef><voice><Chord><durationType>quarter</durationType><Note><pitch>48</pitch><tpc>14</tpc></Note></Chord></voice></Measure><Measure number="3"><Clef><concertClefType>G8va</concertClefType></Clef><voice><Chord><durationType>quarter</durationType><Note><pitch>72</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const measures = readMuseScore(source).score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].attributes.clef, { sign: "C", line: 4 });
  assert.deepEqual(measures[1].attributes.clef, { sign: "F", line: 4, octaveChange: -1 });
  assert.deepEqual(measures[2].attributes.clef, { sign: "G", line: 2, octaveChange: 1 });
});

test("MuseScore prefers the written clef over the concert clef", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><Clef><clefType>G8vb</clefType><concertClefType>G</concertClefType></Clef><voice><Chord><durationType>quarter</durationType><Note><pitch>40</pitch><tpc>18</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const clef = readMuseScore(source).score.parts[0].staves[0].measures[0].attributes.clef;
  assert.deepEqual(clef, { sign: "G", line: 2, octaveChange: -1 });
});

test("MuseScore reads composer metadata", () => {
  const source = `<?xml version="1.0"?><museScore><Score><metaTag name="workTitle">Title</metaTag><metaTag name="composer">Composer</metaTag><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  assert.equal(result.score.composer, "Composer");
});

test("MEI control-event ties attach to their target notes", () => {
  const source = `<?xml version="1.0"?><mei><meiHead><titleStmt><title>MEI Tie</title></titleStmt></meiHead><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"/><section><measure n="1"><staff n="1"><layer><note xml:id="n1" pname="C" oct="5" dur="4"/><note xml:id="n2" pname="C" oct="5" dur="4"/></layer></staff></measure></section><control><tie startid="#n1" endid="#n2"/></control></score></mdiv></body></music></mei>`;
  const result = readMei(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].tie.start, true);
  assert.equal(events[1].tie.stop, true);
});

test("MuseScore reads subtitle, lyricist and copyright metadata", () => {
  const source = `<?xml version="1.0"?><museScore><Score><metaTag name="workTitle">Title</metaTag><metaTag name="subtitle">Subtitle</metaTag><metaTag name="composer">Composer</metaTag><metaTag name="lyricist">Lyricist</metaTag><metaTag name="copyright">Copyright</metaTag><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  assert.equal(result.score.subtitle, "Subtitle");
  assert.equal(result.score.lyricist, "Lyricist");
  assert.equal(result.score.copyright, "Copyright");
});

test("MuseScore reads layout breaks and multi-measure rests", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><LayoutBreak><subtype>line</subtype></LayoutBreak><voice><Rest><durationType>measure</durationType></Rest></voice></Measure><Measure number="2"><multiMeasureRest>4</multiMeasureRest><LayoutBreak><subtype>page</subtype></LayoutBreak><voice><Rest><durationType>measure</durationType></Rest></voice></Measure></Staff></Score></museScore>`;
  const measures = readMuseScore(source).score.parts[0].staves[0].measures;
  assert.equal(measures[0].layoutBreak, "system");
  assert.equal(measures[1].multiMeasureRest, 4);
  assert.equal(measures[1].layoutBreak, "page");
});

test("MEI reads a multi-measure rest", () => {
  const source = `<?xml version="1.0"?><mei xmlns="http://www.music-encoding.org/ns/mei"><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"><staffDef n="1" clef.shape="G" clef.line="2"/></scoreDef><section><measure n="1"><staff n="1"><layer n="1"><multiRest num="4"/></layer></staff></measure></section></score></mdiv></body></music></mei>`;
  const measure = readMei(source).score.parts[0].staves[0].measures[0];
  assert.equal(measure.multiMeasureRest, 4);
});

test("MuseScore chords without a Tremolo element do not gain a tremolo", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord><Rest><durationType>quarter</durationType></Rest></voice></Measure></Staff></Score></museScore>`;
  const events = readMuseScore(source).score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].tremolo, undefined);
  assert.equal(events[1].tremolo, undefined);
});

test("MuseScore Tremolo without a subtype is not invented", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Tremolo/><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const event = readMuseScore(source).score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.equal(event.tremolo, undefined);
});

test("MuseScore reads arpeggio and single tremolo", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Arpeggio><subtype>2</subtype></Arpeggio><Tremolo><subtype>2</subtype></Tremolo><Note><pitch>60</pitch><tpc>14</tpc></Note><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const event = result.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.arpeggio, { direction: "down" });
  assert.deepEqual(event.tremolo, { marks: 3, type: "single" });
});

test("MEI control events read arpeggio, glissando and tremolo", () => {
  const source = `<?xml version="1.0"?><mei><meiHead><titleStmt><title>MEI Controls</title></titleStmt></meiHead><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"/><section><measure n="1"><staff n="1"><layer><note xml:id="n1" pname="C" oct="5" dur="4"/><note xml:id="n2" pname="D" oct="5" dur="4"/><note xml:id="n3" pname="E" oct="5" dur="4"/><note xml:id="n4" pname="F" oct="5" dur="4"/></layer></staff></measure></section><control><arpeg plist="#n1 #n2"/><gliss startid="#n2" endid="#n3"/><trem startid="#n3" endid="#n4"/></control></score></mdiv></body></music></mei>`;
  const events = readMei(source).score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].arpeggio, { direction: "up" });
  assert.deepEqual(events[1].glissando, { type: "start", lineType: "solid" });
  assert.deepEqual(events[2].glissando, { type: "stop" });
  assert.deepEqual(events[2].tremolo, { marks: 3, type: "start" });
  assert.deepEqual(events[3].tremolo, { marks: 3, type: "stop" });
});

test("MuseScore reads glissando, ottava and pedal spanners", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice><Spanner type="Ottava"><Ottava><subtype>8vb</subtype></Ottava><next><location><measures>1</measures></location></next></Spanner><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc><Spanner type="Glissando"><Glissando><text>slide</text></Glissando><next><location><fractions>1/4</fractions></location></next></Spanner></Note></Chord></voice></Measure><Measure number="2"><voice><Spanner type="Ottava"><prev><location><measures>-1</measures></location></prev></Spanner><Spanner type="Pedal"><Pedal><beginText>Ped.</beginText></Pedal><next><location><fractions>1/2</fractions></location></next></Spanner><Chord><durationType>half</durationType><Note><pitch>60</pitch><tpc>14</tpc><Spanner type="Glissando"><prev><location><fractions>-1/4</fractions></location></prev></Spanner></Note></Chord><Spanner type="Pedal"><prev><location><fractions>-1/2</fractions></location></prev></Spanner></voice></Measure></Staff></Score></museScore>`;
  const measures = readMuseScore(source).score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].directions?.[0].octaveShift, { type: "down", size: 8 });
  assert.deepEqual(measures[0].voices[0].events[0].glissando, { type: "start", lineType: "solid", text: "slide" });
  assert.deepEqual(measures[1].directions?.map((direction) => direction.kind), ["ottava", "pedal", "pedal"]);
  assert.deepEqual(measures[1].directions?.[0].octaveShift, { type: "stop", size: 8 });
  assert.deepEqual(measures[1].directions?.[1].pedal, { type: "start" });
  assert.deepEqual(measures[1].directions?.[2].pedal, { type: "stop" });
  assert.deepEqual(measures[1].voices[0].events[0].glissando, { type: "stop", lineType: "solid" });
});

test("MEI control events read hairpin, octave and pedal directions", () => {
  const source = `<?xml version="1.0"?><mei><meiHead><titleStmt><title>MEI Directions</title></titleStmt></meiHead><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"/><section><measure n="1"><staff n="1"><layer><note xml:id="n1" pname="C" oct="5" dur="4"/><note xml:id="n2" pname="D" oct="5" dur="4"/><note xml:id="n3" pname="E" oct="5" dur="4"/><note xml:id="n4" pname="F" oct="5" dur="4"/></layer></staff></measure></section><control><hairpin form="cres" startid="#n1" endid="#n3"/><octave dis="8" dis.place="below" startid="#n1" endid="#n4"/><pedal startid="#n2" endid="#n4"/></control></score></mdiv></body></music></mei>`;
  const directions = readMei(source).score.parts[0].staves[0].measures[0].directions ?? [];
  assert.deepEqual(directions.map((direction) => [direction.kind, direction.value]), [
    ["hairpin", "crescendo"], ["ottava", "8vb"], ["pedal", "Ped."], ["hairpin", "stop"], ["ottava", "8"], ["pedal", "*"],
  ]);
  assert.deepEqual(directions[1].octaveShift, { type: "down", size: 8 });
  assert.deepEqual(directions[5].pedal, { type: "stop" });
});

test("MusicXML reads figured bass figures", () => {
  const source = `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><harmony><figured-bass><figure><figure-number>6</figure-number></figure><figure><figure-number>4</figure-number><suffix>#</suffix></figure></figured-bass></harmony><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note></measure></part></score-partwise>`;
  const result = readMusicFile(new TextEncoder().encode(source), { filename: "score.musicxml" });
  const figured = result.score?.parts[0].staves[0].measures[0].figuredBass;
  assert.deepEqual(figured?.map((entry) => [entry.value, entry.placement]), [["6 4#", "below"]]);
});


function midiWithTrack(track, division = 96) {
  const bytes = [];
  const u16 = (value) => { bytes.push((value >> 8) & 255, value & 255); };
  const u32 = (value) => { bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255); };
  bytes.push(0x4d, 0x54, 0x68, 0x64); u32(6); u16(0); u16(1); u16(division);
  bytes.push(0x4d, 0x54, 0x72, 0x6b); u32(track.length); bytes.push(...track);
  return new Uint8Array(bytes);
}

test("ABC keeps meter, minor key, accidental state, ties and chord tones", () => {
  const result = readAbc("X:1\nM:4/0\nL:1/4\nK:Dm\n^F F =F F|C- C|[CEG]|");
  assert.equal(result.score.parts[0].staves[0].measures[0].attributes.time.beats, 4);
  assert.equal(result.score.parts[0].staves[0].measures[0].attributes.key.fifths, -1);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "ABC_INVALID_METER"));
  const first = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(first.map((event) => event.pitch.alter), [1, 1, 0, 0]);
  const second = result.score.parts[0].staves[0].measures[1].voices[0].events;
  assert.equal(second[0].tie.start, true);
  assert.equal(second[1].tie.stop, true);
  const chord = result.score.parts[0].staves[0].measures[2].voices[0].events[0];
  assert.equal(chord.kind, "chord");
  assert.equal(chord.tones.length, 3);
});

test("MuseScore ties keep their start and stop roles", () => {
  const source = `<museScore version="4.0"><Score><Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><Tie><startNote>1</startNote></Tie></Note></Chord><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><Tie><endNote>1</endNote></Tie></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].tie.start, true);
  assert.equal(events[0].tie.stop, undefined);
  assert.equal(events[1].tie.stop, true);
  assert.equal(events[1].tie.start, undefined);
});

test("MIDI overlapping notes pair in FIFO order and direct reads enforce maxBytes", () => {
  const overlapping = midiWithTrack([
    0x00, 0x90, 0x3c, 0x64,
    0x0a, 0x90, 0x3c, 0x5a,
    0x0a, 0x80, 0x3c, 0x40,
    0x0a, 0x80, 0x3c, 0x40,
    0x00, 0xff, 0x2f, 0x00,
  ]);
  const result = readMidiFile(overlapping);
  assert.equal(result.midi.notes.length, 2);
  assert.deepEqual(result.midi.notes.map((note) => [note.startTick, note.endTick]), [[0, 20], [10, 30]]);
  assert.equal(readMidiFile(overlapping, { maxBytes: 1 }).diagnostics[0].code, "FILE_TOO_LARGE");
});

test("MIDI key and tempo changes split measures and use the latest event", () => {
  const midi = {
    format: 0, ticksPerQuarter: 96, tracks: [{ index: 0, eventCount: 1 }],
    notes: [{ track: 0, channel: 0, note: 60, velocity: 100, startTick: 0, endTick: 384 }],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }, { tick: 48, microsecondsPerQuarter: 250000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [{ tick: 0, fifths: 0, mode: "major" }, { tick: 48, fifths: 2, mode: "major" }],
  };
  const score = midiToScore(midi);
  const measures = score.parts[0].staves[0].measures;
  assert.ok(measures.length >= 2);
  assert.equal(measures[1].attributes.key.fifths, 2);
  assert.equal(measures[1].attributes.tempo.beatsPerMinute, 240);
});

test("MXL archives enforce expanded-size and entry-count limits", () => {
  const xml = "<score-partwise><part-list/><part id=\"P1\"><measure number=\"1\"/></part></score-partwise>";
  const archive = zipSync({ "score.musicxml": strToU8(xml) });
  const expanded = readMusicFile(archive, { filename: "score.mxl", maxExpandedBytes: 10 });
  assert.equal(expanded.diagnostics[0].code, "MXL_TOO_LARGE");
  const many = zipSync({ "a.txt": strToU8("a"), "b.txt": strToU8("b"), "score.musicxml": strToU8(xml) });
  const entries = readMusicFile(many, { filename: "score.mxl", maxArchiveEntries: 1 });
  assert.equal(entries.diagnostics[0].code, "MXL_TOO_LARGE");
  const mscz = zipSync({ "score.mscx": strToU8(mscx) });
  assert.equal(readMscz(mscz, { maxExpandedBytes: 10 }).diagnostics[0].code, "MSCZ_TOO_LARGE");
});

test("MuseScore keeps direct multi-voice tracks and measure-relative ticks", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Division>480</Division><Staff id="1">
    <Measure number="1"><TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <track>1</track><tick>0</tick>
      <Chord><durationType>whole</durationType><Note><pitch>36</pitch><tpc>14</tpc></Note></Chord>
    </Measure>
    <Measure number="2">
      <Chord><durationType>whole</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <track>1</track><tick>1920</tick>
      <Chord><durationType>whole</durationType><Note><pitch>36</pitch><tpc>14</tpc></Note></Chord>
    </Measure>
  </Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const measures = result.score.parts[0].staves[0].measures;
  assert.equal(measures[0].voices.length, 2);
  assert.equal(measures[0].voices[1].events[0].position.numerator, 0);
  assert.equal(measures[1].voices[1].events[0].position.numerator, 0);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "MEASURE_OVERFLOW"), false);
});

test("MuseScore reads a measure rest at the nested time signature's length", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>3</sigN><sigD>4</sigD></TimeSig>
    <Rest><durationType>measure</durationType></Rest>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const measure = result.score.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.length, { numerator: 3, denominator: 4 });
  assert.deepEqual(measure.voices[0].events[0].duration, { numerator: 3, denominator: 4 });
  assert.equal(measure.voices[0].events[0].durationStated, true);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "DURATION_MISMATCH" || diagnostic.code === "MEASURE_OVERFLOW"), false);
});

test("MuseScore grace variants do not advance the cursor", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    <Chord><durationType>16th</durationType><acciaccatura/><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord>
    <Chord><durationType>16th</durationType><grace16after/><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord>
    <Chord><durationType>quarter</durationType><Note><pitch>65</pitch><tpc>13</tpc></Note></Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 4);
  assert.equal(events[1].grace, true);
  assert.equal(events[2].grace, true);
  assert.deepEqual(events[1].position, { numerator: 1, denominator: 4 });
  assert.deepEqual(events[3].position, { numerator: 1, denominator: 4 });
});

test("MuseScore uses a stated duration for tremolo-style written values", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <Chord><durationType>half</durationType><duration>1/4</duration><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    <Rest><durationType>quarter</durationType></Rest>
    <Rest><durationType>half</durationType></Rest>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const event = result.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.duration, { numerator: 1, denominator: 4 });
  assert.equal(event.writtenDuration.base, 2);
  assert.equal(event.durationStated, true);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "DURATION_MISMATCH"), false);
});

test("MuseScore 4 tuplet markers apply to the following chords", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <Tuplet><normalNotes>2</normalNotes><actualNotes>3</actualNotes><baseNote>half</baseNote></Tuplet>
    <Chord><durationType>half</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    <Chord><durationType>half</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord>
    <Chord><durationType>half</durationType><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord>
    <endTuplet/>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events[0].writtenDuration.tuplet, { actual: 3, normal: 2 });
  assert.deepEqual(events[0].duration, { numerator: 1, denominator: 3 });
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "MEASURE_OVERFLOW"), false);
});

test("MuseScore ties and slurs cross voices when the file says so", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1">
    <Measure number="1"><TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
      <Chord><durationType>quarter</durationType><Slur type="start" id="9"/><Note><Tie id="7"/><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    </Measure>
    <Measure number="2">
      <Chord><durationType>whole</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <track>1</track><tick>1920</tick>
      <Chord><durationType>whole</durationType><Slur type="stop" id="9"/><Note><endSpanner id="7"/><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    </Measure>
  </Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const layout = layoutScore(result.score);
  assert.equal(layout.diagnostics.some((diagnostic) => diagnostic.code === "UNMATCHED_TIE_START" || diagnostic.code === "UNMATCHED_SLUR_START"), false);
});

test("MusicXML wedge dashes are a supported continuation, not an unsupported direction", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>
    <direction><direction-type><wedge type="crescendo"/></direction-type></direction>
    <direction><direction-type><dashes type="continue"/></direction-type></direction>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
  </measure></part></score-partwise>`;
  const result = readMusicXml(source);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_DIRECTION"), false);
});

test("MuseScore chord slurs survive the chord path", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <Chord><durationType>quarter</durationType><Slur type="start" id="11"/><Note><pitch>60</pitch><tpc>14</tpc></Note><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord>
    <Chord><durationType>quarter</durationType><Slur type="stop" id="11"/><Note><pitch>62</pitch><tpc>16</tpc></Note><Note><pitch>65</pitch><tpc>13</tpc></Note></Chord>
    <Rest><durationType>half</durationType></Rest>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].slur.start, true);
  assert.equal(events[1].slur.stop, true);
});

test("MusicXML explicit beams keep separate groups in one measure", () => {
  const notes = [
    ["C", "begin"], ["D", "continue"], ["E", "continue"], ["F", "end"],
    ["G", "begin"], ["A", "continue"], ["B", "continue"], ["C", "end"],
  ].map(([step, state], index) => `<note><pitch><step>${step}</step><octave>${index === 7 ? 5 : 4}</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><beam number="1">${state}</beam></note>`).join("");
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>${notes}</measure></part></score-partwise>`;
  const result = readMusicXml(source);
  const layout = layoutScore(result.score);
  assert.equal(layout.beams.length, 2);
  assert.deepEqual(layout.beams.map((beam) => beam.eventIds.length), [4, 4]);
});

test("MusicXML reports unsupported articulations and noteheads instead of drawing a generic mark", () => {
  const articulation = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><articulations><other-articulation>custom</other-articulation></articulations></notations></note></measure></part></score-partwise>`;
  const articulationResult = readMusicXml(articulation);
  assert.equal(articulationResult.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_ARTICULATION"), true);
  assert.equal(articulationResult.score.parts[0].staves[0].measures[0].voices[0].events[0].articulations, undefined);

  const notehead = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notehead>rectangle</notehead></note></measure></part></score-partwise>`;
  const noteheadResult = readMusicXml(notehead);
  assert.equal(noteheadResult.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_NOTEHEAD"), true);
});

test("MuseScore hairpin spanners become a drawn crescendo", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1">
    <Measure number="1"><voice><TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
      <Spanner type="HairPin"><HairPin><subtype>0</subtype><placement>above</placement></HairPin><next><location><measures>1</measures></location></next></Spanner>
      <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord>
      <Chord><durationType>quarter</durationType><Note><pitch>65</pitch><tpc>13</tpc></Note></Chord>
    </voice></Measure>
    <Measure number="2"><voice>
      <Spanner type="HairPin"><prev><location><measures>-1</measures></location></prev></Spanner>
      <Chord><durationType>whole</durationType><Note><pitch>67</pitch><tpc>15</tpc></Note></Chord>
    </voice></Measure>
  </Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const layout = layoutScore(result.score);
  assert.equal(layout.hairpins.length, 1);
  assert.equal(layout.hairpins[0].kind, "crescendo");
});

test("MuseScore tempo and dynamic directions reach attributes and layout", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <Tempo><tempo>2</tempo><text>Allegro</text></Tempo>
    <Dynamic><subtype>mf</subtype><placement>below</placement></Dynamic>
    <Dynamic><subtype>other-dynamics</subtype><text>espress.</text></Dynamic>
    <Chord><durationType>whole</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const measure = result.score.parts[0].staves[0].measures[0];
  assert.equal(measure.attributes.tempo.beatsPerMinute, 120);
  assert.deepEqual(measure.directions.map((direction) => [direction.kind, direction.value, direction.placement]), [["dynamic", "mf", "below"], ["dynamic", "espress.", undefined]]);
  const layout = layoutScore(result.score);
  assert.equal(layout.symbols.some((symbol) => symbol.kind === "dynamic" && symbol.glyphName === "dynamicMF"), true);
  assert.equal(layout.symbols.some((symbol) => symbol.kind === "text" && symbol.text === "espress."), true);
});

test("MuseScore articulation subtypes become names the glyph table draws", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <Chord><durationType>quarter</durationType>
      <Articulation><subtype>articStaccatoBelow</subtype></Articulation>
      <Articulation><subtype>articMarcatoAbove</subtype></Articulation>
      <Articulation><subtype>articMarcatoStaccatoAbove</subtype></Articulation>
      <Note><pitch>60</pitch><tpc>14</tpc></Note>
    </Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const event = result.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.articulations, ["staccato", "marcato", "marcato", "staccato"]);
  assert.deepEqual(event.articulationPlacements, { staccato: "above", marcato: "above" });
  const layout = layoutScore(result.score);
  const marks = layout.marks.filter((mark) => mark.kind === "articulation");
  assert.equal(marks.length, 4);
  assert.equal(marks.every((mark) => mark.glyphName !== undefined), true);
});

test("MuseScore staff text and rehearsal marks become directions", () => {
  const source = `<?xml version="1.0"?><museScore><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig>
    <StaffText><text>dolce</text><placement>above</placement></StaffText>
    <RehearsalMark><text>A</text></RehearsalMark>
    <Chord><durationType>whole</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const measure = result.score.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.directions.map((direction) => [direction.kind, direction.value]), [["text", "dolce"], ["rehearsal", "A"]]);
  const layout = layoutScore(result.score);
  assert.equal(layout.symbols.some((symbol) => symbol.kind === "text" && symbol.text === "dolce"), true);
  assert.equal(layout.symbols.some((symbol) => symbol.kind === "text" && symbol.text === "A"), true);
});


test("MuseScore groups staves into the Part elements that name them", () => {
  const source = `<museScore version="4.0"><Score>
    <Part><Staff id="1"/><Staff id="2"/><trackName>Piano</trackName><Instrument><trackName>Piano</trackName><Channel><program value="0"/><channel>0</channel></Channel></Instrument></Part>
    <Part><Staff id="3"/><trackName>Flute</trackName><Instrument><longName>Flute</longName><Channel><program value="73"/><channel>2</channel></Channel></Instrument></Part>
    <Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
    <Staff id="2"><Measure number="1"><voice><Chord><durationType>whole</durationType><Note><pitch>48</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
    <Staff id="3"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>72</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
  </Score></museScore>`;
  const score = readMuseScore(source).score;
  assert.deepEqual(score.parts.map((part) => [part.name, part.staves.length]), [["Piano", 2], ["Flute", 1]]);
  assert.deepEqual(score.instruments.map((instrument) => [instrument.name, instrument.midiProgram, instrument.midiChannel]), [
    ["Piano", 0, 0], ["Flute", 73, 2],
  ]);
  assert.equal(score.parts[0].staves[1].measures[0].voices[0].events[0].pitch.octave, 3);
});

test("MuseScore reads defaultClef and falls back to treble for an unstated staff", () => {
  const source = `<museScore version="4.0"><Score>
    <Part><Staff id="1"/><Staff id="2"/><Staff id="3"><defaultClef>F</defaultClef></Staff><trackName>Piano</trackName><Instrument><trackName>Piano</trackName><Channel><program value="0"/><channel>0</channel></Channel></Instrument></Part>
    <Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
    <Staff id="2"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
    <Staff id="3"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>48</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
  </Score></museScore>`;
  const piano = readMuseScore(source).score.parts[0];
  assert.deepEqual(piano.staves.map((staff) => staff.measures[0].attributes.clef), [
    { sign: "G", line: 2 },
    { sign: "G", line: 2 },
    { sign: "F", line: 4 },
  ]);
});

test("MusicXML keeps a mid-measure clef change at its own position", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1">
    <attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
    <note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
    <attributes><clef><sign>F</sign><line>4</line></clef></attributes>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
    <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
  </measure></part></score-partwise>`;
  const measure = readMusicXml(source).score.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.attributes.clef, { sign: "G", line: 2 });
  assert.deepEqual(measure.attributes.clefChanges, [{ position: { numerator: 1, denominator: 2 }, clef: { sign: "F", line: 4 } }]);
});

test("MuseScore keeps a mid-measure clef change and ignores a repeated clef", () => {
  const source = `<museScore version="4.0"><Score><Staff id="1"><Measure number="1"><voice>
    <TimeSig><sigN>4</sigN><sigD>4</sigD></TimeSig><Clef><concertClefType>G</concertClefType></Clef>
    <Chord><durationType>quarter</durationType><Note><pitch>72</pitch><tpc>14</tpc></Note></Chord>
    <Chord><durationType>quarter</durationType><Note><pitch>74</pitch><tpc>16</tpc></Note></Chord>
    <Clef><concertClefType>G</concertClefType></Clef>
    <Clef><concertClefType>F</concertClefType></Clef>
    <Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    <Chord><durationType>quarter</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord>
  </voice></Measure></Staff></Score></museScore>`;
  const measure = readMuseScore(source).score.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.attributes.clef, { sign: "G", line: 2 });
  assert.deepEqual(measure.attributes.clefChanges, [{ position: { numerator: 1, denominator: 2 }, clef: { sign: "F", line: 4 } }]);
});

test("unsupported mid-measure clefs are reported instead of silently ignored", () => {
  const musicxml = readMusicXml(`<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note><attributes><clef><sign>X</sign></clef></attributes></measure></part></score-partwise>`);
  assert.ok(musicxml.diagnostics.some((diagnostic) => diagnostic.code === "MUSICXML_UNSUPPORTED_CLEF"));
  const musescore = readMuseScore(`<museScore version="4.0"><Score><Staff id="1"><Measure number="1"><voice><Clef><concertClefType>G</concertClefType></Clef><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord><Clef><concertClefType>X</concertClefType></Clef></voice></Measure></Staff></Score></museScore>`);
  assert.ok(musescore.diagnostics.some((diagnostic) => diagnostic.code === "MUSESCORE_UNSUPPORTED_CLEF"));
});

test("a MuseScore measure-level clef at the measure end belongs to the next measure", () => {
  const source = `<museScore version="4.0"><Score><Staff id="1">
    <Measure number="1"><Rest><durationType>whole</durationType></Rest><Clef><concertClefType>F</concertClefType></Clef></Measure>
    <Measure number="2"><Chord><durationType>whole</durationType><Note><pitch>48</pitch><tpc>14</tpc></Note></Chord></Measure>
  </Staff></Score></museScore>`;
  const measures = readMuseScore(source).score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].attributes.clef, { sign: "G", line: 2 });
  assert.equal(measures[0].attributes.clefChanges, undefined);
  assert.deepEqual(measures[1].attributes.clef, { sign: "F", line: 4 });
});

test("MuseScore warns and uses treble for an unknown defaultClef", () => {
  const source = `<museScore version="4.0"><Score>
    <Part><Staff id="1"><defaultClef>X</defaultClef></Staff><trackName>Piano</trackName><Instrument><trackName>Piano</trackName></Instrument></Part>
    <Staff id="1"><Measure number="1"><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure></Staff>
  </Score></museScore>`;
  const result = readMuseScore(source);
  assert.deepEqual(result.score.parts[0].staves[0].measures[0].attributes.clef, { sign: "G", line: 2 });
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "MUSESCORE_UNSUPPORTED_DEFAULT_CLEF"));
});

test("MuseScore reads repeat barlines, voltas, chord symbols and ornaments", () => {
  const source = `<museScore version="4.0"><Score><Staff id="1">
    <Measure number="1"><BarLine><subtype>start-repeat</subtype></BarLine><voice>
      <Chord><durationType>quarter</durationType><Ornament><subtype>trill</subtype></Ornament><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Harmony><name>Cmaj7</name></Harmony><Rest><durationType>half</durationType></Rest>
      <Spanner type="Volta"><Volta><beginText>1.</beginText></Volta><next><location><measures>1</measures></location></next></Spanner>
    </voice></Measure>
    <Measure number="2"><BarLine><subtype>end-repeat</subtype></BarLine><voice>
      <Spanner type="Volta"><prev><location><measures>-1</measures></location></prev></Spanner><Chord><durationType>whole</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord>
    </voice></Measure>
  </Staff></Score></museScore>`;
  const measures = readMuseScore(source).score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].barlines?.[0].repeat, { direction: "forward" });
  assert.deepEqual(measures[1].barlines?.find((barline) => barline.repeat !== undefined)?.repeat, { direction: "backward" });
  assert.deepEqual(measures[0].barlines?.find((barline) => barline.endings !== undefined)?.endings, [{ number: "1", type: "start" }]);
  assert.deepEqual(measures[1].barlines?.find((barline) => barline.endings !== undefined)?.endings, [{ number: "1", type: "stop" }]);
  assert.equal(measures[0].chordSymbols?.[0].value, "Cmaj7");
  assert.deepEqual(measures[0].voices[0].events[0].ornaments, ["trill"]);
});

test("MuseScore reads segno, coda, jumps and fine with resolved targets", () => {
  const source = `<museScore version="4.0"><Score><Staff id="1">
    <Measure number="1"><Marker><label>segno</label><text><sym>segno</sym></text></Marker><voice><Chord><durationType>whole</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure>
    <Measure number="2"><voice><Chord><durationType>whole</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord></voice></Measure>
    <Measure number="3"><Jump><jumpTo>segno</jumpTo><text>D.S.</text></Jump><voice><Chord><durationType>whole</durationType><Note><pitch>64</pitch><tpc>18</tpc></Note></Chord></voice></Measure>
    <Measure number="4"><Marker><label>coda</label><text><sym>coda</sym></text></Marker><Marker><label>fine</label><text>Fine</text></Marker><voice><Chord><durationType>whole</durationType><Note><pitch>65</pitch><tpc>13</tpc></Note></Chord></voice></Measure>
  </Staff></Score></museScore>`;
  const result = readMuseScore(source);
  const measures = result.score.parts[0].staves[0].measures;
  assert.deepEqual(measures[0].navigation?.map((control) => control.kind), ["segno"]);
  assert.deepEqual(measures[2].navigation?.map((control) => [control.kind, control.targetId]), [["dal-segno", measures[0].id]]);
  assert.deepEqual(measures[3].navigation?.map((control) => control.kind), ["coda", "fine"]);
  assert.deepEqual(buildPlaybackTimeline(result.score).jumps?.map((jump) => [jump.kind, jump.toMeasureIndex]), [["dal-segno", 0]]);
  assert.ok(layoutScore(result.score).navigations.some((navigation) => navigation.kind === "segno"));
});

test("MuseScore instrument changes reach score instruments and playback notes", () => {
  const source = `<museScore version="4.0"><Score>
    <Part><Staff id="1"/><trackName>Clarinet</trackName><Instrument><trackName>Clarinet</trackName><Channel><program value="71"/><channel>0</channel></Channel></Instrument></Part>
    <Staff id="1">
      <Measure number="1"><voice><Chord><durationType>whole</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord></voice></Measure>
      <Measure number="2"><InstrumentChange><Instrument><trackName>Flute</trackName><Channel><program value="73"/><channel>2</channel></Channel></Instrument><text>Flute</text></InstrumentChange><voice><Chord><durationType>whole</durationType><Note><pitch>62</pitch><tpc>16</tpc></Note></Chord></voice></Measure>
    </Staff>
  </Score></museScore>`;
  const result = readMuseScore(source);
  const measures = result.score.parts[0].staves[0].measures;
  assert.deepEqual(result.score.instruments.map((instrument) => [instrument.name, instrument.midiProgram, instrument.midiChannel]), [["Clarinet", 71, 0], ["Flute", 73, 2]]);
  assert.deepEqual(measures[1].instrumentChanges?.map((change) => [change.name, change.midiProgram]), [["Flute", 73]]);
  assert.deepEqual(measures[1].directions?.map((direction) => [direction.kind, direction.value]), [["text", "Flute"]]);
  const timeline = buildPlaybackTimeline(result.score);
  assert.deepEqual(timeline.instrumentChanges?.map((change) => [change.name, change.tick]), [["Flute", 3840]]);
  assert.equal(timeline.notes[1].instrumentId, measures[1].instrumentChanges?.[0].instrumentId);
});

test("MuseScore staffMove auto-beams the moved event across staves", () => {
  const source = `<museScore version="4.0"><Score>
    <Part><Staff id="1"/><Staff id="2"/><trackName>Piano</trackName><Instrument><trackName>Piano</trackName><Channel><program value="0"/><channel>0</channel></Channel></Instrument></Part>
    <Staff id="1"><Measure number="1"><voice>
      <Chord><durationType>eighth</durationType><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
      <Chord><staffMove>1</staffMove><durationType>eighth</durationType><Note><pitch>48</pitch><tpc>14</tpc></Note></Chord>
    </voice></Measure></Staff>
    <Staff id="2"><Measure number="1"><voice><Rest><durationType>whole</durationType></Rest></voice></Measure></Staff>
  </Score></museScore>`;
  const result = readMuseScore(source);
  const staves = result.score.parts[0].staves;
  assert.deepEqual(staves[0].measures[0].voices[0].events.map((event) => event.id), ["mscx-s1-m1-v1-e1"]);
  assert.deepEqual(staves[1].measures[0].voices.flatMap((voice) => voice.events).map((event) => event.id), ["mscx-s2-m1-v1-e1", "mscx-s1-m1-v1-e2"]);
  const layout = layoutScore(result.score);
  assert.deepEqual(layout.beams.map((beam) => beam.eventIds), [["mscx-s1-m1-v1-e1", "mscx-s1-m1-v1-e2"]]);
});

test("MuseScore reads text-line and trill spanners", () => {
  const source = `<museScore version="4.0"><Score><Staff id="1"><Measure number="1"><voice>
    <Spanner type="TextLine"><TextLine><beginText>rit.</beginText></TextLine><next><location><fractions>1/2</fractions></location></next></Spanner>
    <Chord><durationType>quarter</durationType><Spanner type="Trill"><Trill/><next><location><fractions>1/4</fractions></location></next></Spanner><Note><pitch>60</pitch><tpc>14</tpc></Note></Chord>
    <Rest><durationType>half</durationType></Rest>
  </voice></Measure></Staff></Score></museScore>`;
  const measure = readMuseScore(source).score.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.directions?.map((direction) => [direction.kind, direction.value]), [["text", "rit."]]);
  assert.deepEqual(measure.voices[0].events[0].ornaments, ["trill"]);
});

test("ABC reads voices, alternate endings, repeats, chord symbols and broken rhythm", () => {
  const source = `X:1\nT:Voices\nM:4/4\nL:1/8\nK:G\nV:1 name=Flute\n|: "G" D>E F G |[1 c2 B2 A2 G2 :|[2 [CEG] z6 |]\nV:2 name=Bass\n|: G,2 G,2 G,2 G,2 |[1 C,4 z4 :|[2 C,8 |]\n`;
  const result = readAbc(source);
  const measures = result.score.parts[0].staves[0].measures;
  assert.equal(measures.length, 3);
  assert.equal(measures[0].voices.length, 2);
  assert.equal(measures[0].voices[0].events[0].writtenDuration.base, 16);
  assert.equal(measures[0].voices[0].events[1].writtenDuration.base, 4);
  assert.equal(measures[0].chordSymbols?.[0].value, "G");
  assert.deepEqual(measures[0].barlines?.[0].repeat, { direction: "forward" });
  assert.deepEqual(measures[1].barlines?.find((barline) => barline.repeat !== undefined)?.repeat, { direction: "backward" });
  assert.deepEqual(measures[1].barlines?.filter((barline) => barline.endings !== undefined).at(-1)?.endings, [{ number: "1", type: "stop" }]);
  assert.deepEqual(measures[2].barlines?.find((barline) => barline.endings !== undefined)?.endings, [{ number: "2", type: "start" }]);
  assert.equal(measures[2].barlines?.some((barline) => barline.style === "light-heavy"), true);
  assert.equal(measures[2].voices[0].events[0].kind, "chord");
});

test("ABC tuplets carry their ratio and each voice keeps its own clef and key", () => {
  const source = `X:1\nM:4/4\nL:1/8\nK:G\nV:1 clef=treble name=Flute\n(3DEF G2 z2 |\nV:2 clef=bass name=Bass\nK:D\nD, E, F, G, |\n`;
  const result = readAbc(source);
  const staves = result.score.parts[0].staves;
  assert.equal(staves.length, 2);
  assert.deepEqual(staves[0].measures[0].attributes.clef, { sign: "G", line: 2 });
  assert.deepEqual(staves[1].measures[0].attributes.clef, { sign: "F", line: 4 });
  assert.deepEqual([staves[0].measures[0].attributes.key.fifths, staves[1].measures[0].attributes.key.fifths], [1, 2]);
  const triplet = staves[0].measures[0].voices[0].events.slice(0, 3);
  for (const event of triplet) {
    assert.equal(event.writtenDuration.base, 8);
    assert.deepEqual(event.writtenDuration.tuplet, { actual: 3, normal: 2 });
  }
  assert.deepEqual(triplet.map((event) => event.position), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 12 },
    { numerator: 1, denominator: 6 },
  ]);
  assert.equal(staves[0].measures[0].voices[0].events[3].writtenDuration.tuplet, undefined);
  const tuples = layoutScore(result.score).tuplets;
  assert.equal(tuples.length, 1);
  assert.equal(tuples[0].actual, 3);
  assert.equal(tuples[0].normal, 2);
});

test("ABC reports an unsupported clef and an invalid tuplet", () => {
  const unsupported = readAbc("X:1\nM:4/4\nL:1/4\nK:C\nV:1 clef=weird\nC D E F|\n");
  assert.ok(unsupported.diagnostics.some((diagnostic) => diagnostic.code === "ABC_UNSUPPORTED_CLEF"));
  const invalid = readAbc("X:1\nM:4/4\nL:1/4\nK:C\n(0C D E F|\n");
  assert.ok(invalid.diagnostics.some((diagnostic) => diagnostic.code === "ABC_INVALID_TUPLET"));
});

test("MIDI reports its generated preview and keeps mixer volume and pan", () => {
  const midi = {
    format: 0, ticksPerQuarter: 96, tracks: [{ index: 0, eventCount: 1 }],
    notes: [{ track: 0, channel: 0, note: 60, velocity: 100, startTick: 0, endTick: 768 }],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [{ tick: 0, fifths: 0, mode: "major" }],
    controllerChanges: [
      { track: 0, channel: 0, controller: 7, tick: 0, value: 100 },
      { track: 0, channel: 0, controller: 10, tick: 0, value: 32 },
    ],
  };
  const result = midiToScoreWithDiagnostics(midi);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "MIDI_PREVIEW_GENERATED"), false);
  assert.equal(result.score.instruments[0].midiVolume, 100 / 127);
  assert.equal(result.score.instruments[0].midiPan, -0.5);
  const limited = midiToScoreWithDiagnostics(midi, { maxMeasures: 1 });
  assert.equal(limited.diagnostics.some((diagnostic) => diagnostic.code === "MIDI_PREVIEW_LIMIT_REACHED"), true);
});
