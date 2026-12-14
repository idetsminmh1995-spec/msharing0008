const BASE_DURATIONS = [1, 2, 4, 8, 16, 32, 64, 128];

function fractionOf(value, engine, fallback = { numerator: 0, denominator: 1 }) {
  if (value && Number.isInteger(value.numerator) && Number.isInteger(value.denominator) && value.denominator > 0) {
    return engine.fraction(value.numerator, value.denominator);
  }
  return engine.fraction(fallback.numerator, fallback.denominator);
}

function sameFraction(left, right) {
  return left.numerator * right.denominator === right.numerator * left.denominator;
}

function writtenDurationOf(value, engine, tuplet) {
  for (const base of BASE_DURATIONS) {
    for (let dots = 0; dots <= 3; dots += 1) {
      const candidate = engine.makeWrittenDuration(base, { ...(dots === 0 ? {} : { dots }), ...(tuplet === undefined ? {} : { tuplet }) });
      if (sameFraction(engine.writtenDurationToFraction(candidate), value)) return candidate;
    }
  }
  return engine.makeWrittenDuration(4);
}

function pitchOf(value, engine, fallback = "C4") {
  if (value && typeof value.step === "string") {
    try {
      return engine.makePitch(value.step, Number(value.alter) || 0, Number(value.octave));
    } catch {
      // Fall through to the bounded fallback.
    }
  }
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(fallback);
  return engine.makePitch(match?.[1] ?? "C", match?.[2] === "#" ? 1 : match?.[2] === "b" ? -1 : 0, Number(match?.[3] ?? 4));
}

function lyricsOf(value) {
  if (!Array.isArray(value)) return undefined;
  const lyrics = value.flatMap((lyric, index) => {
    if (typeof lyric === "string") return [{ verse: String(index + 1), text: lyric }];
    if (lyric && typeof lyric.text === "string") return [{
      verse: String(lyric.verse ?? index + 1),
      text: lyric.text,
      ...(lyric.syllabic === "single" || lyric.syllabic === "begin" || lyric.syllabic === "middle" || lyric.syllabic === "end" ? { syllabic: lyric.syllabic } : {}),
      ...(lyric.extend === "start" || lyric.extend === "continue" || lyric.extend === "stop" ? { extend: lyric.extend } : {}),
      ...(lyric.placement === "above" || lyric.placement === "below" ? { placement: lyric.placement } : {}),
    }];
    return [];
  });
  return lyrics.length === 0 ? undefined : lyrics;
}

function tieOf(event) {
  const start = event.tieStart === true || event.tie?.start === true;
  const stop = event.tieStop === true || event.tie?.stop === true;
  return start || stop ? { ...(start ? { start: true } : {}), ...(stop ? { stop: true } : {}) } : undefined;
}

function slurOf(event) {
  const start = event.slurStart === true || event.slur?.start === true;
  const stop = event.slurStop === true || event.slur?.stop === true;
  const number = Number.isInteger(event.slur?.number) ? event.slur.number : undefined;
  const placement = event.slur?.placement === "above" || event.slur?.placement === "below" ? event.slur.placement : undefined;
  return start || stop
    ? {
      ...(start ? { start: true } : {}),
      ...(stop ? { stop: true } : {}),
      ...(number === undefined ? {} : { number }),
      ...(placement === undefined ? {} : { placement }),
    }
    : undefined;
}

function beamOf(event) {
  if (typeof event.beam === "string") return event.beam;
  const marker = Array.isArray(event.beamMarkers) ? event.beamMarkers[0] : undefined;
  return marker === undefined ? undefined : `${marker.number ?? 1}:${marker.value ?? "begin"}`;
}

