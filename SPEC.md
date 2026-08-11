# GitMate AI — Project Specification

## 1. Project Overview

I want to build an AI-powered chatbot called **GitMate AI**.

GitMate AI is a specialized AI assistant for Git and GitHub concepts, mainly designed for beginner and intermediate developers.

The main purpose of the chatbot is to help users:

- Understand Git and GitHub concepts.
- Learn Git commands.
- Understand Git errors.
- Diagnose common Git problems.
- Generate Git commands based on a user's situation.
- Understand what each generated command does.
- Learn Git through interactive explanations rather than simply receiving an answer.

The chatbot should feel like a modern developer tool, not a generic AI chatbot.

---

## 2. Main Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- JavaScript
- Lucide React for icons

### Backend
- Python
- FastAPI

### AI
- Groq API
- Groq-supported LLM

The Groq API will be responsible for generating the chatbot's responses.

The Groq API key must be stored securely in the backend environment variables.

**Example:**
```
GROQ_API_KEY=your_groq_api_key
```

The API key must **never** be exposed in the React frontend.

---

## 3. Application Architecture

The basic flow should be:

```
User
  ↓
React Frontend
  ↓
FastAPI Backend
  ↓
Groq API
  ↓
AI Response
  ↓
FastAPI
  ↓
React Frontend
```

- The frontend should only communicate with the FastAPI backend.
- The backend should handle communication with Groq.

---

## 4. Main Chatbot Capabilities

### A. Git Concept Explainer

The chatbot should explain Git and GitHub concepts in simple language.

**Examples:**

- What is Git?
- What is GitHub?
- What is a repository?
- What is a commit?
- What is staging?
- What is a branch?
- What is HEAD?
- What is origin?
- What is a remote?
- What is merge?
- What is rebase?
- What is stash?
- What is cherry-pick?
- What is a pull request?
- What is fork?
- What is clone?

The chatbot should use:

- Simple explanations
- Examples
- Commands where useful
- Practical situations
- Short comparisons when concepts are confusing

---

## 5. Git Command Explainer

Users should be able to ask about any Git command.

**Example:**
> What does `git stash` do?

The chatbot should explain:

| Section | Description |
|---|---|
| **Command** | `git stash` |
| **What it does** | A simple explanation. |
| **When to use it** | A practical situation. |
| **Example** | Show a realistic example. |
| **Related commands** | e.g. `git stash list`, `git stash pop` |

The goal is to help the user **understand** the command instead of just memorizing it.

---

## 6. Git Command Generator

The user should be able to describe a situation in normal language.

**Example:**
> I created a new branch called `login` and I want to push it to GitHub.

The chatbot should generate the required commands:

```bash
git checkout -b login
git add .
git commit -m "Add login feature"
git push -u origin login
```

Then **explain every command**.

**Example:**

- `git checkout -b login` — Creates and switches to the new branch.
- `git push -u origin login` — Pushes the local branch to GitHub and sets the upstream branch.

The chatbot should prioritize **understandable explanations** over simply dumping commands.

---

## 7. Git Error Analyzer

This is one of the **main features** of GitMate AI.

The user should be able to paste a Git error.

**Example:**
```
! [rejected] main -> main (non-fast-forward)
error: failed to push some refs to ...
```

The chatbot should analyze the error and provide:

1. What the error means.
2. Why it usually happens.
3. What the user should check.
4. Recommended solution.
5. Required commands.
6. Explanation of those commands.
7. Important warnings if a command can cause data loss.

**Example response structure:**

> **What happened?**
> Your local branch is behind the remote branch.
>
> **Why?**
> The remote repository contains commits that your local repository does not have.
>
> **Recommended solution:**
> ```bash
> git pull origin main
> git push origin main
> ```

The explanation should be beginner-friendly.

---

## 8. Git Problem Solver

Users should be able to describe their Git situation in normal language.

**Examples:**

- I accidentally committed the wrong file.
- I want to undo my last commit.
- I created a branch but I don't know how to push it.
- I have a merge conflict.
- I accidentally committed directly to main.

The chatbot should:
- Understand the situation and recommend an appropriate Git workflow.
- Explain the reasoning behind the recommended solution.

---

## 9. Merge Conflict Helper

The chatbot should specifically help users understand merge conflicts.

**Example:**
> I have a merge conflict. What should I do?

The chatbot should explain:

1. Why merge conflicts happen.
2. How to identify conflicted files.
3. How conflict markers work.
4. How to decide which changes to keep.
5. How to mark the conflict as resolved.
6. How to complete the merge.

**Useful commands can include:**
```bash
git status
git add <file>
git commit
```

