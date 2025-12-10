import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, MapPin, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import MapComponent from '../components/MapComponent';
import { api, getUser } from '../utils/auth';

const PetugasDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [officerLocation, setOfficerLocation] = useState(null);
  const user = getUser();

  useEffect(() => {
    fetchTasks();
    getCurrentLocation();
    const locationInterval = setInterval(getCurrentLocation, 30000);
    return () => clearInterval(locationInterval);
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await api.get('/reports');
      setTasks(response.data);
      if (response.data.length > 0 && !selectedTask) {
        setSelectedTask(response.data[0]);
      }
    } catch (error) {
      toast.error('Gagal memuat tugas');
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setOfficerLocation(location);
          try {
            await api.post('/officers/location', location);
          } catch (error) {
            console.error('Failed to update location');
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
        }
      );
    }
  };

  const updateTaskStatus = async (taskId, status) => {
    try {
      await api.put(`/reports/${taskId}/status`, { status });
      toast.success('Status berhasil diperbarui');
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal memperbarui status');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'assigned': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'assigned': return 'Ditugaskan';
      case 'in_progress': return 'Sedang Diproses';
      case 'completed': return 'Selesai';
      default: return status;
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(2);
  };

  const openInMaps = (lat, lng) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-heading font-semibold text-text-primary" data-testid="petugas-dashboard-title">
            Dashboard Petugas
          </h1>
          <p className="text-text-secondary mt-1">Kelola tugas pengambilan sampah</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card className="border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-secondary">Total Tugas</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-heading font-semibold text-text-primary" data-testid="total-tasks">
                {tasks.length}
              </p>
            </CardContent>
          </Card>
          <Card className="border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-secondary">Sedang Diproses</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-heading font-semibold text-blue-600" data-testid="in-progress-tasks">
                {tasks.filter(t => t.status === 'in_progress').length}
              </p>
            </CardContent>
          </Card>
          <Card className="border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-secondary">Selesai</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-heading font-semibold text-status-success" data-testid="completed-tasks">
                {tasks.filter(t => t.status === 'completed').length}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-stone-200">
            <CardHeader>
              <CardTitle className="font-heading">Peta Tugas & Rute</CardTitle>
              <CardDescription>Lihat lokasi tugas dan posisi Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <MapComponent
                center={
                  selectedTask 
                    ? [selectedTask.latitude, selectedTask.longitude]
                    : officerLocation 
                    ? [officerLocation.latitude, officerLocation.longitude]
                    : [-6.2088, 106.8456]
                }
                zoom={14}
                markers={tasks.map(task => ({
                  latitude: task.latitude,
                  longitude: task.longitude,
                  title: `${task.category}`,
                  description: task.description,
                  address: task.address,
                  status: task.status
                }))}
                height="500px"
                showOfficerLocation={true}
                officerLocation={officerLocation}
              />
            </CardContent>
          </Card>

          <Card className="border-stone-200">
            <CardHeader>
              <CardTitle className="font-heading">Daftar Tugas</CardTitle>
              <CardDescription>Kelola status tugas Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {tasks.length === 0 ? (
                  <div className="text-center py-12" data-testid="no-tasks">
                    <Clock className="w-12 h-12 text-text-muted mx-auto mb-4" />
                    <p className="text-text-secondary">Belum ada tugas</p>
                  </div>
                ) : (
                  tasks.map((task) => (
                    <div
                      key={task.id}
                      data-testid={`task-card-${task.id}`}
                      className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                        selectedTask?.id === task.id 
                          ? 'border-primary shadow-md' 
                          : 'border-stone-200 hover:border-emerald-200'
                      }`}
                      onClick={() => setSelectedTask(task)}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h3 className="font-semibold text-text-primary">{task.category}</h3>
                          <p className="text-xs text-text-muted mt-1">Pelapor: {task.user_name}</p>
                        </div>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                          {getStatusLabel(task.status)}
                        </div>
                      </div>
                      <p className="text-sm text-text-secondary mb-3">{task.description}</p>
                      <div className="flex items-center gap-2 text-sm text-text-muted mb-3">
                        <MapPin className="w-4 h-4" />
                        <span className="flex-1">{task.address}</span>
                      </div>
                      {officerLocation && (
                        <div className="text-xs text-text-muted mb-3">
                          Jarak: {calculateDistance(
                            officerLocation.latitude,
                            officerLocation.longitude,
                            task.latitude,
                            task.longitude
                          )} km
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Select
                          value={task.status}
                          onValueChange={(value) => updateTaskStatus(task.id, value)}
                        >
                          <SelectTrigger 
                            className="h-9 text-xs flex-1"
                            data-testid={`status-select-${task.id}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="assigned">Ditugaskan</SelectItem>
                            <SelectItem value="in_progress">Sedang Diproses</SelectItem>
                            <SelectItem value="completed">Selesai</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9"
                          onClick={(e) => {
                            e.stopPropagation();
                            openInMaps(task.latitude, task.longitude);
                          }}
                          data-testid={`navigate-button-${task.id}`}
                        >
                          <Navigation className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {selectedTask && (
          <Card className="border-stone-200">
            <CardHeader>
              <CardTitle className="font-heading">Detail Tugas Terpilih</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-text-muted mb-1">Kategori</p>
                    <p className="font-semibold text-text-primary">{selectedTask.category}</p>
                  </div>
                  <div>
                    <p className="text-sm text-text-muted mb-1">Deskripsi</p>
                    <p className="text-text-secondary">{selectedTask.description}</p>
                  </div>
                  <div>
                    <p className="text-sm text-text-muted mb-1">Alamat</p>
                    <p className="text-text-secondary">{selectedTask.address}</p>
                  </div>
                  <div>
                    <p className="text-sm text-text-muted mb-1">Pelapor</p>
                    <p className="text-text-secondary">{selectedTask.user_name}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-text-muted mb-1">Koordinat</p>
                    <p className="text-text-secondary font-mono text-sm">
                      {selectedTask.latitude.toFixed(6)}, {selectedTask.longitude.toFixed(6)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-text-muted mb-1">Status</p>
                    <div className={`inline-flex px-3 py-1.5 rounded-full text-sm font-medium ${getStatusColor(selectedTask.status)}`}>
                      {getStatusLabel(selectedTask.status)}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-text-muted mb-1">Waktu Laporan</p>
                    <p className="text-text-secondary">
                      {new Date(selectedTask.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-white rounded-full"
                    onClick={() => openInMaps(selectedTask.latitude, selectedTask.longitude)}
                    data-testid="navigate-to-location-button"
                  >
                    <Navigation className="w-4 h-4 mr-2" />
                    Navigasi ke Lokasi
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default PetugasDashboard;