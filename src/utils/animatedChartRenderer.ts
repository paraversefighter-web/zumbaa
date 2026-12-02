import gifshot from 'gifshot';
import { AnalyticsDataPoint, ExportThemeConfig, EXPORT_THEMES, ExportThemeId } from './analyticsUtils';

export interface AnimatedExportOptions {
  dataset: AnalyticsDataPoint[];
  graphType: 'area' | 'bar' | 'heatmap' | 'velocity';
  theme: ExportThemeConfig;
  isGhostOverlay: boolean;
  isCompareMode: boolean;
  includeBranding: boolean;
  aspectRatio: 'square' | 'banner'; // 1080x1080 or 1920x1080
  durationSeconds: number; // 2, 3, or 4 seconds
  fps: number; // 30 or 60
  metrics: {
    avgRate: number;
    totalCompleted: number;
    totalPlanned: number;
    streak: number;
    rankTitle: string;
    ghostAvgRate?: number;
  };
}

// Ease out cubic
export function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

// Ease out back (for playful bar bounce)
export function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Renders a single frame of the animated chart onto an HTML5 canvas at high resolution.
 * @param ctx 2D rendering context of target canvas
 * @param width Target canvas width
 * @param height Target canvas height
 * @param options Export configuration
 * @param progress 0.0 to 1.0 animation progress
 */
export function renderAnimatedChartFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: AnimatedExportOptions,
  progress: number
) {
  const { dataset, graphType, theme, isGhostOverlay, isCompareMode, includeBranding, metrics } = options;
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const easedProgress = easeOutCubic(clampedProgress);

  // 1. Clear background
  ctx.save();
  ctx.fillStyle = theme.cardBg;
  ctx.fillRect(0, 0, width, height);

  // Background ambient glow / gradient
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.4,
    50,
    width * 0.5,
    height * 0.5,
    width * 0.75
  );
  bgGrad.addColorStop(0, hexToRgba(theme.accentColor, 0.12));
  bgGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer decorative card border
  const margin = 32;
  const cardW = width - margin * 2;
  const cardH = height - margin * 2;
  const cardRadius = 24;

  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, margin, margin, cardW, cardH, cardRadius);
  ctx.stroke();

  // 2. Card Header
  const headerY = margin + 36;
  ctx.fillStyle = theme.textColor;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Execution Trajectory', margin + 30, headerY);

  // Subtitle
  ctx.fillStyle = theme.subtextColor;
  ctx.font = '500 15px monospace';
  const subtitle =
    graphType === 'heatmap'
      ? 'Daily Consistency & Habit Density'
      : graphType === 'velocity'
      ? 'Cumulative Goal Velocity Ascent'
      : graphType === 'bar'
      ? 'Daily Objective Volume Cleared'
      : 'Goal Completion Percentage Over Time';
  ctx.fillText(subtitle, margin + 30, headerY + 24);

  // Branding watermark in top-right
  if (includeBranding) {
    ctx.textAlign = 'right';
    ctx.font = 'italic bold 28px serif';
    ctx.fillStyle = theme.accentColor;
    ctx.fillText('zumba', width - margin - 30, headerY);

    ctx.font = '600 11px monospace';
    ctx.fillStyle = theme.subtextColor;
    ctx.fillText('GOAL ARCHITECTURE', width - margin - 30, headerY + 20);
  }

  // Divider line
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(margin + 30, headerY + 42);
  ctx.lineTo(width - margin - 30, headerY + 42);
  ctx.stroke();

  // 3. Chart Drawing Canvas Area
  const chartX = margin + 60;
  const chartY = headerY + 70;
  const chartW = width - margin * 2 - 120;
  const chartH = height - headerY - 210;

  if (dataset.length > 0) {
    if (graphType === 'heatmap') {
      renderAnimatedHeatmap(ctx, chartX, chartY, chartW, chartH, dataset, theme, easedProgress);
    } else if (graphType === 'bar') {
      renderAnimatedBarChart(ctx, chartX, chartY, chartW, chartH, dataset, theme, easedProgress, isGhostOverlay, isCompareMode);
    } else if (graphType === 'velocity') {
      renderAnimatedVelocityChart(ctx, chartX, chartY, chartW, chartH, dataset, theme, easedProgress, isGhostOverlay, isCompareMode);
    } else {
      // Default: Area / Line chart
      renderAnimatedAreaChart(ctx, chartX, chartY, chartW, chartH, dataset, theme, easedProgress, isGhostOverlay, isCompareMode);
    }
  }

  // 4. Footer KPI Counters (Interpolating upwards in real time)
  const footerY = height - margin - 80;
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(margin + 30, footerY);
  ctx.lineTo(width - margin - 30, footerY);
  ctx.stroke();

  const kpiCount = isGhostOverlay ? 4 : 3;
  const colW = (width - margin * 2 - 60) / kpiCount;

  // Animated KPI numbers
  const liveRate = Math.round(metrics.avgRate * easedProgress);
  const liveCompleted = Math.round(metrics.totalCompleted * easedProgress);
  const liveStreak = Math.round(metrics.streak * easedProgress);

  // Col 1: Success Rate
  renderKpiItem(ctx, margin + 30 + colW * 0, footerY + 25, 'SUCCESS RATE', `${liveRate}%`, theme.accentColor, theme.subtextColor);

  // Col 2: Quests Cleared
  renderKpiItem(ctx, margin + 30 + colW * 1, footerY + 25, 'QUESTS CLEARED', `${liveCompleted} done`, theme.textColor, theme.subtextColor);

  // Col 3: Streak Count
  renderKpiItem(ctx, margin + 30 + colW * 2, footerY + 25, 'CURRENT STREAK', `🔥 ${liveStreak} days`, '#f59e0b', theme.subtextColor);

  // Col 4: Ghost Racer Benchmark (if enabled)
  if (isGhostOverlay && kpiCount === 4) {
    const liveGhostRate = Math.round((metrics.ghostAvgRate || 95) * easedProgress);
    renderKpiItem(ctx, margin + 30 + colW * 3, footerY + 25, '🏎️ GHOST RECORD', `${liveGhostRate}% benchmark`, '#fbbf24', theme.subtextColor);
  }

  ctx.restore();
}

