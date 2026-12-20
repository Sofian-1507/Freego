// Checks for the sign-in forms. They repeat the server's rules, so a mistake shows straight
// away. The server still checks everything again. Each returns '' when the value is fine.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateEmail = (value) => {
  const email = value.trim();
  if (!email) return 'Email is required';
  if (email.length > 254) return 'Email is too long';
  if (!EMAIL.test(email)) return 'Enter a valid email, like name@example.com';
  return '';
};

export const validateName = (value) => {
  const name = value.trim();
  if (!name) return 'Name is required';
  if (name.length > 100) return 'Name must be at most 100 characters';
  return '';
};

// The same limits as the server: 8 characters or more, and at most 72 bytes (bcrypt reads no more)
export const validatePassword = (value) => {
  if (!value) return 'Password is required';
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (new TextEncoder().encode(value).length > 72) return 'Password is too long (72 bytes at most)';
  return '';
};

export const validateConfirm = (password, confirm) => {
  if (!confirm) return 'Enter the password again';
  return password === confirm ? '' : 'The two passwords do not match';
};

// Keeps only the fields that have a message: { email: 'Email is required' }
export const collect = (checks) => Object.fromEntries(Object.entries(checks).filter(([, message]) => message));
