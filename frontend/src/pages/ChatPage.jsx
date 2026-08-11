import { useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';

// ─── Mock AI responses (replaced by real Groq API in Phase 3) ───────────────

function getMockResponse(userMessage) {
  const msg = userMessage.toLowerCase();

  if (msg.includes('rebase')) {
    return `**Git Rebase** moves your commits on top of another branch's tip, creating a clean linear history.

## How it works

\`\`\`bash
git checkout feature-branch
git rebase main
\`\`\`

This replays each of your feature branch commits on top of the latest \`main\`, as if you had branched off from there today.

**When to use rebase:**
- Keeping a clean history before merging a feature branch
- Updating a local branch with upstream changes instead of merge commits

> ⚠️ **Safety rule:** Never rebase commits that have already been pushed to a shared remote branch. It rewrites history and will cause problems for your teammates.`;
  }

  if (msg.includes('merge conflict') || (msg.includes('conflict') && msg.includes('fix'))) {
    return `**Merge conflicts** happen when Git can't automatically reconcile changes in the same part of a file from two different branches.

## Step-by-step resolution

**1. See which files are conflicted:**
\`\`\`bash
git status
\`\`\`

**2. Open a conflicted file.** You'll see conflict markers:
\`\`\`
<<<<<<< HEAD
Your version of the code
=======
Incoming version from the other branch
>>>>>>> feature-branch
\`\`\`

**3. Edit the file** — delete the markers and keep the code you want (or combine both).

**4. Mark the conflict as resolved:**
\`\`\`bash
git add <filename>
\`\`\`

**5. Complete the merge:**
\`\`\`bash
git commit
\`\`\`

The key is that *you* make the decision about what the final code should look like. Git just flags the disagreement.`;
  }

  if (msg.includes('push') && (msg.includes('fail') || msg.includes('failing') || msg.includes('rejected') || msg.includes('why'))) {
    return `Here are the most common reasons \`git push\` fails:

## 1. Remote has commits you don't have (most common)

\`\`\`bash
git pull origin main --rebase
git push origin main
\`\`\`

## 2. You haven't set the upstream branch yet

\`\`\`bash
git push -u origin <your-branch-name>
\`\`\`

## 3. Authentication problem

Make sure your SSH key or personal access token is configured correctly. GitHub removed password authentication in 2021.

> ⚠️ If someone suggests \`git push --force\`, be careful — it overwrites remote history. Only use it on your own private branches.

What exact error message are you seeing? Paste it and I can give you a precise fix.`;
  }

  if (msg.includes('branch')) {
    return `## Creating and pushing a new branch

**Step 1 — Create the branch and switch to it:**
\`\`\`bash
git checkout -b feature/my-feature
\`\`\`

**Step 2 — Make your changes, then commit:**
\`\`\`bash
git add .
git commit -m "Add my feature"
\`\`\`

**Step 3 — Push to GitHub and set upstream tracking:**
\`\`\`bash
git push -u origin feature/my-feature
\`\`\`

The \`-u\` flag sets the upstream so future \`git push\` and \`git pull\` work without specifying the remote name.

**Handy branch commands:**
\`\`\`bash
git branch          # list local branches
git branch -a       # list all including remote
git switch main     # switch back to main
git branch -d feature/my-feature  # delete after merging
\`\`\``;
  }

  if (msg.includes('merge') && msg.includes('rebase')) {
    return `**Merge vs Rebase** — both integrate changes between branches but in different ways.

## git merge

\`\`\`bash
git checkout main
git merge feature-branch
\`\`\`

- Creates a **merge commit** that joins both histories
- **Non-destructive** — preserves the complete story of what happened
- Safe for shared/public branches
- History looks like a river with tributaries

## git rebase

\`\`\`bash
git checkout feature-branch
git rebase main
\`\`\`

- Moves your commits on top of \`main\`, **no merge commit**
- Creates a clean, linear history
- **Rewrites commit hashes** — only safe on local/private branches

## Rule of thumb

> Use **merge** on \`main\` and shared branches. Use **rebase** to clean up local feature branches before merging.`;
  }

  if (msg.includes('undo') || msg.includes('last commit') || (msg.includes('commit') && msg.includes('revert'))) {
    return `## Undoing your last commit

Choose the right option based on what you want to keep:

**Option 1 — Undo commit, keep changes staged:**
\`\`\`bash
git reset --soft HEAD~1
\`\`\`
Use this to fix a commit message or add a forgotten file.

**Option 2 — Undo commit, unstage changes (but keep files):**
\`\`\`bash
git reset HEAD~1
\`\`\`
Your code changes survive but are no longer staged.

**Option 3 — Undo commit AND discard all changes:**
\`\`\`bash
git reset --hard HEAD~1
\`\`\`
> ⚠️ This permanently deletes your uncommitted changes. Use with caution.

**If the commit was already pushed to a shared branch:**
\`\`\`bash
git revert HEAD
\`\`\`
\`git revert\` creates a *new* commit that undoes the previous one — safe for shared history.`;
  }

  return `👋 I'm **GitMate AI** — your specialized Git & GitHub assistant!

The backend API (Groq) isn't connected yet, but the frontend is fully working. Once connected in **Phase 3**, I'll be able to:

- Explain any Git or GitHub concept
- Analyze Git errors you paste in
- Generate the exact commands you need
- Walk you through merge conflicts, rebasing, and more

**Try clicking one of the suggestion cards** on the welcome screen to see sample responses — those are already wired up! 🚀`;
}

// ─── ChatPage Component ───────────────────────────────────────────────────────

/**
 * ChatPage — owns all chat state and orchestrates Sidebar + ChatWindow.
 * This is where API calls will be made in Phase 3.
 */
export default function ChatPage() {
  const [chats, setChats] = useState([]);           // Sidebar chat list
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);     // Current conversation
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // ── Core send logic ────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || isLoading) return;

    // Create a new chat entry in the sidebar on first message
    let chatId = activeChatId;
    if (!chatId) {
      chatId = `chat-${Date.now()}`;
      const title = content.length > 42
        ? content.slice(0, 42).trimEnd() + '…'
        : content;
      setChats(prev => [{ id: chatId, title }, ...prev]);
      setActiveChatId(chatId);
    }

    const userMsg = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // ── TODO Phase 3: replace this block with a real API call ──────────────
    await new Promise(r => setTimeout(r, 1100 + Math.random() * 400));
    const aiContent = getMockResponse(content);
    // ──────────────────────────────────────────────────────────────────────

    const aiMsg = {
      id: `msg-ai-${Date.now()}`,
      role: 'assistant',
      content: aiContent,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, aiMsg]);
    setIsLoading(false);
  }, [activeChatId, isLoading]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSend = useCallback(() => {
    sendMessage(input);
  }, [input, sendMessage]);

  const handleSuggestionClick = useCallback((prompt) => {
    sendMessage(prompt);
  }, [sendMessage]);

  const handleNewChat = useCallback(() => {
    setActiveChatId(null);
    setMessages([]);
    setInput('');
  }, []);

  const handleSelectChat = useCallback((chatId) => {
    // Phase 3+: load persisted messages for this chatId
    setActiveChatId(chatId);
  }, []);

  const handleDeleteChat = useCallback((chatId) => {
    setChats(prev => prev.filter(c => c.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
    }
  }, [activeChatId]);

  return (
    <div className="flex flex-1 overflow-hidden">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />
      <ChatWindow
        messages={messages}
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        onSuggestionClick={handleSuggestionClick}
        isLoading={isLoading}
      />
    </div>
  );
}
