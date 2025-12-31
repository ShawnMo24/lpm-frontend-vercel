import { useState, useEffect } from "react";
import { TopBar } from "./TopBar";
import { DangerBanner } from "./DangerBanner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { KnowledgeBase } from "./KnowledgeBase";
import { GovernancePolicy } from "./GovernancePolicy";
import { ZoneIntelligence } from "./ZoneIntelligence";
import { UniversalMap, MapMarker } from "./UniversalMap";
import { useLiveMode } from "@/contexts/LiveModeContext";
import { SUPPORTED_LANGUAGES, translations, type LanguageCode } from "@/lib/translations";
import { 
  Brain, 
  Zap, 
  MessageSquare, 
  FileText, 
  Send,
  Headset,
  Shield,
  User,
  ArrowRight,
  Lightbulb,
  BookOpen,
  Network,
  Globe,
  Search,
  ChevronRight,
  ChevronDown,
  CircleDot,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Database,
  GitBranch,
  TreeDeciduous,
  ExternalLink,
  Scale,
  MapPin,
  RefreshCw
} from "lucide-react";

interface InputStreamItem {
  id: string;
  source: "dispatcher" | "responder" | "citizen";
  message: string;
  timestamp: string;
  priority: "high" | "medium" | "low";
}

interface OutputItem {
  id: string;
  type: "action" | "guidance" | "report";
  title: string;
  description: string;
  timestamp: string;
  status: "pending" | "active" | "completed";
}

// No mock data - using live data from API
const mockInputStreams: InputStreamItem[] = [];
const mockOutputs: OutputItem[] = [];


const languageNameToCode: Record<string, LanguageCode> = {
  "English": "en",
  "Spanish": "es",
  "French": "fr",
  "German": "de",
  "Chinese": "zh",
  "Mandarin": "zh",
  "Arabic": "ar",
  "Hindi": "hi",
  "Portuguese": "pt",
  "Russian": "ru",
  "Japanese": "ja",
  "Korean": "ko",
  "Vietnamese": "vi",
};

const allLanguages = [
  "English", "Spanish", "Mandarin", "Vietnamese", "Korean", "Tagalog", "Arabic", "French", "Portuguese", "Russian",
  "Hindi", "Bengali", "Japanese", "German", "Italian", "Polish", "Ukrainian", "Dutch", "Greek", "Turkish",
  "Thai", "Indonesian", "Malay", "Swahili", "Amharic", "Somali", "Haitian Creole", "Punjabi", "Urdu", "Persian",
  "Hebrew", "Hmong", "Lao", "Khmer", "Burmese", "Nepali", "Tamil", "Telugu", "Kannada", "Malayalam",
  "Gujarati", "Marathi", "Oriya", "Assamese", "Czech", "Slovak", "Hungarian", "Romanian", "Bulgarian", "Serbian"
];

const consoleMapMarkers: MapMarker[] = [
  { id: "R1", type: "responder", lat: 43.0920, lng: -87.9520, x: 25, y: 30, label: "Mr. Coley", status: "active" },
  { id: "R2", type: "responder", lat: 43.0870, lng: -87.9450, x: 55, y: 45, label: "Mrs. Coley", status: "active" },
  { id: "R3", type: "responder", lat: 43.0800, lng: -87.9400, x: 70, y: 65, label: "Mr. Matuszewski" },
  { id: "R4", type: "responder", lat: 43.0750, lng: -87.9550, x: 40, y: 75, label: "Mr. Johnson" },
  { id: "C1", type: "citizen", lat: 43.0910, lng: -87.9480, x: 30, y: 35, label: "Hampton & 27th", status: "incoming", priority: "critical" },
  { id: "C2", type: "citizen", lat: 43.0830, lng: -87.9420, x: 60, y: 50, label: "Capitol & 30th", priority: "medium" },
  { id: "I1", type: "incident", lat: 43.0910, lng: -87.9480, x: 30, y: 35, label: "Active Incident", priority: "critical" },
  { id: "S1", type: "safehouse", lat: 43.0860, lng: -87.9500, x: 45, y: 55, label: "Northside Community Center", isOpen: true },
  { id: "S2", type: "safehouse", lat: 43.0780, lng: -87.9380, x: 75, y: 30, label: "Burleigh Safe Haven", isOpen: true },
];

