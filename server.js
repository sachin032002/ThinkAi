// ThinkAi - Express Backend Server
// Converted from Python Streamlit to Node.js

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== MIDDLEWARE ====================
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==================== MONGODB CONNECTION ====================
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/thinkai';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ==================== MONGOOSE SCHEMAS ====================
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const chatSchema = new mongoose.Schema({
  username: { type: String, required: true, lowercase: true },
  conversationId: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Chat = mongoose.model('Chat', chatSchema);

// ==================== AUTH ROUTES ====================

// Register new user
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Please fill all fields' });
    }

    const existingUser = await User.findOne({ username: username.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newUser = new User({
      username: username.toLowerCase().trim(),
      password: hashedPassword
    });

    await newUser.save();
    
    res.json({ success: true, message: 'Account created successfully' });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Login user
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Please fill all fields' });
    }

    const user = await User.findOne({ username: username.toLowerCase().trim() });
    
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid username or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid username or password' });
    }

    // Generate simple session token
    const token = uuidv4();
    
    res.json({ 
      success: true, 
      message: 'Login successful',
      token: token,
      username: user.username
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ==================== CHAT ROUTES ====================

// Save chat message
app.post('/api/chat/save', async (req, res) => {
  try {
    const { username, conversationId, role, content } = req.body;
    
    // FIX: Handle null conversationId
    const safeConversationId = conversationId || 'default_' + Date.now();

    const chatMessage = new Chat({
      username: username.toLowerCase(),
      conversationId: safeConversationId,
      role,
      content
    });

    await chatMessage.save();
    res.json({ success: true });
  } catch (error) {
    console.error('Save chat error:', error);
    res.status(500).json({ success: false, message: 'Error saving message' });
  }
});

// Load chat messages
app.get('/api/chat/:username/:conversationId', async (req, res) => {
  try {
    const { username, conversationId } = req.params;

    const messages = await Chat.find({
      username: username.toLowerCase(),
      conversationId
    }).sort({ timestamp: 1 });

    res.json({ success: true, messages });
  } catch (error) {
    console.error('Load chat error:', error);
    res.status(500).json({ success: false, message: 'Error loading chat' });
  }
});

// Create new conversation
app.post('/api/chat/new', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ success: false, message: 'Username required' });
    }

    const conversationId = 'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    // Create empty message to register conversation
    const chatMessage = new Chat({
      username: username.toLowerCase(),
      conversationId,
      role: 'system',
      content: 'New conversation started'
    });

    await chatMessage.save();
    res.json({ success: true, conversationId });
  } catch (error) {
    console.error('New chat error:', error);
    res.status(500).json({ success: false, message: 'Error creating conversation' });
  }
});

// Get chat history (all conversations)
app.get('/api/chat/history/:username', async (req, res) => {
  try {
    const { username } = req.params;

    // Get unique conversation IDs with their first message
    const conversations = await Chat.aggregate([
      { $match: { username: username.toLowerCase() } },
      { $sort: { timestamp: -1 } },
      {
        $group: {
          _id: '$conversationId',
          lastMessage: { $first: '$content' },
          timestamp: { $first: '$timestamp' }
        }
      },
      { $sort: { timestamp: -1 } },
      { $limit: 20 }
    ]);

    res.json({ success: true, conversations });
  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ success: false, message: 'Error loading history' });
  }
});

// ==================== AI & SEARCH ROUTES ====================

//NEW SEARCH (SERPAPI)
app.post('/api/search', async (req, res) => {
  try {
    const { query } = req.body;

    const response = await axios.get('https://serpapi.com/search.json', {
      params: {
        q: query,
        api_key: "79ca96576fc3d5a7c3d9cf7cc732209ab8e4b14308c82af9d46bdd93ef8e50a5"
      }
    });

    let results = "";

    if (response.data.organic_results) {
      results = response.data.organic_results
        .slice(0, 3)
        .map(r => `🔹 ${r.title}\n${r.snippet}`)
        .join("\n\n");
    } else {
      results = "No results found.";
    }

    res.json({ success: true, results });

  } catch (error) {
    console.error("Search error:", error);
    res.json({ success: false, results: "Search failed" });
  }
});

