const crypto = require('crypto');
const User = require('../src/models/User');
const { outbox } = require('../src/utils/mailer');
const { request, app, createUser, auth } = require('./helpers');

const forgot = (email) => request(app).post('/api/auth/forgot-password').send({ email });
const reset = (token, password) => request(app).post('/api/auth/reset-password').send({ token, password });
const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });

// The email is sent in the background, so wait for it to arrive
const waitForEmail = async () => {
  for (let i = 0; i < 50 && outbox.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
  return outbox[0];
};
const tokenFrom = (email) => email.text.match(/\/reset-password\/([a-f0-9]{64})/)[1];

// An account that asks for a reset, and the token from its email
const requestReset = async (name = 'asha') => {
  const user = await createUser(name);
  await forgot(`${name}@example.com`).expect(200);
  const email = await waitForEmail();
  return { user, email, token: tokenFrom(email) };
};

describe('POST /api/auth/forgot-password', () => {
  test('emails a reset link to an account that exists', async () => {
    await createUser('asha');

    const res = await forgot('asha@example.com');

    expect(res.status).toBe(200);
    const email = await waitForEmail();
    expect(email.to).toBe('asha@example.com');
    expect(email.subject).toBe('Reset your DecisionLog password');
    expect(email.text).toMatch(/http:\/\/localhost:5173\/reset-password\/[a-f0-9]{64}/);
    expect(email.html).toContain('/reset-password/');
  });

  test('gives the same answer for an email with no account, and sends nothing', async () => {
    await createUser('asha');
    const known = await forgot('asha@example.com');
    const unknown = await forgot('nobody@example.com');

    expect(unknown.status).toBe(known.status);
    expect(unknown.body).toEqual(known.body);
    await new Promise((r) => setTimeout(r, 100));
    expect(outbox).toHaveLength(1); // only the account that exists got an email
  });

  test('stores only a hash of the token, never the token itself', async () => {
    const { token } = await requestReset();

    const saved = await User.findOne({ email: 'asha@example.com' }).select('+passwordResetToken +passwordResetExpires');
    expect(saved.passwordResetToken).not.toBe(token);
    expect(saved.passwordResetToken).toBe(crypto.createHash('sha256').update(token).digest('hex'));
    // It expires in about an hour
    const minutes = (saved.passwordResetExpires - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(58);
    expect(minutes).toBeLessThanOrEqual(60);
  });

  test('a newer request replaces the older link', async () => {
    const first = await requestReset();
    outbox.length = 0;
    await forgot('asha@example.com').expect(200);
    const second = tokenFrom(await waitForEmail());

    await reset(first.token, 'brand-new-pass').expect(400);
    await reset(second, 'brand-new-pass').expect(200);
  });

  test.each([[{}], [{ email: 'not-an-email' }], [{ email: { $ne: null } }], [{ email: `${'a'.repeat(250)}@x.com` }]])(
    'returns 400 for the body %j',
    async (body) => {
      const res = await request(app).post('/api/auth/forgot-password').send(body);

      expect(res.status).toBe(400);
      expect(outbox).toHaveLength(0);
    }
  );

  test('does not mention the reset link in the response', async () => {
    await createUser('asha');

    const res = await forgot('asha@example.com');

    expect(JSON.stringify(res.body)).not.toMatch(/reset-password|[a-f0-9]{64}/);
  });
});

describe('POST /api/auth/reset-password', () => {
  test('sets the new password: the new one logs in and the old one does not', async () => {
    const { token } = await requestReset();

    const res = await reset(token, 'brand-new-pass');

    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('token'); // it does not log anyone in
    await login('asha@example.com', 'brand-new-pass').expect(200);
    await login('asha@example.com', 'secret123').expect(401);
  });

  test('works only once', async () => {
    const { token } = await requestReset();

    await reset(token, 'brand-new-pass').expect(200);
    const again = await reset(token, 'another-pass-1');

    expect(again.status).toBe(400);
    expect(again.body.message).toBe('This reset link is invalid or has expired. Ask for a new one.');
    await login('asha@example.com', 'brand-new-pass').expect(200); // the second try changed nothing
  });

  test('is refused after the hour is up', async () => {
    const { token } = await requestReset();
    await User.updateOne({ email: 'asha@example.com' }, { passwordResetExpires: new Date(Date.now() - 1000) });

    const res = await reset(token, 'brand-new-pass');

    expect(res.status).toBe(400);
    await login('asha@example.com', 'secret123').expect(200); // the old password still works
  });

  test('is refused for a token that was never issued', async () => {
    await requestReset();

    await reset('a'.repeat(64), 'brand-new-pass').expect(400);
  });

  test.each([
    ['too short', 'short'],
    ['too long (73 bytes)', 'a'.repeat(73)],
  ])('returns 400 when the password is %s, and the link still works afterwards', async (_, password) => {
    const { token } = await requestReset();

    const res = await reset(token, password);

    expect(res.status).toBe(400);
    await reset(token, 'a-good-password').expect(200);
  });

  test.each([[undefined], [''], ['abc'], ['A'.repeat(64)], ['g'.repeat(64)], [{ $ne: null }], [['a'.repeat(64)]]])(
    'returns 400 for the token %j',
    async (token) => {
      const res = await request(app).post('/api/auth/reset-password').send({ token, password: 'brand-new-pass' });

      expect(res.status).toBe(400);
    }
  );

  test('logs out logins from before the reset, but not the ones after', async () => {
    const { user, token } = await requestReset();
    await request(app).get('/api/auth/me').set(auth(user)).expect(200); // the old login works

    // A login is stamped in whole seconds, so let a second pass before the reset
    await new Promise((r) => setTimeout(r, 1100));
    await reset(token, 'brand-new-pass').expect(200);

    const old = await request(app).get('/api/auth/me').set(auth(user));
    expect(old.status).toBe(401);
    expect(old.body.message).toBe('Not authorised, the password was changed. Log in again.');

    const fresh = await login('asha@example.com', 'brand-new-pass');
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${fresh.body.token}`).expect(200);
  });

  test('never returns the stored hash or the change date to the client', async () => {
    const { token } = await requestReset();
    await reset(token, 'brand-new-pass').expect(200);

    const res = await login('asha@example.com', 'brand-new-pass');

    expect(res.body.user).not.toHaveProperty('passwordResetToken');
    expect(res.body.user).not.toHaveProperty('passwordChangedAt');
    expect(res.body.user).not.toHaveProperty('password');
  });
});
