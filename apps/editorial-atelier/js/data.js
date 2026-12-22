// Product catalog, variants, wishlist, cart state
window.AtelierData = (() => {
  const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  const products = [
    {
      id: 'p1',
      name: 'The Overcoat',
      category: 'outerwear',
      garment: 'overcoat',
      desc: 'Double-breasted wool overcoat with wide notched lapels, drape silhouette, and tonal topstitching. Fully lined in cupro.',
      price: 480,
      fabric: '100% virgin wool, cupro lining',
      colorways: ['Obsidian', 'Terracotta', 'Forest', 'Gold'],
      stock: { XS: 3, S: 2, M: 4, L: 1, XL: 2, XXL: 0 }
    },
    {
      id: 'p2',
      name: 'Heavyweight Tee',
      category: 'essentials',
      garment: 'tee',
      desc: '220gsm ring-spun cotton heavyweight tee with boxy fit, ribbed neck, and chest patch pocket.',
      price: 85,
      fabric: '220gsm ring-spun cotton',
      colorways: ['Gallery Ivory', 'Obsidian', 'Terracotta', 'Taupe'],
      stock: { XS: 8, S: 12, M: 15, L: 10, XL: 6, XXL: 4 }
    },
    {
      id: 'p3',
      name: 'Selvedge Trousers',
      category: 'tailoring',
      garment: 'trousers',
      desc: 'Japanese selvedge cotton twill trousers with double forward pleats, waist adjuster tabs, and raw hem.',
      price: 260,
      fabric: '13oz Japanese selvedge cotton twill',
      colorways: ['Obsidian', 'Stone', 'Forest', 'Terracotta'],
      stock: { XS: 2, S: 3, M: 5, L: 4, XL: 2, XXL: 1 }
    },
    {
      id: 'p4',
      name: 'Workwear Jacket',
      category: 'outerwear',
      garment: 'jacket',
      desc: 'Chore coat in waxed cotton with selvedge stripe sleeve detailing, brass snap closures, and chest flap pockets.',
      price: 320,
      fabric: '8oz waxed cotton, corduroy collar',
      colorways: ['Obsidian / Gold', 'Terracotta', 'Forest / Gold', 'Taupe / Terracotta'],
      stock: { XS: 1, S: 2, M: 3, L: 2, XL: 1, XXL: 0 }
    },
    {
      id: 'p5',
      name: 'Merino Knit',
      category: 'knitwear',
      garment: 'knit',
      desc: '12-gauge merino wool knit with ribbed neck, cuffs, and hem. Regular fit, hand-linked seams.',
      price: 195,
      fabric: '100% extrafine merino wool',
      colorways: ['Ivory', 'Obsidian', 'Taupe', 'Terracotta'],
      stock: { XS: 4, S: 6, M: 8, L: 5, XL: 3, XXL: 2 }
    },
    {
      id: 'p6',
      name: 'Canvas Tote',
      category: 'accessories',
      garment: 'tote',
      desc: 'Heavyweight waxed canvas tote with leather handles, brass rivets, and internal slip pocket.',
      price: 110,
      fabric: '16oz waxed canvas, vegetable-tanned leather',
      colorways: ['Stone', 'Obsidian / Gold', 'Terracotta', 'Forest / Gold'],
      stock: { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 } // one-size
    },
    {
      id: 'p7',
      name: 'Chelsea Boots',
      category: 'accessories',
      garment: 'boots',
      desc: 'Goodyear-welted Chelsea boots in full-grain leather with elastic side panels and stacked leather heel.',
      price: 420,
      fabric: 'Full-grain leather, leather sole',
      colorways: ['Obsidian', 'Taupe', 'Terracotta', 'Forest'],
      stock: { XS: 0, S: 2, M: 4, L: 3, XL: 2, XXL: 1 }
    },
    {
      id: 'p8',
      name: 'Trench Coat',
      category: 'outerwear',
      garment: 'trench',
      desc: 'Classic trench in gabardine with storm flap, waist belt, epaulets, and D-ring details. Fully lined.',
      price: 540,
      fabric: '100% cotton gabardine, cupro lining',
      colorways: ['Stone', 'Obsidian / Terracotta', 'Terracotta', 'Forest / Gold'],
      stock: { XS: 1, S: 2, M: 3, L: 2, XL: 1, XXL: 0 }
    }
  ];

  // Wishlist state (persisted)
  const wishlist = new Set(JSON.parse(localStorage.getItem('atelier-wishlist') || '[]'));
  function saveWishlist() { localStorage.setItem('atelier-wishlist', JSON.stringify([...wishlist])); }
  function isWishlisted(id) { return wishlist.has(id); }
  function toggleWishlist(id) {
    if (wishlist.has(id)) wishlist.delete(id);
    else wishlist.add(id);
    saveWishlist();
    return wishlist.has(id);
  }

  // Cart state (persisted)
  const cart = JSON.parse(localStorage.getItem('atelier-cart') || '[]');
  function saveCart() { localStorage.setItem('atelier-cart', JSON.stringify(cart)); }

  function getProduct(id) { return products.find(p => p.id === id); }
  function getAll() { return products; }
  function getByCategory(cat) { return cat === 'all' ? products : products.filter(p => p.category === cat); }

  function addToCart(item) {
    cart.push(item);
    saveCart();
  }
  function getCart() { return [...cart]; }
  function clearCart() { cart.length = 0; saveCart(); }

  return {
    SIZES, products, getProduct, getAll, getByCategory,
    wishlist, isWishlisted, toggleWishlist, saveWishlist,
    cart, addToCart, getCart, clearCart, saveCart
  };
})();