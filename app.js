const API_BASE = (() => {
    const override = window.__API_BASE__ || localStorage.getItem("supercrunch_api_base");
    if (override) {
        return override.replace(/\/$/, "");
    }

    const isLocalFrontend = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (window.location.protocol === "file:" || isLocalFrontend) {
        const localHost = window.location.hostname || "localhost";
        return `${window.location.protocol}//${localHost}:3000/api`;
    }

    return `${window.location.origin}/api`;
})();

let cartItems = [];
let currentCategory = "All";
let authMode = "login";
let currentUser = null;
let categoriesLoaded = false;
let homeCategoriesLoaded = false;
let featuredLoaded = false;

function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;",
    }[char]));
}

function showPage(pageId) {
    document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
    const target = document.getElementById(`page-${pageId}`);
    if (target) {
        target.classList.add("active");
    }

    document.querySelectorAll(".nav-link").forEach((link) => link.classList.remove("active"));
    const navLink = document.querySelector(`[data-page="${pageId}"]`);
    if (navLink) {
        navLink.classList.add("active");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("nav-links").classList.remove("open");

    if (pageId === "home") initHome();
    if (pageId === "menu") initMenu();
    if (pageId === "cart") renderCart();
    if (pageId === "orders") loadOrders();
}

document.getElementById("hamburger").addEventListener("click", () => {
    document.getElementById("nav-links").classList.toggle("open");
});

let toastTimeout;
function showToast(message, type = "", duration = 2600) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show ${type}`.trim();
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), duration);
}

async function apiCall(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
        ...options,
    });

    const data = await response.json().catch(() => ({
        success: false,
        message: "Invalid server response.",
    }));

    if (!response.ok) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function updateAuthUi() {
    const authButton = document.getElementById("auth-open-btn");
    const accountChip = document.getElementById("account-chip");
    const accountName = document.getElementById("account-name");

    if (currentUser) {
        authButton.classList.add("hidden");
        accountChip.classList.remove("hidden");
        accountName.textContent = currentUser.name;
        return;
    }

    authButton.classList.remove("hidden");
    accountChip.classList.add("hidden");
    accountName.textContent = "";
}

async function loadCurrentUser() {
    try {
        const data = await apiCall("/auth/me");
        currentUser = data.data;
    } catch (error) {
        currentUser = null;
    }

    updateAuthUi();
}

function openAuthModal(mode = "login") {
    switchAuthMode(mode);
    document.getElementById("auth-modal").classList.remove("hidden");
}

function closeAuthModal() {
    document.getElementById("auth-modal").classList.add("hidden");
    document.getElementById("auth-form").reset();
}

function switchAuthMode(mode) {
    authMode = mode;
    const isRegister = mode === "register";

    document.getElementById("login-tab").classList.toggle("active", !isRegister);
    document.getElementById("register-tab").classList.toggle("active", isRegister);
    document.querySelectorAll(".auth-register-field").forEach((field) => {
        field.classList.toggle("hidden", !isRegister);
    });

    document.getElementById("auth-title").textContent = isRegister ? "Create your account" : "Welcome back";
    document.getElementById("auth-subtitle").textContent = isRegister
        ? "Register once and keep your cart and order history in one place."
        : "Login to keep your cart and orders connected to your account.";
    document.getElementById("auth-submit-btn").textContent = isRegister ? "Create Account" : "Login";
}

document.getElementById("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        email: document.getElementById("auth-email").value.trim(),
        password: document.getElementById("auth-password").value,
    };

    if (authMode === "register") {
        payload.name = document.getElementById("register-name").value.trim();
        payload.phone = document.getElementById("register-phone").value.trim();
        payload.address = document.getElementById("register-address").value.trim();
    }

    try {
        const data = await apiCall(`/auth/${authMode === "register" ? "register" : "login"}`, {
            method: "POST",
            body: JSON.stringify(payload),
        });

        currentUser = data.data;
        updateAuthUi();
        closeAuthModal();
        await refreshCartBadge();
        showToast(data.message, "success");
        if (document.getElementById("page-cart").classList.contains("active")) {
            renderCart();
        }
    } catch (error) {
        showToast(error.message, "error");
    }
});

async function logout() {
    try {
        const data = await apiCall("/auth/logout", { method: "POST" });
        currentUser = null;
        updateAuthUi();
        await refreshCartBadge();
        showToast(data.message, "success");
        if (document.getElementById("page-orders").classList.contains("active")) {
            loadOrders();
        }
    } catch (error) {
        showToast(error.message, "error");
    }
}

async function refreshCartBadge() {
    try {
        const data = await apiCall("/cart");
        cartItems = data.data;
        const total = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        const badge = document.getElementById("cart-badge");
        badge.textContent = total;
        badge.classList.remove("pop");
        void badge.offsetWidth;
        badge.classList.add("pop");
    } catch (error) {
        document.getElementById("cart-badge").textContent = "0";
    }
}

async function initHome() {
    await Promise.all([loadHomeCategories(), loadFeaturedItems()]);
}

async function loadHomeCategories() {
    const container = document.getElementById("home-categories");
    if (homeCategoriesLoaded) {
        return;
    }

    const icons = {
        All: "Meals",
        Burgers: "Burgers",
        Pizza: "Pizza",
        Noodles: "Noodles",
        Snacks: "Snacks",
        Desserts: "Desserts",
        Drinks: "Drinks",
    };

    try {
        const data = await apiCall("/menu/categories");
        container.innerHTML = data.data
            .filter((category) => category !== "All")
            .map((category) => `
                <div class="cat-card" onclick='filterAndGo(${JSON.stringify(category)})'>
                    <div class="cat-icon">${icons[category] || "Food"}</div>
                    <div class="cat-label">${escapeHtml(category)}</div>
                </div>
            `)
            .join("");
        homeCategoriesLoaded = true;
    } catch (error) {
        container.innerHTML = '<p style="color:var(--muted)">Could not load categories.</p>';
    }
}

function filterAndGo(category) {
    currentCategory = category;
    showPage("menu");
}

async function loadFeaturedItems() {
    const grid = document.getElementById("featured-items");
    if (featuredLoaded) {
        return;
    }

    try {
        const data = await apiCall("/menu");
        grid.innerHTML = data.data.slice(0, 6).map((item) => menuCardHTML(item)).join("");
        featuredLoaded = true;
    } catch (error) {
        grid.innerHTML = '<p style="color:var(--muted)">Could not load items.</p>';
    }
}

async function initMenu() {
    await loadCategories();
    await loadMenuItems(currentCategory);
}

async function loadCategories() {
    const bar = document.getElementById("category-filters");
    if (categoriesLoaded) {
        syncCategoryButtons();
        return;
    }

    try {
        const data = await apiCall("/menu/categories");
        bar.innerHTML = data.data
            .map((category) => `
                <button
                    class="filter-btn ${category === currentCategory ? "active" : ""}"
                    onclick='filterMenu(${JSON.stringify(category)}, this)'
                >
                    ${escapeHtml(category)}
                </button>
            `)
            .join("");
        categoriesLoaded = true;
    } catch (error) {
        bar.innerHTML = "";
    }
}

function syncCategoryButtons() {
    document.querySelectorAll(".filter-btn").forEach((button) => {
        button.classList.toggle("active", button.textContent.trim() === currentCategory);
    });
}

function filterMenu(category, button) {
    currentCategory = category;
    document.querySelectorAll(".filter-btn").forEach((item) => item.classList.remove("active"));
    if (button) {
        button.classList.add("active");
    }
    loadMenuItems(category);
}

async function loadMenuItems(category = "All") {
    const grid = document.getElementById("menu-items");
    grid.innerHTML = '<div class="spinner-wrap" style="grid-column:1/-1"><div class="spinner"></div></div>';

    try {
        const query = category === "All" ? "/menu" : `/menu?category=${encodeURIComponent(category)}`;
        const data = await apiCall(query);

        if (!data.data.length) {
            grid.innerHTML = '<p style="padding:40px;color:var(--muted);grid-column:1/-1">No items found.</p>';
            return;
        }

        grid.innerHTML = data.data.map((item) => menuCardHTML(item)).join("");
        syncCategoryButtons();
    } catch (error) {
        grid.innerHTML = '<p style="padding:40px;color:var(--danger);grid-column:1/-1">Failed to load menu.</p>';
    }
}

function menuCardHTML(item) {
    const fallback = "this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'";
    return `
        <div class="menu-card">
            <div class="menu-card-img">
                <img src="${escapeHtml(item.image_url || "")}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="${fallback}" />
                <span class="category-pill">${escapeHtml(item.category)}</span>
            </div>
            <div class="menu-card-body">
                <div class="menu-card-name">${escapeHtml(item.name)}</div>
                <div class="menu-card-desc">${escapeHtml(item.description || "")}</div>
                <div class="menu-card-footer">
                    <span class="menu-card-price">Rs.${Number(item.price).toFixed(2)}</span>
                    <button class="add-btn" type="button" onclick='addToCart(${item.id}, ${JSON.stringify(item.name)})'>+</button>
                </div>
            </div>
        </div>
    `;
}

async function addToCart(menuId, name) {
    try {
        const data = await apiCall("/cart", {
            method: "POST",
            body: JSON.stringify({ menu_id: menuId, quantity: 1 }),
        });
        await refreshCartBadge();
        showToast(`${name} added to cart.`, "success");
        return data;
    } catch (error) {
        showToast(error.message, "error");
        return null;
    }
}

async function renderCart() {
    const container = document.getElementById("cart-items-container");
    const summary = document.getElementById("cart-summary");

    container.innerHTML = '<div class="spinner-wrap"><div class="spinner"></div></div>';
    summary.innerHTML = "";

    try {
        const data = await apiCall("/cart");
        const items = data.data;

        if (!items.length) {
            container.innerHTML = `
                <div class="cart-empty">
                    <span>Cart empty</span>
                    <h3>Your cart is empty</h3>
                    <p>Browse our menu and add something delicious.</p>
                    <button class="btn btn-primary" type="button" style="margin-top:16px" onclick="showPage('menu')">View Menu</button>
                </div>
            `;
            return;
        }

        container.innerHTML = items.map((item) => {
            const lineTotal = Number(item.price) * item.quantity;
            return `
                <div class="cart-item" id="cart-item-${item.cart_id}">
                    <div class="cart-item-img">
                        <img src="${escapeHtml(item.image_url || "")}" alt="${escapeHtml(item.name)}" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'" />
                    </div>
                    <div class="cart-item-info">
                        <div class="cart-item-name">${escapeHtml(item.name)}</div>
                        <div class="cart-item-price">Rs.${Number(item.price).toFixed(2)} x ${item.quantity} = Rs.${lineTotal.toFixed(2)}</div>
                        <div class="cart-item-controls">
                            <button class="qty-btn" type="button" onclick="updateQty(${item.cart_id}, ${item.quantity - 1})">-</button>
                            <span class="qty-count">${item.quantity}</span>
                            <button class="qty-btn" type="button" onclick="updateQty(${item.cart_id}, ${item.quantity + 1})">+</button>
                            <button class="cart-item-remove" type="button" onclick="removeItem(${item.cart_id})">x</button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");

        const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
        const discountAmount = subtotal > 150 ? subtotal * 0.05 : 0;
        const total = subtotal - discountAmount;

        summary.innerHTML = `
            <h3>Order Summary</h3>
            <div class="summary-row"><span>Subtotal</span><span>Rs.${subtotal.toFixed(2)}</span></div>
            ${discountAmount > 0 ? `<div class="summary-row discount"><span>5% Discount</span><span>-Rs.${discountAmount.toFixed(2)}</span></div>` : ""}
            <div class="discount-info">
                ${discountAmount > 0 ? "Discount applied automatically." : `Add Rs.${Math.max(0, 150 - subtotal).toFixed(2)} more to unlock 5% off.`}
            </div>
            <div class="summary-row total"><span>Total</span><span>Rs.${total.toFixed(2)}</span></div>
            <div class="checkout-form">
                <h4>Delivery Details</h4>
                <div class="form-group">
                    <label>Full Name *</label>
                    <input type="text" id="customer-name" placeholder="Your name" value="${escapeHtml(currentUser?.name || "")}" />
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="customer-email" placeholder="you@example.com" value="${escapeHtml(currentUser?.email || "")}" />
                </div>
                <div class="form-group">
                    <label>Phone</label>
                    <input type="tel" id="customer-phone" placeholder="+91 98765 43210" value="${escapeHtml(currentUser?.phone || "")}" />
                </div>
                <div class="form-group">
                    <label>Delivery Address *</label>
                    <textarea id="delivery-address" rows="3" placeholder="House / flat, street, city">${escapeHtml(currentUser?.address || "")}</textarea>
                </div>
                <button class="place-order-btn" type="button" onclick="placeOrder()">Place Order</button>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p style="color:var(--danger);padding:32px">Could not load cart.</p>';
    }
}

async function updateQty(cartId, quantity) {
    try {
        await apiCall(`/cart/${cartId}`, {
            method: "PUT",
            body: JSON.stringify({ quantity }),
        });
        await refreshCartBadge();
        await renderCart();
    } catch (error) {
        showToast(error.message, "error");
    }
}

async function removeItem(cartId) {
    try {
        const data = await apiCall(`/cart/${cartId}`, { method: "DELETE" });
        await refreshCartBadge();
        await renderCart();
        showToast(data.message, "success");
    } catch (error) {
        showToast(error.message, "error");
    }
}

async function placeOrder() {
    const payload = {
        customer_name: document.getElementById("customer-name")?.value.trim(),
        customer_email: document.getElementById("customer-email")?.value.trim(),
        customer_phone: document.getElementById("customer-phone")?.value.trim(),
        delivery_address: document.getElementById("delivery-address")?.value.trim(),
    };

    if (!payload.customer_name || !payload.delivery_address) {
        showToast("Name and delivery address are required.", "error");
        return;
    }

    try {
        const data = await apiCall("/orders", {
            method: "POST",
            body: JSON.stringify(payload),
        });
        await refreshCartBadge();
        showConfirmation(data.data);
    } catch (error) {
        showToast(error.message, "error");
    }
}

function showConfirmation(order) {
    const details = document.getElementById("confirmation-details");
    details.innerHTML = `
        <div class="summary-row"><span>Order ID</span><strong>#${order.order_id}</strong></div>
        <div class="summary-row"><span>Subtotal</span><span>Rs.${Number(order.subtotal).toFixed(2)}</span></div>
        ${Number(order.discount_amount) > 0 ? `<div class="summary-row discount"><span>Discount</span><span>-Rs.${Number(order.discount_amount).toFixed(2)}</span></div>` : ""}
        <div class="summary-row total"><span>Paid</span><span>Rs.${Number(order.total_amount).toFixed(2)}</span></div>
        <div class="summary-row"><span>Status</span><span>${escapeHtml(order.status)}</span></div>
    `;
    showPage("confirmation");
}

async function loadOrders() {
    const container = document.getElementById("orders-container");
    container.innerHTML = '<div class="spinner-wrap"><div class="spinner"></div></div>';

    try {
        const data = await apiCall("/orders");
        if (!data.data.length) {
            container.innerHTML = `
                <div class="orders-empty">
                    <span>No orders</span>
                    <h3>No orders yet</h3>
                    <p>Your order history will appear here after checkout.</p>
                    <button class="btn btn-primary" type="button" style="margin-top:16px" onclick="showPage('menu')">Start Ordering</button>
                </div>
            `;
            return;
        }

        container.innerHTML = data.data.map((order) => `
            <div class="order-card">
                <div class="order-card-header">
                    <div>
                        <div class="order-id">Order #${order.id}</div>
                        <div class="order-date">${new Date(order.created_at).toLocaleString()}</div>
                    </div>
                    <span class="order-status">${escapeHtml(order.status)}</span>
                </div>
                <div class="order-total">
                    <span>Total Paid</span>
                    <span>Rs.${Number(order.total_amount).toFixed(2)}</span>
                </div>
                <button class="btn btn-sm btn-outline" type="button" style="margin-top:12px" onclick="loadOrderItems(${order.id}, this)">View Items</button>
                <div class="order-items-list" id="order-items-${order.id}" style="display:none;margin-top:12px"></div>
            </div>
        `).join("");
    } catch (error) {
        container.innerHTML = '<p style="color:var(--danger);padding:32px">Could not load orders.</p>';
    }
}

async function loadOrderItems(orderId, button) {
    const itemsDiv = document.getElementById(`order-items-${orderId}`);

    if (itemsDiv.dataset.loaded) {
        const isHidden = itemsDiv.style.display === "none";
        itemsDiv.style.display = isHidden ? "block" : "none";
        button.textContent = isHidden ? "Hide Items" : "View Items";
        return;
    }

    try {
        const data = await apiCall(`/orders/${orderId}`);
        itemsDiv.innerHTML = data.data.items.map((item) => `
            <div class="order-line">
                <span>${escapeHtml(item.item_name)} x ${item.quantity}</span>
                <span>Rs.${(Number(item.item_price) * item.quantity).toFixed(2)}</span>
            </div>
        `).join("");
        itemsDiv.style.display = "block";
        itemsDiv.dataset.loaded = "1";
        button.textContent = "Hide Items";
    } catch (error) {
        itemsDiv.innerHTML = '<p style="color:var(--muted);font-size:12px">Could not load items.</p>';
        itemsDiv.style.display = "block";
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    await loadCurrentUser();
    await refreshCartBadge();
    await initHome();
});
