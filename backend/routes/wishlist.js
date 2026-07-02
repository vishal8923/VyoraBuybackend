const express = require('express');
const Wishlist = require('../models/Wishlist');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/add', auth, async (req, res) => {
  try {
    const { productId, productTitle, productPrice, productImage, productLink, source } = req.body;

    if (!productId || !productTitle || !source) {
      return res.status(400).json({ success: false, message: 'Product details are required' });
    }

    const existing = await Wishlist.findOne({
      userId: req.user._id,
      productId
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Product already in wishlist' });
    }

    const item = await Wishlist.create({
      userId: req.user._id,
      productId,
      productTitle,
      productPrice: productPrice || '',
      productImage: productImage || '',
      productLink: productLink || '#',
      source
    });

    res.status(201).json({ success: true, item });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Product already in wishlist' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/list', auth, async (req, res) => {
  try {
    const items = await Wishlist.find({ userId: req.user._id }).sort({ addedAt: -1 });
    res.json({ success: true, items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.delete('/remove/:id', auth, async (req, res) => {
  try {
    const item = await Wishlist.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    res.json({ success: true, message: 'Removed from wishlist' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
