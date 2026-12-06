import { effectiveTimingDuration, type Tempo } from "../music/primitives.js";
import type { Diagnostic } from "../diagnostics.js";
import type { DirectionMark, GraceNote, Measure, Part, ScoreDocument, ScoreEvent, Voice } from "../document/model.js";

export interface MusicXmlExportResult {
  readonly source: string;
  readonly diagnostics: readonly Diagnostic[];
}

/** Export the supported semantic subset as deterministic MusicXML score-partwise. */
export function exportMusicXml(document: ScoreDocument): MusicXmlExportResult {
  const diagnostics: Diagnostic[] = [];
  for (const part of document.parts) {
    const declaredInstrumentIds = new Set((part.instrumentDeclarations ?? []).map(({ id }) => id));
    if (part.instrument !== undefined && part.instrument.family !== "other") diagnostics.push({ severity: "warning", code: "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", message: `Part ${part.id} instrument family '${part.instrument.family}' has no equivalent in the current MusicXML export subset` });
    if (part.instrument?.range !== undefined) diagnostics.push({ severity: "warning", code: "EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED", message: `Part ${part.id} instrument written range is engine policy metadata and is not representable in the current MusicXML export subset` });
    if (part.instrument?.convention !== undefined) diagnostics.push({ severity: "warning", code: "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", message: `Part ${part.id} instrument convention '${part.instrument.convention}' is engine policy metadata and is not directly representable in the current MusicXML export subset` });
    part.staves.forEach((staff, staffIndex) => {
      if (staff.name !== `${part.id} staff ${staffIndex + 1}`) diagnostics.push({ severity: "warning", code: "EXPORT_STAFF_NAME_NOT_PRESERVED", message: `Staff ${staff.id} name cannot be represented by the current MusicXML export subset` });
      const warnedLabels = new Set<string>();
      for (const measure of staff.measures) for (const voice of measure.voices) {
        for (const event of voice.events) {
          if (event.kind !== "unpitched") continue;
          if (event.instrumentId === undefined) diagnostics.push({ severity: "warning", code: "EXPORT_MISSING_PERCUSSION_INSTRUMENT_REFERENCE", message: `Unpitched event ${event.id} has no instrument id reference` });
          else if (!declaredInstrumentIds.has(event.instrumentId)) diagnostics.push({ severity: "warning", code: "EXPORT_UNDECLARED_PERCUSSION_INSTRUMENT_ID", message: `Unpitched event ${event.id} references undeclared score-instrument id ${event.instrumentId}` });
        }
        if (voice.label !== undefined && voice.label.length > 0 && !warnedLabels.has(voice.label)) {
          diagnostics.push({ severity: "warning", code: "EXPORT_VOICE_LABEL_NOT_PRESERVED", message: `Voice ${voice.id} label cannot be represented independently from its MusicXML voice identifier` });
          warnedLabels.add(voice.label);
        }
      }
    });
  }
  const parts = document.parts.map((part) => {
    const partXml = part.staves[0]?.measures.map((measure, measureIndex) => {
      const staffMeasures = part.staves.map((staff) => staff.measures[measureIndex]);
      if (staffMeasures.some((item) => item === undefined)) {
        diagnostics.push({ severity: "warning", code: "EXPORT_STAFF_MEASURE_MISMATCH", message: `Part ${part.id} has staves with different measure counts` });
      }
      const available = staffMeasures.filter((item): item is Measure => item !== undefined);
      const divisions = chooseDivisions(available, diagnostics);
      const attributes = attributesXml(available, divisions, part.instrument?.transposition, part.staves);
      let priorCursor = 0;
      let hasPriorVoice = false;
      const body = available.map((staffMeasure, staffIndex) => {
        const staffNumber = staffIndex + 1;
        const voices = staffMeasure.voices;
        let xml = staffIndex === 0 ? attributes : "";
        xml += harmonyXml(staffMeasure.chordSymbols ?? [], staffNumber, divisions, diagnostics);
        for (let voiceIndex = 0; voiceIndex < voices.length; voiceIndex += 1) {
          const voice = voices[voiceIndex];
          if (voice === undefined) continue;
          if (hasPriorVoice && priorCursor > 0) xml += `<backup><duration>${priorCursor}</duration></backup>`;
          if (voiceIndex === 0) xml += directionXml(staffMeasure.directions ?? [], staffMeasure.navigationControls ?? [], exportHairpinsForMeasure(staffMeasure, part.staves[staffIndex]?.measures ?? []), staffMeasure.tempo, staffNumber, divisions, diagnostics);
          const rendered = voiceXml(voice, divisions, staffNumber, voiceIndex + 1, diagnostics);
          xml += rendered.xml;
          priorCursor = rendered.cursor;
          hasPriorVoice = true;
        }
        return xml;
      }).join("");
      return `<measure number="${measure.number}">${body}${barlineXml(available[0]?.barlines ?? [])}</measure>`;
    }) ?? [];
    if (part.staves.some((staff) => staff.measures.length !== (part.staves[0]?.measures.length ?? 0))) diagnostics.push({ severity: "warning", code: "EXPORT_STAFF_MEASURE_MISMATCH", message: `Part ${part.id} has staves with different measure counts` });
    return `<part id="${escapeXml(part.id)}">${partXml.join("")}</part>`;
  });
  const partList = document.parts.map((part) => {
    const instruments = (part.instrumentDeclarations ?? []).map(({ id, name }) => `<score-instrument id="${escapeXml(id)}"><instrument-name>${escapeXml(name)}</instrument-name></score-instrument>`).join("");
    const fallbackInstrument = instruments.length === 0 && part.instrument !== undefined
      ? `<score-instrument id="${escapeXml(`${part.id}-instrument`)}"><instrument-name>${escapeXml(part.instrument.name)}</instrument-name></score-instrument>`
      : "";
    return `<score-part id="${escapeXml(part.id)}"><part-name>${escapeXml(part.name)}</part-name>${instruments}${fallbackInstrument}</score-part>`;
  }).join("");
  const source = `<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="4.0"><work><work-title>${escapeXml(document.title)}</work-title></work><part-list>${partList}</part-list>${parts.join("")}</score-partwise>`;
  return { source, diagnostics };
}

