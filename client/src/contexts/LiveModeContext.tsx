import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { EmergencyAlert, ResponderLocation, AnonymousReport } from "@shared/schema";

export type SystemMode = "live" | "demo";

export type AlertPriority = "critical" | "high" | "medium" | "low";
export type AlertStatus = "active" | "acknowledged" | "monitoring" | "resolved";

export interface LiveIncident {
  id: string;
  alertId: string;
  title: string;
  location: string;
  address?: string;
  status: AlertStatus;
  priority: AlertPriority;
  timestamp: string;
  type: string;
  source: string;
  latitude?: string;
  longitude?: string;
}

export interface LiveResponder {
  id: string;
  responderId: string;
  name: string;
  latitude: string;
  longitude: string;
  status: "available" | "en_route" | "on_scene" | "busy";
  isOnDuty: boolean;
}

export interface LiveReport {
  id: string;
  reportId: string;
  message: string;
  category?: string;
  latitude?: string;
  longitude?: string;
  address?: string;
  status: string;
  timestamp: string;
}

interface LiveModeState {
  mode: SystemMode;
  isConnected: boolean;
  lastSync: Date | null;
  incidents: LiveIncident[];
  responders: LiveResponder[];
  reports: LiveReport[];
  isLoading: boolean;
}

interface LiveModeContextType extends LiveModeState {
  setMode: (mode: SystemMode) => void;
  refreshData: () => void;
  createEmergencyAlert: (data: { type: string; message: string; source: string; latitude?: string; longitude?: string }) => Promise<void>;
  createAnonymousReport: (data: { message: string; category?: string; latitude?: string; longitude?: string }) => Promise<void>;
  updateAlertStatus: (alertId: string, status: AlertStatus) => Promise<void>;
  updateReportStatus: (reportId: string, status: string) => Promise<void>;
  updateResponderLocation: (data: { responderId: string; responderName: string; latitude: string; longitude: string; status: string }) => Promise<void>;
  getEmergencyAlerts: () => LiveIncident[];
  getAnonymousReports: () => LiveReport[];
  getResponders: () => LiveResponder[];
}

const LiveModeContext = createContext<LiveModeContextType | null>(null);

function transformAlert(alert: EmergencyAlert): LiveIncident {
  const priority = alert.type === "emergency" ? "critical" : 
                   alert.type === "urgent" ? "high" : 
                   alert.type === "warning" ? "medium" : "low";
  return {
    id: String(alert.id),
    alertId: alert.alertId,
    title: alert.type.charAt(0).toUpperCase() + alert.type.slice(1) + " Alert",
    location: alert.address || (alert.latitude && alert.longitude ? `${alert.latitude}, ${alert.longitude}` : "Unknown"),
    address: alert.address ?? undefined,
    status: alert.status as AlertStatus,
    priority,
    timestamp: new Date(alert.createdAt).toLocaleTimeString("en-US", { hour12: false }),
    type: alert.type,
    source: alert.source,
    latitude: alert.latitude ?? undefined,
    longitude: alert.longitude ?? undefined,
  };
}

function transformResponder(loc: ResponderLocation): LiveResponder {
  return {
    id: String(loc.id),
    responderId: loc.responderId,
    name: loc.responderName,
    latitude: loc.latitude,
    longitude: loc.longitude,
    status: loc.status as "available" | "en_route" | "on_scene" | "busy",
    isOnDuty: Boolean(loc.isOnDuty),
  };
}

function transformReport(report: AnonymousReport): LiveReport {
  return {
    id: String(report.id),
    reportId: report.reportId,
    message: report.message,
    category: report.category ?? undefined,
    latitude: report.latitude ?? undefined,
    longitude: report.longitude ?? undefined,
    address: report.address ?? undefined,
    status: report.status,
    timestamp: new Date(report.createdAt).toLocaleTimeString("en-US", { hour12: false }),
  };
}

function generateAlertId(): string {
  return `ALT-${Date.now().toString(36).toUpperCase()}`;
}

function generateReportId(): string {
  return `RPT-${Date.now().toString(36).toUpperCase()}`;
}

