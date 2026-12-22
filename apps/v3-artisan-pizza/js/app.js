/* Forno Solare — Application Logic */

const MENU = [
  {
    id: 'margherita',
    name: 'Margherita',
    category: 'classic',
    price: 14,
    desc: 'San Marzano tomato, mozzarella di bufala, fresh basil, extra-virgin olive oil.',
    toppings: ['tomato', 'mozzarella', 'basil'],
    svg: null
  },
  {
    id: 'marinara',
    name: 'Marinara',
    category: ['classic', 'vegetarian'],
    price: 12,
    desc: 'Tomato, garlic, oregano, olive oil. No cheese — the original Neapolitan marinara.',
    toppings: ['tomato', 'garlic', 'oregano'],
    svg: null
  },
  {
    id: 'quattro-formaggi',
    name: 'Quattro Formaggi',
    category: 'white',
    price: 16,
    desc: 'Mozzarella, ricotta, gorgonzola, and aged parmesan on a garlic-oil base.',
    toppings: ['mozzarella', 'ricotta', 'gorgonzola', 'parmesan'],
    svg: null
  },
  {
    id: 'diavola',
    name: 'Diavola',
    category: 'spicy',
    price: 16,
    desc: 'Tomato, mozzarella, spicy salami, and Calabrian chili oil.',
    toppings: ['tomato', 'mozzarella', 'pepperoni', 'chili'],
    svg: null
  },
  {
    id: 'capricciosa',
    name: 'Capricciosa',
    category: 'classic',
    price: 17,
    desc: 'Tomato, mozzarella, prosciutto cotto, mushrooms, artichoke, and black olives.',
    toppings: ['tomato', 'mozzarella', 'ham', 'mushrooms', 'artichoke', 'olives'],
    svg: null
  },
  {
    id: 'prosciutto-funghi',
    name: 'Prosciutto e Funghi',
    category: 'classic',
    price: 17,
    desc: 'Tomato, mozzarella, prosciutto di Parma, and cremini mushrooms.',
    toppings: ['tomato', 'mozzarella', 'prosciutto', 'mushrooms'],
    svg: null
  },
  {
    id: 'ortolana',
    name: 'Ortolana',
    category: 'vegetarian',
    price: 15,
    desc: 'Tomato, mozzarella, zucchini, eggplant, and roasted peppers.',
    toppings: ['tomato', 'mozzarella', 'zucchini', 'eggplant', 'peppers'],
    svg: null
  },
  {
    id: 'salsiccia',
    name: 'Salsiccia e Friarielli',
    category: 'classic',
    price: 17,
    desc: 'Tomato, mozzarella, Neapolitan sausage, and broccoli rabe.',
    toppings: ['tomato', 'mozzarella', 'sausage', 'greens'],
    svg: null
  }
];

const TOPPING_PRICES = {
  mozzarella: 2, basil: 1, pepperoni: 3, prosciutto: 4, mushrooms: 2,
  ricotta: 3, nduja: 4, artichoke: 2, garlic: 1, oregano: 0.5,
  ham: 3, zucchini: 1.5, eggplant: 1.5, peppers: 1.5, sausage: 3, greens: 1,
  gorgonzola: 2, parmesan: 2
};

const SIZE_PRICES = { personal: 0, medium: 3, large: 6 };
const BASE_PRICES = { tomato: 0, white: 1, pesto: 2 };

let cart = [];
let activeCategory = 'all';
let customState = {
  size: 'personal',
  base: 'tomato',
  toppings: new Set(['mozzarella', 'basil'])
};

// DOM refs
const menuGrid = document.getElementById('menu-grid');
const pills = document.querySelectorAll('.pill');
const cartBtn = document.getElementById('cart-btn');
const cartOverlay = document.getElementById('cart-overlay');
const cartDrawer = document.getElementById('cart-drawer');
const closeCart = document.querySelector('.close-cart');
const cartItemsEl = document.getElementById('cart-items');
const cartCountEl = document.querySelector('.cart-count');
const cartSubtotalEl = document.getElementById('cart-subtotal');
const cartTaxEl = document.getElementById('cart-tax');
const cartGrandEl = document.getElementById('cart-grand');
const checkoutBtn = document.getElementById('checkout-btn');

