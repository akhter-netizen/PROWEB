/**
 * Admin Dashboard Database Operations and Routing
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Check if supabaseClient exists
    if (!window.supabaseClient) {
        alert('Supabase client is not initialized.');
        return;
    }

    // ==========================================
    // 1. Role-Based Route Protection
    // ==========================================
    
    // Check current user session
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !user) {
        // Redirect to login (handled via index.html#login in this project)
        alert('Authentication required. Redirecting to login.');
        window.location.href = 'index.html#login';
        return;
    }

    // Verify if the user is an admin by querying the 'profiles' table
    const { data: profile, error: profileError } = await supabaseClient
        .from('profiles')
        .select('is_admin, full_name')
        .eq('id', user.id)
        .single();

    if (profileError || !profile || profile.is_admin !== true) {
        // Access Denied
        alert('Access Denied. You do not have administrator privileges.');
        window.location.href = 'index.html';
        return;
    }

    // Admin verified - Update UI
    document.getElementById('admin-user-name').textContent = `Admin: ${profile.full_name || 'User'}`;

    // Setup Logout Event
    document.getElementById('admin-logout-btn').addEventListener('click', async (e) => {
        e.preventDefault();
        await supabaseClient.auth.signOut();
        window.location.href = 'index.html';
    });


    // ==========================================
    // 2 & 3. Core Database Operations
    // ==========================================

    const addProductForm = document.getElementById('add-product-form');
    const inventoryTbody = document.getElementById('inventory-tbody');

    /**
     * Fetch all rows from the products table and populate the overview table
     */
    async function loadInventory() {
        inventoryTbody.innerHTML = '<tr><td colspan="5">Loading inventory...</td></tr>';
        
        const { data: products, error } = await supabaseClient
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Fetch Inventory Error:', error);
            inventoryTbody.innerHTML = '<tr><td colspan="5" style="color:red;">Failed to load inventory.</td></tr>';
            return;
        }

        renderInventoryTable(products);
    }

    /**
     * Render the products into the HTML table dynamically
     */
    function renderInventoryTable(products) {
        inventoryTbody.innerHTML = ''; // Clear table

        if (products.length === 0) {
            inventoryTbody.innerHTML = '<tr><td colspan="5">No products found.</td></tr>';
            return;
        }

        products.forEach(product => {
            const tr = document.createElement('tr');
            tr.id = `row-${product.id}`;
            tr.innerHTML = `
                <td>
                    <img src="${product.image_url}" alt="${product.name}" class="thumb-img" onerror="this.src='https://via.placeholder.com/60?text=No+Img'">
                </td>
                <td>
                    <span class="view-mode">${product.name}</span>
                    <input type="text" class="edit-mode edit-input name-input" value="${product.name}" style="display:none; width: 100%;">
                </td>
                <td>
                    <span class="view-mode">Rs. ${product.price}</span>
                    <input type="number" step="0.01" class="edit-mode edit-input price-input" value="${product.price}" style="display:none;">
                </td>
                <td>
                    <span class="view-mode">${product.stock_quantity}</span>
                    <input type="number" class="edit-mode edit-input stock-input" value="${product.stock_quantity}" style="display:none;">
                </td>
                <td class="td-actions">
                    <button class="btn-edit view-mode" onclick="toggleEditMode('${product.id}')">Edit</button>
                    <button class="btn-save edit-mode" onclick="saveProductEdits('${product.id}')" style="display:none;">Save</button>
                    <button class="btn-danger" onclick="removeProduct('${product.id}')">Delete</button>
                </td>
            `;
            inventoryTbody.appendChild(tr);
        });
    }

    /**
     * Handle the form submit event to insert a new product
     */
    addProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Get form values
        const newProduct = {
            name: document.getElementById('prod-name').value.trim(),
            price: parseFloat(document.getElementById('prod-price').value),
            stock_quantity: parseInt(document.getElementById('prod-stock').value, 10),
            image_url: document.getElementById('prod-image').value.trim(),
            description: document.getElementById('prod-desc').value.trim()
        };

        const { error } = await supabaseClient
            .from('products')
            .insert([newProduct]);

        if (error) {
            console.error('Insert Product Error:', error);
            alert('Failed to add product: ' + error.message);
        } else {
            alert('Product added successfully!');
            addProductForm.reset();
            loadInventory(); // Refresh the table automatically
        }
    });

    /**
     * Expose functions to window so inline onclick handlers can use them
     */

    // Delete Product
    window.removeProduct = async function(id) {
        if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
            return;
        }

        const { error } = await supabaseClient
            .from('products')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Delete Product Error:', error);
            alert('Failed to delete product: ' + error.message);
        } else {
            loadInventory(); // Refresh the table
        }
    };

    // Toggle row to Edit Mode
    window.toggleEditMode = function(id) {
        const row = document.getElementById(`row-${id}`);
        if (!row) return;

        const viewEls = row.querySelectorAll('.view-mode');
        const editEls = row.querySelectorAll('.edit-mode');

        viewEls.forEach(el => el.style.display = 'none');
        // display:inline-block used for buttons and inline inputs
        editEls.forEach(el => el.style.display = el.tagName === 'INPUT' ? 'block' : 'inline-block');
    };

    // Save Edited Fields
    window.saveProductEdits = async function(id) {
        const row = document.getElementById(`row-${id}`);
        if (!row) return;

        const updatedName = row.querySelector('.name-input').value.trim();
        const updatedPrice = parseFloat(row.querySelector('.price-input').value);
        const updatedStock = parseInt(row.querySelector('.stock-input').value, 10);

        if (!updatedName || isNaN(updatedPrice) || isNaN(updatedStock)) {
            alert('Please ensure all editable fields are filled out correctly.');
            return;
        }

        const { error } = await supabaseClient
            .from('products')
            .update({
                name: updatedName,
                price: updatedPrice,
                stock_quantity: updatedStock
            })
            .eq('id', id);

        if (error) {
            console.error('Update Product Error:', error);
            alert('Failed to update product: ' + error.message);
        } else {
            alert('Product updated successfully!');
            loadInventory(); // Refresh table to exit edit mode and show new data
        }
    };

    // Run initial fetch on page load
    loadInventory();
});