function eventOf(event, engine) {
  const position = fractionOf(event.onsetPosition, engine, { numerator: 0, denominator: 1 });
  const duration = fractionOf(event.duration, engine, { numerator: 1, denominator: 4 });
  const writtenDuration = (() => {
    const value = event.writtenDuration;
    if (value && BASE_DURATIONS.includes(Number(value.base))) {
      const dots = Number(value.dots);
      const tuplet = value.tuplet;
      try {
        return engine.makeWrittenDuration(Number(value.base), {
          ...(Number.isInteger(dots) && dots > 0 ? { dots } : {}),
          ...(tuplet && Number.isInteger(tuplet.actual) && Number.isInteger(tuplet.normal) && tuplet.actual > 0 && tuplet.normal > 0 ? { tuplet: { actual: tuplet.actual, normal: tuplet.normal } } : {}),
        });
      } catch {
        // Fall through to the duration-derived written duration.
      }
    }
    return writtenDurationOf(duration, engine, event.tuplet);
  })();
  const id = String(event.id ?? "event");
  const tie = tieOf(event);
  const slur = slurOf(event);
  const lyrics = lyricsOf(event.lyricSyllables ?? event.lyrics);
  const dynamics = Array.isArray(event.dynamicMarks) ? event.dynamicMarks : Array.isArray(event.dynamics) ? event.dynamics.map((value) => typeof value === "string" ? { value } : value) : undefined;
  const beam = beamOf(event);
  const common = {
    id,
    position,
    writtenDuration,
    ...(tie === undefined ? {} : { tie }),
    ...(slur === undefined ? {} : { slur }),
    ...(lyrics === undefined ? {} : { lyrics }),
    ...(event.displayPitch === undefined ? {} : { displayPitch: pitchOf(event.displayPitch, engine) }),
    ...(Array.isArray(event.articulations) && event.articulations.length > 0 ? { articulations: event.articulations } : {}),
    ...(Array.isArray(event.ornaments) && event.ornaments.length > 0 ? { ornaments: event.ornaments } : {}),
    ...(Array.isArray(event.fingering) && event.fingering.length > 0 ? { fingering: event.fingering } : {}),
    ...(Array.isArray(event.guitarTechniques) && event.guitarTechniques.length > 0 ? { guitarTechniques: event.guitarTechniques } : {}),
    ...(["normal", "cautionary", "editorial", "parentheses"].includes(event.accidentalDisplay) ? { accidentalDisplay: event.accidentalDisplay } : {}),
    ...(dynamics === undefined || dynamics.length === 0 ? {} : { dynamics }),
    ...(event.stem === "up" || event.stem === "down" ? { stem: event.stem } : {}),
    ...(typeof event.notehead === "string" && event.notehead.trim().length > 0 ? { notehead: event.notehead } : {}),
    ...(beam === undefined ? {} : { beam }),
    ...(event.cue === true ? { cue: true } : {}),
    ...(typeof event.noteSize === "number" ? { noteSize: event.noteSize } : {}),
    ...(event.grace === true ? { grace: true } : {}),
    ...(event.graceSlash === true ? { graceSlash: true } : {}),
    ...(Array.isArray(event.wavyLines) && event.wavyLines.length > 0 ? { wavyLines: event.wavyLines } : {}),
    ...(event.arpeggio === undefined ? {} : { arpeggio: event.arpeggio }),
    ...(event.nonArpeggiate === undefined ? {} : { nonArpeggiate: event.nonArpeggiate }),
    ...(event.tremolo === undefined ? {} : { tremolo: event.tremolo }),
    ...(event.glissando === undefined ? {} : { glissando: event.glissando }),
    ...(typeof event.string === "number" ? { string: event.string } : {}),
    ...(typeof event.fret === "number" ? { fret: event.fret } : {}),
  };
  if (event.kind === "rest") return engine.makeRest(common);
  if (event.kind === "chord" && Array.isArray(event.pitches) && event.pitches.length > 0) {
    const pitches = event.pitches.map((value) => pitchOf(value, engine));
    if (pitches.length === 1) return engine.makeNote({ ...common, pitch: pitches[0] });
    return engine.makeChord({
      ...common,
      pitches,
      ...(Array.isArray(event.pitchSounding) ? { soundingPitches: event.pitchSounding.map((value) => pitchOf(value, engine)) } : {}),
      ...(Array.isArray(event.pitchStrings) ? { toneStrings: event.pitchStrings } : {}),
      ...(Array.isArray(event.pitchFrets) ? { toneFrets: event.pitchFrets } : {}),
      ...(Array.isArray(event.pitchAccidentals) ? { toneAccidentalDisplays: event.pitchAccidentals } : {}),
      ...(Array.isArray(event.pitchTies) ? { toneTies: event.pitchTies.map((value) => {
        if (value === undefined || value === null) return undefined;
        const start = value.tieStart === true || value.start === true || value === "start";
        const stop = value.tieStop === true || value.stop === true || value === "stop";
        return start || stop ? { ...(start ? { start: true } : {}), ...(stop ? { stop: true } : {}) } : undefined;
      }) } : {}),
    });
  }
  if (event.kind === "unpitched") {
    return engine.makeNote({ ...common, pitch: pitchOf({ step: event.displayStep, octave: event.displayOctave }, engine) });
  }
  return engine.makeNote({ ...common, pitch: pitchOf(event.pitch, engine), ...(event.soundingPitch === undefined ? {} : { soundingPitch: pitchOf(event.soundingPitch, engine) }) });
}

