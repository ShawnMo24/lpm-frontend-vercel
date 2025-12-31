import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  MapPin, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Building2,
  Users,
  Heart,
  School,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Clock,
  Phone,
  Home,
  Utensils,
  Stethoscope,
  BookOpen,
  HandHeart,
  ChevronRight,
  Brain,
  RefreshCw,
  FileBarChart,
  Target
} from "lucide-react";

interface City {
  id: string;
  name: string;
  state: string;
  population: string;
  zones: Zone[];
}

interface Zone {
  id: string;
  name: string;
  type: "residential" | "commercial" | "mixed" | "industrial";
  riskLevel: "low" | "moderate" | "elevated" | "high";
  population: string;
  trends: TrendData;
  resources: CommunityResource[];
  recentActivity: number;
}

interface TrendData {
  incidentsTrend: "up" | "down" | "stable";
  incidentsChange: number;
  responseTimeTrend: "up" | "down" | "stable";
  responseTimeChange: number;
  communityEngagement: "up" | "down" | "stable";
  engagementChange: number;
}

interface CommunityResource {
  id: string;
  name: string;
  type: "shelter" | "food" | "medical" | "education" | "support" | "safety";
  address: string;
  phone?: string;
  hours?: string;
  available: boolean;
}

const mockCities: City[] = [
  {
    id: "city-1",
    name: "Milwaukee",
    state: "WI",
    population: "577K",
    zones: [
      {
        id: "zone-1",
        name: "Zone 1 - Hampton to Capitol",
        type: "mixed",
        riskLevel: "moderate",
        population: "28,000",
        recentActivity: 12,
        trends: {
          incidentsTrend: "down",
          incidentsChange: -8,
          responseTimeTrend: "stable",
          responseTimeChange: 0,
          communityEngagement: "up",
          engagementChange: 15,
        },
        resources: [
          { id: "r1", name: "Northside Community Center", type: "shelter", address: "2601 N Hampton Ave", phone: "414-555-0100", hours: "24/7", available: true },
          { id: "r2", name: "Hampton Food Pantry", type: "food", address: "2900 W Hampton Ave", phone: "414-555-0101", hours: "9AM-5PM", available: true },
          { id: "r3", name: "Capitol Health Clinic", type: "medical", address: "3200 W Capitol Dr", phone: "414-555-0102", hours: "8AM-8PM", available: true },
        ],
      },
      {
        id: "zone-2",
        name: "Zone 2 - Capitol to Keefe",
        type: "residential",
        riskLevel: "elevated",
        population: "32,000",
        recentActivity: 15,
        trends: {
          incidentsTrend: "stable",
          incidentsChange: 2,
          responseTimeTrend: "down",
          responseTimeChange: -5,
          communityEngagement: "up",
          engagementChange: 18,
        },
        resources: [
          { id: "r4", name: "Capitol Family Center", type: "support", address: "2800 N 27th St", phone: "414-555-0103", hours: "9AM-6PM", available: true },
          { id: "r5", name: "Keefe Learning Hub", type: "education", address: "3000 W Keefe Ave", phone: "414-555-0104", hours: "7AM-9PM", available: true },
          { id: "r6", name: "Zone 2 Youth Outreach", type: "support", address: "2500 N 30th St", phone: "414-555-0105", hours: "3PM-9PM", available: true },
        ],
      },
      {
        id: "zone-3",
        name: "Zone 3 - Keefe to Burleigh",
        type: "mixed",
        riskLevel: "high",
        population: "35,000",
        recentActivity: 22,
        trends: {
          incidentsTrend: "up",
          incidentsChange: 8,
          responseTimeTrend: "up",
          responseTimeChange: 12,
          communityEngagement: "down",
          engagementChange: -3,
        },
        resources: [
          { id: "r7", name: "Burleigh Safe Haven", type: "shelter", address: "2700 W Burleigh St", phone: "414-555-0106", hours: "24/7", available: true },
          { id: "r8", name: "Burleigh Health Outreach", type: "medical", address: "3100 W Burleigh St", phone: "414-555-0107", hours: "9AM-5PM", available: true },
          { id: "r9", name: "Zone 3 Community Kitchen", type: "food", address: "2400 N 25th St", phone: "414-555-0108", hours: "11AM-7PM", available: true },
        ],
      },
    ],
  },
];