function attributesXml(measures: readonly Measure[], divisions: number, transposition: Readonly<{ readonly chromaticSemitones: number; readonly diatonicSteps: number; readonly octaveChange?: number }> | undefined, staves: readonly Part["staves"][number][]): string {
  const staffCount = measures.length;
  const parts = measures.map((measure, index) => {
    const number = staffCount > 1 ? ` number="${index + 1}"` : "";
    const staff = staves[index];
    const details = staff?.notationKind === "tablature" ? `<staff-details${number}><staff-lines>${staff.tuning?.length ?? 6}</staff-lines>${(staff.tuning ?? []).map((pitch, tuningIndex) => `<staff-tuning line="${tuningIndex + 1}"><tuning-step>${pitch.step}</tuning-step>${pitch.alter === 0 ? "" : `<tuning-alter>${pitch.alter}</tuning-alter>`}<tuning-octave>${pitch.octave}</tuning-octave></staff-tuning>`).join("")}</staff-details>` : "";
    return `<key${number}><fifths>${measure.keySignature.fifths}</fifths><mode>${escapeXml(measure.keySignature.mode)}</mode></key><time${number}${measure.meter.symbol === undefined ? "" : ` symbol="${measure.meter.symbol}"`}><beats>${measure.meter.beats}</beats><beat-type>${measure.meter.beatUnit}</beat-type></time><clef${number}><sign>${escapeXml(measure.clef.sign)}</sign>${measure.clef.line === undefined ? "" : `<line>${measure.clef.line}</line>`}${measure.clef.octaveChange === undefined ? "" : `<clef-octave-change>${measure.clef.octaveChange}</clef-octave-change>`}</clef>${details}`;
  }).join("");
  const transpose = transposition === undefined ? "" : `<transpose><diatonic>${transposition.diatonicSteps}</diatonic><chromatic>${transposition.chromaticSemitones}</chromatic>${transposition.octaveChange === undefined ? "" : `<octave-change>${transposition.octaveChange}</octave-change>`}</transpose>`;
  return `<attributes><divisions>${divisions}</divisions><staves>${staffCount}</staves>${parts}${transpose}</attributes>`;
}

