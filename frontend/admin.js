// Admin Panel JavaScript
class PortfolioAdmin {
    constructor() {
        this.images = [];
        this.selectedImages = new Set();
        this.currentEditingImage = null;
        this.preferredCategory = null; // For template uploads
        this.authToken = localStorage.getItem('authToken');
        this.settings = {
            imageQuality: 'medium',
            autoResize: true,
            maxFileSize: 10 // MB
        };
        
        this.init();
    }
    
    init() {
        this.checkAuthentication();
        this.setupEventListeners();
        this.loadSettings();
    }
    
    setupEventListeners() {
        // File upload
        const uploadArea = document.getElementById('uploadArea');
        const imageInput = document.getElementById('imageInput');
        
        uploadArea.addEventListener('click', () => imageInput.click());
        uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        uploadArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
        uploadArea.addEventListener('drop', this.handleDrop.bind(this));
        
        imageInput.addEventListener('change', this.handleFileSelect.bind(this));
        
        // Category filter
        document.getElementById('categoryFilter').addEventListener('change', this.filterImages.bind(this));
        
        // Image form
        document.getElementById('imageForm').addEventListener('submit', this.handleImageFormSubmit.bind(this));
        
        // Settings
        document.getElementById('imageQuality').addEventListener('change', this.updateSettings.bind(this));
        document.getElementById('autoResize').addEventListener('change', this.updateSettings.bind(this));
        document.getElementById('maxFileSize').addEventListener('change', this.updateSettings.bind(this));
        
        // Bulk delete
        document.querySelector('.bulk-delete-btn').addEventListener('click', this.bulkDelete.bind(this));
        
        // Template buttons
        document.querySelectorAll('.template-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.currentTarget.dataset.category;
                this.setUploadCategory(category);
                document.getElementById('imageInput').click();
            });
        });
    }

    // Authentication methods
    checkAuthentication() {
        if (!this.authToken) {
            this.showLoginModal();
        } else {
            this.loadImages();
            this.updateStats();
        }
    }

    showLoginModal() {
        const modal = document.createElement('div');
        modal.className = 'login-modal';
        modal.innerHTML = `
            <div class="login-content">
                <h2>Admin Login</h2>
                <form id="loginForm">
                    <div class="form-group">
                        <label for="username">Username</label>
                        <input type="text" id="username" name="username" required>
                    </div>
                    <div class="form-group">
                        <label for="password">Password</label>
                        <input type="password" id="password" name="password" required>
                    </div>
                    <button type="submit" class="login-btn">Login</button>
                </form>
                <div class="login-info">
                    <p><strong>Default credentials:</strong></p>
                    <p>Username: admin</p>
                    <p>Password: admin123</p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('loginForm').addEventListener('submit', this.handleLogin.bind(this));
    }

    async handleLogin(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const credentials = {
            username: formData.get('username'),
            password: formData.get('password')
        };

        try {
            const response = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(credentials)
            });

            const data = await response.json();

            if (response.ok) {
                this.authToken = data.token;
                localStorage.setItem('authToken', this.authToken);
                document.querySelector('.login-modal').remove();
                this.loadImages();
                this.updateStats();
                this.showToast('Login successful', 'success');
            } else {
                this.showToast(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            this.showToast('Network error. Please check if the server is running.', 'error');
        }
    }

    // API methods
    async apiRequest(url, options = {}) {
        const baseUrl = 'http://localhost:3000';
        const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.authToken}`
            }
        };

        const response = await fetch(fullUrl, { ...defaultOptions, ...options });
        
        if (response.status === 401) {
            localStorage.removeItem('authToken');
            this.authToken = null;
            this.showLoginModal();
            throw new Error('Authentication required');
        }

        return response;
    }

    async loadImages() {
        try {
            const response = await this.apiRequest('/api/portfolio');
            if (response.ok) {
                this.images = await response.json();
                this.renderImages();
            } else {
                throw new Error('Failed to load images');
            }
        } catch (error) {
            console.error('Error loading images:', error);
            this.showToast('Failed to load images', 'error');
        }
    }

    async updateStats() {
        try {
            const response = await this.apiRequest('/api/portfolio/stats');
            if (response.ok) {
                const stats = await response.json();
                document.getElementById('totalImages').textContent = stats.total;
                document.getElementById('constructionImages').textContent = stats.construction;
                document.getElementById('renovationImages').textContent = stats.renovation;
                document.getElementById('interiorImages').textContent = stats.interior;
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }
    
    // File Upload Methods
    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }
    
    handleDragLeave(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files);
        this.processFiles(files);
    }
    
    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.processFiles(files);
    }
    
    processFiles(files) {
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length === 0) {
            this.showToast('Please select valid image files', 'error');
            return;
        }
        
        // Check file sizes
        const maxSize = this.settings.maxFileSize * 1024 * 1024; // Convert to bytes
        const oversizedFiles = imageFiles.filter(file => file.size > maxSize);
        
        if (oversizedFiles.length > 0) {
            this.showToast(`Some files exceed ${this.settings.maxFileSize}MB limit`, 'warning');
        }
        
        const validFiles = imageFiles.filter(file => file.size <= maxSize);
        this.uploadImages(validFiles);
    }
    
    async uploadImages(files) {
        const progressContainer = document.getElementById('uploadProgress');
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        const progressCounter = document.getElementById('progressCounter');
        
        progressContainer.style.display = 'block';
        progressCounter.textContent = `0 / ${files.length}`;
        
        // Initialize progress steps
        this.updateProgressStep(1, 'active');
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const progress = ((i + 1) / files.length) * 100;
            
            progressFill.style.width = `${progress}%`;
            progressCounter.textContent = `${i + 1} / ${files.length}`;
            progressText.textContent = `Uploading ${file.name}...`;
            
            try {
                // Step 1: Prepare form data
                this.updateProgressStep(1, 'active');
                const formData = new FormData();
                formData.append('image', file);
                
                // Auto-generate title and location from filename
                const title = this.extractTitleFromFilename(file.name);
                const location = this.suggestLocation(file.name);
                const category = this.preferredCategory || await this.analyzeImageCategory(file);
                
                formData.append('title', title);
                formData.append('location', location);
                formData.append('category', category);
                formData.append('description', this.generateDescription(category));
                
                // Step 2: Upload to server
                this.updateProgressStep(2, 'active');
                progressText.textContent = `Uploading ${file.name}...`;
                
                const response = await this.apiRequest('/api/portfolio', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.authToken}`
                    },
                    body: formData
                });
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Upload failed');
                }
                
                // Step 3: Complete
                this.updateProgressStep(3, 'active');
                progressText.textContent = `Processing ${file.name}...`;
                await this.delay(500);
                
                // Step 4: Finalize
                this.updateProgressStep(4, 'active');
                progressText.textContent = `Finalizing ${file.name}...`;
                
                // Mark steps as completed
                this.updateProgressStep(1, 'completed');
                this.updateProgressStep(2, 'completed');
                this.updateProgressStep(3, 'completed');
                this.updateProgressStep(4, 'completed');
                
            } catch (error) {
                console.error('Error uploading image:', error);
                this.showToast(`Failed to upload ${file.name}: ${error.message}`, 'error');
            }
        }
        
        // Final success message
        progressText.textContent = `Successfully processed ${files.length} image(s)!`;
        await this.delay(1000);
        
        progressContainer.style.display = 'none';
        this.updateStats();
        this.loadImages(); // Reload images from server
        this.showToast(`Successfully uploaded ${files.length} image(s)`, 'success');
        
        // Reset file input and preferred category
        document.getElementById('imageInput').value = '';
        this.preferredCategory = null;
    }
    
    async processImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const img = new Image();
                
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    let { width, height } = this.calculateDimensions(img.width, img.height);
                    
                    canvas.width = width;
                    canvas.height = height;
                    
                    ctx.drawImage(img, 0, 0, width, height);
                    
                    const quality = this.getQualityValue();
                    const dataUrl = canvas.toDataURL('image/jpeg', quality);
                    
                    resolve(dataUrl);
                };
                
                img.onerror = () => reject(new Error('Invalid image file'));
                img.src = e.target.result;
            };
            
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });
    }
    
    calculateDimensions(originalWidth, originalHeight) {
        if (!this.settings.autoResize) {
            return { width: originalWidth, height: originalHeight };
        }
        
        const maxWidth = 1200;
        const maxHeight = 800;
        
        let width = originalWidth;
        let height = originalHeight;
        
        if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
        }
        
        if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
        }
        
        return { width: Math.round(width), height: Math.round(height) };
    }
    
    getQualityValue() {
        switch (this.settings.imageQuality) {
            case 'high': return 0.9;
            case 'medium': return 0.7;
            case 'low': return 0.5;
            default: return 0.7;
        }
    }
    
    extractTitleFromFilename(filename) {
        return filename
            .replace(/\.[^/.]+$/, '') // Remove extension
            .replace(/[-_]/g, ' ') // Replace dashes and underscores with spaces
            .replace(/\b\w/g, l => l.toUpperCase()); // Capitalize words
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    // Progress tracking methods
    updateProgressStep(stepNumber, status) {
        const step = document.getElementById(`step${stepNumber}`);
        if (step) {
            step.className = `step ${status}`;
        }
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    // Smart categorization based on filename and content analysis
    async analyzeImageCategory(file, imageData) {
        const filename = file.name.toLowerCase();
        
        // Analyze filename for keywords
        const constructionKeywords = ['construction', 'build', 'foundation', 'structure', 'frame', 'roof', 'site', 'excavation', 'concrete', 'steel'];
        const renovationKeywords = ['renovation', 'renovate', 'remodel', 'upgrade', 'restore', 'refurbish', 'before', 'after', 'improvement'];
        const interiorKeywords = ['interior', 'design', 'decor', 'furniture', 'finish', 'paint', 'flooring', 'kitchen', 'bathroom', 'living'];
        
        let category = 'construction'; // default
        let score = { construction: 0, renovation: 0, interior: 0 };
        
        // Score based on filename
        constructionKeywords.forEach(keyword => {
            if (filename.includes(keyword)) score.construction += 2;
        });
        
        renovationKeywords.forEach(keyword => {
            if (filename.includes(keyword)) score.renovation += 2;
        });
        
        interiorKeywords.forEach(keyword => {
            if (filename.includes(keyword)) score.interior += 2;
        });
        
        // Additional analysis based on file size and dimensions
        const img = new Image();
        return new Promise((resolve) => {
            img.onload = () => {
                // Analyze image dimensions and aspect ratio
                const aspectRatio = img.width / img.height;
                const totalPixels = img.width * img.height;
                
                // Interior images tend to be more square/portrait
                if (aspectRatio < 1.2 && aspectRatio > 0.8) {
                    score.interior += 1;
                }
                
                // Construction images often have wider aspect ratios
                if (aspectRatio > 1.5) {
                    score.construction += 1;
                }
                
                // High resolution might indicate detailed interior work
                if (totalPixels > 2000000) {
                    score.interior += 0.5;
                }
                
                // Determine category with highest score
                if (score.renovation > score.construction && score.renovation > score.interior) {
                    category = 'renovation';
                } else if (score.interior > score.construction && score.interior > score.renovation) {
                    category = 'interior';
                }
                
                resolve(category);
            };
            img.src = imageData;
        });
    }
    
    suggestLocation(filename) {
        const locationKeywords = {
            'downtown': ['downtown', 'city', 'urban', 'metro'],
            'suburban': ['suburb', 'residential', 'neighborhood', 'home'],
            'commercial': ['office', 'business', 'commercial', 'retail'],
            'industrial': ['industrial', 'warehouse', 'factory', 'plant']
        };
        
        const lowerFilename = filename.toLowerCase();
        
        for (const [location, keywords] of Object.entries(locationKeywords)) {
            if (keywords.some(keyword => lowerFilename.includes(keyword))) {
                return location.charAt(0).toUpperCase() + location.slice(1) + ' District';
            }
        }
        
        return 'Project Location';
    }
    
    generateDescription(category) {
        const descriptions = {
            construction: 'New construction project showcasing modern building techniques and quality craftsmanship.',
            renovation: 'Renovation project transforming existing space with innovative design solutions.',
            interior: 'Interior design project creating beautiful and functional living spaces.'
        };
        
        return descriptions[category] || 'Professional project demonstrating expertise and attention to detail.';
    }
    
    setUploadCategory(category) {
        this.preferredCategory = category;
        this.showToast(`Upload mode set to: ${category.charAt(0).toUpperCase() + category.slice(1)}`, 'info');
    }
    
    // Image Management Methods (now handled by API)
    
    renderImages() {
        const grid = document.getElementById('imagesGrid');
        const filter = document.getElementById('categoryFilter').value;
        
        let filteredImages = this.images;
        if (filter !== 'all') {
            filteredImages = this.images.filter(img => img.category === filter);
        }
        
        grid.innerHTML = filteredImages.map(image => this.createImageCard(image)).join('');
        
        // Add event listeners to new cards
        this.attachImageCardListeners();
    }
    
    createImageCard(image) {
        return `
            <div class="image-card" data-id="${image.id}">
                <input type="checkbox" class="image-checkbox" data-id="${image.id}">
                <div class="image-preview">
                    <img src="${image.thumbnail_url || image.image_url}" alt="${image.title}">
                    <div class="image-overlay">
                        <div class="overlay-actions">
                            <button class="overlay-btn edit-btn" onclick="admin.editImage('${image.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="overlay-btn delete-btn" onclick="admin.deleteImage('${image.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="image-info">
                    <div class="image-title">${image.title}</div>
                    <div class="image-location">${image.location || 'No location set'}</div>
                    <span class="image-category category-${image.category}">${image.category}</span>
                </div>
            </div>
        `;
    }
    
    attachImageCardListeners() {
        // Checkbox listeners
        document.querySelectorAll('.image-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const imageId = e.target.dataset.id;
                if (e.target.checked) {
                    this.selectedImages.add(imageId);
                } else {
                    this.selectedImages.delete(imageId);
                }
                this.updateBulkDeleteButton();
            });
        });
        
        // Card selection listeners
        document.querySelectorAll('.image-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.type === 'checkbox' || e.target.closest('.overlay-actions')) {
                    return;
                }
                
                const imageId = card.dataset.id;
                const checkbox = card.querySelector('.image-checkbox');
                
                if (this.selectedImages.has(imageId)) {
                    this.selectedImages.delete(imageId);
                    checkbox.checked = false;
                    card.classList.remove('selected');
                } else {
                    this.selectedImages.add(imageId);
                    checkbox.checked = true;
                    card.classList.add('selected');
                }
                
                this.updateBulkDeleteButton();
            });
        });
    }
    
    updateBulkDeleteButton() {
        const button = document.querySelector('.bulk-delete-btn');
        button.disabled = this.selectedImages.size === 0;
        button.textContent = this.selectedImages.size > 0 
            ? `Delete Selected (${this.selectedImages.size})` 
            : 'Delete Selected';
    }
    
    // Image Actions
    editImage(imageId) {
        const image = this.images.find(img => img.id == imageId);
        if (!image) return;
        
        this.currentEditingImage = image;
        
        document.getElementById('modalImage').src = image.image_url;
        document.getElementById('imageTitle').value = image.title;
        document.getElementById('imageLocation').value = image.location;
        document.getElementById('imageCategory').value = image.category;
        document.getElementById('imageDescription').value = image.description || '';
        
        document.getElementById('imageModal').classList.add('show');
    }
    
    async deleteImage(imageId) {
        if (confirm('Are you sure you want to delete this image?')) {
            try {
                const response = await this.apiRequest(`/api/portfolio/${imageId}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    this.selectedImages.delete(imageId.toString());
                    this.updateStats();
                    this.loadImages();
                    this.updateBulkDeleteButton();
                    this.showToast('Image deleted successfully', 'success');
                } else {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Delete failed');
                }
            } catch (error) {
                this.showToast(`Failed to delete image: ${error.message}`, 'error');
            }
        }
    }
    
    async bulkDelete() {
        if (this.selectedImages.size === 0) return;
        
        if (confirm(`Are you sure you want to delete ${this.selectedImages.size} selected image(s)?`)) {
            try {
                const response = await this.apiRequest('/api/portfolio/bulk-delete', {
                    method: 'POST',
                    body: JSON.stringify({ ids: Array.from(this.selectedImages) })
                });
                
                if (response.ok) {
                    const data = await response.json();
                    this.selectedImages.clear();
                    this.updateStats();
                    this.loadImages();
                    this.updateBulkDeleteButton();
                    this.showToast(data.message, 'success');
                } else {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Bulk delete failed');
                }
            } catch (error) {
                this.showToast(`Failed to delete images: ${error.message}`, 'error');
            }
        }
    }
    
    async handleImageFormSubmit(e) {
        e.preventDefault();
        
        if (!this.currentEditingImage) return;
        
        const formData = new FormData(e.target);
        const updates = {
            title: formData.get('title'),
            location: formData.get('location'),
            category: formData.get('category'),
            description: formData.get('description')
        };
        
        // Validate required fields
        if (!updates.title || !updates.location || !updates.category) {
            this.showToast('Please fill in all required fields', 'error');
            return;
        }
        
        try {
            const response = await this.apiRequest(`/api/portfolio/${this.currentEditingImage.id}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            
            if (response.ok) {
                this.updateStats();
                this.loadImages();
                this.closeModal();
                this.showToast('Image updated successfully', 'success');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Update failed');
            }
        } catch (error) {
            this.showToast(`Failed to update image: ${error.message}`, 'error');
        }
    }
    
    closeModal() {
        document.getElementById('imageModal').classList.remove('show');
        this.currentEditingImage = null;
    }
    
    // Filtering
    filterImages() {
        this.renderImages();
    }
    
    // Statistics
    updateStats() {
        const total = this.images.length;
        const construction = this.images.filter(img => img.category === 'construction').length;
        const renovation = this.images.filter(img => img.category === 'renovation').length;
        const interior = this.images.filter(img => img.category === 'interior').length;
        
        document.getElementById('totalImages').textContent = total;
        document.getElementById('constructionImages').textContent = construction;
        document.getElementById('renovationImages').textContent = renovation;
        document.getElementById('interiorImages').textContent = interior;
    }
    
    // Settings
    loadSettings() {
        const saved = localStorage.getItem('adminSettings');
        if (saved) {
            this.settings = { ...this.settings, ...JSON.parse(saved) };
        }
        
        document.getElementById('imageQuality').value = this.settings.imageQuality;
        document.getElementById('autoResize').checked = this.settings.autoResize;
        document.getElementById('maxFileSize').value = this.settings.maxFileSize;
    }
    
    updateSettings() {
        this.settings.imageQuality = document.getElementById('imageQuality').value;
        this.settings.autoResize = document.getElementById('autoResize').checked;
        this.settings.maxFileSize = parseInt(document.getElementById('maxFileSize').value);
        
        localStorage.setItem('adminSettings', JSON.stringify(this.settings));
        this.showToast('Settings saved', 'success');
    }
    
    // Utility Methods
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        
        toast.innerHTML = `
            <i class="toast-icon ${icons[type]}"></i>
            <span class="toast-message">${message}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
    
    // Export/Import functionality
    exportData() {
        const data = {
            images: this.images,
            settings: this.settings,
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Data exported successfully', 'success');
    }
    
    importData(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.images && Array.isArray(data.images)) {
                    this.images = data.images;
                    this.saveImages();
                    this.updateStats();
                    this.renderImages();
                    this.showToast('Data imported successfully', 'success');
                } else {
                    throw new Error('Invalid data format');
                }
            } catch (error) {
                this.showToast('Failed to import data: Invalid file format', 'error');
            }
        };
        
        reader.readAsText(file);
    }
}

