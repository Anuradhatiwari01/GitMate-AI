# 🤖 GitMate AI

**GitMate AI** is a specialized, full-stack AI assistant designed to help developers master Git and GitHub. It analyzes complex version control errors, generates precise Git commands, and explains concepts with simple, logical reasoning. 

Built to behave like a no-nonsense Git mentor, it prevents developers from blindly copying commands that could destroy their repositories by providing warnings for destructive actions like `--force` pushes.

🌐 **Live Demo:** [GitMate AI - Live on Vercel]([https://git-mate-ai-phi.vercel.app])

---

## ⚡ Features
* **Error Analysis:** Paste raw Git terminal errors and get plain-English explanations of what went wrong and how to fix it.
* **Command Generation:** Ask for specific Git workflows and receive exact commands formatted in sleek, copyable terminal UI blocks.
* **Contextual Memory:** Multi-session chat history persisted directly in the browser via `localStorage`.
* **Markdown Rendering:** AI responses are formatted precisely with lists, bold text, and syntax-highlighted code blocks for maximum readability.
* **Responsive UI:** A clean, modern interface inspired by professional AI tools like ChatGPT and Claude.

## 🛠️ Tech Stack
**Frontend:**
* React (Vite)
* Tailwind CSS (Styling & Layout)
* React-Markdown & React-Syntax-Highlighter (Response formatting)
* Hosted on **Vercel**

**Backend:**
* Python & FastAPI
* Uvicorn (ASGI server)
* Groq Cloud API (LLM Engine)
* Hosted on **Render**

---

## 💻 Local Setup & Installation

Follow these steps to run GitMate AI on your local machine.

### Prerequisites
* Node.js (v18+)
* Python (3.9+)
* A [Groq Cloud](https://console.groq.com/) API Key

### 1. Clone the Repository
```bash
git clone [https://github.com/Anuradhatiwari01/GitMate-AI.git](https://github.com/Anuradhatiwari01/GitMate-AI.git)
cd GitMate-AI