function barlineXml(barlines: Measure["barlines"]): string {
  return (barlines ?? []).map((barline) => {
    const repeat = barline.repeat === undefined ? "" : `<repeat direction="${barline.repeat.direction}"${barline.repeat.times === undefined ? "" : ` times="${barline.repeat.times}"`}/>`;
    const ending = barline.ending === undefined ? "" : `<ending number="${escapeXml(barline.ending.number)}" type="${barline.ending.type}"/>`;
    return `<barline location="${barline.location}">${ending}${repeat}</barline>`;
  }).join("");
}

function chooseDivisions(measures: readonly Measure[], diagnostics: Diagnostic[]): number {
  let divisions = 1;
  for (const measure of measures) {
    for (const symbol of measure.chordSymbols ?? []) divisions = lcm(divisions, symbol.onsetPosition.denominator);
    for (const hairpin of measure.hairpins ?? []) {
      divisions = lcm(divisions, hairpin.startPosition.denominator);
      divisions = lcm(divisions, hairpin.endPosition.denominator);
    }
    for (const voice of measure.voices) for (const event of voice.events) {
      divisions = lcm(divisions, event.duration.denominator);
      if (event.onsetPosition !== undefined) divisions = lcm(divisions, event.onsetPosition.denominator);
      if (event.tuplet !== undefined) divisions = lcm(divisions, event.duration.denominator * event.tuplet.actual);
      if (event.kind === "note" || event.kind === "chord") for (const grace of event.graceNotes ?? []) {
        if (grace.makeTime !== undefined) divisions = lcm(divisions, grace.makeTime.denominator);
      }
    }
  }
  if (divisions > 16384) {
    diagnostics.push({ severity: "warning", code: "EXPORT_DIVISIONS_LIMITED", message: "Exact durations require more than 16384 MusicXML divisions; exported positions may be rounded" });
  }
  return Math.max(1, Math.min(divisions, 16384));
}

interface HairpinExportEntry {
  readonly hairpin: NonNullable<Measure["hairpins"]>[number];
  readonly mode: "both" | "start" | "stop";
}

function exportHairpinsForMeasure(measure: Measure, staffMeasures: readonly Measure[]): readonly HairpinExportEntry[] {
  const entries: HairpinExportEntry[] = [];
  for (const hairpin of measure.hairpins ?? []) entries.push({ hairpin, mode: hairpin.startMeasureId === undefined ? "both" : "stop" });
  for (const candidate of staffMeasures.flatMap((item) => item.hairpins ?? [])) {
    if (candidate.startMeasureId === measure.id || measure.id.startsWith(`${candidate.startMeasureId}-staff-`)) entries.push({ hairpin: candidate, mode: "start" });
  }
  return entries;
}

function harmonyXml(symbols: NonNullable<Measure["chordSymbols"]>, staff: number, divisions: number, diagnostics: Diagnostic[]): string {
  return symbols.filter((symbol) => symbol.staffNumber === staff).map((symbol) => {
    const ticksExact = symbol.onsetPosition.numerator * divisions * 4 / symbol.onsetPosition.denominator;
    const ticks = Math.round(ticksExact);
    if (Math.abs(ticks - ticksExact) > 1e-12) diagnostics.push({ severity: "warning", code: "EXPORT_CHORD_SYMBOL_OFFSET_ROUNDED", message: `Chord symbol ${symbol.id} onset was rounded to MusicXML divisions` });
    const root = `<root><root-step>${symbol.root.step}</root-step>${symbol.root.alter === 0 ? "" : `<root-alter>${symbol.root.alter}</root-alter>`}</root>`;
    const bass = symbol.bass === undefined ? "" : `<bass><bass-step>${symbol.bass.step}</bass-step>${symbol.bass.alter === 0 ? "" : `<bass-alter>${symbol.bass.alter}</bass-alter>`}</bass>`;
    const degrees = (symbol.alterations ?? []).map((item) => `<degree><degree-value>${item.degree}</degree-value><degree-alter>${item.alter}</degree-alter><degree-type>${item.type ?? "alter"}</degree-type></degree>`).join("");
    const offset = ticks === 0 ? "" : `<offset>${ticks}</offset>`;
    return `<harmony>${root}<kind>${escapeXml(symbol.quality)}</kind>${bass}${degrees}${offset}<staff>${staff}</staff></harmony>`;
  }).join("");
}