function directionOf(direction, engine) {
  const kind = ["tempo", "dynamic", "rehearsal", "hairpin", "ottava", "pedal"].includes(direction.kind) ? direction.kind : "text";
  return {
    id: String(direction.id ?? "direction"),
    position: fractionOf(direction.onsetPosition, engine, { numerator: 0, denominator: 1 }),
    kind,
    value: String(direction.value ?? ""),
    ...(direction.placement === "above" || direction.placement === "below" ? { placement: direction.placement } : {}),
    ...(direction.octaveShift === undefined ? {} : { octaveShift: direction.octaveShift }),
    ...(direction.pedal === undefined ? {} : { pedal: direction.pedal }),
  };
}

function barlineOf(barline, engine) {
  const location = barline.location === "left" ? "left" : "right";
  const repeat = barline.repeat && (barline.repeat.direction === "forward" || barline.repeat.direction === "backward")
    ? { direction: barline.repeat.direction, ...(Number.isInteger(barline.repeat.times) ? { times: barline.repeat.times } : {}) }
    : undefined;
  const endings = Array.isArray(barline.endings)
    ? barline.endings.filter((ending) => ending && typeof ending.number === "string" && ["start", "stop", "discontinue"].includes(ending.type))
    : undefined;
  return engine.makeBarline({
    location,
    ...(typeof barline.style === "string" && barline.style.length > 0 ? { style: barline.style } : {}),
    ...(repeat === undefined ? {} : { repeat }),
    ...(endings === undefined || endings.length === 0 ? {} : { endings }),
  });
}

function chordSymbolOf(symbol) {
  const root = symbol.root ?? {};
  const alter = Number(root.alter) === 1 ? "#" : Number(root.alter) === -1 ? "b" : "";
  const quality = typeof symbol.quality === "string" && symbol.quality.length > 0 ? symbol.quality : "major";
  return {
    id: String(symbol.id ?? "chord-symbol"),
    position: symbol.onsetPosition ?? { numerator: 0, denominator: 1 },
    value: typeof symbol.value === "string" && symbol.value.length > 0 ? symbol.value : `${root.step ?? "C"}${alter} ${quality}`,
    ...(symbol.placement === "above" || symbol.placement === "below" ? { placement: symbol.placement } : {}),
    ...(symbol.frame === undefined ? {} : { frame: symbol.frame }),
  };
}

function figuredBassOf(figured) {
  return {
    id: String(figured.id ?? "figured-bass"),
    position: figured.onsetPosition ?? figured.position ?? { numerator: 0, denominator: 1 },
    value: String(figured.value ?? ""),
    ...(figured.placement === "above" || figured.placement === "below" ? { placement: figured.placement } : {}),
  };
}

function navigationOf(control) {
  const kind = ["da-capo", "dal-segno", "to-coda", "fine", "segno", "coda"].includes(control.kind) ? control.kind : undefined;
  if (kind === undefined) return undefined;
  return {
    kind,
    ...(typeof control.targetId === "string" && control.targetId.length > 0 ? { targetId: control.targetId } : {}),
    ...(control.position === undefined ? {} : { position: control.position }),
  };
}

