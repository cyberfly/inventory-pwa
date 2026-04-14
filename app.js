// app.js — Office Inventory Manager
// ============================================================
// Main application file.
// For PHP developers: think of this as the controller layer.
// PHP runs on the server; JavaScript runs in the browser.
//
// File sections (use Ctrl+F to jump):
//   1. CONSTANTS & STATE
//   2. LOCAL STORAGE (database functions)
//   3. NOTIFICATION FUNCTIONS
//   4. CAMERA FUNCTIONS
//   5. GEOLOCATION
//   6. UI — RENDERING
//   7. UI — MODALS
//   8. UI — FORM HANDLING
//   9. TOAST MESSAGES
//  10. PWA INSTALL BANNER
//  11. SERVICE WORKER REGISTRATION
//  12. APP INITIALISATION
// ============================================================

'use strict'; // Strict mode: catches common JS mistakes early

// ============================================================
// 1. CONSTANTS & STATE
// In PHP you might use define() or class constants.
// ============================================================

const STORAGE_KEY     = 'office-inventory';  // Key name inside localStorage
const DEFAULT_THRESHOLD = 5;                 // Notify when quantity ≤ this

// "State" = the current runtime data our app is tracking.
// Unlike PHP, JavaScript keeps these variables alive between
// user interactions (no page reload needed).
let currentPhotoData  = null;  // Base64 image string for the item being added/edited
let editingItemId     = null;  // ID of item being edited; null = we are adding a new item
let cameraStream      = null;  // The live video stream from the device camera
let installPromptEvent = null; // Saved browser event for PWA install (see section 10)
let toastTimer        = null;  // Timer ID so we can cancel an existing toast

// ============================================================
// 2. LOCAL STORAGE — our mini "database"
// localStorage stores key→value pairs as strings.
// Values survive page refresh and closing the browser.
// Data is private to this origin (domain + port).
// ============================================================

/**
 * Get all inventory items.
 * Like: SELECT * FROM inventory ORDER BY createdAt DESC
 *
 * @returns {Array} Array of item objects (empty array if nothing saved yet)
 */
function getAllItems() {
    const raw = localStorage.getItem(STORAGE_KEY);
    // JSON.parse turns the stored string back into a real JS array
    return raw ? JSON.parse(raw) : [];
}

/**
 * Overwrite the entire items list in localStorage.
 * Internal helper — called by createItem, updateItem, deleteItemById.
 *
 * @param {Array} items - Full array of item objects to save
 */