function getTrendIcon(trend: "up" | "down" | "stable") {
  switch (trend) {
    case "up":
      return <TrendingUp className="h-3 w-3" />;
    case "down":
      return <TrendingDown className="h-3 w-3" />;
    case "stable":
      return <Minus className="h-3 w-3" />;
  }
}

function getTrendColor(trend: "up" | "down" | "stable", inverted = false) {
  if (inverted) {
    switch (trend) {
      case "up":
        return "text-status-danger";
      case "down":
        return "text-status-stable";
      case "stable":
        return "text-muted-foreground";
    }
  }
  switch (trend) {
    case "up":
      return "text-status-stable";
    case "down":
      return "text-status-danger";
    case "stable":
      return "text-muted-foreground";
  }
}

function getRiskColor(risk: Zone["riskLevel"]) {
  switch (risk) {
    case "low":
      return "bg-status-stable/20 text-status-stable border-status-stable/30";
    case "moderate":
      return "bg-mrsg-cyan/20 text-mrsg-cyan border-mrsg-cyan/30";
    case "elevated":
      return "bg-status-escalating/20 text-status-escalating border-status-escalating/30";
    case "high":
      return "bg-status-danger/20 text-status-danger border-status-danger/30";
  }
}

function getZoneTypeIcon(type: Zone["type"]) {
  switch (type) {
    case "residential":
      return <Home className="h-3 w-3" />;
    case "commercial":
      return <Building2 className="h-3 w-3" />;
    case "mixed":
      return <Users className="h-3 w-3" />;
    case "industrial":
      return <Building2 className="h-3 w-3" />;
  }
}

function getResourceIcon(type: CommunityResource["type"]) {
  switch (type) {
    case "shelter":
      return <Home className="h-4 w-4" />;
    case "food":
      return <Utensils className="h-4 w-4" />;
    case "medical":
      return <Stethoscope className="h-4 w-4" />;
    case "education":
      return <BookOpen className="h-4 w-4" />;
    case "support":
      return <HandHeart className="h-4 w-4" />;
    case "safety":
      return <ShieldCheck className="h-4 w-4" />;
  }
}

interface ZoneIntelligenceProps {
  compact?: boolean;
}

