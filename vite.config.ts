import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Local-only dev middleware so /admin on this machine can save calendar.json
 * and upload photos/videos directly into public/media/day-XX/.
 * Also copies index.html -> 404.html on build for clean GitHub Pages SPA routing (/admin).
 */
function localCalendarAdminPlugin(): Plugin {
  return {
    name: 'local-calendar-admin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method === 'GET' && req.url === '/api/health') {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, mode: 'local-dev' }));
          return;
        }

        if (req.method === 'POST' && req.url === '/api/save-calendar') {
          try {
            const body = await readBody(req, 10 * 1024 * 1024);
            const parsed = JSON.parse(body);
            const target = path.resolve(process.cwd(), 'public/data/calendar.json');
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, JSON.stringify(parsed, null, 2), 'utf-8');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
          return;
        }

        if (req.method === 'POST' && req.url === '/api/upload-media') {
          try {
            // Allow up to 150MB for local video/photo uploads
            const body = await readBody(req, 150 * 1024 * 1024);
            const { day, filename, dataUrl } = JSON.parse(body) as {
              day: number;
              filename: string;
              dataUrl: string;
            };

            const safeDay = String(Math.max(1, Math.min(24, Number(day) || 1))).padStart(2, '0');
            const ext = path.extname(filename) || '.bin';
            const base = path
              .basename(filename, ext)
              .replace(/[^a-zA-Z0-9_-]/g, '_')
              .slice(0, 40);
            const uniqueName = `${Date.now()}-${base}${ext}`;

            const commaIdx = dataUrl.indexOf(',');
            const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
            const buffer = Buffer.from(base64, 'base64');

            const relPath = `media/day-${safeDay}/${uniqueName}`;
            const absPath = path.resolve(process.cwd(), 'public', relPath);
            fs.mkdirSync(path.dirname(absPath), { recursive: true });
            fs.writeFileSync(absPath, buffer);

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, url: relPath }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
          return;
        }

        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const indexFile = path.join(distDir, 'index.html');
      const notFoundFile = path.join(distDir, '404.html');
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, notFoundFile);
      }
    },
  };
}

function readBody(req: NodeJS.ReadableStream, maxBytes: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

export default defineConfig({
  base: '/calendrier/',
  plugins: [react(), tailwindcss(), localCalendarAdminPlugin()],
});
