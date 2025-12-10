import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const wasteIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const officerIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const assignedIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const RecenterMap = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const MapComponent = ({ 
  center = [-6.2088, 106.8456], 
  zoom = 13, 
  markers = [], 
  onMapClick,
  height = '400px',
  showOfficerLocation = false,
  officerLocation = null,
  minZoom = 5,
  maxZoom = 18
}) => {
  return (
    <div style={{ height, width: '100%' }} className="rounded-2xl overflow-hidden border border-stone-200 shadow-inner relative z-0">
      <MapContainer
        center={center}
        zoom={zoom}
        minZoom={minZoom}
        maxZoom={maxZoom}
        maxBounds={[[-85, -180], [85, 180]]}
        maxBoundsViscosity={0.8}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        onClick={onMapClick}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((marker, idx) => (
          <Marker
            key={idx}
            position={[marker.latitude, marker.longitude]}
            icon={marker.status === 'completed' ? assignedIcon : wasteIcon}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm mb-1">{marker.title || 'Laporan Sampah'}</h3>
                <p className="text-xs text-text-secondary mb-1">{marker.description}</p>
                <p className="text-xs text-text-muted">{marker.address}</p>
                {marker.status && (
                  <div className="mt-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      marker.status === 'completed' ? 'bg-green-100 text-green-800' :
                      marker.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      marker.status === 'assigned' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {marker.status === 'pending' ? 'Menunggu' :
                       marker.status === 'assigned' ? 'Ditugaskan' :
                       marker.status === 'in_progress' ? 'Sedang Diproses' :
                       'Selesai'}
                    </span>
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
        {showOfficerLocation && officerLocation && (
          <Marker
            position={[officerLocation.latitude, officerLocation.longitude]}
            icon={officerIcon}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm">Lokasi Petugas</h3>
                <p className="text-xs text-text-secondary">Posisi saat ini</p>
              </div>
            </Popup>
          </Marker>
        )}
        <RecenterMap center={center} />
      </MapContainer>
    </div>
  );
};

export default MapComponent;