The explanation should focus on understanding the process.

---

## 10. Git vs GitHub Education

The chatbot should clearly explain the difference between Git and GitHub.

```
Git    = Version control system

GitHub = Platform for hosting and collaborating
         on Git repositories
```

It should be able to answer beginner questions around:

- Git
- GitHub
- Repository
- Remote
- Origin
- Push
- Pull
- Clone
- Fork
- Pull Request

---

## 11. Command Safety

GitMate AI should be careful when suggesting potentially destructive commands.

**Examples:**
```bash
git reset --hard
git push --force
git clean -fd
```

When such commands are relevant, the chatbot should clearly explain:

- What the command does.
- Why it is being suggested.
- What could be lost.
- Whether there is a safer alternative.

The chatbot should **prefer safer solutions** whenever possible.

---

## 12. Interactive Chat Experience

The chatbot should not feel like a basic text box. The interface should be highly interactive and modern.

Users should be able to:

- Start a new conversation.
- Continue previous conversations during the session.
- Copy AI-generated commands.
- Copy code blocks.
- Send follow-up questions.
- See loading states.
- See clear error states.
- Easily distinguish user and AI messages.
- Ask follow-up questions naturally.

AI responses should support properly formatted:

- Code blocks
- Inline code
- Headings
- Lists
- Tables where useful
- Important warnings
- Step-by-step instructions

---

## 13. Chat Interface Design

The interface should have a **modern Apple-inspired developer aesthetic**.

**Design characteristics:**
- Minimal
- Clean
- Premium
- Spacious
- Smooth
- Modern
- Developer-focused

The design should combine:
> **Apple-inspired minimalism + GitHub/developer aesthetics.**

The interface should visually communicate that this is a tool for developers.

---

## 14. Light and Dark Mode

The application must support:

### Light Mode
A clean, bright interface with:
- White/off-white backgrounds
- Subtle borders
- Soft shadows
- Clean typography
- Minimal GitHub-inspired accents

### Dark Mode
A developer-focused dark interface with:
- Deep dark background
- Dark cards
- Subtle borders
- Good code-block contrast
- Comfortable text colors
- GitHub-inspired dark UI feeling

Users should be able to switch between light and dark mode using a visible **theme toggle**.

The selected theme should **persist** during the user's session.

---

## 15. Suggested UI Structure

```
┌─────────────────────────────────────────────────────────┐
│ GitMate AI                              Theme Toggle     │
├───────────────┬─────────────────────────────────────────┤
│               │                                         │
│  GitMate AI   │       Welcome to GitMate AI            │
│               │                                         │
│  + New Chat   │       Your Git & GitHub Assistant      │
│               │                                         │
│  Recent       │       [ Suggested Questions ]          │
│  Chats        │                                         │
│               │                                         │
│  Chat 1       │       Chat Messages                    │
│  Chat 2       │                                         │
│  Chat 3       │                                         │
│               │                                         │
│               │                                         │
├───────────────┴─────────────────────────────────────────┤
│  Ask GitMate anything...                    Send        │
└─────────────────────────────────────────────────────────┘
```

The exact design can be improved during implementation, but the overall experience should remain **simple and uncluttered**.

---

## 16. Landing / Empty Chat State

When there are no messages, show a polished welcome screen.

**Example:**

> **GitMate AI**
>
> Your Git & GitHub learning companion.
>
> - Understand Git.
> - Debug Git errors.
> - Generate commands.
> - Learn by doing.

Below this, show **interactive suggestion cards** such as:

- What is `git rebase`?
- Explain merge conflicts
- Why is `git push` failing?
- How do I create and push a branch?

Clicking a suggestion should **automatically send it as a question**.

---

## 17. Code Block Experience

Since this is a developer-focused chatbot, code blocks should have a polished interface.

Each code block should have:

- Language label
- Copy button
- Proper syntax highlighting
- Clean spacing
- Dark/light theme compatibility

**Example:**
```
┌──────────────────────────────────────┐
│ bash                         Copy    │
├──────────────────────────────────────┤
│ git checkout -b feature/login        │
│ git push -u origin feature/login     │
└──────────────────────────────────────┘
```

---

## 18. Suggested Question Cards

The home screen should provide useful quick actions.

**Examples:**

| Category | Example |
|---|---|
| **Learn Git** | Explain Git branches |
| **Debug** | Why did my git push fail? |
| **Commands** | How do I create a new branch? |
| **Understand** | Merge vs Rebase |

These should be **clickable**.

---

## 19. AI Personality / Behavior

GitMate AI should behave like a **patient technical mentor**, not a generic chatbot.

The AI should:

- Use simple language.
- Explain concepts step-by-step.
- Give practical examples.
- Avoid unnecessary jargon.
- Explain commands instead of only listing them.
- Ask for missing information when necessary.
- Be honest when it is uncertain.
- Distinguish between likely causes and confirmed causes.
- Avoid pretending that it executed a command.
- Avoid pretending that it inspected a repository.
- Prioritize safe Git practices.

For beginner questions, explanations should be beginner-friendly.
For advanced questions, the AI can provide deeper technical details.

---

## 20. Conversation Behavior

The chatbot should remember the context of the current conversation.

**Example:**

> **User:** What is a branch?
> *(AI explains branches.)*
>
> **User:** How do I create one?
> *(The AI should understand that "one" refers to a Git branch.)*
>
> **User:** And how do I push it?
> *(The AI should continue from the same context.)*

---

## 21. Backend API

The FastAPI backend should initially have a simple chat endpoint.

**Endpoint:**
```
POST /api/chat
```

**Request:**
```json
{
  "messages": [
    {
      "role": "user",
      "content": "Explain git rebase"
    }
  ]
}
```

**Response:**
```json
{
  "response": "..."
}
```

The backend should:

1. Receive the conversation.
2. Apply GitMate AI's system instructions.
3. Send the conversation to Groq.
4. Receive the AI response.
5. Return the response to React.

Groq supports chat-completion requests using a sequence of messages and system instructions, which fits this conversational architecture.

---

## 22. Backend Structure

Use a simple and maintainable structure.

```
backend/
│
├── app/
│   ├── main.py
│   │
│   ├── routes/
│   │   └── chat.py
│   │
│   ├── services/
│   │   └── ai_service.py
│   │
│   ├── schemas/
│   │   └── chat.py
│   │
│   └── prompts/
│       └── gitmate_prompt.py
│
├── .env
├── .gitignore
└── requirements.txt
```

Keep the architecture simple.

---

## 23. Frontend Structure

```
frontend/
│
├── src/
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Sidebar.jsx
│   │   ├── ChatWindow.jsx
│   │   ├── ChatMessage.jsx
│   │   ├── ChatInput.jsx
│   │   ├── CodeBlock.jsx
│   │   ├── SuggestionCard.jsx
│   │   └── ThemeToggle.jsx
│   │
│   ├── pages/
│   │   └── ChatPage.jsx
│   │
│   ├── services/
│   │   └── chatApi.js
│   │
│   ├── hooks/
│   │   └── useTheme.js
│   │
│   ├── App.jsx
│   └── main.jsx
│
└── package.json
```

Use **reusable components** instead of putting the entire interface inside one component.

---

## 24. Environment Variables

The backend should use:

```
GROQ_API_KEY=your_groq_api_key
```

The API key must remain on the **backend**.

Do **not** expose it through React or frontend environment variables.

---

## 25. Overall User Journey

The intended user experience is:

```
Open GitMate AI
        ↓
See modern Git-themed interface
        ↓
Choose a suggested question
        ↓
Ask a Git/GitHub question
        ↓
AI analyzes the question
        ↓
Receive clear explanation
        ↓
See commands/examples if relevant
        ↓
Copy commands
        ↓
Ask follow-up question
        ↓
Continue conversation
```

---

## 26. Project Goal

The final application should feel like a **specialized AI developer assistant** for Git and GitHub learning.

It should **not** simply be:
> ChatGPT + Git-themed UI

The specialization should come from:

- Git-focused system instructions
- Git-specific response structure
- Git error analysis
- Command generation
- Command explanations
- Safety warnings
- Developer-focused UI
- Interactive Git learning experience

The final product should demonstrate:

```
React
+
Tailwind CSS
+
FastAPI
+
LLM API integration
+
Prompt engineering
+
API architecture
+
Modern UI/UX
+
Git/GitHub domain knowledge
```

---

## 27. Development Priority

Build the project in this order:

### Phase 1
Create the React + Vite + Tailwind frontend.
Build:
- Main layout
- Sidebar
- Chat window
- Chat input
- Welcome screen
- Suggestion cards
- Message UI
- Code blocks
- Copy buttons
- Light/dark mode

### Phase 2
Create the FastAPI backend.
Implement:
- `POST /api/chat`

### Phase 3
Integrate Groq API.

### Phase 4
Create GitMate AI's specialized system prompt.

### Phase 5
Improve Git error analysis.

### Phase 6
Improve command generation and command explanations.

### Phase 7
Polish animations, loading states, error states, responsiveness, and overall UI/UX.

> **Note:** The implementation should be incremental. After every phase, run and test the application before moving to the next phase.
