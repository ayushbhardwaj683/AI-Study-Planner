import mongoose from "mongoose";
import Subject from "../models/Subject.js";
import Progress from "../models/Progress.js";
import Plan from "../models/Plan.js"; 

export const getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({ userId: req.user });

    const subjectsWithStats = subjects.map(sub => {
      const total = sub.topics.length;
      const completed = sub.topics.filter(t => t.status === "completed").length;
      const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
      
      return {
        ...sub.toObject(),
        progress,
        completedTopicsCount: completed,
        totalTopicsCount: total
      };
    });

    res.json(subjectsWithStats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const toggleTopicStatus = async (req, res) => {
  try {
    const { subjectId, topicId, status } = req.body; 

    const subject = await Subject.findById(subjectId);
    if (!subject) return res.status(404).json({ message: "Subject not found" });

    const topic = subject.topics.id(topicId);
    if (!topic) return res.status(404).json({ message: "Topic not found" });

    topic.status = status;
    topic.completedAt = status === "completed" ? new Date() : null;
    await subject.save();

    await Progress.findOneAndUpdate(
        { user: req.user, subject: subjectId },
        { 
            $set: { completedTopics: subject.topics.filter(t => t.status === "completed").length },
            lastStudiedAt: new Date()
        },
        { upsert: true }
    );


    const latestPlan = await Plan.findOne({ user: req.user, isActive: true });
    
    if (latestPlan && latestPlan.weeklySchedule) {
        let planUpdated = false;
        for (const day of Object.keys(latestPlan.weeklySchedule)) {
            const schedule = latestPlan.weeklySchedule[day];
            const taskIndex = schedule.findIndex(t => t.topicId && t.topicId.toString() === topicId.toString());
            
            if (taskIndex !== -1) {
                latestPlan.weeklySchedule[day][taskIndex].isCompleted = (status === "completed");
                planUpdated = true;
                break; 
            }
        }
        if (planUpdated) {
            latestPlan.markModified('weeklySchedule'); 
            await latestPlan.save();
        }
    }

    res.json({ message: "Topic updated", subject });
  } catch (error) {
    console.error("Toggle Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteSubject = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid Subject ID format" });
    }

    const result = await Subject.findOneAndDelete({ _id: id, userId: req.user });
    if (!result) return res.status(404).json({ message: "Subject not found" });

    await Progress.deleteMany({ subject: id, user: req.user });


    await Plan.updateMany(
        { user: req.user },
        { $pull: { subjects: id } }
    );

    const plans = await Plan.find({ user: req.user });
    
    for (const plan of plans) {
        if (!plan.weeklySchedule) continue;

        let modified = false;
        
        for (const day of Object.keys(plan.weeklySchedule)) {
            const originalTasks = plan.weeklySchedule[day] || [];
            
         
            const cleanTasks = originalTasks.filter(t => 
                !t.subjectId || t.subjectId.toString() !== id
            );
            
            if (cleanTasks.length !== originalTasks.length) {
                plan.weeklySchedule[day] = cleanTasks;
                modified = true;
            }
        }

        if (modified) {
            plan.markModified("weeklySchedule");
            await plan.save();
        }
    }

    res.json({ message: "Subject deleted and schedule cleaned" });
  } catch (error) {
    console.error("Delete Error Trace:", error); 
    res.status(500).json({ message: "Server error during deletion: " + error.message });
  }
};