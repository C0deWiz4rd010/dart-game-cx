// Packt gebaute Modelle ohne Knochen mit meshoptimizer, etwa auf ein Viertel. Aufruf: node tools/glb.mjs <Datei.glb> …
// Die Genauigkeit liegt danach bei höchstens 0,2 mm. Im Spiel kommen wieder gewöhnliche Fließkommazahlen heraus.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const EXT = 'EXT_meshopt_compression';
const BYTES = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ARRAY = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
/** Bits je Zahl. Farbkarten und Lagen brauchen mehr als Richtungen. */
const BITS = { POSITION: 16, NORMAL: 10 };
const UV_BITS = 15;
/** Eigene Angaben wie die Haltungen des Publikums. Das Spiel legt sie ohnehin als Bytes ab. */
const MOVE_BITS = 8;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);

/** Kopf und Daten einer GLB-Datei, gepackte Teile schon entpackt. `read` liefert die Zahlen eines Zugriffs. */
export function readGlb(path) {
  const file = readFileSync(path);
  const size = file.readUInt32LE(12);
  const json = JSON.parse(file.toString('utf8', 20, 20 + size));
  const bin = file.subarray(28 + size);
  const views = new Map();
  const view = (index) => {
    if (!views.has(index)) {
      const { byteOffset = 0, byteLength, extensions } = json.bufferViews[index];
      const packed = extensions?.[EXT];
      const out = packed ? new Uint8Array(packed.count * packed.byteStride) : bin.subarray(byteOffset, byteOffset + byteLength);
      if (packed) MeshoptDecoder.decodeGltfBuffer(out, packed.count, packed.byteStride, bin.subarray(packed.byteOffset, packed.byteOffset + packed.byteLength), packed.mode, packed.filter);
      views.set(index, out);
    }
    return views.get(index);
  };
  const read = (index) => {
    const { bufferView, byteOffset = 0, componentType, count, type } = json.accessors[index];
    const stride = json.bufferViews[bufferView].byteStride;
    const row = BYTES[componentType] * WIDTH[type];
    if (stride && stride !== row) throw new Error(`${basename(path)}: verschachtelte Daten`);
    return new ARRAY[componentType](Uint8Array.from(view(bufferView).subarray(byteOffset, byteOffset + count * row)).buffer);
  };
  return { json, read, isPacked: json.extensionsUsed?.includes(EXT) ?? false };
}

/** Schreibt die Datei gepackt zurück. Eine schon gepackte bleibt, wie sie ist. */
export function packGlb(path) {
  const { json, read, isPacked } = readGlb(path);
  if (isPacked) return;
  if (json.skins || json.animations || json.images) throw new Error(`${basename(path)}: nur für feste Modelle ohne Bilder`);
  const [accessors, bufferViews, chunks] = [[], [], []];
  let [offset, plain] = [0, 0];
  const add = (accessor, data, stride, mode, filter) => {
    const { count } = accessor;
    const packed = { buffer: 0, byteOffset: offset, byteLength: data.length, byteStride: stride, count, mode, ...(filter && { filter }) };
    bufferViews.push({ buffer: 1, byteOffset: plain, byteLength: count * stride, extensions: { [EXT]: packed } });
    const pad = -data.length & 3;
    chunks.push(Buffer.from(data), Buffer.alloc(pad));
    offset += data.length + pad;
    plain += count * stride + (-(count * stride) & 3);
    return accessors.push({ ...accessor, bufferView: bufferViews.length - 1 }) - 1;
  };
  for (const primitive of json.meshes.flatMap(({ primitives }) => primitives)) {
    if (primitive.targets || primitive.indices === undefined) throw new Error(`${basename(path)}: unerwartetes Netz`);
    // Dreiecke und Ecken so ordnen, dass Nachbarn nebeneinander liegen. `indices` ist danach schon umgeschrieben.
    const indices = Uint32Array.from(read(primitive.indices));
    const [remap, count] = MeshoptEncoder.reorderMesh(indices, true, true);
    for (const [name, index] of Object.entries(primitive.attributes)) {
      const { type, componentType } = json.accessors[index];
      const isColour = name.startsWith('COLOR') && componentType !== 5126;
      if (componentType !== 5126 && !isColour) throw new Error(`${basename(path)}: ${name} ist keine Fließkommazahl`);
      // Blender schreibt Farben als ganze Zahlen und mit einer Deckkraft, die keiner braucht.
      const width = isColour ? 3 : WIDTH[type];
      const values = isColour ? Float32Array.from(read(index).filter((_, i) => i % WIDTH[type] < 3), (value) => value / (componentType === 5121 ? 255 : 65535)) : read(index);
      const sorted = new Float32Array(count * width);
      remap.forEach((to, from) => to < count && sorted.set(values.subarray(from * width, (from + 1) * width), to * width));
      const exp = MeshoptEncoder.encodeFilterExp(sorted, count, width * 4, BITS[name] ?? (name.startsWith('_') ? MOVE_BITS : UV_BITS), 'SharedComponent');
      const edge = (pick) => Array.from({ length: width }, (_, k) => sorted.reduce((best, value, i) => (i % width === k ? pick(best, value) : best), sorted[k]));
      const accessor = { componentType: 5126, count, type: isColour ? 'VEC3' : type, ...(name === 'POSITION' && { min: edge(Math.min), max: edge(Math.max) }) };
      primitive.attributes[name] = add(accessor, MeshoptEncoder.encodeVertexBuffer(exp, count, width * 4), width * 4, 'ATTRIBUTES', 'EXPONENTIAL');
    }
    const wide = count > 65535;
    const index = wide ? indices : Uint16Array.from(indices);
    const data = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, index.BYTES_PER_ELEMENT);
    primitive.indices = add({ componentType: wide ? 5125 : 5123, count: index.length, type: 'SCALAR' }, data, index.BYTES_PER_ELEMENT, 'TRIANGLES');
  }
  const buffers = [{ byteLength: offset }, { byteLength: plain, extensions: { [EXT]: { fallback: true } } }];
  const text = Buffer.from(JSON.stringify({ ...json, accessors, bufferViews, buffers, extensionsUsed: [...(json.extensionsUsed ?? []), EXT], extensionsRequired: [...(json.extensionsRequired ?? []), EXT] }));
  const head = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')]);
  const numbers = (...list) => Buffer.from(Uint32Array.from(list).buffer);
  writeFileSync(path, Buffer.concat([numbers(0x46546c67, 2, 28 + head.length + offset, head.length, 0x4e4f534a), head, numbers(offset, 0x004e4942), ...chunks]));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const path of process.argv.slice(2)) {
    const before = readFileSync(path).length;
    packGlb(path);
    console.log(`${basename(path)}: ${(before / 1024).toFixed(0)} KB, jetzt ${(readFileSync(path).length / 1024).toFixed(0)} KB`);
  }
}
