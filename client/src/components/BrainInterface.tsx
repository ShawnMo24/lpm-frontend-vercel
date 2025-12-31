import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Send, Mic, MicOff, MessageSquare, FileQuestion, X, CheckCircle, XCircle, ArrowLeft, Square, Volume2, AlertTriangle, Bell, Activity, Download, MapPin, Globe } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLiveMode } from "@/contexts/LiveModeContext";
import brainVideo from "@assets/THE_MRSG_BRAIN__1766769221351.mp4";

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
}

interface QuizAnswer {
  questionId: number;
  selectedOption: number;
}

interface QuizResult {
  questionId: number;
  correct: boolean;
  userAnswer: number;
  correctAnswer: number;
}

export function BrainInterface() {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [silenceCountdown, setSilenceCountdown] = useState<number | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResults, setQuizResults] = useState<{ score: number; total: number; percentage: number; results: QuizResult[] } | null>(null);
  const [showAlertsFeed, setShowAlertsFeed] = useState(false);
  const [lastAlertAnnounced, setLastAlertAnnounced] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState("en-US");
  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastTranscriptRef = useRef<string>("");
  const processQuestionRef = useRef<(q: string) => void>(() => {});
  const processedAlertIdsRef = useRef<Set<string>>(new Set());
  const lastProcessedTimestampRef = useRef<number>(Date.now());

  const { incidents, mode, isLoading: alertsLoading, createEmergencyAlert } = useLiveMode();
  const isLiveMode = mode === "live";
  const [isCreatingTestAlert, setIsCreatingTestAlert] = useState(false);
  
  const criticalAlerts = incidents.filter(i => i.type === "critical-911" || i.type === "emergency" || i.priority === "critical");
  const activeAlertCount = incidents.length;

  const handleCreateTestAlert = async () => {
    setIsCreatingTestAlert(true);
    try {
      await createEmergencyAlert({
        type: "emergency",
        message: `Test alert from Brain Console - ${new Date().toLocaleTimeString()}`,
        source: "brain-console-test",
        latitude: "43.0389",
        longitude: "-87.9065"
      });
      setLastAlertAnnounced("Test alert created successfully!");
    } catch (error) {
      console.error("Failed to create test alert:", error);
    } finally {
      setIsCreatingTestAlert(false);
    }
  };

  const { data: quizData, isLoading: quizLoading } = useQuery<{ questions: QuizQuestion[]; total: number }>({
    queryKey: ["/api/quiz/questions"],
    enabled: showQuiz,
  });

  const submitQuizMutation = useMutation({
    mutationFn: async (quizAnswers: QuizAnswer[]) => {
      const res = await apiRequest("POST", "/api/quiz/submit", { answers: quizAnswers });
      return res.json();
    },
    onSuccess: (data) => {
      setQuizResults(data);
      setQuizSubmitted(true);
    },
  });

  const handleStartQuiz = () => {
    setShowQuiz(true);
    setCurrentQuestionIndex(0);
    setAnswers([]);
    setQuizSubmitted(false);
    setQuizResults(null);
  };

  const handleSelectAnswer = (questionId: number, optionIndex: number) => {
    setAnswers(prev => {
      const existing = prev.findIndex(a => a.questionId === questionId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { questionId, selectedOption: optionIndex };
        return updated;
      }
      return [...prev, { questionId, selectedOption: optionIndex }];
    });
  };

  const handleNextQuestion = () => {
    if (quizData && currentQuestionIndex < quizData.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmitQuiz = () => {
    submitQuizMutation.mutate(answers);
  };

  const handleCloseQuiz = () => {
    setShowQuiz(false);
    setQuizSubmitted(false);
    setQuizResults(null);
  };

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setSilenceCountdown(null);
  }, []);

  const startSilenceTimer = useCallback((transcript: string) => {
    clearSilenceTimer();
    lastTranscriptRef.current = transcript;
    
    // 3 seconds silence before processing to allow complete sentences
    let countdown = 3;
    setSilenceCountdown(countdown);
    
    const countdownInterval = setInterval(() => {
      countdown -= 1;
      if (countdown > 0) {
        setSilenceCountdown(countdown);
      } else {
        clearInterval(countdownInterval);
        setSilenceCountdown(null);
      }
    }, 1000); // 1 second per countdown tick
    
    silenceTimerRef.current = setTimeout(() => {
      clearInterval(countdownInterval);
      setSilenceCountdown(null);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      if (lastTranscriptRef.current.trim()) {
        processQuestionRef.current(lastTranscriptRef.current);
      }
    }, 3000); // 3 seconds to prevent skipping
  }, [clearSilenceTimer]);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognitionAPI) {
      recognitionRef.current = new SpeechRecognitionAPI();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = selectedLanguage;

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setQuestion(transcript);
        
        startSilenceTimer(transcript);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        clearSilenceTimer();
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
      clearSilenceTimer();
    };
  }, [startSilenceTimer, clearSilenceTimer, selectedLanguage]);

  const playVideo = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
      setIsVideoPlaying(true);
    }
  }, []);

  const stopVideo = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      setIsVideoPlaying(false);
    }
  }, []);

  const speakResponse = useCallback((text: string) => {
    if (synthRef.current) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = selectedLanguage;
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onstart = () => {
        setIsSpeaking(true);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        stopVideo();
      };
      synthRef.current.speak(utterance);
    }
  }, [stopVideo, selectedLanguage]);

  const stopSpeaking = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
      stopVideo();
    }
  }, [stopVideo]);

  const processQuestion = useCallback(async (q: string) => {
    if (!q.trim()) return;
    
    setIsProcessing(true);
    
    try {
      const languageCode = selectedLanguage.split("-")[0];
      const res = await fetch("/api/brain/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question: q.toLowerCase().trim(),
          language: languageCode
        }),
      });
      
      const data = await res.json();
      const responseText = data.response || "I am processing your request. Please stand by.";
      
      setResponse(responseText);
      setIsProcessing(false);
      
      // Auto-speak the response and play video
      playVideo();
      speakResponse(responseText);
    } catch (error) {
      console.error("Brain API error:", error);
      const fallbackText = "I am the Life Preservation Brain. I am here to assist with emergency coordination, threat assessment, and resource allocation. How may I help you today?";
      setResponse(fallbackText);
      setIsProcessing(false);
      
      // Auto-speak fallback response
      playVideo();
      speakResponse(fallbackText);
    }
  }, [playVideo, speakResponse, selectedLanguage]);

  useEffect(() => {
    processQuestionRef.current = processQuestion;
  }, [processQuestion]);

  // Brain only speaks when spoken to - removed auto-announce behavior
  // Alerts are tracked but not auto-announced
  useEffect(() => {
    if (!isLiveMode || !criticalAlerts.length) return;
    
    // Find alerts we haven't processed yet
    const newAlerts = criticalAlerts.filter(
      alert => !processedAlertIdsRef.current.has(alert.alertId)
    );
    
    if (newAlerts.length === 0) return;
    
    // Mark all new alerts as processed (for tracking purposes only)
    newAlerts.forEach(alert => {
      processedAlertIdsRef.current.add(alert.alertId);
    });
    
    // Track the latest alert for display but DO NOT auto-speak
    const latestAlert = newAlerts[0];
    const alertMessage = `Alert received: ${latestAlert.type.replace(/-/g, ' ')}. ${latestAlert.title}. Location: ${latestAlert.location}.`;
    setLastAlertAnnounced(alertMessage);
    
    lastProcessedTimestampRef.current = Date.now();
  }, [criticalAlerts, isLiveMode]);

  const handleAsk = () => {
    if (question.trim()) {
      processQuestion(question);
    }
  };

  const handleSpeak = () => {
    if (recognitionRef.current) {
      if (isListening) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.log("Recognition already stopped");
        }
        setIsListening(false);
        clearSilenceTimer();
      } else {
        setQuestion("");
        setResponse("");
        lastTranscriptRef.current = "";
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch (e) {
          console.log("Recognition already started or unavailable");
          setIsListening(false);
        }
      }
    }
  };

  const handleAnswer = () => {
    if (response) {
      playVideo();
      speakResponse(response);
    }
  };

  const handleVideoEnded = () => {
    setIsVideoPlaying(false);
  };

  return (
    <div 
      className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50"
      data-testid="brain-interface"
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full h-full border-4 border-[hsl(183,100%,50%)]/60 shadow-[0_0_60px_rgba(0,255,255,0.3)]">
          <video
            ref={videoRef}
            src={brainVideo}
            className="w-full h-full object-cover"
            onEnded={handleVideoEnded}
            playsInline
            loop
            data-testid="brain-video"
          />
          
          {!isVideoPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <div className="text-center">
                <div className="w-32 h-32 mx-auto mb-4 rounded-full border-4 border-[hsl(183,100%,50%)]/50 flex items-center justify-center bg-[hsl(183,100%,50%)]/10">
                  <MessageSquare className="w-16 h-16 text-[hsl(183,100%,50%)]" />
                </div>
                <p className="text-[hsl(183,100%,50%)] text-lg font-mono">LIFE PRESERVATION BRAIN</p>
                <p className="text-[hsl(183,100%,50%)]/60 text-sm mt-2">Ask about the Life Preservation Model, violence prevention, or emergency coordination</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {response && (
        <div 
          className="absolute top-4 left-4 right-4 p-4 bg-black/80 border border-mrsg-cyan/40 rounded-md max-w-2xl mx-auto"
          data-testid="brain-response"
        >
          <p className="text-mrsg-cyan font-mono text-sm leading-relaxed">{response}</p>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black via-black/90 to-transparent">
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex gap-3">
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAsk()}
              placeholder="Type your question..."
              className="flex-1 bg-black/60 border-mrsg-cyan/40 text-mrsg-cyan placeholder:text-mrsg-cyan/40 font-mono focus-visible:ring-mrsg-cyan/50"
              disabled={isProcessing || isListening}
              data-testid="input-brain-question"
            />
          </div>

          <div className="flex gap-3 justify-center">
            <Button
              onClick={handleAsk}
              disabled={!question.trim() || isProcessing}
              className="bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan min-w-24"
              data-testid="button-ask"
            >
              <Send className="w-4 h-4 mr-2" />
              Ask
            </Button>

            <Button
              onClick={handleSpeak}
              disabled={isProcessing}
              className={cn(
                "bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan min-w-24",
                isListening && "bg-mrsg-cyan/40 animate-pulse"
              )}
              data-testid="button-speak"
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4 mr-2" />
                  Stop
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 mr-2" />
                  Speak
                </>
              )}
            </Button>

            {isSpeaking ? (
              <Button
                onClick={stopSpeaking}
                className="bg-red-500/30 border border-red-500/60 text-red-400 min-w-24 animate-pulse"
                data-testid="button-stop-speaking"
              >
                <Square className="w-4 h-4 mr-2" />
                Stop
              </Button>
            ) : (
              <Button
                onClick={handleAnswer}
                disabled={!response || isProcessing}
                className="bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan min-w-24"
                data-testid="button-answer"
              >
                <Volume2 className="w-4 h-4 mr-2" />
                Replay
              </Button>
            )}

            <Button
              onClick={handleStartQuiz}
              className="bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan min-w-24"
              data-testid="button-quiz"
            >
              <FileQuestion className="w-4 h-4 mr-2" />
              Quiz
            </Button>

            <Button
              onClick={() => setShowAlertsFeed(!showAlertsFeed)}
              className={cn(
                "bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan min-w-24 relative",
                showAlertsFeed && "bg-mrsg-cyan/40"
              )}
              data-testid="button-alerts-feed"
            >
              <Bell className="w-4 h-4 mr-2" />
              Alerts
              {activeAlertCount > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-1.5 py-0.5 min-w-5 h-5">
                  {activeAlertCount}
                </Badge>
              )}
            </Button>

            <Button
              onClick={() => {
                window.open("/api/brain/milwaukee-export", "_blank");
              }}
              className="bg-green-500/20 border border-green-500/60 text-green-400 min-w-24"
              data-testid="button-export-analysis"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>

            <Button
              onClick={handleCreateTestAlert}
              disabled={isCreatingTestAlert}
              className="bg-yellow-500/20 border border-yellow-500/60 text-yellow-400 min-w-24"
              data-testid="button-test-alert"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              {isCreatingTestAlert ? "Creating..." : "Test Alert"}
            </Button>
          </div>

          <div className="flex gap-2 justify-center items-center text-xs flex-wrap">
            <Select
              value={selectedLanguage}
              onValueChange={(value) => {
                setSelectedLanguage(value);
              }}
            >
              <SelectTrigger 
                className="w-36 bg-black/50 border-mrsg-cyan/40 text-mrsg-cyan text-xs h-8"
                data-testid="select-language"
              >
                <Globe className="w-3 h-3 mr-1" />
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent className="bg-black border-mrsg-cyan/40">
                <SelectItem value="en-US" className="text-mrsg-cyan" data-testid="select-lang-english">English</SelectItem>
                <SelectItem value="es-MX" className="text-mrsg-cyan" data-testid="select-lang-spanish">Spanish (Voice)</SelectItem>
              </SelectContent>
            </Select>

            <Select
              onValueChange={(value) => {
                if (value) {
                  const query = `${value} risk analysis`;
                  setQuestion(query);
                  processQuestion(query);
                }
              }}
            >
              <SelectTrigger 
                className="w-56 bg-black/50 border-mrsg-cyan/40 text-mrsg-cyan text-xs h-8"
                data-testid="select-neighborhood"
              >
                <MapPin className="w-3 h-3 mr-1" />
                <SelectValue placeholder="Select Community" />
              </SelectTrigger>
              <SelectContent className="bg-black border-mrsg-cyan/40">
                <SelectGroup>
                  <SelectLabel className="text-mrsg-cyan/80 font-bold">North Side Communities</SelectLabel>
                  <SelectItem value="Garden Homes" className="text-mrsg-cyan" data-testid="select-item-garden-homes">Garden Homes</SelectItem>
                  <SelectItem value="Harambee" className="text-mrsg-cyan" data-testid="select-item-harambee">Harambee</SelectItem>
                  <SelectItem value="Amani" className="text-mrsg-cyan" data-testid="select-item-amani">Amani</SelectItem>
                  <SelectItem value="Metcalfe Park" className="text-mrsg-cyan" data-testid="select-item-metcalfe-park">Metcalfe Park</SelectItem>
                  <SelectItem value="Sherman Park" className="text-mrsg-cyan" data-testid="select-item-sherman-park">Sherman Park</SelectItem>
                  <SelectItem value="Thurston Woods" className="text-mrsg-cyan" data-testid="select-item-thurston-woods">Thurston Woods</SelectItem>
                  <SelectItem value="Hampton Heights" className="text-mrsg-cyan" data-testid="select-item-hampton-heights">Hampton Heights</SelectItem>
                  <SelectItem value="Borchert Field" className="text-mrsg-cyan" data-testid="select-item-borchert-field">Borchert Field</SelectItem>
                  <SelectItem value="Bronzeville" className="text-mrsg-cyan" data-testid="select-item-bronzeville">Bronzeville</SelectItem>
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-mrsg-cyan/80 font-bold">South Side - District 8 (Zamarripa)</SelectLabel>
                  <SelectItem value="Mitchell Street" className="text-mrsg-cyan" data-testid="select-item-mitchell-street">Mitchell Street</SelectItem>
                  <SelectItem value="Clarke Square" className="text-mrsg-cyan" data-testid="select-item-clarke-square">Clarke Square</SelectItem>
                  <SelectItem value="Walker's Point" className="text-mrsg-cyan" data-testid="select-item-walkers-point">Walker's Point</SelectItem>
                  <SelectItem value="Burnham Park" className="text-mrsg-cyan" data-testid="select-item-burnham-park">Burnham Park</SelectItem>
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-mrsg-cyan/80 font-bold">South Side - District 12 (Perez)</SelectLabel>
                  <SelectItem value="Silver City" className="text-mrsg-cyan" data-testid="select-item-silver-city">Silver City</SelectItem>
                  <SelectItem value="Merrill Park" className="text-mrsg-cyan" data-testid="select-item-merrill-park">Merrill Park</SelectItem>
                  <SelectItem value="Piggsville" className="text-mrsg-cyan" data-testid="select-item-piggsville">Piggsville</SelectItem>
                  <SelectItem value="Marquette" className="text-mrsg-cyan" data-testid="select-item-marquette">Marquette</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setQuestion("export milwaukee data")}
              className="text-mrsg-cyan/60 text-xs h-6"
              data-testid="button-quick-export"
            >
              Export Info
            </Button>
          </div>

          {isProcessing && (
            <p className="text-center text-mrsg-cyan/60 text-sm font-mono animate-pulse">
              Processing...
            </p>
          )}

          {isListening && (
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                <p className="text-red-400 text-sm font-mono font-bold">
                  HEARING YOU
                </p>
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              </div>
              <p className="text-mrsg-cyan text-xs font-mono">
                {silenceCountdown !== null 
                  ? `Processing in ${silenceCountdown}... (keep talking to reset)`
                  : "Speak now - I'm listening..."
                }
              </p>
              {question && (
                <p className="text-mrsg-cyan/80 text-sm font-mono italic border border-mrsg-cyan/30 rounded p-2 bg-black/50">
                  "{question}"
                </p>
              )}
            </div>
          )}
          
          {isSpeaking && (
            <div className="flex items-center justify-center gap-2">
              <Volume2 className="w-4 h-4 text-mrsg-cyan animate-pulse" />
              <p className="text-mrsg-cyan text-sm font-mono">
                Speaking... Click STOP to interrupt
              </p>
            </div>
          )}
        </div>
      </div>

      {showQuiz && (
        <div className="absolute inset-0 bg-black/95 z-50 flex items-center justify-center p-4" data-testid="quiz-modal">
          <Card className="w-full max-w-2xl bg-black border-mrsg-cyan/40 max-h-[90vh] overflow-y-auto">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-mrsg-cyan/20 pb-4">
              <CardTitle className="text-mrsg-cyan font-mono text-xl">
                Life Preservation Model Quiz
              </CardTitle>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleCloseQuiz}
                className="text-mrsg-cyan"
                data-testid="button-close-quiz"
              >
                <X className="w-5 h-5" />
              </Button>
            </CardHeader>
            <CardContent className="pt-6">
              {quizLoading ? (
                <div className="text-center py-8">
                  <p className="text-mrsg-cyan/60 font-mono animate-pulse">Loading quiz questions...</p>
                </div>
              ) : quizSubmitted && quizResults ? (
                <div className="space-y-6" data-testid="quiz-results">
                  <div className="text-center py-6">
                    <div className={cn(
                      "w-24 h-24 mx-auto mb-4 rounded-full border-4 flex items-center justify-center",
                      quizResults.percentage >= 70 
                        ? "border-green-500/50 bg-green-500/10" 
                        : "border-red-500/50 bg-red-500/10"
                    )}>
                      {quizResults.percentage >= 70 ? (
                        <CheckCircle className="w-12 h-12 text-green-500" />
                      ) : (
                        <XCircle className="w-12 h-12 text-red-500" />
                      )}
                    </div>
                    <h3 className="text-mrsg-cyan text-2xl font-mono mb-2">
                      {quizResults.percentage >= 70 ? "Congratulations!" : "Keep Learning!"}
                    </h3>
                    <p className="text-mrsg-cyan/80 font-mono text-lg">
                      Score: {quizResults.score} / {quizResults.total} ({quizResults.percentage}%)
                    </p>
                    <p className="text-mrsg-cyan/60 text-sm mt-2">
                      {quizResults.percentage >= 70 
                        ? "You have demonstrated understanding of the Life Preservation Model."
                        : "Review the tutorial to strengthen your understanding of LPM concepts."}
                    </p>
                  </div>
                  <div className="flex gap-3 justify-center">
                    <Button
                      onClick={handleStartQuiz}
                      className="bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan"
                      data-testid="button-retake-quiz"
                    >
                      Retake Quiz
                    </Button>
                    <Button
                      onClick={handleCloseQuiz}
                      variant="outline"
                      className="border-mrsg-cyan/60 text-mrsg-cyan"
                      data-testid="button-done-quiz"
                    >
                      Done
                    </Button>
                  </div>
                </div>
              ) : quizData?.questions && quizData.questions.length > 0 ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between text-mrsg-cyan/60 text-sm font-mono">
                    <span>Question {currentQuestionIndex + 1} of {quizData.questions.length}</span>
                    <span>{answers.length} answered</span>
                  </div>
                  
                  <div className="bg-mrsg-cyan/5 border border-mrsg-cyan/20 rounded-md p-4">
                    <p className="text-mrsg-cyan font-mono text-lg" data-testid="quiz-question">
                      {quizData.questions[currentQuestionIndex].question}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {quizData.questions[currentQuestionIndex].options.map((option, idx) => {
                      const currentAnswer = answers.find(
                        a => a.questionId === quizData.questions[currentQuestionIndex].id
                      );
                      const isSelected = currentAnswer?.selectedOption === idx;
                      
                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectAnswer(quizData.questions[currentQuestionIndex].id, idx)}
                          className={cn(
                            "w-full text-left p-4 rounded-md border font-mono transition-colors",
                            isSelected
                              ? "bg-mrsg-cyan/20 border-mrsg-cyan text-mrsg-cyan"
                              : "bg-black/40 border-mrsg-cyan/30 text-mrsg-cyan/80 hover:border-mrsg-cyan/60"
                          )}
                          data-testid={`quiz-option-${idx}`}
                        >
                          <span className="mr-3 text-mrsg-cyan/60">{String.fromCharCode(65 + idx)}.</span>
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-3 justify-between pt-4">
                    <Button
                      onClick={handlePrevQuestion}
                      disabled={currentQuestionIndex === 0}
                      variant="outline"
                      className="border-mrsg-cyan/60 text-mrsg-cyan"
                      data-testid="button-prev-question"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Previous
                    </Button>
                    
                    {currentQuestionIndex === quizData.questions.length - 1 ? (
                      <Button
                        onClick={handleSubmitQuiz}
                        disabled={answers.length < quizData.questions.length || submitQuizMutation.isPending}
                        className="bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan"
                        data-testid="button-submit-quiz"
                      >
                        {submitQuizMutation.isPending ? "Submitting..." : "Submit Quiz"}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleNextQuestion}
                        className="bg-mrsg-cyan/20 border border-mrsg-cyan/60 text-mrsg-cyan"
                        data-testid="button-next-question"
                      >
                        Next
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-mrsg-cyan/60 font-mono">No quiz questions available.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {showAlertsFeed && (
        <div className="absolute top-4 right-4 w-80 max-h-[60vh] bg-black/95 border border-mrsg-cyan/40 rounded-lg overflow-hidden z-40" data-testid="alerts-feed-panel">
          <div className="flex items-center justify-between p-3 border-b border-mrsg-cyan/20">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-mrsg-cyan" />
              <span className="text-mrsg-cyan font-mono text-sm font-semibold">Live Alert Feed</span>
              {isLiveMode && (
                <Badge className="bg-green-500/20 text-green-400 text-[10px]">LIVE</Badge>
              )}
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowAlertsFeed(false)}
              className="text-mrsg-cyan h-6 w-6"
              data-testid="button-close-alerts"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="max-h-[50vh] overflow-y-auto p-2 space-y-2">
            {alertsLoading && incidents.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-mrsg-cyan/60 text-sm font-mono animate-pulse">Loading alerts...</p>
              </div>
            ) : incidents.length === 0 ? (
              <div className="text-center py-8">
                <Bell className="w-8 h-8 text-mrsg-cyan/30 mx-auto mb-2" />
                <p className="text-mrsg-cyan/60 text-sm font-mono">No active alerts</p>
              </div>
            ) : (
              incidents.slice(0, 20).map((incident, idx) => (
                <div
                  key={incident.alertId}
                  className={cn(
                    "p-2 rounded border font-mono text-xs",
                    incident.type === "critical-911" || incident.priority === "critical"
                      ? "bg-red-500/10 border-red-500/40 text-red-300"
                      : incident.type === "emergency"
                      ? "bg-orange-500/10 border-orange-500/40 text-orange-300"
                      : "bg-mrsg-cyan/10 border-mrsg-cyan/40 text-mrsg-cyan"
                  )}
                  data-testid={`alert-item-${idx}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span className="font-semibold uppercase">{incident.type.replace(/-/g, ' ')}</span>
                    </div>
                    <span className="text-[10px] opacity-60">{incident.timestamp}</span>
                  </div>
                  <p className="text-xs opacity-80 line-clamp-2">{incident.title}</p>
                  {incident.location && incident.location !== "Unknown" && (
                    <p className="text-[10px] opacity-60 mt-1">{incident.location}</p>
                  )}
                </div>
              ))
            )}
          </div>
          
          {lastAlertAnnounced && (
            <div className="p-2 border-t border-mrsg-cyan/20 bg-mrsg-cyan/5">
              <p className="text-[10px] text-mrsg-cyan/60 font-mono">Last announced:</p>
              <p className="text-xs text-mrsg-cyan font-mono line-clamp-2">{lastAlertAnnounced}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