function measureOf(measure, engine) {
  const meter = measure.meter ?? measure.attributes?.time ?? { beats: 4, beatUnit: 4 };
  const clef = measure.clef ?? measure.attributes?.clef ?? { sign: "G", line: 2 };
  const key = measure.keySignature ?? measure.attributes?.key ?? { fifths: 0 };
  const tempo = measure.tempo ?? measure.attributes?.tempo;
  const attributes = engine.makeAttributes({
    clef: engine.makeClef(clef.sign, clef.line, clef.octaveChange),
    key: engine.makeKey(Number(key.fifths) || 0, key.mode),
    time: engine.makeTime(Number(meter.beats) || 4, Number(meter.beatUnit) || 4, meter.symbol),
    ...(tempo === undefined ? {} : { tempo: engine.makeTempo(Number(tempo.beatsPerMinute) || 120, Number(tempo.beatUnit) || 4, tempo.dots) }),
  });
  const voices = (measure.voices ?? []).map((voice, index) => engine.makeVoice({
    id: String(voice.id ?? `voice-${index + 1}`),
    number: Number(voice.number) || index + 1,
    events: (voice.events ?? []).map((event) => eventOf(event, engine)),
  }));
  const length = fractionOf(measure.length, engine, { numerator: Number(meter.beats) || 4, denominator: Number(meter.beatUnit) || 4 });
  return engine.makeMeasure({
    id: String(measure.id ?? "measure"),
    number: String(measure.number ?? "1"),
    ...(measure.implicit === true ? { implicit: true } : {}),
    length,
    ...(measure.layoutBreak === "system" || measure.layoutBreak === "page" ? { layoutBreak: measure.layoutBreak } : {}),
    ...(Number.isInteger(measure.multiMeasureRest) && measure.multiMeasureRest > 1 ? { multiMeasureRest: measure.multiMeasureRest } : {}),
    ...(measure.spacing === undefined ? {} : { spacing: measure.spacing }),
    attributes,
    voices: voices.length === 0 ? [engine.makeVoice({ id: `${measure.id ?? "measure"}-v1`, number: 1, events: [] })] : voices,
    ...(Array.isArray(measure.directions) && measure.directions.length > 0 ? { directions: measure.directions.map((direction) => directionOf(direction, engine)) } : {}),
    ...(Array.isArray(measure.barlines) && measure.barlines.length > 0 ? { barlines: measure.barlines.map((barline) => barlineOf(barline, engine)) } : {}),
    ...(Array.isArray(measure.chordSymbols) && measure.chordSymbols.length > 0 ? { chordSymbols: measure.chordSymbols.map(chordSymbolOf) } : {}),
    ...(Array.isArray(measure.figuredBass) && measure.figuredBass.length > 0 ? { figuredBass: measure.figuredBass.map(figuredBassOf) } : {}),
    ...(Array.isArray(measure.navigationControls) ? { navigation: measure.navigationControls.map(navigationOf).filter((value) => value !== undefined) } : {}),
  });
}


function writerEvent(event) {
  const common = {
    id: event.id,
    onsetPosition: event.position,
    onset: event.position.numerator / event.position.denominator,
    duration: event.duration,
    ...(event.writtenDuration === undefined ? {} : { writtenDuration: event.writtenDuration }),
    ...(event.beam === undefined ? {} : { beam: event.beam }),
    ...(event.stem === undefined ? {} : { stem: event.stem }),
    ...(event.articulations === undefined ? {} : { articulations: event.articulations }),
    ...(event.ornaments === undefined ? {} : { ornaments: event.ornaments }),
    ...(event.fingering === undefined ? {} : { fingering: event.fingering }),
    ...(event.guitarTechniques === undefined ? {} : { guitarTechniques: event.guitarTechniques }),
    ...(event.accidentalDisplay === undefined ? {} : { accidentalDisplay: event.accidentalDisplay }),
    ...(event.dynamics === undefined ? {} : { dynamics: event.dynamics.map((dynamic) => dynamic.value), dynamicMarks: event.dynamics }),
    ...(event.lyrics === undefined ? {} : { lyrics: event.lyrics.map((lyric) => lyric.text), lyricSyllables: event.lyrics }),
    ...(event.slur?.start === true ? { slurStart: true } : {}),
    ...(event.slur?.stop === true ? { slurStop: true } : {}),
    ...(event.slur === undefined ? {} : { slur: event.slur }),
    ...(event.displayPitch === undefined ? {} : { displayPitch: event.displayPitch }),
    ...(event.arpeggio === undefined ? {} : { arpeggio: event.arpeggio }),
    ...(event.nonArpeggiate === undefined ? {} : { nonArpeggiate: event.nonArpeggiate }),
    ...(event.tremolo === undefined ? {} : { tremolo: event.tremolo }),
    ...(event.glissando === undefined ? {} : { glissando: event.glissando }),
  };
  if (event.kind === "rest") return { kind: "rest", ...common };
  if (event.kind === "chord") {
    return {
      kind: "chord",
      ...common,
      pitches: event.tones.map((tone) => tone.pitch),
      pitchTies: event.tones.map((tone) => tone.tie === undefined ? {} : { ...(tone.tie.start === true ? { tieStart: true } : {}), ...(tone.tie.stop === true ? { tieStop: true } : {}) }),
      pitchSounding: event.tones.map((tone) => tone.soundingPitch),
      ...(event.tones.some((tone) => tone.string !== undefined) ? { pitchStrings: event.tones.map((tone) => tone.string) } : {}),
      ...(event.tones.some((tone) => tone.fret !== undefined) ? { pitchFrets: event.tones.map((tone) => tone.fret) } : {}),
      ...(event.tones.some((tone) => tone.accidentalDisplay !== undefined) ? { pitchAccidentals: event.tones.map((tone) => tone.accidentalDisplay) } : {}),
      ...(event.cue === true ? { cue: true } : {}),
      ...(event.noteSize === undefined ? {} : { noteSize: event.noteSize }),
      ...(event.grace === true ? { grace: true } : {}),
      ...(event.graceSlash === true ? { graceSlash: true } : {}),
      ...(event.wavyLines === undefined ? {} : { wavyLines: event.wavyLines }),
    };
  }
  return {
    kind: "note",
    ...common,
    pitch: event.pitch,
    ...(event.soundingPitch === undefined ? {} : { soundingPitch: event.soundingPitch }),
    ...(event.tie?.start === true ? { tieStart: true } : {}),
    ...(event.tie?.stop === true ? { tieStop: true } : {}),
    ...(event.notehead === undefined || event.notehead === "" ? {} : { notehead: event.notehead }),
    ...(event.cue === true ? { cue: true } : {}),
    ...(event.noteSize === undefined ? {} : { noteSize: event.noteSize }),
    ...(event.grace === true ? { grace: true } : {}),
    ...(event.graceSlash === true ? { graceSlash: true } : {}),
    ...(event.wavyLines === undefined ? {} : { wavyLines: event.wavyLines }),
    ...(event.string === undefined ? {} : { string: event.string }),
    ...(event.fret === undefined ? {} : { fret: event.fret }),
  };
}

