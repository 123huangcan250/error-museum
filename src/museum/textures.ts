import * as THREE from "three";

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { canvas, ctx };
}

function finish(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const SANS = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
const SERIF = 'Georgia, "Songti SC", "SimSun", serif';
const MONO = 'ui-monospace, "Consolas", "Courier New", monospace';

export function createPlaqueTexture(
  kicker: string,
  titleLines: string[],
  hint: string
): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#f6ecd4");
  bg.addColorStop(1, "#e4d1a8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#8f7746";
  ctx.lineWidth = 7;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  ctx.strokeStyle = "rgba(143,119,70,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  ctx.textAlign = "center";
  ctx.fillStyle = "#8a6b2f";
  ctx.font = `600 30px ${SERIF}`;
  ctx.fillText(kicker.toUpperCase(), W / 2, 96);

  ctx.fillStyle = "#241a10";
  titleLines.forEach((line, i) => {
    ctx.font = `${i === 0 ? 700 : 600} ${titleLines.length > 1 ? 56 : 62}px ${SANS}`;
    ctx.fillText(line, W / 2, 196 + i * 78);
  });

  ctx.strokeStyle = "rgba(143,119,70,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.27, 356);
  ctx.lineTo(W * 0.73, 356);
  ctx.stroke();

  ctx.fillStyle = "#6b5b49";
  ctx.font = `400 30px ${SANS}`;
  ctx.fillText(hint, W / 2, 414);

  ctx.fillStyle = "rgba(143,119,70,0.7)";
  ctx.font = `400 20px ${SERIF}`;
  ctx.fillText("THE MUSEUM OF ERRORS IN REASONING", W / 2, 462);

  return finish(canvas);
}

export function createNewspaperTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 640;
  const { canvas, ctx } = makeCanvas(W, H);

  ctx.fillStyle = "#efe6cf";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#2c241a";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.fillStyle = "#241c12";
  ctx.textAlign = "center";
  ctx.font = `700 44px ${SERIF}`;
  ctx.fillText("THE LITERARY", W / 2, 88);
  ctx.fillText("DIGEST", W / 2, 140);

  ctx.strokeStyle = "#2c241a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 172);
  ctx.lineTo(W - 40, 172);
  ctx.stroke();

  ctx.font = `600 30px ${SERIF}`;
  ctx.fillText("1936", W / 2, 236);
  ctx.font = `400 26px ${SERIF}`;
  ctx.fillText("NATIONAL POLL", W / 2, 280);
  ctx.fillText("STRAW VOTE", W / 2, 318);

  ctx.strokeStyle = "#2c241a";
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - 90, 366, 180, 150);
  ctx.fillStyle = "#8a7a5f";
  ctx.font = `400 20px ${SERIF}`;
  ctx.fillText("BALLOT", W / 2, 448);

  ctx.fillStyle = "#3a2f22";
  ctx.font = `400 18px ${SERIF}`;
  ctx.fillText("PRICE 5 CENTS", W / 2, 570);

  return finish(canvas);
}

export function createGlowTexture(): THREE.CanvasTexture {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,196,120,0.55)");
  g.addColorStop(0.45, "rgba(255,166,80,0.18)");
  g.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = finish(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneFloorTexture(): THREE.CanvasTexture {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const shades = ["#3c3125", "#40362a", "#372c21", "#3e3327"];
  const tile = S / 2;
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      ctx.fillStyle = shades[(gx + gy * 2) % shades.length];
      ctx.fillRect(gx * tile, gy * tile, tile, tile);
      for (let i = 0; i < 260; i++) {
        const a = 0.015 + Math.random() * 0.03;
        ctx.fillStyle = `rgba(255,224,180,${a})`;
        ctx.fillRect(
          gx * tile + Math.random() * tile,
          gy * tile + Math.random() * tile,
          2 + Math.random() * 3,
          1 + Math.random() * 2
        );
      }
    }
  }
  ctx.strokeStyle = "#1a140d";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, S);
  ctx.moveTo(tile, 0);
  ctx.lineTo(tile, S);
  ctx.moveTo(0, 0);
  ctx.lineTo(S, 0);
  ctx.moveTo(0, tile);
  ctx.lineTo(S, tile);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,170,0.05)";
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, tile - 10, tile - 10);
  ctx.strokeRect(tile + 5, 5, tile - 10, tile - 10);
  ctx.strokeRect(5, tile + 5, tile - 10, tile - 10);
  ctx.strokeRect(tile + 5, tile + 5, tile - 10, tile - 10);

  const tex = finish(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = 8;
  return tex;
}

