// Render index.html + anim.js to an MP4: node render.js <out.mp4> [seconds] [fps] [scale]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

(async () => {
  const out = process.argv[2] || 'umra-animation.mp4';
  const dur = +(process.argv[3] || 12), fps = +(process.argv[4] || 30), scale = +(process.argv[5] || 1);
  const root = path.resolve(__dirname, '..');
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  await page.goto('file://' + root + '/index.html');
  await page.addScriptTag({ path: path.join(__dirname, 'anim.js') });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const poster = page.locator('.poster');
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    await page.evaluate((t) => window.setTime(t), i / fps);
    const buf = await poster.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
})();
