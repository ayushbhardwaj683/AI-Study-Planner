

import dotenv from "dotenv";
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;


const MODELS_TO_TRY = [
  "gemini-2.0-flash-exp",  
  "gemini-2.0-flash",      
  "gemini-flash-latest",    
  "gemini-1.5-flash"       
];


const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const analyzeSyllabus = async (syllabusText, preferences) => {
  const { dailyHours, deadline } = preferences;

  const promptText = `
    You are an AI Study Planning Assistant.
    
    DATA:
    - Syllabus: "${syllabusText.substring(0, 15000).replace(/"/g, "'")}" 
    - Hours/Day: ${dailyHours}
    - Deadline: ${deadline || "30 days"}
    
    TASK:
    1. Extract Subject Name.
    2. List Study Topics.
    3. Estimate total topics count.
    4. Set Difficulty (Easy/Medium/Hard).
    
    OUTPUT JSON ONLY:
    {
      "subjectName": "String",
      "totalTopics": Number,
      "difficulty": "String",
      "topicsList": [ { "name": "Topic 1", "estimatedHours": 1 } ]
    }
  `;

  let lastError = null;


  for (const modelName of MODELS_TO_TRY) {
    try {

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`;
      
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }]
        })
      });

      const data = await response.json();

   
      if (!response.ok) {
        if (response.status === 429 || data.error?.message?.includes("Quota")) {
          console.warn(`⚠️ Quota hit on ${modelName}. Switching to next model...`);
          lastError = new Error(`Quota exceeded on ${modelName}`);
          continue; 
        }
        throw new Error(data.error?.message || `API Error ${response.status}`);
      }

 
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error("No text returned from AI");

      const jsonString = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
      return JSON.parse(jsonString); 

    } catch (error) {
      lastError = error;

      if (!error.message.includes("Quota")) {
         console.warn(`❌ Model ${modelName} failed: ${error.message}`);
      }
    }
  }

  console.error("❌ All AI models failed.");
  throw new Error(`AI Analysis Failed. Please wait 1 minute and try again. Last error: ${lastError?.message}`);
};