const checkoutOverlay = document.getElementById('checkout-overlay');
const checkoutModal = document.getElementById('checkout-modal');
const closeCheckout = document.querySelector('.close-modal');
const payBtn = document.getElementById('pay-btn');
const payStatus = document.getElementById('pay-status');

const confirmOverlay = document.getElementById('confirm-overlay');
const confirmModal = document.getElementById('confirm-modal');
const closeConfirm = document.querySelector('#confirm-modal .close-modal');
const orderAgainBtn = document.getElementById('order-again');
const closeConfirmBtn = document.getElementById('close-confirm');

// Nav section switching
const navLinks = document.querySelectorAll('.nav-link');
const sections = { menu: document.getElementById('menu'), custom: document.getElementById('custom'), hero: document.getElementById('hero') };

// Init
function init() {
  buildPizzaSVGs();
  renderMenu();
  renderCart();

  pills.forEach(p => {
    p.addEventListener('click', () => {
      pills.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
      p.classList.add('active'); p.setAttribute('aria-selected', 'true');
      activeCategory = p.dataset.category;
      renderMenu();
    });
  });

  cartBtn.addEventListener('click', toggleCart);
  closeCart.addEventListener('click', toggleCart);
  cartOverlay.addEventListener('click', toggleCart);
  checkoutBtn.addEventListener('click', openCheckout);

  closeCheckout.addEventListener('click', closeCheckoutModal);
  checkoutOverlay.addEventListener('click', closeCheckoutModal);

  closeConfirm.addEventListener('click', closeConfirmModal);
  confirmOverlay.addEventListener('click', closeConfirmModal);
  orderAgainBtn.addEventListener('click', () => { closeConfirmModal(); toggleCart(); });
  closeConfirmBtn.addEventListener('click', closeConfirmModal);

  // Nav links scroll to section
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const sec = link.dataset.section;
      if (sections[sec]) sections[sec].scrollIntoView({ behavior: 'smooth' });
      if (sec === 'custom') initCustomizer();
    });
  });

  // Footer links
  document.querySelectorAll('.foot-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (link.id === 'foot-cart') { toggleCart(); return; }
      const sec = link.dataset.section;
      if (sections[sec]) sections[sec].scrollIntoView({ behavior: 'smooth' });
    });
  });

  initCustomizer();
}

// --- SVG generation (zero external images) ---

function buildPizzaSVGs() {
  MENU.forEach(item => { item.svg = generatePizzaSVG(item.toppings); });
}

