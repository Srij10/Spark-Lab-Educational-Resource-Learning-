import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini API Client
let geminiClient: GoogleGenAI | null = null;

function getGemini(): { client: GoogleGenAI; model: string } {
  // We prefer gemini-3.5-flash for educational scaffolding and generating interactive formats quickly and cost-effectively,
  // aligned with the gemini-api skill guide.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required but missing. Please configure it in your Secrets / Settings.");
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

  return { client: geminiClient, model: "gemini-3.5-flash" };
}

// API endpoint to generate custom educational resources
app.post("/api/generate-resource", async (req, res) => {
  try {
    const { topic, subject, gradeLevel, style } = req.body;

    if (!topic || !subject || !gradeLevel) {
      return res.status(400).json({ error: "Missing required parameters: topic, subject, and gradeLevel." });
    }

    const { client, model } = getGemini();

    const prompt = `
Generate a highly engaging, scaffolded interactive educational resource.
Subject: ${subject} (English, History, Geography, Chemistry, Maths, or Science)
Target Topic: ${topic}
Age Range: ${gradeLevel} (Target educational age between 10-15)
Style theme: ${style || "Standard interactive learning"}

Instructions:
1. Ensure the tone is friendly, encouraging, and uses vivid real-world analogies (e.g. comparing gravity to trampolines, circuits to water pipes, fractions to pizza blocks).
2. The lesson MUST be scaffolded into 3 logical steps representing guided learning.
3. Include 3 highly interactive multiple-choice, fill-in-the-blank, or true-false practice questions.
4. Each question MUST contain a "scaffoldHint" which does NOT give away the answer but asks a guiding, Socratic question to help the student realize the answer themselves.
5. Provide a suggested interactive simulation concept suited for this concept. Decide which standard HTML simulation widget we should render:
   - "fractions" (for maths fractions / visual parts)
   - "ecosystem" (for food chains/interdependence)
   - "circuits" (current, resistance, voltage sliders)
   - "gravity" (weight on different planets)
   - "balance" (balancing weights on an algebraic line, e.g. x + 3 = 8)
   - "ratios" (mixing colored liquids/drops)
   - "generic" (custom simple visual concept slider)
   
Please output response adhering exactly to the specified JSON schema.
`;

    const systemInstruction = `You are a world-class middle school educator specialized in scaffolded learning. Your job is to structure educational content for 10-15 year olds across STEM, English, History, and Geography subjects. Never use overly dry or complex technical jargon without immediate and fun analogies. Always focus on building conceptual understanding piece by piece. Respond strictly in the specified JSON schema.`;

    const response = await client.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            subject: { type: Type.STRING },
            gradeLevel: { type: Type.STRING },
            hook: { type: Type.STRING, description: "A catchy real-world hook or interesting mystery about the topic." },
            visualAnalogy: { type: Type.STRING, description: "A fun visual analogy comparing the abstract topic to a common physical object/mechanism." },
            scaffoldedSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Step name, e.g., 'Step 1: The Building Block'" },
                  explanation: { type: Type.STRING, description: "Clear, engaging explanation written with friendly analogies." },
                  keyTerm: { type: Type.STRING, description: "An important bold dictionary term" },
                  keyTermDefinition: { type: Type.STRING, description: "Friendly explanation of the term." }
                },
                required: ["title", "explanation", "keyTerm", "keyTermDefinition"]
              }
            },
            interactiveSimulationConcept: { type: Type.STRING, description: "Instructions for how to use the interactive simulation widget for this topic." },
            sandboxTask: { type: Type.STRING, description: "A specific challenge/mission for the student to solve using the sandbox/simulation widget." },
            simulationType: { type: Type.STRING, description: "Must be exactly one of: 'fractions', 'ecosystem', 'circuits', 'gravity', 'balance', 'ratios', 'generic'" },
            practiceQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Unique question slug like 'q1', 'q2'" },
                  type: { type: Type.STRING, description: "Must be: 'multiple-choice', 'true-false' or 'fill-blank'" },
                  questionText: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "List of 3-4 options (only for 'multiple-choice'). Fill-blank and True/False do not need this or should be left empty."
                  },
                  correctAnswer: { type: Type.STRING, description: "The exact correct answer (string). If multiple-choice, it must match one of the options exactly." },
                  scaffoldHint: { type: Type.STRING, description: "A Socratic, helpful hint to guide the user when they get the answer wrong. Do NOT reveal the answer, instead ask a helpful question!" },
                  explanationOfAnswer: { type: Type.STRING, description: "Engaging explanation of why this is correct." }
                },
                required: ["id", "type", "questionText", "correctAnswer", "scaffoldHint", "explanationOfAnswer"]
              }
            }
          },
          required: [
            "topic", "subject", "gradeLevel", "hook", "visualAnalogy",
            "scaffoldedSteps", "interactiveSimulationConcept", "sandboxTask", 
            "simulationType", "practiceQuestions"
          ]
        }
      }
    });

    if (!response.text) {
      throw new Error("No response content from Gemini.");
    }

    const cleanedText = response.text.trim();
    const resourceData = JSON.parse(cleanedText);
    
    // Assign a beautiful educational illustration image url based on subject topic matching
    const normSub = (subject || "").toLowerCase();
    const normTopic = (topic || "").toLowerCase();
    let illustration = "";

    if (normSub.includes("math") || normTopic.includes("fraction") || normTopic.includes("ratio") || normTopic.includes("algebra") || normTopic.includes("balance")) {
      if (normTopic.includes("ratio")) {
        illustration = "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&q=80&w=600&h=400";
      } else if (normTopic.includes("fraction")) {
        illustration = "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600&h=400";
      } else {
        illustration = "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=600&h=400";
      }
    } else if (normSub.includes("english") || normSub.includes("writing") || normTopic.includes("metaphor") || normTopic.includes("poetry") || normTopic.includes("speech") || normTopic.includes("grammar")) {
      illustration = "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&q=80&w=600&h=400";
    } else if (normSub.includes("history") || normTopic.includes("roman") || normTopic.includes("ancient") || normTopic.includes("empire") || normTopic.includes("historic")) {
      illustration = "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&q=80&w=600&h=400";
    } else if (normSub.includes("geography") || normTopic.includes("tectonic") || normTopic.includes("plate") || normTopic.includes("map") || normTopic.includes("volcano") || normTopic.includes("earth")) {
      illustration = "https://images.unsplash.com/photo-1461088945293-0c17689e48ac?auto=format&fit=crop&q=80&w=600&h=400";
    } else if (normSub.includes("science") || normSub.includes("astron") || normSub.includes("chem") || normTopic.includes("space") || normTopic.includes("orbit") || normTopic.includes("planet") || normTopic.includes("gravity")) {
      if (normTopic.includes("space") || normTopic.includes("orbit") || normTopic.includes("planet") || normTopic.includes("gravity") || normTopic.includes("star") || normTopic.includes("astron")) {
        illustration = "https://images.unsplash.com/photo-1454789548928-9efd52dc4031?auto=format&fit=crop&q=80&w=600&h=400";
      } else if (normTopic.includes("atom") || normTopic.includes("chem") || normSub.includes("chem") || normTopic.includes("element") || normTopic.includes("periodic") || normTopic.includes("bond")) {
        illustration = "https://images.unsplash.com/photo-1617155093730-a8bf47be792d?auto=format&fit=crop&q=80&w=600&h=400";
      } else if (normTopic.includes("circuit") || normTopic.includes("wire") || normTopic.includes("electr")) {
        illustration = "https://images.unsplash.com/photo-1517420712361-294299349913?auto=format&fit=crop&q=80&w=600&h=400";
      } else if (normTopic.includes("eco") || normTopic.includes("food") || normTopic.includes("animal") || normTopic.includes("plant") || normTopic.includes("chain")) {
        illustration = "https://images.unsplash.com/photo-1500485035595-cbe6f645feb1?auto=format&fit=crop&q=80&w=600&h=400";
      } else {
        illustration = "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80&w=600&h=400"; // physics / science lab general
      }
    } else {
      const sanitizedTopic = encodeURIComponent(topic.trim().slice(0, 30));
      illustration = `https://picsum.photos/seed/${sanitizedTopic}/600/400`;
    }

    resourceData.illustrationUrl = illustration;
    res.json(resourceData);
  } catch (error: any) {
    console.error("Error generating resource:", error);
    res.status(500).json({ error: error.message || "Failed to generate resource" });
  }
});