export function LiveModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<SystemMode>("live");
  const [isConnected, setIsConnected] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const { data: alertsData, isLoading: alertsLoading, refetch: refetchAlerts } = useQuery<EmergencyAlert[]>({
    queryKey: ["/api/alerts"],
    enabled: mode === "live",
    refetchInterval: 5000,
  });

  const { data: respondersResponse, isLoading: respondersLoading, refetch: refetchResponders } = useQuery<{ locations: ResponderLocation[]; count: number }>({
    queryKey: ["/api/responders/locations"],
    enabled: mode === "live",
    refetchInterval: 3000,
  });
  
  const respondersData = respondersResponse?.locations ?? [];

  const { data: reportsData, isLoading: reportsLoading, refetch: refetchReports } = useQuery<AnonymousReport[]>({
    queryKey: ["/api/reports"],
    enabled: mode === "live",
    refetchInterval: 5000,
  });

  const createAlertMutation = useMutation({
    mutationFn: async (data: { type: string; message: string; source: string; latitude?: string; longitude?: string }) => {
      const alertId = generateAlertId();
      return apiRequest("POST", "/api/alerts", { ...data, alertId, status: "active" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
    },
  });

  const createReportMutation = useMutation({
    mutationFn: async (data: { message: string; category?: string; latitude?: string; longitude?: string }) => {
      const reportId = generateReportId();
      return apiRequest("POST", "/api/reports", { ...data, reportId, status: "pending" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
    },
  });

  const updateAlertMutation = useMutation({
    mutationFn: async ({ alertId, status }: { alertId: string; status: string }) => {
      return apiRequest("PATCH", `/api/alerts/${alertId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
    },
  });

  const updateReportMutation = useMutation({
    mutationFn: async ({ reportId, status }: { reportId: string; status: string }) => {
      return apiRequest("PATCH", `/api/reports/${reportId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
    },
  });

  const updateResponderMutation = useMutation({
    mutationFn: async (data: { responderId: string; responderName: string; latitude: string; longitude: string; status: string }) => {
      return apiRequest("POST", "/api/responders/location", { ...data, isOnDuty: 1 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/responders/locations"] });
    },
  });

  const incidents = (alertsData ?? []).map(transformAlert);
  const responders = (respondersData ?? []).map(transformResponder);
  const reports = (reportsData ?? []).map(transformReport);
  const isLoading = alertsLoading || respondersLoading || reportsLoading;

  useEffect(() => {
    if (!isLoading && mode === "live") {
      setLastSync(new Date());
      setIsConnected(true);
    }
  }, [alertsData, respondersData, reportsData, isLoading, mode]);

  const refreshData = useCallback(() => {
    if (mode === "live") {
      refetchAlerts();
      refetchResponders();
      refetchReports();
    }
  }, [mode, refetchAlerts, refetchResponders, refetchReports]);

  const createEmergencyAlert = useCallback(async (data: { type: string; message: string; source: string; latitude?: string; longitude?: string }) => {
    await createAlertMutation.mutateAsync(data);
  }, [createAlertMutation]);

  const createAnonymousReport = useCallback(async (data: { message: string; category?: string; latitude?: string; longitude?: string }) => {
    await createReportMutation.mutateAsync(data);
  }, [createReportMutation]);

  const updateAlertStatus = useCallback(async (alertId: string, status: AlertStatus) => {
    await updateAlertMutation.mutateAsync({ alertId, status });
  }, [updateAlertMutation]);

  const updateReportStatus = useCallback(async (reportId: string, status: string) => {
    await updateReportMutation.mutateAsync({ reportId, status });
  }, [updateReportMutation]);

  const updateResponderLocation = useCallback(async (data: { responderId: string; responderName: string; latitude: string; longitude: string; status: string }) => {
    await updateResponderMutation.mutateAsync(data);
  }, [updateResponderMutation]);

  const getEmergencyAlerts = useCallback(() => incidents, [incidents]);
  const getAnonymousReports = useCallback(() => reports, [reports]);
  const getResponders = useCallback(() => responders, [responders]);

  return (
    <LiveModeContext.Provider
      value={{
        mode,
        isConnected,
        lastSync,
        incidents,
        responders,
        reports,
        isLoading,
        setMode,
        refreshData,
        createEmergencyAlert,
        createAnonymousReport,
        updateAlertStatus,
        updateReportStatus,
        updateResponderLocation,
        getEmergencyAlerts,
        getAnonymousReports,
        getResponders,
      }}
    >
      {children}
    </LiveModeContext.Provider>
  );
}

export function useLiveMode() {
  const context = useContext(LiveModeContext);
  if (!context) {
    throw new Error("useLiveMode must be used within LiveModeProvider");
  }
  return context;
}
