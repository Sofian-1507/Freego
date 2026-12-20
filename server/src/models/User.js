const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index in MongoDB
      lowercase: true,
      trim: true,
      // Must stay above match: a very long string can make the regex run for minutes
      maxlength: [254, 'Email is too long'],
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      // bcrypt ignores everything after 72 bytes (an emoji is 4 bytes, so count bytes)
      validate: [(value) => Buffer.byteLength(value) <= 72, 'Password is too long'],
      select: false, // queries leave it out unless we ask with .select('+password')
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
    },
    // Password reset. Only a hash of the emailed token is stored, so a copy of the database
    // cannot be used to reset anyone's password. Both fields are cleared once it is used.
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    // Logins issued before this moment stop working (see auth.js)
    passwordChangedAt: { type: Date },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Runs before every save, after validation. A normal function, so `this` is the user.
userSchema.pre('save', async function () {
  // Don't hash an already hashed password when other fields are updated
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10); // 10 = salt rounds
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Applied whenever a user is sent as JSON, so the password can never leak
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.passwordChangedAt;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