export function createBallotTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#f4ecd9";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#5a4a35";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.fillStyle = "#2c241a";
  ctx.textAlign = "center";
  ctx.font = `700 30px ${SERIF}`;
  ctx.fillText("STRAW BALLOT", W / 2, 62);
  ctx.strokeStyle = "#8a7a5f";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(40, 84);
  ctx.lineTo(W - 40, 84);
  ctx.stroke();
  const rows = ["CANDIDATE A", "CANDIDATE B"];
  rows.forEach((row, i) => {
    const y = 128 + i * 62;
    ctx.strokeStyle = "#5a4a35";
    ctx.lineWidth = 2;
    ctx.strokeRect(70, y - 20, 26, 26);
    ctx.fillStyle = "#2c241a";
    ctx.textAlign = "left";
    ctx.font = `500 26px ${SERIF}`;
    ctx.fillText(row, 116, y);
  });
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(76, 112);
  ctx.lineTo(90, 128);
  ctx.moveTo(90, 112);
  ctx.lineTo(76, 128);
  ctx.stroke();
  ctx.fillStyle = "#6b5b45";
  ctx.textAlign = "center";
  ctx.font = `400 20px ${SERIF}`;
  ctx.fillText("RETURN BY NOVEMBER 3", W / 2, H - 40);

  const tex = finish(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHallTitleTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(201,169,106,0.92)";
  ctx.font = `600 118px ${SANS}`;
  ctx.fillText("统计思维展厅", W / 2, 190);
  ctx.fillStyle = "rgba(201,169,106,0.55)";
  ctx.font = `400 46px ${SERIF}`;
  ctx.fillText("S T A T I S T I C A L   R E A S O N I N G", W / 2, 268);
  ctx.strokeStyle = "rgba(201,169,106,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 360, 306);
  ctx.lineTo(W / 2 + 360, 306);
  ctx.stroke();
  ctx.fillStyle = "rgba(247,240,223,0.55)";
  ctx.font = `400 34px ${SANS}`;
  ctx.fillText("错误博物馆 · THE MUSEUM OF ERRORS IN REASONING", W / 2, 366);
  const tex = finish(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFrameCaptionTexture(
  subject: string,
  meta: string
): THREE.CanvasTexture {
  const W = 1024;
  const H = 192;
  const { canvas, ctx } = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#f2e7cd");
  bg.addColorStop(1, "#e2cfa6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8f7746";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8a6b2f";
  ctx.font = `600 24px ${SERIF}`;
  ctx.fillText("时代背景 · CONTEXT IMAGE — 非案例原始证据", W / 2, 50);
  ctx.fillStyle = "#241a10";
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText(subject, W / 2, 100);
  ctx.fillStyle = "#6b5b49";
  ctx.font = `400 22px ${SANS}`;
  ctx.fillText(meta, W / 2, 146);
  return finish(canvas);
}

export function createUnavailableTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 340;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#1a1511";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#6b5b49";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.textAlign = "center";
  ctx.fillStyle = "#9b876d";
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText("图片加载失败", W / 2, H / 2 - 6);
  ctx.font = `400 18px ${SERIF}`;
  ctx.fillText("IMAGE UNAVAILABLE", W / 2, H / 2 + 34);
  return finish(canvas);
}

export function createMagazineCoverTexture(photo: THREE.Texture): THREE.CanvasTexture {
  const W = 900;
  const H = 1200;
  const { canvas, ctx } = makeCanvas(W, H);

  const paper = ctx.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, "#f1e7d2");
  paper.addColorStop(1, "#ddcaa4");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#2b241b";
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.textAlign = "center";
  ctx.fillStyle = "#241d14";
  ctx.font = `700 66px ${SERIF}`;
  ctx.fillText("THE LITERARY", W / 2, 116);
  ctx.font = `700 84px ${SERIF}`;
  ctx.fillText("DIGEST", W / 2, 200);

  ctx.strokeStyle = "#241d14";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56, 232);
  ctx.lineTo(W - 56, 232);
  ctx.stroke();

  ctx.font = `600 26px ${SERIF}`;
  ctx.fillText("NATIONAL WEEKLY", W / 2, 272);

  const image = photo.image as HTMLImageElement | HTMLCanvasElement | undefined;
  const frame = { x: 58, y: 300, w: W - 116, h: 640 };
  ctx.fillStyle = "#1d1a15";
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  if (image?.width) {
    const scale = Math.max(frame.w / image.width, frame.h / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(frame.x, frame.y, frame.w, frame.h);
    ctx.clip();
    ctx.drawImage(image, frame.x + (frame.w - dw) / 2, frame.y + (frame.h - dh) / 2, dw, dh);
    ctx.restore();
    const wash = ctx.createLinearGradient(0, frame.y, 0, frame.y + frame.h);
    wash.addColorStop(0, "rgba(58,44,26,0.16)");
    wash.addColorStop(1, "rgba(32,24,14,0.42)");
    ctx.fillStyle = wash;
    ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  }

  ctx.fillStyle = "#241d14";
  ctx.font = `700 34px ${SERIF}`;
  ctx.fillText("ROOSEVELT OR LANDON?", W / 2, 1002);

  ctx.strokeStyle = "#5a4a35";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(96, 1032);
  ctx.lineTo(W - 96, 1032);
  ctx.stroke();

  ctx.fillStyle = "#3a2f22";
  ctx.font = `500 27px ${SERIF}`;
  ctx.fillText("OCTOBER 31, 1936", W / 2, 1084);
  ctx.font = `400 24px ${SERIF}`;
  ctx.fillText("FIVE CENTS", W / 2, 1128);

  ctx.fillStyle = "rgba(58,44,26,0.6)";
  ctx.font = `400 17px ${SERIF}`;
  ctx.fillText("时代影像合成封面 · 非原版复制", W / 2, 1168);

  const texture = finish(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  const gradient = ctx.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S * 0.5);
  gradient.addColorStop(0, "rgba(0,0,0,0.72)");
  gradient.addColorStop(0.42, "rgba(0,0,0,0.4)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, S, S);
  return finish(canvas);
}

export function createAircraftSkinTexture(): THREE.CanvasTexture {
  const S = 1024;
  const { canvas, ctx } = makeCanvas(S, S);
  ctx.fillStyle = "#77745b";
  ctx.fillRect(0, 0, S, S);
  const image = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < image.data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 20;
    image.data[i] = Math.max(0, Math.min(255, image.data[i] + noise));
    image.data[i + 1] = Math.max(0, Math.min(255, image.data[i + 1] + noise));
    image.data[i + 2] = Math.max(0, Math.min(255, image.data[i + 2] + noise * 0.7));
  }
  ctx.putImageData(image, 0, 0);
  ctx.strokeStyle = "rgba(35,38,30,0.38)";
  ctx.lineWidth = 2;
  for (const x of [128, 350, 612, 846]) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
  }
  for (const y of [170, 480, 790]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
  }
  ctx.fillStyle = "rgba(28,31,25,0.48)";
  for (const x of [128, 350, 612, 846]) {
    for (let y = 14; y < S; y += 30) {
      ctx.beginPath(); ctx.arc(x + 6, y, 2.1, 0, Math.PI * 2); ctx.fill();
    }
  }
  const texture = finish(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

/* ---------- 3–6 号展品的程序化教学贴图 ---------- */

/** 固定种子的伪随机数，保证每次构建的画面与网格分布一致。 */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 展品 3：研究档案终端屏幕，只呈现论文的公开结构信息。 */
export function createResearchTerminalTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 640;
  const { canvas, ctx } = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#08130f");
  bg.addColorStop(1, "#050b09");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(126,214,178,0.9)";
  ctx.font = `600 26px ${SANS}`;
  ctx.textAlign = "left";
  ctx.fillText("RESEARCH ARCHIVE · JPSP 100(3)", 48, 62);
  ctx.fillStyle = "rgba(126,214,178,0.42)";
  ctx.font = `400 20px ${SANS}`;
  ctx.fillText("2011 · 九项实验 · 公开信息概览", 48, 96);
  ctx.strokeStyle = "rgba(126,214,178,0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 116);
  ctx.lineTo(W - 48, 116);
  ctx.stroke();

  ctx.fillStyle = "rgba(126,214,178,0.5)";
  ctx.font = `500 19px ${SANS}`;
  ctx.fillText("实验", 56, 156);
  ctx.fillText("样本量", 300, 156);
  ctx.fillText("主要指标", 470, 156);
  ctx.fillText("报告 p 值", 790, 156);

  const rows = [
    ["EXP 01", "n = 100", "图片偏好", "0.031"],
    ["EXP 02", "n = 150", "图片偏好", "0.048"],
    ["EXP 03", "n = 100", "反应时", "0.026"],
    ["EXP 04", "n = 100", "反应时", "0.044"],
    ["EXP 05", "n = 100", "记忆", "0.019"],
    ["EXP 06", "n = 150", "记忆", "0.037"],
    ["EXP 07", "n = 200", "注意", "0.052"],
    ["EXP 08", "n = 100", "情绪", "0.029"],
    ["EXP 09", "n = 100", "回忆", "0.041"],
  ];
  rows.forEach((row, i) => {
    const y = 200 + i * 44;
    const hot = i === 6;
    if (hot) {
      ctx.fillStyle = "rgba(245,176,65,0.16)";
      ctx.fillRect(44, y - 26, W - 88, 38);
    }
    ctx.fillStyle = hot ? "rgba(245,196,120,0.95)" : "rgba(150,226,196,0.82)";
    ctx.font = `400 21px ${MONO}`;
    ctx.fillText(row[0], 56, y);
    ctx.fillStyle = hot ? "rgba(245,196,120,0.8)" : "rgba(150,226,196,0.62)";
    ctx.fillText(row[1], 300, y);
    ctx.fillText(row[2], 470, y);
    ctx.fillText(row[3], 790, y);
  });

  ctx.strokeStyle = "rgba(126,214,178,0.22)";
  ctx.beginPath();
  ctx.moveTo(48, H - 72);
  ctx.lineTo(W - 48, H - 72);
  ctx.stroke();
  ctx.fillStyle = "rgba(126,214,178,0.45)";
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText("表格为公开信息的教学整理，数值仅作示意，不替代原文。", 48, H - 38);

  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, y, W, 1);
  }
  return finish(canvas);
}

