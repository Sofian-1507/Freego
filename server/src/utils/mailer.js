const nodemailer = require('nodemailer');

// Messages "sent" while no SMTP server is set up, kept only in tests so they can be read back
const outbox = [];

let transport;
const getTransport = () => {
  if (transport) return transport;
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465, // 465 is TLS from the start
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  } else {
    // No SMTP server: build the message but send nothing
    transport = nodemailer.createTransport({ jsonTransport: true });
  }
  return transport;
};

// Sends one email. Without SMTP settings nothing leaves this machine:
// - in development the message is printed, so a reset link can be copied from the terminal
// - in tests it is kept in `outbox`
// - in production it is an error, and the link is NOT printed (logs are not a safe place for it)
const sendMail = async ({ to, subject, text, html }) => {
  const from = process.env.MAIL_FROM || 'DecisionLog <no-reply@localhost>';
  const message = { from, to, subject, text, html };

  if (process.env.SMTP_HOST) {
    await getTransport().sendMail(message);
    return;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SMTP_HOST is not set, so the email was not sent');
  }
  if (process.env.NODE_ENV === 'test') {
    outbox.push(message);
    return;
  }
  console.log(`\n[email not sent: SMTP_HOST is not set]\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
};

module.exports = { sendMail, outbox };