export function CerebralConsole() {
  const [showDanger] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [dialectMode, setDialectMode] = useState<"standard" | "street" | "formal">("standard");
  const [activeTab, setActiveTab] = useState("core");
  const [streamFilter, setStreamFilter] = useState<"all" | "dispatcher" | "responder" | "citizen">("all");
  const [languageSearch, setLanguageSearch] = useState("");
  const [languageDialogOpen, setLanguageDialogOpen] = useState(false);
  const [brainResponse, setBrainResponse] = useState<string | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);
  const [outputQueue, setOutputQueue] = useState<OutputItem[]>(mockOutputs);

  const { incidents, reports, responders, isLoading, mode } = useLiveMode();
  const isLiveMode = mode === "live";
  
  // Computed values from live data
  const responderCount = responders.filter(r => r.isOnDuty).length;
  const safeHouseCount = consoleMapMarkers.filter(m => m.type === "safehouse").length;

  const currentLangCode: LanguageCode = languageNameToCode[selectedLanguage] || "en";
  const t = translations[currentLangCode];

  const handleBrainQuery = async () => {
    if (!query.trim()) return;
    
    setIsQuerying(true);
    try {
      const response = await fetch("/api/brain/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: query.trim(),
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setBrainResponse(data.response || data.message || "Query processed successfully");
        
        const newOutput: OutputItem = {
          id: `output-${Date.now()}`,
          type: "guidance",
          title: `Query: ${query.slice(0, 30)}...`,
          description: data.response?.slice(0, 100) || "Response generated",
          timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
          status: "completed",
        };
        setOutputQueue(prev => [newOutput, ...prev]);
        setActiveTab("output");
      } else {
        setBrainResponse("Unable to process query at this time.");
      }
    } catch (error) {
      setBrainResponse("Connection error. Please try again.");
    } finally {
      setIsQuerying(false);
      setQuery("");
    }
  };

  useEffect(() => {
    if (isLiveMode && incidents.length > 0) {
      const newOutputs: OutputItem[] = incidents.slice(0, 5).map((alert, idx) => ({
        id: `live-${alert.id}`,
        type: alert.priority === "critical" ? "action" as const : "guidance" as const,
        title: `Alert: ${alert.type}`,
        description: alert.title,
        timestamp: alert.timestamp,
        status: "active" as const,
      }));
      setOutputQueue(prev => {
        const existingIds = new Set(prev.map(o => o.id));
        const uniqueNew = newOutputs.filter(o => !existingIds.has(o.id));
        return [...uniqueNew, ...prev].slice(0, 20);
      });
    }
  }, [incidents, isLiveMode]);

  const liveInputStreams: InputStreamItem[] = [
    ...incidents.map((alert, idx) => ({
      id: `alert-${alert.id}`,
      source: (alert.source === "citizen-portal-911" ? "citizen" : "dispatcher") as "dispatcher" | "responder" | "citizen",
      message: `${alert.type}: ${alert.title}`,
      timestamp: alert.timestamp,
      priority: (alert.priority === "critical" ? "high" : alert.priority === "high" ? "high" : "medium") as "high" | "medium" | "low",
    })),
    ...reports.map((report, idx) => ({
      id: `report-${report.id}`,
      source: "citizen" as const,
      message: `Anonymous: ${report.message}`,
      timestamp: report.timestamp,
      priority: "medium" as const,
    })),
  ];

  const inputStreams = isLiveMode ? liveInputStreams : mockInputStreams;

  const filteredStreams = streamFilter === "all" 
    ? inputStreams 
    : inputStreams.filter(item => item.source === streamFilter);

  const filteredLanguages = allLanguages.filter(lang => 
    lang.toLowerCase().includes(languageSearch.toLowerCase())
  );

  const getDialectLabel = () => {
    const langInfo = SUPPORTED_LANGUAGES.find(l => l.code === currentLangCode);
    const langNative = langInfo?.nativeName || selectedLanguage;
    switch (dialectMode) {
      case "standard": return langNative;
      case "street": return `${langNative} (Informal)`;
      case "formal": return `${langNative} (Formal)`;
    }
  };

  const getSourceIcon = (source: InputStreamItem["source"]) => {
    switch (source) {
      case "dispatcher": return <Headset className="h-3 w-3" />;
      case "responder": return <Shield className="h-3 w-3" />;
      case "citizen": return <User className="h-3 w-3" />;
    }
  };

  const getSourceColor = (source: InputStreamItem["source"]) => {
    switch (source) {
      case "dispatcher": return "text-mrsg-cyan";
      case "responder": return "text-status-stable";
      case "citizen": return "text-status-escalating";
    }
  };

  const getPriorityColor = (priority: InputStreamItem["priority"]) => {
    switch (priority) {
      case "high": return "bg-status-danger/20 text-status-danger border-status-danger/30";
      case "medium": return "bg-status-escalating/20 text-status-escalating border-status-escalating/30";
      case "low": return "bg-muted text-muted-foreground border-border";
    }
  };

  const getOutputIcon = (type: OutputItem["type"]) => {
    switch (type) {
      case "action": return <Zap className="h-4 w-4 text-status-danger" />;
      case "guidance": return <Lightbulb className="h-4 w-4 text-status-escalating" />;
      case "report": return <FileText className="h-4 w-4 text-mrsg-cyan" />;
    }
  };

  const getStatusBadge = (status: OutputItem["status"]) => {
    switch (status) {
      case "pending": return <Badge variant="secondary" className="text-xs"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case "active": return <Badge className="bg-status-escalating/20 text-status-escalating text-xs"><Activity className="h-3 w-3 mr-1" />Active</Badge>;
      case "completed": return <Badge className="bg-status-stable/20 text-status-stable text-xs"><CheckCircle className="h-3 w-3 mr-1" />Done</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col" data-testid="cerebral-console">
      <TopBar boardType="console" />
      {showDanger && (
        <DangerBanner 
          isActive={true}
          incidentId="INC-001"
          incidentTitle="Active Critical Incident"
          startTime={new Date()}
        />
      )}
      
      <div className="flex-1 p-4 overflow-hidden">
        <div className="h-full grid grid-cols-12 gap-4">
          {/* Left Rail - Input Streams */}
          <div className="col-span-3 flex flex-col gap-4">
            <Card className="flex-1 border-mrsg-cyan/20 bg-card/80" data-testid="input-streams-panel">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Network className="h-4 w-4 text-mrsg-cyan" />
                  Input Streams
                  <Badge variant="secondary" className="ml-auto text-[10px]">
                    {filteredStreams.length} items
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="px-3 mb-2">
                  <div className="flex gap-1">
                    <Button 
                      size="sm" 
                      variant={streamFilter === "all" ? "default" : "ghost"}
                      className="h-7 px-2 text-xs flex-1"
                      onClick={() => setStreamFilter("all")}
                      data-testid="tab-all-streams"
                    >
                      All
                    </Button>
                    <Button 
                      size="sm" 
                      variant={streamFilter === "dispatcher" ? "default" : "ghost"}
                      className="h-7 px-2 text-xs"
                      onClick={() => setStreamFilter("dispatcher")}
                      data-testid="tab-dispatcher-stream"
                    >
                      <Headset className="h-3 w-3" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant={streamFilter === "responder" ? "default" : "ghost"}
                      className="h-7 px-2 text-xs"
                      onClick={() => setStreamFilter("responder")}
                      data-testid="tab-responder-stream"
                    >
                      <Shield className="h-3 w-3" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant={streamFilter === "citizen" ? "default" : "ghost"}
                      className="h-7 px-2 text-xs"
                      onClick={() => setStreamFilter("citizen")}
                      data-testid="tab-citizen-stream"
                    >
                      <User className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <ScrollArea className="h-[calc(100vh-340px)]">
                  <div className="px-3 pb-3 space-y-2">
                    {filteredStreams.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-xs">
                        No messages from this source
                      </div>
                    ) : (
                      filteredStreams.map((item) => (
                        <div 
                          key={item.id} 
                          className="p-2 rounded-md bg-muted/30 border border-border/50 hover-elevate cursor-pointer"
                          data-testid={`input-stream-${item.id}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className={`flex items-center gap-1 ${getSourceColor(item.source)}`}>
                              {getSourceIcon(item.source)}
                              <span className="text-xs font-medium capitalize">{item.source}</span>
                            </div>
                            <Badge variant="outline" className={`text-[10px] ${getPriorityColor(item.priority)}`}>
                              {item.priority}
                            </Badge>
                          </div>
                          <p className="text-xs text-foreground line-clamp-2">{item.message}</p>
                          <span className="text-[10px] text-muted-foreground font-mono">{item.timestamp}</span>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Language Controls */}
            <Card className="border-mrsg-cyan/20 bg-card/80" data-testid="language-panel">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Globe className="h-4 w-4 text-mrsg-cyan" />
                  Language & Dialect
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge className="bg-mrsg-cyan/20 text-mrsg-cyan">
                    {SUPPORTED_LANGUAGES.find(l => l.code === currentLangCode)?.nativeName || selectedLanguage}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {dialectMode === "standard" ? "" : dialectMode === "street" ? "(Informal)" : "(Formal)"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {allLanguages.slice(0, 5).map((lang) => (
                    <Button 
                      key={lang}
                      size="sm" 
                      variant={selectedLanguage === lang ? "default" : "ghost"}
                      className="h-6 px-2 text-[10px]"
                      onClick={() => setSelectedLanguage(lang)}
                      data-testid={`button-lang-${lang.toLowerCase()}`}
                    >
                      {lang}
                    </Button>
                  ))}
                  <Dialog open={languageDialogOpen} onOpenChange={setLanguageDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" data-testid="button-more-languages">
                        +{allLanguages.length - 5} more
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Globe className="h-5 w-5 text-mrsg-cyan" />
                          Select Language ({allLanguages.length} available)
                        </DialogTitle>
                      </DialogHeader>
                      <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="Search languages..."
                          className="pl-9"
                          value={languageSearch}
                          onChange={(e) => setLanguageSearch(e.target.value)}
                          data-testid="input-language-search"
                        />
                      </div>
                      <ScrollArea className="h-64">
                        <div className="grid grid-cols-2 gap-2 pr-4">
                          {filteredLanguages.map((lang) => (
                            <Button
                              key={lang}
                              size="sm"
                              variant={selectedLanguage === lang ? "default" : "ghost"}
                              className="justify-start h-8 text-xs"
                              onClick={() => {
                                setSelectedLanguage(lang);
                                setLanguageDialogOpen(false);
                                setLanguageSearch("");
                              }}
                              data-testid={`button-lang-dialog-${lang.toLowerCase().replace(/\s/g, '-')}`}
                            >
                              {lang}
                            </Button>
                          ))}
                        </div>
                      </ScrollArea>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="flex gap-1">
                  <Button 
                    size="sm" 
                    variant={dialectMode === "standard" ? "default" : "outline"}
                    className="flex-1 h-7 text-xs"
                    onClick={() => setDialectMode("standard")}
                    data-testid="button-dialect-standard"
                  >
                    Standard
                  </Button>
                  <Button 
                    size="sm" 
                    variant={dialectMode === "street" ? "default" : "outline"}
                    className="flex-1 h-7 text-xs"
                    onClick={() => setDialectMode("street")}
                    data-testid="button-dialect-street"
                  >
                    Ebonics/Slang
                  </Button>
                  <Button 
                    size="sm" 
                    variant={dialectMode === "formal" ? "default" : "outline"}
                    className="flex-1 h-7 text-xs"
                    onClick={() => setDialectMode("formal")}
                    data-testid="button-dialect-formal"
                  >
                    Formal
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Center - Cognitive Core */}
          <div className="col-span-6 flex flex-col gap-4">
            <Card className="flex-1 border-mrsg-cyan/20 bg-card/80" data-testid="cognitive-core-panel">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-mrsg-cyan" />
                  Cognitive Core
                  <Badge className="ml-2 bg-status-stable/20 text-status-stable">
                    <CircleDot className="h-3 w-3 mr-1 animate-pulse" />
                    Online
                  </Badge>
                  <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                    <Globe className="h-3 w-3" />
                    {getDialectLabel()}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col h-[calc(100%-60px)]">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
                  <TabsList className="grid grid-cols-5 w-full max-w-2xl mx-auto">
                    <TabsTrigger value="core" data-testid="tab-core">
                      <Brain className="h-4 w-4 mr-1" />
                      Core
                    </TabsTrigger>
                    <TabsTrigger value="zones" data-testid="tab-zones">
                      <MapPin className="h-4 w-4 mr-1" />
                      Zones
                    </TabsTrigger>
                    <TabsTrigger value="synthesis" data-testid="tab-synthesis">
                      <Zap className="h-4 w-4 mr-1" />
                      Synthesis
                    </TabsTrigger>
                    <TabsTrigger value="governance" data-testid="tab-governance">
                      <Scale className="h-4 w-4 mr-1" />
                      Governance
                    </TabsTrigger>
                    <TabsTrigger value="output" data-testid="tab-output">
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Output
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="core" className="flex-1 mt-4">
                    <ScrollArea className="h-[calc(100vh-420px)]">
                      <div className="space-y-4 pr-4">
                        <div className="p-4 rounded-md bg-muted/30 border border-mrsg-cyan/20">
                          <div className="flex items-center gap-2 mb-3">
                            <Brain className="h-5 w-5 text-mrsg-cyan" />
                            <span className="font-medium">Active Processing</span>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm">
                              <CircleDot className="h-3 w-3 text-status-stable animate-pulse" />
                              <span>Monitoring system status</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <CircleDot className="h-3 w-3 text-mrsg-cyan animate-pulse" />
                              <span>Ready for incoming alerts</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-3">
                            <Database className="h-5 w-5 text-muted-foreground" />
                            <span className="font-medium">System Status</span>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="text-center p-2 bg-background/50 rounded-md">
                              <div className="text-2xl font-bold text-mrsg-cyan">{incidents.length}</div>
                              <div className="text-xs text-muted-foreground">Active Alerts</div>
                            </div>
                            <div className="text-center p-2 bg-background/50 rounded-md">
                              <div className="text-2xl font-bold text-status-stable">{responderCount}</div>
                              <div className="text-xs text-muted-foreground">Responders</div>
                            </div>
                            <div className="text-center p-2 bg-background/50 rounded-md">
                              <div className="text-2xl font-bold text-status-escalating">{safeHouseCount}</div>
                              <div className="text-xs text-muted-foreground">Safe Houses</div>
                            </div>
                            <div className="text-center p-2 bg-background/50 rounded-md">
                              <div className="text-2xl font-bold text-foreground">{allLanguages.length}</div>
                              <div className="text-xs text-muted-foreground">Languages</div>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-3">
                            <Activity className="h-5 w-5 text-muted-foreground" />
                            <span className="font-medium">System Health</span>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span>Response Latency</span>
                              <Badge variant="secondary" className="bg-status-stable/20 text-status-stable">42ms</Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span>Queue Depth</span>
                              <Badge variant="secondary">3 items</Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span>Accuracy Rate</span>
                              <Badge variant="secondary" className="bg-status-stable/20 text-status-stable">98.7%</Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="zones" className="flex-1 mt-4">
                    <div className="h-[calc(100vh-420px)]">
                      <ZoneIntelligence />
                    </div>
                  </TabsContent>

                  <TabsContent value="synthesis" className="flex-1 mt-4">
                    <ScrollArea className="h-[calc(100vh-420px)]">
                      <div className="space-y-4 pr-4">
                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Activity className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium">Synthesis Engine</span>
                          </div>
                          <p className="text-sm mb-3 text-muted-foreground">
                            {incidents.length > 0 
                              ? `Processing ${incidents.length} active alert(s). System ready to correlate patterns.`
                              : "No active incidents. System monitoring for incoming data."}
                          </p>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">Ready</Badge>
                            <Badge variant="outline" className="text-xs">Live Mode</Badge>
                          </div>
                        </div>

                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-2">
                            <GitBranch className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium">Connected Insights</span>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm p-2 bg-background/50 rounded-md">
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              <span>Similar incident pattern detected last week</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm p-2 bg-background/50 rounded-md">
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              <span>Community feedback suggests ongoing issue</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm p-2 bg-background/50 rounded-md">
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              <span>Resource allocation may need adjustment</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="governance" className="flex-1 mt-4">
                    <GovernancePolicy />
                  </TabsContent>

                  <TabsContent value="output" className="flex-1 mt-4">
                    <ScrollArea className="h-[calc(100vh-420px)]">
                      <div className="space-y-3 pr-4">
                        <div className="p-4 rounded-md bg-muted/30 border border-mrsg-cyan/30">
                          <div className="flex items-center gap-2 mb-2">
                            <MessageSquare className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium">Generated Response</span>
                            <Badge variant="secondary" className="ml-auto text-[10px]">
                              {selectedLanguage} - {dialectMode}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            {incidents.length > 0
                              ? dialectMode === "street" 
                                ? "Heads up - we got some active situations right now. Keep eyes on those alerts and be ready to move if needed."
                                : dialectMode === "formal"
                                ? "Alert: Active incidents require attention. Please review current alerts and prepare appropriate response protocols."
                                : "Active alerts detected. Review current incidents and prepare to deploy resources as needed."
                              : "No active incidents. System standing by for incoming alerts."}
                          </p>
                          {incidents.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              <Button size="sm" data-testid="button-approve-output">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Acknowledge
                              </Button>
                              <Button size="sm" variant="outline" data-testid="button-modify-output">Review</Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>

                {/* Query Input */}
                <div className="mt-4 pt-4 border-t border-border/50">
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Ask the Mind Center anything..."
                        className="pl-9 bg-muted/30 border-mrsg-cyan/20"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleBrainQuery()}
                        data-testid="input-query"
                      />
                    </div>
                    <Button 
                      onClick={handleBrainQuery} 
                      disabled={isQuerying || !query.trim()}
                      data-testid="button-send-query"
                    >
                      {isQuerying ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                  {brainResponse && (
                    <div className="mt-3 p-3 rounded-md bg-mrsg-cyan/10 border border-mrsg-cyan/20">
                      <p className="text-sm">{brainResponse}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Rail - Outputs & Map */}
          <div className="col-span-3 flex flex-col gap-4">
            {/* Operational Map */}
            <Card className="h-[300px] border-mrsg-cyan/20 bg-card/80" data-testid="console-map-panel">
              <CardContent className="p-3 h-full">
                <UniversalMap
                  markers={consoleMapMarkers}
                  mode="console"
                  showLegend={true}
                  showControls={true}
                  showStats={true}
                  compactMode={false}
                />
              </CardContent>
            </Card>

            <Card className="flex-1 border-mrsg-cyan/20 bg-card/80" data-testid="outputs-panel">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ArrowRight className="h-4 w-4 text-mrsg-cyan" />
                  Output Queue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[calc(100vh-580px)]">
                  <div className="space-y-3">
                    {outputQueue.map((output) => (
                      <div 
                        key={output.id}
                        className="p-3 rounded-md bg-muted/30 border border-border/50 hover-elevate cursor-pointer"
                        data-testid={`output-${output.id}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getOutputIcon(output.type)}
                            <span className="text-xs font-medium capitalize">{output.type}</span>
                          </div>
                          {getStatusBadge(output.status)}
                        </div>
                        <h4 className="text-sm font-medium mb-1">{output.title}</h4>
                        <p className="text-xs text-muted-foreground line-clamp-2">{output.description}</p>
                        <span className="text-[10px] text-muted-foreground font-mono mt-2 block">{output.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Knowledge Base - Compact View */}
            <KnowledgeBase compact={true} />
          </div>
        </div>
      </div>
    </div>
  );
}