// AI Tutor chat helper for active scaffolded chats
app.post("/api/ask-tutor", async (req, res) => {
  try {
    const { messages, topic, subject, gradeLevel, questionContext } = req.body;

    if (!topic || !messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Missing required parameters: topic or messages array." });
    }

    const { client, model } = getGemini();

    const formattedMessages = messages.map(m => {
      return {
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.content }]
      };
    });

    const systemInstruction = `You are "Pip the Interactive Tutor", a playful, extremely encouraging visual mentor for kids aged 10-15 studying English, History, Geography, Chemistry, Maths, and Science.
Subject: ${subject}
Current Topic: ${topic}
Grade Level student age: ${gradeLevel}
${questionContext ? `Current Question Context: "${questionContext}"` : ""}

CRITICAL GUIDELINES:
1. NEVER directly give away the correct answer! That defeats scaffolded learning.
2. Use Socratic Questioning: guide the student by pointing out a neat analogy (like word puzzles, historical footprints, climate maps, molecular bonding, or mechanical gears) or asking them a simplified sub-question.
3. Be playful and use fun expressions. Celebrate effort, e.g., "Spectacular attempt! You are so close!", or "Aha! That's a super good direction. Let's think about..."
4. Keep answers brief (less than 120 words) so middle schoolers don't get overwhelmed with walls of text. Be clear, use bullet points, and wrap key terms in double asterisks.`;

    const chatResponse = await client.models.generateContent({
      model,
      contents: formattedMessages,
      config: {
        systemInstruction,
        temperature: 0.8,
      }
    });

    res.json({ message: chatResponse.text });
  } catch (error: any) {
    console.error("Error asking tutor:", error);
    res.status(500).json({ error: error.message || "Tutor server error" });
  }
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
