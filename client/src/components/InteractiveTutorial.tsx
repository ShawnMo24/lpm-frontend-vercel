import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, 
  Shield, 
  Users, 
  Radio, 
  Phone, 
  MapPin,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle,
  BookOpen,
  Heart,
  AlertTriangle,
  Eye,
  Clock,
  Target,
  Sparkles,
  FileQuestion
} from "lucide-react";

interface TutorialStep {
  id: string;
  title: string;
  content: string;
  highlight?: string;
  icon: JSX.Element;
  tips?: string[];
  action?: string;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: "welcome",
    title: "Welcome to The MOORE Resource and Strategy Group's Life Preservation Model",
    content: "This system is designed to preserve life through pre-trauma prevention, violence de-escalation, and community safety. You will meet The Brain first - your AI-powered guide to life preservation education and real-time community safety intelligence.",
    icon: <Brain className="w-8 h-8 text-cyan-400" />,
    tips: [
      "The Brain is your central hub for life preservation knowledge",
      "All systems work together to keep communities safe",
      "Real-time data helps identify and reduce risk",
      "You can take the Life Preservation Quiz at any time"
    ]
  },
  {
    id: "meet-the-brain",
    title: "Meet The Brain",
    content: "The Brain is the AI-powered education and intelligence center of the Life Preservation Model. It continuously gathers data from media outlets, emergency response systems, and community sources to provide the latest violence prevention insights and neighborhood risk assessments.",
    icon: <Brain className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Pulls real-time data from news and media sources",
      "Analyzes patterns to identify high-risk areas",
      "Provides neighborhood safety intelligence",
      "Generates personalized learning based on your questions",
      "Each question generates 10 follow-up learning opportunities"
    ],
    highlight: "/brain",
    action: "Visit The Brain"
  },
  {
    id: "how-systems-connect",
    title: "How The Systems Work Together",
    content: "The Life Preservation Model connects six powerful interfaces: The Brain (education), Dashboard (overview), Cerebral Console (analytics), Dispatch Board (coordination), Responder Interface (field operations), and Citizens Portal (community engagement). Each system feeds data back to The Brain to improve safety predictions.",
    icon: <Sparkles className="w-8 h-8 text-cyan-400" />,
    tips: [
      "All interfaces connect to The Brain for education",
      "Anonymous reports flow to Brain + Console + Dispatch",
      "Emergency signals go directly to Responders",
      "Data patterns help predict and prevent incidents",
      "Maps display risk levels across neighborhoods"
    ]
  },
  {
    id: "risk-intelligence",
    title: "Neighborhood Risk Intelligence",
    content: "The Brain analyzes data from media outlets, police reports, and emergency response systems to identify risk levels in different neighborhoods. This helps community members stay safe and enables responders to allocate resources effectively to high-risk areas.",
    icon: <MapPin className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Heat maps show real-time risk levels",
      "Data updates every 60 minutes or less",
      "Pattern analysis identifies emerging threats",
      "Community alerts for high-risk determinations",
      "Historical trends help predict future risks"
    ]
  },
  {
    id: "core-concepts",
    title: "Core Life Preservation Concepts",
    content: "The Brain teaches critical concepts including the '90 Seconds to Tomorrow' principle - understanding that the amygdala's chemical surge lasts only 90 seconds. During this window, we can help individuals regain control before making irreversible decisions.",
    icon: <Clock className="w-8 h-8 text-cyan-400" />,
    tips: [
      "The amygdala hijack can reduce decision-making capacity by 70%",
      "The prefrontal cortex needs 20-30 minutes to fully recover",
      "Breathing techniques: In for 4, out for 6-8 seconds"
    ]
  },
  {
    id: "five-rs",
    title: "The Five R's Framework",
    content: "The Five R's provide a structured approach to de-escalation: Recognize the signs, Relate to the person, Redirect the energy, Refer to appropriate resources, and Retain the connection for follow-up.",
    icon: <Target className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Recognize: Identify escalation signs early",
      "Relate: Build rapport through empathy",
      "Redirect: Guide toward calm alternatives",
      "Refer: Connect to appropriate support",
      "Retain: Maintain relationship for follow-up"
    ]
  },
  {
    id: "safe-model",
    title: "The S.A.F.E. Model",
    content: "S.A.F.E. stands for Stability, Awareness, Follow-through, and Empathy. This framework guides responders and citizens in crisis situations, emphasizing maintaining calm while actively helping those in distress.",
    icon: <Shield className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Stability: Ground yourself first",
      "Awareness: Assess the full situation",
      "Follow-through: Complete commitments made",
      "Empathy: Connect without judgment"
    ]
  },
  {
    id: "leaps",
    title: "The LEAPS Method",
    content: "LEAPS is a tactical communication approach: Listen actively, Empathize with their situation, Ask clarifying questions, Paraphrase to confirm understanding, and Summarize next steps. This builds rapport and de-escalates tension.",
    icon: <Users className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Listen: Give full attention without interrupting",
      "Empathize: Acknowledge their feelings",
      "Ask: Use open-ended questions",
      "Paraphrase: Repeat back what you heard",
      "Summarize: Confirm agreed next steps"
    ]
  },
  {
    id: "pfa",
    title: "Psychological First Aid (PFA)",
    content: "Psychological First Aid provides immediate mental health support after traumatic events. The flow is: Safety first, Orient them to what's happening, Listen without judgment, Support with resources, and Handoff to professionals when needed.",
    icon: <Heart className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Safety: Ensure physical and emotional safety",
      "Orient: Help them understand the situation",
      "Listen: Allow them to share at their pace",
      "Support: Connect to available resources",
      "Handoff: Warm hand-off to professional help"
    ]
  },
  {
    id: "trauma-informed",
    title: "Trauma-Informed Care",
    content: "Trauma-Informed Care recognizes the widespread impact of trauma. The Life Preservation Model is PRE-trauma focused - we intervene BEFORE trauma occurs. Understanding trauma helps us prevent it and support those already affected.",
    icon: <Shield className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Recognize trauma signs in behavior",
      "Avoid re-traumatizing through our actions",
      "Create safe, predictable environments",
      "Empower individuals with choices",
      "LPM is pre-trauma: prevent before it happens"
    ]
  },
  {
    id: "bystander",
    title: "Bystander Intervention",
    content: "Bystander intervention empowers community members to safely interrupt potentially harmful situations. The three D's: Direct (speak up directly), Distract (create a diversion), and Delegate (get help from others).",
    icon: <Users className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Direct: Address the situation directly if safe",
      "Distract: Create a diversion to interrupt",
      "Delegate: Get help from authorities or others",
      "Assess your safety before intervening",
      "Even small actions can change outcomes"
    ]
  },
  {
    id: "weapon-safety",
    title: "Weapon Awareness & Safety",
    content: "Weapon safety awareness is critical in crisis situations. Focus on creating distance, avoiding sudden movements, and using verbal de-escalation. The goal is always to preserve life - for everyone involved.",
    icon: <AlertTriangle className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Create distance when possible",
      "Avoid sudden movements",
      "Keep hands visible at all times",
      "Use calm, clear verbal communication",
      "Focus on de-escalation, not confrontation"
    ]
  },
  {
    id: "48-hour-promise",
    title: "The 48-Hour Promise",
    content: "The 48-Hour No-Retaliation Promise is a critical intervention tool. It asks all parties to pause posts, pull-ups, and planning for 48 hours, with check-ins every 24 hours. This breaks the cycle of 'rehearsal thoughts' that lead to violence.",
    icon: <Heart className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Pauses the mental rehearsal of retaliation",
      "Builds trust between all parties",
      "Check-ins every 24 hours maintain connection",
      "Creates space for rational decision-making"
    ]
  },
  {
    id: "dashboard",
    title: "The Dashboard",
    content: "The Dashboard provides a comprehensive overview of all system activity. It displays the unified map, active incidents, responder locations, and the activity log. This is the command center for supervisors and administrators.",
    icon: <Eye className="w-8 h-8 text-cyan-400" />,
    highlight: "/",
    tips: [
      "View all interfaces from one location",
      "Monitor responder positions in real-time",
      "Track active incidents and their status",
      "Access the activity log for system events"
    ],
    action: "Visit Dashboard"
  },
  {
    id: "brain-interface",
    title: "The Brain Interface",
    content: "The Brain Interface is the AI education system. Here you can learn about life preservation techniques, take the 50-question quiz, watch training videos, and explore the comprehensive knowledge base covering de-escalation, trauma care, and crisis intervention.",
    icon: <Brain className="w-8 h-8 text-cyan-400" />,
    highlight: "/brain",
    tips: [
      "Watch the official Brain video introduction",
      "Take the 50-question Life Preservation Quiz",
      "Explore 50+ topics in the knowledge base",
      "Available in multiple languages"
    ],
    action: "Explore Brain"
  },
  {
    id: "cerebral-console",
    title: "The Cerebral Console",
    content: "The Cerebral Console is the analytical hub that receives anonymous reports and displays pattern-level intelligence. It shows heat maps, trend data, and zone intelligence without exposing individual identities.",
    icon: <Sparkles className="w-8 h-8 text-cyan-400" />,
    highlight: "/console",
    tips: [
      "Receives anonymous reports (NOT emergency signals)",
      "Displays heat map data updated every 60 minutes",
      "Shows zone-level trend analysis",
      "Pattern awareness, not individual tracking"
    ],
    action: "View Console"
  },
  {
    id: "dispatch-board",
    title: "The Dispatch Board",
    content: "The Dispatch Board receives both anonymous reports and emergency alerts. Dispatchers coordinate responses, assign responders, and manage incident workflow. The map displays responder locations for optimal deployment.",
    icon: <Radio className="w-8 h-8 text-cyan-400" />,
    highlight: "/dispatcher",
    tips: [
      "Receives anonymous reports AND emergencies",
      "Assigns responders to incidents",
      "Tracks response times and outcomes",
      "Coordinates multi-unit responses"
    ],
    action: "View Dispatch"
  },
  {
    id: "responder-interface",
    title: "The Responder Interface",
    content: "Responders receive ONLY emergency signals - never anonymous reports. This protects reporter anonymity while ensuring rapid response to genuine emergencies. GPS tracking is required when on duty, optional when off duty for personal safety.",
    icon: <Users className="w-8 h-8 text-cyan-400" />,
    highlight: "/responder",
    tips: [
      "Receives emergency signals directly",
      "GPS tracking required when on duty",
      "Optional safety tracking when off duty",
      "Can send own emergency signal if needed"
    ],
    action: "View Responder"
  },
  {
    id: "citizen-portal",
    title: "The Citizens Portal",
    content: "Citizens can submit anonymous reports or send emergency signals. Anonymous reports go to Brain, Cerebral Console, and Dispatch - but NEVER to Responders directly. Emergency signals go straight to Responders for immediate response.",
    icon: <Phone className="w-8 h-8 text-cyan-400" />,
    highlight: "/citizen",
    tips: [
      "Anonymous Button: Goes to Brain + Console + Dispatch",
      "Emergency Signal: Goes directly to Responders",
      "Location sharing is optional",
      "Complete anonymity is guaranteed"
    ],
    action: "View Portal"
  },
  {
    id: "data-flow",
    title: "Understanding Data Flow",
    content: "Critical architecture: Anonymous reports flow to Brain, Cerebral Console, and Dispatch - but NEVER to Responders. Emergency signals go directly to Responders. This separation protects anonymity while enabling rapid emergency response.",
    icon: <MapPin className="w-8 h-8 text-cyan-400" />,
    tips: [
      "Anonymous: Brain + Console + Dispatch (NO Responders)",
      "Emergency: Responders + Dispatch (immediate)",
      "All interfaces connect back to Brain for education",
      "Maps display on Console, Dispatch, and Responder boards"
    ]
  },
  {
    id: "take-quiz",
    title: "Test Your Knowledge",
    content: "Ready to prove your life preservation knowledge? Take the 50-question Life Preservation Quiz to test your understanding of the concepts you've learned. The quiz covers the Five R's, S.A.F.E., LEAPS, PFA, and all critical life preservation principles.",
    icon: <BookOpen className="w-8 h-8 text-cyan-400" />,
    highlight: "/brain",
    tips: [
      "50 multiple-choice questions",
      "Covers all life preservation concepts",
      "70% score required to pass",
      "Instant results and feedback",
      "Retake as many times as needed"
    ],
    action: "Take the Quiz Now"
  },
  {
    id: "complete",
    title: "Tutorial Complete!",
    content: "You now understand the fundamentals of The MOORE Resource and Strategy Group's Life Preservation Model. Remember: this system exists to preserve life through prevention, education, and rapid response. The Brain continues learning from data to keep communities safe. Humans remain in control of all decisions.",
    icon: <CheckCircle className="w-8 h-8 text-green-400" />,
    tips: [
      "Take the Life Preservation Quiz to certify your knowledge",
      "The Brain updates with latest news and risk data",
      "Each question you ask generates 10 more learning opportunities",
      "Visit The Brain anytime to explore neighborhood safety intelligence"
    ],
    action: "Start Using The Brain"
  }
];

