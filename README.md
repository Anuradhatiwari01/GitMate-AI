# 🤖 GitMate AI

**GitMate AI** is a specialized, full-stack AI assistant designed to help developers master Git and GitHub. It analyzes complex version control errors, generates precise Git commands, and explains concepts with simple, logical reasoning. 

Built to behave like a no-nonsense Git mentor, it prevents developers from blindly copying commands that could destroy their repositories by providing warnings for destructive actions like `--force` pushes.

🌐 **Live Demo:** [GitMate AI - Live on Vercel](https://git-mate-ai-phi.vercel.app)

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
```

# Project Setup Guide

##2. Backend Setup (FastAPI)

Navigate to the `backend` directory, create a virtual environment, and install the dependencies.

```bash
cd backend
python -m venv venv
```

### Activate the virtual environment

**Windows:**

```bash
venv\Scripts\activate
```

**Linux/macOS:**

```bash
source venv/bin/activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file inside the `backend` folder and add your Groq API key:

```env
GROQ_API_KEY=your_groq_api_key_here
```

### Run the Backend Server

```bash
uvicorn app.main:app --reload --port 8000
```

The backend server will be available at:

```text
http://localhost:8000
```

---

## 3. Frontend Setup (React/Vite)

Open a **new terminal**, navigate to the `frontend` directory, and install the Node modules.

```bash
cd frontend
npm install
```

### Environment Variables

Create a `.env` file inside the `frontend` folder to connect it to the local backend:

```env
VITE_BACKEND_URL=http://localhost:8000
```

### Start the Vite Development Server

```bash
npm run dev
```

The frontend will be available at the URL shown in your terminal, usually:

```text
http://localhost:5173
```

---

## Author

**Anuradha Tiwari**

* Student, Sitare University | B.Tech Computer Science
* Full Stack Software Developer | AI Agent Developer

