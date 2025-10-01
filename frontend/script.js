// Portfolio Filtering Functionality
document.addEventListener('DOMContentLoaded', function() {
    // Portfolio Filter System
    const filterButtons = document.querySelectorAll('.filter-btn');
    const portfolioGrid = document.querySelector('.portfolio-grid');
    
    // Load portfolio images from admin panel
    loadPortfolioImages();
    
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            
            const filterValue = this.getAttribute('data-filter');
            filterPortfolioItems(filterValue);
        });
    });
    
    async function loadPortfolioImages() {
        try {
            const response = await fetch('http://localhost:3000/api/portfolio?limit=12');
            if (response.ok) {
                const images = await response.json();
                renderPortfolioImages(images);
            } else {
                console.error('Failed to load portfolio images');
                showNoImagesMessage();
            }
        } catch (error) {
            console.error('Error loading portfolio images:', error);
            showNoImagesMessage();
        }
    }
    
    function renderPortfolioImages(images) {
        if (!portfolioGrid) return;
        
        // Clear existing content
        portfolioGrid.innerHTML = '';
        
        images.forEach(image => {
            const portfolioItem = createPortfolioItem(image);
            portfolioGrid.appendChild(portfolioItem);
        });
        
        // If no images, show placeholder message
        if (images.length === 0) {
            showNoImagesMessage();
        }
    }
    
    function showNoImagesMessage() {
        if (!portfolioGrid) return;
        
        portfolioGrid.innerHTML = `
            <div class="no-images-message" style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #718096;">
                <i class="fas fa-images" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <h3>No portfolio images yet</h3>
                <p>Upload images through the admin panel to see them here.</p>
                <a href="admin.html" style="display: inline-block; margin-top: 1rem; padding: 0.75rem 1.5rem; background-color: #d69e2e; color: white; text-decoration: none; border-radius: 8px; font-weight: 600;">Go to Admin Panel</a>
            </div>
        `;
    }
    
    function createPortfolioItem(image) {
        const item = document.createElement('div');
        item.className = 'portfolio-item';
        item.setAttribute('data-category', image.category);
        
        item.innerHTML = `
            <div class="portfolio-image">
                <img src="${image.thumbnail_url || image.image_url}" alt="${image.title}" loading="lazy">
            </div>
            <div class="portfolio-content">
                <h3>${image.title}</h3>
                <p>${image.location}</p>
            </div>
        `;
        
        return item;
    }
    
    function filterPortfolioItems(filterValue) {
        const portfolioItems = document.querySelectorAll('.portfolio-item');
        
        portfolioItems.forEach(item => {
            if (filterValue === 'all') {
                item.style.display = 'block';
                item.classList.add('show');
                item.classList.remove('hide');
            } else {
                if (item.getAttribute('data-category') === filterValue) {
                    item.style.display = 'block';
                    item.classList.add('show');
                    item.classList.remove('hide');
                } else {
                    item.classList.add('hide');
                    item.classList.remove('show');
                    setTimeout(() => {
                        if (item.classList.contains('hide')) {
                            item.style.display = 'none';
                        }
                    }, 300);
                }
            }
        });
        
        // Update portfolio grid layout after filtering
        const portfolioGrid = document.querySelector('.portfolio-grid');
        if (portfolioGrid) {
            portfolioGrid.style.display = 'grid';
        }
    }
    
    // Services Tab System
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to clicked button
            this.classList.add('active');
            
            // Show corresponding content
            const tabId = this.getAttribute('data-tab');
            const targetContent = document.getElementById(tabId);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        });
    });
    
    // Enhanced Mobile Navigation Toggle
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const body = document.body;
    
    hamburger.addEventListener('click', function() {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
        
        // Prevent body scroll when menu is open
        if (navMenu.classList.contains('active')) {
            body.style.overflow = 'hidden';
        } else {
            body.style.overflow = '';
        }
    });
    
    // Close mobile menu when clicking on a link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function() {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
            body.style.overflow = '';
        });
    });
    
    // Close mobile menu when clicking outside
    document.addEventListener('click', function(e) {
        if (isMobile && navMenu.classList.contains('active')) {
            if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                body.style.overflow = '';
            }
        }
    });
    
    // Enhanced touch support for mobile menu
    if (isMobile) {
        let touchStartY = 0;
        let touchEndY = 0;
        
        navMenu.addEventListener('touchstart', function(e) {
            touchStartY = e.changedTouches[0].screenY;
        }, { passive: true });
        
        navMenu.addEventListener('touchend', function(e) {
            touchEndY = e.changedTouches[0].screenY;
            handleSwipe();
        }, { passive: true });
        
        function handleSwipe() {
            const swipeThreshold = 50;
            const swipeDistance = touchStartY - touchEndY;
            
            // Swipe up to close menu
            if (swipeDistance > swipeThreshold) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                body.style.overflow = '';
            }
        }
    }
    
    // Smooth Scrolling for Navigation Links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = target.offsetTop - headerHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // Header Background Change on Scroll
    const header = document.querySelector('.header');
    window.addEventListener('scroll', function() {
        if (window.scrollY > 100) {
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
            header.style.backdropFilter = 'blur(10px)';
        } else {
            header.style.backgroundColor = '#ffffff';
            header.style.backdropFilter = 'none';
        }
    });
    
    // Form Validation System
    const contactForm = document.getElementById('contactForm');
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Clear previous error messages
        clearErrorMessages();
        
        // Get form data
        const formData = {
            name: document.getElementById('name').value.trim(),
            email: document.getElementById('email').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            projectType: document.getElementById('projectType').value,
            message: document.getElementById('message').value.trim()
        };
        
        // Validation flags
        let isValid = true;
        
        // Name validation
        if (!formData.name) {
            showError('nameError', 'Name is required');
            isValid = false;
        } else if (formData.name.length < 2) {
            showError('nameError', 'Name must be at least 2 characters long');
            isValid = false;
        }
        
        // Email validation
        if (!formData.email) {
            showError('emailError', 'Email is required');
            isValid = false;
        } else if (!isValidEmail(formData.email)) {
            showError('emailError', 'Please enter a valid email address');
            isValid = false;
        }
        
        // Project type validation
        if (!formData.projectType) {
            showError('projectTypeError', 'Please select a project type');
            isValid = false;
        }
        
        // Message validation
        if (!formData.message) {
            showError('messageError', 'Message is required');
            isValid = false;
        } else if (formData.message.length < 10) {
            showError('messageError', 'Message must be at least 10 characters long');
            isValid = false;
        }
        
        // Phone validation (optional but if provided, should be valid)
        if (formData.phone && !isValidPhone(formData.phone)) {
            showError('phoneError', 'Please enter a valid phone number');
            isValid = false;
        }
        
        // If form is valid, show success message
        if (isValid) {
            showSuccessMessage();
            contactForm.reset();
        }
    });
    
    // Real-time validation for better UX
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const projectTypeSelect = document.getElementById('projectType');
    const messageTextarea = document.getElementById('message');
    
    nameInput.addEventListener('blur', function() {
        validateName();
    });
    
    emailInput.addEventListener('blur', function() {
        validateEmail();
    });
    
    phoneInput.addEventListener('blur', function() {
        if (phoneInput.value.trim()) {
            validatePhone();
        }
    });
    
    projectTypeSelect.addEventListener('change', function() {
        validateProjectType();
    });
    
    messageTextarea.addEventListener('blur', function() {
        validateMessage();
    });
    
    // Individual validation functions
    function validateName() {
        const name = nameInput.value.trim();
        if (!name) {
            showError('nameError', 'Name is required');
            return false;
        } else if (name.length < 2) {
            showError('nameError', 'Name must be at least 2 characters long');
            return false;
        } else {
            clearError('nameError');
            return true;
        }
    }
    
    function validateEmail() {
        const email = emailInput.value.trim();
        if (!email) {
            showError('emailError', 'Email is required');
            return false;
        } else if (!isValidEmail(email)) {
            showError('emailError', 'Please enter a valid email address');
            return false;
        } else {
            clearError('emailError');
            return true;
        }
    }
    
    function validatePhone() {
        const phone = phoneInput.value.trim();
        if (phone && !isValidPhone(phone)) {
            showError('phoneError', 'Please enter a valid phone number');
            return false;
        } else {
            clearError('phoneError');
            return true;
        }
    }
    
    function validateProjectType() {
        const projectType = projectTypeSelect.value;
        if (!projectType) {
            showError('projectTypeError', 'Please select a project type');
            return false;
        } else {
            clearError('projectTypeError');
            return true;
        }
    }
    
    function validateMessage() {
        const message = messageTextarea.value.trim();
        if (!message) {
            showError('messageError', 'Message is required');
            return false;
        } else if (message.length < 10) {
            showError('messageError', 'Message must be at least 10 characters long');
            return false;
        } else {
            clearError('messageError');
            return true;
        }
    }
    
    // Utility functions
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    function isValidPhone(phone) {
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
        return phoneRegex.test(cleanPhone) && cleanPhone.length >= 10;
    }
    
    function showError(errorId, message) {
        const errorElement = document.getElementById(errorId);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
    }
    
    function clearError(errorId) {
        const errorElement = document.getElementById(errorId);
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.style.display = 'none';
        }
    }
    
    function clearErrorMessages() {
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(element => {
            element.textContent = '';
            element.style.display = 'none';
        });
    }
    
    function showSuccessMessage() {
        // Create success message element
        const successMessage = document.createElement('div');
        successMessage.className = 'success-message';
        successMessage.innerHTML = `
            <div style="
                background-color: #48bb78;
                color: white;
                padding: 1rem 2rem;
                border-radius: 8px;
                margin-top: 1rem;
                text-align: center;
                font-weight: 500;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            ">
                <i class="fas fa-check-circle" style="margin-right: 0.5rem;"></i>
                Thank you! Your message has been sent successfully. We'll get back to you soon.
            </div>
        `;
        
        // Insert success message after the form
        contactForm.parentNode.insertBefore(successMessage, contactForm.nextSibling);
        
        // Remove success message after 5 seconds
        setTimeout(() => {
            if (successMessage.parentNode) {
                successMessage.parentNode.removeChild(successMessage);
            }
        }, 5000);
    }
    
    // Intersection Observer for fade-in animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    const animateElements = document.querySelectorAll('.service-card, .portfolio-item, .about-text, .contact-info');
    animateElements.forEach(element => {
        element.classList.add('fade-in');
        observer.observe(element);
    });
    
    // Enhanced Parallax Effects with Mobile Optimization
    let ticking = false;
    let isMobile = window.innerWidth <= 768;
    
    function updateParallax() {
        const scrolled = window.pageYOffset;
        const windowHeight = window.innerHeight;
        
        // Reduce parallax intensity on mobile for better performance
        const parallaxIntensity = isMobile ? 0.3 : 1;
        
        // Hero parallax
        const hero = document.querySelector('.hero');
        if (hero) {
            const heroOffset = scrolled * 0.5 * parallaxIntensity;
            hero.style.transform = `translateY(${heroOffset}px)`;
        }
        
        // Services parallax
        const servicesSection = document.querySelector('.services-snippet');
        if (servicesSection) {
            const servicesOffset = scrolled * 0.3 * parallaxIntensity;
            servicesSection.style.transform = `translateY(${servicesOffset}px)`;
        }
        
        // Portfolio parallax
        const portfolioSection = document.querySelector('.portfolio');
        if (portfolioSection) {
            const portfolioOffset = scrolled * 0.2 * parallaxIntensity;
            portfolioSection.style.transform = `translateY(${portfolioOffset}px)`;
        }
        
        ticking = false;
    }
    
    function requestParallaxUpdate() {
        if (!ticking) {
            requestAnimationFrame(updateParallax);
            ticking = true;
        }
    }
    
    // Optimized scroll listener with passive option for better performance
    window.addEventListener('scroll', requestParallaxUpdate, { passive: true });
    
    // Update mobile detection on resize
    window.addEventListener('resize', function() {
        isMobile = window.innerWidth <= 768;
        requestParallaxUpdate();
    }, { passive: true });
    
    // Counter animation for statistics
    const stats = document.querySelectorAll('.stat h3');
    const statsObserver = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;
                const finalValue = target.textContent;
                const numericValue = parseInt(finalValue.replace(/\D/g, ''));
                const suffix = finalValue.replace(/\d/g, '');
                
                animateCounter(target, 0, numericValue, suffix, 2000);
                statsObserver.unobserve(target);
            }
        });
    }, { threshold: 0.5 });
    
    stats.forEach(stat => {
        statsObserver.observe(stat);
    });
    
    function animateCounter(element, start, end, suffix, duration) {
        const startTime = performance.now();
        
        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const current = Math.floor(progress * (end - start) + start);
            element.textContent = current + suffix;
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        }
        
        requestAnimationFrame(updateCounter);
    }
    
    // Enhanced form submission with mobile optimizations
    const submitBtn = document.querySelector('.submit-btn');
    contactForm.addEventListener('submit', function() {
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        submitBtn.disabled = true;
        
        // Prevent multiple submissions
        contactForm.style.pointerEvents = 'none';
        
        // Simulate form submission delay
        setTimeout(() => {
            submitBtn.innerHTML = 'Send Message';
            submitBtn.disabled = false;
            contactForm.style.pointerEvents = 'auto';
        }, 2000);
    });
    
    // Mobile-specific form optimizations
    if (isMobile) {
        // Prevent zoom on input focus (iOS)
        const inputs = document.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('focus', function() {
                // Set viewport meta tag to prevent zoom
                const viewport = document.querySelector('meta[name="viewport"]');
                if (viewport) {
                    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
                }
            });
            
            input.addEventListener('blur', function() {
                // Restore normal viewport
                const viewport = document.querySelector('meta[name="viewport"]');
                if (viewport) {
                    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0');
                }
            });
        });
        
        // Enhanced touch feedback for form elements
        inputs.forEach(input => {
            input.addEventListener('touchstart', function() {
                this.style.transform = 'scale(0.98)';
            }, { passive: true });
            
            input.addEventListener('touchend', function() {
                this.style.transform = 'scale(1)';
            }, { passive: true });
        });
    }
    
    // Keyboard navigation for accessibility
    document.addEventListener('keydown', function(e) {
        // Close mobile menu with Escape key
        if (e.key === 'Escape') {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        }
    });
    
    // Focus management for mobile menu
    hamburger.addEventListener('click', function() {
        if (navMenu.classList.contains('active')) {
            // Focus first menu item when opening
            const firstMenuItem = navMenu.querySelector('.nav-link');
            if (firstMenuItem) {
                firstMenuItem.focus();
            }
        }
    });
    
    // Prevent form submission on Enter key in textarea (allow Shift+Enter for new lines)
    messageTextarea.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            contactForm.dispatchEvent(new Event('submit'));
        }
    });
    
    // Enhanced touch and hover effects for portfolio items
    const portfolioItems = document.querySelectorAll('.portfolio-item');
    portfolioItems.forEach(item => {
        // Desktop hover effects
        if (!isMobile) {
            item.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-8px) scale(1.02)';
            });
            
            item.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0) scale(1)';
            });
        }
        
        // Mobile touch effects
        item.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.98)';
        }, { passive: true });
        
        item.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        }, { passive: true });
    });
    
    // Enhanced service card interactions
    const serviceCards = document.querySelectorAll('.service-card');
    serviceCards.forEach(card => {
        // Desktop hover effects
        if (!isMobile) {
            card.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-8px) scale(1.02)';
            });
            
            card.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0) scale(1)';
            });
        }
        
        // Mobile touch effects
        card.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.98)';
        }, { passive: true });
        
        card.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        }, { passive: true });
    });
    
    // Enhanced FAQ item interactions
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        // Desktop hover effects
        if (!isMobile) {
            item.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-4px) scale(1.01)';
            });
            
            item.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0) scale(1)';
            });
        }
        
        // Mobile touch effects
        item.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.98)';
        }, { passive: true });
        
        item.addEventListener('touchend', function() {
            this.style.transform = 'scale(1)';
        }, { passive: true });
    });
    
    // Lazy loading for images (when real images are added)
    const imageObserver = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    img.classList.remove('lazy');
                    imageObserver.unobserve(img);
                }
            }
        });
    });
    
    // Observe all images with data-src attribute
    const lazyImages = document.querySelectorAll('img[data-src]');
    lazyImages.forEach(img => {
        imageObserver.observe(img);
    });
    
    // Mobile performance optimizations
    if (isMobile) {
        // Reduce animation complexity on mobile
        const style = document.createElement('style');
        style.textContent = `
            @media (max-width: 768px) {
                .hero::before,
                .hero::after,
                .services-snippet::before,
                .services-snippet::after,
                .portfolio::before,
                .portfolio::after {
                    animation-duration: 40s !important;
                }
                
                .service-card:hover,
                .portfolio-item:hover,
                .faq-item:hover {
                    transform: none !important;
                }
            }
        `;
        document.head.appendChild(style);
        
        // Disable hover effects on touch devices
        document.body.classList.add('touch-device');
    }
    
    // Performance monitoring for mobile
    if (isMobile) {
        let scrollTimeout;
        window.addEventListener('scroll', function() {
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(function() {
                // Throttle scroll events on mobile
                requestParallaxUpdate();
            }, 16); // ~60fps
        }, { passive: true });
    }
    
    // Mobile-specific viewport handling
    function handleViewportChange() {
        const viewport = document.querySelector('meta[name="viewport"]');
        if (viewport && isMobile) {
            // Ensure proper viewport for mobile
            viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes');
        }
    }
    
    // Handle orientation change
    window.addEventListener('orientationchange', function() {
        setTimeout(handleViewportChange, 100);
    });
    
    // Initial viewport setup
    handleViewportChange();
    
    // FAQ Dropdown functionality using event delegation
    function initFAQ() {
        const faqContainer = document.querySelector('.faq-container');
        
        if (!faqContainer) {
            console.log('FAQ container not found, retrying in 100ms...');
            setTimeout(initFAQ, 100);
            return;
        }
        
        console.log('FAQ container found, setting up event delegation');
        console.log('FAQ container:', faqContainer);
        
        // Remove any existing event listeners
        faqContainer.removeEventListener('click', handleFAQContainerClick);
        
        // Use event delegation for better reliability
        faqContainer.addEventListener('click', handleFAQContainerClick);
        
        // Also try direct event listeners as backup
        const faqQuestions = document.querySelectorAll('.faq-question');
        console.log('Found FAQ questions for direct listeners:', faqQuestions.length);
        
        faqQuestions.forEach((question, index) => {
            question.removeEventListener('click', handleDirectFAQClick);
            question.addEventListener('click', handleDirectFAQClick);
            console.log(`Added direct listener to FAQ ${index}`);
        });
    }
    
    function handleFAQContainerClick(event) {
        console.log('FAQ container clicked, target:', event.target);
        const clickedElement = event.target.closest('.faq-question');
        console.log('Closest FAQ question:', clickedElement);
        
        if (clickedElement) {
            event.preventDefault();
            event.stopPropagation();
            toggleFAQ(clickedElement);
        }
    }
    
    function handleDirectFAQClick(event) {
        console.log('Direct FAQ click:', this);
        event.preventDefault();
        event.stopPropagation();
        toggleFAQ(this);
    }
    
    function toggleFAQ(questionElement) {
        console.log('Toggling FAQ:', questionElement);
        const answer = questionElement.nextElementSibling;
        console.log('FAQ answer element:', answer);
        const isExpanded = questionElement.getAttribute('aria-expanded') === 'true';
        console.log('Is expanded:', isExpanded);
        
        // Close all other FAQ items
        const allFAQQuestions = document.querySelectorAll('.faq-question');
        allFAQQuestions.forEach(otherQuestion => {
            if (otherQuestion !== questionElement) {
                otherQuestion.setAttribute('aria-expanded', 'false');
                const otherAnswer = otherQuestion.nextElementSibling;
                if (otherAnswer) {
                    otherAnswer.classList.remove('active');
                }
            }
        });
        
        // Toggle current FAQ item
        if (isExpanded) {
            questionElement.setAttribute('aria-expanded', 'false');
            answer.classList.remove('active');
            console.log('FAQ closed');
        } else {
            questionElement.setAttribute('aria-expanded', 'true');
            answer.classList.add('active');
            console.log('FAQ opened');
        }
    }
    
    // Initialize FAQ functionality
    initFAQ();
    
    // Test FAQ functionality after a delay
    setTimeout(() => {
        console.log('Testing FAQ functionality...');
        const firstFAQ = document.querySelector('.faq-question');
        if (firstFAQ) {
            console.log('Found first FAQ, testing click...');
            // Simulate a click
            firstFAQ.click();
        } else {
            console.log('No FAQ questions found for testing');
        }
    }, 2000);
    

    console.log('Portfolio website JavaScript loaded successfully!');
    console.log('Mobile optimizations:', isMobile ? 'Enabled' : 'Disabled');
});
