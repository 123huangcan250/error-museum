export interface PhaseMetrics {
  location: number;
  type: number;
  durationMs: number;
  total: number;
}

export interface ScoreCodeData {
  formatVersion: number;
  setVersion: number;
  pre: PhaseMetrics;
  post: PhaseMetrics;
}

const PREFIX = "EM4";
const FORMAT_VERSION = 1;
const TOTAL_PER_PHASE = 6;
const TIME_WIDTH = 5;
const CHECKSUM_WIDTH = 7;
const BASE36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MAX_TIME_MS = 36 ** TIME_WIDTH - 1;

function encodeBase36(value: number, width: number): string {
  let rest = value;
  let out = "";
  for (let index = 0; index < width; index += 1) {
    out = BASE36[rest % 36] + out;
    rest = Math.floor(rest / 36);
  }
  return out;
}

function decodeBase36(text: string): number {
  let value = 0;
  for (const char of text) {
    const digit = BASE36.indexOf(char);
    if (digit < 0) return Number.NaN;
    value = value * 36 + digit;
  }
  return value;
}

function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return encodeBase36(hash >>> 0, CHECKSUM_WIDTH);
}

function assertMetrics(metrics: PhaseMetrics, label: string): void {
  if (metrics.total !== TOTAL_PER_PHASE) {
    throw new Error(`${label}题数必须为 ${TOTAL_PER_PHASE}`);
  }
  for (const [key, value] of [
    ["定位命中数", metrics.location],
    ["类型命中数", metrics.type],
  ] as const) {
    if (!Number.isInteger(value) || value < 0 || value > metrics.total) {
      throw new Error(`${label}${key}超出范围`);
    }
  }
  if (!Number.isInteger(metrics.durationMs) || metrics.durationMs < 0 || metrics.durationMs > MAX_TIME_MS) {
    throw new Error(`${label}用时超出可编码范围`);
  }
}

/**
 * 生成不含个人信息的成绩码。
 * 结构：EM4-格式版本-题目集版本/前测定位/前测类型/前测用时/后测定位/后测类型/后测用时-校验位
 */
export function encodeScoreCode(pre: PhaseMetrics, post: PhaseMetrics, setVersion: number): string {
  assertMetrics(pre, "前测");
  assertMetrics(post, "后测");
  if (!Number.isInteger(setVersion) || setVersion < 1 || setVersion > 35) {
    throw new Error("题目集版本必须为 1–35 的整数");
  }
  const payload = [
    encodeBase36(setVersion, 1),
    encodeBase36(pre.location, 1),
    encodeBase36(pre.type, 1),
    encodeBase36(pre.durationMs, TIME_WIDTH),
    encodeBase36(post.location, 1),
    encodeBase36(post.type, 1),
    encodeBase36(post.durationMs, TIME_WIDTH),
  ].join("");
  return `${PREFIX}-${FORMAT_VERSION}-${payload}-${checksum(payload)}`;
}

export function decodeScoreCode(code: string): ScoreCodeData | null {
  const normalized = code.trim().toUpperCase();
  const match = /^EM4-(\d+)-([0-9A-Z]+)-([0-9A-Z]{7})$/.exec(normalized);
  if (!match) return null;
  const formatVersion = Number.parseInt(match[1], 10);
  if (formatVersion !== FORMAT_VERSION) return null;
  const payload = match[2];
  if (payload.length !== 1 + 1 + 1 + TIME_WIDTH + 1 + 1 + TIME_WIDTH) return null;
  if (checksum(payload) !== match[3]) return null;

  const setVersion = decodeBase36(payload.slice(0, 1));
  const preLocation = decodeBase36(payload.slice(1, 2));
  const preType = decodeBase36(payload.slice(2, 3));
  const preTime = decodeBase36(payload.slice(3, 8));
  const postLocation = decodeBase36(payload.slice(8, 9));
  const postType = decodeBase36(payload.slice(9, 10));
  const postTime = decodeBase36(payload.slice(10, 15));

  if (!Number.isInteger(setVersion) || setVersion < 1) return null;
  for (const value of [preLocation, preType, postLocation, postType]) {
    if (!Number.isInteger(value) || value < 0 || value > TOTAL_PER_PHASE) return null;
  }
  for (const value of [preTime, postTime]) {
    if (!Number.isInteger(value) || value < 0) return null;
  }

  return {
    formatVersion,
    setVersion,
    pre: { location: preLocation, type: preType, durationMs: preTime, total: TOTAL_PER_PHASE },
    post: { location: postLocation, type: postType, durationMs: postTime, total: TOTAL_PER_PHASE },
  };
}
