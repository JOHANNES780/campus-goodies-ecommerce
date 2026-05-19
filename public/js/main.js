/**
 * Campus Goodies E-commerce - Main JavaScript
 * Assignment 3: Implementation
 * Handles UI interactions, cart operations, and notifications
 */

// Toast notification system
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    toast.innerHTML = `
        <i class="fas ${icons[type] || icons.info}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Mobile menu toggle
function initMobileMenu() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');

    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }
}

// Logout function
function logout() {
    fetch('/api/auth/logout', { method: 'POST' })
        .then(() => {
            showToast('Logged out successfully', 'success');
            setTimeout(() => window.location.href = '/', 1000);
        })
        .catch(() => {
            window.location.href = '/';
        });
}

// Update cart badge
function updateCartBadge() {
    fetch('/api/cart')
        .then(res => {
            if (!res.ok) throw new Error('Not authenticated');
            return res.json();
        })
        .then(data => {
            const badge = document.getElementById('cartBadge');
            if (badge) {
                badge.textContent = data.count || 0;
                badge.style.display = data.count > 0 ? 'flex' : 'none';
            }
        })
        .catch(() => {
            // User not logged in, hide badge
            const badge = document.getElementById('cartBadge');
            if (badge) badge.style.display = 'none';
        });
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    updateCartBadge();
});

// Export functions for use in other scripts
window.showToast = showToast;
window.logout = logout;
window.updateCartBadge = updateCartBadge;
