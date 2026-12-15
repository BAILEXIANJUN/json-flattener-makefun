const fs = require('node:fs');

const input = process.env.MAKEFUN_INPUT_DIR || '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const filename = fs.readdirSync(input)[0];
const src = fs.readFileSync(input + '/' + filename);
const dest = output + '/' + filename.slice(0, -3) + '.out';

// The input is valid UTF-8 JSON. Outside strings and array cells we can
// skip colons and commas along with the four JSON whitespace characters.
let pos = 0;
function token() {
  let c;
  do {
    c = src[pos++];
  } while (c <= 32 || c === 44 || c === 58);
  return c;
}

// Decoded strings fit inside their original JSON tokens, even after CSV
// quoting. An array with doubled quotes and a wrapper fits in twice its size.
const data = Buffer.allocUnsafe(src.length * 2);
let used = 0;
// Map each single-character JSON escape to the byte it represents.
const escapes = new Uint8Array(128);
escapes[34] = 34;
escapes[47] = 47;
escapes[92] = 92;
escapes[98] = 8;
escapes[102] = 12;
escapes[110] = 10;
escapes[114] = 13;
escapes[116] = 9;
const digit = new Uint8Array(128);
for (let i = 0; i < 10; i++) digit[48 + i] = i;
for (let i = 0; i < 6; i++) digit[65 + i] = digit[97 + i] = i + 10;

function hex4(i) {
  return digit[src[i]] << 12 | digit[src[i + 1]] << 8 |
         digit[src[i + 2]] << 4 | digit[src[i + 3]];
}

// The opening quote has been consumed. Reserve one byte for a possible
// CSV quote. Decoded keys use this space temporarily, without advancing used.
function stringValue(key) {
  let w = used + 1;
  let i = pos;
  let quoted = false;
  let c;
  while ((c = src[i++]) !== 34) {
    if (c === 92) {
      c = src[i++];
      if (c !== 117) {
        c = escapes[c];
      } else {
        c = hex4(i);
        i += 4;
        // Raw UTF-8 copies unchanged. Only escaped code points need encoding.
        if (c >= 128) {
          if (c < 2048) {
            data[w++] = 192 | c >> 6;
          } else {
            if (c >= 0xd800 && c < 0xdc00) {
              i += 2; // skip the second \u of the surrogate pair
              c = 0x10000 + ((c - 0xd800) << 10) + hex4(i) - 0xdc00;
              i += 4;
              data[w++] = 240 | c >> 18;
              data[w++] = 128 | (c >> 12 & 63);
            } else {
              data[w++] = 224 | c >> 12;
            }
            data[w++] = 128 | (c >> 6 & 63);
          }
          data[w++] = 128 | (c & 63);
          continue;
        }
      }
    }
    if (!key) {
      if (c === 34) data[w++] = 34;
      if (c === 34 || c === 44 || c === 10 || c === 13) quoted = true;
    }
    data[w++] = c;
  }
  pos = i;
  if (key) return data.toString('utf8', used + 1, w);
  let start = used + 1;
  if (quoted) {
    data[--start] = 34;
    data[w++] = 34;
  }
  used = w;
  return start;
}

// Arrays already use JSON.stringify spelling except for inter-token whitespace.
// Preserve JSON escapes, doubling every quote for CSV including escaped ones.
function arrayValue() {
  let start = used + 1;
  let w = start;
  data[w++] = 91;
  let i = pos;
  let depth = 1;
  let quoted = false;
  while (depth) {
    let c = src[i++];
    if (c <= 32) continue;
    if (c === 34) {
      quoted = true;
      data[w++] = 34;
      data[w++] = 34;
      while ((c = src[i++]) !== 34) {
        data[w++] = c;
        if (c === 92) {
          c = src[i++];
          if (c === 34) data[w++] = 34;
          data[w++] = c;
        }
      }
      data[w++] = 34;
    } else if (c === 44) quoted = true;
    else if (c === 91) depth++;
    else if (c === 93) depth--;
    data[w++] = c;
  }
  if (quoted) {
    data[--start] = 34;
    data[w++] = 34;
  }
  pos = i;
  used = w;
  return start;
}

// Cache path segments in a tree. Resolve columns by the whole decoded name
// so a literal "a.b" and two segments "a", "b" can share a list of cells.
const columns = new Map();
const root = { name: '', children: null, column: null };

