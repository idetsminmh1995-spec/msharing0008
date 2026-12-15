import { DRUM_KIT_INK_TOP_RATIO, activeDrumHighlights } from "./drum-kit.js";

const TITLE_REFERENCE_HEIGHT = 400;

const metadataCards = (meter, bpm, countLabel) => [
  { label: "TIME", value: meter || "—" },
  { label: "BPM", value: bpm ? String(bpm) : "—" },
  { label: "COUNTS", value: countLabel || "—" },
];

const fitFontSize = (context, text, maxWidth, startSize, weight) => {
  let size = Math.max(8, Math.round(startSize));
  for (; size > 8; size -= 1) {
    context.font = `${weight} ${size}px system-ui, sans-serif`;
    if (context.measureText(text).width <= maxWidth) break;
  }
  return size;
};

const roundedRect = (context, x, y, width, height, radius) => {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
};

const drawDrumMark = (context, x, y, size) => {
  const stroke = size * 0.05;
  const centerX = x + size / 2;
  const left = x + size * 0.18;
  const right = x + size * 0.82;
  const top = y + size * 0.3;
  const bottom = y + size * 0.72;
  context.strokeStyle = "#ffffff";
  context.lineWidth = stroke;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.ellipse(centerX, top, size * 0.32, size * 0.12, 0, 0, Math.PI * 2);
  context.moveTo(left, top);
  context.lineTo(left, bottom);
  context.quadraticCurveTo(left, bottom + size * 0.12, centerX, bottom + size * 0.12);
  context.quadraticCurveTo(right, bottom + size * 0.12, right, bottom);
  context.lineTo(right, top);
  context.stroke();
  context.beginPath();
  context.moveTo(left, top + size * 0.17);
  context.quadraticCurveTo(centerX, top + size * 0.29, right, top + size * 0.17);
  context.moveTo(left, top + size * 0.34);
  context.quadraticCurveTo(centerX, top + size * 0.46, right, top + size * 0.34);
  context.moveTo(x + size * 0.36, y + size * 0.27);
  context.lineTo(x + size * 0.64, y + size * 0.37);
  context.moveTo(x + size * 0.64, y + size * 0.27);
  context.lineTo(x + size * 0.36, y + size * 0.37);
  context.stroke();
};

const drawLogo = (context, logoImage, x, y, size, accent) => {
  if (logoImage) {
    context.drawImage(logoImage, x, y, size, size);
    return;
  }
  roundedRect(context, x, y, size, size, size * 0.12);
  context.fillStyle = accent;
  context.fill();
  drawDrumMark(context, x, y, size);
};

const drawTitleStrip = (context, options) => {
  const {
    width,
    height,
    ink,
    accent,
    titleOne,
    titleTwo,
    titleOneSize,
    titleTwoSize,
    titleOneColor,
    titleTwoColor,
    meter,
    bpm,
    countLabel,
    logoImage,
  } = options;
  const margin = width * 0.012;
  const stripHeight = height * 0.163;
  const stripY = margin;
  const logoSize = stripHeight * 0.8125;
  const logoY = stripY + (stripHeight - logoSize) / 2;
  drawLogo(context, logoImage, margin, logoY, logoSize, accent);

  const cards = metadataCards(meter, bpm, countLabel);
  const cardGap = width * 0.004;
  const cardWidth = width * 0.062;
  const cardHeight = height * 0.078;
  const cardsWidth = cardWidth * cards.length + cardGap * (cards.length - 1);
  const cardsX = width - margin - cardsWidth;
  const cardsY = stripY + (stripHeight - cardHeight) / 2;

  const titleX = margin + logoSize + stripHeight * 0.078;
  const titleMaxWidth = Math.max(width * 0.2, cardsX - titleX - width * 0.012);
  const titleOnePx = fitFontSize(
    context,
    titleOne,
    titleMaxWidth,
    height * titleOneSize / TITLE_REFERENCE_HEIGHT,
    "700",
  );
  const titleTwoPx = fitFontSize(
    context,
    titleTwo,
    titleMaxWidth,
    height * titleTwoSize / TITLE_REFERENCE_HEIGHT,
    "600",
  );
  const titleGap = height * 0.008;
  const titleBlockHeight = titleOnePx + titleGap + titleTwoPx;
  const titleY = stripY + (stripHeight - titleBlockHeight) / 2;
  context.textAlign = "left";
  context.textBaseline = "top";
  context.globalAlpha = 1;
  context.fillStyle = titleOneColor || ink;
  context.font = `700 ${titleOnePx}px system-ui, sans-serif`;
  context.fillText(titleOne, titleX, titleY);
  context.globalAlpha = 0.72;
  context.fillStyle = titleTwoColor || ink;
  context.font = `600 ${titleTwoPx}px system-ui, sans-serif`;
  context.fillText(titleTwo, titleX, titleY + titleOnePx + titleGap);
  context.globalAlpha = 1;

  const cardPadding = Math.max(4, height * 0.006);
  const labelPx = Math.max(7, Math.round(height * 0.018));
  const valuePx = Math.max(9, Math.round(height * 0.03));
  context.lineWidth = Math.max(1, height * 0.0022);
  context.strokeStyle = accent;
  for (let index = 0; index < cards.length; index += 1) {
    const cardX = cardsX + index * (cardWidth + cardGap);
    roundedRect(context, cardX, cardsY, cardWidth, cardHeight, cardHeight * 0.1);
    context.stroke();
    context.textAlign = "left";
    context.textBaseline = "top";
    context.globalAlpha = 0.72;
    context.fillStyle = ink;
    context.font = `800 ${labelPx}px system-ui, sans-serif`;
    context.fillText(cards[index].label, cardX + cardPadding, cardsY + cardPadding);
    context.globalAlpha = 1;
    context.fillStyle = ink;
    context.font = `800 ${valuePx}px system-ui, sans-serif`;
    context.fillText(cards[index].value, cardX + cardPadding, cardsY + cardPadding + labelPx + height * 0.006);
  }
};

