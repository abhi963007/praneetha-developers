import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storeFromEnv, submitLead } from './lib/leads.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DEFAULT_DATA_FILE = path.join(__dirname, 'data', 'leads.json');

/** Local development without Supabase: leads go to a JSON file. Never used on Vercel. */
function fileStore(dataFile) {
  const read = () => (fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : []);
  return {
    async insert(row) {
      fs.mkdirSync(path.dirname(dataFile), { recursive: true });
      fs.writeFileSync(dataFile, JSON.stringify([...read(), row], null, 2) + '\n', 'utf8');
      return true;
    },
  };
}

export function createServer(options = {}) {
  const store = options.dataFile
    ? fileStore(options.dataFile)
    : storeFromEnv() || fileStore(DEFAULT_DATA_FILE);
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: 'Praneeta Developers',
      framework: 'React + Node.js/Express',
      pages: 7,
    });
  });

  app.get('/api/site-data', (_req, res) => {
    res.json({
      company: {
        name: 'Praneeta Developers',
        legalName: 'V Praneeta Developers Pvt. Ltd.',
        email: 'info@praneetadevelopers.in',
        supportEmail: 'sales@praneeta.dev',
        phone: '+91 6293 222 333',
        altPhone: '+91 6293 222 333',
        address: '6-109, Mokila Village, Shankarpally Mandal, Hyderabad – 501203',
        rera: ['P02400009246', 'P02400006593', 'P02400009069', 'P02400011518'],
      },
      pages: ['/', '/about-us', '/properties', '/gallery', '/become-a-partner', '/blogs', '/contact-us'],
    });
  });

  const forms = {
    '/api/contact': 'enquiry',
    '/api/channel-partners': 'partner',
    '/api/newsletter': 'newsletter',
    '/api/popup': 'popup',
  };
  for (const [route, form] of Object.entries(forms)) {
    app.post(route, async (req, res) => {
      const out = await submitLead(form, req.body, store);
      res.status(out.status).json(out.json);
    });
  }

  const distDir = path.join(PROJECT_ROOT, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const publicDir = path.join(PROJECT_ROOT, 'public');
  const rootIndex = path.join(PROJECT_ROOT, 'index.html');

  const staticDir = fs.existsSync(distIndex) ? distDir : publicDir;
  const fallbackIndex = fs.existsSync(distIndex) ? distIndex : rootIndex;

  if (fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
  }

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    if (fs.existsSync(fallbackIndex)) {
      return res.sendFile(fallbackIndex);
    }
    return res.status(404).send('App entry index.html not found.');
  });

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORT) || 5001;
  const app = createServer();
  app.listen(port, () => {
    console.log(`Praneeta Developers server listening on http://localhost:${port}`);
  });
}