// Generate AI Response using Ollama
app.post('/api/ai/generate', async (req, res) => {
  try {
    const { prompt, history, username, mode } = req.body;

    // Detect mood
    const sadWords = ['sad', 'depressed', 'cry', 'alone', 'upset', 'broken', 'hurt', 'lonely'];
    const happyWords = ['happy', 'excited', 'great', 'awesome', 'good'];
    
    const lowerPrompt = prompt.toLowerCase();
    let mood = 'normal';
    
    if (sadWords.some(word => lowerPrompt.includes(word))) {
      mood = 'sad';
    } else if (happyWords.some(word => lowerPrompt.includes(word))) {
      mood = 'happy';
    }

    // Web search if needed
    let webInfo = '';
    const searchTriggers = ['today', 'latest', 'current', 'news', 'price', 'weather'];
    
    if (searchTriggers.some(word => lowerPrompt.includes(word))) {
      try {
        const searchResponse = await axios.get('https://api.duckduckgo.com/', {
          params: {
            q: prompt,
            format: 'json',
            no_html: 1,
            skip_disambig: 1
          },
          timeout: 10000
        });
        
        if (searchResponse.data.AbstractText) {
          webInfo = searchResponse.data.AbstractText;
        }
      } catch (e) {
        webInfo = '';
      }
    }

    // Build conversation history
    let conversation = '';
    if (history && history.length > 0) {
      const recentHistory = history.slice(-4);
      recentHistory.forEach(msg => {
        conversation += `${msg.role.charAt(0).toUpperCase() + msg.role.slice(1)}: ${msg.content}\n`;
      });
    }

    const currentDate = new Date().toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    // Build mode instruction first
    let modeInstruction = "";
    switch (mode) {
      case "study":
        modeInstruction = "You are a teacher. Explain step-by-step. Use simple language. Give examples.";
        break;
      case "coding":
        modeInstruction = "You are a professional programmer. Give correct code. Explain clearly.";
        break;
      case "interview":
        modeInstruction = "You are an interviewer. Ask questions. Do NOT give answers directly.";
        break;
      case "fun":
        modeInstruction = "You are a funny AI 😂. Use jokes, sarcasm, memes. Keep it entertaining. Do NOT be formal.";
        break;
      default:
        modeInstruction = "You are a helpful assistant.";
    }

    const systemPrompt = `You are ThinkAI, an intelligent, friendly, and helpful AI assistant similar to ChatGPT.

User: ${username || 'User'}
Today's date: ${currentDate}

${modeInstruction}

Rules:
- Follow the selected mode STRICTLY`;

    const finalPrompt = `${systemPrompt}

Conversation:
${conversation}

Relevant Web Information:
${webInfo}

User: ${prompt}
Assistant:`;


    // Call Ollama API
    const ollamaResponse = await axios.post(
      'http://localhost:11434/api/generate',
      {
        model: 'phi3',
        prompt: finalPrompt,
        stream: false,
        options: {
          num_predict: 200,
          temperature: 0.5
        }
      },
      { timeout: 60000 }
    );

    res.json({ 
      success: true, 
      response: ollamaResponse.data.response 
    });
  } catch (error) {
    console.error('AI generation error:', error);
    
    if (error.code === 'ECONNREFUSED') {
      res.status(503).json({ 
        success: false, 
        message: 'Ollama is not running. Please start Ollama first.' 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Error generating response' 
      });
    }
  }
});

// ==================== SPA ROUTE ====================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==================== START SERVER ====================
app.listen(PORT, () => {
  console.log(`🚀 ThinkAi server running on http://localhost:${PORT}`);
  console.log(`📡 API endpoints available at /api/*`);
  
  // AUTO-OPEN BROWSER (Windows)
  const { spawn } = require('child_process');
  spawn('cmd', ['/c', `start http://localhost:${PORT}`], { stdio: 'ignore' });
  console.log('🌐 Browser auto-opened!');
});

