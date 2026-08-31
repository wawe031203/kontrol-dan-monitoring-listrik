import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import './AIChat.css';

const API_BASE = `http://${window.location.hostname}:3005/api`;

export default function AIChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Halo! Saya asisten AI PSTI Monitoring. Ada yang bisa saya bantu tentang kelistrikan atau relay hari ini?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Basic Markdown Formatter (Bold & Italic)
  const formatMessage = (text) => {
    let formatted = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>');
    return { __html: formatted };
  };

  // Text to Speech (TTS)
  const speak = (text) => {
    if (isMuted) return;
    // Hapus format markdown/emoji agar pembacaan terdengar alami
    const cleanText = text
      .replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g, '')
      .replace(/[*#`{}[\]]/g, '');

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'id-ID';
    window.speechSynthesis.speak(utterance);
  };

  // Speech to Text (STT)
  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Browser Anda tidak mendukung Input Suara.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onerror = (event) => {
      console.error(event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event) => {
      const speechToText = event.results[0][0].transcript;
      setInput(speechToText);
      // Auto-send the transcribed speech
      sendMessage(null, speechToText);
    };

    recognition.start();
  };

  const sendMessage = async (e, directText = null) => {
    if (e) e.preventDefault();
    
    const userText = (directText || input).trim();
    if (!userText || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setLoading(true);

    try {
      const token = sessionStorage.getItem('auth_token');
      const res = await axios.post(`${API_BASE}/chat`, { message: userText }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      setMessages((prev) => [...prev, { sender: 'bot', text: res.data.reply }]);
      speak(res.data.reply);
    } catch (err) {
      const errorMsg = err.response && err.response.data && err.response.data.reply
        ? err.response.data.reply
        : 'Maaf, terjadi kesalahan saat menghubungi server AI.';
      setMessages((prev) => [...prev, { sender: 'bot', text: errorMsg }]);
      speak(errorMsg);
    }

    setLoading(false);
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button className="ai-chat-btn" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? '✕' : '🤖'}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="ai-chat-window">
          <div className="ai-chat-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🤖</span> PSTI Smart Assistant
            </div>
            <button 
              className="sound-toggle-btn" 
              onClick={() => {
                const newMuteState = !isMuted;
                setIsMuted(newMuteState);
                if (!newMuteState) {
                  speak("Suara asisten diaktifkan.");
                } else {
                  window.speechSynthesis.cancel();
                }
              }}
              title={isMuted ? "Aktifkan Suara" : "Senyapkan Suara"}
            >
              {isMuted ? '🔇' : '🔊'}
            </button>
          </div>

          <div className="ai-chat-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`ai-msg ${msg.sender}`} dangerouslySetInnerHTML={formatMessage(msg.text)}>
              </div>
            ))}
            {loading && (
              <div className="ai-msg bot typing-container">
                <div className="typing-dot"></div>
                <div className="typing-dot"></div>
                <div className="typing-dot"></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="ai-chat-input-area" onSubmit={sendMessage}>
            <button 
              type="button" 
              className={`mic-btn ${isListening ? 'listening' : ''}`} 
              onClick={startSpeechRecognition}
              title="Perintah Suara"
            >
              🎤
            </button>
            <input
              type="text"
              placeholder={isListening ? "Mendengarkan..." : "Ketik perintah atau tanya..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button type="submit" disabled={loading} className="send-btn">
              ➤
            </button>
          </form>
        </div>
      )}
    </>
  );
}