export function ZoneIntelligence({ compact = false }: ZoneIntelligenceProps) {
  const [selectedCity, setSelectedCity] = useState<City>(mockCities[0]);
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [riskAnalysis, setRiskAnalysis] = useState<string | null>(null);
  const [isLoadingRisk, setIsLoadingRisk] = useState(false);
  const [comparisonData, setComparisonData] = useState<string | null>(null);
  const [isLoadingComparison, setIsLoadingComparison] = useState(false);

  const fetchZoneRiskAnalysis = async (zoneName: string) => {
    setIsLoadingRisk(true);
    try {
      const response = await fetch("/api/brain/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: `${zoneName} risk analysis pilot` }),
      });
      if (response.ok) {
        const data = await response.json();
        setRiskAnalysis(data.response);
      }
    } catch (error) {
      setRiskAnalysis("Unable to fetch risk analysis at this time.");
    } finally {
      setIsLoadingRisk(false);
    }
  };

  const fetchComparisonAnalysis = async () => {
    setIsLoadingComparison(true);
    try {
      const response = await fetch("/api/brain/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "zone comparison all zones pilot risk analysis" }),
      });
      if (response.ok) {
        const data = await response.json();
        setComparisonData(data.response);
      }
    } catch (error) {
      setComparisonData("Unable to fetch comparison analysis at this time.");
    } finally {
      setIsLoadingComparison(false);
    }
  };

  useEffect(() => {
    if (!comparisonData && !isLoadingComparison) {
      fetchComparisonAnalysis();
    }
  }, []);

  const handleCityChange = (cityId: string) => {
    const city = mockCities.find((c) => c.id === cityId);
    if (city) {
      setSelectedCity(city);
      setSelectedZone(null);
    }
  };

  const totalIncidents = selectedCity.zones.reduce((sum, z) => sum + z.recentActivity, 0);
  const avgRisk = selectedCity.zones.filter((z) => z.riskLevel === "high" || z.riskLevel === "elevated").length;
  const totalResources = selectedCity.zones.reduce((sum, z) => sum + z.resources.length, 0);

  if (compact) {
    return (
      <Card className="border-mrsg-cyan/20 bg-card/80" data-testid="zone-intelligence-compact">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-mrsg-cyan" />
            Zone Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedCity.id} onValueChange={handleCityChange}>
            <SelectTrigger className="h-8 text-xs mb-3" data-testid="select-city-compact">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {mockCities.map((city) => (
                <SelectItem key={city.id} value={city.id}>
                  {city.name}, {city.state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="text-center p-2 bg-muted/30 rounded-md" data-testid="metric-zones-compact">
              <div className="text-lg font-bold text-mrsg-cyan" data-testid="value-zones-count">{selectedCity.zones.length}</div>
              <div className="text-[10px] text-muted-foreground">Zones</div>
            </div>
            <div className="text-center p-2 bg-muted/30 rounded-md" data-testid="metric-risk-compact">
              <div className="text-lg font-bold text-status-escalating" data-testid="value-risk-count">{avgRisk}</div>
              <div className="text-[10px] text-muted-foreground">At Risk</div>
            </div>
            <div className="text-center p-2 bg-muted/30 rounded-md" data-testid="metric-active-compact">
              <div className="text-lg font-bold text-foreground" data-testid="value-active-count">{totalIncidents}</div>
              <div className="text-[10px] text-muted-foreground">Active</div>
            </div>
          </div>

          <div className="space-y-1">
            {selectedCity.zones.slice(0, 3).map((zone) => (
              <div
                key={zone.id}
                className="flex items-center justify-between p-2 rounded-md bg-muted/20 text-xs"
                data-testid={`zone-row-${zone.id}`}
              >
                <div className="flex items-center gap-2">
                  {getZoneTypeIcon(zone.type)}
                  <span className="font-medium">{zone.name}</span>
                </div>
                <Badge variant="outline" className={`text-[10px] ${getRiskColor(zone.riskLevel)}`}>
                  {zone.riskLevel}
                </Badge>
              </div>
            ))}
            {selectedCity.zones.length > 3 && (
              <div className="text-center text-[10px] text-muted-foreground pt-1">
                +{selectedCity.zones.length - 3} more zones
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="h-full flex flex-col" data-testid="zone-intelligence">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <MapPin className="h-5 w-5 text-mrsg-cyan" />
          <h2 className="text-lg font-semibold">Zone Intelligence</h2>
        </div>
        <Select value={selectedCity.id} onValueChange={handleCityChange}>
          <SelectTrigger className="w-48" data-testid="select-city">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {mockCities.map((city) => (
              <SelectItem key={city.id} value={city.id}>
                {city.name}, {city.state} ({city.population})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-4">
        <Card className="border-mrsg-cyan/20 bg-card/60" data-testid="metric-active-zones">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-mrsg-cyan" data-testid="value-active-zones">{selectedCity.zones.length}</div>
            <div className="text-xs text-muted-foreground">Active Zones</div>
          </CardContent>
        </Card>
        <Card className="border-mrsg-cyan/20 bg-card/60" data-testid="metric-population">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-foreground" data-testid="value-population">{selectedCity.population}</div>
            <div className="text-xs text-muted-foreground">Population</div>
          </CardContent>
        </Card>
        <Card className="border-mrsg-cyan/20 bg-card/60" data-testid="metric-elevated-risk">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-status-escalating" data-testid="value-elevated-risk">{avgRisk}</div>
            <div className="text-xs text-muted-foreground">Elevated Risk Zones</div>
          </CardContent>
        </Card>
        <Card className="border-mrsg-cyan/20 bg-card/60" data-testid="metric-resources">
          <CardContent className="p-3 text-center">
            <div className="text-2xl font-bold text-status-stable" data-testid="value-resources">{totalResources}</div>
            <div className="text-xs text-muted-foreground">Community Resources</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex-1 grid grid-cols-12 gap-4 min-h-0">
        <div className="col-span-4 flex flex-col">
          <Card className="flex-1 border-mrsg-cyan/20 bg-card/80">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Building2 className="h-4 w-4 text-mrsg-cyan" />
                Zone Profiles
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[calc(100vh-400px)]">
                <div className="p-3 space-y-2">
                  {selectedCity.zones.map((zone) => (
                    <div
                      key={zone.id}
                      className={`p-3 rounded-md border cursor-pointer transition-colors ${
                        selectedZone?.id === zone.id
                          ? "border-mrsg-cyan bg-mrsg-cyan/10"
                          : "border-border/50 bg-muted/20 hover-elevate"
                      }`}
                      onClick={() => {
                        setSelectedZone(zone);
                        setRiskAnalysis(null);
                        setActiveTab("overview");
                      }}
                      data-testid={`zone-card-${zone.id}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getZoneTypeIcon(zone.type)}
                          <span className="font-medium text-sm">{zone.name}</span>
                        </div>
                        <Badge variant="outline" className={`text-[10px] ${getRiskColor(zone.riskLevel)}`}>
                          {zone.riskLevel}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[10px]">
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3 text-muted-foreground" />
                          <span>{zone.population}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Activity className="h-3 w-3 text-muted-foreground" />
                          <span>{zone.recentActivity} active</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Heart className="h-3 w-3 text-muted-foreground" />
                          <span>{zone.resources.length} resources</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="col-span-8 flex flex-col">
          {selectedZone ? (
            <Card className="flex-1 border-mrsg-cyan/20 bg-card/80">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {getZoneTypeIcon(selectedZone.type)}
                    {selectedZone.name}
                    <Badge variant="outline" className={`text-[10px] ${getRiskColor(selectedZone.riskLevel)}`}>
                      {selectedZone.riskLevel} risk
                    </Badge>
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedZone(null)}
                    data-testid="button-close-zone"
                  >
                    Close
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
                  <div className="px-4">
                    <TabsList className="w-full max-w-lg">
                      <TabsTrigger value="overview" className="flex-1" data-testid="tab-zone-overview">
                        Overview
                      </TabsTrigger>
                      <TabsTrigger value="trends" className="flex-1" data-testid="tab-zone-trends">
                        Trends
                      </TabsTrigger>
                      <TabsTrigger value="resources" className="flex-1" data-testid="tab-zone-resources">
                        Resources
                      </TabsTrigger>
                      <TabsTrigger 
                        value="risk" 
                        className="flex-1" 
                        data-testid="tab-zone-risk"
                        onClick={() => {
                          if (!riskAnalysis && selectedZone) {
                            fetchZoneRiskAnalysis(selectedZone.name);
                          }
                        }}
                      >
                        <Target className="h-3 w-3 mr-1" />
                        Risk
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <ScrollArea className="h-[calc(100vh-480px)]">
                    <TabsContent value="overview" className="m-0 p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-3">
                            <Users className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium text-sm">Demographics</span>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Population</span>
                              <span className="font-medium">{selectedZone.population}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Zone Type</span>
                              <span className="font-medium capitalize">{selectedZone.type}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Risk Level</span>
                              <Badge variant="outline" className={`text-[10px] ${getRiskColor(selectedZone.riskLevel)}`}>
                                {selectedZone.riskLevel}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-3">
                            <Activity className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium text-sm">Current Activity</span>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Active Incidents</span>
                              <span className="font-medium">{selectedZone.recentActivity}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Available Resources</span>
                              <span className="font-medium">{selectedZone.resources.filter((r) => r.available).length}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Total Resources</span>
                              <span className="font-medium">{selectedZone.resources.length}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="trends" className="m-0 p-4">
                      <div className="space-y-4">
                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-3">
                            <TrendingUp className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium text-sm">Trend Analysis (30 days)</span>
                          </div>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between p-2 rounded-md bg-background/50" data-testid="trend-incident-rate">
                              <div className="flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">Incident Rate</span>
                              </div>
                              <div className={`flex items-center gap-1 ${getTrendColor(selectedZone.trends.incidentsTrend, true)}`}>
                                {getTrendIcon(selectedZone.trends.incidentsTrend)}
                                <span className="text-sm font-medium" data-testid="value-incident-change">
                                  {selectedZone.trends.incidentsChange > 0 ? "+" : ""}
                                  {selectedZone.trends.incidentsChange}%
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between p-2 rounded-md bg-background/50" data-testid="trend-response-time">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">Response Time</span>
                              </div>
                              <div className={`flex items-center gap-1 ${getTrendColor(selectedZone.trends.responseTimeTrend, true)}`}>
                                {getTrendIcon(selectedZone.trends.responseTimeTrend)}
                                <span className="text-sm font-medium" data-testid="value-response-change">
                                  {selectedZone.trends.responseTimeChange > 0 ? "+" : ""}
                                  {selectedZone.trends.responseTimeChange}%
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between p-2 rounded-md bg-background/50" data-testid="trend-engagement">
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">Community Engagement</span>
                              </div>
                              <div className={`flex items-center gap-1 ${getTrendColor(selectedZone.trends.communityEngagement)}`}>
                                {getTrendIcon(selectedZone.trends.communityEngagement)}
                                <span className="text-sm font-medium" data-testid="value-engagement-change">
                                  {selectedZone.trends.engagementChange > 0 ? "+" : ""}
                                  {selectedZone.trends.engagementChange}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-md bg-muted/30 border border-border/50">
                          <div className="flex items-center gap-2 mb-3">
                            <ShieldCheck className="h-4 w-4 text-mrsg-cyan" />
                            <span className="font-medium text-sm">Risk Indicators</span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {selectedZone.riskLevel === "high" && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-status-danger">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Elevated incident frequency detected</span>
                                </div>
                                <div className="flex items-center gap-2 text-status-danger">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Response time trending upward</span>
                                </div>
                                <div className="flex items-center gap-2 text-status-escalating">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Community engagement declining</span>
                                </div>
                              </div>
                            )}
                            {selectedZone.riskLevel === "elevated" && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-status-escalating">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Incident patterns emerging</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Monitoring for trend changes</span>
                                </div>
                              </div>
                            )}
                            {selectedZone.riskLevel === "moderate" && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-mrsg-cyan">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Stable baseline metrics</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Standard monitoring active</span>
                                </div>
                              </div>
                            )}
                            {selectedZone.riskLevel === "low" && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-status-stable">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>All metrics within healthy range</span>
                                </div>
                                <div className="flex items-center gap-2 text-status-stable">
                                  <ChevronRight className="h-3 w-3" />
                                  <span>Strong community engagement</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="resources" className="m-0 p-4">
                      <div className="space-y-3">
                        {selectedZone.resources.map((resource) => (
                          <div
                            key={resource.id}
                            className={`p-3 rounded-md border ${
                              resource.available
                                ? "border-border/50 bg-muted/20"
                                : "border-status-escalating/30 bg-status-escalating/10"
                            }`}
                            data-testid={`resource-${resource.id}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-md ${resource.available ? "bg-mrsg-cyan/20 text-mrsg-cyan" : "bg-status-escalating/20 text-status-escalating"}`}>
                                {getResourceIcon(resource.type)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-sm">{resource.name}</span>
                                  <Badge
                                    variant="outline"
                                    className={`text-[10px] ${
                                      resource.available
                                        ? "bg-status-stable/20 text-status-stable border-status-stable/30"
                                        : "bg-status-escalating/20 text-status-escalating border-status-escalating/30"
                                    }`}
                                  >
                                    {resource.available ? "Available" : "Limited"}
                                  </Badge>
                                </div>
                                <div className="mt-1 space-y-1 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    <span>{resource.address}</span>
                                  </div>
                                  {resource.phone && (
                                    <div className="flex items-center gap-1">
                                      <Phone className="h-3 w-3" />
                                      <span>{resource.phone}</span>
                                    </div>
                                  )}
                                  {resource.hours && (
                                    <div className="flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      <span>{resource.hours}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="risk" className="m-0 p-4">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Brain className="h-5 w-5 text-mrsg-cyan" />
                            <span className="font-medium">LPM Risk Analysis</span>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => selectedZone && fetchZoneRiskAnalysis(selectedZone.name)}
                            disabled={isLoadingRisk}
                            data-testid="button-refresh-risk"
                          >
                            <RefreshCw className={`h-3 w-3 mr-1 ${isLoadingRisk ? "animate-spin" : ""}`} />
                            Refresh
                          </Button>
                        </div>

                        {isLoadingRisk ? (
                          <div className="p-8 text-center">
                            <RefreshCw className="h-8 w-8 text-mrsg-cyan animate-spin mx-auto mb-3" />
                            <p className="text-sm text-muted-foreground">Analyzing zone risk data...</p>
                          </div>
                        ) : riskAnalysis ? (
                          <div className="p-4 rounded-md bg-muted/30 border border-mrsg-cyan/20">
                            <div className="prose prose-sm dark:prose-invert max-w-none">
                              <pre className="whitespace-pre-wrap text-sm font-sans leading-relaxed" data-testid="text-risk-analysis">
                                {riskAnalysis}
                              </pre>
                            </div>
                          </div>
                        ) : (
                          <div className="p-8 text-center bg-muted/20 rounded-md border border-dashed border-border">
                            <FileBarChart className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                            <p className="text-sm text-muted-foreground mb-2">No risk analysis loaded</p>
                            <Button
                              size="sm"
                              onClick={() => selectedZone && fetchZoneRiskAnalysis(selectedZone.name)}
                              data-testid="button-load-risk"
                            >
                              <Brain className="h-3 w-3 mr-1" />
                              Load Analysis
                            </Button>
                          </div>
                        )}

                        <div className="p-3 rounded-md bg-status-escalating/10 border border-status-escalating/20">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 text-status-escalating mt-0.5" />
                            <div className="text-xs text-muted-foreground">
                              <span className="font-medium text-status-escalating">Data Sources:</span> Milwaukee PD Crime Statistics, CBS58, FOX6, WISN News Reports, NeighborhoodScout (2024-2025)
                            </div>
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </ScrollArea>
                </Tabs>
              </CardContent>
            </Card>
          ) : (
            <Card className="flex-1 border-mrsg-cyan/20 bg-card/80">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileBarChart className="h-4 w-4 text-mrsg-cyan" />
                  Zone Comparison Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[calc(100vh-480px)]">
                  {isLoadingComparison ? (
                    <div className="p-8 text-center">
                      <RefreshCw className="h-8 w-8 text-mrsg-cyan animate-spin mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">Generating comparison analysis...</p>
                    </div>
                  ) : comparisonData ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-md bg-muted/30 border border-mrsg-cyan/20">
                        <pre className="whitespace-pre-wrap text-sm font-sans leading-relaxed" data-testid="text-comparison-analysis">
                          {comparisonData}
                        </pre>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={fetchComparisonAnalysis}
                        data-testid="button-refresh-comparison"
                      >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Refresh Analysis
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center p-8">
                      <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                      <p className="text-muted-foreground mb-2">Select a zone for detailed view</p>
                      <p className="text-xs text-muted-foreground mb-4">
                        Or compare all zones with LPM risk analysis
                      </p>
                      <Button
                        onClick={fetchComparisonAnalysis}
                        data-testid="button-compare-zones"
                      >
                        <Brain className="h-4 w-4 mr-2" />
                        Compare All Zones
                      </Button>
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
