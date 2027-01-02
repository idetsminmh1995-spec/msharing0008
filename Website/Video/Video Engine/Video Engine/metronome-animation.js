const DESIGN_NAMES = Object.freeze([
  "pulse-ring",
  "beat-bars",
  "pendulum",
  "neon-grid",
  "minimal-dots",
  "sweep-arc",
  "stage-lights",
  "staff-sheet",
  "lcd-panel",
  "color-blocks",
]);

const finitePositive = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
};

export function metronomeDesignName(design) {
  const index = Math.min(10, Math.max(1, Math.floor(Number(design) || 1))) - 1;
  return DESIGN_NAMES[index];
}

export function createMetronomeTimeline({ bpm = 120, beatCount = 4, durationSeconds = 8 } = {}) {
  const safeBpm = finitePositive(bpm, 120);
  const safeBeatCount = Math.min(32, Math.max(1, Math.floor(Number(beatCount) || 4)));
  const beatDuration = 60 / safeBpm;
  const duration = Math.max(beatDuration, finitePositive(durationSeconds, beatDuration * safeBeatCount));
  const beats = [];
  for (let start = 0, index = 0; start < duration + 1e-9; start += beatDuration, index += 1) {
    beats.push({
      index,
      beat: index % safeBeatCount + 1,
      bar: Math.floor(index / safeBeatCount),
      startSeconds: start,
      endSeconds: Math.min(duration, start + beatDuration),
      accent: index % safeBeatCount === 0,
    });
  }
  return Object.freeze({ bpm: safeBpm, beatCount: safeBeatCount, beatDuration, durationSeconds: duration, beats });
}

export function metronomeStateAtTime(timeline, seconds = 0) {
  const time = Math.max(0, Math.min(timeline?.durationSeconds ?? 0, Number(seconds) || 0));
  const beatDuration = finitePositive(timeline?.beatDuration, 0.5);
  const beatCount = Math.max(1, Math.floor(Number(timeline?.beatCount) || 4));
  const index = Math.floor(time / beatDuration + 1e-9);
  const phase = (time - index * beatDuration) / beatDuration;
  return {
    index,
    beat: index % beatCount + 1,
    bar: Math.floor(index / beatCount),
    phase: Math.min(1, Math.max(0, phase)),
    accent: index % beatCount === 0,
    progress: Math.min(1, Math.max(0, time / Math.max(beatDuration, timeline?.durationSeconds || beatDuration))),
  };
}

const colorFor = (design, accent) => design === 10 ? ["#ff3b30", "#ffcc00", "#30d158", "#0a84ff"][design % 4] : accent;

