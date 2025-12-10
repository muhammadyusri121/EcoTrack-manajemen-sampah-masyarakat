import React, { useState, useEffect } from 'react';
import { Users, FileText, Clock, CheckCircle, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import Navbar from '../components/Navbar';
import MapComponent from '../components/MapComponent';
import { api } from '../utils/auth';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    total_reports: 0,
    pending_reports: 0,
    assigned_reports: 0,
    in_progress_reports: 0,
    completed_reports: 0,
    total_officers: 0,
    active_officers: 0,
  });
  const [reports, setReports] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [view, setView] = useState('overview');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, reportsRes, officersRes, usersRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/reports/all'),
        api.get('/officers'),
        api.get('/users?role=masyarakat'),
      ]);
      setStats(statsRes.data);
      setReports(reportsRes.data);
      setOfficers(officersRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    }
  };

  const assignOfficer = async (reportId, officerId) => {
    setLoading(true);
    try {
      await api.put(`/reports/${reportId}/assign`, { officer_id: officerId });
      toast.success('Petugas berhasil ditugaskan');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menugaskan petugas');
    } finally {
      setLoading(false);
    }
  };

  const promoteUser = async (userId) => {
    setLoading(true);
    try {
      await api.put(`/users/${userId}/role`, { role: 'petugas' });
      toast.success('Berhasil mengubah peran menjadi petugas');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal mengubah peran');
    } finally {
      setLoading(false);
    }
  };

  const demoteUser = async (userId) => {
    setLoading(true);
    try {
      await api.put(`/users/${userId}/role`, { role: 'masyarakat' });
      toast.success('Berhasil mengubah peran menjadi masyarakat');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal mengubah peran');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'assigned':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Menunggu';
      case 'assigned':
        return 'Ditugaskan';
      case 'in_progress':
        return 'Sedang Diproses';
      case 'completed':
        return 'Selesai';
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-heading font-semibold text-text-primary" data-testid="admin-dashboard-title">
              Dashboard Admin
            </h1>
            <p className="text-text-secondary mt-1">Kelola sistem dan monitor aktivitas</p>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant={view === 'overview' ? 'default' : 'outline'} onClick={() => setView('overview')} className="gap-2">
              <TrendingUp className="w-4 h-4" /> Overview
            </Button>
            <Button variant={view === 'users' ? 'default' : 'outline'} onClick={() => setView('users')} className="gap-2">
              <Users className="w-4 h-4" /> Kelola Pengguna
            </Button>
            <Button variant={view === 'reports' ? 'default' : 'outline'} onClick={() => setView('reports')} className="gap-2">
              <FileText className="w-4 h-4" /> Laporan
            </Button>
          </div>
        </div>

        {view === 'overview' && (
          <>
            <div className="grid md:grid-cols-4 gap-4">
              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-text-secondary">Total Laporan</CardTitle>
                    <FileText className="w-4 h-4 text-text-muted" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-text-primary" data-testid="total-reports-stat">
                    {stats.total_reports}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-text-secondary">Menunggu</CardTitle>
                    <Clock className="w-4 h-4 text-accent" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-accent" data-testid="pending-reports-stat">
                    {stats.pending_reports}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-text-secondary">Sedang Diproses</CardTitle>
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-blue-600" data-testid="in-progress-reports-stat">
                    {stats.in_progress_reports}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <div className="flex itemscenter justify-between">
                    <CardTitle className="text-sm font-medium text-text-secondary">Selesai</CardTitle>
                    <CheckCircle className="w-4 h-4 text-status-success" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-status-success" data-testid="completed-reports-stat">
                    {stats.completed_reports}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-text-secondary">Total Petugas</CardTitle>
                    <Users className="w-4 h-4 text-text-muted" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-text-primary" data-testid="total-officers-stat">
                    {stats.total_officers}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Petugas Aktif</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-primary" data-testid="active-officers-stat">
                    {stats.active_officers}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-stone-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-secondary">Tingkat Penyelesaian</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-heading font-semibold text-status-success" data-testid="completion-rate">
                    {stats.total_reports > 0
                      ? Math.round((stats.completed_reports / stats.total_reports) * 100)
                      : 0}%
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-stone-200">
              <CardHeader>
                <CardTitle className="font-heading">Peta Semua Laporan</CardTitle>
                <CardDescription>Visualisasi lokasi semua laporan sampah</CardDescription>
              </CardHeader>
              <CardContent>
                <MapComponent
                  center={reports.length > 0 ? [reports[0].latitude, reports[0].longitude] : [-6.2088, 106.8456]}
                  zoom={12}
                  markers={reports.map((report) => ({
                    latitude: report.latitude,
                    longitude: report.longitude,
                    title: `${report.category} - ${report.user_name}`,
                    description: report.description,
                    address: report.address,
                    status: report.status,
                  }))}
                  height="450px"
                />
              </CardContent>
            </Card>
          </>
        )}

        {view === 'users' && (
          <Card className="border-stone-200">
            <CardHeader>
              <CardTitle className="font-heading">Kelola Pengguna</CardTitle>
              <CardDescription>Ubah peran masyarakat menjadi petugas</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[320px] overflow-y-auto">
                {users.length === 0 ? (
                  <p className="text-text-secondary text-sm">Belum ada pengguna masyarakat</p>
                ) : (
                  users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between border rounded-lg px-3 py-2">
                      <div>
                        <p className="font-medium">{u.name}</p>
                        <p className="text-sm text-text-secondary">{u.email}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={loading}
                          onClick={() => promoteUser(u.id)}
                          className="bg-primary text-white"
                        >
                          Jadikan Petugas
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={loading}
                          onClick={() => demoteUser(u.id)}
                          className="border-red-500 text-red-600 hover:bg-red-50"
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {view === 'reports' && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-stone-200">
              <CardHeader>
                <CardTitle className="font-heading">Daftar Laporan</CardTitle>
                <CardDescription>Kelola dan tugaskan laporan ke petugas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {reports.length === 0 ? (
                    <div className="text-center py-12" data-testid="no-reports-admin">
                      <FileText className="w-12 h-12 text-text-muted mx-auto mb-4" />
                      <p className="text-text-secondary">Belum ada laporan</p>
                    </div>
                  ) : (
                    reports.map((report) => (
                      <div
                        key={report.id}
                        data-testid={`admin-report-card-${report.id}`}
                        className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                          selectedReport?.id === report.id
                            ? 'border-primary shadow-md'
                            : 'border-stone-200 hover:border-emerald-200'
                        }`}
                        onClick={() => setSelectedReport(report)}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-text-primary">{report.category}</h3>
                            <p className="text-xs text-text-muted mt-1">Pelapor: {report.user_name}</p>
                          </div>
                          <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                            {getStatusLabel(report.status)}
                          </div>
                        </div>
                        <p className="text-sm text-text-secondary mb-3">{report.description}</p>
                        <p className="text-xs text-text-muted mb-3">{report.address}</p>

                        {report.status === 'pending' && (
                          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                            <Select onValueChange={(value) => assignOfficer(report.id, value)} disabled={loading}>
                              <SelectTrigger
                                className="h-9 text-xs flex-1"
                                data-testid={`assign-officer-select-${report.id}`}
                              >
                                <SelectValue placeholder="Tugaskan Petugas" />
                              </SelectTrigger>
                              <SelectContent>
                                {officers.map((officer) => (
                                  <SelectItem key={officer.id} value={officer.id}>
                                    {officer.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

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

            <Card className="border-stone-200">
              <CardHeader>
                <CardTitle className="font-heading">Daftar Petugas</CardTitle>
                <CardDescription>Manajemen petugas kebersihan</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {officers.length === 0 ? (
                    <div className="text-center py-12" data-testid="no-officers">
                      <Users className="w-12 h-12 text-text-muted mx-auto mb-4" />
                      <p className="text-text-secondary">Belum ada petugas terdaftar</p>
                    </div>
                  ) : (
                    officers.map((officer) => {
                      const assignedTasks = reports.filter((r) => r.assigned_officer_id === officer.id);
                      const activeTasks = assignedTasks.filter((r) => ['assigned', 'in_progress'].includes(r.status));
                      const completedTasks = assignedTasks.filter((r) => r.status === 'completed');

                      return (
                        <div
                          key={officer.id}
                          data-testid={`officer-card-${officer.id}`}
                          className="bg-white border border-stone-200 rounded-xl p-4 hover:border-emerald-200 transition-all"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                <Users className="w-5 h-5 text-primary" />
                              </div>
                              <div>
                                <h3 className="font-semibold text-text-primary">{officer.name}</h3>
                                <p className="text-xs text-text-muted">{officer.email}</p>
                                {officer.phone && <p className="text-xs text-text-muted mt-0.5">{officer.phone}</p>}
                              </div>
                            </div>
                            <div className="flex gap-2 items-center">
                              {activeTasks.length > 0 && (
                                <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">Aktif</span>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={loading}
                                onClick={() => demoteUser(officer.id)}
                                className="border-red-500 text-red-600 hover:bg-red-50"
                              >
                                Hapus petugas
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-stone-100">
                            <div>
                              <p className="text-xs text-text-muted">Total Tugas</p>
                              <p className="text-lg font-semibold text-text-primary">{assignedTasks.length}</p>
                            </div>
                            <div>
                              <p className="text-xs text-text-muted">Aktif</p>
                              <p className="text-lg font-semibold text-blue-600">{activeTasks.length}</p>
                            </div>
                            <div>
                              <p className="text-xs text-text-muted">Selesai</p>
                              <p className="text-lg font-semibold text-status-success">{completedTasks.length}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
