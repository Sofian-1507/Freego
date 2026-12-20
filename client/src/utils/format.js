// "2026-11-18T09:30:00.000Z" -> "2026-11-18"
export const formatDate = (value) => value.slice(0, 10);

// "2026-11-18T..." -> "November 2026"
export const formatMonth = (value) =>
  new Date(value).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
