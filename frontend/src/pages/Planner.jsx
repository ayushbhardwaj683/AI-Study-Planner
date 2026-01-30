
import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import API, { uploadSyllabus } from "../services/api";
import { 
  Sparkles, Flag, Clock, Upload, 
  CalendarDays, ChevronDown, ChevronUp, FileText, 
  CheckCircle2, Circle, RefreshCw, History, Calendar
} from "lucide-react";

const Planner = () => {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  
 
  const [formData, setFormData] = useState({ 
    targetHours: "4",
    deadline: "" 
  });

  const [file, setFile] = useState(null);
  
 
  const [allPlans, setAllPlans] = useState([]); 
  const [schedule, setSchedule] = useState(null);
  const [planMeta, setPlanMeta] = useState(null);
  const [expandedDay, setExpandedDay] = useState(null); 
  const [isPlanMenuOpen, setIsPlanMenuOpen] = useState(false); 
  
  const menuRef = useRef(null);


  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayIndex = new Date().getDay();
  const orderedDays = [
    ...daysOfWeek.slice(todayIndex),
    ...daysOfWeek.slice(0, todayIndex)
  ];

  useEffect(() => {
    fetchPlans();
    setExpandedDay(daysOfWeek[todayIndex]);

    const handleClickOutside = (event) => {
        if (menuRef.current && !menuRef.current.contains(event.target)) {
            setIsPlanMenuOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadPlanIntoView = (plan) => {
    if (!plan) return;
    
    setSchedule(plan.weeklySchedule || {});
   
    const subjectName = plan.subjects?.[0]?.name || plan.subjectName || "Unknown Subject";
    
    setPlanMeta({
        id: plan._id,
        subject: subjectName,
        createdAt: new Date(plan.createdAt || Date.now()).toLocaleDateString(),
        targetHours: plan.targetHours || "4",
        deadline: plan.deadline ? new Date(plan.deadline).toLocaleDateString() : "No Deadline"
    });
  };

  const fetchPlans = async () => {
    try {
      setFetching(true);
      const { data } = await API.get("/planner");
      
      if (data && data.length > 0) {
        setAllPlans(data);
     
        const activePlan = data.find(p => p.isActive) || data[0];
        loadPlanIntoView(activePlan); 
      }
    } catch (error) {
      console.error("Failed to fetch plans", error);
    } finally {
      setFetching(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!file) return alert("Please upload a syllabus file (PDF/Text)");
    if (!formData.deadline) return alert("Please set a target completion date.");

    const currentDayName = daysOfWeek[todayIndex];
    const preservedCompletedTasks = schedule && schedule[currentDayName] 
        ? schedule[currentDayName].filter(t => t.isCompleted) 
        : [];

    setLoading(true);
    const data = new FormData();
    data.append("file", file);
    data.append("targetHours", formData.targetHours);
    data.append("deadline", formData.deadline);

    try {
      const res = await uploadSyllabus(data);
      
      const newPlan = res.data.plan; 

      if (preservedCompletedTasks.length > 0) {
          if (!newPlan.weeklySchedule[currentDayName]) {
              newPlan.weeklySchedule[currentDayName] = [];
          }
          
          const newTopicIds = new Set(newPlan.weeklySchedule[currentDayName].map(t => t.topicId));
          const tasksToRestore = preservedCompletedTasks.filter(t => !newTopicIds.has(t.topicId));
          
          newPlan.weeklySchedule[currentDayName] = [...tasksToRestore, ...newPlan.weeklySchedule[currentDayName]];
      }

      loadPlanIntoView(newPlan);
      setAllPlans(prev => [newPlan, ...prev]);
      alert(`Strategy generated for ${newPlan.subjects?.[0]?.name || "Subject"}!`);

    } catch (error) {
      console.error(error);
      alert("Failed to analyze syllabus. Ensure the PDF is readable.");
    } finally {
      setLoading(false);
    }
  };

  const toggleTopic = async (day, session) => {

    const newSchedule = { ...schedule };
    const dayTasks = [...newSchedule[day]]; 
    const sessionIndex = dayTasks.findIndex(t => t.topicId === session.topicId);
    
    if (sessionIndex === -1) return;

    const newStatus = !dayTasks[sessionIndex].isCompleted;
    dayTasks[sessionIndex] = { ...dayTasks[sessionIndex], isCompleted: newStatus };
    newSchedule[day] = dayTasks;
    
    setSchedule(newSchedule); 

    try {

        await API.post("/subjects/toggle-topic", {
            subjectId: session.subjectId,
            topicId: session.topicId,
            status: newStatus ? "completed" : "pending"
        });
    } catch (error) {
        console.error("Sync failed", error);
        fetchPlans(); 
        alert("Failed to save progress. Please check your connection.");
    }
  };

  return (
    <div className="bg-black min-h-screen flex text-zinc-100 font-sans selection:bg-emerald-500/30">
      <Navbar />
      
      <div className="ml-64 w-full p-8 lg:p-12">
        
        <header className="mb-12 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white mb-3 flex items-center gap-3">
               Plan Your Study 
            </h1>
            <p className="text-zinc-400 text-lg max-w-2xl leading-relaxed">
              Upload your syllabus
            </p>
          </div>
          
          {planMeta && (
            <div className="hidden md:flex flex-col items-end relative" ref={menuRef}>
                <span className="text-xs uppercase tracking-wider text-zinc-500 font-semibold mb-1">Active Blueprint</span>
                
                <button 
                    onClick={() => setIsPlanMenuOpen(!isPlanMenuOpen)}
                    className={`
                        flex items-center gap-2 border px-4 py-2 rounded-full font-mono text-sm transition-all duration-200
                        ${isPlanMenuOpen ? "bg-zinc-800 border-emerald-500 text-emerald-400 shadow-[0_0_15px_-3px_rgba(16,185,129,0.3)]" : "bg-zinc-900 border-zinc-800 text-emerald-400 hover:border-zinc-700 hover:bg-zinc-800"}
                    `}
                >
                    <FileText size={14} /> 
                    <span className="max-w-[150px] truncate">{planMeta.subject}</span>
                    <ChevronDown size={14} className={`transition-transform duration-200 ${isPlanMenuOpen ? "rotate-180" : ""}`}/>
                </button>

                {isPlanMenuOpen && (
                    <div className="absolute top-full right-0 mt-3 w-72 bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in-up origin-top-right">
                        <div className="p-3 border-b border-zinc-800/50 text-xs font-bold text-zinc-500 flex items-center gap-2 bg-black/20">
                            <History size={12} /> PLAN HISTORY
                        </div>
                        <div className="max-h-64 overflow-y-auto custom-scrollbar">
                            {allPlans.length > 0 ? (
                                allPlans.map((plan) => (
                                    <button
                                        key={plan._id}
                                        onClick={() => {
                                            loadPlanIntoView(plan);
                                            setIsPlanMenuOpen(false);
                                        }}
                                        className={`
                                            w-full text-left px-4 py-3 text-sm transition-all border-l-2 flex flex-col gap-1
                                            ${plan._id === planMeta.id 
                                                ? "bg-emerald-900/10 border-emerald-500" 
                                                : "border-transparent hover:bg-zinc-800/50 hover:border-zinc-700"
                                            }
                                        `}
                                    >
                                        <span className={`font-semibold ${plan._id === planMeta.id ? "text-emerald-400" : "text-zinc-300"}`}>
                                            {plan.subjects?.[0]?.name || plan.subjectName || "Unknown Subject"}
                                        </span>
                                        <span className="text-xs text-zinc-500 flex justify-between">
                                            <span>{new Date(plan.createdAt).toLocaleDateString()}</span>
                                            {plan.deadline && <span>End: {new Date(plan.deadline).toLocaleDateString()}</span>}
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <div className="p-4 text-center text-zinc-500 text-xs">No previous plans found</div>
                            )}
                        </div>
                    </div>
                )}
            </div>
          )}
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
          
          <div className="xl:col-span-4 space-y-6 sticky top-10">
            <div className="bg-zinc-900/60 backdrop-blur-xl p-8 rounded-3xl border border-zinc-800/60 shadow-2xl">
              

                <form onSubmit={handleFileUpload} className="space-y-6">

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Daily Hours</label>
                            <div className="relative">
                                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                                <input 
                                    type="number"
                                    name="targetHours"
                                    value={formData.targetHours}
                                    onChange={handleInputChange}
                                    min="1"
                                    max="16"
                                    placeholder="4"
                                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Complete By</label>
                            <div className="relative">
                                <Flag className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                                <input 
                                    type="date"
                                    name="deadline"
                                    value={formData.deadline}
                                    onChange={handleInputChange}
                                    min={new Date().toISOString().split("T")[0]} 
                                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors dark-date-picker"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="relative group">
                        <input 
                            type="file" 
                            accept=".pdf,.txt"
                            onChange={(e) => setFile(e.target.files[0])}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" 
                        />
                        <div className={`
                            border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300
                            ${file ? "border-emerald-500/50 bg-emerald-900/10" : "border-zinc-700 hover:border-emerald-500/30 hover:bg-zinc-800/50"}
                        `}>
                            <div className="bg-black/50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-800 group-hover:scale-110 transition-transform">
                                <FileText size={20} className={file ? "text-emerald-400" : "text-zinc-400"} />
                            </div>
                            <p className="text-sm font-medium text-white mb-1">
                                {file ? file.name : "Drop Syllabus PDF Here"}
                            </p>
                            <p className="text-xs text-zinc-500">
                                {file ? "Ready to analyze" : "Max 10MB • PDF or Text"}
                            </p>
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white p-4 rounded-xl font-bold tracking-wide transition-all shadow-[0_0_20px_-5px_rgba(16,185,129,0.4)] hover:shadow-[0_0_30px_-5px_rgba(16,185,129,0.6)] flex justify-center items-center gap-2 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <span className="flex items-center gap-2">Analyzing... <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div></span>
                        ) : (
                            <>Generate Strategy <Sparkles size={18} fill="currentColor" /></>
                        )}
                    </button>
                </form>
            </div>
          </div>

          <div className="xl:col-span-8 space-y-6">
            
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-4">
                    <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                        <CalendarDays className="text-zinc-500" /> Weekly Roadmap
                    </h3>
                    {planMeta?.deadline && (
                        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/50 border border-zinc-800 text-xs text-zinc-400 font-mono">
                            <Flag size={12} className="text-emerald-500" />
                            Target: {planMeta.deadline}
                        </div>
                    )}
                </div>
                {schedule && (
                     <div className="text-xs text-zinc-500 font-mono bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800 flex items-center gap-2">
                        <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Auto-Saved
                     </div>
                )}
            </div>

            {fetching ? (
                 <div className="flex flex-col items-center justify-center h-[500px] text-zinc-500 animate-pulse">
                    <div className="w-16 h-16 border-4 border-zinc-800 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
                    <p>Retrieving your master plan...</p>
                 </div>
            ) : schedule ? (
              <div className="grid gap-4 animate-fade-in-up">
                 {orderedDays.map((day, index) => {
                   const sessions = schedule[day] || [];
                   const isToday = day === daysOfWeek[todayIndex];

                   return (
                   <div 
                        key={day} 
                        className={`
                            relative bg-zinc-900/40 rounded-2xl border border-zinc-800 transition-all duration-300 overflow-hidden
                            ${expandedDay === day ? "ring-1 ring-emerald-500/50 bg-zinc-900/80" : "hover:bg-zinc-900/60"}
                        `}
                        style={{ animationDelay: `${index * 50}ms` }}
                   >

                     <div 
                        onClick={() => setExpandedDay(expandedDay === day ? null : day)}
                        className="flex items-center justify-between p-5 cursor-pointer select-none"
                     >
                        <div className="flex items-center gap-4">
                       
                             <div className={`h-8 w-1 rounded-full transition-all ${isToday ? "bg-emerald-400 shadow-[0_0_10px_#10b981]" : sessions.length > 0 ? "bg-emerald-600/50" : "bg-zinc-800"}`}></div>
                             
                             <div>
                                <h3 className={`text-xl font-bold transition-colors ${expandedDay === day ? "text-emerald-400" : "text-white"}`}>
                                    {day} {isToday && <span className="text-xs ml-2 bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30 align-middle">Today</span>}
                                </h3>
                                <p className="text-xs text-zinc-500 font-mono mt-0.5">
                                    {sessions.length} Topics Planned
                                </p>
                             </div>
                        </div>
                        <div className="text-zinc-500">
                             {expandedDay === day ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </div>
                     </div>

                     {expandedDay === day && (
                         <div className="p-5 pt-0 border-t border-zinc-800/50 bg-black/20 animate-fade-in-up">
                            {sessions.length > 0 ? (
                                <div className="space-y-3 mt-4">
                                    {sessions.map((session, idx) => (
                                        <div 
                                            key={idx} 
                                            className={`
                                                flex items-start gap-4 p-4 rounded-xl border border-transparent transition-all
                                                ${session.isCompleted 
                                                    ? "bg-emerald-950/10 border-emerald-900/20" 
                                                    : "bg-black/40 border-zinc-800 hover:border-zinc-700"
                                                }
                                            `}
                                        >
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation(); 
                                                    toggleTopic(day, session);
                                                }}
                                                className="mt-1 transition-all hover:scale-110 focus:outline-none"
                                            >
                                                {session.isCompleted ? (
                                                    <CheckCircle2 className="text-emerald-500" size={22} fill="rgba(16, 185, 129, 0.1)" />
                                                ) : (
                                                    <Circle className="text-zinc-600 hover:text-emerald-400" size={22} />
                                                )}
                                            </button>

                                            <div className="flex-1">
                                                <div className="flex justify-between items-start gap-4">
                                                    <h4 className={`font-medium text-sm leading-relaxed ${session.isCompleted ? "text-emerald-400" : "text-zinc-200"}`}>
                                                        {session.topicName || session.subject}
                                                    </h4>
                                                    <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 bg-zinc-900 px-2 py-1 rounded border border-zinc-800">
                                                        {session.subjectName || "Topic"}
                                                    </span>
                                                </div>
                                                
                                                <div className="flex items-center gap-3 text-xs text-zinc-500 mt-2">
                                                    <div className="flex items-center gap-1">
                                                        <Clock size={12} /> 
                                                        <span>{session.duration}h estimated</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-8 text-center text-zinc-600 flex flex-col items-center justify-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-zinc-800"></div>
                                    <span className="italic text-sm">Rest & Recovery Day</span>
                                </div>
                            )}
                         </div>
                     )}
                   </div>
                 )})}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-[500px] text-zinc-500 border-2 border-dashed border-zinc-800 rounded-3xl bg-zinc-900/20">
                <div className="bg-zinc-900 p-4 rounded-full mb-4 ring-1 ring-zinc-800">
                    <Sparkles size={32} className="text-zinc-600" />
                </div>
                <p className="text-xl font-semibold text-zinc-300">No active plan found</p>
                <p className="text-sm mt-2 max-w-xs text-center leading-relaxed">
                  Upload a syllabus PDF, set a deadline, and let AI build your roadmap.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <style>{`
        .dark-date-picker::-webkit-calendar-picker-indicator,
        .dark-time-picker::-webkit-calendar-picker-indicator { filter: invert(1); cursor: pointer; opacity: 0.6; }
        .dark-date-picker::-webkit-calendar-picker-indicator:hover,
        .dark-time-picker::-webkit-calendar-picker-indicator:hover { opacity: 1; }
        @keyframes fade-in-up {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.3s ease-out forwards; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #18181b; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #52525b; }
      `}</style>
    </div>
  );
};

export default Planner;