/** 展品 3：九项实验的效应方向与区间示意折线。 */
export function createEffectPlotTexture(): THREE.CanvasTexture {
  const W = 900;
  const H = 640;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#f2e8d2";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#b9a583";
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.fillStyle = "#3a2f22";
  ctx.textAlign = "left";
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText("九项实验 · 效应方向与区间", 62, 84);
  ctx.fillStyle = "#7b6a52";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("教学示意图，非原文图表复制", 62, 116);

  const plot = { x: 110, y: 160, w: W - 200, h: 350 };
  ctx.strokeStyle = "#8a7757";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(plot.x, plot.y);
  ctx.lineTo(plot.x, plot.y + plot.h);
  ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
  ctx.stroke();
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(plot.x, plot.y + plot.h / 2);
  ctx.lineTo(plot.x + plot.w, plot.y + plot.h / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#7b6a52";
  ctx.font = `400 17px ${SANS}`;
  ctx.fillText("零效应", plot.x + 8, plot.y + plot.h / 2 - 10);

  const random = seeded(20110307);
  const values = Array.from({ length: 9 }, () => 0.16 + random() * 0.62);
  values.forEach((value, i) => {
    const cx = plot.x + 46 + (i * (plot.w - 80)) / 8;
    const cy = plot.y + plot.h - value * plot.h * 0.86;
    const span = 26 + random() * 34;
    ctx.strokeStyle = "#4c6f62";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - span);
    ctx.lineTo(cx, cy + span);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - span);
    ctx.lineTo(cx + 9, cy - span);
    ctx.moveTo(cx - 9, cy + span);
    ctx.lineTo(cx + 9, cy + span);
    ctx.stroke();
    ctx.fillStyle = "#2f4d43";
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6b5b45";
    ctx.textAlign = "center";
    ctx.font = `400 16px ${SANS}`;
    ctx.fillText(`E${i + 1}`, cx, plot.y + plot.h + 28);
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#6b5b45";
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText("效应量（示意）", 62, 176);
  ctx.fillText("横轴：实验编号；竖线：区间示意", 62, H - 58);
  return finish(canvas);
}

/** 展品 4：乳腺影像灯箱用的教学示意片，明确标注非真实患者记录。 */
export function createMammogramTexture(): THREE.CanvasTexture {
  const W = 640;
  const H = 860;
  const { canvas, ctx } = makeCanvas(W, H);
  // 胶片外观：深色片基 + 较亮的腺体组织，接近观片灯上的正片观感。
  ctx.fillStyle = "#101315";
  ctx.fillRect(0, 0, W, H);
  const plate = ctx.createLinearGradient(0, 0, W, H);
  plate.addColorStop(0, "#151a1d");
  plate.addColorStop(1, "#0c0f11");
  ctx.fillStyle = plate;
  ctx.fillRect(0, 0, W, H);

  const random = seeded(20070115);
  // 组织集中在画面中央偏上，四周保留深色片基，胶片边界才清楚。
  const body = ctx.createRadialGradient(W * 0.46, H * 0.42, 12, W * 0.46, H * 0.42, H * 0.4);
  body.addColorStop(0, "rgba(196,208,216,0.88)");
  body.addColorStop(0.4, "rgba(150,166,178,0.72)");
  body.addColorStop(0.75, "rgba(88,102,112,0.42)");
  body.addColorStop(1, "rgba(18,24,28,0)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, H * 0.9);
  ctx.bezierCurveTo(W * 0.18, H * 0.68, W * 0.24, H * 0.26, W * 0.46, H * 0.12);
  ctx.bezierCurveTo(W * 0.64, H * 0.03, W * 0.82, H * 0.12, W * 0.84, H * 0.34);
  ctx.bezierCurveTo(W * 0.86, H * 0.52, W * 0.74, H * 0.74, W * 0.66, H * 0.9);
  ctx.closePath();
  ctx.fill();

  // 腺体与纤维结构：明暗交织的细密纹理，让影像有可辨认的组织层次
  for (let i = 0; i < 2600; i++) {
    const x = W * 0.24 + random() * W * 0.58;
    const y = H * 0.1 + random() * H * 0.8;
    const r = 0.8 + random() * 6;
    const alpha = 0.04 + random() * 0.18;
    ctx.fillStyle = random() > 0.34 ? `rgba(226,236,242,${alpha})` : `rgba(8,12,16,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(206,220,228,0.22)";
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const y = H * 0.22 + i * 66;
    ctx.beginPath();
    ctx.moveTo(W * 0.28, y);
    ctx.quadraticCurveTo(W * 0.48, y - 34, W * 0.72, y + 12);
    ctx.stroke();
  }
  // 皮肤轮廓
  ctx.strokeStyle = "rgba(238,246,250,0.6)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W * 0.28, H * 0.97);
  ctx.bezierCurveTo(W * 0.14, H * 0.72, W * 0.2, H * 0.28, W * 0.44, H * 0.1);
  ctx.bezierCurveTo(W * 0.62, H * 0.0, W * 0.84, H * 0.1, W * 0.88, H * 0.32);
  ctx.stroke();

  // 教学用定位标记（非真实病灶）
  ctx.strokeStyle = "rgba(226,124,86,0.9)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.strokeRect(W * 0.56, H * 0.42, 54, 46);
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(230,238,242,0.86)";
  ctx.font = `500 22px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillText("L CC", 26, 44);
  ctx.textAlign = "right";
  ctx.fillText("TEACHING", W - 26, 44);
  ctx.fillText("MODEL", W - 26, 70);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(232,150,104,0.95)";
  ctx.font = `500 20px ${SANS}`;
  ctx.fillText("教学示意影像 · 非真实患者记录", W / 2, H - 30);
  return finish(canvas);
}

/** 展品 4：10000 人筛查结果的频数网格，直观呈现低基率与假阳性数量。 */
export function createFrequencyGridTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const { canvas, ctx } = makeCanvas(W, H);
  // 浅色图表板：一万个点才能看清疏密，深色底会让多数点消失在背景里。
  const board = ctx.createLinearGradient(0, 0, 0, H);
  board.addColorStop(0, "#f2e8d0");
  board.addColorStop(1, "#e2d2ad");
  ctx.fillStyle = board;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8f7746";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  ctx.fillStyle = "#241a10";
  ctx.textAlign = "left";
  ctx.font = `700 32px ${SANS}`;
  ctx.fillText("10000 名女性 · 筛查结果分布", 52, 74);
  ctx.fillStyle = "#7a6650";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("教学示意数据，不代表任一具体筛查项目的真实性能", 52, 108);

  const total = 10000;
  const affected = 100;
  const affectedPositive = 90;
  const unaffectedPositive = 891;
  const random = seeded(10000);
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const affectedSet = new Set(order.slice(0, affected));
  const positiveSet = new Set(order.slice(0, affectedPositive));
  const unaffectedPool = order.slice(affected);
  for (let i = 0; i < unaffectedPositive; i++) positiveSet.add(unaffectedPool[i]);

  const cols = 100;
  const cell = 8;
  const dot = 6.6;
  const originX = 112;
  const originY = 144;
  for (let i = 0; i < total; i++) {
    const cx = originX + (i % cols) * cell;
    const cy = originY + Math.floor(i / cols) * cell;
    const isAffected = affectedSet.has(i);
    const isPositive = positiveSet.has(i);
    if (isAffected && isPositive) ctx.fillStyle = "#8a5c06";
    else if (isAffected) ctx.fillStyle = "#33220f";
    else if (isPositive) ctx.fillStyle = "#b0341f";
    else ctx.fillStyle = "#9c8a68";
    ctx.fillRect(cx, cy, dot, dot);
  }

  const legend: [string, string, string][] = [
    ["#8a5c06", "患病且阳性", "90"],
    ["#33220f", "患病但阴性", "10"],
    ["#b0341f", "未患病但阳性", "891"],
    ["#9c8a68", "未患病且阴性", "9009"],
  ];
  legend.forEach(([color, label, count], i) => {
    const x = 52 + i * 240;
    ctx.fillStyle = color;
    ctx.fillRect(x, H - 62, 16, 16);
    ctx.fillStyle = "#3a2d1e";
    ctx.font = `600 20px ${SANS}`;
    ctx.textAlign = "left";
    ctx.fillText(label, x + 26, H - 46);
    ctx.fillStyle = "#8a7256";
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText(count, x + 26, H - 22);
  });
  return finish(canvas);
}

/** 展品 5：100 项研究的重复结果网格，只用明暗表达，不标注比例数字。 */
export function createReproductionGridTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 768;
  const { canvas, ctx } = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0f1a18");
  bg.addColorStop(1, "#0a1211");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#d9e6df";
  ctx.textAlign = "left";
  ctx.font = `600 28px ${SANS}`;
  ctx.fillText("100 项已发表研究 · 重复结果", 54, 62);
  ctx.fillStyle = "#7f9a90";
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText("网格为教学示意，不逐项对应原文", 54, 94);

  const cols = 10;
  const size = 54;
  const gap = 16;
  const originX = 62;
  const originY = 132;
  const random = seeded(20150828);
  for (let i = 0; i < 100; i++) {
    const cx = originX + (i % cols) * (size + gap);
    const cy = originY + Math.floor(i / cols) * (size + gap);
    const lit = random() < 0.36;
    if (lit) {
      const glow = ctx.createLinearGradient(cx, cy, cx, cy + size);
      glow.addColorStop(0, "#7fd8bb");
      glow.addColorStop(1, "#3f9f86");
      ctx.fillStyle = glow;
      ctx.fillRect(cx, cy, size, size);
      ctx.strokeStyle = "rgba(226,255,244,0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 15, cy + 28);
      ctx.lineTo(cx + 24, cy + 37);
      ctx.lineTo(cx + 40, cy + 17);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(126,154,144,0.08)";
      ctx.fillRect(cx, cy, size, size);
      ctx.strokeStyle = "rgba(126,154,144,0.3)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx, cy, size, size);
    }
  }
  ctx.fillStyle = "#7f9a90";
  ctx.font = `400 17px ${SANS}`;
  ctx.fillText("实心：重复后仍获得支持性结果；空心：未获得。数量比例请对照证据卡。", 54, H - 34);
  return finish(canvas);
}

/** 展品 5：每个工作站屏幕上的同一张研究卡，强调“同一研究被重复”。 */
export function createResearchCardTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 384;
  const { canvas, ctx } = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0d2420");
  bg.addColorStop(1, "#081614");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(127,216,187,0.5)";
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = "#7fd8bb";
  ctx.font = `600 26px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillText("REPLICATION", 34, 62);
  ctx.fillStyle = "#d9e6df";
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText("同一研究 · 重复实验", 34, 112);

  ctx.strokeStyle = "rgba(127,216,187,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34, 136);
  ctx.lineTo(W - 34, 136);
  ctx.stroke();

  const rows = ["原始效应", "重复样本", "预注册方案", "结果记录"];
  rows.forEach((row, i) => {
    const y = 182 + i * 44;
    ctx.fillStyle = "rgba(127,216,187,0.28)";
    ctx.fillRect(34, y - 18, 12, 12);
    ctx.fillStyle = "#a8bdb5";
    ctx.font = `400 22px ${SANS}`;
    ctx.fillText(row, 62, y - 5);
    ctx.fillStyle = "rgba(127,216,187,0.5)";
    ctx.fillRect(240, y - 14, 210, 8);
  });

  ctx.fillStyle = "#6f8a82";
  ctx.font = `400 17px ${MONO}`;
  ctx.fillText("TEACHING MODEL", 34, H - 26);
  return finish(canvas);
}

/** 展品 6：国家层面两项指标的散点示意，配趋势线，不标注具体国家。 */
export function createScatterTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 768;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#f4ead6";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#bda98a";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.fillStyle = "#38291c";
  ctx.textAlign = "left";
  ctx.font = `700 36px ${SANS}`;
  ctx.fillText("国家层面的两项指标", 66, 88);
  ctx.fillStyle = "#7d6a50";
  ctx.font = `400 20px ${SANS}`;
  ctx.fillText("教学示意散点，非原文数据复刻", 66, 120);

  const plot = { x: 130, y: 170, w: W - 230, h: 440 };
  ctx.strokeStyle = "#5f4d33";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(plot.x, plot.y);
  ctx.lineTo(plot.x, plot.y + plot.h);
  ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
  ctx.stroke();
  ctx.strokeStyle = "rgba(95,77,51,0.22)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 5; i++) {
    const gy = plot.y + (plot.h / 5) * i;
    ctx.beginPath();
    ctx.moveTo(plot.x, gy);
    ctx.lineTo(plot.x + plot.w, gy);
    ctx.stroke();
  }

  const random = seeded(20121010);
  const points: [number, number][] = Array.from({ length: 22 }, (_, i) => {
    const t = (i + random() * 0.7) / 22;
    return [plot.x + 30 + t * (plot.w - 60), plot.y + plot.h - 40 - t * (plot.h - 110) - random() * 60];
  });
  ctx.strokeStyle = "rgba(150,96,42,0.85)";
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(plot.x + 26, plot.y + plot.h - 44);
  ctx.lineTo(plot.x + plot.w - 24, plot.y + 62);
  ctx.stroke();
  ctx.setLineDash([]);
  points.forEach(([x, y]) => {
    ctx.fillStyle = "#3a2814";
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(214,170,96,0.9)";
    ctx.beginPath();
    ctx.arc(x - 2.4, y - 2.4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#5f4d33";
  ctx.font = `500 22px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText("人均巧克力消费量 →", plot.x + plot.w / 2, plot.y + plot.h + 44);
  ctx.save();
  ctx.translate(70, plot.y + plot.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("每千万人诺贝尔奖得主数 →", 0, 0);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = "#7a2f1e";
  ctx.font = `700 26px ${SANS}`;
  ctx.fillText("相关 ≠ 因果", 66, H - 62);
  ctx.fillStyle = "#8a7355";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("两项指标在国家层面同时偏高，并不能说明其中一条引起了另一条。", 244, H - 62);
  return finish(canvas);
}

/** 展品 6：教学示意奖章正面。 */
export function createMedalTexture(): THREE.CanvasTexture {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);
  const gold = ctx.createRadialGradient(S * 0.36, S * 0.32, 20, S * 0.5, S * 0.5, S * 0.52);
  gold.addColorStop(0, "#f6dfa0");
  gold.addColorStop(0.5, "#d9b264");
  gold.addColorStop(1, "#8d6a2e");
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = "rgba(88,62,22,0.72)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,240,204,0.5)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.375, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(92,66,24,0.82)";
  ctx.textAlign = "center";
  ctx.font = `700 62px ${SERIF}`;
  ctx.fillText("SIGNS", S / 2, S * 0.3);
  ctx.font = `600 22px ${SERIF}`;
  ctx.fillText("OF REASONING", S / 2, S * 0.385);

  ctx.strokeStyle = "rgba(72,50,16,0.7)";
  ctx.lineWidth = 6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const angle = -Math.PI * 0.34 + t * Math.PI * 0.72;
      const radius = S * (0.27 - 0.026 * Math.sin(t * Math.PI * 9));
      const x = S / 2 + side * Math.cos(angle) * radius * 1.15;
      const y = S * 0.78 + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255,244,216,0.8)";
  ctx.textAlign = "center";
  ctx.font = `500 19px ${SANS}`;
  ctx.fillText("教学示意 · 非真实奖章", S / 2, S - 22);
  return finish(canvas);
}

