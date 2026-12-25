
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { pool } from '../src/config/db.js';

async function seed() {
  try {
    const passwordHash = await bcrypt.hash('Demo12345', 12);

    const userResult = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Demo User', 'demo@sweety.com', passwordHash]
    );

    const userId = userResult.rows[0].id;

    const sampleReadings = [
      { slot: 'morning', value: 110 },
      { slot: 'after_breakfast', value: 135 },
      { slot: 'after_lunch', value: 125 },
      { slot: 'after_dinner', value: 118 },
    ];

    for (const reading of sampleReadings) {
      await pool.query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, CURRENT_DATE - INTERVAL '1 day', $2, $3)
         ON CONFLICT (user_id, reading_date, slot)
         DO UPDATE SET value = EXCLUDED.value`,
        [userId, reading.slot, reading.value]
      );
    }

    console.log('Database seeded successfully!');
    console.log('Demo email: demo@sweety.com');
    console.log('Demo password: Demo12345');
  } catch (error) {
    console.error('Seed error:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
