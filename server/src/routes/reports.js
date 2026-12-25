
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

function validDate(date) {
  const parsed = new Date(`${date}T00:00:00.000Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    return false;
  }

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  return date <= today;
}

async function getSummary(userId, startDate, endDate) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value)::int AS highest,
       MIN(value)::int AS lowest,
       ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date < $3`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];

  return {
    count: row.count,
    highest: row.highest,
    lowest: row.lowest,
    average: row.average,
  };
}

// Daily report
router.get('/daily', async (req, res) => {
  const parsed = dateSchema.safeParse(req.query.date);

  if (!parsed.success || !validDate(parsed.data)) {
    return res.status(400).json({
      error: 'Please provide a valid date that is not in the future (YYYY-MM-DD).',
    });
  }

  const date = parsed.data;

  try {
    const summary = await getSummary(
      req.userId,
      date,
      nextDate(date)
    );

    const readings = await pool.query(
      `SELECT id, reading_date, slot, value
       FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY slot`,
      [req.userId, date]
    );

    return res.json({
      period: 'daily',
      date,
      summary,
      readings: readings.rows,
    });
  } catch (error) {
    console.error('Daily report error:', error);
    return res.status(500).json({ error: 'Could not generate daily report.' });
  }
});

// Month-to-date report
router.get('/month-to-date', async (req, res) => {
  const parsed = dateSchema.safeParse(req.query.date);

  if (!parsed.success || !validDate(parsed.data)) {
    return res.status(400).json({
      error: 'Please provide a valid date that is not in the future (YYYY-MM-DD).',
    });
  }

  const date = parsed.data;
  const start = `${date.slice(0, 7)}-01`;

  try {
    const summary = await getSummary(
      req.userId,
      start,
      nextDate(date)
    );

    return res.json({
      period: 'month-to-date',
      start_date: start,
      end_date: date,
      summary,
    });
  } catch (error) {
    console.error('Month-to-date report error:', error);
    return res.status(500).json({ error: 'Could not generate report.' });
  }
});

// Previous full calendar month
router.get('/monthly', async (req, res) => {
  const parsed = dateSchema.safeParse(req.query.date);

  if (!parsed.success || !validDate(parsed.data)) {
    return res.status(400).json({
      error: 'Please provide a valid date that is not in the future (YYYY-MM-DD).',
    });
  }

  const date = parsed.data;
  const currentMonth = new Date(`${date.slice(0, 7)}-01T00:00:00.000Z`);
  const previousMonth = new Date(
    Date.UTC(
      currentMonth.getUTCFullYear(),
      currentMonth.getUTCMonth() - 1,
      1
    )
  );

  const start = previousMonth.toISOString().slice(0, 10);
  const end = `${date.slice(0, 7)}-01`;

  try {
    const summary = await getSummary(
      req.userId,
      start,
      end
    );

    return res.json({
      period: 'previous-month',
      start_date: start,
      // the query excludes `end`, so show the day before it
      end_date: new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10),
      summary,
    });
  } catch (error) {
    console.error('Monthly report error:', error);
    return res.status(500).json({ error: 'Could not generate monthly report.' });
  }
});

function nextDate(date) {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

export default router;
