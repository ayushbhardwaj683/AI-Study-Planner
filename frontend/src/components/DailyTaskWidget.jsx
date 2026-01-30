import { useState, useEffect } from "react";
import { Play, Pause, Square, CheckCircle, Clock, RotateCcw, SkipForward, ChevronDown } from "lucide-react";
import API from "../services/api";

const DailyTaskWidget = ({ plan, refreshDashboard }) => {
  const [activeTask, setActiveTask] = useState(null);
  const [timer, setTimer] = useState(0); 
  const [isRunning, setIsRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = days[new Date().getDay()];
  const todaysTasks = plan?.weeklySchedule?.[today] || [];


  useEffect(() => {
    let interval;
    if (isRunning) {
      interval = setInterval(() => setTimer((prev) => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleStartSession = (task) => {
    if (activeTask && activeTask.subject !== task.subject) {
        if(!window.confirm("Switch tasks? Current timer will reset.")) return;
    }
    setActiveTask(task);
    setIsRunning(true);
  };

  const handlePauseSession = () => setIsRunning(false);


  const handleFinish = async (task, status) => {
   
    setLoading(true);
    setIsRunning(false);
    
    const minutesSpent = Math.ceil(timer / 60);

    try {
      await API.post("/planner/update-status", {
        planId: plan._id,
        day: today,
        subjectName: task.subject,
        status: status,
        actualTimeSpent: minutesSpent
      });
      
      setTimer(0);
      setActiveTask(null);
      refreshDashboard();
    } catch (error) {
      console.error("Error updating status", error);
      alert("Failed to update status");
    } finally {
      setLoading(false);
    }
  };

  if (!plan) return null;

  return (
    <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 shadow-lg relative overflow-hidden">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6 relative z-10">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          🚀 Today's Session
        </h3>
        {activeTask && (
            <div className={`px-3 py-1 rounded-full text-xs font-mono border ${isRunning ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/50 animate-pulse" : "bg-zinc-800 text-zinc-400 border-zinc-700"}`}>
                {isRunning ? "Recording..." : "Paused"}
            </div>
        )}
      </div>

      {activeTask && (
        <div className="mb-6 bg-black rounded-xl p-4 border border-zinc-800 text-center">
            <p className="text-zinc-500 text-xs mb-1">Studying</p>
            <h2 className="text-2xl font-bold text-white mb-1">{activeTask.subject}</h2>
            <div className="text-4xl font-mono font-bold text-emerald-400 my-2 tracking-widest">
                {formatTime(timer)}
            </div>
            
            <div className="flex justify-center gap-3 mt-4">
                {!isRunning ? (
                    <button onClick={() => setIsRunning(true)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-full transition">
                        <Play size={16} fill="currentColor" /> Resume
                    </button>
                ) : (
                    <button onClick={handlePauseSession} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-6 py-2 rounded-full transition">
                        <Pause size={16} fill="currentColor" /> Pause
                    </button>
                )}
            </div>
        </div>
      )}

      <div className="space-y-3">
        {todaysTasks.length > 0 ? (
          todaysTasks.map((task, idx) => {
            const isCompleted = task.isCompleted;
            const isActive = activeTask?.subject === task.subject;

            if (isCompleted) return null; 

            return (
              <div 
                key={idx} 
                className={`p-4 rounded-xl border transition-all ${
                    isActive 
                    ? "bg-zinc-800/50 border-emerald-500/50 ring-1 ring-emerald-500/20" 
                    : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-semibold text-zinc-200">{task.subject}</h4>
                    <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1">
                      <span className="flex items-center gap-1"><Clock size={12} /> {task.timeRange}</span>
                      <span className="bg-zinc-800 px-1.5 rounded text-zinc-400">{task.duration}h planned</span>
                    </div>
                  </div>

                  {!isActive ? (
                      <button 
                        onClick={() => handleStartSession(task)}
                        className="bg-white text-black p-2 rounded-full hover:bg-emerald-400 transition"
                        title="Start Timer"
                      >
                        <Play size={16} fill="currentColor" />
                      </button>
                  ) : (
                   
                      <div className="flex gap-2">
                          <button 
                            onClick={() => handleFinish(task, "completed")}
                            className="bg-emerald-600 p-2 rounded-lg text-white hover:bg-emerald-500 transition"
                            title="Complete"
                          >
                             <CheckCircle size={18} />
                          </button>
                          
                          <button 
                             onClick={() => handleFinish(task, "skipped")}
                             className="bg-zinc-700 p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-600 transition"
                             title="Skip"
                          >
                             <SkipForward size={18} />
                          </button>

                          <button 
                             onClick={() => handleFinish(task, "rescheduled")}
                             className="bg-zinc-700 p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-600 transition"
                             title="Reschedule"
                          >
                             <RotateCcw size={18} />
                          </button>
                      </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-8 text-zinc-500">
             <CheckCircle size={32} className="mx-auto mb-2 opacity-50" />
             <p>All tasks completed for today!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyTaskWidget;