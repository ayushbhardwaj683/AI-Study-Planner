export const generateWeeklySchedule = (subjects, preferences) => {
  const { 
    targetHours = 4,
    startDate = new Date() 
  } = preferences;


  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const startDayIndex = new Date(startDate).getDay(); 


  const schedule = {};
  DAYS.forEach(day => {
      schedule[day] = [];
  });


  const orderedDays = [];
  for (let i = 0; i < 7; i++) {
    orderedDays.push(DAYS[(startDayIndex + i) % 7]);
  }

  let topicQueue = [];
  

  const activeSubjects = subjects.map(s => {
    const sub = s.toObject ? s.toObject() : s;
    return {
        _id: sub._id.toString(),
        name: sub.name,
        pendingTopics: (sub.topics || []).filter(t => t.status === "pending")
    };
  }).filter(s => s.pendingTopics.length > 0);


  let hasTopics = true;
  while (hasTopics && activeSubjects.length > 0) {
    hasTopics = false;
    for (const sub of activeSubjects) {
      if (sub.pendingTopics.length > 0) {
        const topic = sub.pendingTopics.shift();

        topicQueue.push({
          subjectId: sub._id.toString(),
          subjectName: sub.name,
          topicId: topic._id.toString(), 
          topicName: topic.name,
          duration: topic.estimatedHours || 1,
          isCompleted: false
        });
        hasTopics = true;
      }
    }
  }


  let dayPointer = 0;
  while (topicQueue.length > 0) {
    const currentDayName = orderedDays[dayPointer % 7];
    
    if (!schedule[currentDayName]) schedule[currentDayName] = [];

    const currentDayLoad = schedule[currentDayName].reduce((acc, t) => acc + t.duration, 0);

    if (currentDayLoad < targetHours || currentDayLoad === 0) {
        schedule[currentDayName].push(topicQueue.shift());
    } else {
        dayPointer++;
    }
    
    if (dayPointer > 100) break; 
  }

  return schedule;
};