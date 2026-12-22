/* Valen — App Logic: Search Drawer, Bag Slide-over, Product Rendering */

const products = [
  {
    id: "p01",
    name: "Heavyweight Wool Drape Coat",
    cat: "Outerwear",
    price: 840,
    image: "assets/product-01.png",
    badge: "EDITORIAL PICK"
  },
  {
    id: "p02",
    name: "Terracotta Linen Shirt",
    cat: "Shirts",
    price: 210,
    image: "assets/product-02.png",
    badge: "NEW"
  },
  {
    id: "p03",
    name: "Architectural Trousers",
    cat: "Trousers",
    price: 340,
    image: "assets/hero-lookbook.png",
    badge: "LIMITED"
  },
  {
    id: "p04",
    name: "Oversized Cashmere Knit",
    cat: "Knitwear",
    price: 520,
    image: "assets/product-01.png",
    badge: "BESTSELLER"
  },
  {
    id: "p05",
    name: "Minimal Leather Loafer",
    cat: "Footwear",
    price: 410,
    image: "assets/product-02.png",
    badge: "EDITORIAL PICK"
  },
  {
    id: "p06",
    name: "Structured Wool Vest",
    cat: "Outerwear",
    price: 290,
    image: "assets/hero-lookbook.png",
    badge: "NEW"
  }
];

let bag = JSON.parse(localStorage.getItem("valen_bag")) || [];

const productGrid = document.getElementById("product-grid");
const searchDrawer = document.getElementById("search-drawer");
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");
const resultsList = document.getElementById("results-list");
const resultsEmpty = document.getElementById("results-empty");
const bagDrawer = document.getElementById("bag-drawer");
const bagOverlay = document.getElementById("bag-overlay");
const bagBody = document.getElementById("bag-body");
const bagEmpty = document.getElementById("bag-empty");
const bagItems = document.getElementById("bag-items");
const bagFooter = document.getElementById("bag-footer");
const bagCount = document.getElementById("bag-count");
const bagSubtotal = document.getElementById("bag-subtotal");
const bagTotal = document.getElementById("bag-total");
const goCheckout = document.getElementById("go-checkout");

// Render product grid
function renderProducts(list) {
  productGrid.innerHTML = list.map(p => `
    <article class="product-card">
      <div class="product-image" style="background-image: url('${p.image}')"></div>
      <span class="product-badge">${p.badge}</span>
      <div class="product-body">
        <span class="product-cat">${p.cat}</span>
        <h3 class="product-name">${p.name}</h3>
        <div class="product-price">$${p.price.toLocaleString()}</div>
        <button class="product-add" data-id="${p.id}">Add to Bag</button>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".product-add").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      addToBag(id);
    });
  });
}

// Bag logic
function addToBag(id) {
  const product = products.find(p => p.id === id);
  const existing = bag.find(item => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    bag.push({ id, name: product.name, price: product.price, image: product.image, qty: 1 });
  }
  saveBag();
  updateBagUI();
  openBag();
}

function removeFromBag(id) {
  bag = bag.filter(item => item.id !== id);
  saveBag();
  updateBagUI();
}

function changeQty(id, delta) {
  const item = bag.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromBag(id);
  else {
    saveBag();
    updateBagUI();
  }
}

function saveBag() {
  localStorage.setItem("valen_bag", JSON.stringify(bag));
}

function updateBagUI() {
  const totalQty = bag.reduce((sum, i) => sum + i.qty, 0);
  bagCount.textContent = totalQty;
  bagCount.style.display = totalQty > 0 ? "block" : "none";

  const subtotal = bag.reduce((sum, i) => sum + i.price * i.qty, 0);
  bagSubtotal.textContent = "$" + subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 });
  bagTotal.textContent = "$" + subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 });

  if (bag.length === 0) {
    bagEmpty.style.display = "block";
    bagItems.style.display = "none";
    bagFooter.style.display = "none";
  } else {
    bagEmpty.style.display = "none";
    bagItems.style.display = "block";
    bagFooter.style.display = "block";
    bagItems.innerHTML = bag.map(item => `
      <div class="bag-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="bag-item-info">
          <div class="bag-item-name">${item.name}</div>
          <div class="bag-item-price">$${item.price.toLocaleString()}</div>
          <div class="bag-item-controls">
            <button class="qty-btn" data-id="${item.id}" data-delta="-1">−</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" data-id="${item.id}" data-delta="1">+</button>
            <button class="remove-item" data-id="${item.id}">Remove</button>
          </div>
        </div>
      </div>
    `).join("");

    bagItems.querySelectorAll(".qty-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const id = e.currentTarget.dataset.id;
        const delta = parseInt(e.currentTarget.dataset.delta, 10);
        changeQty(id, delta);
      });
    });
    bagItems.querySelectorAll(".remove-item").forEach(btn => {
      btn.addEventListener("click", (e) => {
        removeFromBag(e.currentTarget.dataset.id);
      });
    });
  }
}

// Search drawer
function openSearch() {
  searchDrawer.classList.add("open");
  searchInput.focus();
}
function closeSearch() {
  searchDrawer.classList.remove("open");
  searchInput.value = "";
  resultsList.innerHTML = "";
  resultsEmpty.style.display = "none";
  searchResults.style.display = "none";
}

document.getElementById("open-search").addEventListener("click", openSearch);
document.getElementById("close-search").addEventListener("click", closeSearch);
searchDrawer.addEventListener("click", (e) => {
  if (e.target === searchDrawer) closeSearch();
});

searchInput.addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase().trim();
  if (!q) {
    resultsList.innerHTML = "";
    resultsEmpty.style.display = "none";
    searchResults.style.display = "none";
    return;
  }
  const matches = products.filter(p =>
    p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q)
  );
  resultsList.innerHTML = matches.map(p => `
    <div class="search-result-item" data-id="${p.id}">
      <img src="${p.image}" alt="${p.name}">
      <div>
        <span class="res-cat">${p.cat}</span>
        <div class="res-name">${p.name}</div>
      </div>
    </div>
  `).join("");
  resultsEmpty.style.display = matches.length === 0 ? "block" : "none";
  searchResults.style.display = "block";

  resultsList.querySelectorAll(".search-result-item").forEach(item => {
    item.addEventListener("click", () => {
      addToBag(item.dataset.id);
      closeSearch();
    });
  });
});

// Bag drawer
function openBag() {
  bagDrawer.classList.add("open");
  bagOverlay.classList.add("open");
}
function closeBag() {
  bagDrawer.classList.remove("open");
  bagOverlay.classList.remove("open");
}

document.getElementById("open-bag").addEventListener("click", openBag);
document.getElementById("close-bag").addEventListener("click", closeBag);
bagOverlay.addEventListener("click", closeBag);

goCheckout.addEventListener("click", () => {
  closeBag();
  openCheckout();
});

// Expose for checkout module
window.valenBag = bag;
window.valenUpdateBag = updateBagUI;

// Init
renderProducts(products);
updateBagUI();