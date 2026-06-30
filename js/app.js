/**
 * LS Riwaq - Frontend Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. TOAST NOTIFICATIONS ---
    const toastContainer = document.getElementById('toast-container');
    
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerText = message;
        toastContainer.appendChild(toast);

        // Remove from DOM after animation completes (approx 3s)
        setTimeout(() => {
            if (toastContainer.contains(toast)) {
                toastContainer.removeChild(toast);
            }
        }, 3000);
    }


    // --- 2. VIEW ROUTING (SPA) ---
    const views = document.querySelectorAll('.view');
    
    function navigateTo(viewId) {
        // Hide all views
        views.forEach(view => {
            view.classList.remove('active');
        });
        
        // Show target view
        const targetView = document.getElementById(`${viewId}-view`);
        if (targetView) {
            targetView.classList.add('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            // Update hash so refresh works
            if (window.location.hash !== `#${viewId}`) {
                history.pushState(null, null, `#${viewId}`);
            }
        }
    }

    // Intercept clicks on links starting with #
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            if (this.getAttribute('href') === '#') return; // ignore empty hashes
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            navigateTo(targetId);
        });
    });

    // Handle browser back/forward buttons
    window.addEventListener('popstate', () => {
        const hash = window.location.hash.substring(1) || 'home';
        navigateTo(hash);
    });

    // Initial load route based on hash
    const initialHash = window.location.hash.substring(1) || 'home';
    navigateTo(initialHash);


    // --- 3. SLIDESHOW LOGIC ---
    const slideshowImages = [
        'assets/images/slideshow_men_1782255742604.png',
        'assets/images/slideshow_women_1782255755248.png',
        'assets/images/slideshow_kids_1782255767170.png',
        'assets/images/slideshow_acc_1782255778513.png'
    ];

    const slideshowContainer = document.getElementById('hero-slideshow');
    let currentSlide = 0;

    // Initialize slides
    if (slideshowContainer) {
        slideshowImages.forEach((src, index) => {
            const slide = document.createElement('div');
            slide.className = 'slide';
            slide.style.backgroundImage = `url('${src}')`;
            if (index === 0) slide.classList.add('active');
            slideshowContainer.appendChild(slide);
        });

        const slides = document.querySelectorAll('.slide');

        // Auto slide every 2 seconds
        setInterval(() => {
            slides[currentSlide].classList.remove('active');
            currentSlide = (currentSlide + 1) % slides.length;
            slides[currentSlide].classList.add('active');
        }, 3500); // Wait 2s + 1.5s transition
    }


    // --- 4. LIVE PRODUCTS INJECTION ---
    const newArrivalsGrid = document.getElementById('new-arrivals-grid');
    const discountsGrid = document.getElementById('discounts-grid');

    function createProductCard(product) {
        const basePrice = Number(product.price);
        const discount = Number(product.discount || 0);
        const finalPrice = basePrice - discount;

        const safeProduct = {
            id: product.id,
            name: product.name,
            price: finalPrice,
            img: product.image_url
        };
        const pData = encodeURIComponent(JSON.stringify(safeProduct));
        
        let priceHTML = `Rs. ${finalPrice.toFixed(2)}`;
        if (discount > 0) {
            priceHTML = `<span style="text-decoration:line-through; color:#888; font-size:0.9rem;">Rs. ${basePrice.toFixed(2)}</span> <span style="color:#ff4757;">Rs. ${finalPrice.toFixed(2)}</span>`;
        }

        return `
            <div class="product-card" style="cursor:pointer;" onclick="window.location.href='product.html?id=${product.id}'">
                <img src="${product.image_url || ''}" alt="${product.name}" class="product-img" onerror="this.src='https://via.placeholder.com/300?text=No+Img'">
                <div class="product-info">
                    <div style="font-size:0.8rem; color:var(--gold-primary); text-transform:uppercase; margin-bottom:5px; font-weight:600; letter-spacing:1px;">${product.category || ''}</div>
                    <h3>${product.name}</h3>
                    <div class="product-price">
                        ${priceHTML}
                    </div>
                    <button class="btn-add-cart" onclick="event.stopPropagation(); window.addToCart('${pData}')">Add to Cart</button>
                </div>
            </div>
        `;
    }

    async function fetchLiveProducts() {
        if (typeof supabaseClient === 'undefined') return;
        
        try {
            const { data: products, error } = await supabaseClient
                .from('products')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching live products:', error);
                return;
            }

            if (newArrivalsGrid && discountsGrid) {
                if (products.length === 0) {
                    newArrivalsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">No products available.</p>';
                    discountsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">No products available.</p>';
                    return;
                }

                // Render products
                const html = products.map(p => createProductCard(p)).join('');
                newArrivalsGrid.innerHTML = html;
                
                // For demonstration, reverse the order for discounts grid
                const htmlReversed = [...products].reverse().map(p => createProductCard(p)).join('');
                discountsGrid.innerHTML = htmlReversed;
            }
        } catch (err) {
            console.error(err);
        }
    }

    fetchLiveProducts();

    // --- 4.5. CART LOGIC MOVED TO cart.js ---

    // --- 5. AUTHENTICATION FORMS ---
    let tempSignupEmail = '';

    // Login
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('login-btn');
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            btn.classList.add('loading');
            btn.innerText = 'Logging in...';

            try {
                const res = await window.supabaseAPI.loginUser(email, password);
                
                if (typeof supabaseClient !== 'undefined') {
                    const { data: { user } } = await supabaseClient.auth.getUser();
                    if (user) {
                        const { data: profile } = await supabaseClient
                            .from('profiles')
                            .select('is_admin')
                            .eq('id', user.id)
                            .single();
                        
                        if (profile && profile.is_admin === true) {
                            alert('Welcome Admin!');
                            window.location.href = 'admin.html';
                        } else {
                            window.location.href = 'index.html';
                        }
                        return; // exit early
                    }
                }

                showToast(res.message, 'success');
                navigateTo('home');
                loginForm.reset();
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                btn.classList.remove('loading');
                btn.innerText = 'Login';
            }
        });
    }

    // Signup
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('signup-btn');
            const name = document.getElementById('signup-name').value;
            const phone = document.getElementById('signup-phone').value;
            const email = document.getElementById('signup-email').value;
            const password = document.getElementById('signup-password').value;

            btn.classList.add('loading');
            btn.innerText = 'Creating account...';

            try {
                const res = await window.supabaseAPI.signupUser(name, phone, email, password);
                showToast(res.message, 'success');
                tempSignupEmail = email; // store to use in OTP step
                navigateTo('otp');
                signupForm.reset();
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                btn.classList.remove('loading');
                btn.innerText = 'Sign Up';
            }
        });
    }

    // OTP
    const otpForm = document.getElementById('otp-form');
    if (otpForm) {
        otpForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('otp-btn');
            const code = document.getElementById('otp-code').value;

            btn.classList.add('loading');
            btn.innerText = 'Verifying...';

            try {
                const res = await window.supabaseAPI.verifyOTP(tempSignupEmail, code);
                showToast(res.message, 'success');
                navigateTo('home');
                otpForm.reset();
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                btn.classList.remove('loading');
                btn.innerText = 'Verify Account';
            }
        });
    }
    // --- 6. AUTH STATE LISTENER ---
    const navLoginBtn = document.getElementById('nav-login-btn');
    const navLogoutBtn = document.getElementById('nav-logout-btn');
    const navUserName = document.getElementById('nav-user-name');
    const navCartBtn = document.getElementById('nav-cart-btn');

    async function updateNavUI(session) {
        const navAdminBtn = document.getElementById('nav-admin-btn');
        const currentPath = window.location.pathname;
        const currentHash = window.location.hash;
        const authHashes = ['#login', '#signup', '#otp'];
        
        if (session) {
            // User is logged in
            if (navCartBtn) navCartBtn.style.display = 'inline-block';
            if (navLoginBtn) navLoginBtn.style.display = 'none';
            if (navLogoutBtn) navLogoutBtn.style.display = 'inline-block';
            if (navUserName) {
                const name = session.user?.user_metadata?.full_name || session.user?.email || 'User';
                navUserName.innerText = `Welcome, ${name.split('@')[0]}`;
                navUserName.style.display = 'inline-block';
            }
            
            // Check admin status
            if (navAdminBtn && typeof supabaseClient !== 'undefined') {
                try {
                    const { data: profile } = await supabaseClient
                        .from('profiles')
                        .select('is_admin')
                        .eq('id', session.user.id)
                        .single();
                    if (profile && profile.is_admin) {
                        navAdminBtn.style.display = 'inline-block';
                    } else {
                        navAdminBtn.style.display = 'none';
                    }
                } catch (e) {
                    console.error('Error fetching admin status:', e);
                }
            }
            
            // If they are on an auth view but are already logged in, push to home
            if ((currentPath.endsWith('index.html') || currentPath === '/' || currentPath === '') && authHashes.includes(currentHash)) {
                window.location.hash = '#home';
            }
        } else {
            // User is logged out
            if (navCartBtn) navCartBtn.style.display = 'none';
            if (navLoginBtn) navLoginBtn.style.display = 'inline-block';
            if (navLogoutBtn) navLogoutBtn.style.display = 'none';
            if (navUserName) navUserName.style.display = 'none';
            if (navAdminBtn) navAdminBtn.style.display = 'none';
            
            // Clear cart on logout
            if (typeof saveCart === 'function') {
                saveCart([]);
                updateCartBadge();
            }
            
            // SECURITY: Require login to view the site
            if (!currentPath.endsWith('index.html') && currentPath !== '/' && currentPath !== '') {
                window.location.href = 'index.html#login';
            } else if (!authHashes.includes(currentHash)) {
                window.location.hash = '#login';
            }
        }
    }

    if (window.supabaseAPI) {
        if (window.supabaseAPI.getSession) {
            window.supabaseAPI.getSession().then(session => updateNavUI(session)).catch(console.error);
        }
        
        if (window.supabaseAPI.onAuthStateChange) {
            window.supabaseAPI.onAuthStateChange((event, session) => {
                updateNavUI(session);
            });
        }
    }

    if (navLogoutBtn) {
        navLogoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                if (typeof supabaseClient !== 'undefined') {
                    await supabaseClient.auth.signOut();
                } else {
                    await window.supabaseAPI.logoutUser();
                }
                window.location.href = 'index.html'; // Redirect to home page
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    }

});
