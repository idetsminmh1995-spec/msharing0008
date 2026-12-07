export interface LyricPlacement {
  readonly verse: number;
  readonly text: string;
  readonly x: number;
  readonly baselineY: number;
}

export function lyricPlacement(input: {
  readonly text: string;
  readonly x: number;
  readonly staffBottomY: number;
  readonly verse?: number;
}): LyricPlacement {
  const verse = input.verse ?? 1;
  return {
    verse,
    text: input.text,
    x: input.x,
    baselineY: input.staffBottomY - 1.5 - (verse - 1) * 1.2,
  };
}