/**
 * Draws Area & Line chart with left-to-right drawing tracer and neon comet head.
 */
function renderAnimatedAreaChart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dataset: AnalyticsDataPoint[],
  theme: ExportThemeConfig,
  progress: number,
  isGhost: boolean,
  isCompare: boolean
) {
  // Draw Grid Lines
  ctx.strokeStyle = hexToRgba(theme.borderColor, 0.4);
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  for (let i = 0; i <= 4; i++) {
    const gy = y + (h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();

    // Y Axis labels
    ctx.fillStyle = theme.subtextColor;
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${100 - i * 25}%`, x - 12, gy + 4);
  }
  ctx.setLineDash([]);

  if (dataset.length < 2) return;

  const pointCount = dataset.length;
  const stepX = w / (pointCount - 1);

  // Interpolated line points up to current progress
  const maxIndexFloat = (pointCount - 1) * progress;
  const activeIndex = Math.floor(maxIndexFloat);
  const frac = maxIndexFloat - activeIndex;

  // 1. Draw Ghost Overlay Line (if enabled)
  if (isGhost) {
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let i = 0; i <= activeIndex; i++) {
      const rate = dataset[i].ghostCompletionRate ?? 95;
      const px = x + i * stepX;
      const py = y + h - (rate / 100) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (activeIndex < pointCount - 1) {
      const r1 = dataset[activeIndex].ghostCompletionRate ?? 95;
      const r2 = dataset[activeIndex + 1].ghostCompletionRate ?? 95;
      const interpRate = r1 + (r2 - r1) * frac;
      const px = x + maxIndexFloat * stepX;
      const py = y + h - (interpRate / 100) * h;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2. Draw Compare Prior Line (if enabled)
  if (isCompare) {
    ctx.save();
    ctx.strokeStyle = theme.chartCompareColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let i = 0; i <= activeIndex; i++) {
      const rate = dataset[i].compareCompletionRate ?? 0;
      const px = x + i * stepX;
      const py = y + h - (rate / 100) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (activeIndex < pointCount - 1) {
      const r1 = dataset[activeIndex].compareCompletionRate ?? 0;
      const r2 = dataset[activeIndex + 1].compareCompletionRate ?? 0;
      const interpRate = r1 + (r2 - r1) * frac;
      const px = x + maxIndexFloat * stepX;
      const py = y + h - (interpRate / 100) * h;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 3. Draw Area Fill Under Curve
  const drawnPoints: { x: number; y: number }[] = [];
  for (let i = 0; i <= activeIndex; i++) {
    const rate = dataset[i].completionRate;
    const px = x + i * stepX;
    const py = y + h - (rate / 100) * h;
    drawnPoints.push({ x: px, y: py });
  }
  if (activeIndex < pointCount - 1) {
    const r1 = dataset[activeIndex].completionRate;
    const r2 = dataset[activeIndex + 1].completionRate;
    const interpRate = r1 + (r2 - r1) * frac;
    const px = x + maxIndexFloat * stepX;
    const py = y + h - (interpRate / 100) * h;
    drawnPoints.push({ x: px, y: py });
  }

  if (drawnPoints.length > 0) {
    // Fill Gradient Area
    ctx.save();
    const areaGrad = ctx.createLinearGradient(0, y, 0, y + h);
    areaGrad.addColorStop(0, hexToRgba(theme.accentColor, 0.45));
    areaGrad.addColorStop(1, hexToRgba(theme.accentColor, 0.0));

    ctx.fillStyle = areaGrad;
    ctx.beginPath();
    ctx.moveTo(drawnPoints[0].x, y + h);
    drawnPoints.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(drawnPoints[drawnPoints.length - 1].x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Stroke Active Main Curve
    ctx.save();
    ctx.strokeStyle = theme.chartLineColor;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = theme.accentColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    drawnPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    // 5. Tracer Head Comet Particle
    const tip = drawnPoints[drawnPoints.length - 1];
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = theme.accentColor;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // X Axis Dates
  const labelInterval = Math.max(1, Math.floor(pointCount / 6));
  ctx.fillStyle = theme.subtextColor;
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  dataset.forEach((d, idx) => {
    if (idx % labelInterval === 0 || idx === pointCount - 1) {
      const px = x + idx * stepX;
      ctx.fillText(d.label, px, y + h + 20);
    }
  });
}

/**
 * Draws animated Bar Chart with upward elastic surge.
 */
function renderAnimatedBarChart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dataset: AnalyticsDataPoint[],
  theme: ExportThemeConfig,
  progress: number,
  isGhost: boolean,
  isCompare: boolean
) {
  // Grid Lines
  ctx.strokeStyle = hexToRgba(theme.borderColor, 0.4);
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  for (let i = 0; i <= 4; i++) {
    const gy = y + (h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const count = dataset.length;
  const barWidth = Math.max(8, (w / count) * 0.65);
  const gap = (w - barWidth * count) / (count + 1);

  const maxVal = Math.max(...dataset.map((d) => Math.max(d.completedGoals, d.ghostCompletedGoals ?? 0, 5)));

  dataset.forEach((d, idx) => {
    // Stagger progress per bar
    const barDelay = (idx / count) * 0.4;
    const barProg = Math.max(0, Math.min(1, (progress - barDelay) / (1 - barDelay)));
    const easedBarProg = easeOutBack(barProg);

    const bx = x + gap + idx * (barWidth + gap);

    // Ghost Bar Behind
    if (isGhost && d.ghostCompletedGoals) {
      const ghostH = (d.ghostCompletedGoals / maxVal) * h * easedBarProg;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.3)';
      drawRoundedRect(ctx, bx, y + h - ghostH, barWidth, ghostH, 4);
      ctx.fill();
    }

    // Main Completed Bar
    const barH = Math.max(0, (d.completedGoals / maxVal) * h * easedBarProg);
    const by = y + h - barH;

    const barGrad = ctx.createLinearGradient(0, by, 0, by + barH);
    barGrad.addColorStop(0, theme.accentColor);
    barGrad.addColorStop(1, hexToRgba(theme.accentColor, 0.6));

    ctx.fillStyle = barGrad;
    ctx.shadowColor = hexToRgba(theme.accentColor, 0.3);
    ctx.shadowBlur = 8;
    drawRoundedRect(ctx, bx, by, barWidth, barH, 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Value badge on top
    if (barProg > 0.8 && d.completedGoals > 0) {
      ctx.fillStyle = theme.textColor;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${d.completedGoals}`, bx + barWidth / 2, by - 6);
    }

    // X axis label
    if (count <= 14 || idx % Math.ceil(count / 7) === 0) {
      ctx.fillStyle = theme.subtextColor;
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, bx + barWidth / 2, y + h + 18);
    }
  });
}

