const User = require('../src/models/User');
const { request, app } = require('./helpers');

const newUser = { name: 'Asha', email: 'asha@example.com', password: 'secret123' };
const register = (body = newUser) => request(app).post('/api/auth/register').send(body);

afterEach(() => {
  process.env.ALLOW_SIGNUP = 'true'; // the value the other test files expect
});

describe('sign-up setting', () => {
  test.each([[undefined], ['false'], ['1'], ['TRUE'], ['']])(
    'refuses sign-up with 403 when ALLOW_SIGNUP is %p',
    async (value) => {
      if (value === undefined) delete process.env.ALLOW_SIGNUP;
      else process.env.ALLOW_SIGNUP = value;

      const res = await register();

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('Sign-up is closed. Ask an admin for an account.');
      expect(await User.countDocuments()).toBe(0);
    }
  );

  test('refuses before it checks the body, so a bad body does not say what is valid', async () => {
    process.env.ALLOW_SIGNUP = 'false';

    const res = await register({});

    expect(res.status).toBe(403);
    expect(res.body.errors).toEqual([]);
  });

  test('allows sign-up when ALLOW_SIGNUP is true', async () => {
    process.env.ALLOW_SIGNUP = 'true';

    await register().expect(201);
    expect(await User.countDocuments()).toBe(1);
  });

  test('still lets existing users log in while sign-up is closed', async () => {
    await register().expect(201);
    process.env.ALLOW_SIGNUP = 'false';

    await request(app).post('/api/auth/login').send({ email: newUser.email, password: newUser.password }).expect(200);
  });

  test.each([
    ['false', false],
    ['true', true],
  ])('reports signupOpen for the client when ALLOW_SIGNUP is %s', async (value, expected) => {
    process.env.ALLOW_SIGNUP = value;

    const res = await request(app).get('/api/auth/config');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ signupOpen: expected });
  });
});