function generatePizzaSVG(toppings) {
  const w = 300, h = 260, cx = 150, cy = 150, r = 105;
  const parts = [];
  // Crust
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e8b87a" stroke="#5d2e16" stroke-width="4"/>`);
  parts.push(`<path d="M${cx} ${cy-r} Q${cx+r*0.7} ${cy-r} ${cx+r} ${cy} Q${cx+r} ${cy+r*0.7} ${cx} ${cy+r} Q${cx-r*0.7} ${cy+r} ${cx-r} ${cy} Q${cx-r} ${cy-r*0.7} ${cx} ${cy-r} Z" fill="#c85a3a" stroke="#5d2e16" stroke-width="4"/>`);
  // Cheese
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${r-12}" fill="#fff9c4" opacity="0.95"/>`);
  // Sauce if tomato
  if (toppings.includes('tomato')) {
    parts.push(`<path d="M${cx} ${cy-r+18} Q${cx+r*0.55} ${cy-r+18} ${cx+r*0.85} ${cy} Q${cx+r*0.85} ${cy+r*0.85} ${cx} ${cy+r*0.95} Q${cx-r*0.85} ${cy+r*0.85} ${cx-r*0.85} ${cy} Q${cx-r*0.55} ${cy-r+18} ${cx} ${cy-r+18} Z" fill="#b71c1c" opacity="0.75"/>`);
  }
  // Topping placements (deterministic pseudo-random)
  const rng = seedRandom(12345);
  const place = (n, rMin, rMax) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = rMin + rng() * (rMax - rMin);
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
    }
    return pts;
  };

  if (toppings.includes('mozzarella')) {
    place(6, 28, 78).forEach(([x, y]) => {
      parts.push(`<ellipse cx="${x}" cy="${y}" rx="11" ry="8" fill="#ffffff" opacity="0.92" transform="rotate(${rng()*360},${x},${y})"/>`);
    });
  }
  if (toppings.includes('basil')) {
    place(4, 30, 80).forEach(([x, y]) => {
      parts.push(`<path d="M${x} ${y} Q${x-8} ${y+6} ${x-6} ${y+16} Q${x-2} ${y+22} ${x+4} ${y+18} Q${x+10} ${y+14} ${x+6} ${y+6} Q${x+2} ${y+2} ${x} ${y} Z" fill="#1b5e20"/>`);
    });
  }
  if (toppings.includes('pepperoni')) {
    place(5, 32, 82).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="9" fill="#b71c1c"/><circle cx="${x-2}" cy="${y-2}" r="2" fill="#7f0000" opacity="0.5"/>`);
    });
  }
  if (toppings.includes('prosciutto') || toppings.includes('ham')) {
    place(5, 30, 80).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="8" fill="#e57373" opacity="0.9"/>`);
    });
  }
  if (toppings.includes('mushrooms')) {
    place(5, 28, 80).forEach(([x, y]) => {
      parts.push(`<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="#6d4c41" opacity="0.9" transform="rotate(${rng()*360},${x},${y})"/>`);
    });
  }
  if (toppings.includes('artichoke')) {
    place(4, 30, 80).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="7" fill="#81c784" opacity="0.9"/>`);
    });
  }
  if (toppings.includes('olives')) {
    place(5, 30, 80).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="5" fill="#212121"/>`);
    });
  }
  if (toppings.includes('ricotta')) {
    place(5, 28, 78).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="7" fill="#ffffff" opacity="0.85"/>`);
    });
  }
  if (toppings.includes('gorgonzola')) {
    place(4, 30, 80).forEach(([x, y]) => {
      parts.push(`<path d="M${x-5} ${y-4} Q${x} ${y} ${x+5} ${y-4} Q${x+4} ${y+2} ${x} ${y+6} Q${x-4} ${y+2} ${x-5} ${y-4} Z" fill="#4db6ac" opacity="0.9"/>`);
    });
  }
  if (toppings.includes('parmesan')) {
    place(8, 25, 85).forEach(([x, y]) => {
      parts.push(`<rect x="${x-3}" y="${y-1.5}" width="6" height="3" fill="#fff176" opacity="0.9" transform="rotate(${rng()*360},${x},${y})"/>`);
    });
  }
  if (toppings.includes('chili')) {
    place(6, 30, 85).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="3.5" fill="#d32f2f"/>`);
    });
  }
  if (toppings.includes('garlic')) {
    place(6, 25, 80).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="2.5" fill="#ffffff" opacity="0.8"/>`);
    });
  }
  if (toppings.includes('oregano')) {
    place(12, 20, 85).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="1.5" fill="#4a3328" opacity="0.7"/>`);
    });
  }
  if (toppings.includes('zucchini') || toppings.includes('eggplant') || toppings.includes('peppers') || toppings.includes('sausage') || toppings.includes('greens') || toppings.includes('nduja')) {
    const color = toppings.includes('zucchini') ? '#81c784' : toppings.includes('eggplant') ? '#7e57c2' : toppings.includes('peppers') ? '#ff7043' : toppings.includes('sausage') ? '#8d6e63' : toppings.includes('greens') ? '#4caf50' : '#b71c1c';
    place(5, 30, 82).forEach(([x, y]) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="7" fill="${color}" opacity="0.92"/>`);
    });
  }
  // Char spots
  place(3, 40, 95).forEach(([x, y]) => {
    parts.push(`<circle cx="${x}" cy="${y}" r="4" fill="#3e2723" opacity="0.5"/>`);
  });

  return `<svg viewBox="0 0 ${w} ${h}" aria-label="Pizza illustration" role="img" style="display:block">${parts.join('')}</svg>`;
}

function seedRandom(s) {
  let x = Math.sin(s) * 10000;
  return () => { x = Math.sin(++x) * 10000; return x - Math.floor(x); };
}

// --- Menu rendering ---

function renderMenu() {
  menuGrid.innerHTML = '';
  const filtered = activeCategory === 'all'
    ? MENU
    : MENU.filter(m => {
      const cats = Array.isArray(m.category) ? m.category : [m.category];
      return cats.includes(activeCategory);
    });

  filtered.forEach(item => {
    const card = document.createElement('article');
    card.className = 'menu-card';
    card.innerHTML = `
      <div class="card-visual">${item.svg}</div>
      <div class="card-body">
        <h3>${escapeHtml(item.name)}</h3>
        <p class="desc">${escapeHtml(item.desc)}</p>
      </div>
      <div class="card-footer">
        <span class="price">$${item.price.toFixed(2)}</span>
        <button class="btn btn-outline btn-sm" data-id="${item.id}">Add</button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => addMenuItem(item));
    menuGrid.appendChild(card);
  });
}