function drawLogo(context, image, width, height, ink) {
  const slotHeight = height * (width / height > 1.4 ? 0.074 : width / height < 0.75 ? 0.059 : 0.067);
  const slotWidth = slotHeight * 3.2;
  const x = (width - slotWidth) / 2;
  const y = height - slotHeight - height * 0.055;
  context.save();
  context.globalAlpha = image ? 1 : 0.55;
  if (image) {
    const scale = Math.min(slotWidth / image.width, slotHeight / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    context.drawImage(image, x + (slotWidth - drawWidth) / 2, y + (slotHeight - drawHeight) / 2, drawWidth, drawHeight);
  } else {
    context.setLineDash([Math.max(2, height * 0.004), Math.max(2, height * 0.006)]);
    context.strokeStyle = ink;
    context.lineWidth = Math.max(1, height * 0.002);
    context.strokeRect(x, y, slotWidth, slotHeight);
    context.font = `700 ${Math.max(8, slotHeight * 0.25)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = ink;
    context.fillText("YOUR LOGO", width / 2, y + slotHeight / 2);
  }
  context.restore();
}

export function composeMetronomeFrame(context, {
  width,
  height,
  design = 1,
  ratio = "16:9",
  bpm = 120,
  beatCount = 4,
  timeSeconds = 0,
  durationSeconds = 8,
  background = "#0a0d16",
  ink = "#ffffff",
  accent = "#ff375f",
  logoImage = null,
} = {}) {
  const timeline = createMetronomeTimeline({ bpm, beatCount, durationSeconds });
  const state = metronomeStateAtTime(timeline, timeSeconds);
  const selectedDesign = Math.min(10, Math.max(1, Math.floor(Number(design) || 1)));
  const pulse = Math.sin(state.phase * Math.PI);
  const active = colorFor(selectedDesign, accent);
  context.save();
  context.clearRect(0, 0, width, height);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  const centerX = width / 2;
  const centerY = height * 0.49;
  const unit = Math.min(width, height);
  context.lineCap = "round";
  context.lineJoin = "round";

  if (selectedDesign === 1 || selectedDesign === 6) {
    context.strokeStyle = active;
    context.globalAlpha = 0.22 + pulse * 0.3;
    context.lineWidth = unit * 0.012;
    context.beginPath();
    context.arc(centerX, centerY, unit * (0.16 + pulse * 0.07), 0, Math.PI * 2);
    context.stroke();
    if (selectedDesign === 6) {
      context.globalAlpha = 0.9;
      context.beginPath();
      context.arc(centerX, centerY, unit * 0.3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (state.index + state.phase) / beatCount);
      context.stroke();
    }
  } else if (selectedDesign === 2 || selectedDesign === 5) {
    const gap = unit * 0.025;
    const barWidth = Math.min(unit * 0.12, (width - gap * (beatCount + 1)) / beatCount);
    for (let index = 0; index < beatCount; index += 1) {
      const barHeight = unit * (0.14 + (index === state.beat - 1 ? 0.16 + pulse * 0.08 : 0.04 * index));
      const x = centerX - (barWidth * beatCount + gap * (beatCount - 1)) / 2 + index * (barWidth + gap);
      const y = centerY + unit * 0.15 - barHeight;
      context.fillStyle = index === state.beat - 1 ? active : `${ink}66`;
      context.fillRect(x, y, barWidth, barHeight);
    }
  } else if (selectedDesign === 3) {
    const swing = Math.cos((state.phase + state.index) * Math.PI) * 0.45;
    context.strokeStyle = active;
    context.lineWidth = unit * 0.014;
    context.beginPath();
    context.moveTo(centerX, centerY - unit * 0.26);
    context.lineTo(centerX + swing * unit * 0.24, centerY + unit * 0.2);
    context.stroke();
    context.fillStyle = active;
    context.beginPath();
    context.arc(centerX + swing * unit * 0.24, centerY + unit * 0.2, unit * 0.045, 0, Math.PI * 2);
    context.fill();
  } else if (selectedDesign === 4 || selectedDesign === 8) {
    context.strokeStyle = `${active}66`;
    context.lineWidth = Math.max(1, unit * 0.003);
    for (let line = -4; line <= 4; line += 1) {
      const offset = line * unit * 0.09;
      context.beginPath();
      context.moveTo(centerX - unit * 0.45, centerY + offset);
      context.lineTo(centerX + unit * 0.45, centerY + offset);
      context.stroke();
    }
    if (selectedDesign === 8) {
      context.strokeStyle = active;
      context.lineWidth = unit * 0.009;
      context.beginPath();
      context.moveTo(centerX - unit * 0.4 + state.progress * unit * 0.8, centerY - unit * 0.27);
      context.lineTo(centerX - unit * 0.4 + state.progress * unit * 0.8, centerY + unit * 0.27);
      context.stroke();
    }
  } else if (selectedDesign === 7) {
    for (let index = 0; index < beatCount; index += 1) {
      context.fillStyle = index === state.beat - 1 ? active : `${ink}33`;
      context.beginPath();
      context.arc(centerX + (index - (beatCount - 1) / 2) * unit * 0.14, centerY, unit * (0.045 + (index === state.beat - 1 ? pulse * 0.025 : 0)), 0, Math.PI * 2);
      context.fill();
    }
  } else if (selectedDesign === 9) {
    context.fillStyle = `${active}22`;
    context.fillRect(centerX - unit * 0.34, centerY - unit * 0.18, unit * 0.68, unit * 0.36);
    context.strokeStyle = active;
    context.lineWidth = unit * 0.008;
    context.strokeRect(centerX - unit * 0.34, centerY - unit * 0.18, unit * 0.68, unit * 0.36);
  } else if (selectedDesign === 10) {
    context.fillStyle = active;
    context.globalAlpha = 0.3 + pulse * 0.4;
    context.fillRect(0, centerY - unit * 0.2, width * (0.2 + state.progress * 0.8), unit * 0.4);
  }

  context.globalAlpha = 1;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = ink;
  context.font = `800 ${Math.max(34, unit * (ratio === "9:16" ? 0.18 : 0.2))}px system-ui, sans-serif`;
  context.fillText(String(Math.round(Number(bpm) || 120)), centerX, height * 0.22);
  context.font = `700 ${Math.max(14, unit * 0.055)}px system-ui, sans-serif`;
  context.fillText(`${beatCount}/4`, centerX, height * 0.31);
  context.font = `700 ${Math.max(10, unit * 0.035)}px system-ui, sans-serif`;
  context.fillStyle = active;
  context.fillText(`BEAT ${state.beat}${state.accent ? " · ACCENT" : ""}`, centerX, height * 0.77);
  drawLogo(context, logoImage, width, height, ink);
  context.restore();
  return { design: selectedDesign, designName: metronomeDesignName(selectedDesign), ...state, timeline };
}
