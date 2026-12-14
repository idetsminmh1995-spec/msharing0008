import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChordTimeline,
  buildMetronomePlan,
  chordTones,
  createSong,
  defaultSongs,
  filterSongs,
  importSongs,
  keyDistance,
  keyOptions,
  loadSongs,
  parseKey,
  parseSongBody,
  prefersFlat,
  saveSongs,
  transposeChord,
  transposeKey,
  uniqueSingers,
  validateSong,
} from './Web/chord-lyrics/chord-lyrics-core.js';

test('chord transposition keeps the quality and slash bass', () => {
  assert.equal(transposeChord('C', 2), 'D');
  assert.equal(transposeChord('Am7/G', 2), 'Bm7/A');
  assert.equal(transposeChord('Bbmaj7/D', 2, true), 'Cmaj7/E');
  assert.equal(transposeChord('F#m7', 1), 'Gm7');
  assert.equal(transposeChord('N.C.', 5), 'N.C.');
});

test('keys transpose with the mode and choose flat spellings for flat keys', () => {
  assert.deepEqual(parseKey('F#m'), { root: 'F#', pitchClass: 6, minor: true });
  assert.equal(transposeKey('F', 2, true), 'G');
  assert.equal(transposeKey('Am', 2), 'Bm');
  assert.equal(prefersFlat('Bb'), true);
  assert.equal(prefersFlat('C'), false);
  assert.equal(keyDistance('C', 'D'), 2);
  assert.equal(keyDistance('G', 'A'), 2);
  assert.deepEqual(keyOptions('C').slice(0, 4), ['C', 'C#', 'D', 'D#']);
});

test('bracketed chords attach to the lyric that follows them', () => {
  const [line] = parseSongBody('[C]Hello [G]world');
  assert.deepEqual(line.segments, [
    { chord: 'C', text: 'Hello ' },
    { chord: 'G', text: 'world' },
  ]);
  const [, second] = parseSongBody('[C]First\nplain lyric');
  assert.deepEqual(second.segments, [{ chord: '', text: 'plain lyric' }]);
});

test('song validation requires the admin metadata and a playable meter', () => {
  const good = { title: 'T', singer: 'S', composer: 'C', key: 'C', bpm: 90, meter: '4/4', body: '[C]la' };
  assert.equal(validateSong(good).ok, true);
  assert.equal(validateSong({ ...good, bpm: 0 }).ok, false);
  assert.equal(validateSong({ ...good, meter: '4/3' }).ok, false);
  assert.equal(validateSong({ ...good, key: 'H' }).ok, false);
  const song = createSong(good, { id: 'fixed' });
  assert.equal(song.id, 'fixed');
  assert.equal(song.bpm, 90);
});

test('the metronome counts one full bar before playing', () => {
  const plan = buildMetronomePlan({ bpm: 120, meter: '4/4', countInBars: 1, bars: 1 });
  assert.equal(plan.beatsPerBar, 4);
  assert.equal(plan.beatSeconds, 0.5);
  assert.equal(plan.countInBeats, 4);
  assert.deepEqual(plan.beats.slice(0, 5).map((beat) => [beat.time, beat.countIn, beat.accent]), [
    [0, true, true],
    [0.5, true, false],
    [1, true, false],
    [1.5, true, false],
    [2, false, true],
  ]);
  const sixEight = buildMetronomePlan({ bpm: 60, meter: '6/8', countInBars: 1, bars: 1 });
  assert.equal(sixEight.beatsPerBar, 6);
  assert.equal(sixEight.countInBeats, 6);
});

test('songs persist, filter and import without losing the singer index', () => {
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  };
  const songs = defaultSongs();
  assert.equal(uniqueSingers(songs).length, 3);
  assert.equal(filterSongs(songs, 'Hnin Wai').length, 1);
  assert.equal(saveSongs(songs, storage), true);
  assert.deepEqual(loadSongs(storage).map((song) => song.id), songs.map((song) => song.id));
  const imported = importSongs(JSON.stringify({ songs: [{ title: 'New', singer: 'New Singer', composer: 'C', key: 'D', bpm: 88, meter: '4/4', body: '[D]la' }] }));
  assert.equal(imported[0].singer, 'New Singer');
  assert.throws(() => importSongs('{"notSongs":[]}'), /array of songs/);
});

test('chord tones follow the chord quality and keep a slash bass', () => {
  assert.deepEqual(chordTones('C').notes, ['C', 'E', 'G']);
  assert.deepEqual(chordTones('Am7').notes, ['A', 'C', 'E', 'G']);
  assert.deepEqual(chordTones('Cmaj7').notes, ['C', 'E', 'G', 'B']);
  assert.deepEqual(chordTones('Bdim').notes, ['B', 'D', 'F']);
  assert.deepEqual(chordTones('Bdim7', true).notes, ['B', 'D', 'F', 'Ab']);
  assert.deepEqual(chordTones('C/E').notes, ['C', 'E', 'G']);
  assert.deepEqual(chordTones('D/F#').notes, ['D', 'F#', 'A']);
  assert.deepEqual(chordTones('Bb7', true).notes, ['Bb', 'D', 'F', 'Ab']);
});

test('the chord timeline follows the song bars and transposes its chords', () => {
  const song = {
    id: 'timeline', title: 'T', singer: 'S', composer: 'C', key: 'C', bpm: 120, meter: '4/4',
    body: '[C]one [G]two\nplain line\n[Am]three [F]four',
  };
  const timeline = buildChordTimeline(song);
  assert.deepEqual(timeline.map((entry) => entry.chord), ['C', 'G', 'Am', 'F']);
  assert.deepEqual(timeline.map((entry) => [entry.lineIndex, entry.segmentIndex, entry.startBeat, entry.durationBeats]), [
    [0, 0, 0, 2],
    [0, 1, 2, 2],
    [2, 0, 4, 2],
    [2, 1, 6, 2],
  ]);
  assert.deepEqual(buildChordTimeline(song, { key: 'D' }).map((entry) => entry.chord), ['D', 'A', 'Bm', 'G']);
});
