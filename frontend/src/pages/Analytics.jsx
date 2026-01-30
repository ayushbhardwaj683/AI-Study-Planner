

import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  CartesianGrid, Cell 
} from "recharts";
import { 
  Activity, TrendingUp, BrainCircuit, AlertTriangle, 
  CheckCircle2, Clock, ArrowRight, Sparkles 
} from "lucide-react";

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [subjectData, setSubjectData] = useState([]);
  const [insights, setInsights] = useState([]);

  useEffect(() => {
    fetchLiveAnalytics();
  }, []);

  const fetchLiveAnalytics = async () => {
    try {
        const res = await API.get("/subjects");
        const subjects = res.data || [];

        const performanceData = subjects.map(sub => {
            const total = sub.topics.length;
            const completed = sub.topics.filter(t => t.status === "completed").length;
            const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

            return {
                subject: sub.name,
                completion: percentage,
                total,
                completed
            };
        });

        setSubjectData(performanceData);
        generateAIInsights(performanceData);
    } catch (error) {
        console.error("Failed to load analytics", error);
    } finally {
        setLoading(false);
    }
  };


  const generateAIInsights = (performanceData) => {
    const newInsights = [];

    const lagging = performanceData.filter(s => s.completion < 30 && s.total > 0);
    if (lagging.length > 0) {
        newInsights.push({
            type: "warning",
            icon: <AlertTriangle className="text-amber-500" size={20} />,
            title: "Attention Needed",
            message: `${lagging[0].subject} is falling behind (${lagging[0].completion}%). Consider adding +30 mins/day.`
        });
    }

    const leading = performanceData.filter(s => s.completion > 80);
    if (leading.length > 0) {
        newInsights.push({
            type: "success",
            icon: <CheckCircle2 className="text-emerald-500" size={20} />,
            title: "On Track",
            message: `You are crushing ${leading[0].subject}! You're on track to finish ahead of schedule.`
        });
    }

    const totalAvg = performanceData.reduce((acc, curr) => acc + curr.completion, 0) / (performanceData.length || 1);
    if (totalAvg > 50) {
        newInsights.push({
            type: "info",
            icon: <TrendingUp className="text-blue-400" size={20} />,
            title: "Strong Momentum",
            message: "Your overall completion rate is above 50%. Keep maintaining this consistency!"
        });
    } else if (performanceData.length > 0) {
        newInsights.push({
            type: "neutral",
            icon: <Clock className="text-zinc-400" size={20} />,
            title: "Pacing Advice",
            message: "To meet your deadline, try to complete at least 2 topics per day across all subjects."
        });
    }

    if (newInsights.length === 0 && performanceData.length > 0) {
         newInsights.push({
            type: "neutral",
            icon: <Sparkles className="text-purple-400" size={20} />,
            title: "Ready to Start",
            message: "Your plan is set. Start completing topics to see detailed insights here!"
        });
    }

    setInsights(newInsights);
  };

  if (loading) return (
    <div className="bg-black min-h-screen flex items-center justify-center text-emerald-500">
      <div className="animate-pulse flex flex-col items-center gap-4">
        <div className="h-10 w-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-zinc-400 font-medium">Analyzing study patterns...</p>
      </div>
    </div>
  );

  return (
    <div className="bg-black min-h-screen flex text-zinc-100 font-sans selection:bg-emerald-500/30">
      <Navbar />
      
      <div className="ml-64 w-full p-8 lg:p-12">
        <header className="mb-10">
          <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2 flex items-center gap-3">
            Analytics <Activity className="text-emerald-500" size={32} />
          </h1>
          <p className="text-zinc-400 max-w-2xl text-lg">
             Performance Tracking 
          </p>
        </header>

        <div className="flex flex-col gap-8">
          
          <div className="bg-zinc-900/50 p-8 rounded-3xl border border-zinc-800 shadow-2xl backdrop-blur-sm w-full">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                    <TrendingUp size={24} className="text-emerald-400" /> Subject Performance
                </h3>
                <span className="text-xs font-mono text-zinc-500 bg-zinc-950 px-3 py-1 rounded-full border border-zinc-800">
                     Data
                </span>
            </div>

            <div className="h-96 w-full">
              {subjectData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subjectData}
                      margin={{ left: 0, right: 0, top: 10, bottom: 0 }}
                      barSize={60}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                      
                      <XAxis 
                        dataKey="subject" 
                        stroke="#52525b" 
                        tick={{ fill: "#a1a1aa", fontSize: 12, fontWeight: 600 }}
                        tickLine={false}
                        axisLine={false}
                        dy={10}
                      />
                      
                      <YAxis 
                        type="number" 
                        domain={[0, 100]} 
                        stroke="#52525b" 
                        tick={{ fill: "#71717a", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        unit="%"
                      />

                      <Tooltip
                        cursor={{ fill: "rgba(28, 187, 134, 0.05)", radius: 8 }}
                        contentStyle={{
                          backgroundColor: "#333338",
                          borderColor: "#27272a",
                          borderRadius: "12px",
                          color: "#f4f4f5",
                          boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.5)"
                        }}
                        formatter={(value) => [`${value}%`, "Completion"]}
                      />

                      <Bar 
                        dataKey="completion" 
                        radius={[8, 8, 0, 0]}
                        animationDuration={1500}
                      >
                        {subjectData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={
                              entry.completion >= 80 ? "#10B981" : // Emerald 500
                              entry.completion >= 50 ? "#34D399" : // Emerald 400
                              entry.completion >= 25 ? "#FBBF24" : // Amber 400
                              "#EF4444" 
                            } 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
              ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center text-zinc-500 border-2 border-dashed border-zinc-800 rounded-2xl">
                      <BarChart size={48} className="mb-2 opacity-50" />
                      <p>No study data available yet.</p>
                  </div>
              )}
            </div>
          </div>

          {/* Ai */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            <div className="lg:col-span-1 bg-gradient-to-br from-emerald-900/20 to-black p-8 rounded-3xl border border-emerald-500/20 flex flex-col justify-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-3xl rounded-full"></div>
                <BrainCircuit size={48} className="text-emerald-400 mb-4" />
                <h3 className="text-2xl font-bold text-white mb-2"> Study Insights</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">
                    Based on your current velocity, topic completion rate, and deadline proximity.
                </p>
            </div>

           
            <div className="lg:col-span-2 grid grid-cols-1 gap-4">
                {insights.length > 0 ? (
                    insights.map((insight, idx) => (
                        <div key={idx} className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 flex items-start gap-4 hover:bg-zinc-900 transition-colors">
                            <div className={`p-3 rounded-xl bg-zinc-950 border border-zinc-800 shrink-0`}>
                                {insight.icon}
                            </div>
                            <div>
                                <h4 className="text-white font-bold mb-1">{insight.title}</h4>
                                <p className="text-zinc-400 text-sm">{insight.message}</p>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="bg-zinc-900/30 p-6 rounded-2xl border border-dashed border-zinc-800 flex items-center justify-center text-zinc-500 gap-2">
                        <Sparkles size={16} /> Not enough data for insights yet.
                    </div>
                )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Analytics;