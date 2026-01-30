import dotenv from "dotenv";
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;

async function listMyModels() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

  try {
    console.log("🔍 Asking Google for available models...");
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      console.error("❌ API Access Error:", data.error.message);
      return;
    }

    console.log("\n✅ AVAILABLE MODELS FOR YOUR KEY:");
    console.log("-----------------------------------");
    
    // Filter for models that support "generateContent"
    const validModels = data.models.filter(m => 
      m.supportedGenerationMethods.includes("generateContent")
    );

    if (validModels.length === 0) {
      console.log("⚠️ No models found that support content generation.");
    } else {
      validModels.forEach(m => {
        console.log(`Model Name: ${m.name.replace("models/", "")}`);
      });
    }
    console.log("-----------------------------------");
    console.log("👉 Pick one of the names above and put it in src/ai/gemini.js");

  } catch (error) {
    console.error("❌ Network Error:", error.message);
  }
}

listMyModels();