

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { chartColors } from "../utils/chartConfig";

const ProgressChart = ({ data }) => {
  return (
    <div className="h-64 w-full bg-gray-800 p-4 rounded-xl shadow-lg border border-gray-700">
      <h3 className="text-lg font-semibold text-gray-200 mb-4">Weekly Progress</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="name" stroke="#9CA3AF" />
          <YAxis stroke="#9CA3AF" />
          <Tooltip 
            contentStyle={{ backgroundColor: chartColors.bg, borderColor: chartColors.primary }}
            itemStyle={{ color: chartColors.text }}
          />
          <Bar dataKey="progress" fill={chartColors.primary} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ProgressChart;