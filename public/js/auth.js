// ThinkAi - Authentication Module
// Handles login, signup, and session management

const Auth = {
  // Current user data
  currentUser: null,
  token: null,

  // Initialize auth state from localStorage
  init() {
    const savedUser = localStorage.getItem('thinkai_user');
    const savedToken = localStorage.getItem('thinkai_token');
    
    if (savedUser && savedToken) {
      this.currentUser = savedUser;
      this.token = savedToken;
      return true;
    }
    return false;
  },

  // Check if user is logged in
  isLoggedIn() {
    return this.currentUser !== null;
  },

  // Get current username
  getUsername() {
    return this.currentUser;
  },

  // Login user - WITH DEBUG LOGGING
  async login(username, password) {
    console.log('🔐 [AUTH] API.login called for:', username);
    const result = await API.login(username, password);
    console.log('🔐 [AUTH] Raw API response:', result);
    
    if (result.success) {
      this.currentUser = result.username;
      this.token = result.token;
      
      localStorage.setItem('thinkai_user', result.username);
      localStorage.setItem('thinkai_token', result.token);
      
      // Clear chat data
      localStorage.removeItem('thinkai_conversation_id');
      localStorage.removeItem('thinkai_chat_history');
      
      if (window.Chat) {
        window.Chat.conversationId = null;
        window.Chat.chatHistory = [];
      }
      
      console.log('🔐 [AUTH] Login SUCCESS - user:', this.currentUser);
      return { success: true };
    } else {
      console.log('🔐 [AUTH ERROR] Login failed:', result.message);
      return { success: false, message: result.message };
    }
  },


  // Register new user
  async register(username, password) {
    const result = await API.register(username, password);
    return result;
  },

  // Logout user
  logout() {
    this.currentUser = null;
    this.token = null;
    
    // Clear localStorage
    localStorage.removeItem('thinkai_user');
    localStorage.removeItem('thinkai_token');
    
    // Reset chat for new login
    localStorage.removeItem('thinkai_conversation_id');
    localStorage.removeItem('thinkai_chat_history');
    
    if (window.Chat) {
      window.Chat.conversationId = null;
      window.Chat.chatHistory = [];
      const chatMessages = document.getElementById('chat-messages');
      if (chatMessages) chatMessages.innerHTML = '';
    }
    
    if (window.App) {
      window.App.navigateTo('home');
    }
  },

  // Update sidebar username display
  updateSidebar() {
    const usernameElement = document.getElementById('sidebar-username');
    if (usernameElement && this.currentUser) {
      usernameElement.textContent = this.currentUser;
    }
  }
};

// Export for use in other modules
window.Auth = Auth;

