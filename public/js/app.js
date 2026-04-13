// ThinkAi - Main Application Module
// Handles navigation, event listeners, and app initialization

const App = {
  // Current page
  currentPage: 'home',

  // Initialize the application - FIXED timing
  init() {
    console.log('🚀 ThinkAi initializing...');
    
    // Initialize auth first
    Auth.init();
    
    // Set up event listeners early
    this.setupEventListeners();
    
    // Check auth state
    if (Auth.isLoggedIn()) {
      // Delay app init until DOM ready
      setTimeout(() => {
        this.navigateTo('app');
      }, 100);
    } else {
      this.navigateTo('home');
    }
    
    console.log('✅ ThinkAi core ready!');
  },

  // Delayed chat init for app page only
  initAppPage() {
    if (window.Chat && !window.Chat.initialized) {
      window.Chat.init();
      window.Chat.initialized = true;
      console.log('💬 Chat initialized on app page');
    }
    Auth.updateSidebar();
    this.loadChatHistory();
  },


  // Set up all event listeners
  setupEventListeners() {
    // Navigation buttons
    document.getElementById('btn-launch')?.addEventListener('click', () => {
      this.navigateTo('login');
    });

    document.getElementById('go-to-signup')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateTo('signup');
    });

    document.getElementById('go-to-login')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateTo('login');
    });

    document.getElementById('back-to-home-login')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateTo('home');
    });

    document.getElementById('back-to-home-signup')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateTo('home');
    });

    // Login form
    document.getElementById('login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleLogin();
    });

    // Signup form
    document.getElementById('signup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleSignup();
    });

    // Logout button
    document.getElementById('btn-logout')?.addEventListener('click', () => {
      Auth.logout();
    });

    // New chat button
    document.getElementById('btn-new-chat')?.addEventListener('click', () => {
      Chat.newChat();
    });

    // Back to home button
    document.getElementById('btn-back-home')?.addEventListener('click', () => {
      this.navigateTo('home');
    });

    // Chat form
    document.getElementById('chat-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      const message = input.value.trim();
      
      if (message) {
        input.value = '';
        await Chat.sendMessage(message);
      }
    });

    // Chat search - FIXED with proper scope
    document.getElementById('chat-search')?.addEventListener('input', async (e) => {
      const query = e.target.value.trim();
      if (query.length < 2) {
        // Reload full history on clear
        if (Auth.getUsername()) {
          await this.loadChatHistory();
        }
        return;
      }
      
      // Simple client-side filter (server search later)
      const historyList = document.getElementById('history-list');
      const items = historyList.querySelectorAll('.history-item');
      items.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(query.toLowerCase()) ? 'flex' : 'none';
      });
    });


    // Enter key in chat input
    document.getElementById('chat-input')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        document.getElementById('chat-form').dispatchEvent(new Event('submit'));
      }
    });
  },

// Navigate to a specific page - WITH SAFETY & DEBUG
  navigateTo(pageName) {
    console.log(`📱 [NAV] Navigating to: ${pageName}`);
    
    try {
      // Hide all pages
      document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
        page.style.display = 'none';
        page.style.position = 'absolute';
        page.style.zIndex = '0';
        page.style.visibility = 'hidden';
      });

      const homePage = document.getElementById('home-page');
      if (homePage) homePage.style.display = 'none';

      // Show target page
      const targetPage = document.getElementById(`${pageName}-page`);
      console.log(`📱 [NAV] Target page element:`, targetPage);
      
      if (targetPage) {
        targetPage.classList.add('active');
        targetPage.style.display = 'block';
        targetPage.style.position = 'relative';
        targetPage.style.zIndex = '1';
        targetPage.style.visibility = 'visible';
        this.currentPage = pageName;
        window.location.hash = pageName;
        console.log(`📱 [NAV] ${pageName}-page activated`);

        if (pageName === 'app') {
          console.log('📱 [NAV APP] Initializing app page...');
          
          // Reset chat state
          if (window.Chat) {
            window.Chat.conversationId = null;
            window.Chat.chatHistory = [];
            const chatMessages = document.getElementById('chat-messages');
            if (chatMessages) window.Chat.renderWelcome();
            localStorage.removeItem('thinkai_conversation_id');
            localStorage.removeItem('thinkai_chat_history');
          }
          
          // Proper app page init with delay
          setTimeout(() => {
            this.initAppPage();
          }, 50);
          
          console.log('📱 [NAV APP] Init scheduled');
        }

      } else {
        console.error(`📱 [NAV ERROR] Page ${pageName}-page not found!`);
      }
    } catch (error) {
      console.error(`📱 [NAV ERROR] Navigation failed:`, error);
    }
  },


