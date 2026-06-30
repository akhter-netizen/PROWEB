// --- 1. PRODUCT CATALOG ---
// Live products are fetched via Supabase in app.js

// --- 2. LOCAL STORAGE MANAGEMENT ---
function getCart() {
    try {
        const saved = localStorage.getItem('ls_cart');
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem('ls_cart', JSON.stringify(cart));
}

// --- 3. GLOBAL CART FUNCTIONS ---
window.addToCart = (productDataStr) => {
    let cart = getCart();
    
    let product;
    try {
        product = JSON.parse(decodeURIComponent(productDataStr));
    } catch(e) {
        console.error('Invalid product data');
        return;
    }
    
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({ 
            id: product.id, 
            name: product.name, 
            price: product.price, 
            img: product.img, 
            qty: 1 
        });
    }
    
    saveCart(cart);
    if (typeof showToast === 'function') {
        showToast(`${product.name} added to cart!`, 'success');
    }
    updateCartBadge();
};

window.updateQuantity = (productId, change) => {
    let cart = getCart();
    const item = cart.find(i => i.id === productId);
    if (item) {
        item.qty += change;
        if (item.qty <= 0) {
            cart = cart.filter(i => i.id !== productId);
        }
        saveCart(cart);
        updateCartBadge();
        
        // If we are on cart page, re-render
        if (typeof renderCartPage === 'function') {
            renderCartPage();
        }
    }
};

window.removeFromCart = (productId) => {
    let cart = getCart();
    cart = cart.filter(i => i.id !== productId);
    saveCart(cart);
    updateCartBadge();
    
    // If we are on cart page, re-render
    if (typeof renderCartPage === 'function') {
        renderCartPage();
    }
};

// --- 4. UI UPDATES (NAVBAR) ---
window.updateCartBadge = () => {
    const navCartBtn = document.getElementById('nav-cart-btn');
    if (!navCartBtn) return;
    
    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    navCartBtn.innerText = `🛒 Cart (${totalItems})`;
};

// Ensure badge is correct on load
document.addEventListener('DOMContentLoaded', () => {
    updateCartBadge();
    
    // Automatically render cart if on cart page
    if (document.getElementById('cart-items-container')) {
        window.renderCartPage();
    }
});

