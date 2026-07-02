const express = require('express');
const axios = require('axios');
const Cache = require('../models/Cache');

const router = express.Router();

function parsePrice(priceStr) {
  if (!priceStr) return '';
  const match = priceStr.replace(/,/g, '').match(/\d+\.?\d*/);
  return match ? `$${parseFloat(match[0]).toFixed(2)}` : priceStr;
}

function getStoreName(source) {
  if (!source) return 'Store';
  const s = source.toLowerCase();
  if (s.includes('amazon')) return 'Amazon';
  if (s.includes('walmart')) return 'Walmart';
  if (s.includes('flipkart')) return 'Flipkart';
  if (s.includes('best buy') || s.includes('bestbuy')) return 'Best Buy';
  if (s.includes('target')) return 'Target';
  if (s.includes('ebay')) return 'eBay';
  if (s.includes('costco')) return 'Costco';
  if (s.includes('walmart')) return 'Walmart';
  return source;
}

async function fetchGoogleShopping(query) {
  try {
    const response = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'google_shopping',
        api_key: process.env.SERPAPI_KEY,
        q: query,
        gl: 'us',
        hl: 'en',
        google_domain: 'google.com'
      },
      timeout: 15000
    });

    const results = [];
    const items = response.data.shopping_results || [];

    for (const item of items.slice(0, 20)) {
      const storeName = getStoreName(item.source);
      let image = item.thumbnail || '';
      if (image && !image.startsWith('http')) {
        image = '';
      }

      results.push({
        productId: `gs_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: item.title || '',
        price: item.price || parsePrice(item.extracted_price) || '',
        image: image,
        link: item.product_link || `https://www.google.com/search?q=${encodeURIComponent(item.title)}`,
        rating: item.rating ? item.rating.toString() : '',
        reviews: item.reviews ? item.reviews.toString() : '',
        source: storeName
      });
    }

    return results;
  } catch (error) {
    return [];
  }
}

async function fetchFlipkart(query) {
  try {
    const flipkartUrl = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;

    const response = await axios.post(
      'https://api.scrapegraphai.com/v1/scrape',
      {
        url: flipkartUrl,
        prompt: 'Extract a list of products from this page. Extract: title, price, image_url, product_link, rating.',
        dynamic: false
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SCRAPEGRAPH_API_KEY}`
        },
        timeout: 30000
      }
    );

    const results = [];
    const data = response.data;

    let products = [];

    if (data && data.products) {
      products = data.products;
    } else if (data && data.result) {
      const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
      if (parsed && parsed.products) {
        products = parsed.products;
      }
    }

    for (const item of products.slice(0, 10)) {
      results.push({
        productId: `fk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: item.title || '',
        price: item.price || '',
        image: item.image_url || '',
        link: item.product_link ? `https://www.flipkart.com${item.product_link}` : '#',
        rating: item.rating ? item.rating.toString() : '',
        reviews: '',
        source: 'Flipkart'
      });
    }

    return results;
  } catch (error) {
    return [];
  }
}

router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Search query is required' });
    }

    const trimmedQuery = query.trim();

    const cachedShopping = await Cache.getCached(trimmedQuery, 'GoogleShopping');
    const cachedFlipkart = await Cache.getCached(trimmedQuery, 'Flipkart');

    let allResults = [];

    if (cachedShopping && cachedShopping.results.length > 0) {
      allResults = allResults.concat(cachedShopping.results);
    } else {
      const shoppingResults = await fetchGoogleShopping(trimmedQuery);
      if (shoppingResults.length > 0) {
        await Cache.setCache(trimmedQuery, 'GoogleShopping', shoppingResults);
        allResults = allResults.concat(shoppingResults);
      }
    }

    if (cachedFlipkart && cachedFlipkart.results.length > 0) {
      allResults = allResults.concat(cachedFlipkart.results);
    } else {
      try {
        const flipkartResults = await fetchFlipkart(trimmedQuery);
        if (flipkartResults.length > 0) {
          await Cache.setCache(trimmedQuery, 'Flipkart', flipkartResults);
          allResults = allResults.concat(flipkartResults);
        }
      } catch (e) {
      }
    }

    return res.status(200).json({
      success: true,
      results: allResults,
      message: allResults.length > 0 ? `Found ${allResults.length} products` : 'No products found'
    });
  } catch (error) {
    return res.status(200).json({
      success: true,
      results: [],
      message: 'No products found'
    });
  }
});

module.exports = router;
