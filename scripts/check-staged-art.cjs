// Check artwork blobs exactly as staged, before they can enter Git history.
const { execFileSync } = require('node:child_process');

function git(...args) {
  return execFileSync('git', args, { maxBuffer: 16 * 1024 * 1024 });
}

function webpSize(bytes) {
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'RIFF' ||
      bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.readUInt32LE(4) + 8 !== bytes.length) {
    throw new Error('invalid WebP');
  }
  let canvas, frame;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const tag = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const p = offset + 8;
    if (p + length + (length % 2) > bytes.length) throw new Error('invalid WebP chunk');
    if (tag === 'VP8X' && length === 10) {
      canvas = [1 + bytes.readUIntLE(p + 4, 3), 1 + bytes.readUIntLE(p + 7, 3)];
    } else if (tag === 'VP8 ' && length >= 10 && bytes.readUIntLE(p + 3, 3) === 0x2a019d) {
      frame = [bytes.readUInt16LE(p + 6) & 0x3fff, bytes.readUInt16LE(p + 8) & 0x3fff];
    } else if (tag === 'VP8L' && length >= 5 && bytes[p] === 0x2f) {
      const packed = bytes.readUInt32LE(p + 1);
      frame = [1 + (packed & 0x3fff), 1 + ((packed >>> 14) & 0x3fff)];
    } else if (!['ALPH', 'ICCP'].includes(tag)) {
      throw new Error('unsupported or private WebP metadata');
    }
    offset = p + length + (length % 2);
  }
  if (!frame?.every(Boolean) || (canvas && canvas.some((v, i) => v !== frame[i]))) {
    throw new Error('invalid image dimensions');
  }
  return Math.max(...frame);
}

function checkArtwork(path, bytes) {
  const match = /^art\/(t?)[1-9][0-9]*\.webp$/.exec(path);
  if (!match) throw new Error('use a numbered artwork WebP file');
  const max = match[1] ? 640 : 1200;
  if (webpSize(bytes()) > max) throw new Error('long edge exceeds ' + max + 'px');
}

function checkStaged() {
  const paths = git('diff', '--cached', '--name-only', '--no-renames', '--diff-filter=ACMT', '-z')
    .toString().split('\0').filter(Boolean);
  let failed = false;
  for (const path of paths) {
    if (/^(resource|originals|제작자료_비공개|\.local-backup|backup-[^/]+|photo-review[^/]*|painting-review[^/]*)\//iu.test(path) ||
        /\.(psd|tiff?|raw|dng|cr2|cr3|nef|arw|heic|xlsx)$/iu.test(path)) {
      console.error(path + ': private source or backup');
      failed = true;
    } else if (path.startsWith('art/') && path !== 'art/share.jpg') {
      try { checkArtwork(path, () => git('show', ':' + path)); }
      catch (error) { console.error(path + ': ' + error.message); failed = true; }
    }
  }
  if (failed) process.exitCode = 1;
  else console.log('Staged artwork and source paths checked.');
}

module.exports = { checkArtwork };
if (require.main === module) checkStaged();
