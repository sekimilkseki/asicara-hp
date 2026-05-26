/* ============================
   ASICARA AI Chatbot Widget
   ============================ */

(function () {
  const WELCOME = 'こんにちは！ASICARAのAIアシスタントです。\nご質問はお気軽にどうぞ😊';

  let messages = [];
  let isOpen = false;

  // ── DOM構築 ──────────────────────────────────────────
  const widget = document.createElement('div');
  widget.id = 'chatbot-widget';
  widget.innerHTML = `
    <button class="chatbot-toggle" id="chatbot-toggle" aria-label="AIアシスタントを開く">
      <svg class="chatbot-icon-chat" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 2H4a2 2 0 00-2 2v12a2 2 0 002 2h4l4 4 4-4h4a2 2 0 002-2V4a2 2 0 00-2-2z" fill="currentColor"/>
        <path d="M8 10h8M8 7h5" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <svg class="chatbot-icon-close" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    </button>

    <div class="chatbot-panel" id="chatbot-panel" role="dialog" aria-label="AIアシスタント" aria-hidden="true">
      <div class="chatbot-header">
        <div class="chatbot-header-info">
          <div class="chatbot-avatar">AI</div>
          <div>
            <div class="chatbot-name">ASICARA アシスタント</div>
            <div class="chatbot-status">
              <span class="chatbot-status-dot"></span>オンライン
            </div>
          </div>
        </div>
        <button class="chatbot-close-btn" id="chatbot-close" aria-label="閉じる">
          <svg viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </div>

      <div class="chatbot-messages" id="chatbot-messages"></div>

      <div class="chatbot-footer">
        <div class="chatbot-input-row">
          <textarea
            class="chatbot-input"
            id="chatbot-input"
            placeholder="メッセージを入力..."
            rows="1"
            maxlength="500"
            aria-label="メッセージ入力"
          ></textarea>
          <button class="chatbot-send" id="chatbot-send" aria-label="送信">
            <svg viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
        <p class="chatbot-disclaimer">AIによる自動応答です。詳細は<a href="https://lin.ee/1ox5Gqa" target="_blank" rel="noopener">LINE</a>へ。</p>
      </div>
    </div>
  `;
  document.body.appendChild(widget);

  const toggle    = document.getElementById('chatbot-toggle');
  const panel     = document.getElementById('chatbot-panel');
  const closeBtn  = document.getElementById('chatbot-close');
  const msgArea   = document.getElementById('chatbot-messages');
  const input     = document.getElementById('chatbot-input');
  const sendBtn   = document.getElementById('chatbot-send');

  // ── ウェルカムメッセージ表示 ──────────────────────────
  addMessage('assistant', WELCOME);

  // ── 開閉トグル ────────────────────────────────────────
  function openPanel() {
    isOpen = true;
    panel.classList.add('open');
    toggle.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-label', 'AIアシスタントを閉じる');
    setTimeout(() => input.focus(), 300);
  }

  function closePanel() {
    isOpen = false;
    panel.classList.remove('open');
    toggle.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-label', 'AIアシスタントを開く');
  }

  toggle.addEventListener('click', () => isOpen ? closePanel() : openPanel());
  closeBtn.addEventListener('click', closePanel);

  // パネル外クリックで閉じる
  document.addEventListener('click', (e) => {
    if (isOpen && !widget.contains(e.target)) closePanel();
  });

  // ── マークダウン → HTML 変換（アシスタント返答用）────
  function renderMarkdown(text) {
    return text
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/(https?:\/\/[^\s）)、。]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/\n/g, '<br>');
  }

  // ── メッセージ追加 ────────────────────────────────────
  function addMessage(role, text) {
    const div = document.createElement('div');
    div.className = `chatbot-msg chatbot-msg-${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'chatbot-bubble';
    if (role === 'assistant') {
      bubble.innerHTML = renderMarkdown(text);
    } else {
      bubble.textContent = text;
    }

    div.appendChild(bubble);
    msgArea.appendChild(div);
    msgArea.scrollTop = msgArea.scrollHeight;
    return bubble;
  }

  function addTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'chatbot-msg chatbot-msg-assistant chatbot-typing';
    div.innerHTML = '<div class="chatbot-bubble"><span></span><span></span><span></span></div>';
    msgArea.appendChild(div);
    msgArea.scrollTop = msgArea.scrollHeight;
    return div;
  }

  // ── 送信処理 ──────────────────────────────────────────
  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    input.style.height = 'auto';
    sendBtn.disabled = true;

    addMessage('user', text);
    messages.push({ role: 'user', content: text });

    const typing = addTypingIndicator();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      });

      const data = await res.json();
      typing.remove();

      if (res.ok) {
        addMessage('assistant', data.content);
        messages.push({ role: 'assistant', content: data.content });
      } else {
        addMessage('assistant', data.error || 'エラーが発生しました。');
      }
    } catch {
      typing.remove();
      addMessage('assistant', '通信エラーが発生しました。しばらくしてからお試しください。');
    } finally {
      sendBtn.disabled = false;
      input.focus();
    }
  }

  sendBtn.addEventListener('click', sendMessage);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // テキストエリア自動リサイズ
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  });
})();