function saveAllItems(items) {
    // JSON.stringify converts the array to a string for storage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

/**
 * Find one item by its ID.
 * Like: SELECT * FROM inventory WHERE id = ? LIMIT 1
 *
 * @param {string} id - The item's unique ID
 * @returns {Object|undefined} The item, or undefined if not found
 */
function findItemById(id) {
    return getAllItems().find(item => item.id === id);
}

/**
 * Add a new item.
 * Like: INSERT INTO inventory SET name=?, quantity=?, ...
 *
 * @param {Object} data - Form data (name, quantity, category, …)
 * @returns {Object} The newly created item (including auto-generated id)
 */
function createItem(data) {
    const items = getAllItems();

    const newItem = {
        id:        Date.now().toString(), // Simple unique ID — milliseconds since 1970
        name:      data.name.trim(),
        quantity:  parseInt(data.quantity, 10) || 0,
        threshold: parseInt(data.threshold, 10) || DEFAULT_THRESHOLD,
        category:  data.category  || 'Other',
        location:  (data.location || '').trim(),
        notes:     (data.notes    || '').trim(),
        photo:     data.photo     || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    items.push(newItem);
    saveAllItems(items);
    return newItem;
}

/**
 * Update an existing item with new values.
 * Like: UPDATE inventory SET name=?, quantity=? WHERE id=?
 *
 * @param {string} id      - ID of the item to update
 * @param {Object} changes - Only the fields that changed
 * @returns {Object|null}  - Updated item, or null if not found
 */
function updateItem(id, changes) {
    const items = getAllItems();
    const index = items.findIndex(item => item.id === id);

    if (index === -1) {
        console.warn('[app] updateItem: ID not found:', id);
        return null;
    }

    // Spread operator (...) merges objects.
    // items[index] keeps all existing fields; changes overwrites specific ones.
    items[index] = {
        ...items[index],
        ...changes,
        updatedAt: new Date().toISOString(), // always refresh the timestamp
    };

    saveAllItems(items);
    return items[index];
}

/**
 * Delete one item permanently.
 * Like: DELETE FROM inventory WHERE id=?
 *
 * @param {string} id - ID of the item to delete
 */
function deleteItemById(id) {
    // filter() returns a NEW array that excludes the deleted item
    const remaining = getAllItems().filter(item => item.id !== id);
    saveAllItems(remaining);
}

// ============================================================
// 3. NOTIFICATION FUNCTIONS
// Web Notifications are shown by the OS (like phone alerts).
// Different from the small in-app "toast" messages.
// ============================================================

/**
 * Ask the user for permission to show OS notifications.
 * IMPORTANT: browsers only allow this call from a user gesture
 * (e.g., a button click) — you cannot call it automatically on load.
 *
 * @returns {Promise<boolean>} true if permission was granted
 */
async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        showToast('Notifications are not supported in this browser', 'warning');
        return false;
    }

    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') {
        showToast('Notifications are blocked — enable them in browser settings', 'warning');
        return false;
    }

    // 'default' means not yet asked — prompt the user
    const result = await Notification.requestPermission();

    if (result === 'granted') {
        showToast('Notifications enabled! 🔔', 'success');
        document.getElementById('notify-banner').classList.add('hidden');
        return true;
    }

    showToast('Notifications were blocked', 'warning');
    return false;
}

/**
 * Show a single OS notification via the service worker.
 * Using the service worker (instead of `new Notification()`) means
 * the notification appears even if the app tab is in the background.
 *
 * @param {string} title - Bold heading of the notification
 * @param {string} body  - Detail text below the heading
 * @param {string} tag   - Unique string; duplicate tags replace each other
 */
async function showNotification(title, body, tag = 'inventory') {
    if (Notification.permission !== 'granted') return;

    try {
        // navigator.serviceWorker.ready resolves when the SW is active
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
            body,
            icon:              './icons/icon-192.png',
            badge:             './icons/icon-192.png',
            tag,
            requireInteraction: false,
            vibrate:           [200, 100, 200], // buzz–pause–buzz on mobile
        });
    } catch (err) {
        console.warn('[app] showNotification error:', err);
        // Fallback if service worker is unavailable
        new Notification(title, { body });
    }
}

/**
 * Scan all items and send an OS notification for anything low in stock.
 * Called when user taps the 🔔 bell button in the header.
 */
async function checkLowStockAndNotify() {
    const items      = getAllItems();
    const lowItems   = items.filter(item => item.quantity <= item.threshold);

    if (lowItems.length === 0) {
        showToast('All items are well stocked ✅', 'success');
        return;
    }

    // Ensure we have permission before firing notifications
    if (Notification.permission !== 'granted') {
        const granted = await requestNotificationPermission();
        if (!granted) return;
    }

    if (lowItems.length === 1) {
        const item = lowItems[0];
        await showNotification(
            '⚠️ Low Stock Alert',
            `${item.name} is running low — only ${item.quantity} left!`,
            'low-stock-' + item.id
        );
    } else {
        const names = lowItems.map(i => i.name).join(', ');
        await showNotification(
            `⚠️ ${lowItems.length} Items Low`,
            `Low stock: ${names}`,
            'low-stock-batch'
        );
    }

    showToast(`${lowItems.length} item(s) need restocking`, 'warning');
}

// ============================================================
// 4. CAMERA FUNCTIONS
// getUserMedia() asks permission to access the device camera.
// The browser shows a "Camera access requested" prompt.
// ============================================================

/**
 * Open the camera modal and start the live video feed.
 */
