const express = require('express');
const User = require('../models/User');
const { auth, ownerOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/users', auth, ownerOnly, async (req, res) => {
  try {
    const users = await User.find({}, '-passwordHash').sort({ createdAt: -1 });

    const formattedUsers = users.map(u => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.email.toLowerCase() === process.env.OWNER_EMAIL.toLowerCase() ? 'owner' : u.role,
      avatarUrl: u.avatarUrl,
      createdAt: u.createdAt
    }));

    res.json({ success: true, users: formattedUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
