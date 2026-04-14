// app.js — Office Inventory Manager (Starter)
// ============================================================
// YOUR TASK: Implement every function marked with YOUR CODE HERE.
// Each function has step-by-step comments explaining what it should do.
//
// Already implemented for you (study these as examples):
//   getCategoryEmoji()   — simple lookup table
//   escapeHtml()         — security helper (like htmlspecialchars in PHP)
//   changeQuantity()     — simple math on an input field
//   closeModal()         — hide a modal
//   removePhoto()        — clear the photo preview
//   showToast()          — show a brief in-app message
//
// You implement everything else!
// ============================================================

'use strict';

// ============================================================
// CONSTANTS & APP STATE
// ============================================================

const STORAGE_KEY       = 'office-inventory'; // Key used with localStorage
const DEFAULT_THRESHOLD = 5;                  // Default low-stock alert level

// These variables track what the app is currently doing.
let currentPhotoData   = null;  // Base64 image for item being added/edited
let editingItemId      = null;  // ID of item being edited (null = adding new)
let cameraStream       = null;  // The live camera video stream
let installPromptEvent = null;  // Saved browser install event
let toastTimer         = null;  // Timer to cancel existing toast

// ============================================================
// SECTION 1: LOCAL STORAGE
// localStorage stores data as key → string pairs.
// Data survives page refresh and browser restart.
// ============================================================

/**
 * Get all inventory items from localStorage.
 *
 * TODO:
 *   1. Read stored value: localStorage.getItem(STORAGE_KEY)
 *   2. If nothing stored, return an empty array: []
 *   3. Otherwise parse the JSON string and return the array
 *      Hint: JSON.parse(string)
 *
 * @returns {Array}
 */
function getAllItems() {
    // YOUR CODE HERE
    return [];
}

/**
 * Save the full items array to localStorage.
 *
 * TODO:
 *   1. Convert items to a JSON string: JSON.stringify(items)
 *   2. Store it: localStorage.setItem(STORAGE_KEY, jsonString)
 *
 * @param {Array} items
 */
function saveAllItems(items) {
    // YOUR CODE HERE
}

/**
 * Find one item by its unique ID.
 *
 * TODO:
 *   1. Get all items with getAllItems()
 *   2. Return the item whose .id matches the given id
 *      Hint: items.find(item => item.id === id)
 *
 * @param {string} id
 * @returns {Object|undefined}
 */
function findItemById(id) {
    // YOUR CODE HERE
}

/**
 * Add a new item to localStorage.
 *
 * TODO:
 *   1. Get current items with getAllItems()
 *   2. Build a new item object from data, and add:
 *        id:        Date.now().toString()
 *        createdAt: new Date().toISOString()
 *        updatedAt: new Date().toISOString()
 *   3. Push to the array: items.push(newItem)
 *   4. Save with saveAllItems(items)
 *   5. Return the new item
 *
 * @param {Object} data - { name, quantity, threshold, category, location, notes, photo }
 * @returns {Object}
 */
function createItem(data) {
    // YOUR CODE HERE
}

/**
 * Update an existing item.
 *
 * TODO:
 *   1. Get all items
 *   2. Find the index: items.findIndex(item => item.id === id)
 *   3. If index === -1, log a warning and return null
 *   4. Merge old + new data using spread:
 *        items[index] = { ...items[index], ...changes, updatedAt: new Date().toISOString() }
 *   5. Save and return the updated item
 *
 * @param {string} id
 * @param {Object} changes
 * @returns {Object|null}
 */
function updateItem(id, changes) {
    // YOUR CODE HERE
}

/**
 * Delete one item from localStorage.
 *
 * TODO:
 *   1. Get all items
 *   2. Filter out the deleted one: items.filter(item => item.id !== id)
 *   3. Save the filtered array with saveAllItems()
 *
 * @param {string} id
 */