function writerMeasure(measure, inherited = {}) {
  const time = measure.attributes?.time ?? inherited.time;
  const clef = measure.attributes?.clef ?? inherited.clef;
  const key = measure.attributes?.key ?? inherited.key;
  return {
    id: measure.id,
    number: Number.isFinite(Number(measure.number)) ? Number(measure.number) : measure.number,
    ...(measure.implicit === true ? { implicit: true } : {}),
    ...(measure.length === undefined ? {} : { length: measure.length }),
    ...(measure.layoutBreak === undefined ? {} : { layoutBreak: measure.layoutBreak }),
    ...(measure.multiMeasureRest === undefined ? {} : { multiMeasureRest: measure.multiMeasureRest }),
    ...(measure.spacing === undefined ? {} : { spacing: measure.spacing }),
    meter: time ?? { beats: 4, beatUnit: 4 },
    ...(clef === undefined ? {} : { clef }),
    ...(key === undefined ? {} : { keySignature: key }),
    ...(measure.attributes?.tempo === undefined ? {} : { tempo: measure.attributes.tempo }),
    ...(measure.directions === undefined ? {} : { directions: measure.directions.map((direction) => ({ id: direction.id, kind: direction.kind, value: direction.value, onsetPosition: direction.position, ...(direction.placement === undefined ? {} : { placement: direction.placement }), ...(direction.octaveShift === undefined ? {} : { octaveShift: direction.octaveShift }), ...(direction.pedal === undefined ? {} : { pedal: direction.pedal }) })) }),
    ...(measure.barlines === undefined ? {} : { barlines: measure.barlines }),
    ...(measure.chordSymbols === undefined ? {} : { chordSymbols: measure.chordSymbols.map((symbol) => ({ id: symbol.id, onsetPosition: symbol.position, value: symbol.value, root: { step: symbol.value.split(" ")[0]?.charAt(0) ?? "C", alter: symbol.value.includes("#") ? 1 : symbol.value.includes("b") ? -1 : 0 }, quality: symbol.value.split(" ")[1] ?? "major", ...(symbol.placement === undefined ? {} : { placement: symbol.placement }), ...(symbol.frame === undefined ? {} : { frame: symbol.frame }) })) }),
    ...(measure.figuredBass === undefined ? {} : { figuredBass: measure.figuredBass.map((figured) => ({ id: figured.id, onsetPosition: figured.position, value: figured.value, ...(figured.placement === undefined ? {} : { placement: figured.placement }) })) }),
    ...(measure.navigation === undefined ? {} : { navigationControls: measure.navigation }),
    voices: measure.voices.map((voice) => ({ id: voice.id, number: voice.number, events: voice.events.map(writerEvent) })),
  };
}