export function drumKitPlacement(width, height, imageWidth, imageHeight) {
  const scale = Math.min(width / imageWidth, height / imageHeight);
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  return {
    x: (width - drawWidth) / 2,
    y: height - drawHeight,
    width: drawWidth,
    height: drawHeight,
    scale,
    inkTop: height - drawHeight + drawHeight * DRUM_KIT_INK_TOP_RATIO,
  };
}

function drawDrumKit(context, options) {
  const { width, height, drumKit, drumHits, timeSeconds } = options;
  if (!drumKit?.bodyImage) return null;
  const placement = drumKitPlacement(width, height, drumKit.bodyImage.width, drumKit.bodyImage.height);
  context.drawImage(drumKit.bodyImage, placement.x, placement.y, placement.width, placement.height);
  for (const { highlight, intensity } of activeDrumHighlights(drumKit, drumHits, timeSeconds)) {
    const image = highlight.image ?? drumKit.highlights?.find((item) => item.name === highlight.name)?.image;
    if (!image) continue;
    context.save();
    context.globalAlpha = 0.35 + 0.65 * intensity;
    context.drawImage(image, placement.x, placement.y, placement.width, placement.height);
    context.restore();
  }
  return placement;
}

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
    notationFit = "fit",
    cursor = null,
    cursorColor,
    logoImage = null,
    drumKit = null,
    drumHits = [],
    timeSeconds = 0,
  } = options;
  context.globalAlpha = 1;
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  const drumPlacement = drawDrumKit(context, { width, height, drumKit, drumHits, timeSeconds });
  drawTitleStrip(context, {
    width,
    height,
    ink,
    accent,
    titleOne,
    titleTwo,
    titleOneSize,
    titleTwoSize,
    titleOneColor,
    titleTwoColor,
    meter,
    bpm,
    countLabel,
    logoImage,
  });

  if (notationImage) {
    const margin = width * 0.012;
    const top = height * 0.163 + margin * 2;
    const bottom = drumPlacement ? Math.min(height * 0.94, drumPlacement.inkTop - margin) : height * 0.94;
    const box = {
      x: margin,
      y: top,
      width: width - margin * 2,
      height: Math.max(1, bottom - top),
    };
    const fitWidth = notationFit === "width";
    const scale = fitWidth
      ? box.width / notationImage.width
      : Math.min(box.width / notationImage.width, box.height / notationImage.height);
    const drawWidth = notationImage.width * scale;
    const drawHeight = notationImage.height * scale;
    const drawX = box.x + (box.width - drawWidth) / 2;
    let drawY = box.y + (box.height - drawHeight) / 2;
    if (fitWidth && drawHeight > box.height) {
      const pageScale = cursor && Number(cursor.pageWidth) > 0 ? notationImage.width / Number(cursor.pageWidth) : 1;
      const focusY = cursor
        ? ((Number(cursor.top) || 0) + (Number(cursor.bottom) || 0)) / 2 * pageScale * scale
        : drawHeight / 2;
      const sourceY = Math.max(0, Math.min(drawHeight - box.height, focusY - box.height / 2));
      context.drawImage(
        notationImage,
        0,
        sourceY / scale,
        notationImage.width,
        box.height / scale,
        drawX,
        box.y,
        drawWidth,
        box.height,
      );
      drawY = box.y - sourceY;
    } else {
      context.drawImage(notationImage, drawX, drawY, drawWidth, drawHeight);
    }
    if (cursor) {
      const pageScale = Number(cursor.pageWidth) > 0 ? notationImage.width / Number(cursor.pageWidth) : 1;
      const unit = scale * pageScale;
      const cursorWidth = Math.max(0.5, Number(cursor.width) || 2.4) * unit;
      const cursorHeight = Math.max(0.5, (Number(cursor.bottom) || 0) - (Number(cursor.top) || 0)) * unit;
      context.save();
      context.strokeStyle = cursorColor || accent;
      context.lineWidth = Math.max(2, height * 0.003);
      context.lineJoin = "round";
      roundedRect(
        context,
        drawX + Number(cursor.x) * unit - cursorWidth / 2,
        drawY + Number(cursor.top) * unit,
        cursorWidth,
        cursorHeight,
        cursorWidth / 2,
      );
      context.stroke();
      context.restore();
    }
  }
}
