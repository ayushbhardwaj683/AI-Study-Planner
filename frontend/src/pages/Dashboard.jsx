
import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { 
  BookOpen, CheckCircle2, Circle, X, 
  BarChart3, Calendar, AlertTriangle, Zap, Trophy, Clock, Trash2, Flag
} from "lucide-react";

const Dashboard = () => {
  const [subjects, setSubjects] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [todayStats, setTodayStats] = useState({ planned: 0, completed: 0 });

  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayIndex = new Date().getDay();
  const currentDayName = DAYS[todayIndex]; 
  const orderedDays = [...DAYS.slice(todayIndex), ...DAYS.slice(0, todayIndex)];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (activePlan?.weeklySchedule && subjects.length > 0) {
      calculateTodayStats(activePlan.weeklySchedule, subjects);
    }
  }, [subjects, activePlan]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [subjectsRes, plansRes] = await Promise.all([
        API.get("/subjects"),
        API.get("/planner")
      ]);

      const fetchedSubjects = subjectsRes.data || [];
      setSubjects(fetchedSubjects);

      const currentPlan = plansRes.data.find(p => p.isActive) || plansRes.data[0];
      if (currentPlan) setActivePlan(currentPlan);

    } catch (error) {
      console.error("Dashboard Load Failed", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTodayStats = (schedule, currentSubjects) => {
   
    const todaysTasks = schedule[currentDayName] || []; 
    const completedCount = todaysTasks.reduce((count, task) => {
      
        const subject = currentSubjects.find(s => s._id.toString() === task.subjectId.toString());
        if (!subject) return count;

        const topic = subject.topics.find(t => t._id.toString() === task.topicId.toString());
        
        return (topic?.status === 'completed') ? count + 1 : count;
    }, 0);

    setTodayStats({
      planned: todaysTasks.length,
      completed: completedCount
    });
  };

  const getDifficultyColor = (level) => {
    switch (level?.toLowerCase()) {
      case 'hard': return "text-rose-400 bg-rose-400/10 border-rose-400/20";
      case 'medium': return "text-amber-400 bg-amber-400/10 border-amber-400/20";
      case 'easy': return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
      default: return "text-zinc-400 bg-zinc-800 border-zinc-700";
    }
  };

  const getTodaysTasksForSubject = (subject) => {
    if (!activePlan || !activePlan.weeklySchedule) return [];
    
    const todaysGlobalTasks = activePlan.weeklySchedule[currentDayName] || [];
    
   
    return todaysGlobalTasks.filter(t => t.subjectId.toString() === subject._id.toString());
  };

  const getSubjectWeeklySchedule = (subject) => {
    if (!activePlan || !activePlan.weeklySchedule) return null;
    const schedule = {};
    let hasTasks = false;

    orderedDays.forEach(day => {
        const dayTasks = activePlan.weeklySchedule[day] || [];
        const filtered = dayTasks.filter(t => t.subjectId.toString() === subject._id.toString());

        if (filtered.length > 0) {
            schedule[day] = filtered;
            hasTasks = true;
        }
    });
    return hasTasks ? schedule : null;
  };

  const handleDeleteSubject = async (e, subjectId) => {
    e.stopPropagation(); 
    if (!window.confirm("Delete this subject?")) return;

    try {
        await API.delete(`/subjects/${subjectId}`);
        setSubjects(prev => prev.filter(sub => sub._id !== subjectId));
    } catch (error) {
        console.error("Delete failed", error);
        alert("Failed to delete subject.");
    }
  };

  const handleToggleTopic = async (subjectId, topicId, currentStatus) => {
    const newStatus = currentStatus === "completed" ? "pending" : "completed";
    
   
    const updatedSubjects = subjects.map(sub => {
      if (sub._id === subjectId) {
        const updatedTopics = sub.topics.map(t => 
          t._id === topicId ? { ...t, status: newStatus } : t
        );
        return { 
          ...sub, 
          topics: updatedTopics,
          progress: Math.round((updatedTopics.filter(t => t.status === "completed").length / sub.topics.length) * 100),
          completedTopicsCount: updatedTopics.filter(t => t.status === "completed").length
        };
      }
      return sub;
    });

    setSubjects(updatedSubjects); 

    if (selectedSubject && selectedSubject._id === subjectId) {
      setSelectedSubject(updatedSubjects.find(s => s._id === subjectId));
    }
  
    try {
      await API.post("/subjects/toggle-topic", { subjectId, topicId, status: newStatus });
    } catch (error) {
      console.error("Update failed", error);
      fetchDashboardData(); 
    }
  };

  const selectedSubjectSchedule = selectedSubject ? getSubjectWeeklySchedule(selectedSubject) : null;

  return (
    <div className="bg-black min-h-screen text-zinc-100 font-sans selection:bg-emerald-500/30 overflow-x-hidden">
      <Navbar />

      <main className="ml-0 md:ml-64 min-h-screen transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-2">
              Daily Task 
            </h1>
            <p className="text-zinc-400">My performance summary</p>
          </div>

          {/* Daily Progress */}
          <div className="bg-zinc-900/50 border border-zinc-800 p-6 sm:p-8 rounded-3xl relative overflow-hidden mb-12">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-bold text-white">Daily Progress</h3>
                {activePlan?.deadline && (
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <Flag size={12} className="text-emerald-500" />
                        Target: {new Date(activePlan.deadline).toLocaleDateString()}
                    </div>
                )}
              </div>
              <div className="text-xs bg-zinc-950 border border-zinc-800 px-3 py-1 rounded-full text-zinc-400 font-mono whitespace-nowrap">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-8">
              <div><p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-2">Planned</p><p className="text-4xl font-bold text-white">{todayStats.planned}</p></div>
              <div><p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-2">Completed</p><p className={`text-4xl font-bold ${todayStats.completed > 0 ? "text-emerald-400" : "text-zinc-500"}`}>{todayStats.completed}</p></div>
              <div><p className="text-xs text-zinc-500 uppercase font-bold tracking-wider mb-2">Remaining</p><p className={`text-4xl font-bold ${todayStats.planned - todayStats.completed > 0 ? "text-amber-500" : "text-zinc-500"}`}>{Math.max(0, todayStats.planned - todayStats.completed)}</p></div>
            </div>

            {todayStats.planned > 0 && todayStats.planned <= todayStats.completed ? (
              <div className="w-full sm:w-auto flex items-center justify-center gap-2 text-emerald-500 bg-emerald-500/10 px-6 py-3 rounded-xl border border-emerald-500/20 font-semibold"><CheckCircle2 size={16} /> All Tasks Completed</div>
            ) : (
                <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${todayStats.planned > 0 ? (todayStats.completed / todayStats.planned) * 100 : 0}%` }}></div></div>
            )}
          </div>

          {/* Subjects  */}
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <h2 className="text-xl font-bold text-white">My Subjects</h2>
              <span className="text-xs bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full text-zinc-400">{subjects.length} Active</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {loading ? (
                [1, 2, 3].map(i => <div key={i} className="h-64 bg-zinc-900/50 rounded-3xl animate-pulse border border-zinc-800" />)
              ) : subjects.length > 0 ? (
                subjects.map((subject) => {
                  const todaysTasks = getTodaysTasksForSubject(subject);

                  return (
                  <div key={subject._id} onClick={() => setSelectedSubject(subject)} className="group bg-zinc-900/40 border border-zinc-800 p-6 rounded-3xl hover:bg-zinc-900 hover:border-emerald-500/30 transition-all cursor-pointer flex flex-col h-full relative">
                    <div className="flex justify-between items-start mb-4">
                      <div className="bg-zinc-950 p-3 rounded-2xl group-hover:shadow-emerald-glow transition-shadow"><BookOpen size={20} className="text-zinc-400 group-hover:text-emerald-400 transition-colors" /></div>
                      <div className="flex items-center gap-2">
                          <div className={`px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wide ${getDifficultyColor(subject.difficulty)}`}>{subject.difficulty || "MEDIUM"}</div>
                          <button onClick={(e) => handleDeleteSubject(e, subject._id)} className="p-2 rounded-full text-zinc-600 hover:text-red-500 hover:bg-red-500/10 transition-colors"><Trash2 size={16} /></button>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-white mb-2 line-clamp-1" title={subject.name}>{subject.name}</h3>

                    <div className="mb-6 flex-1">
                        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Today's Focus</p>
                        {todaysTasks.length > 0 ? (
                            <div className="space-y-2">
                                {todaysTasks.slice(0, 2).map((task, idx) => {
                                    const realTopic = subject.topics.find(t => t._id.toString() === task.topicId.toString());
                                    const isDone = realTopic?.status === 'completed';
                                    return (
                                    <div key={idx} className="flex items-center gap-2 text-sm text-zinc-300">
                                        <div className={`w-1.5 h-1.5 rounded-full ${isDone ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                                        <span className={`line-clamp-1 ${isDone ? 'text-zinc-500 line-through' : ''}`}>{task.topicName || task.name}</span>
                                    </div>
                                    );
                                })}
                                {todaysTasks.length > 2 && <p className="text-xs text-zinc-500 pl-3.5">+ {todaysTasks.length - 2} more</p>}
                            </div>
                        ) : (
                            <p className="text-sm text-zinc-600 italic flex items-center gap-2"><CheckCircle2 size={14} /> No tasks assigned today</p>
                        )}
                    </div>

                    <div className="mt-auto pt-4 border-t border-zinc-800/50">
                      <div className="flex justify-between items-end mb-2"><span className="text-xs text-zinc-400">{subject.completedTopicsCount || 0} / {subject.topics?.length || 0} Topics</span><span className="text-sm font-bold text-white">{subject.progress || 0}%</span></div>
                      <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden"><div className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-full transition-all duration-700" style={{ width: `${subject.progress || 0}%` }} /></div>
                    </div>
                  </div>
                )})
              ) : (
                <div className="col-span-full py-20 text-center border border-dashed border-zinc-800 rounded-3xl text-zinc-500">No subjects found. Start by creating a plan in Planner.</div>
              )}
            </div>
          </div>
        </div>
      </main>

      {selectedSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-zinc-950 border border-zinc-800 w-full max-w-2xl max-h-[85vh] rounded-3xl flex flex-col overflow-hidden">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-start bg-zinc-900 sticky top-0 z-10">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1 line-clamp-1">{selectedSubject.name}</h2>
                <div className="flex items-center gap-4 text-xs text-zinc-400 font-mono">
                  <span className="flex items-center gap-1.5"><Clock size={14}/> SCHEDULED VIEW</span>
                  <span className="flex items-center gap-1.5"><Trophy size={14}/> {selectedSubject.progress || 0}% DONE</span>
                </div>
              </div>
              <button onClick={() => setSelectedSubject(null)} className="p-2 bg-zinc-800 rounded-full hover:bg-zinc-700"><X size={20} className="text-zinc-400 hover:text-white" /></button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 custom-scrollbar">
              {!selectedSubjectSchedule ? (
                <div className="text-center py-10"><Calendar size={48} className="mx-auto mb-4 text-zinc-600" /><h3 className="text-lg font-bold mb-2">No Schedule Found</h3><p className="text-zinc-500 mb-8">This subject isn't in your active plan yet.</p></div>
              ) : (
                <div className="space-y-10">
                  {orderedDays.map(day => {
                    const tasks = selectedSubjectSchedule[day];
                    if (!tasks?.length) return null;
                    const isToday = day === currentDayName;

                    return (
                      <div key={day} className={`relative ${isToday ? 'bg-emerald-900/10 -mx-4 px-4 py-4 rounded-xl border border-emerald-500/20' : ''}`}>
                        <h4 className={`font-bold mb-4 uppercase tracking-wide flex items-center gap-2 ${isToday ? 'text-emerald-400' : 'text-zinc-500'}`}>{day} {isToday && <span className="text-[10px] bg-emerald-500 text-black px-2 py-0.5 rounded font-bold">TODAY</span>}</h4>
                        <div className="space-y-3">
                          {tasks.map(task => {
                             const realTopic = selectedSubject.topics.find(t => t._id.toString() === task.topicId.toString());
                             const isDone = realTopic?.status === 'completed';
                             return (
                            <div key={task._id || task.name} className="p-4 bg-zinc-900/60 rounded-xl border border-zinc-800">
                              <p className={`text-sm ${isDone ? 'text-emerald-400' : 'text-zinc-200'}`}>{task.topicName || task.name}</p>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-[10px] bg-zinc-950 text-zinc-500 px-2 py-0.5 rounded border border-zinc-800">Est. {task.duration}h</span>
                                {isDone && <span className="text-[10px] text-emerald-500 font-bold uppercase">Done</span>}
                              </div>
                            </div>
                          )})}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-10 border-t border-zinc-800 pt-8">
                <h4 className="text-sm uppercase text-zinc-500 font-semibold mb-4">Topic Checklist</h4>
                <div className="space-y-3">
                  {selectedSubject.topics?.map(topic => (
                    <div key={topic._id} className={`p-4 rounded-xl border flex items-center gap-3 cursor-pointer select-none transition-colors ${topic.status === "completed" ? "bg-emerald-950/30 border-emerald-900/50" : "bg-zinc-900/70 border-zinc-800 hover:bg-zinc-900"}`} onClick={() => handleToggleTopic(selectedSubject._id, topic._id, topic.status)}>
                      {topic.status === "completed" ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Circle size={20} className="text-zinc-600" />}
                      <span className={topic.status === "completed" ? "text-emerald-400" : "text-zinc-200"}>{topic.name}</span>
                    </div>
                  )) || <p className="text-zinc-600">No topics added yet</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #111827; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #4b5563; border-radius: 3px; }
      `}</style>
    </div>
  );
};

export default Dashboard;