function voiceXml(voice: Voice, divisions: number, staff: number, fallbackVoiceNumber: number, diagnostics: Diagnostic[]): { readonly xml: string; readonly cursor: number } {
  let xml = "";
  let cursor = 0;
  const voiceIdentifier = canonicalVoiceIdentifier(voice, fallbackVoiceNumber, diagnostics);
  for (const event of voice.events) {
    const onset = event.onsetPosition === undefined ? (event.onset === undefined ? cursor / (divisions * 4) : event.onset) : event.onsetPosition.numerator / event.onsetPosition.denominator;
    const targetTicks = Math.round(onset * divisions * 4);
    if (Math.abs(targetTicks / (divisions * 4) - onset) > 1e-12) diagnostics.push({ severity: "warning", code: "EXPORT_ONSET_ROUNDED", message: `Event ${event.id} onset was rounded to the selected MusicXML divisions` });
    if (targetTicks > cursor) xml += `<forward><duration>${targetTicks - cursor}</duration><voice>${escapeXml(voiceIdentifier)}</voice><staff>${staff}</staff></forward>`;
    else if (targetTicks < cursor) xml += `<backup><duration>${cursor - targetTicks}</duration></backup>`;
    const exactTicks = event.duration.numerator * divisions * 4 / event.duration.denominator;
    const ticks = Math.round(exactTicks);
    if (Math.abs(ticks - exactTicks) > 1e-12) diagnostics.push({ severity: "warning", code: "EXPORT_DURATION_ROUNDED", message: `Event ${event.id} duration was rounded to the selected MusicXML divisions` });
    if (ticks <= 0) {
      diagnostics.push({ severity: "warning", code: "EXPORT_UNREPRESENTABLE_DURATION", message: `Event ${event.id} duration is below the selected MusicXML division` });
      continue;
    }
    if (event.kind === "note" || event.kind === "chord") for (const grace of event.graceNotes ?? []) xml += graceNoteXml(grace, voiceIdentifier, staff, divisions, diagnostics);
    if (event.kind === "rest") xml += noteXml(event, null, ticks, voiceIdentifier, staff, false);
    else if (event.kind === "note") xml += noteXml(event, event.pitch, ticks, voiceIdentifier, staff, false);
    else if (event.kind === "unpitched") xml += noteXml(event, null, ticks, voiceIdentifier, staff, false);
    else if (event.pitches.length === 1) {
      diagnostics.push({ severity: "warning", code: "EXPORT_SINGLE_TONE_CHORD_DOWNGRADED", message: `Chord ${event.id} contains one tone and will be exported as a note` });
      xml += noteXml(event, event.pitches[0] ?? null, ticks, voiceIdentifier, staff, false, event.pitchTies?.[0]);
    } else event.pitches.forEach((pitch, index) => { xml += noteXml(event, pitch, ticks, voiceIdentifier, staff, index > 0, event.pitchTies?.[index]); });
    const effective = effectiveTimingDuration(event.duration, event.tuplet);
    cursor = targetTicks + Math.round(effective.numerator * divisions * 4 / effective.denominator);
  }
  return { xml, cursor };
}

function canonicalVoiceIdentifier(voice: Voice, fallbackVoiceNumber: number, diagnostics: Diagnostic[]): string {
  const suffix = /-(\d+)$/.exec(voice.id)?.[1];
  if (suffix !== undefined) return suffix;
  diagnostics.push({ severity: "warning", code: "EXPORT_VOICE_ID_CANONICALIZED", message: `Voice ${voice.id} does not have a canonical numeric suffix; exported voice identifier ${fallbackVoiceNumber} was used` });
  return String(fallbackVoiceNumber);
}

function noteXml(event: ScoreEvent, pitch: { readonly step: string; readonly alter: number; readonly octave: number } | null, ticks: number, voice: string, staff: number, chordTone: boolean, chordTie?: Readonly<{ readonly tieStart?: boolean; readonly tieStop?: boolean }>): string {
  const pitchXml = event.kind === "unpitched"
    ? `<unpitched><display-step>${event.displayStep}</display-step><display-octave>${event.displayOctave}</display-octave></unpitched>${event.instrumentId === undefined ? "" : `<instrument id="${escapeXml(event.instrumentId)}"/>`}`
    : pitch === null ? "<rest/>" : `<pitch><step>${pitch.step}</step>${pitch.alter === 0 ? "" : `<alter>${pitch.alter}</alter>`}<octave>${pitch.octave}</octave></pitch>`;
  const chordXml = chordTone ? "<chord/>" : "";
  const tieFlags = chordTie ?? event;
  const ties = "tieStart" in tieFlags && tieFlags.tieStart ? '<tie type="start"/>' : "";
  const tieStop = "tieStop" in tieFlags && tieFlags.tieStop ? '<tie type="stop"/>' : "";
  const beams = event.kind === "note" || event.kind === "chord" || event.kind === "rest"
    ? (event.beamMarkers ?? []).map((beam) => `<beam number="${beam.number}">${beam.value}</beam>`).join("")
    : "";
  const notations: string[] = [];
  if (ties || tieStop) notations.push(`<tied type="${ties ? "start" : "stop"}"/>`, ...(ties && tieStop ? ['<tied type="stop"/>'] : []));
  if (event.tuplet !== undefined) notations.push(`<tuplet type="start"><tuplet-actual><tuplet-number>${event.tuplet.actual}</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>${event.tuplet.normal}</tuplet-number></tuplet-normal></tuplet>`);
  const fermatas = "fermatas" in event ? event.fermatas ?? [] : [];
  if (fermatas.length > 0 && !chordTone) for (const fermata of fermatas) notations.push(`<fermata type="${escapeXml(fermata.type)}"${fermata.placement === undefined ? "" : ` placement="${fermata.placement}"`}/>`);
  const ornaments = "ornaments" in event ? event.ornaments ?? [] : [];
  const ornamentXml: Readonly<Record<string, string>> = { trill: "trill-mark", mordent: "mordent", "inverted-mordent": "inverted-mordent", turn: "turn", "inverted-turn": "inverted-turn", "delayed-turn": "delayed-turn", "delayed-inverted-turn": "delayed-inverted-turn", "vertical-turn": "vertical-turn", shake: "shake", haydn: "haydn" };
  const wavyLine = "wavyLine" in event ? event.wavyLine : undefined;
  const ornamentChildren = [
    ...ornaments.map((ornament) => `<${ornamentXml[ornament] ?? "other-ornament"}/>`),
    ...(wavyLine === undefined ? [] : [`<wavy-line type="${wavyLine}"/>`]),
  ];
  if (ornamentChildren.length > 0 && !chordTone) notations.push(`<ornaments>${ornamentChildren.join("")}</ornaments>`);
  const tremolo = "tremolo" in event ? event.tremolo : undefined;
  if (tremolo !== undefined && !chordTone) notations.push(`<tremolo type="${tremolo.type}">${tremolo.marks}</tremolo>`);
  const articulations = "articulations" in event ? event.articulations ?? [] : [];
  const articulationPlacement = "articulationPlacement" in event ? event.articulationPlacement : undefined;
  if (articulations.length > 0 || articulationPlacement !== undefined) notations.push(`<articulations${articulationPlacement === undefined ? "" : ` placement="${articulationPlacement}"`}>${articulations.map((item) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(item) ? `<${item}/>` : `<other-articulation>${escapeXml(item)}</other-articulation>`).join("")}</articulations>`);
  const lyricSyllables = "lyricSyllables" in event ? event.lyricSyllables ?? [] : [];
  const lyrics = lyricSyllables.length > 0
    ? lyricSyllables.map((lyric) => `<lyric number="${escapeXml(lyric.verse)}">${lyric.syllabic === undefined ? "" : `<syllabic>${lyric.syllabic}</syllabic>`}<text>${escapeXml(lyric.text)}</text>${lyric.elision === undefined ? "" : `<elision>${escapeXml(lyric.elision)}</elision>`}${lyric.extend === undefined ? "" : `<extend type="${lyric.extend}"/>`}</lyric>`).join("")
    : "lyrics" in event ? (event.lyrics ?? []).map((text) => `<lyric><text>${escapeXml(text)}</text></lyric>`).join("") : "";
  const text = "text" in event && event.text ? `<text>${escapeXml(event.text)}</text>` : "";
  const tabPositions = event.kind === "note" ? (event.tablature === undefined ? [] : [event.tablature]) : event.kind === "chord" ? event.tablaturePositions ?? [] : [];
  if (tabPositions.length > 0) for (const position of tabPositions) {
    const techniques = (position.techniques ?? []).map((technique) => technique === "bend" ? `<bend><bend-alter>1</bend-alter></bend>` : `<${technique} type="start"/>`).join("");
    notations.push(`<technical><string>${position.string}</string><fret>${position.fret}</fret>${techniques}</technical>`);
  }
  const stringTechniques = event.kind === "note" || event.kind === "chord" ? event.stringTechniques ?? [] : [];
  if (stringTechniques.length > 0) {
    const techniques = stringTechniques.map((technique) => technique === "natural-harmonic" ? "<harmonic><natural/></harmonic>" : `<${technique}/>`).join("");
    notations.push(`<technical>${techniques}</technical>`);
  }
  const notationXml = notations.length > 0 ? `<notations>${notations.join("")}</notations>` : "";
  return `<note>${chordXml}${pitchXml}<duration>${ticks}</duration>${ties}${tieStop}<voice>${escapeXml(voice)}</voice>${beams}${notationXml}${text}${lyrics}<staff>${staff}</staff></note>`;
}

