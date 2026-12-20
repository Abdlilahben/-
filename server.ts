import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const CONFIG_PATH = path.resolve(process.cwd(), 'firebase-applet-config.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

let FIREBASE_API_KEY = '';
try {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  FIREBASE_API_KEY = String(cfg.apiKey || '');
} catch {
  FIREBASE_API_KEY = '';
}

const MIME_TO_EXT: Record<string, { ext: string; maxBytes: number; kind: 'video' | 'image' }> = {
  'video/mp4': { ext: '.mp4', maxBytes: 120 * 1024 * 1024, kind: 'video' },
  'video/webm': { ext: '.webm', maxBytes: 120 * 1024 * 1024, kind: 'video' },
  'video/quicktime': { ext: '.mov', maxBytes: 120 * 1024 * 1024, kind: 'video' },
  'image/jpeg': { ext: '.jpg', maxBytes: 10 * 1024 * 1024, kind: 'image' },
  'image/png': { ext: '.png', maxBytes: 10 * 1024 * 1024, kind: 'image' },
  'image/webp': { ext: '.webp', maxBytes: 10 * 1024 * 1024, kind: 'image' },
  'image/gif': { ext: '.gif', maxBytes: 10 * 1024 * 1024, kind: 'image' },
};

const EXT_TO_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const SAFE_FILENAME_RE = /^[a-f0-9-]+\.(mp4|webm|mov|jpg|png|webp|gif)$/;

async function verifyFirebaseIdToken(req: Request): Promise<string | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !FIREBASE_API_KEY) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as { users?: Array<{ localId?: string }> };
    return data.users?.[0]?.localId || null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Real authenticated file upload route (streams directly to disk)
  app.post('/api/upload', async (req: Request, res: Response) => {
    const uid = await verifyFirebaseIdToken(req);
    if (!uid) {
      res.status(401).json({ error: 'يجب تسجيل الدخول قبل رفع الملفات.' });
      return;
    }

    const rawMime = String(req.headers['x-file-type'] || req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const spec = MIME_TO_EXT[rawMime];
    if (!spec) {
      res.status(415).json({ error: 'صيغة الملف غير مدعومة.' });
      return;
    }

    const declaredLength = Number(req.headers['content-length'] || 0);
    if (declaredLength > spec.maxBytes) {
      res.status(413).json({
        error: spec.kind === 'video' ? 'الحد الأقصى لحجم الفيديو 120 ميجابايت.' : 'الحد الأقصى لحجم الصورة 10 ميجابايت.',
      });
      return;
    }

    const filename = `${crypto.randomUUID()}${spec.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسار غير صالح.' });
      return;
    }

    const writeStream = fs.createWriteStream(targetPath);
    let received = 0;
    let aborted = false;

    const cleanup = () => {
      try {
        writeStream.destroy();
        if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
      } catch {
        // Ignore cleanup errors
      }
    };

    req.on('data', (chunk: Buffer) => {
      received += chunk.length;
      if (received > spec.maxBytes && !aborted) {
        aborted = true;
        cleanup();
        res.status(413).json({ error: 'تجاوز الملف الحجم المسموح به.' });
        req.destroy();
      }
    });

    req.on('aborted', () => {
      aborted = true;
      cleanup();
    });

    writeStream.on('error', () => {
      if (!aborted) {
        aborted = true;
        cleanup();
        res.status(500).json({ error: 'تعذر حفظ الملف على الخادم.' });
      }
    });

    writeStream.on('finish', () => {
      if (aborted) return;
      if (received === 0) {
        cleanup();
        res.status(400).json({ error: 'الملف فارغ.' });
        return;
      }
      res.status(201).json({
        url: `/uploads/${filename}`,
        kind: spec.kind,
        bytes: received,
        mimeType: rawMime,
      });
    });

    req.pipe(writeStream);
  });

  // Safe file serving with full HTTP Range support for video seeking
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!SAFE_FILENAME_RE.test(filename)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, filename);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }

    const stat = fs.statSync(filePath);
    const ext = path.extname(filename).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || 'application/octet-stream';
    const range = req.headers.range;

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Accept-Ranges', 'bytes');

    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (start >= stat.size || start > end) {
          res.status(416).setHeader('Content-Range', `bytes */${stat.size}`).end();
          return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', end - start + 1);
        res.setHeader('Content-Type', contentType);
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }

    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Type', contentType);
    fs.createReadStream(filePath).pipe(res);
  });

  // Frontend mounting (Vite middleware in dev, dist static in prod)
  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ArabTube server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ArabTube server:', err);
  process.exit(1);
});
