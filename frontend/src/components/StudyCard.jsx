import { useState } from "react";
import { CheckCircle, Trash2, BarChart2 } from "lucide-react";
import API from "../services/api";

const StudyCard = ({ subject, refreshData }) => {
  const [loading, setLoading] = useState(false);

  const percentage = Math.round(subject.completionPercent);

  const handleUpdate = async (e) => {
    e.stopPropagation();
    setLoading(true);
    try {
      const currentTopics = Math.round((subject.completionPercent / 100) * subject.totalTopics); 
      await API.post("/progress/update", {
        subjectId: subject.subjectId,
        completedTopics: currentTopics + 1 
      });
      refreshData();
    } catch (error) {
      console.error("Update failed", error);
    } finally {
      setLoading(false);
    }
  };


  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete ${subject.subjectName}? This cannot be undone.`)) return;
    
    try {
        await API.delete(`/subjects/${subject.subjectId}`);
        refreshData();
    } catch (error) {
        alert("Failed to delete subject");
    }
  };

  return (
    <div className="group relative bg-zinc-900 border border-zinc-800 p-5 rounded-2xl hover:border-zinc-700 transition-all cursor-pointer">
      

      <div className="flex justify-between items-start mb-4">
        <div>
          <h4 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
            {subject.subjectName}
          </h4>
          <p className="text-zinc-500 text-xs mt-1">
            Last studied: {new Date(subject.lastStudiedAt).toLocaleDateString()}
          </p>
        </div>
        

        <button 
            onClick={handleDelete}
            className="text-zinc-600 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-500/10 transition opacity-0 group-hover:opacity-100"
            title="Delete Subject"
        >
            <Trash2 size={18} />
        </button>
      </div>


      <div className="flex justify-between text-xs text-zinc-400 mb-2">
        <span>Progress</span>
        <span>{percentage}%</span>
      </div>
      <div className="w-full bg-zinc-800 rounded-full h-2 mb-6 overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-700 ${percentage >= 100 ? 'bg-emerald-500' : 'bg-emerald-600'}`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>

      <button 
        onClick={handleUpdate} 
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 py-2.5 rounded-xl transition text-sm font-medium border border-zinc-700/50"
      >
        <CheckCircle size={16} className={loading ? "animate-spin" : "text-emerald-500"} />
        {loading ? "Updating..." : "Quick Mark Topic"}
      </button>
    </div>
  );
};

export default StudyCard;