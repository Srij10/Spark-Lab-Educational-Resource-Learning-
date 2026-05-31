# 🚀 Socratic STEM Sandbox: Local Run Guide

This full-stack application uses **React + TypeScript + Tailwind CSS** for the interactive front-end and aSocratic Socratic **Node.js + Express** backend integrated with the modern **Gemini Developer API** for real-time worksheet generation and adaptive Socratic tutoring!

Follow this step-by-step guide to run the app on your local computer.

---

## 📋 Prerequisites

Before starting, make sure you have the following installed on your machine:
1. **Node.js** (v18 or higher is recommended)
   - [Download Node.js](https://nodejs.org/) (Installing Node.js will automatically install `npm`).
2. A code editor like **Visual Studio Code** (optional but highly recommended).

---

## ⚙️ Quick Local Setup

### 1. Download or Extract the Files
Extract the ZIP archive of this project to a folder on your computer (e.g., `Documents/socratic-stem-sandbox`).

### 2. Open Your Terminal / Command Prompt
Navigate into your project directory:
```bash
cd /path/to/extracted/socratic-stem-sandbox
```

### 3. Install Dependencies
Run the install command to configure the workspace packages automatically:
```bash
npm install
```

### 4. Configure Your API Secrets (Optional)
To use the real-time AI Worksheet Builder or speak with Pip the Socratic Tutor locally, you will need a Gemini API Key.
1. Get a free API Key from [Google AI Studio](https://aistudio.google.com/).
2. Create a file named `.env` in the root directory (where `package.json` resides).
3. Add the following line to the `.env` file:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```
   *(Note: The curated default worksheets like **Cells**, **Fractions**, and **Circuits** will run perfectly even if you don't provide an API key!)*

---

## 🖥️ Running the Application

### 🚀 Running in Development Mode
To boot up the development server with live reload and Vite hot-module support, run:
```bash
npm run dev
```

Once the terminal outputs that the server is online, open your web browser and navigate to:
```url
http://localhost:3000
```
*(The express backend proxies all requests, and Vite serves hot assets directly through Port 3000.)*

---

## 📦 Building for Production

To compile files down to professional production-grade code, run:
```bash
# 1. Compile client assets and bundle Express wrapper
npm run build

# 2. Boot production engine host
npm start
```

---

## 📂 Project Architecture Reference

Here is a quick overview of how the codebase is organized:

```text
├── server.ts                 # Full-stack Express server host (Vite middleware proxy)
├── src/
│   ├── App.tsx               # Primary educational learning layout and state logic
│   ├── main.tsx              # React bootloader index
│   ├── index.css             # Tailwind vector style bindings
│   ├── curatedResources.ts   # Local database featuring complete cell, circuit & fraction curriculums
│   ├── types.ts              # TypeScript type safety definitions
│   └── components/
│       ├── InteractiveWidget.tsx  # Dynamic interactive sliders simulation sandbox
│       └── TutorChat.tsx          # Real-time chat console speaking with Pip Socratic Tutor
├── index.html                # Main SPA web container
├── package.json              # Script automation and package registrations
└── LOCAL_SETUP.md            # This instruction manual
```

Happy interactive learning! 🌟