function graceNoteXml(grace: GraceNote, voice: string, staff: number, divisions: number, diagnostics: Diagnostic[]): string {
  const pitch = grace.pitch;
  const slash = grace.slash === undefined ? "" : ` slash="${grace.slash ? "yes" : "no"}"`;
  const previous = grace.stealTimePrevious === undefined ? "" : ` steal-time-previous="${grace.stealTimePrevious}"`;
  const following = grace.stealTimeFollowing === undefined ? "" : ` steal-time-following="${grace.stealTimeFollowing}"`;
  let makeTime = "";
  if (grace.makeTime !== undefined) {
    const exactTicks = grace.makeTime.numerator * divisions * 4 / grace.makeTime.denominator;
    const ticks = Math.round(exactTicks);
    if (Math.abs(exactTicks - ticks) > 1e-12) diagnostics.push({ severity: "warning", code: "EXPORT_GRACE_MAKE_TIME_ROUNDED", message: "Grace-note make-time was rounded to the selected MusicXML divisions" });
    makeTime = ` make-time="${ticks}"`;
  }
  return `<note><grace${slash}${previous}${following}${makeTime}/><pitch><step>${pitch.step}</step>${pitch.alter === 0 ? "" : `<alter>${pitch.alter}</alter>`}<octave>${pitch.octave}</octave></pitch><voice>${escapeXml(voice)}</voice><staff>${staff}</staff></note>`;
}