// Global functions for HTML onclick handlers
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('authToken');
        window.location.href = 'index.html';
    }
}

function closeModal() {
    admin.closeModal();
}

function bulkDelete() {
    admin.bulkDelete();
}

// Initialize admin panel when DOM is loaded
let admin;
document.addEventListener('DOMContentLoaded', function() {
    admin = new PortfolioAdmin();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Escape key closes modal
        if (e.key === 'Escape') {
            closeModal();
        }
        
        // Ctrl+A selects all images
        if (e.ctrlKey && e.key === 'a' && !e.target.matches('input, textarea')) {
            e.preventDefault();
            admin.selectAllImages();
        }
        
        // Delete key deletes selected images
        if (e.key === 'Delete' && admin.selectedImages.size > 0) {
            bulkDelete();
        }
    });
    
    console.log('Portfolio Admin Panel loaded successfully!');
});

// Global functions for backup and export
function exportData() {
    const admin = window.portfolioAdmin;
    if (!admin || admin.images.length === 0) {
        alert('No data to export');
        return;
    }
    
    const dataStr = JSON.stringify(admin.images, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    const url = URL.createObjectURL(dataBlob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    admin.showToast('Portfolio data exported successfully', 'success');
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                const admin = window.portfolioAdmin;
                
                if (data && Array.isArray(data)) {
                    admin.images = data;
                    admin.saveImages();
                    admin.updateStats();
                    admin.renderImages();
                    admin.showToast('Portfolio data imported successfully', 'success');
                } else {
                    throw new Error('Invalid data format');
                }
            } catch (error) {
                admin.showToast('Error importing data: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function clearAllData() {
    if (confirm('Are you sure you want to clear all portfolio data? This action cannot be undone.')) {
        const admin = window.portfolioAdmin;
        admin.images = [];
        admin.selectedImages.clear();
        admin.saveImages();
        admin.updateStats();
        admin.renderImages();
        admin.updateBulkDeleteButton();
        admin.showToast('All data cleared successfully', 'success');
    }
}

// Add select all functionality
PortfolioAdmin.prototype.selectAllImages = function() {
    const visibleImages = Array.from(document.querySelectorAll('.image-card')).map(card => card.dataset.id);
    
    visibleImages.forEach(id => {
        this.selectedImages.add(id);
    });
    
    this.renderImages();
    this.updateBulkDeleteButton();
    this.showToast(`Selected ${visibleImages.length} images`, 'info');
};