/**
 * Draws Heatmap Activity Matrix with wave/ripple ignition cascade.
 */
function renderAnimatedHeatmap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dataset: AnalyticsDataPoint[],
  theme: ExportThemeConfig,
  progress: number
) {
  const totalCells = dataset.length;
  const cols = Math.min(20, Math.ceil(Math.sqrt(totalCells * 1.8)));
  const rows = Math.ceil(totalCells / cols);

  const cellSize = Math.min((w - (cols - 1) * 6) / cols, (h - (rows - 1) * 6) / rows);
  const startX = x + (w - (cols * (cellSize + 6) - 6)) / 2;
  const startY = y + (h - (rows * (cellSize + 6) - 6)) / 2;

  dataset.forEach((d, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);

    const cx = startX + col * (cellSize + 6);
    const cy = startY + row * (cellSize + 6);

    // Progressive ripple effect
    const cellDelay = (idx / totalCells) * 0.75;
    const cellProg = Math.max(0, Math.min(1, (progress - cellDelay) / 0.25));

    const rate = d.completionRate;
    let baseColor = 'rgba(255,255,255,0.06)';
    if (rate >= 90) baseColor = theme.accentColor;
    else if (rate >= 70) baseColor = hexToRgba(theme.accentColor, 0.75);
    else if (rate >= 40) baseColor = hexToRgba(theme.accentColor, 0.45);
    else if (rate > 0) baseColor = hexToRgba(theme.accentColor, 0.2);

    // Scale animation during ignition
    const scale = 0.3 + cellProg * 0.7;
    const drawSize = cellSize * scale;
    const drawX = cx + (cellSize - drawSize) / 2;
    const drawY = cy + (cellSize - drawSize) / 2;

    ctx.save();
    if (cellProg > 0) {
      ctx.fillStyle = baseColor;
      if (rate >= 90 && cellProg > 0.8) {
        ctx.shadowColor = theme.accentColor;
        ctx.shadowBlur = 10;
      }
      drawRoundedRect(ctx, drawX, drawY, drawSize, drawSize, 6);
      ctx.fill();

      // Day label
      if (drawSize > 24) {
        ctx.fillStyle = rate >= 70 ? '#ffffff' : theme.textColor;
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.date.slice(8), cx + cellSize / 2, cy + cellSize / 2 + 3);
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      drawRoundedRect(ctx, cx, cy, cellSize, cellSize, 6);
      ctx.fill();
    }
    ctx.restore();
  });
}

