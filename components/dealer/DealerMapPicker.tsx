'use client';

import { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, X } from 'lucide-react';
import {
  buildGoogleMapsPinUrl,
  extractCoordsFromMapUrl,
} from '@/lib/dealer-utils';

const PUNE_DEFAULT_CENTER = { lat: 18.5204, lng: 73.8567 };

interface DealerMapPickerProps {
  apiKey: string;
  value: string;
  onChange: (nextMapUrl: string) => void;
  inputId: string;
  required?: boolean;
}

export function DealerMapPicker({
  apiKey,
  value,
  onChange,
  inputId,
  required = true,
}: DealerMapPickerProps) {
  const resolvedApiKey =
    apiKey ||
    (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY as string | undefined) ||
    '';

  const existingCoords = extractCoordsFromMapUrl(value);
  const [mapOpen, setMapOpen] = useState(false);
  const [pinPosition, setPinPosition] = useState<{ lat: number; lng: number }>(
    existingCoords ?? PUNE_DEFAULT_CENTER
  );
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(
    existingCoords ?? PUNE_DEFAULT_CENTER
  );
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  function handleToggleMap() {
    if (!mapOpen) {
      const parsed = extractCoordsFromMapUrl(value);
      if (parsed) {
        setPinPosition(parsed);
        setMapCenter(parsed);
      }
      setGeoError(null);
    }
    setMapOpen((open) => !open);
  }

  function applyCoordinates(lat: number, lng: number) {
    const next = { lat, lng };
    setPinPosition(next);
    onChange(buildGoogleMapsPinUrl(lat, lng));
  }

  function handleMapClick(event: MapMouseEvent) {
    const latLng = event.detail.latLng;
    if (!latLng) return;
    applyCoordinates(latLng.lat, latLng.lng);
  }

  function handleMarkerDragEnd(event: {
    latLng?: { lat: () => number; lng: () => number } | null;
  }) {
    const latLng = event.latLng;
    if (!latLng) return;
    applyCoordinates(latLng.lat(), latLng.lng());
  }

  function handleUseMyLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Location access is not supported on this browser.');
      return;
    }

    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setMapCenter({ lat, lng });
        applyCoordinates(lat, lng);
        setLocating(false);
      },
      () => {
        setGeoError(
          'Could not get your current location. Click on the map to place the pin.'
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-900"
        >
          Google Maps location{' '}
          {required ? <span className="text-red-600">*</span> : null}
        </label>
        <button
          type="button"
          data-testid="toggle-map-picker-btn"
          onClick={handleToggleMap}
          className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-4 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-sm"
        >
          {mapOpen ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide map</span>
            </>
          ) : (
            <>
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Choose on map</span>
            </>
          )}
        </button>
      </div>

      <input
        id={inputId}
        name="mapUrl"
        type="url"
        required={required}
        placeholder="https://maps.app.goo.gl/... or pick on map"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
      />

      {mapOpen && (
        <div
          data-testid="dealer-map-picker-panel"
          className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
        >
          <div className="px-3.5 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">
              Click anywhere on the map or drag the pin
            </span>
            <button
              type="button"
              disabled={locating}
              onClick={handleUseMyLocation}
              className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locating ? 'Locating…' : 'Use my location'}</span>
            </button>
          </div>

          {resolvedApiKey ? (
            <div className="h-[300px] w-full relative">
              <APIProvider
                apiKey={resolvedApiKey}
                libraries={['marker']}
                language="en"
                region="IN"
              >
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultZoom={13}
                  defaultCenter={mapCenter}
                  center={mapCenter}
                  onCenterChanged={(ev) => {
                    const c = ev.detail.center;
                    if (c) setMapCenter(c);
                  }}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  mapTypeControl={false}
                  onClick={handleMapClick}
                  internalUsageAttributionIds={[
                    'gmp_mcp_codeassist_v1_aistudio',
                  ]}
                  style={{ width: '100%', height: '100%' }}
                >
                  <AdvancedMarker
                    position={pinPosition}
                    draggable
                    onDragEnd={handleMarkerDragEnd}
                    title="Dealership location"
                  >
                    <Pin
                      background="#0F172A"
                      borderColor="#FFFFFF"
                      glyphColor="#FFFFFF"
                    />
                  </AdvancedMarker>
                </GoogleMap>
              </APIProvider>
            </div>
          ) : (
            <div className="p-4 text-xs text-slate-600 bg-white space-y-2">
              <p>
                Interactive map preview needs a Google Maps API key configured
                in the environment. You can still use your current GPS location
                below or paste any Google Maps link above.
              </p>
            </div>
          )}

          {geoError && (
            <p className="px-3.5 py-2 text-xs text-red-700 bg-red-50 border-t border-red-200">
              {geoError}
            </p>
          )}

          <div className="px-3.5 py-2.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-600 tabular-nums">
              Pin: {pinPosition.lat.toFixed(5)}, {pinPosition.lng.toFixed(5)}
            </span>
            <button
              type="button"
              data-testid="confirm-map-pin-btn"
              onClick={() => {
                applyCoordinates(pinPosition.lat, pinPosition.lng);
                setMapOpen(false);
              }}
              className="min-h-[34px] px-3 rounded-lg bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              Confirm pin location
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
