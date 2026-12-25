
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

const allowedSlots = [
  'morning',
  'after_breakfast',
  'after_lunch',
  'after_dinner',
];

const slotNames = {
  morning: 'a Morning (fasting)',
  after_breakfast: 'an After breakfast',
  after_lunch: 'an After lunch',
  after_dinner: 'an After dinner',
};

const duplicateMessage = (slot) =>
  `You already have ${slotNames[slot]} reading for this date.`;

const rangeMessage = 'Value must be between 40 and 600 mg/dl.';

const readingSchema = z.object({
  reading_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.'),
  slot: z.enum(allowedSlots),
  value: z
    .number({
      error: (issue) =>
        issue.input == null ? 'Please enter a glucose value.' : rangeMessage,
    })
    .int(rangeMessage)
    .min(40, rangeMessage)
    .max(600, rangeMessage),
});

function validateDate(date) {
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

// GET: List the logged-in user's readings
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, reading_date, slot, value
       FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, slot`,
      [req.userId]
    );

    res.json({ readings: result.rows });
  } catch (error) {
    console.error('Fetch readings error:', error);
    res.status(500).json({ error: 'Could not fetch readings.' });
  }
});

// POST: Create a reading
router.post('/', async (req, res) => {
  const result = readingSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: result.error.issues[0].message,
    });
  }

  const { reading_date, slot, value } = result.data;

  if (!validateDate(reading_date)) {
    return res.status(400).json({
      error: 'Date cannot be in the future.',
    });
  }

  try {
    const existing = await pool.query(
      `SELECT COUNT(*)::int AS count FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [req.userId, reading_date]
    );

    if (existing.rows[0].count >= 4) {
      return res.status(409).json({ error: 'You can add only 4 readings per day.' });
    }

    const inserted = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date, slot, value`,
      [req.userId, reading_date, slot, value]
    );

    return res.status(201).json({
      message: 'Reading added successfully.',
      reading: inserted.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: duplicateMessage(slot),
      });
    }

    console.error('Create reading error:', error);
    return res.status(500).json({ error: 'Could not add reading.' });
  }
});

// PUT: Update an existing reading
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid reading ID.' });
  }

  const result = readingSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: result.error.issues[0].message,
    });
  }

  const { reading_date, slot, value } = result.data;

  if (!validateDate(reading_date)) {
    return res.status(400).json({
      error: 'Date cannot be in the future.',
    });
  }

  try {
    const updated = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date, slot, value`,
      [reading_date, slot, value, id, req.userId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.json({
      message: 'Reading updated successfully.',
      reading: updated.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: duplicateMessage(slot),
      });
    }

    console.error('Update reading error:', error);
    return res.status(500).json({ error: 'Could not update reading.' });
  }
});

// DELETE: Delete an existing reading
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid reading ID.' });
  }

  try {
    const deleted = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.userId]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.json({ message: 'Reading deleted successfully.' });
  } catch (error) {
    console.error('Delete reading error:', error);
    return res.status(500).json({ error: 'Could not delete reading.' });
  }
});

export default router;