async function openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
        showToast('Camera is not supported on this device or browser', 'error');
        return;
    }

    // Show the camera modal first so the video element exists in the DOM
    document.getElementById('camera-modal').classList.remove('hidden');

    try {
        // Request camera access.
        // facingMode: 'environment' = back camera (better for photographing objects)
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment',
                width:  { ideal: 1280 },
                height: { ideal: 720 },
            },
            audio: false, // We only need video
        });

        // Connect the stream to the <video> element
        const video = document.getElementById('camera-video');
        video.srcObject = cameraStream;

    } catch (err) {
        closeCamera();
        if (err.name === 'NotAllowedError') {
            showToast('Camera access denied — check browser permissions', 'error');
        } else if (err.name === 'NotFoundError') {
            showToast('No camera found on this device', 'error');
        } else {
            showToast('Could not start camera: ' + err.message, 'error');
        }
    }
}

/**
 * Stop the camera and close the camera modal.
 * Always call this when done — leaving a stream running keeps
 * the camera indicator light on and drains battery.
 */
function closeCamera() {
    if (cameraStream) {
        // Stop every track in the stream (video / audio)
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    const video = document.getElementById('camera-video');
    video.srcObject = null;

    document.getElementById('camera-modal').classList.add('hidden');
}

/**
 * Capture the current video frame as a JPEG image.
 * Uses the Canvas API to grab one frame from the <video> element.
 */
function capturePhoto() {
    const video = document.getElementById('camera-video');

    // Create an off-screen canvas the same size as the video
    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw the current frame onto the canvas
    canvas.getContext('2d').drawImage(video, 0, 0);

    // Convert to base64 JPEG string (0.78 = 78% quality — good balance)
    const photoData = canvas.toDataURL('image/jpeg', 0.78);

    setPhotoPreview(photoData);
    closeCamera();
    showToast('Photo captured! 📷', 'success');
}

/**
 * Programmatically click the hidden file input so the user can
 * pick an image from their device gallery.
 */
function openFilePicker() {
    document.getElementById('file-input').click();
}

/**
 * Handle a file chosen from the gallery.
 * FileReader converts the file into a base64 string we can store.
 *
 * @param {Event} event - The <input type="file"> change event
 */
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
        showToast('Please choose an image file', 'error');
        return;
    }

    const reader = new FileReader();

    // onload fires once the file has been fully read
    reader.onload = (e) => {
        setPhotoPreview(e.target.result); // result is the base64 data URL
        showToast('Photo uploaded!', 'success');
    };

    reader.readAsDataURL(file); // Start reading asynchronously
    event.target.value = '';    // Reset so the same file can be picked again
}

/**
 * Update the photo preview box in the form and save the data.
 *
 * @param {string} dataUrl - Base64-encoded image string (data:image/jpeg;base64,…)
 */
function setPhotoPreview(dataUrl) {
    currentPhotoData = dataUrl;

    document.getElementById('photo-preview').innerHTML =
        `<img src="${dataUrl}" alt="Item photo">`;

    document.getElementById('remove-photo-btn').style.display = 'block';
}

/**
 * Clear the photo from the current form.
 */
function removePhoto() {
    currentPhotoData = null;

    document.getElementById('photo-preview').innerHTML =
        '<span class="photo-placeholder">📷 No photo</span>';

    document.getElementById('remove-photo-btn').style.display = 'none';
}

// ============================================================
// 5. GEOLOCATION
// The browser Geolocation API reads GPS / Wi-Fi position.
// ============================================================

/**
 * Fill the Location field with the device's current GPS coordinates.
 * The user is asked for permission by the browser the first time.
 */
