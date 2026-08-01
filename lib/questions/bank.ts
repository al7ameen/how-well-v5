import { Question } from "../types/question";

// Static question bank from spec file 07
// 18 questions across 6 categories (3 per category)
// Categories: Fears, Guilty Pleasures, Secret Opinions, Habits, Social, Choices

export const QUESTION_BANK: Question[] = [
  // Fears
  {
    id: "fear-1",
    category: "Fears",
    text: "What's your biggest irrational fear?",
    options: [
      "Something happening to my family",
      "Being alone forever",
      "Failure in my career",
      "The unknown future"
    ]
  },
  {
    id: "fear-2",
    category: "Fears",
    text: "What would you absolutely refuse to do even for a million dollars?",
    options: [
      "Eat something disgusting",
      "Give up my phone for a year",
      "Publicly embarrass myself",
      "Hurt someone emotionally"
    ]
  },
  {
    id: "fear-3",
    category: "Fears",
    text: "What nightmare do you have most often?",
    options: [
      "Being chased by something",
      "Falling from heights",
      "Teeth falling out",
      "Being unprepared for something important"
    ]
  },
  
  // Guilty Pleasures
  {
    id: "guilty-1",
    category: "Guilty Pleasures",
    text: "What's your most embarrassing guilty pleasure?",
    options: [
      "Reality TV shows",
      "Terrible pop music",
      "Junk food at 2 AM",
      "Reading fan fiction"
    ]
  },
  {
    id: "guilty-2",
    category: "Guilty Pleasures",
    text: "What do you secretly judge others for?",
    options: [
      "Their taste in music",
      "Their social media posts",
      "Their fashion choices",
      "Their hygiene habits"
    ]
  },
  {
    id: "guilty-3",
    category: "Guilty Pleasures",
    text: "What's something you enjoy that most people find cringe?",
    options: [
      "Dad jokes",
      "Karaoke",
      "Romance novels",
      "Embarrassing childhood hobbies"
    ]
  },
  
  // Secret Opinions
  {
    id: "opinion-1",
    category: "Secret Opinions",
    text: "What controversial opinion do you actually agree with?",
    options: [
      "Pineapple belongs on pizza",
      "The movie everyone loves is actually bad",
      "A popular trend is overrated",
      "Something political (but safe)"
    ]
  },
  {
    id: "opinion-2",
    category: "Secret Opinions",
    text: "What do you think people misunderstand about you?",
    options: [
      "They think I'm confident but I'm anxious",
      "They think I'm serious but I'm joking",
      "They think I don't care but I care deeply",
      "They think I'm smart but I feel like an imposter"
    ]
  },
  {
    id: "opinion-3",
    category: "Secret Opinions",
    text: "What opinion would you never say out loud in this group?",
    options: [
      "Something about someone's relationship",
      "Something about the group dynamic",
      "Something about a shared interest",
      "Something controversial but not offensive"
    ]
  },
  
  // Habits
  {
    id: "habit-1",
    category: "Habits",
    text: "What's your worst habit that you can't break?",
    options: [
      "Procrastinating on important things",
      "Checking my phone constantly",
      "Interrupting people when they talk",
      "Eating when I'm not actually hungry"
    ]
  },
  {
    id: "habit-2",
    category: "Habits",
    text: "What do you do when you're nervous that you think no one notices?",
    options: [
      "Fidget with my hands or objects",
      "Talk too much or too fast",
      "Avoid eye contact",
      "Make weird facial expressions"
    ]
  },
  {
    id: "habit-3",
    category: "Habits",
    text: "What's something you do every day that might seem weird to others?",
    options: [
      "Talk to myself",
      "Have a very specific routine",
      "Check things multiple times",
      "Eat the same thing every day"
    ]
  },
  
  // Social
  {
    id: "social-1",
    category: "Social",
    text: "What social situation makes you most uncomfortable?",
    options: [
      "Networking events with strangers",
      "Confrontation or difficult conversations",
      "Being the center of attention",
      "Small talk with people I don't know well"
    ]
  },
  {
    id: "social-2",
    category: "Social",
    text: "What's your biggest social pet peeve?",
    options: [
      "People who are constantly late",
      "People who interrupt others",
      "People who check their phones mid-conversation",
      "People who don't respect personal space"
    ]
  },
  {
    id: "social-3",
    category: "Social",
    text: "What do you wish people understood about your social style?",
    options: [
      "I need alone time to recharge",
      "I'm shy, not stuck up",
      "I prefer deep conversations over small talk",
      "I express affection differently than others"
    ]
  },
  
  // Choices
  {
    id: "choice-1",
    category: "Choices",
    text: "What was your biggest life-changing decision?",
    options: [
      "Moving to a new city",
      "Ending or starting a relationship",
      "Choosing my career path",
      "A major purchase or commitment"
    ]
  },
  {
    id: "choice-2",
    category: "Choices",
    text: "What choice do you most regret?",
    options: [
      "Not pursuing a passion",
      "Letting fear stop me from something",
      "Not speaking up when I should have",
      "Staying in a situation too long"
    ]
  },
  {
    id: "choice-3",
    category: "Choices",
    text: "What's the hardest choice you're currently facing?",
    options: [
      "Career vs personal life balance",
      "Staying vs leaving a situation",
      "Short-term vs long-term trade-off",
      "Following head vs following heart"
    ]
  }
];

// Helper to get categories from the bank
export const getCategories = (): string[] => {
  const categories = new Set(QUESTION_BANK.map(q => q.category));
  return Array.from(categories);
};

// Helper to get questions by category
export const getQuestionsByCategory = (category: string): Question[] => {
  return QUESTION_BANK.filter(q => q.category === category);
};

// Helper to get question by ID
export const getQuestionById = (id: string): Question | undefined => {
  return QUESTION_BANK.find(q => q.id === id);
};
