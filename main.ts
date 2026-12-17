import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Graded runs: read the only file in /input, write /output/<id>.out.
// Optional argv paths exist only for local testing and oracle checks.
let inPath;
let outPath;
if (process.argv[2]) {
  inPath = process.argv[2];
  outPath = process.argv[3];
} else {
  const name = readdirSync('/input').find((x) => x.endsWith('.in'));
  inPath = '/input/' + name;
  outPath = '/output/' + name.slice(0, -3) + '.out';
}

const buf = readFileSync(inPath);
const n = buf.length;
let out = Buffer.allocUnsafe(n > 1024 ? n : 1024);
let o = 0;

// Per-line state. pos counts non-space characters; c0/c1 hold the first
// two letters as values 10-35 (0 when not an ASCII letter), d2/d3 the
// check digits, r the mod-97 remainder of everything after the first
// four characters, bad marks any pattern violation.
let pos = 0;
let c0 = 0;
let c1 = 0;
let d2 = 0;
let d3 = 0;
let r = 0;
let bad = 0;

function finish() {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 64);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  if (c0 && c1) {
    out[o] = c0 + 55;
    out[o + 1] = c1 + 55;
  } else {
    out[o] = 88; // X
    out[o + 1] = 88;
  }
  out[o + 2] = 32;
  // Moving the first four characters to the end gives B * 10^6 + A,
  // where A is c0, c1, d2, d3 as concatenated decimal digits (exactly
  // six digits) and B is the rest. 10^6 mod 97 = 27, so the checksum
  // is (r * 27 + A) mod 97. When pos >= 15 and nothing was bad, the
  // first four characters are known to be two letters and two digits.
  if (
    !bad &&
    pos >= 15 &&
    pos <= 34 &&
    (r * 27 + c0 * 10000 + c1 * 100 + d2 * 10 + d3) % 97 === 1
  ) {
    out[o + 3] = 86; // V
    out[o + 4] = 65; // A
    out[o + 5] = 76; // L
    out[o + 6] = 73; // I
    out[o + 7] = 68; // D
    out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; // I
    out[o + 4] = 78; // N
    out[o + 5] = 86; // V
    out[o + 6] = 65; // A
    out[o + 7] = 76; // L
    out[o + 8] = 73; // I
    out[o + 9] = 68; // D
    out[o + 10] = 10;
    o += 11;
  }
  pos = 0;
  c0 = 0;
  c1 = 0;
  d2 = 0;
  d3 = 0;
  r = 0;
  bad = 0;
}

// Byte classification table: digit value 0-9, letter value 10-35
// (both cases), 36 for space, 37 for LF, 38 for anything else
// (including every byte of a non-ASCII character, never matching).
const T = new Uint8Array(256).fill(38);
T[32] = 36;
T[10] = 37;
for (let k = 0; k < 10; k++) T[48 + k] = k;
for (let k = 0; k < 26; k++) {
  T[65 + k] = 10 + k;
  T[97 + k] = 10 + k;
}

let i = 0;
outer: while (i < n) {
  // Header: the first four non-space characters.
  while (pos < 4) {
    if (i >= n) {
      finish();
      break outer;
    }
    const v = T[buf[i++]];
    if (v === 37) {
      finish();
      continue outer;
    }
    if (v === 36) continue;
    if (pos < 2) {
      if (v >= 10 && v < 36) {
        if (pos === 0) c0 = v;
        else c1 = v;
      } else bad = 1;
    } else if (v < 10) {
      if (pos === 2) d2 = v;
      else d3 = v;
    } else bad = 1;
    pos++;
  }
  // A bad header already decides the answer (XX or CC INVALID), so
  // skip straight to the next line.
  if (bad) {
    while (i < n && buf[i] !== 10) i++;
    if (i < n) i++;
    finish();
    continue;
  }
  // Body: accumulate the remainder; letters contribute two digits.
  // Reducing only past 10^7 keeps every intermediate an exact small
  // integer while making the modulo rare.
  for (; i < n; i++) {
    const v = T[buf[i]];
    if (v < 36) {
      r = r * (v < 10 ? 10 : 100) + v;
      if (r > 10000000) r %= 97;
      pos++;
    } else if (v === 36) {
      // space: stripped
    } else if (v === 37) {
      i++;
      finish();
      continue outer;
    } else {
      bad = 1;
      pos++;
    }
  }
  finish();
}

writeFileSync(outPath, out.subarray(0, o));
