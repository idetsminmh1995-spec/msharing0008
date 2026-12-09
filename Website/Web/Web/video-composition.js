import { DRUM_PADS, activeDrumPads } from "./drum-visuals.js";

const formatMetadata = (meter, bpm, countLabel) => [meter, bpm ? `${bpm} BPM` : "", countLabel ? `Count ${countLabel}` : ""].filter(Boolean).join("  ·  ");

export function composeVideoFrame(context, options) {
  const {
    width,
    height,
    background = "#080d16",
    ink = "#ffffff",
    accent = "#FF0006",
    titleOne = "Drum Performance",
    titleTwo = "M Sharing",
    titleOneSize = 24,
    titleTwoSize = 11,
    titleOneColor,
    titleTwoColor,
    meter,
    bpm,
    countLabel,
    notationImage = null,
    logoImage = null,
    pageNumber,
    pageCount,
    timeSeconds = 0,
    hits = [],
  } = options;
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.fillStyle = ink;
  const pad = width * 0.045;
  const logoSize = width * 0.06;
  let titleX = pad;
  if (logoImage) {
    context.drawImage(logoImage, pad, pad, logoSize, logoSize);
    titleX = pad + logoSize + width * 0.012;
  }
  const titleOnePx = Math.max(8, Math.round(height * titleOneSize / 400));
  const titleTwoPx = Math.max(6, Math.round(height * titleTwoSize / 400));
  context.textAlign = "left";
  context.textBaseline = "top";
  context.fillStyle = titleOneColor || ink;
  context.font = `700 ${titleOnePx}px system-ui, sans-serif`;
  context.fillText(titleOne, titleX, pad);
  context.fillStyle = titleTwoColor || ink;
  context.font = `600 ${titleTwoPx}px system-ui, sans-serif`;
  context.fillText(titleTwo, titleX, pad + titleOnePx + height * 0.012);
  context.textAlign = "right";
  context.font = `600 ${Math.round(height * 0.028)}px system-ui, sans-serif`;
  context.fillText(formatMetadata(meter, bpm, countLabel) || "—", width - pad, pad);
  if (notationImage) {
    const box = { x: pad, y: height * 0.23, width: width - pad * 2, height: height * 0.5 };
    const scale = Math.min(box.width / notationImage.width, box.height / notationImage.height);
    const drawWidth = notationImage.width * scale;
    const drawHeight = notationImage.height * scale;
    context.drawImage(notationImage, box.x + (box.width - drawWidth) / 2, box.y + (box.height - drawHeight) / 2, drawWidth, drawHeight);
  }
  drawDrumPads(context, { width, height, ink, accent, timeSeconds, hits });
  if (pageNumber !== undefined && pageCount > 1) {
    context.textAlign = "right";
    context.textBaseline = "bottom";
    context.font = `600 ${Math.round(height * 0.022)}px system-ui, sans-serif`;
    context.fillStyle = ink;
    context.fillText(`${pageNumber} / ${pageCount}`, width - pad, height - pad);
  }
}

function drawDrumPads(context, { width, height, ink, accent, timeSeconds, hits }) {
  const intensities = activeDrumPads(hits, timeSeconds);
  const gap = width * 0.012;
  const diameter = Math.min((width - width * 0.09 - gap * (DRUM_PADS.length - 1)) / DRUM_PADS.length, height * 0.11);
  const radius = diameter / 2;
  const rowY = height * 0.86;
  let x = (width - (diameter * DRUM_PADS.length + gap * (DRUM_PADS.length - 1))) / 2 + radius;
  for (let index = 0; index < DRUM_PADS.length; index += 1) {
    const intensity = intensities[index];
    context.save();
    context.beginPath();
    context.arc(x, rowY, radius * (1 + 0.16 * intensity), 0, Math.PI * 2);
    context.globalAlpha = 0.16 + 0.7 * intensity;
    context.fillStyle = intensity > 0.01 ? accent : ink;
    context.fill();
    context.globalAlpha = 0.5 + 0.5 * intensity;
    context.lineWidth = Math.max(1, height * 0.002);
    context.strokeStyle = ink;
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `700 ${Math.round(Math.max(9, height * 0.018))}px system-ui, sans-serif`;
    context.fillText(DRUM_PADS[index].label, x, rowY);
    context.restore();
    x += diameter + gap;
  }
}