function getGPSLocation() {
    if (!navigator.geolocation) {
        showToast('Geolocation is not supported on this device', 'error');
        return;
    }

    showToast('Detecting location…');

    navigator.geolocation.getCurrentPosition(
        // ── Success ──
        (position) => {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            document.getElementById('item-location').value = `${lat}, ${lng}`;
            showToast('GPS location added 📍', 'success');
        },
        // ── Error ──
        (err) => {
            if (err.code === err.PERMISSION_DENIED) {
                showToast('Location access denied', 'error');
            } else {
                showToast('Could not detect location', 'error');
            }
        },
        // ── Options ──
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
}

// ============================================================
// 6. UI — RENDERING
// Functions that build the HTML the user sees.
// ============================================================

/**
 * Re-render the full items grid from storage (or from a filtered array).
 *
 * @param {Array|null} itemsToShow - Pass a filtered array, or null to show all items
 */
function renderItems(itemsToShow = null) {
    const items     = itemsToShow !== null ? itemsToShow : getAllItems();
    const container = document.getElementById('items-container');
    const empty     = document.getElementById('empty-state');

    if (items.length === 0) {
        container.innerHTML = '';
        empty.classList.remove('hidden');
    } else {
        empty.classList.add('hidden');
        // Build HTML for every item and join into one string (faster than appending one by one)
        container.innerHTML = items.map(buildItemCardHTML).join('');
    }

    // Stats bar always reflects the FULL inventory, not the filtered view
    renderStats(getAllItems());
}

/**
 * Build the HTML string for a single item card.
 *
 * @param {Object} item - Item data object
 * @returns {string} HTML markup for the card
 */
function buildItemCardHTML(item) {
    const isLow     = item.quantity <= item.threshold;
    const qtyClass  = isLow ? 'qty-low' : 'qty-ok';
    const cardClass = isLow ? 'low-stock' : '';
    const qtyIcon   = isLow ? '⚠️' : '✓';

    // Show photo if saved, otherwise show a category emoji placeholder
    const photoHTML = item.photo
        ? `<img class="item-photo" src="${item.photo}" alt="${escapeHtml(item.name)}" loading="lazy">`
        : `<div class="item-photo-placeholder">${getCategoryEmoji(item.category)}</div>`;

    const locationHTML = item.location
        ? `<div>📍 ${escapeHtml(item.location)}</div>`
        : '';

    return `
        <div class="item-card ${cardClass}" role="listitem" onclick="openEditModal('${item.id}')">
            ${photoHTML}
            <div class="item-body">
                <div class="item-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
                <span class="item-qty ${qtyClass}">${qtyIcon} ${item.quantity} in stock</span>
                <div class="item-meta">
                    <div>${getCategoryEmoji(item.category)} ${item.category}</div>
                    ${locationHTML}
                </div>
            </div>
            <div class="item-actions" onclick="event.stopPropagation()">
                <button class="btn-edit" onclick="openEditModal('${item.id}')">✏️ Edit</button>
                <button class="btn-delete" onclick="confirmDelete('${item.id}', '${escapeHtml(item.name).replace(/'/g, "\\'")}')">🗑</button>
            </div>
        </div>
    `;
}

/**
 * Render the summary stats bar (total items, low stock count, total units).
 *
 * @param {Array} allItems - The FULL (unfiltered) item list
 */
function renderStats(allItems) {
    const totalItems    = allItems.length;
    const lowStockCount = allItems.filter(i => i.quantity <= i.threshold).length;
    const totalUnits    = allItems.reduce((sum, i) => sum + i.quantity, 0);
    const lowColor      = lowStockCount > 0 ? 'var(--danger)' : 'var(--success)';

    document.getElementById('stats-bar').innerHTML = `
        <div class="stat-card">
            <div class="stat-number">${totalItems}</div>
            <div class="stat-label">Items</div>
        </div>
        <div class="stat-card">
            <div class="stat-number" style="color:${lowColor}">${lowStockCount}</div>
            <div class="stat-label">Low Stock</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${totalUnits}</div>
            <div class="stat-label">Total Units</div>
        </div>
    `;
}

/**
 * Return an emoji that represents a category.
 *
 * @param {string} category
 * @returns {string} emoji character
 */
function getCategoryEmoji(category) {
    const map = {
        Electronics: '💻',
        Stationery:  '✏️',
        Furniture:   '🪑',
        Kitchen:     '☕',
        Cleaning:    '🧹',
        Other:       '📦',
    };
    return map[category] || '📦';
}

/**
 * Escape special HTML characters to prevent XSS.
 * (Same job as htmlspecialchars() in PHP)
 *
 * @param {string} str - Raw string
 * @returns {string} Safe HTML string
 */
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g,  '&amp;')
        .replace(/</g,  '&lt;')
        .replace(/>/g,  '&gt;')
        .replace(/"/g,  '&quot;')
        .replace(/'/g,  '&#39;');
}

// ============================================================
// 7. UI — MODALS
// ============================================================

/**
 * Open the Add Item modal with a blank form.
 */
function openAddModal() {
    editingItemId    = null;   // null = we're creating, not editing
    currentPhotoData = null;

    document.getElementById('modal-title').textContent = 'Add Item';
    document.getElementById('item-form').reset();
    document.getElementById('item-id').value       = '';
    document.getElementById('item-quantity').value  = 1;
    document.getElementById('item-threshold').value = DEFAULT_THRESHOLD;
    removePhoto(); // Reset photo preview

    document.getElementById('item-modal').classList.remove('hidden');

    // Auto-focus the name field so the keyboard opens immediately on mobile
    setTimeout(() => document.getElementById('item-name').focus(), 120);
}

/**
 * Open the Edit Item modal pre-filled with the existing item's data.
 *
 * @param {string} id - ID of the item to edit
 */
function openEditModal(id) {
    const item = findItemById(id);
    if (!item) { showToast('Item not found', 'error'); return; }

    editingItemId    = id;
    currentPhotoData = item.photo;

    document.getElementById('modal-title').textContent      = 'Edit Item';
    document.getElementById('item-id').value                = item.id;
    document.getElementById('item-name').value              = item.name;
    document.getElementById('item-quantity').value          = item.quantity;
    document.getElementById('item-threshold').value         = item.threshold ?? DEFAULT_THRESHOLD;
    document.getElementById('item-category').value          = item.category  || 'Other';
    document.getElementById('item-location').value          = item.location  || '';
    document.getElementById('item-notes').value             = item.notes     || '';

    // Restore photo preview
    if (item.photo) {
        setPhotoPreview(item.photo);
    } else {
        removePhoto();
    }

    document.getElementById('item-modal').classList.remove('hidden');
}

/**
 * Close the Add/Edit modal and reset state.
 */
function closeModal() {
    document.getElementById('item-modal').classList.add('hidden');
    editingItemId    = null;
    currentPhotoData = null;
}

// ============================================================
// 8. UI — FORM HANDLING
// ============================================================

/**
 * Handle form submission for both Add and Edit.
 * Called by onsubmit="handleFormSubmit(event)" in the HTML.
 *
 * @param {Event} event - The native submit event
 */
function handleFormSubmit(event) {
    // Prevent the browser's default behaviour (page reload for normal forms)
    event.preventDefault();

    // Collect values from the form fields
    const formData = {
        name:      document.getElementById('item-name').value.trim(),
        quantity:  document.getElementById('item-quantity').value,
        threshold: document.getElementById('item-threshold').value,
        category:  document.getElementById('item-category').value,
        location:  document.getElementById('item-location').value.trim(),
        notes:     document.getElementById('item-notes').value.trim(),
        photo:     currentPhotoData,
    };

    // ── Validation ──
    if (!formData.name) {
        showToast('Please enter an item name', 'error');
        document.getElementById('item-name').focus();
        return;
    }

    const qty = parseInt(formData.quantity, 10);
    if (isNaN(qty) || qty < 0) {
        showToast('Quantity must be 0 or more', 'error');
        return;
    }

    // ── Save ──
    let savedItem;
    if (editingItemId) {
        savedItem = updateItem(editingItemId, formData);
        showToast('Item updated ✅', 'success');
    } else {
        savedItem = createItem(formData);
        showToast('Item added ✅', 'success');
    }

    closeModal();
    renderItems();

    // Notify immediately if the saved item is already low-stock
    if (savedItem && savedItem.quantity <= savedItem.threshold) {
        setTimeout(checkLowStockAndNotify, 800);
    }
}

/**
 * Increase or decrease the quantity input by one step.
 * Called by the − and + buttons next to the quantity field.
 *
 * @param {number} delta - +1 or -1
 */
function changeQuantity(delta) {
    const input   = document.getElementById('item-quantity');
    const current = parseInt(input.value, 10) || 0;
    input.value   = Math.max(0, current + delta); // Never go below 0
}

/**
 * Filter the items grid based on the search text and category dropdown.
 * Called by oninput / onchange in the HTML.
 */
function handleSearch() {
    const query    = document.getElementById('search-input').value.toLowerCase().trim();
    const category = document.getElementById('category-filter').value;

    let items = getAllItems();

    // Text filter: check name, location, and notes fields
    if (query) {
        items = items.filter(item =>
            item.name.toLowerCase().includes(query)       ||
            (item.location || '').toLowerCase().includes(query) ||
            (item.notes    || '').toLowerCase().includes(query)
        );
    }

    // Category filter
    if (category) {
        items = items.filter(item => item.category === category);
    }

    renderItems(items);
}

/**
 * Ask the user to confirm a deletion, then remove the item.
 *
 * @param {string} id   - ID of item to delete
 * @param {string} name - Item name shown in the confirm dialog
 */
function confirmDelete(id, name) {
    // window.confirm() is a simple built-in dialog (blocks until user responds)
    if (window.confirm(`Delete "${name}"?\nThis cannot be undone.`)) {
        deleteItemById(id);
        renderItems();
        showToast('Item deleted', 'success');
    }
}

// ============================================================
// 9. TOAST MESSAGES
// Small temporary messages inside the app (NOT push notifications)
// ============================================================

/**
 * Show a short message at the bottom of the screen for 3 seconds.
 *
 * @param {string} message - Text to display
 * @param {string} type    - 'success' | 'warning' | 'error' | '' (default dark)
 */
function showToast(message, type = '') {
    const toast = document.getElementById('toast');

    // Cancel any existing auto-hide timer
    if (toastTimer) clearTimeout(toastTimer);

    toast.textContent = message;
    toast.className   = `toast ${type}`.trim(); // remove 'hidden' and set type class

    // Auto-hide after 3 seconds
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ============================================================
// 10. PWA INSTALL BANNER
// The browser fires 'beforeinstallprompt' when:
//   • The app has a valid manifest
//   • A service worker is registered
//   • The user hasn't installed it yet
//   • The app has been interacted with (varies by browser)
// ============================================================

/**
 * Register listeners for the PWA install lifecycle.
 * Must be called early — the 'beforeinstallprompt' event can fire
 * before the rest of the app finishes loading.
 */
function setupInstallBanner() {
    // ── beforeinstallprompt: browser is ready to install the PWA ──
    window.addEventListener('beforeinstallprompt', (event) => {
        console.log('[app] PWA install prompt available');

        // Stop Chrome from showing its own mini-banner immediately
        event.preventDefault();

        // Keep the event so we can trigger it from our own button
        installPromptEvent = event;

        // Show our custom banner
        document.getElementById('install-banner').classList.remove('hidden');
    });

    // ── appinstalled: user completed the install ──
    window.addEventListener('appinstalled', () => {
        console.log('[app] PWA installed!');
        document.getElementById('install-banner').classList.add('hidden');
        installPromptEvent = null;
        showToast('App installed successfully 🎉', 'success');
    });

    // Buttons inside the banner
    document.getElementById('install-btn').addEventListener('click', triggerInstall);
    document.getElementById('dismiss-install-btn').addEventListener('click', () => {
        document.getElementById('install-banner').classList.add('hidden');
    });
}

/**
 * Show the browser's native "Add to Home Screen" dialog.
 * Can only be called in response to a real user gesture (button click).
 */
async function triggerInstall() {
    if (!installPromptEvent) {
        showToast('Installation is not available right now', 'warning');
        return;
    }

    // Show the browser dialog
    installPromptEvent.prompt();

    // Wait for the user's decision
    const { outcome } = await installPromptEvent.userChoice;
    console.log('[app] Install outcome:', outcome);

    // The event can only be used once — discard it
    installPromptEvent = null;
}

// ============================================================
// 11. SERVICE WORKER REGISTRATION
// ============================================================

/**
 * Register sw.js as this app's service worker.
 * The SW handles offline caching and push notifications.
 * Must be called once on load.
 */
async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
        console.warn('[app] Service workers not supported in this browser');
        return;
    }

    try {
        const reg = await navigator.serviceWorker.register('./sw.js', {
            scope: './', // SW controls everything in this folder and below
        });

        console.log('[app] Service Worker registered, scope:', reg.scope);

        // Listen for background updates
        reg.addEventListener('updatefound', () => {
            console.log('[app] New Service Worker version found — it will activate on next refresh');
        });

    } catch (err) {
        console.error('[app] Service Worker registration failed:', err);
    }
}

