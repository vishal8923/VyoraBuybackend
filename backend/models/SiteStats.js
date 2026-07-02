const mongoose = require('mongoose');

const siteStatsSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: 'site_stats_singleton'
  },
  totalVisitors: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

siteStatsSchema.statics.incrementVisitors = async function () {
  return this.findOneAndUpdate(
    { _id: 'site_stats_singleton' },
    { $inc: { totalVisitors: 1 } },
    { upsert: true, new: true }
  );
};

siteStatsSchema.statics.getStats = async function () {
  let stats = await this.findById('site_stats_singleton');
  if (!stats) {
    stats = await this.create({ _id: 'site_stats_singleton', totalVisitors: 0 });
  }
  return stats;
};

module.exports = mongoose.model('SiteStats', siteStatsSchema);