export function toWriterDocument(score) {
  return {
    schemaVersion: 1,
    id: score.id,
    title: score.title ?? "Untitled score",
    ...(score.subtitle === undefined ? {} : { subtitle: score.subtitle }),
    ...(score.composer === undefined ? {} : { composer: score.composer }),
    ...(score.lyricist === undefined ? {} : { lyricist: score.lyricist }),
    ...(score.copyright === undefined ? {} : { copyright: score.copyright }),
    ...(score.partGroups === undefined ? {} : { partGroups: score.partGroups }),
    ...(score.layout === undefined ? {} : { layout: score.layout }),
    instruments: score.instruments,
    parts: score.parts.map((part) => ({
      id: part.id,
      name: part.name,
      ...(part.instrumentId === undefined ? {} : { instrumentId: part.instrumentId }),
      staves: part.staves.map((staff) => {
        const inherited = { time: undefined, clef: undefined, key: undefined };
        return {
          id: staff.id,
          name: part.name,
          ...(staff.lines === undefined ? {} : { lines: staff.lines }),
          measures: staff.measures.map((measure) => {
            if (measure.attributes?.time !== undefined) inherited.time = measure.attributes.time;
            if (measure.attributes?.clef !== undefined) inherited.clef = measure.attributes.clef;
            if (measure.attributes?.key !== undefined) inherited.key = measure.attributes.key;
            return writerMeasure(measure, inherited);
          }),
        };
      }),
    })),
  };
}

export function toCanonicalScore(document, engine, options = {}) {
  const instruments = (Array.isArray(document.instruments) ? document.instruments : []).map((instrument) => engine.makeInstrument({
    id: String(instrument.id),
    name: String(instrument.name ?? "Instrument"),
    ...(instrument.percussion === true ? { percussion: true } : {}),
    ...(typeof instrument.midiProgram === "number" ? { midiProgram: instrument.midiProgram } : {}),
    ...(typeof instrument.midiBank === "number" ? { midiBank: instrument.midiBank } : {}),
    ...(typeof instrument.midiChannel === "number" ? { midiChannel: instrument.midiChannel } : {}),
  }));
  const instrumentIds = new Set(instruments.map((instrument) => instrument.id));
  const parts = (document.parts ?? []).map((part, partIndex) => {
    let instrumentId = typeof part.instrumentId === "string" ? part.instrumentId : `instrument-${part.id ?? partIndex + 1}`;
    if (!instrumentIds.has(instrumentId)) {
      const percussion = part.instrument?.family === "percussion" || part.staves?.some((staff) => staff.measures?.some((measure) => measure.clef?.sign === "percussion")) === true;
      instruments.push(engine.makeInstrument({ id: instrumentId, name: part.name ?? `Part ${partIndex + 1}`, ...(percussion ? { percussion: true } : {}) }));
      instrumentIds.add(instrumentId);
    }
    return engine.makePart({
      id: String(part.id ?? `part-${partIndex + 1}`),
      name: part.name ?? `Part ${partIndex + 1}`,
      instrumentId,
      staves: (part.staves ?? []).map((staff, staffIndex) => engine.makeStaff({
        id: String(staff.id ?? `staff-${staffIndex + 1}`),
        number: Number(staff.number) || staffIndex + 1,
        ...(Number.isInteger(staff.lines) && staff.lines > 0 ? { lines: staff.lines } : {}),
        measures: (staff.measures ?? []).map((measure) => measureOf(measure, engine)),
      })),
    });
  });
  const composer = options.composer === undefined || options.composer === "" ? document.composer : options.composer;
  return engine.makeScore({
    id: String(document.id ?? "writer-score"),
    title: document.title ?? "Untitled score",
    ...(document.subtitle === undefined ? {} : { subtitle: document.subtitle }),
    ...(composer === undefined || composer === "" ? {} : { composer }),
    ...(document.lyricist === undefined ? {} : { lyricist: document.lyricist }),
    ...(document.copyright === undefined ? {} : { copyright: document.copyright }),
    ...(document.partGroups === undefined ? {} : { partGroups: document.partGroups }),
    ...(document.layout === undefined ? {} : { layout: document.layout }),
    instruments,
    parts,
  });
}

export function transposeWriterDocument(document, engine, options, adapterOptions = {}) {
  if (engine === null || typeof engine !== "object" || typeof engine.transposeScore !== "function") {
    throw new TypeError("transposeWriterDocument requires a Notation Engine with transposeScore()");
  }
  const result = engine.transposeScore(toCanonicalScore(document, engine, adapterOptions), options);
  const transposed = toWriterDocument(result.score);
  transposed.parts = transposed.parts.map((part, index) => {
    const instrument = document.parts?.[index]?.instrument;
    return instrument === undefined ? part : { ...part, instrument };
  });
  return { document: transposed, diagnostics: result.diagnostics };
}
