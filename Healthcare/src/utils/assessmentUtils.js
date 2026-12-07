import { Heart, Brain, MessageCircle, Users } from "lucide-react";
import { assessmentAPI } from "../services/assessmentApi";

export const ASSESSMENT_QUESTIONS = [
  {
    id: 1,
    question: "How would you rate your overall mood over the past week?",
    type: "scale",
    options: ["Very Poor", "Poor", "Fair", "Good", "Excellent"],
    icon: Heart,
  },
  {
    id: 2,
    question: "How well have you been sleeping lately?",
    type: "scale",
    options: ["Very Poor", "Poor", "Fair", "Good", "Excellent"],
    icon: Brain,
  },
  {
    id: 3,
    question: "Do you feel stressed or overwhelmed?",
    type: "scale",
    options: ["Never", "Rarely", "Sometimes", "Often", "Always"],
    icon: Brain,
  },
  {
    id: 4,
    question: "How often do you engage in activities you enjoy?",
    type: "scale",
    options: ["Never", "Rarely", "Sometimes", "Often", "Daily"],
    icon: Heart,
  },
  {
    id: 5,
    question: "How comfortable are you sharing your feelings with others?",
    type: "scale",
    options: [
      "Very Uncomfortable",
      "Uncomfortable",
      "Neutral",
      "Comfortable",
      "Very Comfortable",
    ],
    icon: MessageCircle,
  },
  {
    id: 6,
    question: "Have you experienced any significant life changes recently?",
    type: "yesno",
    options: ["Yes", "No"],
    icon: Brain,
  },
  {
    id: 7,
    question: "Do you have a support system (family/friends) you can rely on?",
    type: "yesno",
    options: ["Yes", "No"],
    icon: Users,
  },
];

const SCALE_OPTIONS = [
  "Very Poor",
  "Poor",
  "Fair",
  "Good",
  "Excellent",
  "Never",
  "Rarely",
  "Sometimes",
  "Often",
  "Always",
  "Daily",
  "Very Uncomfortable",
  "Uncomfortable",
  "Neutral",
  "Comfortable",
  "Very Comfortable",
];

/**
 * Compute mood check-in score, tier, and supportive recommendations from answers.
 */
export function evaluateAssessment(finalAnswers) {
  const scaleAnswers = Object.values(finalAnswers).slice(0, 5);
  const scaleValues = scaleAnswers.map((answer) => {
    const idx = SCALE_OPTIONS.indexOf(answer);
    return idx >= 0 ? idx % 5 : 2;
  });

  const averageScore =
    scaleValues.length > 0
      ? scaleValues.reduce((a, b) => a + b, 0) / scaleValues.length
      : 2;

  let level = "";
  let recommendations = [];
  let color = "";

  if (averageScore >= 3.5) {
    level = "Great Mental Health";
    color = "green";
    recommendations = [
      "Continue your healthy lifestyle habits",
      "Maintain your support system connections",
      "Keep practicing self-care activities",
      "Consider helping others with mental health awareness",
    ];
  } else if (averageScore >= 2.5) {
    level = "Good with Room for Improvement";
    color = "blue";
    recommendations = [
      "Try incorporating daily mindfulness exercises",
      "Establish a consistent sleep schedule",
      "Engage in regular physical activity",
      "Consider talking to someone you trust for additional support",
    ];
  } else if (averageScore >= 1.5) {
    level = "Moderate Concerns";
    color = "yellow";
    recommendations = [
      "Consider speaking with a mental health professional or counselor",
      "Practice stress-reduction techniques daily",
      "Reach out to your support system regularly",
      "Explore gentle guided rooms at your own pace",
      "Prioritize self-care and rest",
    ];
  } else {
    level = "Needs Attention";
    color = "red";
    recommendations = [
      "Consider speaking with a trusted counselor, doctor, or helpline professional",
      "Reach out to crisis support if you're feeling overwhelmed",
      "Don't hesitate to contact emergency services if needed",
      "Connect with your support system immediately",
      "Remember: seeking help is a sign of strength",
    ];
  }

  return {
    score: averageScore,
    level,
    color,
    recommendations,
  };
}

/**
 * Persist check-in completion locally and post to the backend assessment API.
 */
export async function saveAssessmentResults(finalAnswers, results) {
  try {
    localStorage.setItem("mentalHealthAssessmentCompleted", "true");
    localStorage.setItem(
      "mentalHealthAssessmentResults",
      JSON.stringify(results)
    );
  } catch {
    // Ignore storage failures
  }

  const payload = {
    questions: ASSESSMENT_QUESTIONS,
    responses: ASSESSMENT_QUESTIONS.map((q, i) => ({
      question_id: q.id,
      answer: finalAnswers[i] ?? "",
      is_correct: null,
    })),
    score: results.score,
  };

  await assessmentAPI.createAssessment(payload);
}
