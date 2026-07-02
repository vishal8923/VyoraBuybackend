const mongoose = require('mongoose');

const cacheSchema = new mongoose.Schema({
  query: {
    type: String,
    required: true,
    index: true
  },
  source: {
    type: String,
    required: true,
    enum: ['Amazon', 'Walmart', 'Flipkart']
  },
  results: {
    type: [mongoose.Schema.Types.Mixed],
    default: []
  },
  fetchedAt: {
    type: Date,
    default: Date.now
  }
});

cacheSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 86400 });

cacheSchema.statics.getCached = async function (query, source) {
  const cacheKey = query.toLowerCase().trim();
  return this.findOne({ query: cacheKey, source });
};

cacheSchema.statics.setCache = async function (query, source, results) {
  const cacheKey = query.toLowerCase().trim();
  return this.findOneAndUpdate(
    { query: cacheKey, source },
    { query: cacheKey, source, results, fetchedAt: new Date() },
    { upsert: true, new: true }
  );
};

module.exports = mongoose.model('Cache', cacheSchema);
