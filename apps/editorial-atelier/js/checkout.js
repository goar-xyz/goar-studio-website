// Universal Commerce Protocol (UCP) — PayPal Express Checkout Handler
window.AtelierCheckout = (() => {
  // UCP session lifecycle: OPEN -> RESOLVED -> COMPLETED
  let ucpSession = {
    id: null,
    status: null, // OPEN | RESOLVED | COMPLETED
    createdAt: null,
    items: [],
    subtotal: 0,
    shipping: 0,
    tax: 0,
    total: 0,
    promo: null,
    promoDiscount: 0,
    paymentMethod: null,
    buyerEmail: null,
    buyerAddress: null,
    fundingSource: null
  };

  const FREE_SHIP_THRESHOLD = 150;
  const TAX_RATE = 0.08;

  // DOM refs
  const shipBar = document.getElementById('ship-bar');
  const shipText = document.getElementById('ship-text');
  const shipFill = document.getElementById('ship-fill');
  const promoInput = document.getElementById('promo-input');
  const promoApply = document.getElementById('promo-apply');
  const totSubtotal = document.getElementById('tot-subtotal');
  const totShipping = document.getElementById('tot-shipping');
  const totTax = document.getElementById('tot-tax');
  const totTotal = document.getElementById('tot-total');
  const bagItems = document.getElementById('bag-items');
  const bagCheckout = document.getElementById('bag-checkout');

  // PayPal sheet refs
  const ppSheet = document.getElementById('paypal-sheet');
  const ppBackdrop = document.getElementById('pp-backdrop');
  const ppClose = document.getElementById('pp-close');
  const ppOrderSummary = document.getElementById('pp-order-summary');
  const ppComplete = document.getElementById('pp-complete');
  const ppSpinner = document.getElementById('pp-spinner');
  const ppFundingOpts = document.querySelectorAll('.pp-funding-opt');

  // Receipt refs
  const receiptModal = document.getElementById('ucp-receipt');
  const receiptBackdrop = document.getElementById('ucp-backdrop');
  const receiptItems = document.getElementById('receipt-items');
  const receiptTotal = document.getElementById('receipt-total');
  const receiptDone = document.getElementById('receipt-done');

  // ---- UCP session init ----
  function initUCP() {
    ucpSession.id = 'ucp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    ucpSession.status = 'OPEN';
    ucpSession.createdAt = new Date().toISOString();
    return ucpSession;
  }

  function getUCP() { return ucpSession; }

  // ---- Cart rendering & totals ----
  function renderBag() {
    const items = AtelierData.getCart();
    bagItems.innerHTML = '';
    let subtotal = 0;

    if (items.length === 0) {
      bagItems.innerHTML = '<p style="text-align:center;color:#6E6962;padding:40px 0;">Your bag is empty.</p>';
    } else {
      items.forEach((item, idx) => {
        subtotal += item.price;
        const el = document.createElement('div');
        el.className = 'bag-item';
        el.innerHTML = `
          <div class="bag-item-img">${item.svgThumb || ''}</div>
          <div class="bag-item-info">
            <div class="bag-item-name">${item.name}</div>
            <div class="bag-item-price">$${item.price.toFixed(2)}</div>
            <div class="bag-item-qty">${item.size || 'OS'} × 1</div>
          </div>
        `;
        bagItems.appendChild(el);
      });
    }

    // Promo
    let promoDiscount = 0;
    if (ucpSession.promo === 'ATELIER15') promoDiscount = subtotal * 0.15;
    const afterPromo = subtotal - promoDiscount;

    // Shipping
    const shipping = afterPromo >= FREE_SHIP_THRESHOLD ? 0 : 12;
    // Tax
    const tax = Math.round((afterPromo + shipping) * TAX_RATE * 100) / 100;
    const total = afterPromo + shipping + tax;

    // Update UCP session
    ucpSession.subtotal = subtotal;
    ucpSession.promoDiscount = promoDiscount;
    ucpSession.shipping = shipping;
    ucpSession.tax = tax;
    ucpSession.total = total;

    // Totals UI
    totSubtotal.textContent = '$' + subtotal.toFixed(2);
    totShipping.textContent = shipping === 0 ? 'FREE' : '$' + shipping.toFixed(2);
    totTax.textContent = '$' + tax.toFixed(2);
    totTotal.textContent = '$' + total.toFixed(2);

    // Free shipping bar
    const gap = Math.max(0, FREE_SHIP_THRESHOLD - afterPromo);
    const pct = Math.min(100, (afterPromo / FREE_SHIP_THRESHOLD) * 100);
    shipFill.style.width = pct + '%';
    if (shipping === 0) {
      shipText.textContent = 'Free shipping unlocked!';
      shipText.style.color = '#2F6B3C';
    } else {
      shipText.textContent = `Add $${gap.toFixed(2)} more for free shipping`;
      shipText.style.color = '#6E6962';
    }

    bagCheckout.disabled = items.length === 0;
    bagCheckout.style.opacity = items.length === 0 ? '0.5' : '1';
  }

  // ---- Promo ----
  promoApply.addEventListener('click', () => {
    const code = promoInput.value.trim().toUpperCase();
    if (code === 'ATELIER15') {
      ucpSession.promo = 'ATELIER15';
      showToast('Promo ATELIER15 applied — 15% off');
      promoInput.value = '';
      renderBag();
    } else {
      showToast('Invalid promo code');
    }
  });

  // ---- Open PayPal Express Review Sheet ----
  function openPayPalSheet() {
    if (ucpSession.status !== 'OPEN') return;
    // Build order summary HTML
    const items = AtelierData.getCart();
    ppOrderSummary.innerHTML = items.map(i => `
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;color:#141413;">
        <span>${i.name}</span>
        <span>$${i.price.toFixed(2)}</span>
      </div>
    `).join('') + `
      <div style="display:flex;justify-content:space-between;font-size:13px;border-top:1px solid var(--border);padding-top:8px;margin-top:8px;color:#6E6962;">
        <span>Total</span>
        <span>$${ucpSession.total.toFixed(2)}</span>
      </div>
    `;
    ppSheet.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  // ---- Close PayPal sheet ----
  function closePayPalSheet() {
    ppSheet.style.display = 'none';
    document.body.style.overflow = '';
    ppSpinner.style.display = 'none';
    ppComplete.disabled = false;
    ppComplete.textContent = 'Complete Purchase';
  }

  ppClose.addEventListener('click', closePayPalSheet);
  ppBackdrop.addEventListener('click', closePayPalSheet);

  // Funding source selection
  ppFundingOpts.forEach(opt => {
    opt.addEventListener('click', () => {
      ppFundingOpts.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      ucpSession.fundingSource = opt.dataset.src;
    });
  });
  // Default active
  ppFundingOpts[0].classList.add('active');
  ucpSession.fundingSource = 'balance';

  // ---- Complete Purchase -> UCP Receipt ----
  ppComplete.addEventListener('click', async () => {
    const email = document.getElementById('pp-email').value.trim();
    const address = document.getElementById('pp-address').value.trim();
    if (!email || !address) {
      showToast('Please enter email and shipping address');
      return;
    }
    ucpSession.buyerEmail = email;
    ucpSession.buyerAddress = address;
    ucpSession.paymentMethod = 'paypal_express';
    ucpSession.status = 'RESOLVED';

    // Simulate payment processing
    ppSpinner.style.display = 'flex';
    ppComplete.disabled = true;
    ppComplete.textContent = 'Processing…';

    await new Promise(r => setTimeout(r, 1200));

    ucpSession.status = 'COMPLETED';
    ppSpinner.style.display = 'none';
    closePayPalSheet();
    showReceipt();
  });

  // ---- Show UCP Receipt ----
  function showReceipt() {
    const items = AtelierData.getCart();
    receiptItems.innerHTML = items.map(i => `
      <div class="receipt-item">
        <span>${i.name}</span>
        <span>$${i.price.toFixed(2)}</span>
      </div>
    `).join('');
    receiptTotal.textContent = '$' + ucpSession.total.toFixed(2);
    receiptModal.style.display = 'flex';
    document.body.style.overflow = '';
  }

  receiptDone.addEventListener('click', () => {
    receiptModal.style.display = 'none';
    AtelierData.clearCart();
    renderBag();
    updateBagBadge();
  });

  // ---- Bag badge ----
  function updateBagBadge() {
    const count = AtelierData.getCart().length;
    const btns = [document.getElementById('btn-bag'), document.getElementById('touch-bag')];
    btns.forEach(b => { if (b) b.dataset.count = count; });
  }

  // ---- Toast ----
  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
  }

  return {
    initUCP, getUCP, renderBag, openPayPalSheet, closePayPalSheet,
    showReceipt, updateBagBadge, showToast, FREE_SHIP_THRESHOLD
  };
})();