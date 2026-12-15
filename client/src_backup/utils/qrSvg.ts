/**
 * Pure TypeScript QR Code SVG generator (Byte mode, ECC Level L, Versions 1..6).
 * Zero external network calls or third-party dependencies.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const factor = [1, GF_EXP[i]];
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      for (let k = 0; k < factor.length; k++) {
        next[j + k] ^= gfMul(poly[j], factor[k]);
      }
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], ecCount: number): number[] {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Array(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Level L specs for Versions 1..6 (single-block versions 1-2, 2-block version 5-6)
interface VersionSpec {
  version: number;
  size: number;
  totalDataBytes: number;
  ecPerBlock: number;
  blocks: number;
  align: number[];
}

const SPECS: VersionSpec[] = [
  { version: 1, size: 21, totalDataBytes: 19, ecPerBlock: 7, blocks: 1, align: [] },
  { version: 2, size: 25, totalDataBytes: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, totalDataBytes: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, totalDataBytes: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
  { version: 5, size: 37, totalDataBytes: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
  { version: 6, size: 41, totalDataBytes: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
];

function encodeData(text: string): { spec: VersionSpec; codewords: number[] } {
  const bytes = Array.from(new TextEncoder().encode(text));
  const spec = SPECS.find((s) => bytes.length + 2 <= s.totalDataBytes) || SPECS[SPECS.length - 1];
  const maxBytes = spec.totalDataBytes - 2;
  const payload = bytes.slice(0, maxBytes);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8); // Char count (versions 1..9)
  for (const b of payload) pushBits(b, 8);

  const totalBits = spec.totalDataBytes * 8;
  for (let i = 0; i < 4 && bits.length < totalBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    dataBytes.push(v);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (dataBytes.length < spec.totalDataBytes) {
    dataBytes.push(padBytes[pi % 2]);
    pi++;
  }

  // Split into blocks & compute EC
  const blockSize = Math.floor(spec.totalDataBytes / spec.blocks);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataBytes.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, spec.ecPerBlock));
  }

  const codewords: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) codewords.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) codewords.push(ecBlocks[b][i]);
  }

  return { spec, codewords };
}

function buildMatrix(text: string): boolean[][] {
  const { spec, codewords } = encodeData(text);
  const n = spec.size;
  const grid: (boolean | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setModule = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      grid[r][c] = val;
      reserved[r][c] = true;
    }
  };

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const dark =
          r >= 0 &&
          r <= 6 &&
          c >= 0 &&
          c <= 6 &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(rr, cc, dark);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if (reserved[ar][ac]) continue;
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
          setModule(ar + r, ac + c, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    if (!reserved[6][i]) setModule(6, i, i % 2 === 0);
    if (!reserved[i][6]) setModule(i, 6, i % 2 === 0);
  }

  // Dark module + reserve format info
  setModule(n - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = true;
    reserved[n - 1 - i][8] = true;
  }

  // Place data bits zigzag
  const bitStream: number[] = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1);
  }

  let bi = 0;
  let dir = -1;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = dir === -1 ? n - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (!reserved[r][c]) {
          grid[r][c] = bi < bitStream.length ? bitStream[bi++] === 1 : false;
        }
      }
    }
    dir *= -1;
  }

  // Format bits for ECC Level L (01) + mask 0..7 using BCH(15,5)
  const formatBitsForMask = (mask: number): number => {
    const data = (0b01 << 3) | mask;
    let d = data << 10;
    const gen = 0b10100110111;
    for (let i = 4; i >= 0; i--) {
      if ((d >> (i + 10)) & 1) d ^= gen << i;
    }
    return ((data << 10) | d) ^ 0b101010000010010;
  };

  const applyMaskAndScore = (mask: number): { mat: boolean[][]; score: number } => {
    const mat = grid.map((row, r) =>
      row.map((val, c) => {
        const b = Boolean(val);
        if (reserved[r][c]) return b;
        const flip =
          mask === 0 ? (r + c) % 2 === 0 :
          mask === 1 ? r % 2 === 0 :
          mask === 2 ? c % 3 === 0 :
          mask === 3 ? (r + c) % 3 === 0 :
          mask === 4 ? (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0 :
          mask === 5 ? ((r * c) % 2) + ((r * c) % 3) === 0 :
          mask === 6 ? (((r * c) % 2) + ((r * c) % 3)) % 2 === 0 :
          (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
        return flip ? !b : b;
      })
    );

    const fmt = formatBitsForMask(mask);
    for (let i = 0; i < 6; i++) mat[8][i] = ((fmt >> (14 - i)) & 1) === 1;
    mat[8][7] = ((fmt >> 8) & 1) === 1;
    mat[8][8] = ((fmt >> 7) & 1) === 1;
    mat[7][8] = ((fmt >> 6) & 1) === 1;
    for (let i = 0; i < 6; i++) mat[5 - i][8] = ((fmt >> (5 - i)) & 1) === 1;

    for (let i = 0; i < 8; i++) mat[8][n - 1 - i] = ((fmt >> i) & 1) === 1;
    for (let i = 0; i < 7; i++) mat[n - 1 - i][8] = ((fmt >> (14 - i)) & 1) === 1;

    // Simple penalty score (runs + 2x2 blocks)
    let score = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
      }
    }
    return { mat, score };
  };

  let best = applyMaskAndScore(0);
  for (let m = 1; m < 8; m++) {
    const candidate = applyMaskAndScore(m);
    if (candidate.score < best.score) best = candidate;
  }
  return best.mat;
}

export function generateQrSvgData(url: string): { size: number; pathData: string } {
  const matrix = buildMatrix(url);
  const n = matrix.length;
  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        parts.push(`M${c},${r}h1v1h-1z`);
      }
    }
  }
  return { size: n, pathData: parts.join('') };
}
