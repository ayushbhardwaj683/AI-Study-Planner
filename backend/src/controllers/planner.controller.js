import Subject from "../models/Subject.js";
import Plan from "../models/Plan.js";
import { generateWeeklySchedule } from "../ai/scheduler.js";
import { analyzeSyllabus } from "../ai/gemini.js"; 
import { createRequire } from "module";
const require = createRequire(import.meta.url);

const loadPdfParse = () => {
    try { return require("pdf-parse").default || require("pdf-parse"); } 
    catch (e) { return null; }
};
const pdfParse = loadPdfParse();


const getUsedSubjectIds = (schedule) => {
    const usedIds = new Set();
    Object.keys(schedule).forEach(day => {
        schedule[day].forEach(task => usedIds.add(task.subjectId));
    });
    return Array.from(usedIds);
};

export const createPlan = async (req, res) => {
  try {
    const { subject, totalTopics, targetHours = 2, difficulty = "medium", deadline } = req.body;

    if (!subject) return res.status(400).json({ message: "Subject is required" });

    let subjectDoc = await Subject.findOne({ userId: req.user, name: subject });

    if (!subjectDoc) {
      const dummyTopics = Array.from({ length: totalTopics || 10 }, (_, i) => ({
          name: `${subject} Unit ${i + 1}`,
          estimatedHours: 1,
          status: "pending"
      }));

      subjectDoc = await Subject.create({
        name: subject,
        userId: req.user,
        totalTopics: Number(totalTopics || 10),
        difficulty,
        topics: dummyTopics
      });
    }

    await Plan.updateMany({ user: req.user }, { isActive: false });

    const allSubjects = await Subject.find({ userId: req.user });

    const weeklySchedule = generateWeeklySchedule(allSubjects, {
        targetHours: Number(targetHours),
        startDate: new Date() 
    });

    const newPlan = new Plan({
      user: req.user,
      subjects: getUsedSubjectIds(weeklySchedule),
      startDate: new Date(),
      deadline: deadline ? new Date(deadline) : undefined,
      weeklySchedule,
      isActive: true
    });

    const savedPlan = await newPlan.save();
    
    const finalPlan = await Plan.findById(savedPlan._id).populate("subjects");

    console.log("✅ Active Plan Saved:", finalPlan._id);
    
  
    res.status(201).json({ plan: finalPlan });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//  Generate Plan 
export const generatePlanFromSyllabus = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    const { targetHours = 2, deadline } = req.body;

    let syllabusText = "";
    if (req.file.mimetype === "application/pdf") {
      try {
        if (!pdfParse) throw new Error("PDF Parser missing");
        const pdfData = await pdfParse(req.file.buffer);
        syllabusText = pdfData.text;
      } catch (pdfError) {
        return res.status(500).json({ message: "PDF Parsing Failed" });
      }
    } else {
      syllabusText = req.file.buffer.toString("utf-8");
    }

    if (!syllabusText.trim()) return res.status(400).json({ message: "Empty file content" });

    const aiAnalysis = await analyzeSyllabus(syllabusText, { dailyHours: targetHours, deadline });

    let subjectDoc = await Subject.findOne({ userId: req.user, name: aiAnalysis.subjectName });
    const newTopics = aiAnalysis.topicsList.map(t => ({ 
        name: t.name, 
        estimatedHours: t.estimatedHours || 1, 
        status: "pending" 
    }));

    if (subjectDoc) {
      const existingNames = new Set(subjectDoc.topics.map(t => t.name.toLowerCase().trim()));
      const filteredTopics = newTopics.filter(t => !existingNames.has(t.name.toLowerCase().trim()));
      
      if (filteredTopics.length > 0) {
          subjectDoc.topics.push(...filteredTopics);
          subjectDoc.totalTopics += filteredTopics.length;
          await subjectDoc.save();
      }
    } else {
      subjectDoc = await Subject.create({
        name: aiAnalysis.subjectName,
        userId: req.user,
        totalTopics: aiAnalysis.totalTopics, 
        difficulty: aiAnalysis.difficulty.toLowerCase(),
        topics: newTopics
      });
    }

    await Plan.updateMany({ user: req.user }, { isActive: false });

    const allSubjects = await Subject.find({ userId: req.user });
    const weeklySchedule = generateWeeklySchedule(allSubjects, {
        targetHours: Number(targetHours),
        startDate: new Date()
    });

    const newPlan = new Plan({
      user: req.user,
      subjects: getUsedSubjectIds(weeklySchedule),
      startDate: new Date(),
      deadline: deadline ? new Date(deadline) : undefined,
      weeklySchedule, 
      isActive: true
    });

    const savedPlan = await newPlan.save();
    

    const finalPlan = await Plan.findById(savedPlan._id).populate("subjects");

    console.log("✅ AI Active Plan Saved:", finalPlan._id);

    res.status(201).json({
      message: "Plan created",
      plan: finalPlan, 
      aiAnalysis
    });

  } catch (error) {
    console.error("Plan Error:", error);
    res.status(500).json({ message: error.message || "Failed to analyze syllabus" });
  }
};

export const markTopicComplete = async (req, res) => {
    res.status(400).json({ message: "Use /subjects/toggle-topic instead" });
};

export const getPlans = async (req, res) => {
  try {
    const plans = await Plan.find({ user: req.user })
        .populate("subjects") 
        .sort({ isActive: -1, createdAt: -1 }); 
    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};