// Handle login - WITH DEBUG LOGGING
  async handleLogin() {
    console.log('🔐 [LOGIN] Starting login...');
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorDiv = document.getElementById('login-error');

    if (!username || !password) {
      errorDiv.textContent = 'Please fill all fields';
      console.log('🔐 [LOGIN ERROR] Missing fields');
      return;
    }

    this.showLoading();
    console.log('🔐 [LOGIN] Calling Auth.login for', username);

    try {
      const result = await Auth.login(username, password);
      console.log('🔐 [LOGIN] Auth.login result:', result);
      
      if (result.success) {
        console.log('🔐 [LOGIN] Success! Auth.currentUser:', Auth.currentUser);
        errorDiv.textContent = '';
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
        
        console.log('🔐 [LOGIN] Calling navigateTo(app)');
        this.navigateTo('app');
        console.log('🔐 [LOGIN] navigateTo(app) completed');
      } else {
        errorDiv.textContent = result.message || 'Invalid username or password';
        console.log('🔐 [LOGIN ERROR] Server response:', result.message);
      }
    } catch (error) {
      console.error('🔐 [LOGIN ERROR] Exception:', error);
      errorDiv.textContent = 'An error occurred. Please try again.';
    }

    this.hideLoading();
    console.log('🔐 [LOGIN] Login process complete');
  },


  // Handle signup
  async handleSignup() {
    const username = document.getElementById('signup-username').value.trim();
    const password = document.getElementById('signup-password').value;
    const errorDiv = document.getElementById('signup-error');
    const successDiv = document.getElementById('signup-success');

    if (!username || !password) {
      errorDiv.textContent = 'Please fill all fields';
      return;
    }

    // Show loading
    this.showLoading();

    try {
      const result = await Auth.register(username, password);
      
      if (result.success) {
        errorDiv.textContent = '';
        successDiv.textContent = 'Account created successfully! Redirecting...';
        
        // Clear form
        document.getElementById('signup-username').value = '';
        document.getElementById('signup-password').value = '';
        
        // Redirect to login after short delay
        setTimeout(() => {
          successDiv.textContent = '';
          this.navigateTo('login');
        }, 1500);
      } else {
        errorDiv.textContent = result.message || 'Username already exists';
        successDiv.textContent = '';
      }
    } catch (error) {
      errorDiv.textContent = 'An error occurred. Please try again.';
      successDiv.textContent = '';
    }

    this.hideLoading();
  },

// Load chat history - FIXED API CALL
  async loadChatHistory() {
    console.log('📋 [HISTORY] loadChatHistory called');
    const historyList = document.getElementById('history-list');
    const username = Auth.getUsername();
    
    if (!username) {
      console.log('📋 [HISTORY] No username, skipping');
      return;
    }
    
    if (!historyList) {
      console.warn('📋 [HISTORY] history-list not found');
      return;
    }
    
    historyList.innerHTML = '<div class="history-item loading">Loading history...</div>';

    try {
      const result = await API.getChatHistory(username);
      console.log('📋 [HISTORY] API result:', result);
      
      if (result.success && result.conversations && result.conversations.length > 0) {
        // Use grouped rendering for better UX
        const groups = Chat.groupChats(result.conversations);
        Chat.renderGroupedHistory(groups);
      } else {
        historyList.innerHTML = '<p class="no-history">No conversations yet. Start your first chat!</p>';
      }
    } catch (error) {
      console.error('📋 [HISTORY ERROR]:', error);
      historyList.innerHTML = '<p class="no-history">Error loading history. Try refreshing.</p>';
    }
  },



  // Render history list
  renderHistoryList(conversations) {
    const historyList = document.getElementById('history-list');
    
    if (!conversations || conversations.length === 0) {
      historyList.innerHTML = '<p class="no-history">No messages yet.</p>';
      return;
    }

    historyList.innerHTML = conversations.map(conv => `
      <div class="history-item" data-conversation="${conv._id}">
        <i class="fas fa-comment"></i> ${this.truncateText(conv.lastMessage, 30)}
      </div>
    `).join('');

    // Add click handlers
    historyList.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', () => {
        const conversationId = item.dataset.conversation;
        Chat.loadChat(conversationId);
        
        // Update active state
        historyList.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
      });
    });
  },

  // Render search results
  renderHistoryResults(messages) {
    const historyList = document.getElementById('history-list');
    
    if (!messages || messages.length === 0) {
      historyList.innerHTML = '<p class="no-history">No results found.</p>';
      return;
    }

    historyList.innerHTML = messages.map(msg => `
      <div class="history-item">
        <i class="fas fa-${msg.role === 'user' ? 'user' : 'robot'}"></i> 
        ${this.truncateText(msg.content, 30)}
      </div>
    `).join('');
  },

  // Truncate text
  truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  },

  // Show loading overlay
  showLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
    }
  },

  // Hide loading overlay
  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Handle browser back/forward buttons
window.addEventListener('hashchange', () => {
  const hash = window.location.hash.substring(1);
  if (hash && ['home', 'login', 'signup', 'app'].includes(hash)) {
    App.navigateTo(hash);
  }
});

// Export for use
window.App = App;