// --- 5. CART PAGE RENDERING ---
window.renderCartPage = () => {
    const cartItemsContainer = document.getElementById('cart-items-container');
    const fallbackContainer = document.getElementById('empty-cart-fallback');
    const contentWrapper = document.getElementById('cart-content-wrapper');
    
    if (!cartItemsContainer || !fallbackContainer || !contentWrapper) return;
    
    const cart = getCart();
    
    if (cart.length === 0) {
        contentWrapper.style.display = 'none';
        fallbackContainer.style.display = 'block';
        return;
    }
    
    contentWrapper.style.display = 'flex';
    fallbackContainer.style.display = 'none';

    cartItemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.img}" alt="${item.name}" class="cart-item-img">
            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <div class="cart-item-price">Rs. ${item.price}</div>
                <div class="qty-controls">
                    <button class="btn-qty" onclick="window.updateQuantity('${item.id}', -1)">-</button>
                    <span class="qty-value">${item.qty}</span>
                    <button class="btn-qty" onclick="window.updateQuantity('${item.id}', 1)">+</button>
                </div>
            </div>
            <button class="btn-remove" onclick="window.removeFromCart('${item.id}')">Remove</button>
        </div>
    `).join('');
    
    calculateStandaloneBilling(cart);
};

window.cartGlobalTotals = { total: 0 };

async function calculateStandaloneBilling(cart) {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalShipping = 0;

    const subtotalEl = document.getElementById('billing-subtotal');
    const discountEl = document.getElementById('billing-discount');
    const totalEl = document.getElementById('billing-total');

    if (cart.length === 0) {
        if (subtotalEl) subtotalEl.innerText = `Rs. 0.00`;
        if (discountEl) discountEl.innerText = `-Rs. 0.00`;
        if (totalEl) totalEl.innerText = `Rs. 0.00`;
        return;
    }

    try {
        const ids = cart.map(i => i.id);
        const { data: products } = await supabaseClient.from('products').select('id, price, discount, shipping_fee').in('id', ids);
        
        if (products) {
            cart.forEach(item => {
                const dbProd = products.find(p => p.id === item.id);
                if (dbProd) {
                    const basePrice = Number(dbProd.price) || 0;
                    const discount = Number(dbProd.discount) || 0;
                    const shipping = Number(dbProd.shipping_fee) || 0;
                    
                    subtotal += basePrice * item.qty;
                    totalDiscount += discount * item.qty;
                    totalShipping += shipping * item.qty;
                } else {
                    subtotal += Number(item.price) * item.qty;
                }
            });
        }
    } catch(e) {
        console.error(e);
        cart.forEach(item => subtotal += Number(item.price) * item.qty);
    }

    const grandTotal = subtotal - totalDiscount + totalShipping;
    window.cartGlobalTotals.total = grandTotal;

    if (subtotalEl) subtotalEl.innerText = `Rs. ${subtotal.toFixed(2)}`;
    if (discountEl) discountEl.innerText = `-Rs. ${totalDiscount.toFixed(2)}`;
    
    // Update the free shipping text to actual shipping fee if necessary
    const shippingElements = document.querySelectorAll('.billing-row span');
    shippingElements.forEach(el => {
        if (el.innerText === 'FREE' || el.innerText.startsWith('Rs. ')) {
            // Find the sibling that says 'Shipping'
            const prev = el.previousElementSibling;
            if (prev && prev.innerText === 'Shipping') {
                el.innerText = totalShipping > 0 ? `Rs. ${totalShipping.toFixed(2)}` : 'FREE';
                el.className = totalShipping > 0 ? '' : 'text-success';
            }
        }
    });

    if (totalEl) totalEl.innerText = `Rs. ${grandTotal.toFixed(2)}`;
}

window.placeOrder = async () => {
    if (typeof supabaseClient === 'undefined') {
        alert('Database not connected.');
        return;
    }
    
    const cart = getCart();
    if (cart.length === 0) {
        alert('Your cart is empty.');
        return;
    }

    // Shipping Form Validation
    const shipName = document.getElementById('ship-name')?.value.trim();
    const shipAddress = document.getElementById('ship-address')?.value.trim();
    const shipCity = document.getElementById('ship-city')?.value.trim();
    const shipPhone = document.getElementById('ship-phone')?.value.trim();

    if (!shipName || !shipAddress || !shipCity || !shipPhone) {
        alert('Please fill out all shipping details before proceeding.');
        return;
    }

    const shippingString = `${shipName}\n${shipAddress}\n${shipCity}\nPhone: ${shipPhone}`;

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
        alert('You must be logged in to checkout. Please login first.');
        window.location.href = 'login.html';
        return;
    }

    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.innerText = 'Processing...';
        checkoutBtn.disabled = true;
    }

    const finalTotal = window.cartGlobalTotals ? window.cartGlobalTotals.total : 0;

    const newOrder = {
        user_id: user.id,
        total: finalTotal,
        items: cart,
        shipping_address: shippingString,
        status: 'Pending'
    };

    const { error } = await supabaseClient
        .from('orders')
        .insert([newOrder]);

    if (error) {
        console.error('Checkout error:', error);
        alert('Failed to place order: ' + error.message);
        if (checkoutBtn) {
            checkoutBtn.innerText = 'Proceed to Checkout';
            checkoutBtn.disabled = false;
        }
    } else {
        saveCart([]); // clear cart
        
        const modal = document.getElementById('checkout-modal');
        if (modal) {
            modal.style.display = 'flex';
            if (typeof updateCartBadge === 'function') updateCartBadge();
            if (checkoutBtn) checkoutBtn.innerText = 'Success!';
        } else {
            alert('Thanks for shopping stay tuned for more new products');
            window.location.href = 'index.html'; // redirect home
        }
    }
};
