export const DYNAMIC_VELOCITY: Readonly<Record<string, number>> = {
  pppppp: 0.12,
  ppppp: 0.15,
  pppp: 0.18,
  ppp: 0.24,
  pp: 0.32,
  p: 0.42,
  mp: 0.55,
  mf: 0.68,
  f: 0.8,
  ff: 0.9,
  fff: 0.97,
  ffff: 1,
  fffff: 0.99,
  ffffff: 1,
  pf: 0.76,
  sf: 0.88,
  sfp: 0.82,
  sfpp: 0.76,
  sff: 0.96,
  fp: 0.76,
  rf: 0.82,
  rfz: 0.88,
  sfz: 0.92,
  sffz: 0.96,
  fz: 0.9,
  n: 0.68,
  z: 0.12,
};

export function dynamicVelocity(value: string | undefined, fallback: number): number | undefined {
  if (value === undefined) return undefined;
  return DYNAMIC_VELOCITY[value.trim().toLowerCase()];
}
