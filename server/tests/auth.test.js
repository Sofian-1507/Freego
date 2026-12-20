const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const { request, app, createUser, auth } = require('./helpers');

const newUser = (overrides = {}) => ({
  name: 'Asha',
  email: 'asha@example.com',
  password: 'secret123',
  ...overrides,
});

const register = (body) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);
const getMe = (header) => request(app).get('/api/auth/me').set('Authorization', header);

describe('POST /api/auth/register', () => {
  test('returns 201 with a token and the new user', async () => {
    const res = await register(newUser());

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'member' });
  });

  test('never returns the password and stores it hashed', async () => {
    const res = await register(newUser());

    expect(res.body.user).not.toHaveProperty('password');
    const saved = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(saved.password).not.toBe('secret123');
  });

  test('ignores a role sent by the client', async () => {
    const res = await register(newUser({ role: 'admin' }));

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('member');
  });

  test.each(['asha@example.com', 'ASHA@Example.com'])(
    'returns 409 when %s is already registered',
    async (email) => {
      await register(newUser()).expect(201);

      const res = await register(newUser({ email }));

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Email is already registered');
    }
  );

  test('creates only one account when the same email registers twice at once', async () => {
    const results = await Promise.all([register(newUser()), register(newUser())]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  test.each([
    ['name is missing', { name: undefined }, 'name'],
    ['name is only spaces', { name: '   ' }, 'name'],
    ['name is over 100 characters', { name: 'a'.repeat(101) }, 'name'],
    ['email is missing', { email: undefined }, 'email'],
    ['email is not valid', { email: 'not-an-email' }, 'email'],
    ['email is an object', { email: { $ne: null } }, 'email'],
    ['password is missing', { password: undefined }, 'password'],
    ['password has 7 characters', { password: 'a'.repeat(7) }, 'password'],
    ['password is over 72 bytes', { password: 'a'.repeat(73) }, 'password'],
  ])('returns 400 when %s', async (_, overrides, field) => {
    const res = await register(newUser(overrides));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors.map((e) => e.field)).toContain(field);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await register(newUser()).expect(201);
  });

  test.each(['asha@example.com', 'ASHA@EXAMPLE.COM'])(
    'returns 200 with a token and no password for %s',
    async (email) => {
      const res = await login({ email, password: 'secret123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).not.toHaveProperty('password');
    }
  );

  test.each([
    ['the password is wrong', { email: 'asha@example.com', password: 'wrong-password' }],
    ['the email is unknown', { email: 'nobody@example.com', password: 'secret123' }],
  ])('returns 401 when %s', async (_, body) => {
    const res = await login(body);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
    expect(res.body).not.toHaveProperty('token');
  });

  test.each([
    ['email is missing', { password: 'secret123' }],
    ['password is missing', { email: 'asha@example.com' }],
    ['email is an object', { email: { $ne: null }, password: 'secret123' }],
    ['password is an object', { email: 'asha@example.com', password: { $ne: null } }],
  ])('returns 400 when %s', async (_, body) => {
    const res = await login(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
  });
});

describe('GET /api/auth/me', () => {
  test('returns 200 with the logged-in user and no password', async () => {
    const user = await createUser('asha');

    const res = await request(app).get('/api/auth/me').set(auth(user));

    expect(res.status).toBe(200);
    expect(res.body.user._id).toBe(user.id);
    expect(res.body.user).not.toHaveProperty('password');
  });

  test('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Not authorised, no token');
  });

  test.each([
    ['is garbage', () => 'garbage'],
    ['has expired', (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: -10 })],
    ['has a wrong signature', (id) => jwt.sign({ id }, 'some-other-secret')],
  ])('returns 401 when the token %s', async (_, makeToken) => {
    const user = await createUser('asha');

    const res = await getMe(`Bearer ${makeToken(user.id)}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Not authorised, invalid or expired token');
  });

  test('returns 401 when the account has been deleted', async () => {
    const user = await createUser('asha');
    await User.deleteOne({ _id: user.id });

    const res = await request(app).get('/api/auth/me').set(auth(user));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Not authorised, user no longer exists');
  });
});
