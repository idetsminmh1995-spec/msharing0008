/**
 * Deterministic scores of a known size, for the scalability tests (PLAN.md
 * Part T.1). Nothing here is random: the same tier always produces the same
 * bytes, so a size or timing change means the engine changed, not the input.
 *
 * Tiers, from PLAN.md T.1:
 *   small   8 measures, 1 part,  1 staff,  1 voice  ~ 8 notes
 *   medium  40 measures, 2 parts, 2 staves, 2 voices ~ 160 notes
 *   large  200 measures, 4 parts, 2 staves, 2 voices ~ 3200 notes
 */
export const TIERS = {
  small: { measures: 8, parts: 1, staves: 1, voices: 1 },
  medium: { measures: 40, parts: 2, staves: 2, voices: 2 },
  large: { measures: 200, parts: 4, staves: 2, voices: 2 },
};

const PITCHES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** One note; the pitch cycles so a diff shows up if generation drifts. */
function note(index, { staff, voice, chord = false }) {
  const step = PITCHES[index % PITCHES.length];
  const octave = 4 + Math.floor((index / PITCHES.length) % 2);
  const accidental = index % 7 === 3 ? '<alter>1</alter>' : '';
  return (
    '<note>' +
    (chord ? '<chord/>' : '') +
    `<pitch><step>${step}</step>${accidental}<octave>${octave}</octave></pitch>` +
    '<duration>4</duration>' +
    `<voice>${voice}</voice>` +
    '<type>quarter</type>' +
    `<staff>${staff}</staff>` +
    '</note>'
  );
}

function measure(number, tier, partIndex) {
  const body = [];
  let index = number * tier.voices * 4 + partIndex;
  for (let voice = 1; voice <= tier.voices; voice += 1) {
    if (voice > 1) body.push('<backup><duration>16</duration></backup>');
    for (let beat = 0; beat < 4; beat += 1) {
      const staff = tier.staves === 1 ? 1 : beat % 2 === 0 ? 1 : 2;
      body.push(note(index + beat, { staff, voice }));
      if (beat === 0 && voice === 1) {
        // A chord on the first beat, so chords are on the measured path.
        body.push(note(index + beat + 3, { staff, voice, chord: true }));
      }
    }
  }
  const attributes =
    number === 1
      ? '<attributes><divisions>4</divisions>' +
        '<key><fifths>0</fifths></key>' +
        '<time><beats>4</beats><beat-type>4</beat-type></time>' +
        (tier.staves > 1 ? `<staves>${tier.staves}</staves>` : '') +
        '<clef><sign>G</sign><line>2</line></clef>' +
        (tier.staves > 1 ? '<clef number="2"><sign>F</sign><line>4</line></clef>' : '') +
        '</attributes>'
      : '';
  return `<measure number="${number}">${attributes}${body.join('')}</measure>`;
}

/** A score of the named tier, as MusicXML text. */
export function generateScore(tierName) {
  const tier = TIERS[tierName];
  if (!tier) throw new Error(`unknown tier: ${tierName}`);
  const parts = [];
  for (let p = 1; p <= tier.parts; p += 1) {
    const measures = [];
    for (let m = 1; m <= tier.measures; m += 1) measures.push(measure(m, tier, p));
    parts.push(`<part id="P${p}">${measures.join('')}</part>`);
  }
  const partList = Array.from(
    { length: tier.parts },
    (_, i) => `<score-part id="P${i + 1}"><part-name>Part ${i + 1}</part-name></score-part>`,
  ).join('');
  return (
    '<score-partwise version="4.0"><part-list>' +
    partList +
    '</part-list>' +
    parts.join('') +
    '</score-partwise>'
  );
}
