/* Valen — Checkout: PayPal + UCP */

const checkoutOverlay = document.getElementById("checkout-overlay");
const checkoutModal = document.querySelector(".checkout-modal");
const closeCheckoutBtn = document.getElementById("close-checkout");
const payPalBtn = document.getElementById("pay-paypal");
const ucpBtn = document.getElementById("pay-ucp");
const paymentDetails = document.getElementById("payment-details");
const btnPay = document.getElementById("btn-pay");
const checkoutItems = document.getElementById("checkout-items");
const checkoutTotal = document.getElementById("checkout-total");

let selectedMethod = "paypal";

function openCheckout() {
  checkoutOverlay.classList.add("open");
  renderCheckoutSummary();
  renderPaymentForm("paypal");
}

function closeCheckout() {
  checkoutOverlay.classList.remove("open");
}

document.getElementById("close-checkout").addEventListener("click", () => closeCheckout());
checkoutOverlay.addEventListener("click", (e) => {
  if (e.target === checkoutOverlay) closeCheckout();
});

payPalBtn.addEventListener("click", () => {
  selectedMethod = "paypal";
  payPalBtn.classList.add("active");
  ucpBtn.classList.remove("active");
  renderPaymentForm("paypal");
});

ucpBtn.addEventListener("click", () => {
  selectedMethod = "ucp";
  ucpBtn.classList.add("active");
  payPalBtn.classList.remove("active");
  renderPaymentForm("ucp");
});

function renderCheckoutSummary() {
  const bag = window.valenBag || [];
  const subtotal = bag.reduce((sum, i) => sum + i.price * i.qty, 0);
  checkoutItems.innerHTML = bag.map(item => `
    <div class="checkout-item">
      <img src="${item.image}" alt="${item.name}">
      <div>
        <div class="checkout-item-name">${item.name} × ${item.qty}</div>
        <div class="checkout-item-line">$${(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
      </div>
    </div>
  `).join("");
  checkoutTotal.textContent = "$" + subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

function renderPaymentForm(method) {
  paymentDetails.innerHTML = "";

  if (method === "paypal") {
    paymentDetails.innerHTML = `
      <div class="paypal-wrapper" id="paypal-wrapper"></div>
      <p class="ucp-hint" style="margin-top:1rem;">PayPal will open in a secure window to complete your order.</p>
    `;
    btnPay.disabled = true;
    btnPay.textContent = "Pay with PayPal";
    loadPayPalSDK();
  } else {
    paymentDetails.innerHTML = `
      <div class="ucp-fields">
        <label>Cardholder Name</label>
        <input type="text" id="ucp-name" placeholder="JANE DOE" maxlength="60">
        <label>Card Number</label>
        <input type="text" id="ucp-card" placeholder="•••• •••• •••• ••••" maxlength="19">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;">
          <div>
            <label>Expiry (MM/YY)</label>
            <input type="text" id="ucp-expiry" placeholder="MM/YY" maxlength="5">
          </div>
          <div>
            <label>CVC</label>
            <input type="text" id="ucp-cvc" placeholder="•••" maxlength="4">
          </div>
        </div>
      </div>
      <p class="ucp-hint">UnionPay Card Processing. Secure 3D-Secure authentication.</p>
    `;
    btnPay.disabled = false;
    btnPay.textContent = "Pay with UCP";

    // Real-time validation for UCP fields
    const inputs = ["ucp-name", "ucp-card", "ucp-expiry", "ucp-cvc"];
    inputs.forEach(id => {
      document.getElementById(id).addEventListener("input", validateUCP);
    });
  }
}

function validateUCP() {
  const name = document.getElementById("ucp-name").value.trim();
  const card = document.getElementById("ucp-card").value.replace(/\s/g, "");
  const expiry = document.getElementById("ucp-expiry").value.replace(/\//g, "");
  const cvc = document.getElementById("ucp-cvc").value;

  const valid =
    name.length >= 2 &&
    card.length >= 13 && card.length <= 19 && /^\d+$/.test(card) &&
    expiry.length === 4 && /^\d{4}$/.test(expiry) &&
    cvc.length >= 3 && cvc.length <= 4 && /^\d+$/.test(cvc);

  btnPay.disabled = !valid;
}

// PayPal SDK loader
function loadPayPalSDK() {
  if (window.paypal) {
    initPayPalButtons();
    return;
  }
  const script = document.createElement("script");
  script.src = "https://www.paypal.com/sdk/js?client-id=sb&currency=USD";
  script.onload = initPayPalButtons;
  script.onerror = () => {
    paymentDetails.innerHTML += `<p style="color:#c96f4f;">PayPal SDK unavailable in this environment. Use UCP checkout to complete your order.</p>`;
  };
  document.head.appendChild(script);
}

function initPayPalButtons() {
  const bag = window.valenBag || [];
  const subtotal = bag.reduce((sum, i) => sum + i.price * i.qty, 0);

  const container = document.getElementById("paypal-wrapper");
  container.innerHTML = "";

  window.paypal.Buttons({
    createOrder: (data, actions) => {
      return actions.order.create({
        purchase_units: [{
          amount: { value: subtotal.toFixed(2) },
          description: "Valen — Editorial Luxury Fashion"
        }]
      });
    },
    onApprove: (data, actions) => {
      return actions.order.capture().then(details => {
        console.log("PayPal capture:", details);
        alert("Payment confirmed via PayPal. Thank you, " + (details.payer && details.payer.name ? details.payer.name.given_name : "Valen customer") + ".");
        completeOrder("paypal");
      });
    },
    onError: (err) => {
      console.error("PayPal error:", err);
      alert("PayPal payment could not be completed. Please try UCP checkout.");
    }
  }).render("#paypal-wrapper");
}

function completeOrder(method) {
  window.valenBag = [];
  localStorage.removeItem("valen_bag");
  window.valenUpdateBag();
  closeCheckout();
  alert("Order complete. Your Valen pieces are on their way.");
}

btnPay.addEventListener("click", () => {
  if (selectedMethod === "ucp") {
    if (btnPay.disabled) return;
    completeOrder("ucp");
  } else {
    // PayPal handled by SDK buttons; btnPay is disabled for PayPal
  }
});