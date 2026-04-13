// ThinkAi - Chat Module
// Handles chat UI, message rendering, and AI interactions

const Chat = {
  // Current conversation
  mode: "study",
  conversationId: null,
  chatHistory: [],

  // ================= INIT =================
  init() {
    // Mode selection
    setTimeout(() => {
      
      // 🎤 Voice recognition
     // 🎤 Voice recognition - FIXED robust detection
     const micBtn = document.getElementById("mic-btn");
     if (!micBtn) return; // No mic button, skip

     // Check for speech recognition support
     const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
     if (!SpeechRecognition) {
       console.warn("SpeechRecognition not supported in this browser");
       micBtn.style.display = "none";
       return;
     }

     const recognition = new SpeechRecognition();
     recognition.continuous = true;   
     recognition.interimResults = true;
     recognition.maxAlternatives = 1;


     recognition.lang = "en-US";

     let isListening = false;

     micBtn.addEventListener("click", async () => {
       if (isListening) {
         recognition.stop();
         return;
       }

       try {
         micBtn.classList.add("listening");
         micBtn.innerHTML = `<i class="fas fa-microphone-slash"></i>`;
         isListening = true;

         // Request mic permission first
         const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
         stream.getTracks().forEach(track => track.stop()); // Stop test stream

         recognition.start();
       } catch (err) {
         console.error("Mic permission denied:", err);
         alert("Microphone access denied. Please allow mic permission and refresh.");
         micBtn.classList.remove("listening");
         micBtn.innerHTML = `<i class="fas fa-microphone"></i>`;
       }
     });

     recognition.onresult = (event) => {
       console.log('Speech result event:', event.results);
       
       let finalText = '';
       let interimText = '';
       
       for (let i = event.resultIndex; i < event.results.length; i++) {
         const result = event.results[i];
         if (result.isFinal) {
           finalText += result[0].transcript;
         } else {
           interimText += result[0].transcript;
         }
       }
       
       const text = (finalText || interimText).trim();
       console.log('Final speech text:', text);
       
       if (text) {
         const input = document.getElementById("chat-input");
         input.value = text;
         input.focus();
         // Don't auto-send, let user review/edit then press Enter
         // this.sendMessage(text); 
       }
     };


     recognition.onerror = (event) => {
       console.error("Voice recognition error:", event.error);
       isListening = false;
       micBtn.classList.remove("listening");
       micBtn.innerHTML = `<i class="fas fa-microphone"></i>`;
       
       // "no-speech" is normal - retry automatically for quiet moments
       if (event.error === 'no-speech') {
         console.log("No speech - retrying in 1s...");
         setTimeout(() => {
           if (isListening) recognition.start();
         }, 1000);
         return;
       }
       
       const errorMsg = {
         'not-allowed': 'Microphone permission denied - check site settings',
         'audio-capture': 'No microphone found or hardware issue',
         'network': 'Poor internet - Speech API needs connection'
       }[event.error] || event.error;
       console.error("Voice error:", errorMsg);
       alert(errorMsg);
     };


     recognition.onend = () => {
       isListening = false;
       micBtn.classList.remove("listening");
       micBtn.innerHTML = `<i class="fas fa-microphone"></i>`;
     };


      const buttons = document.querySelectorAll('.mode-btn');

      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          buttons.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.mode = btn.dataset.mode;
          console.log("Mode changed to:", this.mode);
        });
      });
    }, 100);

    const username = Auth.getUsername();

    if (!username) {
      this.conversationId = null;
      this.chatHistory = [];
      return;
    }

    // Load or create conversation
    const savedConversationId = localStorage.getItem('thinkai_conversation_id');

    if (savedConversationId) {
      this.conversationId = savedConversationId;
    } else {
      this.createNewConversation();
    }

    // Load history
    const savedHistory = localStorage.getItem('thinkai_chat_history');

    if (savedHistory) {
      try {
        this.chatHistory = JSON.parse(savedHistory);
      } catch (e) {
        this.chatHistory = [];
      }
    }
  },

  // ================= GROUP CHAT - FIXED null safety =================
  groupChats(conversations = []) {
    if (!Array.isArray(conversations)) return { today: [], yesterday: [], week: [], older: [] };
    
    const groups = {
      today: [],
      yesterday: [],
      week: [],
      older: []
    };

    const now = new Date();

    conversations.forEach(chat => {
      if (!chat || !chat.timestamp) return;
      const chatDate = new Date(chat.timestamp);
      if (isNaN(chatDate)) return;
      
      const diff = (now - chatDate) / (1000 * 60 * 60 * 24);

      if (diff < 1) groups.today.push(chat);
      else if (diff < 2) groups.yesterday.push(chat);
      else if (diff < 7) groups.week.push(chat);
      else groups.older.push(chat);
    });

    return groups;
  },

  renderGroupedHistory(groups) {
    const container = document.getElementById("history-list");
    if (!container) return;
    
    container.innerHTML = "";

    function createSection(title, chats) {
      if (!chats || chats.length === 0) return;

      const section = document.createElement("div");
      section.innerHTML = `<h4 class="history-title">${title}</h4>`;

      chats.forEach((chat, index) => {
        const item = document.createElement("div");
        item.className = "history-item";
        item.dataset.conversation = chat._id || `conv_${index}`;
        item.innerHTML = `
          <span><i class="fas fa-comment"></i> ${Chat.truncateText(chat.lastMessage || "New Chat", 40)}</span>
          <i class="fas fa-trash delete-btn" onclick="Chat.deleteChat('${chat._id || ''}')"></i>
        `;
        item.onclick = (e) => {
          if (e.target.classList.contains('delete-btn')) return;
          Chat.loadChat(chat._id || `conv_${index}`);
        };

        section.appendChild(item);
      });

      container.appendChild(section);
    }

    createSection("Today", groups.today);
    createSection("Yesterday", groups.yesterday);
    createSection("Last 7 Days", groups.week);
    createSection("Older", groups.older);
  },

  truncateText(text, maxLength) {
    if (!text) return 'New Chat';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  },

  // Delete chat placeholder
  deleteChat(conversationId) {
    if (confirm('Delete this conversation?')) {
      console.log('🗑️ Deleting chat:', conversationId);
      // API call later
    }
  },


  // ================= CORE =================
  createNewConversation() {
    this.conversationId =
      'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

    this.chatHistory = [];

    localStorage.setItem('thinkai_conversation_id', this.conversationId);
    localStorage.setItem('thinkai_chat_history', JSON.stringify(this.chatHistory));
  },

  saveHistory() {
    localStorage.setItem('thinkai_chat_history', JSON.stringify(this.chatHistory));
  },

  renderWelcome() {
    const chatMessages = document.getElementById('chat-messages');

    chatMessages.innerHTML = `
      <div class="welcome-message">
        <h2>Welcome to ThinkAi!</h2>
        <p>Select a mode and start chatting 🚀</p>
      </div>
    `;
  },

  renderMessage(role, content) {
    const chatMessages = document.getElementById('chat-messages');

    const welcomeMsg = chatMessages.querySelector('.welcome-message');
    if (welcomeMsg) welcomeMsg.remove();

    const div = document.createElement('div');
    div.className = `message ${role}`;

    div.innerHTML = `
      <div class="message-content">${content}</div>
    `;

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  },

  showLoading() {
    const chatMessages = document.getElementById('chat-messages');

    const div = document.createElement('div');
    div.id = 'loading-message';
    div.className = 'message assistant';
    div.innerHTML = `<div class="message-content">Thinking...</div>`;

    chatMessages.appendChild(div);
  },

  removeLoading() {
    const el = document.getElementById('loading-message');
    if (el) el.remove();
  },

  // ================= SEND MESSAGE =================
  async sendMessage(prompt) {
    if (!prompt.trim()) return;

    const username = Auth.getUsername();
    if (!username) {
      alert('Please login first');
      return;
    }

    this.renderMessage('user', prompt);

    this.chatHistory.push({ role: 'user', content: prompt });
    this.saveHistory();

    this.showLoading();

    try {
      const result = await API.generateAI(
        prompt,
        this.chatHistory,
        username,
        this.mode
      );

      this.removeLoading();

      let answer = result.success
        ? result.response
        : (result.message || 'Error');

      this.renderMessage('assistant', answer);

      this.chatHistory.push({ role: 'assistant', content: answer });
      this.saveHistory();

      await API.saveMessage(username, this.conversationId, 'user', prompt);
      await API.saveMessage(username, this.conversationId, 'assistant', answer);

    } catch (err) {
      console.error(err);
      this.removeLoading();
      this.renderMessage('assistant', 'Error occurred');
    }
  }
};

window.Chat = Chat;