/** 展品 6：巧克力包装纸，明确标注教学示意。 */
export function createChocolateWrapperTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#3a2216");
  bg.addColorStop(1, "#23130c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#c9a25c";
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.strokeStyle = "rgba(201,162,92,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.fillStyle = "#e8c98a";
  ctx.textAlign = "center";
  ctx.font = `600 44px ${SANS}`;
  ctx.fillText("可可", W / 2, 190);
  ctx.font = `400 24px ${SERIF}`;
  ctx.fillText("C H O C O L A T E", W / 2, 240);

  ctx.strokeStyle = "rgba(201,162,92,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 278);
  ctx.lineTo(W * 0.7, 278);
  ctx.stroke();

  ctx.fillStyle = "rgba(232,201,138,0.72)";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("教学示意包装", W / 2, 318);
  ctx.fillStyle = "rgba(232,201,138,0.45)";
  ctx.font = `400 16px ${SANS}`;
  ctx.fillText("非真实商品", W / 2, 350);
  return finish(canvas);
}

/** 展品 3–6 的墙面说明牌，只给背景与问题，不提前揭示案例判断。 */
export function createWallLabelTexture(
  kicker: string,
  title: string,
  lines: string[]
): THREE.CanvasTexture {
  const W = 1024;
  const H = 640;
  const { canvas, ctx } = makeCanvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#f6ecd4");
  bg.addColorStop(1, "#e3cfa6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8f7746";
  ctx.lineWidth = 7;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = "rgba(143,119,70,0.4)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.textAlign = "center";
  ctx.fillStyle = "#8a6b2f";
  ctx.font = `600 26px ${SERIF}`;
  ctx.fillText(kicker.toUpperCase(), W / 2, 108);

  ctx.fillStyle = "#241a10";
  ctx.font = `700 54px ${SANS}`;
  ctx.fillText(title, W / 2, 196);

  ctx.strokeStyle = "rgba(143,119,70,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 238);
  ctx.lineTo(W * 0.7, 238);
  ctx.stroke();

  ctx.fillStyle = "#4c4034";
  ctx.font = `400 25px ${SANS}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 300 + i * 44);
  });

  ctx.fillStyle = "rgba(107,91,73,0.85)";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("展陈与装置为教学示意，不代表真实器物或原始记录。", W / 2, H - 74);
  ctx.fillStyle = "rgba(143,119,70,0.7)";
  ctx.font = `400 17px ${SERIF}`;
  ctx.fillText("THE MUSEUM OF ERRORS IN REASONING", W / 2, H - 40);
  return finish(canvas);
}

/** 展品 3：键盘贴图，避免用大量小方块堆出按键。 */
export function createKeyboardTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#2b2b28";
  ctx.fillRect(0, 0, W, H);
  const cols = 15;
  const rows = 5;
  const pad = 8;
  const keyW = (W - pad * (cols + 1)) / cols;
  const keyH = (H - pad * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = r === 0 ? "#3a3a35" : "#343430";
      ctx.fillRect(pad + c * (keyW + pad), pad + r * (keyH + pad), keyW, keyH);
      ctx.fillStyle = "rgba(232,228,214,0.24)";
      ctx.fillRect(pad + c * (keyW + pad) + 2, pad + r * (keyH + pad) + 2, keyW - 4, 3);
    }
  }
  return finish(canvas);
}

/**
 * 展品 4：基础比率板。用 100 个可辨认的点表示「每 100 人约 1 人患病」，
 * 只呈现患病比例这一基础比率，刻意不画阳性/假阳性的四格分解，
 * 避免提前泄露案例的判断结果。
 */
export function createPrevalenceGridTexture(): THREE.CanvasTexture {
  const S = 1024;
  const { canvas, ctx } = makeCanvas(S, S);
  const bg = ctx.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, "#efe5cf");
  bg.addColorStop(1, "#dfccab");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = "#8f7746";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, S - 28, S - 28);

  ctx.textAlign = "left";
  ctx.fillStyle = "#241a10";
  ctx.font = `700 52px ${SANS}`;
  ctx.fillText("基础比率", 48, 84);
  ctx.fillStyle = "#5c4c39";
  ctx.font = `400 30px ${SANS}`;
  ctx.fillText("每 100 名 50 岁女性约 1 人患病", 48, 132);

  // 图例
  ctx.fillStyle = "#b8342a";
  ctx.beginPath();
  ctx.arc(S - 300, 74, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4c4034";
  ctx.font = `400 28px ${SANS}`;
  ctx.fillText("患病", S - 274, 84);
  ctx.fillStyle = "#a8977a";
  ctx.beginPath();
  ctx.arc(S - 160, 74, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4c4034";
  ctx.fillText("未患病", S - 134, 84);

  // 10 × 10 = 100 个点，其中 1 个为患病，点足够大，远看也能辨认
  const cols = 10;
  const rows = 10;
  const left = 128;
  const top = 196;
  const area = S - left * 2;
  const cell = area / cols;
  const random = seeded(20261130);
  const sickIndex = Math.floor(random() * cols * rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const index = r * cols + c;
      const sick = index === sickIndex;
      ctx.fillStyle = sick ? "#b8342a" : "rgba(150,131,101,0.55)";
      ctx.beginPath();
      ctx.arc(
        left + (c + 0.5) * cell,
        top + (r + 0.5) * cell,
        cell * (sick ? 0.34 : 0.24),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  ctx.fillStyle = "rgba(107,91,73,0.9)";
  ctx.font = `400 24px ${SANS}`;
  ctx.fillText("点阵为教学示意，非真实患者记录；检测的准确度不在此图中。", left, S - 34);
  return finish(canvas);
}

/** 展品 3：实验隔间顶部的黄铜编号条（1–9）。 */
export function createExperimentStripTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 128;
  const { canvas, ctx } = makeCanvas(W, H);
  const brass = ctx.createLinearGradient(0, 0, 0, H);
  brass.addColorStop(0, "#d8b878");
  brass.addColorStop(0.5, "#b8924e");
  brass.addColorStop(1, "#8a6a34");
  ctx.fillStyle = brass;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(60,42,18,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, W - 12, H - 12);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 1; i <= 9; i++) {
    const x = (W / 9) * (i - 0.5);
    ctx.fillStyle = "rgba(255,240,206,0.42)";
    ctx.font = `700 62px ${SERIF}`;
    ctx.fillText(String(i), x, H / 2 + 4);
    ctx.fillStyle = "#3b2a12";
    ctx.font = `700 60px ${SERIF}`;
    ctx.fillText(String(i), x, H / 2 + 1);
    if (i < 9) {
      ctx.strokeStyle = "rgba(60,42,18,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo((W / 9) * i, 20);
      ctx.lineTo((W / 9) * i, H - 20);
      ctx.stroke();
    }
  }
  return finish(canvas);
}

/** 展品 3–6：展柜前的小型入口铜牌，只提示「可进入」，不承担说明文字。 */
export function createEntryPlateTexture(kicker: string): THREE.CanvasTexture {
  const W = 512;
  const H = 288;
  const { canvas, ctx } = makeCanvas(W, H);

  const plate = ctx.createLinearGradient(0, 0, W, H);
  plate.addColorStop(0, "#c9a25c");
  plate.addColorStop(0.45, "#a8843f");
  plate.addColorStop(1, "#6f5426");
  ctx.fillStyle = plate;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(38,26,10,0.65)";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  const match = kicker.match(/(\d+)/);
  const index = match ? match[1].padStart(2, "0") : "00";

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,240,206,0.35)";
  ctx.font = `700 150px ${SERIF}`;
  ctx.fillText(index, 46, 196);
  ctx.fillStyle = "#2b1d0b";
  ctx.font = `700 148px ${SERIF}`;
  ctx.fillText(index, 43, 193);

  ctx.strokeStyle = "rgba(38,26,10,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(238, 58);
  ctx.lineTo(238, H - 58);
  ctx.stroke();

  ctx.fillStyle = "#241806";
  ctx.font = `600 40px ${SANS}`;
  ctx.fillText("轻触展品", 264, 122);
  ctx.fillText("进入历史档案", 264, 170);
  ctx.fillStyle = "rgba(36,24,6,0.75)";
  ctx.font = `500 22px ${SERIF}`;
  ctx.fillText(kicker.toUpperCase(), 264, 218);
  return finish(canvas);
}

/** 展品 3–6：背板上的黄铜标题牌，只给展名与编号。 */
export function createBrassPlateTexture(title: string, sub: string): THREE.CanvasTexture {
  const W = 768;
  const H = 256;
  const { canvas, ctx } = makeCanvas(W, H);

  const brass = ctx.createLinearGradient(0, 0, 0, H);
  brass.addColorStop(0, "#d9ba7c");
  brass.addColorStop(0.42, "#bd9754");
  brass.addColorStop(1, "#8d6c34");
  ctx.fillStyle = brass;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(58,40,16,0.6)";
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.strokeStyle = "rgba(255,240,204,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  // 四角螺钉
  for (const [x, y] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) {
    ctx.fillStyle = "rgba(58,40,16,0.55)";
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,240,206,0.4)";
  ctx.font = `600 44px ${SANS}`;
  ctx.fillText(title, W / 2 + 2, 122);
  ctx.fillStyle = "#2b1d0b";
  ctx.fillText(title, W / 2, 120);

  ctx.fillStyle = "rgba(43,29,11,0.8)";
  ctx.font = `500 24px ${SERIF}`;
  ctx.fillText(sub.toUpperCase(), W / 2, 186);
  return finish(canvas);
}

/** 展品 7：六系子集合计录取率图表（与逐系图同属六系数据范围，各性别分母为 2,691/1,835）。 */
export function createBerkeleyAggregateChart(): THREE.CanvasTexture {
  const W = 900;
  const H = 600;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#f3ead6";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#b9a583";
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.textAlign = "left";
  ctx.fillStyle = "#3a2f22";
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText("六系子集 · 汇总录取率", 62, 84);
  ctx.fillStyle = "#7b6a52";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("4,526 份申请 · 六系子集（分母：男 2,691 / 女 1,835）", 62, 116);

  const rows: Array<{ label: string; count: string; value: number; color: string }> = [
    { label: "男", count: "1,198 / 2,691", value: 0.445, color: "#3f6470" },
    { label: "女", count: "557 / 1,835", value: 0.304, color: "#b06b45" },
  ];
  const x0 = 96;
  const barX = 210;
  const barMax = 522;
  rows.forEach((row, i) => {
    const y = 206 + i * 132;
    ctx.textAlign = "left";
    ctx.fillStyle = "#3a2f22";
    ctx.font = `600 30px ${SANS}`;
    ctx.fillText(row.label, x0, y + 30);
    ctx.fillStyle = "#7b6a52";
    ctx.font = `400 17px ${SANS}`;
    ctx.fillText(row.count, x0, y + 58);
    ctx.fillStyle = "#e6dcc6";
    ctx.fillRect(barX, y, barMax, 46);
    ctx.fillStyle = row.color;
    ctx.fillRect(barX, y, barMax * row.value, 46);
    ctx.fillStyle = "#2f2a20";
    ctx.font = `600 26px ${SANS}`;
    ctx.fillText(`${(row.value * 100).toFixed(1)}%`, barX + barMax + 18, y + 33);
  });

  ctx.fillStyle = "#f7efdd";
  ctx.fillRect(62, 478, W - 124, 74);
  ctx.strokeStyle = "#c3b08c";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 478, W - 124, 74);
  ctx.fillStyle = "#6b5b45";
  ctx.font = `500 18px ${SANS}`;
  ctx.fillText("注意：全校 12,763 份是另一数据范围（分母：男 8,442、女 4,321）。", 80, 510);
  ctx.fillText("44.3%/34.6% 属全校范围；本图只描述六系，不可混作同一总体。", 80, 538);
  return finish(canvas);
}

/** 展品 7：六个院系逐系录取率（分组比较，揭示辛普森悖论）。 */
export function createBerkeleyDepartmentChart(): THREE.CanvasTexture {
  const W = 900;
  const H = 620;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#f3ead6";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#b9a583";
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.textAlign = "left";
  ctx.fillStyle = "#3a2f22";
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText("逐系录取率 · 六个院系", 62, 80);
  ctx.fillStyle = "#7b6a52";
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText("同一六系子集；每系分母为该系男女各自的申请人数", 62, 112);

  const plot = { x: 92, y: 168, w: 736, h: 344 };
  ctx.strokeStyle = "#8a7757";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(plot.x, plot.y);
  ctx.lineTo(plot.x, plot.y + plot.h);
  ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
  ctx.stroke();
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const y = plot.y + plot.h - p * plot.h;
    ctx.strokeStyle = p === 0 ? "#8a7757" : "#d9cbb0";
    ctx.lineWidth = p === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(plot.x, y);
    ctx.lineTo(plot.x + plot.w, y);
    ctx.stroke();
    ctx.fillStyle = "#7b6a52";
    ctx.font = `400 15px ${SANS}`;
    ctx.textAlign = "right";
    ctx.fillText(`${p * 100}%`, plot.x - 12, y + 5);
  }

  const data: Array<{ dept: string; male: number; female: number }> = [
    { dept: "A", male: 0.621, female: 0.824 },
    { dept: "B", male: 0.63, female: 0.68 },
    { dept: "C", male: 0.369, female: 0.341 },
    { dept: "D", male: 0.331, female: 0.349 },
    { dept: "E", male: 0.277, female: 0.239 },
    { dept: "F", male: 0.059, female: 0.07 },
  ];
  const groupW = plot.w / data.length;
  data.forEach((entry, i) => {
    const cx = plot.x + groupW * (i + 0.5);
    const barW = 34;
    for (const [offset, value, color] of [
      [-barW / 2 - 3, entry.male, "#3f6470"],
      [barW / 2 + 3, entry.female, "#b06b45"],
    ] as Array<[number, number, string]>) {
      const h = value * plot.h;
      ctx.fillStyle = color;
      ctx.fillRect(cx + offset - barW / 2, plot.y + plot.h - h, barW, h);
    }
    ctx.fillStyle = "#3a2f22";
    ctx.textAlign = "center";
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText(entry.dept, cx, plot.y + plot.h + 30);
  });

  // 图例
  ctx.textAlign = "left";
  for (const [x, color, label] of [
    [plot.x + 6, "#3f6470", "男"],
    [plot.x + 64, "#b06b45", "女"],
  ] as Array<[number, string, string]>) {
    ctx.fillStyle = color;
    ctx.fillRect(x, 142, 16, 16);
    ctx.fillStyle = "#3a2f22";
    ctx.font = `400 17px ${SANS}`;
    ctx.fillText(label, x + 24, 156);
  }

  ctx.fillStyle = "#6b5b45";
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText("分母为对应性别/院系的申请人数，非 4,526 总数。", 92, 574);
  ctx.textAlign = "right";
  ctx.fillText("各系原始分子/分母见案例页", W - 92, 574);
  return finish(canvas);
}
