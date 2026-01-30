import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  name: String,
  difficulty: String,
  totalTopics: Number,
  completedTopics: { type: Number, default: 0 }
});

export default mongoose.model("Subject", subjectSchema);