// ============================================================
// 12. APP INITIALISATION
// This is the entry point — called once when the page loads.
// ============================================================

/**
 * Seed the database with sample items if it is completely empty.
 * Helps new users see how the app looks right away.
 */
function loadSampleDataIfEmpty() {
    if (getAllItems().length > 0) return; // Already has data — don't overwrite

    const samples = [
        { name: 'Blue Pens',          quantity: 24, threshold: 10, category: 'Stationery',  location: 'Desk Drawer',    notes: 'BIC ballpoint' },
        { name: 'A4 Paper (reams)',    quantity: 3,  threshold: 5,  category: 'Stationery',  location: 'Storage Room',   notes: '80 gsm' },
        { name: 'Laptop Charger',      quantity: 2,  threshold: 1,  category: 'Electronics', location: 'IT Cabinet',     notes: '65W USB-C' },
        { name: 'Coffee Pods',         quantity: 8,  threshold: 10, category: 'Kitchen',     location: 'Kitchen Counter',notes: 'Variety pack' },
        { name: 'Whiteboard Markers',  quantity: 4,  threshold: 5,  category: 'Stationery',  location: 'Conf Room A',    notes: 'Black & blue' },
        { name: 'Hand Sanitiser',      quantity: 1,  threshold: 2,  category: 'Cleaning',    location: 'Reception Desk', notes: '500 ml bottles' },
    ];

    samples.forEach(item => createItem(item));
}

