export const generateAdaptivePlan = (subjects, progressSummary, dailyHours, deadline = null) => {
  let totalUrgencyScore = 0;
  
  const today = new Date();

  let daysRemaining = deadline 
      ? Math.ceil((deadline - today) / (1000 * 60 * 60 * 24)) 
      : 30;
  
  if (daysRemaining <= 0) daysRemaining = 1; 

  const scoredSubjects = subjects.map(subject => {

    const progress = progressSummary.find(p => p.subjectId.toString() === subject._id.toString());
    const completedPercent = progress ? progress.completionPercent : 0;
    const completedTopics = (completedPercent / 100) * subject.totalTopics;
    let remainingTopics = Math.max(subject.totalTopics - completedTopics, 0);


    const isRevision = completedPercent >= 95 || remainingTopics === 0;
    
    let difficultyWeight = 1.0;
    if (subject.difficulty === "hard") difficultyWeight = 2.0;
    if (subject.difficulty === "medium") difficultyWeight = 1.5;

    let urgencyScore = 0;

    if (isRevision) {
        urgencyScore = 5; 
    } else {
     
        const requiredVelocity = remainingTopics / daysRemaining;
        urgencyScore = requiredVelocity * difficultyWeight * 10; 
     
        if (requiredVelocity > 3) urgencyScore *= 1.5; 
    }

    totalUrgencyScore += urgencyScore;

    return { subject, urgencyScore, isRevision };
  });


  return scoredSubjects.map(item => {

    let rawHours = (item.urgencyScore / totalUrgencyScore) * dailyHours;


    
    let allocatedHours = Math.max(0.3, parseFloat(rawHours.toFixed(1)));
    
    if (item.isRevision) {

        allocatedHours = Math.min(allocatedHours, 1.0);
    }

    return {
      subject: item.subject.name,
      hours: allocatedHours,
      isRevision: item.isRevision
    };
  });
};