import { useState, useCallback, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TopBar } from "./TopBar";
import { DangerBanner } from "./DangerBanner";
import { IncidentCard } from "./IncidentCard";
import { ActivityLog } from "./ActivityLog";
import { UniversalMap, MapMarker } from "./UniversalMap";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useDemoMode, type AlertStatus } from "@/contexts/DemoModeContext";
import { useLiveMode } from "@/contexts/LiveModeContext";
import { apiRequest } from "@/lib/queryClient";
import { 
  AlertTriangle, 
  Radio, 
  Shield, 
  Clock, 
  MapPin,
  CheckCircle,
  XCircle,
  ArrowRight,
  Send,
  MessageSquare,
  User,
  Phone,
  Zap,
  AlertCircle,
  Inbox,
  Navigation,
  Target,
  Bell,
  Eye,
  Power,
  Camera,
  Video,
  Image as ImageIcon
} from "lucide-react";

interface DangerPing {
  id: number;
  pingId: string;
  citizenId: string;
  latitude: string;
  longitude: string;
  status: string;
  priority: string;
  message: string | null;
  createdAt: string;
  lastPingAt: string;
}

interface OperationsFeed {
  timestamp: string;
  dangerPings: DangerPing[];
  alerts: Array<{ 
    id: number;
    alertId: string; 
    type: string; 
    message: string; 
    status: string;
    latitude?: string | null; 
    longitude?: string | null;
    createdAt: string;
  }>;
  responders: Array<{ responderId: string; responderName: string; latitude: string; longitude: string; status: string }>;
  tips: Array<{ reportId: string; message: string; category?: string; latitude?: string; longitude?: string; mediaUrls?: string[] | null; mediaTypes?: string[] | null }>;
  summary: {
    activeDangerPings: number;
    activeAlerts: number;
    activeResponders: number;
    pendingTips: number;
  };
}

type AlertPriority = "critical" | "high" | "medium" | "low";
type DispatchStatus = "pending" | "assigned" | "en-route" | "on-scene";
type ResponderStatus = "available" | "busy" | "offline" | "en-route";

interface IncomingAlert {
  id: string;
  type: string;
  location: string;
  address?: string; // Add address field
  priority: AlertPriority;
  timestamp: string;
  description: string;
  callerId?: string;
  zone?: string;
}

const MILWAUKEE_ZONES = [
  { id: "zone-1", name: "Zone 1 - Hampton to Capitol", bounds: { minLat: 43.08, maxLat: 43.10, minLng: -87.96, maxLng: -87.92 }, riskLevel: "moderate" as const },
  { id: "zone-2", name: "Zone 2 - Capitol to Keefe", bounds: { minLat: 43.06, maxLat: 43.08, minLng: -87.96, maxLng: -87.92 }, riskLevel: "elevated" as const },
  { id: "zone-3", name: "Zone 3 - Keefe to Burleigh", bounds: { minLat: 43.04, maxLat: 43.06, minLng: -87.96, maxLng: -87.92 }, riskLevel: "high" as const },
];

function getZoneFromCoords(lat?: string, lng?: string): string {
  if (!lat || !lng) return "Unknown Zone";
  const latNum = parseFloat(lat);
  const lngNum = parseFloat(lng);
  for (const zone of MILWAUKEE_ZONES) {
    if (latNum >= zone.bounds.minLat && latNum <= zone.bounds.maxLat &&
        lngNum >= zone.bounds.minLng && lngNum <= zone.bounds.maxLng) {
      return zone.name;
    }
  }
  return "Zone 1 - Hampton to Capitol";
}

interface ActiveDispatch {
  id: string;
  alertId: string;
  responderId: string;
  responderName: string;
  location: string;
  status: DispatchStatus;
  assignedAt: string;
  eta?: string;
}

interface UnresolvedCase {
  id: string;
  type: string;
  location: string;
  openedAt: string;
  lastUpdate: string;
  escalationLevel: number;
  assignedTo?: string;
}

interface Responder {
  id: string;
  name: string;
  unit: string;
  status: ResponderStatus;
  currentLocation?: string;
  lastCheckIn: string;
}


const priorityConfig: Record<AlertPriority, { color: string; bgColor: string; label: string }> = {
  critical: { color: "text-danger", bgColor: "bg-danger/20 border-danger/50", label: "URGENT" },
  high: { color: "text-escalating", bgColor: "bg-escalating/20 border-escalating/50", label: "PRIORITY" },
  medium: { color: "text-mrsg-cyan", bgColor: "bg-mrsg-cyan/20 border-mrsg-cyan/50", label: "STANDARD" },
  low: { color: "text-muted-foreground", bgColor: "bg-muted/30 border-border", label: "ROUTINE" },
};

const statusConfig: Record<DispatchStatus, { color: string; label: string }> = {
  pending: { color: "text-escalating", label: "Pending" },
  assigned: { color: "text-mrsg-cyan", label: "Assigned" },
  "en-route": { color: "text-mrsg-cyan", label: "En Route" },
  "on-scene": { color: "text-stable", label: "On Scene" },
};

const responderStatusConfig: Record<string, { color: string; bgColor: string }> = {
  available: { color: "text-stable", bgColor: "bg-stable/20" },
  busy: { color: "text-escalating", bgColor: "bg-escalating/20" },
  "en-route": { color: "text-mrsg-cyan", bgColor: "bg-mrsg-cyan/20" },
  "en_route": { color: "text-mrsg-cyan", bgColor: "bg-mrsg-cyan/20" },
  offline: { color: "text-muted-foreground", bgColor: "bg-muted/30" },
};

const defaultStatusConfig = { color: "text-muted-foreground", bgColor: "bg-muted/30" };

export function DispatcherBoard() {
  const [selectedAlertId, setSelectedAlertId] = useState<string | undefined>();
  const [selectedResponderId, setSelectedResponderId] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState("alerts");
  const dangerStartTime = new Date(Date.now() - 120000);
  const queryClient = useQueryClient();

  const { data: operationsFeed, refetch: refetchFeed } = useQuery<OperationsFeed>({
    queryKey: ["/api/operations/feed"],
    refetchInterval: 3000,
  });

  const deactivatePingMutation = useMutation({
    mutationFn: async ({ pingId, responderId }: { pingId: string; responderId: string }) => {
      return apiRequest("PATCH", `/api/danger-ping/${pingId}/deactivate`, { responderId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/operations/feed"] });
    },
  });

  const { 
    isEnabled: demoEnabled, 
    activeScenario,
    incidents: demoIncidents,
    activityLog: demoActivityLog,
    updateIncidentStatus,
    canTransitionTo,
  } = useDemoMode();

  const {
    mode,
    incidents: liveIncidents,
    responders: liveResponders,
    reports: liveReports,
    isLoading,
    updateAlertStatus,
    createEmergencyAlert,
  } = useLiveMode();

  // Always show live data - demo mode should not block real alerts
  const isLiveMode = mode === "live";
  const showLive = isLiveMode && !!operationsFeed;

  const incomingAlerts: IncomingAlert[] = useMemo(() => {
    // Always process live data, demo mode should not block alerts
    
    if (operationsFeed?.alerts && operationsFeed.alerts.length > 0) {
      return operationsFeed.alerts
        .filter(alert => alert.status === "active" || alert.status === "critical" || alert.status === "pending")
        .slice(0, 20)
        .map(alert => ({
          id: alert.alertId,
          type: alert.type === "critical-911" ? "911 Emergency" : 
                alert.type === "emergency" ? "Emergency Alert" :
                alert.type === "transcript" ? "Live Audio" : alert.type,
          location: alert.address || (alert.latitude && alert.longitude 
            ? `${parseFloat(alert.latitude).toFixed(4)}, ${parseFloat(alert.longitude).toFixed(4)}`
            : "Location pending"),
          address: alert.address,
          priority: (alert.type === "critical-911" ? "critical" : 
                    alert.status === "critical" ? "critical" :
                    alert.type === "emergency" ? "high" : "medium") as AlertPriority,
          timestamp: new Date(alert.createdAt).toLocaleTimeString("en-US", { hour12: false }),
          description: alert.message,
          zone: getZoneFromCoords(alert.latitude ?? undefined, alert.longitude ?? undefined),
        }));
    }
    
    return liveIncidents
      .filter(inc => inc.status !== "resolved")
      .map(inc => ({
        id: inc.alertId,
        type: inc.title,
        location: inc.address || inc.location,
        address: inc.address,
        priority: inc.priority as AlertPriority,
        timestamp: inc.timestamp,
        description: inc.type,
        zone: getZoneFromCoords(inc.latitude, inc.longitude),
      }));
  }, [operationsFeed, liveIncidents]);

  const activeDispatches: ActiveDispatch[] = useMemo(() => {
    // Always process live data, demo mode should not block dispatches
    
    if (operationsFeed?.alerts && operationsFeed.alerts.length > 0) {
      return operationsFeed.alerts
        .filter(alert => alert.status === "acknowledged" || alert.status === "assigned")
        .slice(0, 10)
        .map(alert => ({
          id: `DSP-${alert.id}`,
          alertId: alert.alertId,
          responderId: "R1",
          responderName: "Assigned Responder",
          location: alert.address || (alert.latitude && alert.longitude 
            ? `${parseFloat(alert.latitude).toFixed(4)}, ${parseFloat(alert.longitude).toFixed(4)}`
            : "Location pending"),
          address: alert.address,
          status: "en-route" as DispatchStatus,
          assignedAt: new Date(alert.createdAt).toLocaleTimeString("en-US", { hour12: false }),
        }));
    }
    
    return liveIncidents
      .filter(inc => inc.status === "acknowledged" || inc.status === "monitoring")
      .map(inc => ({
        id: `DSP-${inc.id}`,
        alertId: inc.alertId,
        responderId: "R1",
        responderName: "Assigned Responder",
        location: inc.address || inc.location,
        address: inc.address,
        status: inc.status === "acknowledged" ? "en-route" as DispatchStatus : "on-scene" as DispatchStatus,
        assignedAt: inc.timestamp,
      }));
  }, [operationsFeed, liveIncidents]);

  const unresolvedCases: UnresolvedCase[] = useMemo(() => {
    if (!isLiveMode) return [];
    return liveReports
      .filter(rep => rep.status === "pending" || rep.status === "reviewing")
      .map(rep => ({
        id: rep.reportId,
        type: rep.category || "Anonymous Report",
        location: rep.address || (rep.latitude && rep.longitude ? `${rep.latitude}, ${rep.longitude}` : "Unknown"),
        openedAt: rep.timestamp,
        lastUpdate: rep.timestamp,
        escalationLevel: rep.status === "pending" ? 1 : 2,
      }));
  }, [isLiveMode, liveReports]);

  const responders: Responder[] = useMemo(() => {
    if (!isLiveMode) return [];
    return liveResponders.map(resp => ({
      id: resp.responderId,
      name: resp.name,
      unit: "Field",
      status: resp.status as ResponderStatus,
      currentLocation: `${resp.latitude}, ${resp.longitude}`,
      lastCheckIn: new Date().toLocaleTimeString("en-US", { hour12: false }),
    }));
  }, [isLiveMode, liveResponders]);

  const mapMarkers: MapMarker[] = useMemo(() => {
    const markers: MapMarker[] = [];
    
    const latLngToXY = (lat: number, lng: number) => {
      const milwaukeeBounds = { minLat: 43.00, maxLat: 43.15, minLng: -88.05, maxLng: -87.85 };
      const x = ((lng - milwaukeeBounds.minLng) / (milwaukeeBounds.maxLng - milwaukeeBounds.minLng)) * 100;
      const y = ((milwaukeeBounds.maxLat - lat) / (milwaukeeBounds.maxLat - milwaukeeBounds.minLat)) * 100;
      return { x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(95, y)) };
    };
    
    if (isLiveMode) {
      liveResponders.forEach(resp => {
        const { x, y } = latLngToXY(parseFloat(resp.latitude), parseFloat(resp.longitude));
        markers.push({
          id: resp.responderId,
          type: "responder",
          x,
          y,
          lat: parseFloat(resp.latitude),
          lng: parseFloat(resp.longitude),
          label: resp.name,
          status: resp.status === "en_route" ? "active" : undefined,
        });
      });
      
      liveIncidents.filter(i => i.status === "active").forEach(inc => {
        if (inc.latitude && inc.longitude) {
          const { x, y } = latLngToXY(parseFloat(inc.latitude), parseFloat(inc.longitude));
          markers.push({
            id: inc.alertId,
            type: "incident",
            x,
            y,
            lat: parseFloat(inc.latitude),
            lng: parseFloat(inc.longitude),
            label: inc.title,
            priority: inc.priority as "critical" | "high" | "medium" | "low",
          });
        }
      });
    }
    
    // Add danger pings from operations feed as critical incidents
    if (operationsFeed?.dangerPings) {
      operationsFeed.dangerPings.forEach(ping => {
        const { x, y } = latLngToXY(parseFloat(ping.latitude), parseFloat(ping.longitude));
        markers.push({
          id: ping.pingId,
          type: "citizen",
          x,
          y,
          lat: parseFloat(ping.latitude),
          lng: parseFloat(ping.longitude),
          label: `DANGER: ${ping.citizenId}`,
          priority: "critical",
        });
      });
    }
    
    // Add responders from operations feed
    if (operationsFeed?.responders) {
      operationsFeed.responders.forEach(resp => {
        const { x, y } = latLngToXY(parseFloat(resp.latitude), parseFloat(resp.longitude));
        const exists = markers.some(m => m.id === resp.responderId);
        if (!exists) {
          markers.push({
            id: resp.responderId,
            type: "responder",
            x,
            y,
            lat: parseFloat(resp.latitude),
            lng: parseFloat(resp.longitude),
            label: resp.responderName,
          });
        }
      });
    }
    
    // Add tip locations
    if (operationsFeed?.tips) {
      operationsFeed.tips.forEach(tip => {
        if (tip.latitude && tip.longitude) {
          const { x, y } = latLngToXY(parseFloat(tip.latitude), parseFloat(tip.longitude));
          markers.push({
            id: tip.reportId,
            type: "safehouse",
            x,
            y,
            lat: parseFloat(tip.latitude),
            lng: parseFloat(tip.longitude),
            label: tip.category || "Citizen Tip",
            priority: "medium",
          });
        }
      });
    }
    
    return markers;
  }, [isLiveMode, liveResponders, liveIncidents, operationsFeed]);

  const currentIncident = demoEnabled && activeScenario 
    ? demoIncidents.find(i => i.status === "active" || i.status === "acknowledged" || i.status === "monitoring")
    : isLiveMode ? liveIncidents.find(i => i.status === "active" || i.status === "acknowledged") : null;

  const gpsActive = operationsFeed?.responders && operationsFeed.responders.length > 0;

  const dangerActive = demoEnabled && activeScenario 
    ? demoIncidents.some(i => (i.status === "active" || i.status === "acknowledged") && i.priority === "high")
    : isLiveMode ? liveIncidents.some(i => i.status === "active" && (i.priority === "critical" || i.priority === "high")) : false;

  const availableResponders = useMemo(() => {
    return responders.filter(r => r.status === "available");
  }, [responders]);

  const handleStatusChange = useCallback(async (alertId: string, newStatus: string) => {
    try {
      if (isLiveMode) {
        // The updateAlertStatus in LiveModeContext expects (alertId, status)
        await updateAlertStatus(alertId, newStatus as AlertStatus);
      } else {
        updateIncidentStatus(alertId, newStatus as AlertStatus);
      }
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  }, [isLiveMode, updateAlertStatus, updateIncidentStatus]);

  const handleDispatch = useCallback(async (alertId: string, responderId: string) => {
    try {
      if (isLiveMode) {
        // Dispatching involves creating a record and potentially updating status
        await apiRequest("POST", "/api/dispatch", { alertId, responderId });
        await updateAlertStatus(alertId, "acknowledged" as AlertStatus);
        queryClient.invalidateQueries({ queryKey: ["/api/operations/feed"] });
      } else {
        updateIncidentStatus(alertId, "acknowledged");
      }
    } catch (error) {
      console.error("Dispatch failed:", error);
    }
  }, [isLiveMode, updateAlertStatus, updateIncidentStatus, queryClient]);

  return (
    <div className="h-screen flex flex-col bg-background" data-testid="dispatcher-board">
      <DangerBanner
        isActive={dangerActive}
        incidentId="INC-2847"
        incidentTitle="Urgent Safety Response - 445 Main Street"
        startTime={dangerStartTime}
      />
      <TopBar boardType="dispatcher" />
      
      {/* GPS Active indicator integrated into the top section to clear map view */}
      <div className="w-full bg-background border-b border-mrsg-cyan/20 flex flex-col items-center justify-center py-2 relative z-[2001]">
        {gpsActive && (
          <div className="flex flex-col items-center animate-in fade-in slide-in-from-top-1 duration-500">
            <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-mrsg-cyan/10 border border-mrsg-cyan/30 shadow-lg shadow-mrsg-cyan/5">
              <Radio className="h-4 w-4 text-mrsg-cyan animate-pulse" />
              <span className="text-[12px] font-black text-mrsg-cyan uppercase tracking-[0.2em]">GPS System Active</span>
            </div>
            <p className="text-[10px] text-muted-foreground font-black tracking-widest mt-1.5 uppercase opacity-80">
              Support System Only — In Emergency Call 911
            </p>
          </div>
        )}
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 flex p-4 gap-4 min-h-0">
          <div className="flex-1 flex flex-col gap-4 min-h-0">
            <div className="grid grid-cols-2 gap-4 flex-1">
              <IncomingAlertsPanel
                alerts={incomingAlerts}
                selectedId={selectedAlertId}
                onSelect={setSelectedAlertId}
                onDispatch={(alertId) => {
                  if (selectedResponderId) {
                    handleDispatch(alertId, selectedResponderId);
                  }
                }}
                hasSelectedResponder={!!selectedResponderId}
                isLoading={isLoading}
              />
              <ActiveDispatchPanel dispatches={activeDispatches} isLoading={isLoading} />
            </div>

            <div className="grid grid-cols-2 gap-4 flex-1">
              <UnresolvedPanel cases={unresolvedCases} isLoading={isLoading} />
              <ResponderRosterPanel
                responders={responders}
                selectedId={selectedResponderId}
                onSelect={setSelectedResponderId}
                isLoading={isLoading}
              />
            </div>
          </div>

          <div className="w-[400px] h-full shrink-0 rounded-lg border border-mrsg-cyan/10 bg-card/40 p-4">
            <UniversalMap
              markers={mapMarkers}
              mode="dispatcher"
              highlightedIds={selectedAlertId ? [selectedAlertId] : []}
              showLegend={true}
              showControls={true}
              showStats={true}
            />
          </div>
        </div>

          <aside className="w-80 border-l border-mrsg-cyan/10 bg-card/20 p-4 flex flex-col gap-4 overflow-y-auto">
            {currentIncident && (
              <IncidentCard
                id={currentIncident.id}
                title={currentIncident.title}
                location={currentIncident.location}
                timestamp={currentIncident.timestamp}
                assignedResponder="Mr. Coley"
                isPinned={currentIncident.status === "active"}
                status={currentIncident.status}
                acknowledgedBy={"acknowledgedBy" in currentIncident ? currentIncident.acknowledgedBy : undefined}
                acknowledgedAt={"acknowledgedAt" in currentIncident ? currentIncident.acknowledgedAt : undefined}
                userRole="dispatcher"
                onStatusChange={(newStatus) => handleStatusChange(currentIncident.id, newStatus)}
                canTransition={(newStatus) => canTransitionTo(currentIncident.status, newStatus, "dispatcher")}
                sourceType={"sourceType" in currentIncident ? currentIncident.sourceType : "911_call"}
                zone={"zone" in currentIncident ? currentIncident.zone : "Zone 1"}
                mediaUrls={(currentIncident as any).mediaUrls}
                mediaTypes={(currentIncident as any).mediaTypes}
              />
            )}
          {!currentIncident && !dangerActive && isLiveMode && (
            <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed border-mrsg-cyan/30 rounded-lg">
              <Inbox className="h-8 w-8 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No active incidents</p>
              <p className="text-xs text-muted-foreground mt-1">System is ready and monitoring</p>
            </div>
          )}
          
          <QuickDispatchPanel
            selectedAlert={incomingAlerts.find(a => a.id === selectedAlertId)}
            selectedResponder={responders.find(r => r.id === selectedResponderId)}
            availableResponders={availableResponders}
            onDispatch={handleDispatch}
            onSelectResponder={setSelectedResponderId}
          />

          {/* Real-Time Operations Feed */}
          <Card className="flex-1 min-h-0 flex flex-col" data-testid="panel-operations-feed">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-danger animate-pulse" />
                  <span>Live Operations Feed</span>
                </div>
                <Badge variant="outline" className="text-xs">
                  {operationsFeed?.summary?.activeDangerPings || 0} Active
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 pt-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                <TabsList className="grid w-full grid-cols-3 mb-2">
                  <TabsTrigger value="danger" className="text-xs" data-testid="tab-danger-pings">
                    <Target className="h-3 w-3 mr-1" />
                    Danger ({operationsFeed?.dangerPings?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="responders" className="text-xs" data-testid="tab-responders">
                    <Navigation className="h-3 w-3 mr-1" />
                    GPS ({operationsFeed?.responders?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="tips" className="text-xs" data-testid="tab-tips">
                    <Bell className="h-3 w-3 mr-1" />
                    Tips ({operationsFeed?.tips?.length || 0})
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="danger" className="flex-1 min-h-0 mt-0">
                  <ScrollArea className="h-[180px]">
                    {operationsFeed?.dangerPings && operationsFeed.dangerPings.length > 0 ? (
                      <div className="space-y-2">
                        {operationsFeed.dangerPings.map(ping => (
                          <div 
                            key={ping.pingId}
                            className="p-2 rounded-md bg-danger/10 border border-danger/30 animate-pulse"
                            data-testid={`danger-ping-${ping.pingId}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Target className="h-4 w-4 text-danger" />
                                <span className="text-xs font-semibold text-danger">ACTIVE PING</span>
                              </div>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="h-6 text-xs"
                                onClick={() => deactivatePingMutation.mutate({ 
                                  pingId: ping.pingId, 
                                  responderId: "RESP-DISPATCHER" 
                                })}
                                disabled={deactivatePingMutation.isPending}
                                data-testid={`btn-deactivate-${ping.pingId}`}
                              >
                                <Power className="h-3 w-3 mr-1" />
                                Deactivate
                              </Button>
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {ping.latitude}, {ping.longitude}
                              </div>
                              <div className="flex items-center gap-1 mt-0.5">
                                <Clock className="h-3 w-3" />
                                Since: {new Date(ping.createdAt).toLocaleTimeString()}
                              </div>
                              {ping.message && (
                                <div className="mt-1 text-foreground">{ping.message}</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <Eye className="h-6 w-6 mb-2" />
                        <p className="text-xs">No active danger pings</p>
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
                
                <TabsContent value="responders" className="flex-1 min-h-0 mt-0">
                  <ScrollArea className="h-[180px]">
                    {operationsFeed?.responders && operationsFeed.responders.length > 0 ? (
                      <div className="space-y-2">
                        {operationsFeed.responders.map(resp => (
                          <div 
                            key={resp.responderId}
                            className="p-2 rounded-md bg-stable/10 border border-stable/30"
                            data-testid={`responder-gps-${resp.responderId}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-stable" />
                                <span className="text-xs font-semibold">{resp.responderName}</span>
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {resp.status}
                              </Badge>
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground flex items-center gap-1">
                              <Navigation className="h-3 w-3" />
                              {resp.latitude}, {resp.longitude}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <Navigation className="h-6 w-6 mb-2" />
                        <p className="text-xs">No responders online</p>
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
                
                <TabsContent value="tips" className="flex-1 min-h-0 mt-0">
                  <ScrollArea className="h-[180px]">
                    {operationsFeed?.tips && operationsFeed.tips.length > 0 ? (
                      <div className="space-y-2">
                        {operationsFeed.tips.map(tip => (
                          <div 
                            key={tip.reportId}
                            className="p-2 rounded-md bg-mrsg-cyan/10 border border-mrsg-cyan/30"
                            data-testid={`citizen-tip-${tip.reportId}`}
                          >
                            <div className="flex items-center gap-2">
                              <MessageSquare className="h-4 w-4 text-mrsg-cyan" />
                              <span className="text-xs font-semibold">{tip.category || "Anonymous Tip"}</span>
                              {tip.mediaUrls && tip.mediaUrls.length > 0 && (
                                <Badge variant="outline" className="text-[10px] gap-1 h-5">
                                  <Camera className="h-3 w-3" />
                                  {tip.mediaUrls.length}
                                </Badge>
                              )}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {tip.message}
                            </div>
                            {tip.mediaUrls && tip.mediaUrls.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {tip.mediaUrls.slice(0, 4).map((url, idx) => {
                                  const isVideo = tip.mediaTypes?.[idx]?.startsWith('video/');
                                  return (
                                    <div 
                                      key={idx} 
                                      className="h-10 w-10 rounded border border-border/50 overflow-hidden bg-muted flex items-center justify-center cursor-pointer hover-elevate"
                                      onClick={() => window.open(url, '_blank')}
                                      data-testid={`media-thumb-${tip.reportId}-${idx}`}
                                    >
                                      {isVideo ? (
                                        <Video className="h-4 w-4 text-muted-foreground" />
                                      ) : (
                                        <img src={url} alt={`Evidence ${idx + 1}`} className="h-full w-full object-cover" />
                                      )}
                                    </div>
                                  );
                                })}
                                {tip.mediaUrls.length > 4 && (
                                  <div className="h-10 w-10 rounded border border-border/50 bg-muted flex items-center justify-center text-xs text-muted-foreground">
                                    +{tip.mediaUrls.length - 4}
                                  </div>
                                )}
                              </div>
                            )}
                            {tip.latitude && tip.longitude && (
                              <div className="mt-1 text-xs text-muted-foreground flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {tip.latitude}, {tip.longitude}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <MessageSquare className="h-6 w-6 mb-2" />
                        <p className="text-xs">No pending tips</p>
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function IncomingAlertsPanel({
  alerts,
  selectedId,
  onSelect,
  onDispatch,
  hasSelectedResponder,
  isLoading = false,
}: {
  alerts: IncomingAlert[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onDispatch: (alertId: string) => void;
  hasSelectedResponder: boolean;
  isLoading?: boolean;
}) {
  const sortedAlerts = [...alerts].sort((a, b) => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return (
    <div className="flex flex-col rounded-lg border border-mrsg-cyan/10 bg-card/40" data-testid="panel-incoming-alerts">
      <div className="flex items-center justify-between gap-4 p-4 border-b border-mrsg-cyan/10">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-escalating" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-escalating uppercase tracking-wide">
              Incoming Alerts
            </span>
            <span className="text-xs text-muted-foreground">Priority Queue</span>
          </div>
        </div>
        <Badge variant="secondary" className="font-mono text-xs">
          {alerts.length} pending
        </Badge>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {alerts.length === 0 && !isLoading && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle className="h-8 w-8 text-stable/50 mb-2" />
              <p className="text-sm text-muted-foreground">No incoming alerts</p>
              <p className="text-xs text-muted-foreground">System is monitoring</p>
            </div>
          )}
          {sortedAlerts.map((alert) => {
            const config = priorityConfig[alert.priority];
            const isSelected = selectedId === alert.id;
            return (
              <div
                key={alert.id}
                className={cn(
                  "p-3 rounded-md border cursor-pointer transition-all",
                  config.bgColor,
                  isSelected && "ring-2 ring-mrsg-cyan"
                )}
                onClick={() => onSelect(alert.id)}
                data-testid={`alert-${alert.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn("text-[10px] font-mono", config.color)}>
                      {config.label}
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">{alert.id}</span>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">{alert.timestamp}</span>
                </div>
                <div className="text-sm font-medium text-foreground mb-1">{alert.type}</div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <MapPin className="h-3 w-3" />
                  <span>{alert.location}</span>
                </div>
                {alert.zone && (
                  <div className="mb-2">
                    <Badge variant="outline" className="text-[9px] font-mono text-mrsg-cyan border-mrsg-cyan/30">
                      {alert.zone}
                    </Badge>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground truncate max-w-[60%]">{alert.description}</span>
                  {hasSelectedResponder && isSelected && (
                    <Button 
                      size="sm" 
                      className="h-6 px-2 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDispatch(alert.id);
                      }}
                      data-testid={`button-dispatch-${alert.id}`}
                    >
                      <Send className="h-3 w-3 mr-1" />
                      Dispatch
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

function ActiveDispatchPanel({ dispatches, isLoading = false }: { dispatches: ActiveDispatch[]; isLoading?: boolean }) {
  return (
    <div className="flex flex-col rounded-lg border border-mrsg-cyan/10 bg-card/40" data-testid="panel-active-dispatch">
      <div className="flex items-center justify-between gap-4 p-4 border-b border-mrsg-cyan/10">
        <div className="flex items-center gap-3">
          <Radio className="h-5 w-5 text-mrsg-cyan" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-mrsg-cyan uppercase tracking-wide">
              Active Dispatch
            </span>
            <span className="text-xs text-muted-foreground">In-Progress Assignments</span>
          </div>
        </div>
        <Badge variant="secondary" className="font-mono text-xs bg-mrsg-cyan/20 text-mrsg-cyan border-mrsg-cyan/30">
          {dispatches.length} active
        </Badge>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {dispatches.length === 0 && !isLoading && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Radio className="h-8 w-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">No active dispatches</p>
              <p className="text-xs text-muted-foreground">Ready to assign</p>
            </div>
          )}
          {dispatches.map((dispatch) => {
            const config = statusConfig[dispatch.status];
            return (
              <div
                key={dispatch.id}
                className="p-3 rounded-md border border-mrsg-cyan/20 bg-mrsg-cyan/5"
                data-testid={`dispatch-${dispatch.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-mrsg-cyan" />
                    <span className="text-sm font-medium text-foreground">{dispatch.responderName}</span>
                  </div>
                  <Badge variant="outline" className={cn("text-[10px] font-mono", config.color)}>
                    {config.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                  <MapPin className="h-3 w-3" />
                  <span>{dispatch.location}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Assigned: {dispatch.assignedAt}
                  </span>
                  {dispatch.eta && (
                    <div className="flex items-center gap-1 text-mrsg-cyan">
                      <Clock className="h-3 w-3" />
                      <span className="font-mono">ETA {dispatch.eta}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-mrsg-cyan/10">
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs flex-1">
                    <MessageSquare className="h-3 w-3 mr-1" />
                    Message
                  </Button>
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs flex-1">
                    <Phone className="h-3 w-3 mr-1" />
                    Call
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

function UnresolvedPanel({ cases, isLoading = false }: { cases: UnresolvedCase[]; isLoading?: boolean }) {
  return (
    <div className="flex flex-col rounded-lg border border-mrsg-cyan/10 bg-card/40" data-testid="panel-unresolved">
      <div className="flex items-center justify-between gap-4 p-4 border-b border-mrsg-cyan/10">
        <div className="flex items-center gap-3">
          <XCircle className="h-5 w-5 text-danger" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-danger uppercase tracking-wide">
              Unresolved Cases
            </span>
            <span className="text-xs text-muted-foreground">Requires Follow-up</span>
          </div>
        </div>
        <Badge variant="secondary" className="font-mono text-xs bg-danger/20 text-danger border-danger/30">
          {cases.length} open
        </Badge>
      </div>

      <ScrollArea className="flex-1">
        {cases.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle className="h-8 w-8 text-stable/50 mb-2" />
            <p className="text-sm text-muted-foreground">No unresolved cases</p>
            <p className="text-xs text-muted-foreground">All cases resolved</p>
          </div>
        )}
        <div className="p-3 space-y-2">
          {cases.map((caseItem) => {
            const escalationColor = caseItem.escalationLevel >= 3 ? "text-danger" : 
                                   caseItem.escalationLevel >= 2 ? "text-escalating" : "text-mrsg-cyan";
            return (
              <div
                key={caseItem.id}
                className="p-3 rounded-md border border-danger/20 bg-danger/5"
                data-testid={`case-${caseItem.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground">{caseItem.id}</span>
                    <span className="text-sm font-medium text-foreground">{caseItem.type}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: caseItem.escalationLevel }).map((_, i) => (
                      <AlertCircle key={i} className={cn("h-3 w-3", escalationColor)} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                  <MapPin className="h-3 w-3" />
                  <span>{caseItem.location}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Last update: {caseItem.lastUpdate}</span>
                  {caseItem.assignedTo && (
                    <span className="text-mrsg-cyan">{caseItem.assignedTo}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-danger/10">
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs flex-1">
                    <Zap className="h-3 w-3 mr-1" />
                    Escalate
                  </Button>
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs flex-1">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Resolve
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

function ResponderRosterPanel({
  responders,
  selectedId,
  onSelect,
  isLoading = false,
}: {
  responders: Responder[];
  selectedId?: string;
  onSelect: (id: string) => void;
  isLoading?: boolean;
}) {
  const available = responders.filter(r => r.status === "available").length;
  const busy = responders.filter(r => r.status === "busy" || r.status === "en-route").length;

  return (
    <div className="flex flex-col rounded-lg border border-mrsg-cyan/10 bg-card/40" data-testid="panel-responder-roster">
      <div className="flex items-center justify-between gap-4 p-4 border-b border-mrsg-cyan/10">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-stable" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-stable uppercase tracking-wide">
              Responder Roster
            </span>
            <span className="text-xs text-muted-foreground">Unit Status Overview</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-xs bg-stable/20 text-stable border-stable/30">
            {available} ready
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs bg-escalating/20 text-escalating border-escalating/30">
            {busy} busy
          </Badge>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {responders.length === 0 && !isLoading && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Shield className="h-8 w-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">No responders connected</p>
              <p className="text-xs text-muted-foreground">Waiting for responders to check in</p>
            </div>
          )}
          {responders.map((responder) => {
            const config = responderStatusConfig[responder.status] || defaultStatusConfig;
            const isSelected = selectedId === responder.id;
            const isAvailable = responder.status === "available";
            return (
              <div
                key={responder.id}
                className={cn(
                  "p-3 rounded-md border transition-all",
                  config.bgColor,
                  "border-border/50",
                  isAvailable && "cursor-pointer",
                  isSelected && "ring-2 ring-mrsg-cyan"
                )}
                onClick={() => isAvailable && onSelect(responder.id)}
                data-testid={`responder-${responder.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <div className={cn("h-2 w-2 rounded-full", config.bgColor.replace("/20", ""))} />
                    <span className="text-sm font-medium text-foreground">{responder.name}</span>
                  </div>
                  <Badge variant="outline" className={cn("text-[10px] font-mono capitalize", config.color)}>
                    {responder.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{responder.unit}</span>
                  <span className="font-mono">{responder.lastCheckIn}</span>
                </div>
                {responder.currentLocation && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                    <MapPin className="h-3 w-3" />
                    <span>{responder.currentLocation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}

function QuickDispatchPanel({
  selectedAlert,
  selectedResponder,
  availableResponders,
  onDispatch,
  onSelectResponder
}: {
  selectedAlert?: IncomingAlert;
  selectedResponder?: Responder;
  availableResponders: Responder[];
  onDispatch: (alertId: string, responderId: string) => void;
  onSelectResponder: (id: string) => void;
}) {
  const isReady = !!selectedAlert && !!selectedResponder;

  return (
    <Card className="border-mrsg-cyan/20 bg-card/40 shadow-lg shadow-mrsg-cyan/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Zap className="h-4 w-4 text-mrsg-cyan" />
          Quick Dispatch
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="text-[10px] uppercase text-muted-foreground">Selected Alert</Label>
          <div className={cn(
            "p-2 rounded border text-xs min-h-[40px] flex items-center justify-between",
            selectedAlert ? "border-mrsg-cyan/30 bg-mrsg-cyan/5" : "border-dashed border-muted bg-muted/10"
          )}>
            {selectedAlert ? (
              <>
                <div className="flex flex-col">
                  <span className="font-medium text-mrsg-cyan truncate w-32">{selectedAlert.type}</span>
                  <span className="text-[10px] text-muted-foreground">{selectedAlert.location}</span>
                </div>
                <Badge variant="outline" className="text-[10px] scale-90">{selectedAlert.priority}</Badge>
              </>
            ) : (
              <span className="text-muted-foreground italic">Click an alert to select</span>
            )}
          </div>
        </div>

        <div className="flex justify-center">
          <ArrowRight className={cn("h-4 w-4", isReady ? "text-mrsg-cyan animate-pulse" : "text-muted-foreground/30")} />
        </div>

        <div className="space-y-2">
          <Label className="text-[10px] uppercase text-muted-foreground">Assign Responder</Label>
          {selectedResponder ? (
            <div className="p-2 rounded border border-stable/30 bg-stable/5 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-3 w-3 text-stable" />
                <span className="font-medium truncate w-32">{selectedResponder.name}</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-4 w-4" 
                onClick={() => onSelectResponder("")}
              >
                <XCircle className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Select available unit:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {availableResponders.length > 0 ? (
                  availableResponders.slice(0, 4).map((r) => (
                    <Badge
                      key={r.id}
                      variant="outline"
                      className="text-[10px] cursor-pointer text-stable border-stable/30 hover:bg-stable/10"
                      onClick={() => onSelectResponder(r.id)}
                    >
                      {r.name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-[10px] text-muted-foreground italic">No units available</span>
                )}
              </div>
            </div>
          )}
        </div>

        <Button 
          className="w-full h-9 gap-2 shadow-lg shadow-mrsg-cyan/10"
          disabled={!isReady}
          variant={isReady ? "default" : "secondary"}
          onClick={() => selectedAlert && selectedResponder && onDispatch(selectedAlert.id, selectedResponder.id)}
          data-testid="button-confirm-dispatch"
        >
          <Send className="h-4 w-4" />
          Confirm Dispatch
        </Button>
      </CardContent>
    </Card>
  );
}
