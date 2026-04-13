// ThinkAi - API Module
// Handles all backend API communication

const API = {
  baseUrl: '/api',

  // ==================== AUTH API ====================
  
  // Register new user
  async register(username, password) {
    try {
      const response = await fetch(`${this.baseUrl}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });
      return await response.json();
    } catch (error) {
      console.error('Register error:', error);
      return { success: false, message: 'Network error' };
    }
  },

  // Login user
  async login(username, password) {
    try {
      const response = await fetch(`${this.baseUrl}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });
      return await response.json();
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Network error' };
    }
  },

  // ==================== CHAT API ====================

  // Save chat message
  async saveMessage(username, conversationId, role, content) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, conversationId, role, content })
      });
      return await response.json();
    } catch (error) {
      console.error('Save message error:', error);
      return { success: false, message: 'Error saving message' };
    }
  },

  // Load chat messages for a conversation
  async loadChat(username, conversationId) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/${username}/${conversationId}`);
      return await response.json();
    } catch (error) {
      console.error('Load chat error:', error);
      return { success: false, message: 'Error loading chat', messages: [] };
    }
  },

  // Create new conversation
  async createNewConversation(username) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/new`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
      });
      return await response.json();
    } catch (error) {
      console.error('Create conversation error:', error);
      return { success: false, message: 'Error creating conversation' };
    }
  },

  // Get chat history (all conversations)
  async getChatHistory(username) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/history/${username}`);
      return await response.json();
    } catch (error) {
      console.error('Chat history error:', error);
      return { success: false, message: 'Error loading history', conversations: [] };
    }
  },

  // ==================== AI & SEARCH API ====================

  // Web search
  async searchWeb(query) {
    try {
      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query })
      });
      return await response.json();
    } catch (error) {
      console.error('Search error:', error);
      return { success: false, results: 'Search unavailable' };
    }
  },

  // Generate AI response
  async generateAI(prompt, history, username, mode) {
    try {
      const response = await fetch(`${this.baseUrl}/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prompt, history, username, mode })
      });
      return await response.json();
    } catch (error) {
      console.error('AI generation error:', error);
      return { success: false, message: 'Error generating response' };
    }
  }
};

// Export for use in other modules
window.API = API;

