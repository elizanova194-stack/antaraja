import { divIcon } from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';

const courierIcon = divIcon({
  className: 'courier-map-icon',
  html: '<div style="width:44px;height:44px;display:grid;place-items:center;border:3px solid white;border-radius:50%;background:#0369a1;box-shadow:0 3px 12px #17283b55"><svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M6 17h3l3-6h5l2 3h-4l-2-3m-1 0 2-4h4l3 4m-9 6h5m-6-8 2-2h3"/></svg></div>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});
const destinationIcon = divIcon({
  className: 'destination-map-icon',
  html: '<div style="width:30px;height:30px;display:grid;place-items:center;border:3px solid white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#0f172a;box-shadow:0 2px 8px #17283b55"><span style="width:8px;height:8px;border-radius:50%;background:white"></span></div>',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

function isPosition(value) {
  return Array.isArray(value)
    && value.length >= 2
    && Number.isFinite(value[0])
    && Number.isFinite(value[1])
    && Math.abs(value[0]) <= 90
    && Math.abs(value[1]) <= 180;
}

function normalizeCoordinates(route) {
  if (!route) return [];
  try {
    let geometry = typeof route === 'string' ? JSON.parse(route) : route;
    if (geometry?.type === 'Feature') geometry = geometry.geometry;
    if (geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates)) return [];
    return geometry.coordinates
      .filter((coordinate) => Array.isArray(coordinate)
        && coordinate[0] !== null && coordinate[0] !== undefined && coordinate[0] !== ''
        && coordinate[1] !== null && coordinate[1] !== undefined && coordinate[1] !== ''
        && Number.isFinite(Number(coordinate[0]))
        && Number.isFinite(Number(coordinate[1]))
        && Math.abs(Number(coordinate[0])) <= 180
        && Math.abs(Number(coordinate[1])) <= 90)
      .map(([longitude, latitude]) => [Number(latitude), Number(longitude)]);
  } catch {
    return [];
  }
}

function positionAlongRoute(positions, progress) {
  if (!positions.length) return null;
  if (positions.length === 1 || progress <= 0) return positions[0];
  if (progress >= 1) return positions[positions.length - 1];

  const segmentLengths = [];
  let totalLength = 0;
  for (let index = 1; index < positions.length; index += 1) {
    const previous = positions[index - 1];
    const current = positions[index];
    const longitudeScale = Math.cos(((previous[0] + current[0]) / 2) * Math.PI / 180);
    const length = Math.hypot(current[0] - previous[0], (current[1] - previous[1]) * longitudeScale);
    segmentLengths.push(length);
    totalLength += length;
  }
  if (!totalLength) return positions[0];

  let remaining = totalLength * progress;
  for (let index = 0; index < segmentLengths.length; index += 1) {
    const length = segmentLengths[index];
    if (remaining <= length) {
      const ratio = length ? remaining / length : 0;
      return [
        positions[index][0] + (positions[index + 1][0] - positions[index][0]) * ratio,
        positions[index][1] + (positions[index + 1][1] - positions[index][1]) * ratio,
      ];
    }
    remaining -= length;
  }
  return positions[positions.length - 1];
}

function FitRoute({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) map.fitBounds(positions, { padding: [30, 30] });
  }, [map, positions]);
  return null;
}

function MapClickPicker({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}

function DestinationMarker({ position, label, onChange }) {
  const eventHandlers = useMemo(() => ({
    dragend(event) {
      const { lat, lng } = event.target.getLatLng();
      onChange({ latitude: lat, longitude: lng });
    },
  }), [onChange]);

  return (
    <Marker position={position} icon={destinationIcon} draggable={Boolean(onChange)} eventHandlers={eventHandlers}>
      <Popup>{onChange ? `${label} · geser pin atau ketuk peta untuk mengubah` : label}</Popup>
    </Marker>
  );
}

function MovingCourier({ positions, progress }) {
  const initialPosition = positionAlongRoute(positions, progress);
  const [position, setPosition] = useState(initialPosition);
  const positionRef = useRef(initialPosition);

  useEffect(() => {
    const target = positionAlongRoute(positions, progress);
    if (!target) return undefined;
    const from = positionRef.current || target;
    const startedAt = performance.now();
    const duration = 850;
    let frameId;

    function animate(timestamp) {
      const amount = Math.min((timestamp - startedAt) / duration, 1);
      const eased = 1 - ((1 - amount) ** 3);
      const next = [
        from[0] + (target[0] - from[0]) * eased,
        from[1] + (target[1] - from[1]) * eased,
      ];
      positionRef.current = next;
      setPosition(next);
      if (amount < 1) frameId = requestAnimationFrame(animate);
    }

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [positions, progress]);

  if (!position) return null;
  return (
    <Marker position={position} icon={courierIcon} zIndexOffset={1000}>
      <Popup>Posisi kurir AntarAja</Popup>
    </Marker>
  );
}

export default function MapPreview({
  route,
  store,
  dorm,
  destinationLabel = 'Titik kos tujuan',
  onDestinationChange,
  showCourier = false,
  courierProgress = 0,
  className = '',
}) {
  const routePositions = useMemo(() => normalizeCoordinates(route), [route]);
  const storePosition = useMemo(() => {
    const latitude = Number(store?.latitude);
    const longitude = Number(store?.longitude);
    return store && Number.isFinite(latitude) && Number.isFinite(longitude)
      && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? [latitude, longitude]
      : null;
  }, [store]);
  const dormPosition = useMemo(() => {
    const latitude = Number(dorm?.latitude);
    const longitude = Number(dorm?.longitude);
    return dorm && Number.isFinite(latitude) && Number.isFinite(longitude)
      && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? [latitude, longitude]
      : null;
  }, [dorm]);
  const pathPositions = useMemo(() => {
    if (routePositions.length > 1) return routePositions;
    return storePosition && dormPosition ? [storePosition, dormPosition] : routePositions;
  }, [dormPosition, routePositions, storePosition]);
  const positions = useMemo(
    () => [...pathPositions, storePosition, dormPosition].filter(isPosition),
    [dormPosition, pathPositions, storePosition],
  );
  const center = positions[0] || [-2.006, 106.13];

  return (
    <div className={`overflow-hidden rounded-xl border border-slate-200 ${className}`}>
      <MapContainer center={center} zoom={14} scrollWheelZoom={false} className="h-full min-h-[230px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {onDestinationChange && <MapClickPicker onSelect={onDestinationChange} />}
        <FitRoute positions={positions} />
        {pathPositions.length > 1 && <Polyline positions={pathPositions} pathOptions={{ color: '#0284c7', weight: 5, opacity: 0.9 }} />}
        {storePosition && (
          <CircleMarker center={storePosition} radius={8} pathOptions={{ color: '#c2410c', fillColor: '#f97316', fillOpacity: 1 }}>
            <Popup>Titik toko</Popup>
          </CircleMarker>
        )}
        {dormPosition && (
          <DestinationMarker position={dormPosition} label={destinationLabel} onChange={onDestinationChange} />
        )}
        {showCourier && pathPositions.length > 0 && (
          <MovingCourier positions={pathPositions} progress={Math.min(1, Math.max(0, courierProgress))} />
        )}
      </MapContainer>
    </div>
  );
}
