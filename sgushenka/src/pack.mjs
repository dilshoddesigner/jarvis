// Упаковывает GLB и этикетку в JS-модули (base64): сайт не зависит от того, как хостинг отдаёт .glb
import { readFileSync, writeFileSync } from 'fs'; const A = new URL('../assets/', import.meta.url);
for (const f of ['can.glb', 'pancake.glb', 'glass.glb', 'bread.glb', 'spoon.glb', 'nut.glb', 'label.jpg']) writeFileSync(new URL(f.replace(/\..+/, '.js'), A), `export default "${readFileSync(new URL(f, A)).toString('base64')}";\n`);
