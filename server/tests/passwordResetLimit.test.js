// A separate file, so the count starts from zero (each test file has its own copy of the app)
const { request, app } = require('./helpers');

beforeAll(() => {
  process.env.AUTH_RATE_LIMIT_MAX = '3';
});
afterAll(() => {
  process.env.AUTH_RATE_LIMIT_MAX = '100000';
});

describe('rate limit on password reset', () => {
  test('stops reset emails and reset attempts with 429 after the limit', async () => {
    const forgot = () => request(app).post('/api/auth/forgot-password').send({ email: 'a@example.com' });
    for (let i = 0; i < 3; i++) await forgot().expect(200);

    const res = await forgot();
    expect(res.status).toBe(429);
    expect(res.body.message).toBe('Too many password reset attempts. Try again in 15 minutes.');

    // Trying links is limited by the same count
    await request(app).post('/api/auth/reset-password').send({ token: 'a'.repeat(64), password: 'whatever123' }).expect(429);
  });
});
