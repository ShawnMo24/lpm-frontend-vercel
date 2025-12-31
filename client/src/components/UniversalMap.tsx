import { useState, useEffect, useRef } from "react";
import type * as L from "leaflet";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Shield,
  User,
  RefreshCw,
  Navigation,
  Home,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  Target,
} from "lucide-react";

declare global {
  interface Window {
    L: typeof L;
  }
}

export type CallStatus = "incoming" | "active" | "unresolved";
export type PrivacyStatus = "anonymous" | "opted-in" | "verified";
export type MarkerType = "responder" | "citizen" | "safehouse" | "incident" | "self";
export type MapMode = "operations" | "dispatcher" | "responder" | "citizen" | "console";

export interface MapMarker {
  id: string;
  type: MarkerType;
  x: number;
  y: number;
  lat?: number;
  lng?: number;
  label: string;
  status?: CallStatus;
  privacy?: PrivacyStatus;
  priority?: "critical" | "high" | "medium" | "low";
  isOpen?: boolean;
  services?: string[];
}

interface UniversalMapProps {
  markers: MapMarker[];
  mode: MapMode;
  highlightedIds?: string[];
  dangerFocusId?: string;
  selectedId?: string;
  selfPosition?: { x: number; y: number };
  className?: string;
  showHeader?: boolean;
  showLegend?: boolean;
  showControls?: boolean;
  showStats?: boolean;
  compactMode?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
  onMarkerClick?: (marker: MapMarker) => void;
  onRefresh?: () => void;
}

const MILWAUKEE_CENTER: [number, number] = [43.0389, -87.9065];

const markerColors: Record<MarkerType, string> = {
  responder: "#06b6d4",
  citizen: "#ef4444",
  safehouse: "#22c55e",
  incident: "#ef4444",
  self: "#8b5cf6",
};

