


import Progress from "../models/Progress.js";
import Subject from "../models/Subject.js";
import Plan from "../models/Plan.js";
import User from "../models/User.js";

export const getAnalyticsOverview = async (req, res) => {
  try {
    const userId = req.user;
    const user = await User.findById(userId);

    const progressData = await Progress.find({ user: userId }).populate("subject");

    // Calculate Performance
    const subjectPerformance = progressData.map((p) => ({
      subject: p.subject?.name || "Unknown",
      completion:
        p.totalTopics > 0
          ? Math.round((p.completedTopics / p.totalTopics) * 100)
          : 0,
    }));

    const progressChart = subjectPerformance.map((item) => ({
      name: item.subject,
      progress: item.completion,
    }));

    const studyHoursChart = subjectPerformance.map((item) => ({
      name: item.subject,
      hours: Math.max(1, Math.round(item.completion / 5)), // Estimate: 1 hr per 5% progress
    }));


    const totalTopicsCompleted = progressData.reduce((acc, curr) => acc + curr.completedTopics, 0);
    

    const completedSubjectsCount = progressData.filter(p => p.completedTopics >= p.totalTopics && p.totalTopics > 0).length;

    const plans = await Plan.find({ user: userId });

    const overview = {
      totalStudyHours: studyHoursChart.reduce((sum, s) => sum + s.hours, 0),
      avgDailyStudy: user?.dailyHours || 2,
      completedPlans: completedSubjectsCount, 
      totalPlans: plans.length, 
      currentStreak: user?.streak || 0,
    };

    const recommendations = subjectPerformance
      .filter((s) => s.completion < 50)
      .map((s) => ({
        title: `Focus on ${s.subject}`,
        description: `You have completed ${s.completion}% of ${s.subject}. Try to reach 50% this week.`,
      }))
      .slice(0, 3); 

    if (recommendations.length === 0) {
        recommendations.push({
            title: "Maintain Momentum",
            description: "You are doing great! Keep up the daily study routine."
        });
    }

    res.json({
      overview,
      progressChart,
      studyHoursChart,
      subjectPerformance,
      recommendations,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};