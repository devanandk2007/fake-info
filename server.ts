import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  addAdminUser,
  ConflictError,
  createRegistration,
  deleteRegistration,
  getAllRegistrations,
  getPublicSummaryCounts,
  getRegistrationById,
  listAdminUsers,
  NotFoundError,
  removeAdminUser,
  updateRegistration,
} from './src/db/registrations.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';
import {
  computeDashboardStats,
  filterRegistrations,
  REGISTRATION_STATUSES,
  registrationSubmissionSchema,
  serializeRegistrationsToCsv,
  type AdminFilters,
  type ParticipationType,
  type RegistrationStatus,
} from './src/shared/hackathon.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const updateRegistrationSchema = z.object({
  status: z.enum(REGISTRATION_STATUSES).optional(),
  adminNotes: z.string().trim().max(1000).nullable().optional(),
});

const addAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid administrator email address').max(160),
  role: z.enum(['admin', 'super_admin']).optional(),
});

function parseIdParam(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function parseFilters(query: express.Request['query']): AdminFilters {
  const search = typeof query.search === 'string' ? query.search : '';
  const rawType = typeof query.participationType === 'string' ? query.participationType : 'All';
  const participationType: AdminFilters['participationType'] =
    rawType === 'Individual' || rawType === 'Team' ? (rawType as ParticipationType) : 'All';
  const domain = typeof query.domain === 'string' && query.domain ? query.domain : 'All';
  const department =
    typeof query.department === 'string' && query.department ? query.department : 'All';
  const year = typeof query.year === 'string' && query.year ? query.year : 'All';
  const rawStatus = typeof query.status === 'string' ? query.status : 'All';
  const status: AdminFilters['status'] =
    rawStatus === 'Pending' || rawStatus === 'Approved' || rawStatus === 'Rejected'
      ? (rawStatus as RegistrationStatus)
      : 'All';

  return { search, participationType, domain, department, year, status };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers for API responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public aggregate summary (zero PII exposed)
  app.get('/api/public/stats', async (_req, res) => {
    try {
      const counts = await getPublicSummaryCounts();
      res.json(counts);
    } catch (error) {
      console.error('Error in GET /api/public/stats:', error);
      res.status(500).json({ error: 'Unable to load registration totals.' });
    }
  });

  // Public registration submission
  app.post('/api/registrations', async (req, res) => {
    const parsed = registrationSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      res.status(400).json({
        error: 'Please review the highlighted fields and try again.',
        fieldErrors,
      });
      return;
    }

    try {
      const registration = await createRegistration(parsed.data);
      res.status(201).json({ registration });
    } catch (error) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('Error in POST /api/registrations:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to submit registration right now. Please try again later.',
      });
    }
  });

  // Protected Admin routes
  app.get('/api/admin/me', requireAdmin, (req: AuthRequest, res) => {
    res.json({ admin: req.adminRecord });
  });

  app.get('/api/admin/registrations', requireAdmin, async (req, res) => {
    try {
      const allRecords = await getAllRegistrations();
      const stats = computeDashboardStats(allRecords);
      const filters = parseFilters(req.query);
      const registrations = filterRegistrations(allRecords, filters);
      res.json({ registrations, stats, totalCount: allRecords.length });
    } catch (error) {
      console.error('Error in GET /api/admin/registrations:', error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Unable to fetch registration records.',
      });
    }
  });

  app.get('/api/admin/registrations/:id', requireAdmin, async (req, res) => {
    const id = parseIdParam(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid registration ID.' });
      return;
    }
    try {
      const registration = await getRegistrationById(id);
      if (!registration) {
        res.status(404).json({ error: 'Registration record not found.' });
        return;
      }
      res.json({ registration });
    } catch (error) {
      console.error('Error in GET /api/admin/registrations/:id:', error);
      res.status(500).json({ error: 'Unable to load registration details.' });
    }
  });

  app.patch('/api/admin/registrations/:id', requireAdmin, async (req, res) => {
    const id = parseIdParam(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid registration ID.' });
      return;
    }

    const parsed = updateRegistrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid update payload.' });
      return;
    }

    try {
      const registration = await updateRegistration(id, parsed.data);
      res.json({ registration });
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      console.error('Error in PATCH /api/admin/registrations/:id:', error);
      res.status(500).json({ error: 'Unable to update registration record.' });
    }
  });

  app.delete('/api/admin/registrations/:id', requireAdmin, async (req, res) => {
    const id = parseIdParam(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid registration ID.' });
      return;
    }

    try {
      await deleteRegistration(id);
      res.json({ deleted: true });
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      console.error('Error in DELETE /api/admin/registrations/:id:', error);
      res.status(500).json({ error: 'Unable to delete registration record.' });
    }
  });

  app.get('/api/admin/export', requireAdmin, async (req, res) => {
    try {
      const allRecords = await getAllRegistrations();
      const filters = parseFilters(req.query);
      const rows = filterRegistrations(allRecords, filters);
      const csv = serializeRegistrationsToCsv(rows);
      const format = req.query.format === 'excel' ? 'excel' : 'csv';
      const dateStamp = new Date().toISOString().slice(0, 10);

      if (format === 'excel') {
        res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="apexhack-2026-registrations-${dateStamp}.csv"`
        );
        // UTF-8 BOM ensures Excel opens unicode characters cleanly
        res.send('\uFEFF' + csv);
        return;
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="apexhack-2026-registrations-${dateStamp}.csv"`
      );
      res.send(csv);
    } catch (error) {
      console.error('Error in GET /api/admin/export:', error);
      res.status(500).json({ error: 'Unable to export registration data.' });
    }
  });

  app.get('/api/admin/users', requireAdmin, async (_req, res) => {
    try {
      const admins = await listAdminUsers();
      res.json({ admins });
    } catch (error) {
      console.error('Error in GET /api/admin/users:', error);
      res.status(500).json({ error: 'Unable to load administrators.' });
    }
  });

  app.post('/api/admin/users', requireAdmin, async (req, res) => {
    const parsed = addAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email address.' });
      return;
    }

    try {
      const admin = await addAdminUser(parsed.data.email, parsed.data.role ?? 'admin');
      res.status(201).json({ admin });
    } catch (error) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('Error in POST /api/admin/users:', error);
      res.status(500).json({ error: 'Unable to add administrator.' });
    }
  });

  app.delete('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res) => {
    const id = parseIdParam(String(req.params.id));
    if (!id) {
      res.status(400).json({ error: 'Invalid administrator ID.' });
      return;
    }

    try {
      await removeAdminUser(id, req.user?.email ?? '');
      res.json({ deleted: true });
    } catch (error) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      console.error('Error in DELETE /api/admin/users/:id:', error);
      res.status(500).json({ error: 'Unable to remove administrator.' });
    }
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite dev middleware or static production assets
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ApexHack 2026 server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