function addMenuItem(item) {
  // Add base pizza with default size personal, tomato base, item's default toppings
  const toppings = [...item.toppings].map(t => ({ name: t, price: TOPPING_PRICES[t] || 0 }));
  addToCart({
    id: item.id,
    name: item.name,
    basePrice: item.price,
    size: 'personal',
    sizePrice: 0,
    base: 'tomato',
    basePrice: 0,
    toppings,
    qty: 1
  });
  toggleCart(true);
}

// --- Customizer ---

function initCustomizer() {
  const sizeOpts = document.querySelectorAll('.size-opt');
  const baseOpts = document.querySelectorAll('.base-opt');
  const toppingChips = document.querySelectorAll('.topping-chip');
  const addCustom = document.getElementById('add-custom-to-cart');

  sizeOpts.forEach(opt => {
    opt.addEventListener('click', () => {
      sizeOpts.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      customState.size = opt.dataset.size;
      updateCustomizer();
    });
  });
  baseOpts.forEach(opt => {
    opt.addEventListener('click', () => {
      baseOpts.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      customState.base = opt.dataset.base;
      updateCustomizer();
    });
  });
  toppingChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const t = chip.dataset.topping;
      if (customState.toppings.has(t)) customState.toppings.delete(t);
      else customState.toppings.add(t);
      chip.classList.toggle('active', customState.toppings.has(t));
      updateCustomizer();
    });
  });
  addCustom.addEventListener('click', () => {
    const toppings = Array.from(customState.toppings).map(t => ({ name: t, price: TOPPING_PRICES[t] || 0 }));
    addToCart({
      id: 'custom',
      name: 'Custom Neapolitan',
      basePrice: 14,
      size: customState.size,
      sizePrice: SIZE_PRICES[customState.size],
      base: customState.base,
      basePrice: BASE_PRICES[customState.base],
      toppings,
      qty: 1
    });
    toggleCart(true);
  });

  updateCustomizer();
}

function updateCustomizer() {
  const total = 14 + SIZE_PRICES[customState.size] + BASE_PRICES[customState.base] +
    Array.from(customState.toppings).reduce((sum, t) => sum + (TOPPING_PRICES[t] || 0), 0);
  document.getElementById('preview-price').textContent = `$${total.toFixed(2)}`;
  document.getElementById('preview-name').textContent = 'Custom Neapolitan';
  document.getElementById('preview-svg').innerHTML = generatePizzaSVG(
    ['tomato', 'mozzarella', 'basil', ...Array.from(customState.toppings)]
  );
}

// --- Cart ---

function addToCart(item) {
  const existing = cart.find(c => c.id === item.id && c.size === item.size && c.base === item.base &&
    JSON.stringify(Array.from(c.toppings).map(t => t.name).sort()) === JSON.stringify(Array.from(item.toppings).map(t => t.name).sort()));
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...item, qty: item.qty || 1 });
  }
  renderCart();
  updateCartCount();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart();
  updateCartCount();
}

function changeQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) removeFromCart(index);
  else renderCart();
}

function itemTotal(c) {
  return (c.basePrice + c.sizePrice + c.basePrice + c.toppings.reduce((s, t) => s + t.price, 0)) * c.qty;
}

function cartSubtotal() {
  return cart.reduce((s, c) => s + itemTotal(c), 0);
}

function renderCart() {
  cartItemsEl.innerHTML = '';
  if (cart.length === 0) {
    cartItemsEl.innerHTML = '<p class="empty-cart">Your cart is empty.</p>';
    checkoutBtn.disabled = true;
    cartSubtotalEl.textContent = '$0.00';
    cartTaxEl.textContent = '$0.00';
    cartGrandEl.textContent = '$0.00';
    return;
  }
  checkoutBtn.disabled = false;
  let sub = 0;
  cart.forEach((c, i) => {
    const total = itemTotal(c);
    sub += total;
    const mods = c.toppings.map(t => t.name).join(', ') || 'base';
    const thumb = generatePizzaSVG(['tomato', 'mozzarella', 'basil']);
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML = `
      <div class="cart-item-thumb">${thumb}</div>
      <div class="cart-item-info">
        <span class="cart-item-name">${escapeHtml(c.name)} (${c.size})</span>
        <span class="cart-item-mods">${escapeHtml(mods)}</span>
        <span class="cart-item-price">$${total.toFixed(2)}</span>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn" data-i="${i}" data-d="-1">−</button>
        <span class="qty-val">${c.qty}</span>
        <button class="qty-btn" data-i="${i}" data-d="1">+</button>
        <button class="remove-item" data-i="${i}">Remove</button>
      </div>
    `;
    cartItemsEl.appendChild(el);
  });
  cartItemsEl.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => changeQty(parseInt(btn.dataset.i), parseInt(btn.dataset.d)));
  });
  cartItemsEl.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(parseInt(btn.dataset.i)));
  });

  const tax = sub * 0.08;
  const grand = sub + tax;
  cartSubtotalEl.textContent = `$${sub.toFixed(2)}`;
  cartTaxEl.textContent = `$${tax.toFixed(2)}`;
  cartGrandEl.textContent = `$${grand.toFixed(2)}`;
}

function updateCartCount() {
  const count = cart.reduce((s, c) => s + c.qty, 0);
  cartCountEl.textContent = count;
  cartCountEl.style.display = count > 0 ? 'flex' : 'none';
}

function toggleCart(force) {
  const show = force !== undefined ? force : !cartDrawer.classList.contains('visible');
  if (show) {
    cartDrawer.classList.add('visible');
    cartOverlay.classList.add('visible');
    cartBtn.setAttribute('aria-expanded', 'true');
  } else {
    cartDrawer.classList.remove('visible');
    cartOverlay.classList.remove('visible');
    cartBtn.setAttribute('aria-expanded', 'false');
  }
}

// --- Checkout ---

function openCheckout() {
  renderCheckoutItems();
  toggleCart(false);
  checkoutOverlay.classList.add('visible');
  checkoutModal.classList.add('visible');
  document.getElementById('stripe-card').style.display = 'flex';
  document.getElementById('ucp-card').style.display = 'none';
  payStatus.textContent = '';
  payBtn.disabled = false;
  payBtn.textContent = 'Pay Now';

  document.querySelectorAll('.method').forEach(m => {
    m.addEventListener('click', () => {
      document.querySelectorAll('.method').forEach(x => { x.classList.remove('selected'); x.querySelector('input').checked = false; });
      m.classList.add('selected'); m.querySelector('input').checked = true;
      const method = m.dataset.method;
      document.getElementById('stripe-card').style.display = method === 'stripe' ? 'flex' : 'none';
      document.getElementById('ucp-card').style.display = method === 'ucp' ? 'flex' : 'none';
    });
  });
}

function closeCheckoutModal() {
  checkoutOverlay.classList.remove('visible');
  checkoutModal.classList.remove('visible');
}

function renderCheckoutItems() {
  const container = document.getElementById('checkout-items');
  container.innerHTML = '';
  let sub = 0;
  cart.forEach(c => {
    const total = itemTotal(c);
    sub += total;
    const el = document.createElement('div');
    el.className = 'checkout-item';
    el.innerHTML = `
      <span class="checkout-item-name">${escapeHtml(c.name)} ×${c.qty}</span>
      <span class="checkout-item-line">$${total.toFixed(2)}</span>
    `;
    container.appendChild(el);
  });
  const tax = sub * 0.08;
  const grand = sub + tax;
  document.getElementById('co-subtotal').textContent = `$${sub.toFixed(2)}`;
  document.getElementById('co-tax').textContent = `$${tax.toFixed(2)}`;
  document.getElementById('co-total').textContent = `$${grand.toFixed(2)}`;
}

payBtn.addEventListener('click', () => {
  const method = document.querySelector('.method input:checked').value;
  payBtn.disabled = true;
  payBtn.textContent = 'Processing…';
  payStatus.textContent = '';

  // Validate inputs lightly
  const inputs = method === 'stripe'
    ? [document.getElementById('card-number'), document.getElementById('card-expiry'), document.getElementById('card-cvc'), document.getElementById('card-name')]
    : [document.getElementById('ucp-number'), document.getElementById('ucp-expiry'), document.getElementById('ucp-cvc'), document.getElementById('ucp-phone')];
  const empty = inputs.some(i => !i.value.trim());
  if (empty) {
    payStatus.textContent = 'Please complete all payment fields.';
    payStatus.style.color = '#b71c1c';
    payBtn.disabled = false;
    payBtn.textContent = 'Pay Now';
    return;
  }

  setTimeout(() => {
    const sub = cartSubtotal();
    const tax = sub * 0.08;
    const grand = sub + tax;
    const order = {
      id: 'FS-' + Math.random().toString(36).toUpperCase().slice(2, 8),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: [...cart],
      subtotal: sub, tax, total: grand,
      method: method === 'stripe' ? 'Stripe Card' : 'UCP (UnionPay)'
    };
    showConfirmation(order);
    closeCheckoutModal();
  }, 1400);
});

// --- Confirmation ---

function showConfirmation(order) {
  document.getElementById('receipt-order-id').textContent = '#' + order.id;
  document.getElementById('receipt-order-time').textContent = order.time;
  document.getElementById('receipt-payment').textContent = order.method;
  document.getElementById('receipt-subtotal').textContent = `$${order.subtotal.toFixed(2)}`;
  document.getElementById('receipt-tax').textContent = `$${order.tax.toFixed(2)}`;
  document.getElementById('receipt-total').textContent = `$${order.total.toFixed(2)}`;

  const itemsEl = document.getElementById('receipt-items');
  itemsEl.innerHTML = '';
  order.items.forEach(c => {
    const el = document.createElement('div');
    el.className = 'receipt-item';
    el.innerHTML = `
      <span class="receipt-item-name">${escapeHtml(c.name)} ×${c.qty}</span>
      <span class="receipt-item-line">$${itemTotal(c).toFixed(2)}</span>
    `;
    itemsEl.appendChild(el);
  });

  // Reset tracker
  document.querySelectorAll('.step').forEach(s => { s.classList.remove('active', 'completed'); });
  document.getElementById('step-received').classList.add('active');

  confirmOverlay.classList.add('visible');
  confirmModal.classList.add('visible');

  // Clear cart after confirmation
  cart = [];
  renderCart();
  updateCartCount();

  startTracker();
}

function closeConfirmModal() {
  confirmOverlay.classList.remove('visible');
  confirmModal.classList.remove('visible');
}

function startTracker() {
  const steps = [
    { id: 'step-received', delay: 0 },
    { id: 'step-preparing', delay: 900 },
    { id: 'step-baking', delay: 2200 },
    { id: 'step-out', delay: 3800 },
    { id: 'step-delivered', delay: 5200 }
  ];
  steps.forEach(({ id, delay }) => {
    setTimeout(() => {
      document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
      const el = document.getElementById(id);
      el.classList.add('active');
      // mark previous completed
      document.querySelectorAll('.step').forEach(s => {
        if (s !== el && !s.classList.contains('completed')) s.classList.add('completed');
      });
      const timeEl = document.getElementById(id.replace('step-', 'time-'));
      if (timeEl) timeEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }, delay);
  });
}

// --- Utils ---

function escapeHtml(t) {
  const d = document.createElement('div');
  d.textContent = t;
  return d.innerHTML;
}

document.addEventListener('DOMContentLoaded', init);
