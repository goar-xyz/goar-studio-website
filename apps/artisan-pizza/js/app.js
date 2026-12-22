// Artisan Pizza Co. — Interactive SVG pizza customizer
(function () {
  'use strict';

  // ---- Data ----
  const crusts = [
    { id: 'classic', label: 'Classic', price: 0, color: '#d4a373', stroke: '#8d6e63' },
    { id: 'thin', label: 'Thin Crispy', price: 1, color: '#bcaaa4', stroke: '#8d6e63' },
    { id: 'pan', label: 'Deep Pan', price: 2, color: '#a67c52', stroke: '#7a5a3c' },
    { id: 'stuffed', label: 'Cheese-Stuffed', price: 3, color: '#8d6e63', stroke: '#5d4037' }
  ];

  const sauces = [
    { id: 'tomato', label: 'Tomato', price: 0, color: '#e57373', opacity: 0.85 },
    { id: 'bbq', label: 'BBQ', price: 1, color: '#bf360c', opacity: 0.9 },
    { id: 'pesto', label: 'Pesto', price: 1, color: '#689f38', opacity: 0.9 },
    { id: 'white', label: 'Garlic White', price: 1, color: '#fff9c4', opacity: 0.8 }
  ];

  const cheeses = [
    { id: 'mozzarella', label: 'Mozzarella', price: 0, color: '#fff59d' },
    { id: 'cheddar', label: 'Sharp Cheddar', price: 1, color: '#ffb300' },
    { id: 'gouda', label: 'Smoked Gouda', price: 2, color: '#ffcc80' },
    { id: 'vegan', label: 'Vegan Mozz', price: 2, color: '#e0e0e0' }
  ];

  const toppings = [
    { id: 'pepperoni', label: 'Pepperoni', price: 1.5, color: '#e53935', count: 8 },
    { id: 'mushroom', label: 'Mushroom', price: 1, color: '#795548', count: 10 },
    { id: 'olive', label: 'Black Olive', price: 1, color: '#263238', count: 10 },
    { id: 'pepper', label: 'Bell Pepper', price: 1, color: '#4caf50', count: 8 },
    { id: 'onion', label: 'Red Onion', price: 1, color: '#f48fb1', count: 8 },
    { id: 'basil', label: 'Fresh Basil', price: 1, color: '#388e3c', count: 10 },
    { id: 'prosciutto', label: 'Prosciutto', price: 2.5, color: '#ffab91', count: 6 },
    { id: 'artichoke', label: 'Artichoke', price: 2, color: '#b0bec5', count: 6 }
  ];

  const basePrice = 14;

  // ---- State ----
  const state = {
    crust: crusts[0],
    sauce: sauces[0],
    cheese: cheeses[0],
    toppings: new Set(),
    cart: []
  };

  // ---- DOM refs ----
  const svgCrust = document.getElementById('crust');
  const svgCheese = document.getElementById('cheese');
  const svgSauce = document.getElementById('sauce');
  const svgToppings = document.getElementById('toppings');
  const priceEl = document.getElementById('pizza-price');
  const cartEl = document.getElementById('order-cart');
  const totalEl = document.getElementById('order-total');
  const checkoutBtn = document.getElementById('checkout-btn');

  // ---- Render helpers ----
  function setOptionActive(container, activeId) {
    container.querySelectorAll('.option-btn').forEach(btn => {
      if (btn.dataset.id === activeId) btn.classList.add('active');
      else btn.classList.remove('active');
    });
  }

  function buildOptionRow(containerId, items, valueKey, onSelect, activeId) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.id = item.id;
      btn.textContent = item.label + (item.price > 0 ? ` +$${item.price.toFixed(2)}` : '');
      if (item.id === activeId) btn.classList.add('active');
      btn.addEventListener('click', () => onSelect(item));
      container.appendChild(btn);
    });
  }

  function renderPizza() {
    // Crust
    svgCrust.setAttribute('fill', state.crust.color);
    svgCrust.setAttribute('stroke', state.crust.stroke);
    // Cheese
    svgCheese.setAttribute('fill', state.cheese.color);
    // Sauce
    svgSauce.setAttribute('fill', state.sauce.color);
    svgSauce.setAttribute('opacity', state.sauce.opacity);
    // Toppings
    svgToppings.innerHTML = '';
    state.toppings.forEach(tid => {
      const t = toppings.find(x => x.id === tid);
      if (!t) return;
      for (let i = 0; i < t.count; i++) {
        const angle = (i / t.count) * Math.PI * 2 + (tid.length * 0.3);
        const radius = 30 + Math.sin(i) * 22;
        const cx = 100 + Math.cos(angle) * radius;
        const cy = 100 + Math.sin(angle) * radius;
        const r = 3.5 + Math.random() * 2;
        const circ = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circ.setAttribute('cx', cx.toFixed(1));
        circ.setAttribute('cy', cy.toFixed(1));
        circ.setAttribute('r', r.toFixed(2));
        circ.setAttribute('fill', t.color);
        circ.setAttribute('opacity', '0.92');
        svgToppings.appendChild(circ);
      }
    });
    updatePrice();
  }

  function updatePrice() {
    let total = basePrice + state.crust.price + state.sauce.price + state.cheese.price;
    state.toppings.forEach(tid => {
      const t = toppings.find(x => x.id === tid);
      if (t) total += t.price;
    });
    priceEl.textContent = '$' + total.toFixed(2);
  }

  function renderCart() {
    cartEl.innerHTML = '';
    let grand = 0;
    if (state.cart.length === 0) {
      cartEl.innerHTML = '<p class="empty-cart">Your cart is empty. Build a pie to get started.</p>';
    } else {
      state.cart.forEach((item, idx) => {
        grand += item.price;
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
          <span class="cart-item-name">${item.name}</span>
          <span class="cart-item-price">$${item.price.toFixed(2)}</span>
        `;
        cartEl.appendChild(div);
      });
    }
    totalEl.textContent = '$' + grand.toFixed(2);
    checkoutBtn.disabled = state.cart.length === 0;
    checkoutBtn.style.opacity = state.cart.length === 0 ? '0.5' : '1';
  }

  // ---- Build UI ----
  function initBuild() {
    buildOptionRow('crust-options', crusts, 'crust', (item) => { state.crust = item; setOptionActive(document.getElementById('crust-options'), item.id); renderPizza(); }, state.crust.id);
    buildOptionRow('sauce-options', sauces, 'sauce', (item) => { state.sauce = item; setOptionActive(document.getElementById('sauce-options'), item.id); renderPizza(); }, state.sauce.id);
    buildOptionRow('cheese-options', cheeses, 'cheese', (item) => { state.cheese = item; setOptionActive(document.getElementById('cheese-options'), item.id); renderPizza(); }, state.cheese.id);

    const topContainer = document.getElementById('topping-options');
    topContainer.innerHTML = '';
    toppings.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.id = t.id;
      btn.textContent = t.label + ` +$${t.price.toFixed(2)}`;
      btn.addEventListener('click', () => {
        if (state.toppings.has(t.id)) state.toppings.delete(t.id);
        else state.toppings.add(t.id);
        btn.classList.toggle('active', state.toppings.has(t.id));
        renderPizza();
      });
      topContainer.appendChild(btn);
    });
  }

  // ---- Menu ----
  const menuItems = [
    { name: 'Margherita Classica', desc: 'San Marzano tomato, fresh mozzarella, basil, EVOO', price: 14 },
    { name: 'Pepperoni Fire', desc: 'Tomato, mozzarella, spicy pepperoni, chili oil', price: 16 },
    { name: 'Funghi Truffle', desc: 'White sauce, mozzarella, wild mushrooms, truffle oil', price: 17 },
    { name: 'Prosciutto e Rucola', desc: 'Tomato, mozzarella, prosciutto, arugula, parmesan', price: 18 },
    { name: 'BBQ Chicken', desc: 'BBQ sauce, mozzarella, grilled chicken, red onion, cilantro', price: 17 },
    { name: 'Verdure Deluxe', desc: 'Pesto, mozzarella, artichoke, olives, peppers, onions', price: 16 }
  ];

  function renderMenu() {
    const grid = document.getElementById('menu-grid');
    grid.innerHTML = '';
    menuItems.forEach(m => {
      const card = document.createElement('div');
      card.className = 'menu-card';
      card.innerHTML = `
        <h3>${m.name}</h3>
        <p>${m.desc}</p>
        <div class="price">$${m.price.toFixed(2)}</div>
        <button class="btn btn-primary" style="width:100%;margin-top:10px;" data-price="${m.price}" data-name="${m.name}">Add to Order</button>
      `;
      grid.appendChild(card);
    });
    grid.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.cart.push({ name: btn.dataset.name, price: parseFloat(btn.dataset.price) });
        renderCart();
      });
    });
  }

  // ---- Add custom pizza to cart ----
  document.getElementById('add-to-cart').addEventListener('click', () => {
    const toppingsList = Array.from(state.toppings).map(tid => toppings.find(x => x.id === tid).label).join(', ') || 'cheese only';
    const name = `Custom: ${state.crust.label} crust, ${state.sauce.label}, ${state.cheese.label} (${toppingsList})`;
    let total = basePrice + state.crust.price + state.sauce.price + state.cheese.price;
    state.toppings.forEach(tid => { total += toppings.find(x => x.id === tid).price; });
    state.cart.push({ name, price: total });
    renderCart();
  });

  // ---- Checkout ----
  checkoutBtn.addEventListener('click', () => {
    if (state.cart.length === 0) return;
    const summary = state.cart.map(i => `- ${i.name}: $${i.price.toFixed(2)}`).join('\n');
    const grand = state.cart.reduce((s, i) => s + i.price, 0);
    alert(`Order Summary:\n${summary}\n\nTotal: $${grand.toFixed(2)}\n\nThank you for ordering from Artisan Pizza Co.!`);
    state.cart = [];
    renderCart();
  });

  // ---- Mobile nav ----
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open);
  });

  // ---- Boot ----
  function init() {
    initBuild();
    renderPizza();
    renderMenu();
    renderCart();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();