
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

// These requests are rejected by validation, so no database is needed.
function postReading(body) {
  process.env.JWT_SECRET ??= 'test-secret';
  const token = jwt.sign({ userId: 1 }, process.env.JWT_SECRET);
  return request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ reading_date: '2026-01-15', slot: 'morning', value: 110, ...body });
}

describe('Sweety Backend API', () => {
  it('should return a successful health check', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Sweety API is running!');
  });

  it('should reject registration with invalid data', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A',
        email: 'invalid-email',
        password: '123',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it('should reject login with invalid email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'not-an-email',
        password: 'password123',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it('should reject access to readings without authentication', async () => {
    const response = await request(app).get('/api/readings');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Please log in.');
  });

  it.each([
    [{ value: null }, 'Please enter a glucose value.'],
    [{ value: 39 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 601 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 100.5 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ reading_date: '2999-01-01' }, 'Date cannot be in the future.'],
  ])('should reject the reading %o', async (body, message) => {
    const response = await postReading(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(message);
  });
});