function directionXml(directions: readonly DirectionMark[], navigationControls: NonNullable<Measure["navigationControls"]>, hairpins: readonly HairpinExportEntry[], measureTempo: Tempo | undefined, staff: number, divisions: number, diagnostics: Diagnostic[]): string {
  const hasMatchingTempo = measureTempo !== undefined && directions.some((direction) => direction.kind === "tempo" && Number(direction.value) === measureTempo.beatsPerMinute);
  const tempoDirection: DirectionMark[] = measureTempo !== undefined && !hasMatchingTempo
    ? [{ id: "export-tempo", kind: "tempo", value: String(measureTempo.beatsPerMinute) }]
    : [];
  const directionMarkup = [...tempoDirection, ...directions].map((direction) => {
    const placement = direction.placement === undefined ? "" : ` placement="${direction.placement}"`;
    if (direction.kind === "tempo") {
      const bpm = Number(direction.value);
      if (!Number.isFinite(bpm) || bpm <= 0) {
        diagnostics.push({ severity: "warning", code: "EXPORT_INVALID_TEMPO_DIRECTION", message: `Direction ${direction.id} has a non-numeric tempo value and was exported as words` });
        return `<direction${placement}><direction-type><words>${escapeXml(direction.value)}</words></direction-type><staff>${staff}</staff></direction>`;
      }
      const beatUnit = direction.beatUnit ?? (measureTempo?.beatsPerMinute === bpm ? measureTempo.beatUnit : 4);
      const beatUnitName = ({ 1: "whole", 2: "half", 4: "quarter", 8: "eighth", 16: "16th", 32: "32nd" } as Record<number, string>)[beatUnit];
      if (beatUnitName === undefined) diagnostics.push({ severity: "warning", code: "EXPORT_UNSUPPORTED_TEMPO_UNIT", message: `Tempo beat unit ${beatUnit} is not directly supported; quarter note used` });
      const beatUnitDots = direction.beatUnitDots ?? (measureTempo?.beatsPerMinute === bpm ? measureTempo.beatUnitDots ?? 0 : 0);
      const dots = Array.from({ length: beatUnitDots }, () => "<beat-unit-dot/>").join("");
      return `<direction${placement}><direction-type><metronome><beat-unit>${beatUnitName ?? "quarter"}</beat-unit>${dots}<per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/><staff>${staff}</staff></direction>`;
    }
    if (direction.kind === "pedal") {
      return `<direction${placement}><direction-type><pedal type="${escapeXml(direction.value)}" line="yes"/></direction-type><staff>${staff}</staff></direction>`;
    }
    if (direction.kind === "ottava") {
      return `<direction${placement}><direction-type><octave-shift type="${direction.placement === "below" ? "down" : "up"}" size="${escapeXml(direction.value)}"/></direction-type><staff>${staff}</staff></direction>`;
    }
    if (direction.kind === "navigation") {
      if (direction.value !== "segno" && direction.value !== "coda") {
        diagnostics.push({ severity: "warning", code: "EXPORT_INVALID_NAVIGATION_MARK", message: `Direction ${direction.id} has an unsupported navigation mark and was omitted` });
        return "";
      }
      const targetId = direction.targetId === undefined ? "" : ` ${direction.value}="${escapeXml(direction.targetId)}"`;
      return `<direction${placement}><direction-type><${direction.value}/></direction-type>${targetId.length === 0 ? "" : `<sound${targetId}/>`}<staff>${staff}</staff></direction>`;
    }
    if (direction.kind === "dynamic" && /^(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff|sf|sfp|sfpp|fp|rf|rfz|sfz|sffz|fz|n|pf)$/.test(direction.value)) return `<direction${placement}><direction-type><dynamics><${direction.value}/></dynamics></direction-type><staff>${staff}</staff></direction>`;
    if (direction.kind === "dynamic") return `<direction${placement}><direction-type><dynamics><other-dynamics>${escapeXml(direction.value)}</other-dynamics></dynamics></direction-type><staff>${staff}</staff></direction>`;
    return `<direction${placement}><direction-type><words>${escapeXml(direction.value)}</words></direction-type><staff>${staff}</staff></direction>`;
  }).join("");
  const hairpinMarkup = hairpins.map(({ hairpin, mode }) => {
    const positionTicks = (position: NonNullable<Measure["hairpins"]>[number]["startPosition"]): number => {
      const exact = position.numerator * divisions * 4 / position.denominator;
      const ticks = Math.round(exact);
      if (Math.abs(ticks - exact) > 1e-12) diagnostics.push({ severity: "warning", code: "EXPORT_HAIRPIN_OFFSET_ROUNDED", message: `Hairpin ${hairpin.id} endpoint was rounded to the selected MusicXML divisions` });
      return ticks;
    };
    const placement = hairpin.placement === undefined ? "" : ` placement="${hairpin.placement}"`;
    const start = mode === "stop" ? "" : `<direction${placement}><direction-type><wedge type="${hairpin.type}" number="${hairpin.number}"/></direction-type><offset>${positionTicks(hairpin.startPosition)}</offset><staff>${staff}</staff></direction>`;
    const stop = mode === "start" ? "" : `<direction${placement}><direction-type><wedge type="stop" number="${hairpin.number}"/></direction-type><offset>${positionTicks(hairpin.endPosition)}</offset><staff>${staff}</staff></direction>`;
    return start + stop;
  }).join("");
  const controlMarkup = navigationControls.map((control) => {
    const sound = control.kind === "da-capo" ? 'dacapo="yes"'
      : control.kind === "fine" ? 'fine="yes"'
      : control.kind === "dal-segno" ? `dalsegno="${escapeXml(control.targetId ?? "segno")}"`
      : `tocoda="${escapeXml(control.targetId ?? "coda")}"`;
    return `<direction><sound ${sound}/><staff>${staff}</staff></direction>`;
  }).join("");
  return directionMarkup + hairpinMarkup + controlMarkup;
}

function escapeXml(value: string): string { return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;"); }
function gcd(a: number, b: number): number { while (b !== 0) [a, b] = [b, a % b]; return a || 1; }
function lcm(a: number, b: number): number { return Math.abs(a * b) / gcd(a, b); }
