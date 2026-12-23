/*
 * 一个只存不压的 zip 打包器。
 *
 * 课件库里的东西本来就是压过的：图片、音频、视频再压一遍几乎不省，
 * 却要花掉打包的时间。存进去就好——任何一个解压程序都认得这种 zip。
 */
import fs from 'node:fs';
import path from 'node:path';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function walk(dir, base = dir, out = [], skip = () => false) {
  for (const it of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) {
      if (skip(it.name)) continue;
      walk(p, base, out, skip);
    }
    else out.push(p);
  }
  return out;
}

/*
 * 把一个目录或单个文件打成 zip，落在 outFile。
 *
 * entryName 只在打包单个文件时使用，让下载包里的安装包沿用新名字，
 * 不再把旧素材文件名带出去。
 */
export function zipDirectory(source, outFile, { prefix = '', skip = () => false, entryName = '' } = {}) {
  const stat = fs.statSync(source);
  const isDirectory = stat.isDirectory();
  const base = isDirectory ? source : path.dirname(source);
  const files = isDirectory ? walk(source, source, [], skip) : [source];
  const parts = [];
  const central = [];
  let offset = 0;

  for (const file of files) {
    const name =
      !isDirectory && entryName
        ? entryName
        : (prefix ? prefix + '/' : '') +
          path.relative(base, file).split(path.sep).join('/');
    const data = fs.readFileSync(file);
    const nameBytes = Buffer.from(name, 'utf8');
    const crc = crc32(data);

    const local = Buffer.alloc(30 + nameBytes.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    nameBytes.copy(local, 30);
    parts.push(local, data);

    const head = Buffer.alloc(46 + nameBytes.length);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(20, 6);
    head.writeUInt16LE(0x0800, 8);
    head.writeUInt32LE(crc, 16);
    head.writeUInt32LE(data.length, 20);
    head.writeUInt32LE(data.length, 24);
    head.writeUInt16LE(nameBytes.length, 28);
    head.writeUInt32LE(offset, 42);
    nameBytes.copy(head, 46);
    central.push(head);
    offset += local.length + data.length;
  }

  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(central.length, 8);
  end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, Buffer.concat([...parts, directory, end]));
  return { file: outFile, bytes: fs.statSync(outFile).size, count: files.length };
}

