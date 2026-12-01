// Main script for the Kickoff store.

var MAX_QTY = 10;
var toastTimer;

function el(id) {
  return document.getElementById(id);
}

function readData(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function writeData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function findProduct(id) {
  for (var i = 0; i < products.length; i++) {
    if (products[i].id === id) return products[i];
  }
  return null;
}

function showToast(text) {
  var box = el("toast");
  if (!box) {
    box = document.createElement("div");
    box.id = "toast";
    box.className = "toast";
    document.body.appendChild(box);
  }
  box.textContent = text;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    box.classList.remove("show");
  }, 2400);
}

/* ---------- who is logged in ---------- */

function getLoggedEmail() {
  return sessionStorage.getItem("kickoff_logged") || localStorage.getItem("kickoff_logged");
}

function getUser() {
  var email = getLoggedEmail();
  if (!email) return null;
  return readData("kickoff_users", {})[email] || null;
}

function logout() {
  sessionStorage.removeItem("kickoff_logged");
  localStorage.removeItem("kickoff_logged");
  window.location.href = "index.html";
}

function checkPageAccess() {
  var access = document.body.dataset.access;
  var user = getUser();
  if (access === "guest" && user) {
    window.location.href = "loggedin.html";
    return false;
  }
  if (access === "user" && !user) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

/* ---------- cart and favorites ---------- */

function getCart() {
  return readData("kickoff_cart_" + getLoggedEmail(), []);
}
function setCart(cart) {
  writeData("kickoff_cart_" + getLoggedEmail(), cart);
}
function getFavorites() {
  return readData("kickoff_favs_" + getLoggedEmail(), []);
}
function setFavorites(list) {
  writeData("kickoff_favs_" + getLoggedEmail(), list);
}

function cartIndex(id) {
  var cart = getCart();
  for (var i = 0; i < cart.length; i++) {
    if (cart[i].id === id) return i;
  }
  return -1;
}

function requireLogin() {
  if (getUser()) return true;
  window.location.href = "login.html";
  return false;
}

function toggleCart(id) {
  if (!requireLogin()) return;
  var cart = getCart();
  var pos = cartIndex(id);
  var product = findProduct(id);

  if (pos === -1) {
    cart.push({ id: id, qty: 1 });
    showToast(product.name + " added to your cart.");
  } else {
    cart.splice(pos, 1);
    showToast(product.name + " removed from your cart.");
  }
  setCart(cart);
  refresh();
}

function toggleFavorite(id) {
  if (!requireLogin()) return;
  var favs = getFavorites();
  var pos = favs.indexOf(id);
  var adding = pos === -1;

  if (adding) favs.push(id);
  else favs.splice(pos, 1);
  setFavorites(favs);
  refresh();

  if (adding) {
    var hearts = document.querySelectorAll('.heart[data-id="' + id + '"]');
    for (var i = 0; i < hearts.length; i++) hearts[i].classList.add("pop");
  }
}

function changeQty(id, amount) {
  var cart = getCart();
  var pos = cartIndex(id);
  if (pos === -1) return;

  cart[pos].qty = Math.min(MAX_QTY, cart[pos].qty + amount);
  if (cart[pos].qty <= 0) cart.splice(pos, 1);
  setCart(cart);
  refresh();
}

function removeFromCart(id) {
  var cart = getCart();
  var pos = cartIndex(id);
  if (pos !== -1) cart.splice(pos, 1);
  setCart(cart);
  refresh();
}

function clearCart() {
  if (getCart().length === 0) return;
  if (!confirm("Remove all items from your cart?")) return;
  setCart([]);
  refresh();
}

function getTotal() {
  var cart = getCart();
  var total = 0;
  for (var i = 0; i < cart.length; i++) {
    total += findProduct(cart[i].id).price * cart[i].qty;
  }
  return total;
}

/* ---------- drawing things on the page ---------- */

function makeCard(product) {
  var isFav = getFavorites().indexOf(product.id) !== -1;
  var inCart = cartIndex(product.id) !== -1;

  return (
    '<article class="card">' +
    '<img src="' + product.image + '" alt="' + product.name + '" loading="lazy">' +
    '<div class="card-body">' +
    '<h2 class="card-title">' + product.name + "</h2>" +
    '<p class="card-text">Price: <b>$' + product.price + "</b></p>" +
    '<p class="card-text product-description">' + product.description + "</p>" +
    '<p class="card-text product-category">' + product.category + " · " + product.genre + "</p>" +
    '<div class="action-container">' +
    '<button type="button" class="heart' + (isFav ? " active" : "") + '" data-id="' + product.id + '" onclick="toggleFavorite(' + product.id + ')">' +
    '<i class="fa-' + (isFav ? "solid" : "regular") + ' fa-heart"></i></button>' +
    '<button type="button" class="btn ' + (inCart ? "btn-danger-outline" : "btn-primary") + '" onclick="toggleCart(' + product.id + ')">' +
    (inCart ? "Remove from Cart" : "Add to Cart") + "</button>" +
    "</div></div></article>"
  );
}

function showProducts() {
  var grid = el("products-row");
  if (!grid) return;

  var type = el("searchType").value;
  var text = el("searchBox").value.trim().toLowerCase();
  var html = "";

  products.forEach(function (p) {
    var haystack = type === "name" ? p.name : p.category + " " + p.genre;
    if (haystack.toLowerCase().indexOf(text) !== -1) html += makeCard(p);
  });

  grid.innerHTML = html || '<p class="empty">No products found.</p>';
}

function showCartCount() {
  var badge = el("cartCount");
  if (!badge) return;
  var count = 0;
  getCart().forEach(function (item) {
    count += item.qty;
  });
  badge.textContent = count;
}

function showCartDropdown() {
  showCartCount();
  var box = el("cartDropdownItems");
  if (!box) return;

  var cart = getCart();
  if (cart.length === 0) {
    box.innerHTML = '<p class="empty">Your cart is empty.</p>';
    return;
  }

  var html = "";
  cart.forEach(function (item) {
    var p = findProduct(item.id);
    html +=
      '<div class="cart-item-dd">' +
      "<div><h6>" + p.name + "</h6><p>Price: $" + p.price * item.qty + "</p></div>" +
      '<div class="qty-controls">' +
      '<button type="button" class="qty-btn" onclick="changeQty(' + p.id + ', -1)">−</button>' +
      "<span>" + item.qty + "</span>" +
      '<button type="button" class="qty-btn" onclick="changeQty(' + p.id + ', 1)">+</button>' +
      "</div></div>";
  });
  box.innerHTML = html;
}

function showCartPage() {
  var box = el("cart-items");
  if (!box) return;

  var cart = getCart();
  if (cart.length === 0) {
    box.innerHTML = '<p class="empty">Your cart is empty. <a href="loggedin.html">Continue shopping</a></p>';
  } else {
    var html = "";
    cart.forEach(function (item) {
      var p = findProduct(item.id);
      html +=
        '<article class="cart-card">' +
        '<img src="' + p.image + '" alt="' + p.name + '" loading="lazy">' +
        '<div class="card-body">' +
        '<h2 class="card-title">' + p.name + "</h2>" +
        '<p class="card-text">' + p.description + "</p>" +
        '<p class="card-text">Price: <b>$' + p.price * item.qty + "</b></p>" +
        '<div class="cart-actions">' +
        '<button type="button" class="qty-btn" onclick="changeQty(' + p.id + ', -1)">−</button>' +
        "<span>" + item.qty + "</span>" +
        '<button type="button" class="qty-btn" onclick="changeQty(' + p.id + ', 1)">+</button>' +
        '<button type="button" class="btn btn-danger-outline" style="padding:7px 12px" onclick="removeFromCart(' + p.id + ')">Remove</button>' +
        "</div></div></article>";
    });
    box.innerHTML = html;
  }
  el("totalPrice").textContent = getTotal();
}

function showFavorites() {
  var box = el("favorite-items");
  if (!box) return;

  var favs = getFavorites();
  if (favs.length === 0) {
    box.innerHTML = '<p class="empty">You have no favorite items.</p>';
    return;
  }

  var html = "";
  favs.forEach(function (id) {
    var p = findProduct(id);
    html +=
      '<article class="card">' +
      '<img src="' + p.image + '" alt="' + p.name + '" loading="lazy">' +
      '<div class="card-body">' +
      '<h2 class="card-title">' + p.name + "</h2>" +
      '<p class="card-text">' + p.description + "</p>" +
      '<p class="card-text">Price: $' + p.price + "</p>" +
      '<div class="action-container">' +
      '<button type="button" class="heart active" data-id="' + p.id + '" onclick="toggleFavorite(' + p.id + ')">' +
      '<i class="fa-solid fa-heart"></i></button>' +
      "</div></div></article>";
  });
  box.innerHTML = html;
}

function refresh() {
  showProducts();
  showCartDropdown();
  showCartPage();
  showFavorites();
}

/* ---------- register and login ---------- */

function setMessage(text, good) {
  var p = el("formMessage");
  p.textContent = text;
  p.classList.toggle("success", !!good);
}

// we don't want plain text passwords in storage, so hash first
async function hashPassword(password) {
  if (window.crypto && window.crypto.subtle) {
    var data = new TextEncoder().encode("kickoff:" + password);
    var buffer = await window.crypto.subtle.digest("SHA-256", data);
    var hex = "";
    new Uint8Array(buffer).forEach(function (b) {
      hex += b.toString(16).padStart(2, "0");
    });
    return hex;
  }
  return btoa("kickoff:" + password);
}

async function register(event) {
  event.preventDefault();

  var firstName = el("firstName").value.trim();
  var lastName = el("lastName").value.trim();
  var email = el("email").value.trim().toLowerCase();
  var password = el("password").value;

  if (!firstName || !lastName || !email || !password) {
    setMessage("Please complete all fields.");
    return;
  }
  if (password.length < 6) {
    setMessage("Password must be at least 6 characters.");
    return;
  }

  var users = readData("kickoff_users", {});
  if (users[email]) {
    setMessage("This email is already registered. Please log in.");
    return;
  }

  users[email] = {
    firstName: firstName,
    lastName: lastName,
    email: email,
    password: await hashPassword(password),
  };
  writeData("kickoff_users", users);

  setMessage("Account created. Redirecting to login...", true);
  setTimeout(function () {
    window.location.href = "login.html";
  }, 900);
}

async function login(event) {
  event.preventDefault();

  var email = el("email").value.trim().toLowerCase();
  var password = el("password").value;
  var user = readData("kickoff_users", {})[email];

  if (!user || user.password !== (await hashPassword(password))) {
    setMessage("Email or password is incorrect.");
    return;
  }

  sessionStorage.removeItem("kickoff_logged");
  localStorage.removeItem("kickoff_logged");
  var store = el("rememberMe").checked ? localStorage : sessionStorage;
  store.setItem("kickoff_logged", email);
  window.location.href = "loggedin.html";
}

/* ---------- start up ---------- */

document.addEventListener("DOMContentLoaded", function () {
  if (!checkPageAccess()) return;

  var user = getUser();
  if (user && el("usernameDisplay")) {
    el("usernameDisplay").textContent = "Hello, " + user.firstName;
  }

  refresh();

  if (el("searchBox")) {
    el("searchBox").addEventListener("input", showProducts);
    el("searchType").addEventListener("change", showProducts);
    el("searchButton").addEventListener("click", showProducts);
  }

  if (el("cartDropdown")) {
    el("cartDropdown").addEventListener("click", function () {
      el("cartDropdownMenu").classList.toggle("show");
    });

    document.addEventListener("click", function (e) {
      if (!e.target.closest(".cart-wrap")) {
        el("cartDropdownMenu").classList.remove("show");
      }
    });
  }

  if (el("registerForm")) el("registerForm").addEventListener("submit", register);
  if (el("loginForm")) el("loginForm").addEventListener("submit", login);
});
