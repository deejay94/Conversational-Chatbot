import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { config as loadEnv } from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

loadEnv();

export default defineConfig({
  plugins: [
    react(),
    {
      name: "vite-backend-route",
      configureServer(server) {
        server.middlewares.use("/api/chat", async (req: any, res: any, next: () => void) => {
          if (req.method !== "POST") return next();

          let body = '';
          req.on('data', (chunk: any) => body += chunk.toString());
          req.on('end', async () => {
            try {
              const { messages } = JSON.parse(body);
              
              // Format conversation history for Gemini
              const conversationHistory = messages.map((msg: any) => 
                `${msg.role === 'user' ? 'Human' : 'Assistant'}: ${msg.text}`
              ).join('\n');
              
              const prompt = `${conversationHistory}\nAssistant:`;
              
              // Generate api key and model
              const ai = new GoogleGenerativeAI(process.env.VITE_GEMINI_API_KEY!);
              // Use the model
              const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
              // Generate content
              const result = await model.generateContent(prompt);

              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ message: result.response.text() }));
            } catch (err) {
              console.error(err);
              res.statusCode = 500;
              res.end(JSON.stringify({ error: "Something went wrong." }));
            }
          });
        });
      },
    },
  ],
});
