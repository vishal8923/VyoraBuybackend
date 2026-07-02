const express = require('express');
const axios = require('axios');
const Cache = require('../models/Cache');

const router = express.Router();

async function fetchAmazon(query) {
  try {
    const response = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'amazon',
        api_key: process.env.SERPAPI_KEY,
        q: query,
        amazon_domain: 'amazon.com'
      },
      timeout: 15000
    });

    const results = [];
    const items = response.data.organic_results || [];

    for (const item of items.slice(0, 10)) {
      results.push({
        productId: `amz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: item.title || '',
        price: item.price || item.extracted_price || '',
        image: item.thumbnail || item.image || '',
        link: item.link || item.product_link || '#',
        rating: item.rating || '',
        reviews: item.reviews || '',
        source: 'Amazon'
      });
    }

    return results;
  } catch (error) {
    return [];
  }
}

async function fetchWalmart(query) {
  try {
    const response = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'walmart',
        api_key: process.env.SERPAPI_KEY,
        q: query,
        api: 'beta'
      },
      timeout: 15000
    });

    const results = [];
    const items = response.data.organic_results || [];

    for (const item of items.slice(0, 10)) {
      results.push({
        productId: `wmt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: item.title || '',
        price: item.price || item.extracted_price || '',
        image: item.thumbnail || item.image || '',
        link: item.link || item.product_page || '#',
        rating: item.rating || '',
        reviews: item.reviews || '',
        source: 'Walmart'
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

    if (data && data.products) {
      for (const item of data.products.slice(0, 10)) {
        results.push({
          productId: `fk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          title: item.title || '',
          price: item.price || '',
          image: item.image_url || '',
          link: item.product_link ? `https://www.flipkart.com${item.product_link}` : '#',
          rating: item.rating || '',
          reviews: '',
          source: 'Flipkart'
        });
      }
    } else if (data && data.result) {
      const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
      if (parsed.products) {
        for (const item of parsed.products.slice(0, 10)) {
          results.push({
            productId: `fk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            title: item.title || '',
            price: item.price || '',
            image: item.image_url || '',
            link: item.product_link ? `https://www.flipkart.com${item.product_link}` : '#',
            rating: item.rating || '',
            reviews: '',
            source: 'Flipkart'
          });
        }
      }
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

    const cachedAmazon = await Cache.getCached(trimmedQuery, 'Amazon');
    const cachedWalmart = await Cache.getCached(trimmedQuery, 'Walmart');
    const cachedFlipkart = await Cache.getCached(trimmedQuery, 'Flipkart');

    let allResults = [];

    if (cachedAmazon && cachedAmazon.results.length > 0) {
      allResults = allResults.concat(cachedAmazon.results);
    } else {
      const amazonResults = await fetchAmazon(trimmedQuery);
      if (amazonResults.length > 0) {
        await Cache.setCache(trimmedQuery, 'Amazon', amazonResults);
        allResults = allResults.concat(amazonResults);
      }
    }

    if (cachedWalmart && cachedWalmart.results.length > 0) {
      allResults = allResults.concat(cachedWalmart.results);
    } else {
      const walmartResults = await fetchWalmart(trimmedQuery);
      if (walmartResults.length > 0) {
        await Cache.setCache(trimmedQuery, 'Walmart', walmartResults);
        allResults = allResults.concat(walmartResults);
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
        // Silently ignore Flipkart failures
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
