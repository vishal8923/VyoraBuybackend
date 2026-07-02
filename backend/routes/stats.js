const express = require('express');
const SiteStats = require('../models/SiteStats');

const router = express.Router();

router.get('/visitors', async (req, res) => {
  try {
    const stats = await SiteStats.getStats();
    res.json({ success: true, totalVisitors: stats.totalVisitors });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.post('/increment', async (req, res) => {
  try {
    const stats = await SiteStats.incrementVisitors();
    res.json({ success: true, totalVisitors: stats.totalVisitors });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