/**
 * Set up the notification permission banner.
 * Shown after a 2-second delay if permission hasn't been decided yet.
 */
function setupNotificationBanner() {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'default')  return; // already granted or denied

    setTimeout(() => {
        document.getElementById('notify-banner').classList.remove('hidden');
    }, 2000);

    document.getElementById('enable-notify-btn').addEventListener('click', requestNotificationPermission);
    document.getElementById('dismiss-notify-btn').addEventListener('click', () => {
        document.getElementById('notify-banner').classList.add('hidden');
    });
}

/**
 * Wire up event listeners that are not handled inline in the HTML.
 */
function setupEventListeners() {
    // Bell button in the header
    document.getElementById('check-stock-btn')
        .addEventListener('click', checkLowStockAndNotify);

    // Close modals when clicking the dark backdrop outside the panel
    document.getElementById('item-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('item-modal')) closeModal();
    });
    document.getElementById('camera-modal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('camera-modal')) closeCamera();
    });
}

/**
 * Main initialisation — runs once when the DOM is ready.
 * (Equivalent to putting code at the bottom of a PHP page.)
 */
async function initApp() {
    console.log('[app] Starting Office Inventory Manager…');

    await registerServiceWorker(); // Must be first — sets up offline + push
    setupInstallBanner();          // Listen for PWA install prompt
    setupNotificationBanner();     // Maybe show the "enable notifications" bar
    setupEventListeners();         // Wire up buttons

    loadSampleDataIfEmpty();       // Populate demo data for first-time users
    renderItems();                 // Draw the inventory list

    console.log('[app] Ready ✅');
}

// DOMContentLoaded fires when the HTML has been parsed.
// Like PHP's end-of-file — everything above is defined, now we run.
window.addEventListener('DOMContentLoaded', initApp);
