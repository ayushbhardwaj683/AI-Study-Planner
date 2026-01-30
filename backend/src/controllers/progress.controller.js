


import Progress from "../models/Progress.js";
import Subject from "../models/Subject.js";


export const updateProgress = async (req, res) => {
  try {
    const { subjectId, completedTopics } = req.body;

    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    const progress = await Progress.findOneAndUpdate(
      { user: req.user, subject: subjectId },
      {
        completedTopics,
        totalTopics: subject.totalTopics,
        lastStudiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProgressSummary = async (req, res) => {
  try {
    const userId = req.user;

    const subjects = await Subject.find({ userId });

    for (const subject of subjects) {
      const exists = await Progress.findOne({ user: userId, subject: subject._id });
      
      if (!exists) {
        await Progress.create({
          user: userId,
          subject: subject._id,
          totalTopics: subject.totalTopics,
          completedTopics: 0
        });
      }
    }


    const progressData = await Progress.find({ user: userId })
      .populate("subject");


    const summary = progressData
      .filter(p => p.subject) 
      .map(p => ({
        subjectId: p.subject._id.toString(),
        subjectName: p.subject.name,
        completionPercent: p.totalTopics > 0 
          ? (p.completedTopics / p.totalTopics) * 100 
          : 0,
        lastStudiedAt: p.lastStudiedAt,
      }));

    res.json(summary);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};