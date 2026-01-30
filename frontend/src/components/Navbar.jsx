

import { Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, Calendar, BarChart2, LogOut, BookOpen } from "lucide-react";

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <nav className="fixed top-0 left-0 h-screen w-64 bg-black border-r border-zinc-800 text-white flex flex-col p-6 z-50">
     
      <div className="flex items-center gap-3 mb-10 px-2">
        <BookOpen size={28} className="text-emerald-400" />
        <span className="text-xl font-bold tracking-wide text-white">StudyPlanner</span>
      </div>
      
      <div className="flex flex-col gap-4 flex-1">
        <NavLink to="/dashboard" icon={<LayoutDashboard size={20} />} label="Dashboard" />
        <NavLink to="/planner" icon={<Calendar size={20} />} label="Planner" />
        <NavLink to="/analytics" icon={<BarChart2 size={20} />} label="Analytics" />
      </div>

      <button 
        onClick={handleLogout} 
        className="flex items-center gap-3 text-zinc-400 hover:text-red-400 hover:bg-zinc-900 p-3 rounded-xl mt-auto transition-all duration-300 group"
      >
        <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" /> 
        Logout
      </button>
    </nav>
  );
};

const NavLink = ({ to, icon, label }) => (
  <Link 
    to={to} 
    className="flex items-center gap-3 text-zinc-400 hover:text-emerald-400 hover:bg-zinc-900 p-3 rounded-xl transition-all duration-300 border border-transparent hover:border-zinc-800"
  >
    {icon}
    <span className="font-medium">{label}</span>
  </Link>
);

export default Navbar;