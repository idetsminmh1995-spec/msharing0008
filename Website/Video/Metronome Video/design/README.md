# Metronome Video - design frames

Ten looks x three ratios = 30 video frames (static, BPM 120, 4/4, beat 1 active).
Source: Claude Design artifact "Metronome video designs". `canvas.json` lays the boards out.

| # | Slug | Look |
| --- | --- | --- |
| 01 | pulse-ring | navy, amber concentric rings |
| 02 | beat-bars | warm dark, coral equalizer bars |
| 03 | pendulum | cream, wooden metronome with swing rod |
| 04 | neon-grid | black, cyan/pink glow grid |
| 05 | minimal-dots | paper, huge numeral, red dots |
| 06 | sweep-arc | teal gauge with needle |
| 07 | stage-lights | purple spotlight beams |
| 08 | staff-sheet | paper, staff lines, red playhead |
| 09 | lcd-panel | green LCD digits |
| 10 | color-blocks | yellow, numbered colour squares |

Files: `D{nn}-{slug}-{16x9|1x1|9x16}.dc.html`.
Canvas sizes: 16:9 = 960x540, 1:1 = 540x540, 9:16 = 304x540.

Every frame has a dashed "YOUR LOGO" placeholder at the bottom (about 3.2:1; height 40 / 36 / 32 px
for 16:9 / 1:1 / 9:16). The real logo replaces it.
Fonts load from Google Fonts (one `css2` link per file).
