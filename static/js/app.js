document.addEventListener('DOMContentLoaded', () => {
    // State
    let releaseNotes = [];
    let activeFilters = {
        search: '',
        type: 'all'
    };

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const typeFilter = document.getElementById('type-filter');
    const notesContainer = document.getElementById('notes-container');
    const skeletonLoader = document.getElementById('skeleton-loader');
    const errorState = document.getElementById('error-state');
    const retryBtn = document.getElementById('retry-btn');
    const emptyState = document.getElementById('empty-state');
    const resetFiltersBtn = document.getElementById('reset-filters-btn');
    const statusMessage = document.getElementById('status-message');
    const statusDot = document.querySelector('.status-dot');

    // Drawer Elements
    const tweetDrawer = document.getElementById('tweet-drawer');
    const closeDrawerBtn = document.getElementById('close-drawer-btn');
    const drawerBadge = document.getElementById('drawer-badge');
    const drawerTitle = document.getElementById('drawer-title');
    const drawerDate = document.getElementById('drawer-date');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const charProgress = document.getElementById('char-progress');
    const tweetCancelBtn = document.getElementById('tweet-cancel-btn');
    const tweetSubmitBtn = document.getElementById('tweet-submit-btn');

    // Categorization helper based on keywords
    function classifyReleaseNote(title, content) {
        const text = (title + ' ' + content).toLowerCase();
        if (text.includes('feature') || text.includes('new feature') || text.includes('introduced') || text.includes('support for')) {
            return 'feature';
        } else if (text.includes('deprecated') || text.includes('deprecation') || text.includes('removal')) {
            return 'deprecated';
        } else if (text.includes('resolved') || text.includes('fixed') || text.includes('bug fix') || text.includes('issue resolved')) {
            return 'resolved';
        } else if (text.includes('changed') || text.includes('behavior change') || text.includes('updated')) {
            return 'changed';
        }
        return 'other';
    }

    // Color code indicator based on category
    function getCategoryColor(category) {
        switch (category) {
            case 'feature': return 'var(--accent-cyan)';
            case 'changed': return 'var(--accent-warning)';
            case 'deprecated': return 'var(--accent-error)';
            case 'resolved': return 'var(--accent-success)';
            default: return 'var(--accent-indigo)';
        }
    }

    // Format Date string
    function formatDate(dateString) {
        if (!dateString) return 'Recent';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        } catch (e) {
            return dateString;
        }
    }

    // Clean HTML content for tweet preview
    function stripHtml(html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        return tempDiv.textContent || tempDiv.innerText || '';
    }

    // Fetch release notes from backend
    async function fetchReleaseNotes() {
        setLoadingState(true);
        updateStatus('Fetching updates...', 'yellow');
        
        try {
            const response = await fetch('/api/release-notes');
            const data = await response.json();
            
            if (data.success) {
                // Classify entries
                releaseNotes = data.entries.map(entry => {
                    const category = classifyReleaseNote(entry.title, entry.content);
                    return {
                        ...entry,
                        category
                    };
                });
                
                updateStatus('Connected', 'green');
                renderNotes();
            } else {
                throw new Error(data.error || 'Unknown server error');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            updateStatus('Failed to connect', 'red');
            showError(error.message);
        } finally {
            setLoadingState(false);
        }
    }

    // Set Loading UI State
    function setLoadingState(isLoading) {
        if (isLoading) {
            skeletonLoader.style.display = 'block';
            notesContainer.style.display = 'none';
            errorState.style.display = 'none';
            emptyState.style.display = 'none';
            refreshIcon.classList.add('spinning');
            refreshBtn.disabled = true;
        } else {
            skeletonLoader.style.display = 'none';
            notesContainer.style.display = 'grid';
            refreshIcon.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    // Update connection status
    function updateStatus(message, color) {
        statusMessage.textContent = message;
        statusDot.className = 'status-dot'; // Reset class
        statusDot.classList.add(color);
    }

    // Show Error State
    function showError(message) {
        errorState.style.display = 'flex';
        notesContainer.style.display = 'none';
        emptyState.style.display = 'none';
        document.getElementById('error-details').textContent = message;
    }

    // Render Cards
    function renderNotes() {
        notesContainer.innerHTML = '';
        
        // Filter Notes
        const filteredNotes = releaseNotes.filter(note => {
            const matchesSearch = activeFilters.search === '' || 
                note.title.toLowerCase().includes(activeFilters.search.toLowerCase()) ||
                note.content.toLowerCase().includes(activeFilters.search.toLowerCase());
            
            const matchesType = activeFilters.type === 'all' || note.category === activeFilters.type;
            
            return matchesSearch && matchesType;
        });

        if (filteredNotes.length === 0) {
            notesContainer.style.display = 'none';
            emptyState.style.display = 'flex';
            return;
        }

        notesContainer.style.display = 'grid';
        emptyState.style.display = 'none';

        filteredNotes.forEach(note => {
            const card = document.createElement('div');
            card.className = 'note-card';
            card.style.setProperty('--card-accent', getCategoryColor(note.category));
            
            // Format type text
            const badgeClass = `badge badge-${note.category}`;
            const categoryLabel = note.category.charAt(0).toUpperCase() + note.category.slice(1);

            card.innerHTML = `
                <div class="card-header">
                    <span class="${badgeClass}">${categoryLabel}</span>
                    <span class="card-date"><i class="fa-regular fa-calendar"></i> ${formatDate(note.published)}</span>
                </div>
                <h3 class="card-title">${note.title}</h3>
                <div class="card-body">${note.content}</div>
                <div class="card-footer">
                    <button class="btn-card-tweet" data-id="${note.id}">
                        <i class="fa-brands fa-x-twitter"></i> Tweet This
                    </button>
                </div>
            `;
            
            // Bind tweet button event
            const tweetBtn = card.querySelector('.btn-card-tweet');
            tweetBtn.addEventListener('click', () => openTweetDrawer(note));

            notesContainer.appendChild(card);
        });
    }

    // Tweet Drawer Logic
    function openTweetDrawer(note) {
        // Find badge element & text labels
        drawerBadge.className = `preview-badge badge-${note.category}`;
        drawerBadge.textContent = note.category.charAt(0).toUpperCase() + note.category.slice(1);
        drawerTitle.textContent = note.title;
        drawerDate.textContent = formatDate(note.published);

        // Build elegant default tweet body
        const hashtags = "\n\n#GoogleCloud #BigQuery";
        const titleText = `🚀 BigQuery Update: ${note.title}\n\n`;
        let bodyText = stripHtml(note.content).replace(/\s+/g, ' ').trim();
        
        // Truncate bodyText to fit X/Twitter's 280 limit (taking hashtags/title into account)
        const availableLen = 280 - titleText.length - hashtags.length - 5;
        if (bodyText.length > availableLen) {
            bodyText = bodyText.substring(0, availableLen) + '...';
        }

        const fullTweet = `${titleText}${bodyText}${hashtags}`;
        tweetTextarea.value = fullTweet;
        updateCharCount();

        // Show Drawer
        tweetDrawer.style.display = 'flex';
    }

    function closeTweetDrawer() {
        tweetDrawer.style.display = 'none';
    }

    // Update Tweet character counter and warning limits
    function updateCharCount() {
        const textLength = tweetTextarea.value.length;
        charCount.textContent = textLength;

        // Progress bar percentage
        const percent = Math.min((textLength / 280) * 100, 100);
        charProgress.style.width = `${percent}%`;

        // Color transitions depending on character counts
        charProgress.className = 'char-progress';
        if (textLength >= 280) {
            charProgress.classList.add('error');
            charCount.style.color = 'var(--accent-error)';
            tweetSubmitBtn.disabled = true;
        } else if (textLength >= 250) {
            charProgress.classList.add('warning');
            charCount.style.color = 'var(--accent-warning)';
            tweetSubmitBtn.disabled = false;
        } else {
            charCount.style.color = 'var(--text-secondary)';
            tweetSubmitBtn.disabled = false;
        }
    }

    // Submit Tweet (Opens X/Twitter Intent)
    function submitTweet() {
        const text = encodeURIComponent(tweetTextarea.value);
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(twitterIntentUrl, '_blank', 'width=550,height=420');
        closeTweetDrawer();
    }

    // Event Listeners
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    retryBtn.addEventListener('click', fetchReleaseNotes);
    
    // Filter by type
    typeFilter.addEventListener('change', (e) => {
        activeFilters.type = e.target.value;
        renderNotes();
    });

    // Search filter input
    searchInput.addEventListener('input', (e) => {
        activeFilters.search = e.target.value.trim();
        
        // Show/hide clear search button
        if (activeFilters.search.length > 0) {
            clearSearchBtn.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        
        renderNotes();
    });

    // Clear search
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        activeFilters.search = '';
        clearSearchBtn.style.display = 'none';
        renderNotes();
    });

    // Reset all filters in empty state
    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        activeFilters.search = '';
        clearSearchBtn.style.display = 'none';
        typeFilter.value = 'all';
        activeFilters.type = 'all';
        renderNotes();
    });

    // Drawer cancel and submit events
    closeDrawerBtn.addEventListener('click', closeTweetDrawer);
    tweetCancelBtn.addEventListener('click', closeTweetDrawer);
    tweetTextarea.addEventListener('input', updateCharCount);
    tweetSubmitBtn.addEventListener('click', submitTweet);

    // Close drawer when clicking outside
    tweetDrawer.addEventListener('click', (e) => {
        if (e.target === tweetDrawer) {
            closeTweetDrawer();
        }
    });

    // Initial Fetch
    fetchReleaseNotes();
});
