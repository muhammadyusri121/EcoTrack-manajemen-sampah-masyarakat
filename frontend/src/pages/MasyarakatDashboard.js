import React, { useState, useEffect } from 'react';
import { MapPin, Plus, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import { api } from '../utils/auth';

const MasyarakatDashboard = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    latitude: '',
    longitude: '',
    category: 'Umum',
    photo_url: ''
  });

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await api.get('/reports');
      setReports(response.data);
    } catch (error) {
      toast.error('Gagal memuat laporan');
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setFormData(prev => ({
            ...prev,
            latitude: lat.toFixed(6),
            longitude: lng.toFixed(6)
          }));
          toast.success('Lokasi berhasil diambil');
        },
        (error) => {
          toast.error('Gagal mengambil lokasi. Pastikan GPS aktif.');
        }
      );
    } else {
      toast.error('Browser tidak mendukung geolocation');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.latitude || !formData.longitude) {
      toast.error('Pilih lokasi pada peta atau gunakan GPS');
      return;
    }

    setLoading(true);
    try {
      await api.post('/reports', {
        ...formData,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude)
      });
      toast.success('Laporan berhasil dibuat!');
      setDialogOpen(false);
      setFormData({
        description: '',
        latitude: '',
        longitude: '',
        category: 'Umum',
        photo_url: ''
      });
      fetchReports();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal membuat laporan');
    } finally {
      setLoading(false);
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
      case 'pending': return 'Menunggu';
      case 'assigned': return 'Ditugaskan';
      case 'in_progress': return 'Sedang Diproses';
      case 'completed': return 'Selesai';
      default: return status;
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'in_progress': return <Clock className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-heading font-semibold text-text-primary" data-testid="dashboard-title">
              Dashboard Masyarakat
            </h1>
            <p className="text-text-secondary mt-1">Kelola laporan sampah Anda</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                className="bg-primary hover:bg-primary/90 text-white rounded-full h-12 px-6 shadow-lg shadow-emerald-900/20"
                data-testid="create-report-button"
              >
                <Plus className="w-5 h-5 mr-2" />
                Buat Laporan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl font-heading">Buat Laporan Sampah</DialogTitle>
                <DialogDescription>
                  Laporkan sampah di sekitar Anda dengan mengisi form di bawah ini
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Lokasi (otomatis)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={getCurrentLocation}
                    className="w-full"
                    data-testid="get-location-button"
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    Ambil koordinat otomatis
                  </Button>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      readOnly
                      placeholder="Latitude"
                      value={formData.latitude}
                      className="bg-stone-50"
                    />
                    <Input
                      readOnly
                      placeholder="Longitude"
                      value={formData.longitude}
                      className="bg-stone-50"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea
                    id="description"
                    data-testid="description-input"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Jelaskan kondisi sampah..."
                    rows={4}
                    className="bg-stone-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Kategori</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger
                      className="bg-stone-50 text-text-primary [&>span]:bg-emerald-50 [&>span]:px-2 [&>span]:py-1 [&>span]:rounded-md"
                      data-testid="category-select"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white text-text-primary shadow-lg border border-stone-200">
                      <SelectItem value="Umum">Umum</SelectItem>
                      <SelectItem value="Organik">Organik</SelectItem>
                      <SelectItem value="Anorganik">Anorganik</SelectItem>
                      <SelectItem value="B3">B3 (Bahan Berbahaya)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="photo_url">URL Foto (Opsional)</Label>
                  <Input
                    id="photo_url"
                    data-testid="photo-url-input"
                    value={formData.photo_url}
                    onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                    placeholder="https://..."
                    className="bg-stone-50"
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="submit-report-button"
                  className="w-full bg-primary hover:bg-primary/90 text-white h-12 rounded-full"
                  disabled={loading}
                >
                  {loading ? 'Mengirim...' : 'Kirim Laporan'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card className="border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-secondary">Total Laporan</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-heading font-semibold text-text-primary" data-testid="total-reports">
                {reports.length}
              </p>
            </CardContent>
          </Card>
          <Card className="border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-secondary">Menunggu</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-heading font-semibold text-accent" data-testid="pending-reports">
                {reports.filter(r => r.status === 'pending').length}
              </p>
            </CardContent>
          </Card>
          <Card className="border-stone-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-secondary">Selesai</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-heading font-semibold text-status-success" data-testid="completed-reports">
                {reports.filter(r => r.status === 'completed').length}
              </p>
            </CardContent>
          </Card>
        </div>
        <Card className="border-stone-200">
          <CardHeader>
            <CardTitle className="font-heading">Riwayat Laporan</CardTitle>
            <CardDescription>Daftar semua laporan yang Anda buat</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="text-center py-12" data-testid="no-reports">
                  <AlertCircle className="w-12 h-12 text-text-muted mx-auto mb-4" />
                  <p className="text-text-secondary">Belum ada laporan</p>
                  <p className="text-sm text-text-muted mt-1">Buat laporan pertama Anda untuk memulai</p>
                </div>
              ) : (
                reports.map((report) => (
                  <div
                    key={report.id}
                    data-testid={`report-card-${report.id}`}
                    className="bg-white border border-stone-200 rounded-xl p-4 hover:border-emerald-200 transition-all"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-text-primary">{report.category}</h3>
                        <p className="text-sm text-text-muted mt-1">
                          {new Date(report.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                        {getStatusIcon(report.status)}
                        {getStatusLabel(report.status)}
                      </div>
                    </div>
                    <p className="text-sm text-text-secondary mb-2">{report.description}</p>
                    <div className="flex items-center gap-2 text-sm text-text-muted">
                      <MapPin className="w-4 h-4" />
                      <span>{report.address}</span>
                    </div>
                    {report.assigned_officer_name && (
                      <div className="mt-3 pt-3 border-t border-stone-100">
                        <p className="text-xs text-text-muted">
                          Petugas: <span className="font-medium text-text-secondary">{report.assigned_officer_name}</span>
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MasyarakatDashboard;