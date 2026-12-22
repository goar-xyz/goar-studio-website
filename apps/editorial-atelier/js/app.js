// Main App — Editorial Atelier
(function () {
  'use strict';

  const Data = window.AtelierData;
  const Visuals = window.GarmentVisuals;
  const Checkout = window.AtelierCheckout;

  // DOM refs
  const productGrid = document.getElementById('product-grid');
  const qvModal = document.getElementById('quickview-modal');
  const qvBackdrop = document.getElementById('qv-backdrop');
  const qvClose = document.getElementById('qv-close');
  const qvGarment = document.getElementById('qv-garment');
  const qvColorways = document.getElementById('qv-colorways');
  const qvName = document.getElementById('qv-name');
  const qvCategory = document.getElementById('qv-category');
  const qvDesc = document.getElementById('qv-desc');
  const qvPrice = document.getElementById('qv-price');
  const qvSizes = document.getElementById('qv-sizes');
  const qvStock = document.getElementById('qv-stock');
  const qvFabric = document.getElementById('qv-fabric');
  const qvAdd = document.getElementById('qv-add');

  const bagDrawer = document.getElementById('bag-drawer');
  const bagBackdrop = document.getElementById('bag-backdrop');
  const bagClose = document.getElementById('bag-close');
  const bagContinue = document.getElementById('bag-continue');
  const bagCheckout = document.getElementById('bag-checkout');

  const btnBag = document.getElementById('btn-bag');
  const touchBag = document.getElementById('touch-bag');
  const btnWish = document.getElementById('btn-wishlist');
  const touchWish = document.getElementById('touch-wish');
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  // State
  let currentProduct = null;
  let currentColorwayIdx = 0;
  let currentSize = 'M';

  // ---- Init ----
  function init() {
    Checkout.initUCP();
    renderProducts('all');
    setupPills();
    setupBag();
    setupWishlistUI();
    setupNav();
    Checkout.updateBagBadge();
    renderBag();
  }

  // ---- Products ----
  function renderProducts(category) {
    const items = category === 'all' ? Data.getAll() : Data.getByCategory(category);
    productGrid.innerHTML = '';
    items.forEach(p => {
      const card = document.createElement('article');
      card.className = 'product-card';
      const palettes = Visuals.getPalettes(p.garment);
      const cw = palettes[0];
      const svg = Visuals.render(p.garment, cw.main, cw.accent, cw.lining);
      const wishlisted = Data.isWishlisted(p.id);
      const lowStock = p.stock[currentSize] === 0;

      card.innerHTML = `
        <div class="card-stage">
          ${svg}
        </div>
        <div class="card-body">
          <div class="card-eyebrow">${p.category.toUpperCase()}</div>
          <h3 class="card-title">${p.name}</h3>
          <div class="card-price">$${p.price.toFixed(2)}</div>
          <div class="card-footer">
            <button class="btn-quick" data-id="${p.id}" aria-label="Quick view ${p.name}">&#128065;</button>
            <button class="btn-add" data-id="${p.id}" aria-label="Add ${p.name} to bag">+</button>
          </div>
        </div>
      `;

      // Quick view
      card.querySelector('.btn-quick').addEventListener('click', (e) => {
        e.stopPropagation();
        openQuickView(p.id);
      });

      // Add to bag
      card.querySelector('.btn-add').addEventListener('click', (e) => {
        e.stopPropagation();
        addProductToBag(p.id);
      });

      // Card click -> quick view
      card.addEventListener('click', () => openQuickView(p.id));

      productGrid.appendChild(card);
    });
  }

  function setupPills() {
    document.querySelectorAll('.pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        renderProducts(pill.dataset.col);
      });
    });
  }

  // ---- Quick View ----
  function openQuickView(id) {
    currentProduct = Data.getProduct(id);
    if (!currentProduct) return;
    currentColorwayIdx = 0;
    currentSize = 'M';

    const palettes = Visuals.getPalettes(currentProduct.garment);
    const cw = palettes[currentColorwayIdx];
    qvGarment.innerHTML = Visuals.render(currentProduct.garment, cw.main, cw.accent, cw.lining);

    qvName.textContent = currentProduct.name;
    qvCategory.textContent = currentProduct.category.toUpperCase();
    qvDesc.textContent = currentProduct.desc;
    qvPrice.textContent = '$' + currentProduct.price.toFixed(2);
    qvFabric.textContent = currentProduct.fabric;

    // Colorways
    qvColorways.innerHTML = '';
    palettes.forEach((palette, idx) => {
      const sw = document.createElement('button');
      sw.className = 'color-swatch' + (idx === 0 ? ' active' : '');
      sw.style.background = palette.main;
      sw.style.borderColor = idx === 0 ? '#141413' : 'transparent';
      sw.addEventListener('click', () => {
        currentColorwayIdx = idx;
        qvColorways.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        qvGarment.innerHTML = Visuals.render(currentProduct.garment, palette.main, palette.accent, palette.lining);
      });
      qvColorways.appendChild(sw);
    });

    // Sizes
    qvSizes.innerHTML = '';
    Data.SIZES.forEach(sz => {
      const btn = document.createElement('button');
      btn.className = 'qv-size' + (sz === currentSize ? ' active' : '') + (currentProduct.stock[sz] === 0 ? ' low-stock' : '');
      btn.textContent = sz;
      if (currentProduct.stock[sz] === 0) btn.disabled = true;
      btn.addEventListener('click', () => {
        currentSize = sz;
        qvSizes.querySelectorAll('.qv-size').forEach(s => {
          s.classList.remove('active');
          s.classList.toggle('active', s.textContent === sz);
        });
        updateStockUI();
      });
      qvSizes.appendChild(btn);
    });
    updateStockUI();

    qvModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function updateStockUI() {
    const stock = currentProduct.stock[currentSize];
    if (stock === 0) {
      qvStock.textContent = 'Out of stock';
      qvStock.className = 'qv-stock low';
      qvAdd.disabled = true;
      qvAdd.style.opacity = '0.5';
    } else if (stock <= 2) {
      qvStock.textContent = 'Low stock — ' + stock + ' left';
      qvStock.className = 'qv-stock low';
      qvAdd.disabled = false;
      qvAdd.style.opacity = '1';
    } else {
      qvStock.textContent = 'In stock';
      qvStock.className = 'qv-stock';
      qvAdd.disabled = false;
      qvAdd.style.opacity = '1';
    }
  }

  qvClose.addEventListener('click', closeQV);
  qvBackdrop.addEventListener('click', closeQV);
  function closeQV() {
    qvModal.style.display = 'none';
    document.body.style.overflow = '';
  }

  qvAdd.addEventListener('click', () => {
    if (!currentProduct) return;
    const palettes = Visuals.getPalettes(currentProduct.garment);
    const cw = palettes[currentColorwayIdx];
    const svgThumb = Visuals.render(currentProduct.garment, cw.main, cw.accent, cw.lining);
    const item = {
      id: currentProduct.id,
      name: currentProduct.name,
      price: currentProduct.price,
      size: currentSize,
      colorway: cw.label,
      garment: currentProduct.garment,
      svgThumb
    };
    Data.addToCart(item);
    Checkout.renderBag();
    Checkout.updateBagBadge();
    closeQV();
    Checkout.showToast('Added to bag');
  });

  // ---- Bag ----
  function setupBag() {
    btnBag.addEventListener('click', openBag);
    touchBag.addEventListener('click', openBag);
    bagClose.addEventListener('click', closeBag);
    bagBackdrop.addEventListener('click', closeBag);
    bagContinue.addEventListener('click', closeBag);
    bagCheckout.addEventListener('click', () => {
      closeBag();
      Checkout.openPayPalSheet();
    });
  }

  function openBag() {
    Checkout.renderBag();
    bagDrawer.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeBag() {
    bagDrawer.classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderBag() { Checkout.renderBag(); }

  function addProductToBag(id) {
    const p = Data.getProduct(id);
    if (!p) return;
    const palettes = Visuals.getPalettes(p.garment);
    const cw = palettes[0];
    const svgThumb = Visuals.render(p.garment, cw.main, cw.accent, cw.lining);
    Data.addToCart({
      id: p.id, name: p.name, price: p.price, size: 'M',
      colorway: cw.label, garment: p.garment, svgThumb
    });
    Checkout.renderBag();
    Checkout.updateBagBadge();
    Checkout.showToast('Added to bag');
  }

  // ---- Wishlist ----
  function setupWishlistUI() {
    function renderWishIcon(btn) {
      const listed = Data.isWishlisted(currentProduct ? currentProduct.id : null);
      // handled per-product in renderProducts via data attribute? We'll do a global toggle for header wishlist
    }
    btnWish.addEventListener('click', () => {
      showToast('Wishlist view coming soon');
    });
    touchWish.addEventListener('click', () => {
      showToast('Wishlist view coming soon');
    });
  }

  // Wishlist toggle on product cards handled via heart? Not in markup; keep simple.

  // ---- Nav ----
  function setupNav() {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open);
    });
    document.getElementById('touch-home').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---- Boot ----
  function boot() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  boot();
})();