// Each row needs at least three bytes, counting its preceding delimiter.
// Each leaf needs at least six bytes, e.g. '{"x":0'. List index zero is
// the sentinel. Each record holds next, row, start, end (exclusive).
const widths = new Uint32Array(Math.floor(src.length / 3));
const cells = new Uint32Array(4 + 4 * Math.floor(src.length / 6));
let nextCell = 4;
let row = 0;
let width = 0;

function object(parent) {
  if (!parent.children) parent.children = new Map();
  const children = parent.children;
  while (token() !== 125) {
    // Map distinguishes numeric hints from decoded string keys. Every key
    // has at least two bytes including its closing quote. Check the rest
    // through that quote before reusing the earlier spelling.
    const begin = pos;
    const hint = src[begin] * 256 + src[begin + 1];
    let field = children.get(hint);
    if (field) {
      let i = 2;
      while (i < field.length && src[field.begin + i] === src[begin + i]) i++;
      if (i === field.length) pos += i;
      else field = null;
    }
    if (!field) {
      const key = stringValue(true);
      field = children.get(key);
      if (!field) {
        const name = parent === root ? key : parent.name + '.' + key;
        field = { name, children: null, column: null, begin, length: pos - begin };
        children.set(key, field);
        children.set(hint, field);
      }
    }
    const c = token();
    if (c === 123) {
      object(field);
      continue;
    }
    let column = field.column;
    if (!column) {
      column = columns.get(field.name);
      if (!column) {
        column = { head: 0, tail: 0 };
        columns.set(field.name, column);
      }
      field.column = column;
    }
    if (c === 110) {
      pos += 3; // null still registers its column
      continue;
    }
    let start;
    if (c === 34) start = stringValue(false);
    else if (c === 91) start = arrayValue();
    else {
      // Numbers and booleans already have the required spelling.
      start = used;
      data[used++] = c;
      let byte;
      while ((byte = src[pos]) > 32 && byte !== 44 && byte !== 125) {
        data[used++] = byte;
        pos++;
      }
    }
    if (start === used) continue;
    if (column.tail) cells[column.tail] = nextCell;
    else column.head = nextCell;
    column.tail = nextCell;
    cells[nextCell + 1] = row;
    cells[nextCell + 2] = start;
    cells[nextCell + 3] = used;
    nextCell += 4;
    width += used - start;
  }
}

token(); // outer array
while (token() === 123) {
  width = 0;
  object(root);
  widths[row++] = width;
}

function writeHeader(fd, names) {
  let text = '';
  for (let i = 0; i < names.length; i++) {
    if (i) text += ',';
    const name = names[i];
    text += /[",\n\r]/.test(name) ? '"' + name.replaceAll('"', '""') + '"' : name;
    if (text.length >= 65536) {
      fs.writeFileSync(fd, text);
      text = '';
    }
  }
  fs.writeFileSync(fd, text + '\n');
}

function writeRows(fd, names) {
  // Each row uses N - 1 commas and one LF, or just LF for no columns.
  const stride = Math.max(1, names.length);
  let first = 0;
  while (first < row) {
    // A sparse input can expand to many times its original size.
    let limit = first + 1;
    let size = stride + widths[first];
    while (limit < row && size + stride + widths[limit] <= 16 * 1024 * 1024) {
      size += stride + widths[limit++];
    }
    const result = Buffer.alloc(size, 44);
    let offset = 0;
    for (let r = first; r < limit; r++) {
      const length = widths[r] + stride;
      widths[r] = offset;
      offset += length;
      result[offset - 1] = 10;
    }

    // Column i starts i commas past the row start plus the bytes of
    // preceding values. The prefilled commas cover every missing cell.
    for (let i = 0; i < names.length; i++) {
      const column = columns.get(names[i]);
      let j = column.head;
      while (j && cells[j + 1] < limit) {
        const r = cells[j + 1];
        const start = cells[j + 2];
        const end = cells[j + 3];
        let p = widths[r] + i;
        if (end - start <= 64) {
          for (let k = start; k < end; k++) result[p++] = data[k];
        } else {
          data.copy(result, p, start, end);
        }
        widths[r] += end - start;
        j = cells[j];
      }
      column.head = j;
    }
    fs.writeFileSync(fd, result);
    first = limit;
  }
}

const names = Array.from(columns.keys()).sort();
const fd = fs.openSync(dest, 'w');
writeHeader(fd, names);
writeRows(fd, names);
fs.closeSync(fd);
