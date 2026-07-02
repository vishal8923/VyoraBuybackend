const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  productId: {
    type: String,
    required: true
  },
  productTitle: {
    type: String,
    required: true
  },
  productPrice: {
    type: String,
    default: ''
  },
  productImage: {
    type: String,
    default: ''
  },
  productLink: {
    type: String,
    default: '#'
  },
  source: {
    type: String,
    enum: ['Amazon', 'Walmart', 'Flipkart'],
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
});

wishlistSchema.index({ userId: 1, productId: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
