export const STORAGE_KEY = "msharing.chordLyrics.songs.v1";

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const FLAT_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"]);

export function pitchClassOf(note) {
  const match = /^([A-G])([#b]?)$/.exec(String(note ?? "").trim());
  if (!match) return null;
  const index = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[match[1]];
  return (index + (match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0) + 12) % 12;
}

export function parseKey(key) {
  const match = /^([A-G][#b]?)(m)?$/.exec(String(key ?? "").trim());
  if (!match) return null;
  const pitchClass = pitchClassOf(match[1]);
  if (pitchClass === null) return null;
  return { root: match[1], pitchClass, minor: match[2] === "m" };
}

export function prefersFlat(key) {
  const parsed = parseKey(key);
  return parsed !== null && (parsed.root.includes("b") || FLAT_KEYS.has(parsed.root));
}

export function spellPitch(pitchClass, flat = false) {
  const names = flat ? FLAT_NAMES : SHARP_NAMES;
  return names[((pitchClass % 12) + 12) % 12];
}

export function transposeKey(key, semitones, flat = prefersFlat(key)) {
  const parsed = parseKey(key);
  if (!parsed || !Number.isFinite(semitones)) return String(key ?? "");
  return `${spellPitch(parsed.pitchClass + semitones, flat)}${parsed.minor ? "m" : ""}`;
}

export function keyOptions(key) {
  const parsed = parseKey(key);
  if (!parsed) return [];
  return Array.from({ length: 12 }, (_, index) => `${spellPitch(index, prefersFlat(key))}${parsed.minor ? "m" : ""}`);
}

export function keyDistance(fromKey, toKey) {
  const from = parseKey(fromKey);
  const to = parseKey(toKey);
  if (!from || !to) return 0;
  return (to.pitchClass - from.pitchClass + 12) % 12;
}

export function transposeChord(chord, semitones, flat = false) {
  const source = String(chord ?? "").trim();
  if (!source || /^(?:N\.?C\.?|—|-)$/i.test(source)) return source;
  const slash = /^(.+)\/([A-G][#b]?)$/.exec(source);
  const main = slash ? slash[1] : source;
  const bass = slash ? slash[2] : "";
  const root = /^([A-G][#b]?)(.*)$/.exec(main);
  if (!root) return source;
  const pitchClass = pitchClassOf(root[1]);
  if (pitchClass === null) return source;
  const rootText = spellPitch(pitchClass + semitones, flat);
  const bassText = bass ? `/${spellPitch(pitchClassOf(bass) + semitones, flat)}` : "";
  return `${rootText}${root[2]}${bassText}`;
}

export function parseSongBody(body) {
  return String(body ?? "").replace(/\r\n/g, "\n").split("\n").map((line) => {
    const segments = [];
    const pattern = /\[([^\]]+)\]/g;
    let pendingChord = "";
    let cursor = 0;
    let match;
    while ((match = pattern.exec(line)) !== null) {
      const text = line.slice(cursor, match.index);
      if (text || pendingChord) segments.push({ chord: pendingChord, text });
      pendingChord = match[1].trim();
      cursor = pattern.lastIndex;
    }
    const rest = line.slice(cursor);
    if (rest || pendingChord || segments.length === 0) segments.push({ chord: pendingChord, text: rest });
    return { segments };
  });
}

export function validateSong(input) {
  const errors = [];
  const title = String(input?.title ?? "").trim();
  const singer = String(input?.singer ?? "").trim();
  const composer = String(input?.composer ?? "").trim();
  const body = String(input?.body ?? "").trim();
  const bpm = Number(input?.bpm);
  const meter = String(input?.meter ?? "").trim();
  if (!title) errors.push("Song title is required.");
  if (!singer) errors.push("Singer is required.");
  if (!composer) errors.push("Composer is required.");
  if (!body) errors.push("Chord and lyric text is required.");
  if (!parseKey(input?.key)) errors.push("Key must be a note such as C, F#, Bb, Am or F#m.");
  if (!Number.isFinite(bpm) || bpm < 20 || bpm > 300) errors.push("BPM must be between 20 and 300.");
  const meterMatch = /^(\d{1,2})\/(2|4|8|16)$/.exec(meter);
  if (!meterMatch || Number(meterMatch[1]) < 1 || Number(meterMatch[1]) > 12) errors.push("Time signature must be written like 4/4, 3/4 or 6/8.");
  return { ok: errors.length === 0, errors };
}

export function createSong(input, options = {}) {
  const validation = validateSong(input);
  if (!validation.ok) throw new Error(validation.errors.join(" "));
  return {
    id: options.id ?? `song-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    title: String(input.title).trim(),
    singer: String(input.singer).trim(),
    composer: String(input.composer).trim(),
    key: String(input.key).trim(),
    bpm: Math.round(Number(input.bpm)),
    meter: String(input.meter).trim(),
    body: String(input.body).replace(/\r\n/g, "\n").trimEnd(),
    updatedAt: new Date().toISOString(),
  };
}

export function defaultSongs() {
  return [
    {
      id: "demo-morning",
      title: "မနက်ဖြန်နေ့",
      singer: "M Sharing Vocal",
      composer: "M Sharing",
      key: "C",
      bpm: 92,
      meter: "4/4",
      body: "[C]နေထွက်ချိန် လေပြေလေး [G]တိုက်ခတ်\n[Am]မနက်ဖြန်နေ့ [F]အလင်းရောင်\n[C]ငါတို့လမ်း [G]အတူတူ\n[F]သီချင်းတစ်ပုဒ် [C]ဆိုကြမယ်",
    },
    {
      id: "demo-road",
      title: "လမ်းကြောင်း",
      singer: "Hnin Wai",
      composer: "Hnin Wai",
      key: "G",
      bpm: 78,
      meter: "3/4",
      body: "[G]တောင်ကြားလမ်း [D]အဆုံးမှာ\n[Em]အလင်းတစ်ခု [C]စောင့်နေတယ်\n[G]ခြေလှမ်းတိုင်း [D]မလှမ်းတော့\n[C]အိမ်ပြန်လမ်း [G]မမေ့ဘူး",
    },
    {
      id: "demo-light",
      title: "အလင်းရောင်",
      singer: "Ko Aung",
      composer: "Ko Aung",
      key: "Am",
      bpm: 84,
      meter: "6/8",
      body: "[Am]အလင်းရောင် [F]ဖြည်းဖြည်းလာ\n[C]အမှောင်ထဲ [G]လမ်းပြ\n[Am]ရင်ခုန်သံ [F]တစ်ခုတည်း\n[C]သီချင်းအသစ် [G]စတင်",
    },
    {
      id: "demo-dream",
      title: "အိပ်မက်တစ်ခု",
      singer: "M Sharing Vocal",
      composer: "M Sharing",
      key: "D",
      bpm: 100,
      meter: "4/4",
      body: "[D]အိပ်မက်တစ်ခု [A]အတူမက်\n[Bm]မိုးကောင်းကင် [G]အောက်မှာ\n[D]ငါတို့သီချင်း [A]မကုန်သေး\n[G]နောက်တစ်ပုဒ် [D]စတင်မယ်",
    },
  ];
}

export function loadSongs(storage = globalThis.localStorage) {
  if (!storage) return defaultSongs();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return defaultSongs();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultSongs();
  } catch {
    return defaultSongs();
  }
}

export function saveSongs(songs, storage = globalThis.localStorage) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(songs));
    return true;
  } catch {
    return false;
  }
}

export function uniqueSingers(songs) {
  return [...new Set(songs.map((song) => song.singer).filter(Boolean))].sort((left, right) => left.localeCompare(right));
}

export function filterSongs(songs, singer = "all") {
  return singer === "all" ? songs : songs.filter((song) => song.singer === singer);
}

export function importSongs(text) {
  const parsed = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.songs) ? parsed.songs : null;
  if (!list) throw new Error("The JSON must be an array of songs or an object with a songs array.");
  return list.map((song) => createSong(song, { id: song.id }));
}

export function buildMetronomePlan({ bpm, meter, countInBars = 1, bars = 1 }) {
  const bpmValue = Number(bpm);
  const meterMatch = /^(\d{1,2})\/(2|4|8|16)$/.exec(String(meter ?? ""));
  if (!Number.isFinite(bpmValue) || bpmValue <= 0 || !meterMatch) return null;
  const beatsPerBar = Number(meterMatch[1]);
  const beatSeconds = 60 / bpmValue;
  const countInBeats = beatsPerBar * Math.max(0, countInBars);
  const totalBeats = countInBeats + beatsPerBar * Math.max(1, bars);
  const beats = Array.from({ length: totalBeats }, (_, index) => ({
    index,
    time: index * beatSeconds,
    bar: Math.floor(index / beatsPerBar) + 1,
    beat: (index % beatsPerBar) + 1,
    countIn: index < countInBeats,
    accent: index % beatsPerBar === 0,
  }));
  return { bpm: bpmValue, beatsPerBar, beatSeconds, countInBeats, beats };
}

const QUALITY_INTERVALS = [
  [/^(?:m|min|−)?7b5$|^ø7?$/, [0, 3, 6, 10]],
  [/^(?:dim|°)7$/, [0, 3, 6, 9]],
  [/^(?:dim|°)$/, [0, 3, 6]],
  [/^(?:aug|\+)$/, [0, 4, 8]],
  [/^sus2$/, [0, 2, 7]],
  [/^(?:sus4|sus)$/, [0, 5, 7]],
  [/^(?:maj|M|Δ)7$/, [0, 4, 7, 11]],
  [/^7$/, [0, 4, 7, 10]],
  [/^(?:m|min|−)7$/, [0, 3, 7, 10]],
  [/^(?:maj|M|Δ)9$/, [0, 4, 7, 11, 14]],
  [/^(?:m|min|−)9$/, [0, 3, 7, 10, 14]],
  [/^9$/, [0, 4, 7, 10, 14]],
  [/^add9$/, [0, 4, 7, 14]],
  [/^6$/, [0, 4, 7, 9]],
  [/^(?:m|min|−)6$/, [0, 3, 7, 9]],
  [/^(?:m|min|−)$/, [0, 3, 7]],
  [/^5$/, [0, 7]],
];

export function chordParts(chord) {
  const source = String(chord ?? "").trim();
  const slash = /^(.+)\/([A-G][#b]?)$/.exec(source);
  const main = slash ? slash[1] : source;
  const match = /^([A-G][#b]?)(.*)$/.exec(main);
  if (!match) return null;
  return { root: match[1], suffix: match[2].trim(), bass: slash ? slash[2] : "" };
}

function intervalsForQuality(suffix) {
  const quality = suffix.replace(/[()]/g, "").trim();
  for (const [pattern, intervals] of QUALITY_INTERVALS) {
    if (pattern.test(quality)) return intervals;
  }
  return [0, 4, 7];
}

export function chordTones(chord, flat = false) {
  const parts = chordParts(chord);
  if (!parts) return { root: "", quality: "", bass: "", notes: [], pitchClasses: [] };
  const rootPitch = pitchClassOf(parts.root);
  if (rootPitch === null) return { root: parts.root, quality: parts.suffix, bass: parts.bass, notes: [], pitchClasses: [] };
  const pitchClasses = intervalsForQuality(parts.suffix).map((interval) => (rootPitch + interval) % 12);
  if (parts.bass) {
    const bassPitch = pitchClassOf(parts.bass);
    if (bassPitch !== null && !pitchClasses.includes(bassPitch)) pitchClasses.push(bassPitch);
  }
  return {
    root: parts.root,
    quality: parts.suffix,
    bass: parts.bass,
    pitchClasses,
    notes: pitchClasses.map((pitchClass) => spellPitch(pitchClass, flat)),
  };
}

export function buildChordTimeline(song, options = {}) {
  const targetKey = options.key ?? song?.key ?? "C";
  const shift = keyDistance(song?.key ?? targetKey, targetKey);
  const flat = prefersFlat(targetKey);
  const meterMatch = /^(\d{1,2})\//.exec(String(song?.meter ?? "4/4"));
  const beatsPerBar = Math.max(1, Number(meterMatch?.[1] ?? 4));
  const timeline = [];
  let cursor = 0;
  parseSongBody(song?.body ?? "").forEach((line, lineIndex) => {
    const chords = line.segments
      .map((segment, segmentIndex) => ({ ...segment, segmentIndex }))
      .filter((segment) => segment.chord);
    if (chords.length === 0) return;
    const durationBeats = beatsPerBar / chords.length;
    chords.forEach((segment, index) => {
      timeline.push({
        chord: transposeChord(segment.chord, shift, flat),
        originalChord: segment.chord,
        lineIndex,
        segmentIndex: segment.segmentIndex,
        startBeat: cursor + index * durationBeats,
        durationBeats,
      });
    });
    cursor += beatsPerBar;
  });
  return timeline;
}
