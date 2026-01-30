

import mongoose from "mongoose";

const topicSchema = new mongoose.Schema({
  name: { type: String, required: true },
  estimatedHours: { type: Number, default: 1 },
  status: { 
    type: String, 
    enum: ["pending", "completed", "skipped"], 
    default: "pending" 
  },
  completedAt: Date
});

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    totalTopics: {
      type: Number,
      default: 0,
    },
   
    topics: [topicSchema], 
    
    color: {
      type: String,
      default: "#10b981", 
    },
  },
  { timestamps: true }
);

export default mongoose.model("Subject", subjectSchema);