/**
 * Draws Velocity cumulative rocket trajectory.
 */
function renderAnimatedVelocityChart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dataset: AnalyticsDataPoint[],
  theme: ExportThemeConfig,
  progress: number,
  isGhost: boolean,
  isCompare: boolean
) {
  // Compute cumulative values
  let cum = 0;
  const cumData = dataset.map((d) => {
    cum += d.completedGoals;
    return { ...d, cumulative: cum };
  });
  const maxCum = Math.max(cum, 10);

  // Grid
  ctx.strokeStyle = hexToRgba(theme.borderColor, 0.4);
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  for (let i = 0; i <= 4; i++) {
    const gy = y + (h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const pointCount = cumData.length;
  if (pointCount < 2) return;
  const stepX = w / (pointCount - 1);

  const maxIndexFloat = (pointCount - 1) * progress;
  const activeIndex = Math.floor(maxIndexFloat);
  const frac = maxIndexFloat - activeIndex;

  const drawnPoints: { x: number; y: number }[] = [];
  for (let i = 0; i <= activeIndex; i++) {
    const val = cumData[i].cumulative;
    const px = x + i * stepX;
    const py = y + h - (val / maxCum) * h;
    drawnPoints.push({ x: px, y: py });
  }
  if (activeIndex < pointCount - 1) {
    const v1 = cumData[activeIndex].cumulative;
    const v2 = cumData[activeIndex + 1].cumulative;
    const interp = v1 + (v2 - v1) * frac;
    const px = x + maxIndexFloat * stepX;
    const py = y + h - (interp / maxCum) * h;
    drawnPoints.push({ x: px, y: py });
  }

  // Draw Area Fill
  if (drawnPoints.length > 0) {
    const areaGrad = ctx.createLinearGradient(0, y, 0, y + h);
    areaGrad.addColorStop(0, hexToRgba(theme.accentColor, 0.4));
    areaGrad.addColorStop(1, hexToRgba(theme.accentColor, 0.0));

    ctx.fillStyle = areaGrad;
    ctx.beginPath();
    ctx.moveTo(drawnPoints[0].x, y + h);
    drawnPoints.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(drawnPoints[drawnPoints.length - 1].x, y + h);
    ctx.closePath();
    ctx.fill();

    // Line
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 4;
    ctx.shadowColor = theme.accentColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    drawnPoints.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    // Rocket head
    const tip = drawnPoints[drawnPoints.length - 1];
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Helper to render single KPI pill on canvas
 */
function renderKpiItem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  value: string,
  valueColor: string,
  labelColor: string
) {
  ctx.fillStyle = labelColor;
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);

  ctx.fillStyle = valueColor;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(value, x, y + 26);
}

/**
 * Helper to draw rounded rectangle
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Helper to convert hex colors to rgba strings
 */
function hexToRgba(hex: string, alpha: number): string {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map((ch) => ch + ch).join('');
  }
  const num = parseInt(c.slice(0, 6), 16);
  if (isNaN(num)) return `rgba(255,255,255,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Record and export an animated MP4 / WebM video using HTML5 Canvas Stream and MediaRecorder.
 */
export async function exportAnimatedVideo(
  canvas: HTMLCanvasElement,
  options: AnimatedExportOptions,
  onProgress?: (p: number) => void
): Promise<{ blobUrl: string; mimeType: string }> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas 2D context');

  const width = options.aspectRatio === 'square' ? 1080 : 1920;
  const height = 1080;
  canvas.width = width;
  canvas.height = height;

  const durationMs = options.durationSeconds * 1000;
  const fps = options.fps || 60;
  const totalFrames = Math.round((durationMs / 1000) * fps);

  // Capture canvas video stream
  const stream = canvas.captureStream(fps);

  // Supported MIME types
  let mimeType = 'video/webm;codecs=vp9';
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    mimeType = 'video/webm';
  }
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    mimeType = 'video/mp4';
  }

  const mediaRecorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
    videoBitsPerSecond: 6000000 // 6 Mbps for high clarity
  });

  const chunks: Blob[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      resolve({ blobUrl, mimeType });
    };
    mediaRecorder.onerror = (err) => reject(err);

    mediaRecorder.start();

    let frame = 0;
    const interval = 1000 / fps;

    const renderLoop = () => {
      if (frame <= totalFrames) {
        const progress = frame / totalFrames;
        renderAnimatedChartFrame(ctx, width, height, options, progress);
        onProgress?.(Math.round(progress * 100));
        frame++;
        setTimeout(renderLoop, interval);
      } else {
        // Hold on final frame for 0.8s so viewer sees the complete state
        setTimeout(() => {
          mediaRecorder.stop();
        }, 800);
      }
    };

    renderLoop();
  });
}

/**
 * Record and export an animated GIF using gifshot.
 */
export async function exportAnimatedGIF(
  canvas: HTMLCanvasElement,
  options: AnimatedExportOptions,
  onProgress?: (p: number) => void
): Promise<string> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas 2D context');

  // For GIF, use standard resolution to keep file size lightweight and processing fast
  const gifW = options.aspectRatio === 'square' ? 600 : 800;
  const gifH = options.aspectRatio === 'square' ? 600 : 450;
  canvas.width = gifW;
  canvas.height = gifH;

  const totalFrames = 24; // 24 frames for smooth GIF loop
  const frameImages: string[] = [];

  for (let i = 0; i <= totalFrames; i++) {
    const progress = i / totalFrames;
    renderAnimatedChartFrame(ctx, gifW, gifH, options, progress);
    frameImages.push(canvas.toDataURL('image/png', 0.9));
    onProgress?.(Math.round((i / (totalFrames + 4)) * 70));
  }

  // Hold final frame for a few beats
  for (let h = 0; h < 4; h++) {
    frameImages.push(frameImages[frameImages.length - 1]);
  }

  return new Promise((resolve, reject) => {
    gifshot.createGIF(
      {
        images: frameImages,
        gifWidth: gifW,
        gifHeight: gifH,
        interval: 0.1, // 100ms per frame = ~2.5s animation
        numWorkers: 2,
        progressCallback: (captureProgress: number) => {
          onProgress?.(70 + Math.round(captureProgress * 30));
        }
      },
      (obj: any) => {
        if (!obj.error) {
          resolve(obj.image);
        } else {
          reject(new Error(obj.errorMsg || 'Failed to create GIF'));
        }
      }
    );
  });
}