function deleteItemById(id) {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 2: NOTIFICATIONS
// ============================================================

/**
 * Ask the user for permission to show OS notifications.
 * IMPORTANT: must be triggered by a user gesture (button click).
 *
 * TODO:
 *   1. If 'Notification' not in window → showToast error, return false
 *   2. If Notification.permission === 'granted' → return true
 *   3. If Notification.permission === 'denied'  → showToast warning, return false
 *   4. Call: const result = await Notification.requestPermission()
 *   5. If result === 'granted' → showToast success, return true
 *   6. Else → showToast warning, return false
 *
 * @returns {Promise<boolean>}
 */
async function requestNotificationPermission() {
    // YOUR CODE HERE
    return false;
}

/**
 * Show a notification via the service worker.
 *
 * TODO:
 *   1. If Notification.permission !== 'granted', return early
 *   2. Get active SW: const reg = await navigator.serviceWorker.ready
 *   3. Call: reg.showNotification(title, { body, icon: './icons/icon-192.png', tag })
 *   4. Wrap in try/catch; fallback to: new Notification(title, { body })
 *
 * @param {string} title
 * @param {string} body
 * @param {string} tag
 */
async function showNotification(title, body, tag = 'inventory') {
    // YOUR CODE HERE
}

/**
 * Check all items and notify for any that are low in stock.
 * Called when user taps the 🔔 bell button.
 *
 * TODO:
 *   1. Get all items, filter where quantity <= threshold
 *   2. If none low → showToast success and return
 *   3. If permission not granted, request it; return if refused
 *   4. If 1 item low → showNotification with its name and quantity
 *   5. If multiple → join names and show one combined notification
 *   6. showToast how many items need restocking
 */
async function checkLowStockAndNotify() {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 3: CAMERA
// ============================================================

/**
 * Open the camera modal and start the live video feed.
 *
 * TODO:
 *   1. Check support: if (!navigator.mediaDevices?.getUserMedia) → error, return
 *   2. Show the camera modal (remove 'hidden' from #camera-modal)
 *   3. Request camera: cameraStream = await navigator.mediaDevices.getUserMedia({
 *          video: { facingMode: 'environment' }, audio: false })
 *   4. Connect stream: document.getElementById('camera-video').srcObject = cameraStream
 *   5. Catch errors: NotAllowedError, NotFoundError → showToast
 */
async function openCamera() {
    // YOUR CODE HERE
}

/**
 * Stop the camera and close the modal.
 *
 * TODO:
 *   1. If cameraStream exists: cameraStream.getTracks().forEach(t => t.stop())
 *      then set cameraStream = null
 *   2. Clear video: document.getElementById('camera-video').srcObject = null
 *   3. Hide modal: add 'hidden' to #camera-modal
 */
function closeCamera() {
    // YOUR CODE HERE
}

/**
 * Capture the current video frame as a JPEG image.
 *
 * TODO:
 *   1. Get video element
 *   2. Create canvas: document.createElement('canvas')
 *   3. Set canvas.width = video.videoWidth, canvas.height = video.videoHeight
 *   4. Draw frame: canvas.getContext('2d').drawImage(video, 0, 0)
 *   5. Convert: const photoData = canvas.toDataURL('image/jpeg', 0.78)
 *   6. Call setPhotoPreview(photoData), closeCamera(), showToast
 */
function capturePhoto() {
    // YOUR CODE HERE
}

/**
 * Click the hidden file input to open the gallery picker.
 *
 * TODO: document.getElementById('file-input').click()
 */
function openFilePicker() {
    // YOUR CODE HERE
}

/**
 * Handle a file chosen from the gallery.
 *
 * TODO:
 *   1. const file = event.target.files[0]; if (!file) return
 *   2. Check type: if (!file.type.startsWith('image/')) → showToast error
 *   3. const reader = new FileReader()
 *   4. reader.onload = (e) => { setPhotoPreview(e.target.result); showToast(...) }
 *   5. reader.readAsDataURL(file)
 *   6. Reset input: event.target.value = ''
 *
 * @param {Event} event
 */
function handleFileUpload(event) {
    // YOUR CODE HERE
}

/**
 * Update the photo preview box and save the base64 string.
 *
 * TODO:
 *   1. currentPhotoData = dataUrl
 *   2. Set #photo-preview innerHTML to <img src="${dataUrl}" alt="Item photo">
 *   3. Show the Remove button: document.getElementById('remove-photo-btn').style.display = 'block'
 *
 * @param {string} dataUrl
 */
function setPhotoPreview(dataUrl) {
    // YOUR CODE HERE
}

// ── Already implemented — study as an example ──
function removePhoto() {
    currentPhotoData = null;
    document.getElementById('photo-preview').innerHTML =
        '<span class="photo-placeholder">📷 No photo</span>';
    document.getElementById('remove-photo-btn').style.display = 'none';
}

// ============================================================
// SECTION 4: GEOLOCATION
// ============================================================

/**
 * Fill the Location field with the device's GPS coordinates.
 *
 * TODO:
 *   1. if (!navigator.geolocation) → showToast error, return
 *   2. showToast('Detecting location…')
 *   3. navigator.geolocation.getCurrentPosition(
 *          successFn, errorFn, { enableHighAccuracy: true, timeout: 10000 })
 *
 *   Success: position → lat/lng → set #item-location value → showToast
 *   Error:   err.code === err.PERMISSION_DENIED → showToast "access denied"
 */
function getGPSLocation() {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 5: UI — RENDERING
// ============================================================

/**
 * Re-render the items grid.
 *
 * TODO:
 *   1. If itemsToShow is null → call getAllItems()
 *   2. If items.length === 0 → clear container, show #empty-state
 *   3. Otherwise → hide #empty-state, set container.innerHTML using
 *        items.map(buildItemCardHTML).join('')
 *   4. Always call renderStats(getAllItems())
 *
 * @param {Array|null} itemsToShow
 */
function renderItems(itemsToShow = null) {
    // YOUR CODE HERE
}

/**
 * Build the HTML string for one item card.
 *
 * TODO:
 *   1. isLow = item.quantity <= item.threshold
 *   2. photoHTML: <img> if item.photo exists, else <div class="item-photo-placeholder">
 *      Use getCategoryEmoji(item.category) for placeholder emoji
 *   3. Quantity badge: class="item-qty qty-low" (⚠️) or "item-qty qty-ok" (✓)
 *   4. Card: add class="item-card low-stock" when isLow
 *   5. Include Edit and Delete buttons calling openEditModal / confirmDelete
 *   IMPORTANT: wrap all user text in escapeHtml()
 *
 * @param {Object} item
 * @returns {string} HTML
 */
function buildItemCardHTML(item) {
    // YOUR CODE HERE
    return '';
}

/**
 * Render the stats bar (total items, low stock, total units).
 *
 * TODO:
 *   1. Count totals from allItems
 *   2. Build 3 .stat-card divs and set as innerHTML of #stats-bar
 *   3. Low Stock number should be red (var(--danger)) when > 0
 *
 * @param {Array} allItems
 */
function renderStats(allItems) {
    // YOUR CODE HERE
}

// ── Already implemented — study as an example ──
function getCategoryEmoji(category) {
    const map = {
        Electronics: '💻', Stationery: '✏️', Furniture: '🪑',
        Kitchen: '☕', Cleaning: '🧹', Other: '📦',
    };
    return map[category] || '📦';
}

// ── Already implemented — security example (like htmlspecialchars in PHP) ──
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ============================================================
// SECTION 6: MODALS
// ============================================================

/**
 * Open the Add Item modal with a blank form.
 *
 * TODO:
 *   1. editingItemId = null; currentPhotoData = null
 *   2. Set modal title to 'Add Item'
 *   3. Reset form, clear #item-id, set quantity=1, threshold=DEFAULT_THRESHOLD
 *   4. Call removePhoto()
 *   5. Remove 'hidden' from #item-modal
 *   6. Focus #item-name after 120ms delay
 */
function openAddModal() {
    // YOUR CODE HERE
}

/**
 * Open the Edit Item modal pre-filled with existing data.
 *
 * TODO:
 *   1. findItemById(id) — if not found, showToast error and return
 *   2. editingItemId = id; currentPhotoData = item.photo
 *   3. Set modal title to 'Edit Item'
 *   4. Fill ALL form fields with item's values
 *   5. If item.photo → setPhotoPreview(item.photo), else removePhoto()
 *   6. Show the modal
 *
 * @param {string} id
 */
function openEditModal(id) {
    // YOUR CODE HERE
}

// ── Already implemented — study as an example ──
function closeModal() {
    document.getElementById('item-modal').classList.add('hidden');
    editingItemId    = null;
    currentPhotoData = null;
}

// ============================================================
// SECTION 7: FORM HANDLING
// ============================================================

/**
 * Handle form submit (both Add and Edit).
 *
 * TODO:
 *   1. event.preventDefault() — stops page reload
 *   2. Read all form fields into a formData object
 *   3. Validate name (not empty) and quantity (number >= 0)
 *   4. if editingItemId → updateItem(); else → createItem()
 *   5. showToast success, closeModal(), renderItems()
 *   6. If saved item is already low stock, checkLowStockAndNotify() after 800ms
 *
 * @param {Event} event
 */
function handleFormSubmit(event) {
    // YOUR CODE HERE
}

// ── Already implemented — study as an example ──
function changeQuantity(delta) {
    const input = document.getElementById('item-quantity');
    const current = parseInt(input.value, 10) || 0;
    input.value = Math.max(0, current + delta);
}

/**
 * Filter displayed items by search text and category dropdown.
 *
 * TODO:
 *   1. Read #search-input value (lowercase + trim) and #category-filter value
 *   2. Start with getAllItems()
 *   3. If search query → filter items where name/location/notes includes query
 *   4. If category → filter where item.category matches
 *   5. renderItems(filteredItems)
 */
function handleSearch() {
    // YOUR CODE HERE
}

/**
 * Confirm then delete an item.
 *
 * TODO:
 *   1. if (window.confirm(`Delete "${name}"?\nThis cannot be undone.`))
 *   2. deleteItemById(id), renderItems(), showToast
 *
 * @param {string} id
 * @param {string} name
 */
function confirmDelete(id, name) {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 8: TOAST — Already implemented, study this example
// ============================================================
function showToast(message, type = '') {
    const toast = document.getElementById('toast');
    if (toastTimer) clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className   = `toast ${type}`.trim();
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ============================================================
// SECTION 9: PWA INSTALL BANNER
// ============================================================

/**
 * Set up the PWA install lifecycle listeners.
 *
 * TODO:
 *   1. window.addEventListener('beforeinstallprompt', (event) => {
 *          event.preventDefault()            — stop browser's own banner
 *          installPromptEvent = event        — save for our button
 *          show #install-banner              — remove 'hidden'
 *      })
 *   2. window.addEventListener('appinstalled', () => {
 *          hide banner, installPromptEvent = null, showToast success
 *      })
 *   3. #install-btn click → triggerInstall()
 *   4. #dismiss-install-btn click → add 'hidden' to banner
 */
function setupInstallBanner() {
    // YOUR CODE HERE
}

/**
 * Show the browser's native install dialog.
 *
 * TODO:
 *   1. If installPromptEvent is null → showToast warning, return
 *   2. installPromptEvent.prompt()
 *   3. await installPromptEvent.userChoice
 *   4. installPromptEvent = null  (can only be used once)
 */
async function triggerInstall() {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 10: SERVICE WORKER REGISTRATION
// ============================================================

/**
 * Register sw.js as the service worker.
 *
 * TODO:
 *   1. if (!('serviceWorker' in navigator)) return
 *   2. await navigator.serviceWorker.register('./sw.js', { scope: './' })
 *   3. Log the registration scope on success
 *   4. Wrap in try/catch and log errors
 */
async function registerServiceWorker() {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 11: NOTIFICATION BANNER SETUP
// ============================================================

/**
 * Show the "enable notifications" banner if not yet decided.
 *
 * TODO:
 *   1. if (!('Notification' in window)) return
 *   2. if (Notification.permission !== 'default') return
 *   3. After 2 seconds, remove 'hidden' from #notify-banner
 *   4. #enable-notify-btn click → requestNotificationPermission()
 *   5. #dismiss-notify-btn click → add 'hidden' to banner
 */
function setupNotificationBanner() {
    // YOUR CODE HERE
}

// ============================================================
// SECTION 12: SEED DATA & INIT
// ============================================================

/**
 * Add sample items if the inventory is completely empty.
 *
 * TODO:
 *   1. if (getAllItems().length > 0) return
 *   2. Define an array of sample objects
 *   3. samples.forEach(item => createItem(item))
 */
function loadSampleDataIfEmpty() {
    // YOUR CODE HERE
}

/**
 * Wire up event listeners not handled inline in the HTML.
 *
 * TODO:
 *   1. #check-stock-btn → checkLowStockAndNotify()
 *   2. #item-modal click on backdrop (event.target === modal itself) → closeModal()
 *   3. #camera-modal click on backdrop → closeCamera()
 */
function setupEventListeners() {
    // YOUR CODE HERE
}

/**
 * App entry point — runs once when the page loads.
 *
 * TODO (in this order):
 *   1. await registerServiceWorker()
 *   2. setupInstallBanner()
 *   3. setupNotificationBanner()
 *   4. setupEventListeners()
 *   5. loadSampleDataIfEmpty()
 *   6. renderItems()
 */
async function initApp() {
    console.log('[app] Starting...');

    // YOUR CODE HERE

    console.log('[app] Ready ✅');
}

window.addEventListener('DOMContentLoaded', initApp);