export function UniversalMap({
  markers,
  mode,
  highlightedIds = [],
  dangerFocusId,
  selectedId,
  selfPosition,
  className,
  showHeader = true,
  showLegend = false,
  showControls = true,
  showStats = true,
  compactMode = false,
  autoRefresh = true,
  refreshInterval = 5000,
  onMarkerClick,
  onRefresh,
}: UniversalMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (!mapRef.current || leafletMapRef.current) return;

    const L = window.L;
    if (!L) {
      console.error("Leaflet not loaded");
      return;
    }

    const map = L.map(mapRef.current, {
      center: MILWAUKEE_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    leafletMapRef.current = map;
    markersLayerRef.current = L.layerGroup().addTo(map);
    setMapReady(true);

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !markersLayerRef.current || !window.L) return;

    const L = window.L;
    markersLayerRef.current.clearLayers();

    markers.forEach((marker) => {
      // Use exact coordinates if available, otherwise fallback to local grid calculation
      let lat: number, lng: number;
      
      if (marker.lat !== undefined && marker.lng !== undefined) {
        lat = marker.lat;
        lng = marker.lng;
      } else {
        // Fallback grid calculation relative to center
        lat = MILWAUKEE_CENTER[0] + (marker.y - 50) * 0.005; // Increased scale for better distribution
        lng = MILWAUKEE_CENTER[1] + (marker.x - 50) * 0.005;
      }
      
      const color = markerColors[marker.type];

      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const leafletMarker = L.marker([lat, lng], { icon }).addTo(markersLayerRef.current!);
      leafletMarker.bindPopup(`<b>${marker.label}</b><br/>Type: ${marker.type}`);

      if (onMarkerClick) {
        leafletMarker.on("click", () => onMarkerClick(marker));
      }
    });

    if (selfPosition) {
      const selfLat = MILWAUKEE_CENTER[0] + (selfPosition.y - 50) * 0.001;
      const selfLng = MILWAUKEE_CENTER[1] + (selfPosition.x - 50) * 0.001;
      const selfIcon = L.divIcon({
        className: "self-marker",
        html: `<div style="background-color: #8b5cf6; width: 32px; height: 32px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4); animation: pulse 2s infinite;"></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker([selfLat, selfLng], { icon: selfIcon })
        .addTo(markersLayerRef.current)
        .bindPopup("Your Location");
    }
  }, [markers, selfPosition, mapReady, onMarkerClick]);

  useEffect(() => {
    if (!autoRefresh || !onRefresh) return;
    const interval = setInterval(() => {
      setIsRefreshing(true);
      onRefresh();
      setLastRefresh(new Date());
      setTimeout(() => setIsRefreshing(false), 500);
    }, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, onRefresh]);

  const handleRefresh = () => {
    if (onRefresh) {
      setIsRefreshing(true);
      onRefresh();
      setLastRefresh(new Date());
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleZoomIn = () => leafletMapRef.current?.zoomIn();
  const handleZoomOut = () => leafletMapRef.current?.zoomOut();
  const handleRecenter = () => leafletMapRef.current?.setView(MILWAUKEE_CENTER, 13);

  const responderCount = markers.filter((m) => m.type === "responder").length;
  const citizenCount = markers.filter((m) => m.type === "citizen").length;
  const incidentCount = markers.filter((m) => m.type === "incident").length;
  const safehouseCount = markers.filter((m) => m.type === "safehouse").length;

  return (
    <div className={cn("flex flex-col bg-card rounded-lg overflow-hidden border z-[10]", className)}>
      {showHeader && !compactMode && (
        <div className="flex items-center justify-between gap-2 p-2 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-mrsg-cyan" />
            <span className="text-sm font-medium">Milwaukee Zone Intelligence</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              Updated {lastRefresh.toLocaleTimeString()}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRefresh}
              disabled={isRefreshing}
              data-testid="button-map-refresh"
            >
              <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
            </Button>
          </div>
        </div>
      )}

      {showStats && !compactMode && (
        <div className="flex items-center gap-2 p-2 border-b bg-muted/20 flex-wrap">
          <Badge variant="outline" className="gap-1">
            <Shield className="h-3 w-3" />
            {responderCount} Responders
          </Badge>
          <Badge variant="outline" className="gap-1">
            <User className="h-3 w-3" />
            {citizenCount} Citizens
          </Badge>
          <Badge variant="outline" className="gap-1">
            <AlertTriangle className="h-3 w-3" />
            {incidentCount} Incidents
          </Badge>
          <Badge variant="outline" className="gap-1">
            <Home className="h-3 w-3" />
            {safehouseCount} Safe Houses
          </Badge>
        </div>
      )}

      <div className="relative flex-1" style={{ minHeight: "400px" }}>
        <div ref={mapRef} className="absolute inset-0 z-0" data-testid="leaflet-map" />

        {showControls && (
          <div className="absolute top-2 right-2 flex flex-col gap-1 z-[1000]">
            <Button
              variant="secondary"
              size="icon"
              onClick={handleZoomIn}
              className="bg-background/90 backdrop-blur-sm shadow-lg"
              data-testid="button-zoom-in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={handleZoomOut}
              className="bg-background/90 backdrop-blur-sm shadow-lg"
              data-testid="button-zoom-out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={handleRecenter}
              className="bg-background/90 backdrop-blur-sm shadow-lg"
              data-testid="button-recenter"
            >
              <Target className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {showLegend && !compactMode && (
        <div className="flex items-center gap-4 p-2 border-t bg-muted/20 flex-wrap">
          <div className="flex items-center gap-1 cursor-pointer hover:opacity-80" onClick={() => handleRecenter()} title="Click to recenter map">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.responder }} />
            <span className="text-xs">Responder</span>
          </div>
          <div className="flex items-center gap-1 cursor-pointer hover:opacity-80" onClick={() => handleRecenter()} title="Click to recenter map">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.citizen }} />
            <span className="text-xs">Citizen Alert</span>
          </div>
          <div className="flex items-center gap-1 cursor-pointer hover:opacity-80" onClick={() => handleRecenter()} title="Click to recenter map">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.safehouse }} />
            <span className="text-xs">Safe House</span>
          </div>
          <div className="flex items-center gap-1 cursor-pointer hover:opacity-80" onClick={() => handleRecenter()} title="Click to recenter map">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.incident }} />
            <span className="text-xs">Incident</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function CitizenMobileMap({
  selfPosition,
  nearestSafehouse,
  className,
}: {
  selfPosition?: { lat: number; lng: number };
  nearestSafehouse?: { lat: number; lng: number; name: string; distance: string };
  className?: string;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || leafletMapRef.current) return;

    const L = window.L;
    if (!L) return;

    const center = selfPosition
      ? [selfPosition.lat, selfPosition.lng] as [number, number]
      : MILWAUKEE_CENTER;

    const map = L.map(mapRef.current, {
      center,
      zoom: 15,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "OSM",
      maxZoom: 19,
    }).addTo(map);

    if (selfPosition) {
      const selfIcon = L.divIcon({
        className: "self-marker",
        html: `<div style="background-color: #8b5cf6; width: 28px; height: 28px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      L.marker([selfPosition.lat, selfPosition.lng], { icon: selfIcon })
        .addTo(map)
        .bindPopup("You are here");
    }

    if (nearestSafehouse) {
      const safeIcon = L.divIcon({
        className: "safe-marker",
        html: `<div style="background-color: #22c55e; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([nearestSafehouse.lat, nearestSafehouse.lng], { icon: safeIcon })
        .addTo(map)
        .bindPopup(`<b>${nearestSafehouse.name}</b><br/>${nearestSafehouse.distance} away`);
    }

    leafletMapRef.current = map;

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [selfPosition, nearestSafehouse]);

  return (
    <div className={cn("relative rounded-lg overflow-hidden border bg-muted", className)} style={{ minHeight: "200px" }}>
      <div ref={mapRef} className="absolute inset-0" data-testid="citizen-map" />
      {nearestSafehouse && (
        <div className="absolute bottom-2 left-2 right-2 bg-background/90 backdrop-blur-sm rounded-lg p-2 shadow-lg z-[1000]">
          <div className="flex items-center gap-2">
            <Home className="h-4 w-4 text-green-500" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{nearestSafehouse.name}</p>
              <p className="text-xs text-muted-foreground">{nearestSafehouse.distance} away</p>
            </div>
            <Button size="sm" variant="default" data-testid="button-navigate-safehouse">
              <Navigation className="h-3 w-3 mr-1" />
              Go
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SimpleMap({ className }: { className?: string }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || leafletMapRef.current) return;

    const L = window.L;
    if (!L) return;

    const map = L.map(mapRef.current, {
      center: MILWAUKEE_CENTER,
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "OSM",
      maxZoom: 19,
    }).addTo(map);

    leafletMapRef.current = map;

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  return (
    <div className={cn("relative rounded-lg overflow-hidden border bg-muted", className)} style={{ minHeight: "300px" }}>
      <div ref={mapRef} className="absolute inset-0" data-testid="simple-map" />
    </div>
  );
}

export function MapLegendPanel() {
  return (
    <div className="bg-card border rounded-lg p-3 space-y-2">
      <h4 className="text-sm font-medium">Map Legend</h4>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.responder }} />
          <span>Responder</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.citizen }} />
          <span>Citizen</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.safehouse }} />
          <span>Safe House</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.incident }} />
          <span>Incident</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: markerColors.self }} />
          <span>Your Location</span>
        </div>
      </div>
    </div>
  );
}
