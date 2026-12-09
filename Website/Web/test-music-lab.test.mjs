import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUITAR_CHORDS,
  GUITAR_TUNING,
  PIANO_CHORDS,
  VIOLIN_CHORDS,
  VIOLIN_TUNING,
  buildMetronomePlan,
  chordNotes,
  closestGuitarString,
  detectPitch,
  nearestNote,
  noteFrequency,
} from './Web/music-lab/music-lab-core.js';

test('note frequencies follow A4 = 440 Hz', () => {
  assert.equal(noteFrequency('A4'), 440);
  assert.ok(Math.abs(noteFrequency('E2') - 82.4069) < 0.001);
  assert.ok(Math.abs(noteFrequency('E4') - 329.6276) < 0.001);
  assert.equal(noteFrequency('H2'), null);
});

test('nearest note and guitar string report cents', () => {
  assert.deepEqual(nearestNote(440), { note: 'A4', midi: 69, frequency: 440, targetFrequency: 440, cents: 0 });
  const sharp = nearestNote(445);
  assert.equal(sharp.note, 'A4');
  assert.ok(sharp.cents > 0 && sharp.cents < 25);
  const lowE = closestGuitarString(82.41);
  assert.equal(lowE.string, 6);
  assert.ok(Math.abs(lowE.cents) <= 1);
  const aString = closestGuitarString(110);
  assert.equal(aString.string, 5);
});

test('instrument chord tables carry playable notes', () => {
  assert.deepEqual(chordNotes('guitar', 'C'), ['C3', 'E3', 'G3', 'C4', 'E4']);
  assert.equal(GUITAR_CHORDS.G.frets.length, 6);
  assert.equal(PIANO_CHORDS.D.notes.length, 3);
  assert.equal(VIOLIN_CHORDS.Am.notes.length, 3);
  assert.equal(GUITAR_TUNING.length, 6);
  assert.equal(VIOLIN_TUNING.length, 4);
});

test('the metronome plan follows BPM and meter', () => {
  const plan = buildMetronomePlan({ bpm: 120, meter: '4/4' });
  assert.equal(plan.beatsPerBar, 4);
  assert.equal(plan.beatSeconds, 0.5);
  assert.deepEqual(plan.beats.map((beat) => beat.beat), [1, 2, 3, 4]);
  const sixEight = buildMetronomePlan({ bpm: 60, meter: '6/8' });
  assert.equal(sixEight.beatsPerBar, 6);
  assert.equal(sixEight.beats.length, 6);
  assert.equal(buildMetronomePlan({ bpm: 0, meter: '4/4' }), null);
});

test('pitch detection finds a synthetic A4 tone', () => {
  const sampleRate = 44100;
  const buffer = new Float32Array(2048);
  for (let index = 0; index < buffer.length; index += 1) buffer[index] = Math.sin(2 * Math.PI * 440 * index / sampleRate);
  const frequency = detectPitch(buffer, sampleRate);
  assert.ok(frequency !== null);
  assert.ok(Math.abs(frequency - 440) < 6, `detected ${frequency}`);
  assert.equal(detectPitch(new Float32Array(2048), sampleRate), null);
});