interface InteractiveTutorialProps {
  onComplete?: () => void;
  onDismiss?: () => void;
  startOpen?: boolean;
}

export function InteractiveTutorial({ onComplete, onDismiss, startOpen = false }: InteractiveTutorialProps) {
  const [isOpen, setIsOpen] = useState(startOpen);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("brain-tutorial-completed");
    if (saved) {
      setCompletedSteps(JSON.parse(saved));
    }
    
    const tutorialSeen = localStorage.getItem("brain-tutorial-seen");
    if (!tutorialSeen && startOpen) {
      setIsOpen(true);
    }
  }, [startOpen]);

  const step = TUTORIAL_STEPS[currentStep];
  const progress = ((currentStep + 1) / TUTORIAL_STEPS.length) * 100;

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      const newCompleted = [...completedSteps, step.id];
      setCompletedSteps(newCompleted);
      localStorage.setItem("brain-tutorial-completed", JSON.stringify(newCompleted));
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem("brain-tutorial-seen", "true");
    localStorage.setItem("brain-tutorial-completed", JSON.stringify(TUTORIAL_STEPS.map(s => s.id)));
    setIsOpen(false);
    onComplete?.();
  };

  const handleDismiss = () => {
    localStorage.setItem("brain-tutorial-seen", "true");
    setIsOpen(false);
    onDismiss?.();
  };

  const openTutorial = () => {
    setCurrentStep(0);
    setIsOpen(true);
  };

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={openTutorial}
        className="gap-2"
        data-testid="button-open-tutorial"
      >
        <BookOpen className="w-4 h-4" />
        Tutorial
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {step.icon}
              <div>
                <CardTitle className="text-lg" data-testid="text-tutorial-title">{step.title}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Step {currentStep + 1} of {TUTORIAL_STEPS.length}
                </p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleDismiss}
              data-testid="button-close-tutorial"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Progress value={progress} className="mt-4" />
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto space-y-4">
          <p className="text-base leading-relaxed" data-testid="text-tutorial-content">
            {step.content}
          </p>

          {step.tips && step.tips.length > 0 && (
            <div className="bg-muted/50 rounded-md p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-cyan-400">
                <AlertTriangle className="w-4 h-4" />
                Key Points
              </div>
              <ul className="space-y-2">
                {step.tips.map((tip, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-cyan-400 shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step.highlight && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1">
                <MapPin className="w-3 h-3" />
                Navigate to: {step.highlight}
              </Badge>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between gap-2 pt-4 border-t">
          <Button
            variant="ghost"
            onClick={handlePrevious}
            disabled={currentStep === 0}
            data-testid="button-tutorial-previous"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {step.id === "take-quiz" && (
              <Link href="/brain">
                <Button
                  variant="outline"
                  className="gap-2 border-cyan-500 text-cyan-500"
                  onClick={handleDismiss}
                  data-testid="button-take-quiz"
                >
                  <FileQuestion className="w-4 h-4" />
                  Take Quiz Now
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              onClick={handleDismiss}
              data-testid="button-tutorial-skip"
            >
              Skip Tutorial
            </Button>
            <Button
              onClick={handleNext}
              className="bg-cyan-500 hover:bg-cyan-600 text-white"
              data-testid="button-tutorial-next"
            >
              {currentStep === TUTORIAL_STEPS.length - 1 ? (
                <>
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Complete
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

export function TutorialTrigger() {
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const tutorialSeen = localStorage.getItem("brain-tutorial-seen");
    if (!tutorialSeen) {
      setShowTutorial(true);
    }
  }, []);

  if (showTutorial) {
    return (
      <InteractiveTutorial
        startOpen={true}
        onComplete={() => setShowTutorial(false)}
        onDismiss={() => setShowTutorial(false)}
      />
    );
  }

  return <InteractiveTutorial startOpen={false} />;
}
