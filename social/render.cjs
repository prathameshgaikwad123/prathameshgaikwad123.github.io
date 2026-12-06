/* Renders posts from poster.html.  node social/render.cjs        → every still in social/out/
   Stills: <sector>-<ratio>.png.   Loops (GIF + MP4): see LOOPS below. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const SIZES = { '1x1': [1080, 1080], '4x5': [1080, 1350], '9x16': [1080, 1920], '16x9': [1920, 1080], '1.91x1': [1200, 628] };
const SECTORS = (process.env.SECTORS || 'finance,realestate').split(',');
const RATIOS = (process.env.RATIOS || Object.keys(SIZES).join(',')).split(',');
const T_STILL = { finance: 1.1, realestate: 1.1 };
const LOOPS = (process.env.LOOPS || '').split(',').filter(Boolean);     // e.g. finance:1x1:720,finance:9x16:540
const url = (s, r, t) => 'file://' + path.resolve('social/poster.html') + `?sector=${s}&ratio=${r}&t=${t}`;
(async () => {
  const b = await chromium.launch(); fs.mkdirSync('social/out', { recursive: true });
  for (const s of SECTORS) for (const r of RATIOS) {
    const [w, h] = SIZES[r]; const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(url(s, r, T_STILL[s] ?? 1.1)); await p.evaluate(() => window.ready);
    await p.screenshot({ path: `social/out/${s}-${r}.png` }); await p.close(); console.log('still', s, r);
  }
  for (const spec of LOOPS) {
    const [s, r, outW] = spec.split(':'); const [w, h] = SIZES[r]; const FPS = 24, N = Math.round(3.2 * FPS);
    const dir = `/tmp/loop-${s}-${r}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(url(s, r, 0)); await p.evaluate(() => window.ready);
    for (let i = 0; i < N; i++) { await p.evaluate((t) => window.setT(t), i / FPS); await p.screenshot({ path: `${dir}/f${String(i).padStart(3, '0')}.png` }); }
    await p.close();
    const ow = +outW, oh = Math.round(ow * h / w / 2) * 2, base = `social/out/${s}-${r}`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%03d.png`, '-vf', `scale=${ow}:${oh}:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, '-loop', '0', `${base}.gif`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '2', '-framerate', String(FPS), '-i', `${dir}/f%03d.png`, '-vf', `scale=${w}:${h}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', `${base}.mp4`]);
    console.log('loop', spec, (fs.statSync(`${base}.gif`).size / 1e6).toFixed(1) + ' MB gif');
  }
  await b.close();
})();
