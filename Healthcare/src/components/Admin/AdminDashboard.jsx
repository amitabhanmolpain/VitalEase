import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import socketService from '../../services/socket';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Activity,
  LogOut,
  Shield,
  UserCheck,
  Clock,
  CheckCircle,
  XCircle,
  Star
} from 'lucide-react';

const API_BASE_URL = '/api';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [appointmentFilter, setAppointmentFilter] = useState('new');

  useEffect(() => {
    const adminToken = localStorage.getItem('adminToken');
    const adminData = localStorage.getItem('admin');

    if (!adminToken || !adminData) {
      navigate('/admin/login');
      return;
    }

    setAdmin(JSON.parse(adminData));
    fetchDashboardData();

    socketService.connect();
    setSocketConnected(true);

    socketService.on('appointment_updated', (data) => {
      toast.success(`Appointment status updated to ${data.status}`);
      setAppointments(prev =>
        prev.map(apt =>
          apt.id === data.appointment_id ? { ...apt, status: data.status } : apt
        )
      );
      setRecentAppointments(prev =>
        prev.map(apt =>
          apt.id === data.appointment_id ? { ...apt, status: data.status } : apt
        )
      );
    });

    socketService.on('doctor_status_updated', (data) => {
      toast.success(`Dr. ${data.name} is now ${data.is_active ? 'Active' : 'Offline'}`);
      setDoctors(prev =>
        prev.map(doc =>
          doc.id === data.doctor_id ? { ...doc, is_active: data.is_active } : doc
        )
      );
    });

    return () => {
      socketService.off('appointment_updated');
      socketService.off('doctor_status_updated');
      socketService.disconnect();
      setSocketConnected(false);
    };
  }, [navigate]);

  const fetchDashboardData = async (tab = activeTab) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('adminToken');

      if (!token) {
        toast.error('Please login again');
        handleLogout();
        return;
      }

      const config = {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };

      const dashboardRes = await axios.get(`${API_BASE_URL}/admin/dashboard`, config);
      setStats(dashboardRes.data.stats);
      setRecentAppointments(dashboardRes.data.recent_appointments || []);

      if (tab === 'users') {
        const usersRes = await axios.get(`${API_BASE_URL}/admin/users`, config);
        setUsers(usersRes.data.users || []);
      } else if (tab === 'doctors') {
        const doctorsRes = await axios.get(`${API_BASE_URL}/admin/doctors`, config);
        setDoctors(doctorsRes.data.doctors || []);
      } else if (tab === 'appointments') {
        const appointmentsRes = await axios.get(`${API_BASE_URL}/admin/appointments`, config);
        setAppointments(appointmentsRes.data.appointments || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Session expired or unauthorized. Please login again.');
        handleLogout();
      } else if (error.response?.status === 500) {
        toast.error('Server error: ' + (error.response?.data?.message || 'Please try again'));
      } else {
        toast.error('Failed to load dashboard data: ' + (error.message || 'Unknown error'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('admin');
    toast.success('Logged out successfully');
    navigate('/admin/login');
  };

  const toggleDoctorStatus = (doctorId, currentStatus) => {
    const token = localStorage.getItem('adminToken');
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };

    axios.put(
      `${API_BASE_URL}/admin/doctors/${doctorId}`,
      { is_active: !currentStatus },
      config
    )
      .then(() => {
        setDoctors(doctors.map(doc =>
          doc.id === doctorId ? { ...doc, is_active: !currentStatus } : doc
        ));
        toast.success(`Doctor status updated to ${!currentStatus ? 'Active' : 'Offline'}`);
      })
      .catch(error => {
        console.error('Error updating doctor:', error);
        toast.error('Failed to update doctor status');
      });
  };

  const updateAppointmentStatus = (appointmentId, newStatus) => {
    const token = localStorage.getItem('adminToken');
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };

    axios.put(
      `${API_BASE_URL}/admin/appointments/${appointmentId}`,
      { status: newStatus },
      config
    )
      .then(() => {
        setAppointments(appointments.map(apt =>
          apt.id === appointmentId ? { ...apt, status: newStatus } : apt
        ));
        toast.success(`Appointment status updated to ${newStatus}`);
      })
      .catch(error => {
        console.error('Error updating appointment:', error);
        toast.error('Failed to update appointment status');
      });
  };

  const StatCard = ({ icon, title, value, bg }) => {
    const Icon = icon;
    return (
      <div className={`${bg} border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl p-6`}>
        <div className="flex items-center justify-between mb-4">
          <div className="w-11 h-11 rounded-xl bg-white border-2 border-[#131126] flex items-center justify-center">
            <Icon size={22} className="text-[#131126]" />
          </div>
          <span className="px-2.5 py-1 rounded-md bg-white border-2 border-[#131126] text-[#131126] font-retro-mono font-bold text-[10px] uppercase">
            Live
          </span>
        </div>
        <h3 className="font-retro-mono font-bold text-xs text-[#24213A] uppercase mb-1.5">{title}</h3>
        <p className="font-pixel-title text-2xl text-[#131126]">{value}</p>
      </div>
    );
  };

  const getStatusBadgeClass = (status) => {
    if (status === 'confirmed') return 'bg-[#6BE8B9]';
    if (status === 'pending') return 'bg-[#FFC19E]';
    if (status === 'cancelled') return 'bg-[#FDD0DC]';
    return 'bg-[#BCE0FD]';
  };

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-[#E2F4EC] flex items-center justify-center p-6">
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl px-8 py-6 font-retro-mono font-bold text-sm text-[#131126]">
          Loading Admin Portal...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E2F4EC] text-[#131126]">
      {/* Header */}
      <div className="bg-white border-b-[3px] border-[#131126]">
        <div className="container mx-auto px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#FF85A6] border-2 border-[#131126] shadow-[3px_3px_0_#131126] flex items-center justify-center">
                <Shield size={20} className="text-[#131126]" />
              </div>
              <div>
                <h1 className="font-pixel-title text-sm sm:text-base text-[#131126]">Admin Dashboard</h1>
                <div className="flex items-center gap-3 mt-1 font-retro-mono">
                  <p className="text-[#24213A] text-xs font-bold">{admin?.name}</p>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full border border-[#131126] ${socketConnected ? 'bg-[#6BE8B9]' : 'bg-[#FF85A6]'} animate-pulse`} />
                    <span className="text-[11px] text-[#383452]">
                      {socketConnected ? 'Real-time connected' : 'Connecting...'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF85A6] hover:bg-[#f57396] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-3 mb-8">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'doctors', label: 'Doctors', icon: UserCheck },
            { id: 'appointments', label: 'Appointments', icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setActiveTab(tab.id); fetchDashboardData(tab.id); }}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-retro-mono font-bold text-xs border-2 border-[#131126] shadow-[3px_3px_0_#131126] transition ${
                  isActive
                    ? 'bg-[#6847FF] text-white'
                    : 'bg-white text-[#131126] hover:bg-[#F4FAF7]'
                }`}
              >
                <Icon size={17} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dashboard View */}
        {activeTab === 'dashboard' && stats && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard icon={Users} title="Total Users" value={stats.total_users} bg="bg-[#BCE0FD]" />
              <StatCard icon={UserCheck} title="Total Doctors" value={stats.total_doctors} bg="bg-[#6BE8B9]" />
              <StatCard icon={Calendar} title="Total Appointments" value={stats.total_appointments} bg="bg-[#D5C7FF]" />
              <StatCard icon={Activity} title="Pending Appointments" value={stats.pending_appointments} bg="bg-[#FDD0DC]" />
            </div>

            {/* Appointment Status Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[4px_4px_0_#131126]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-[#FFC19E] border-2 border-[#131126] flex items-center justify-center">
                    <Clock size={18} className="text-[#131126]" />
                  </div>
                  <h3 className="font-retro-mono font-bold text-sm text-[#131126]">Pending</h3>
                </div>
                <p className="font-pixel-title text-2xl text-[#131126]">{stats.pending_appointments}</p>
              </div>
              <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[4px_4px_0_#131126]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-[#6BE8B9] border-2 border-[#131126] flex items-center justify-center">
                    <CheckCircle size={18} className="text-[#131126]" />
                  </div>
                  <h3 className="font-retro-mono font-bold text-sm text-[#131126]">Confirmed</h3>
                </div>
                <p className="font-pixel-title text-2xl text-[#131126]">{stats.confirmed_appointments}</p>
              </div>
              <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[4px_4px_0_#131126]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-[#FDD0DC] border-2 border-[#131126] flex items-center justify-center">
                    <XCircle size={18} className="text-[#131126]" />
                  </div>
                  <h3 className="font-retro-mono font-bold text-sm text-[#131126]">Cancelled</h3>
                </div>
                <p className="font-pixel-title text-2xl text-[#131126]">{stats.cancelled_appointments}</p>
              </div>
            </div>

            {/* Recent Appointments */}
            <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[6px_6px_0_#131126]">
              <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-5">Recent Appointments</h2>
              <div className="overflow-x-auto">
                <table className="w-full font-retro-mono text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#131126] bg-[#F4FAF7]">
                      <th className="text-left text-[#131126] font-bold p-3">Patient</th>
                      <th className="text-left text-[#131126] font-bold p-3">Doctor</th>
                      <th className="text-left text-[#131126] font-bold p-3">Date</th>
                      <th className="text-left text-[#131126] font-bold p-3">Time</th>
                      <th className="text-left text-[#131126] font-bold p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppointments.map((apt) => (
                      <tr key={apt.id} className="border-b border-[#131126]/15">
                        <td className="text-[#131126] font-bold p-3">{apt.user?.name}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                (apt.doctor && (apt.doctor.image || apt.doctor.img))
                                  || apt.doctor_image
                                  || 'https://via.placeholder.com/40'
                              }
                              alt={apt.doctor?.name || apt.doctor_id || 'Unknown Doctor'}
                              className="w-10 h-10 rounded-lg object-cover border-2 border-[#131126] bg-[#E2F4EC]"
                            />
                            <div>
                              <p className="text-[#131126] font-bold">
                                {apt.doctor?.name || apt.doctor_name || apt.doctor_id || 'Unknown Doctor'}
                              </p>
                              <p className="text-[#383452] text-xs">
                                {apt.doctor?.specialty || ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="text-[#24213A] p-3">{apt.appointment_date}</td>
                        <td className="text-[#24213A] p-3">{apt.appointment_time}</td>
                        <td className="p-3">
                          <span className={`px-3 py-1 rounded-md border-2 border-[#131126] text-[11px] font-bold uppercase text-[#131126] ${getStatusBadgeClass(apt.status)}`}>
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users View */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[6px_6px_0_#131126]">
            <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-5">All Users</h2>
            <div className="overflow-x-auto">
              <table className="w-full font-retro-mono text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-[#131126] bg-[#F4FAF7]">
                    <th className="text-left text-[#131126] font-bold p-3">Name</th>
                    <th className="text-left text-[#131126] font-bold p-3">Email</th>
                    <th className="text-left text-[#131126] font-bold p-3">Phone</th>
                    <th className="text-left text-[#131126] font-bold p-3">Orders</th>
                    <th className="text-left text-[#131126] font-bold p-3">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-[#131126]/15">
                      <td className="text-[#131126] font-bold p-3">{user.name}</td>
                      <td className="text-[#24213A] p-3">{user.email}</td>
                      <td className="text-[#24213A] p-3">{user.phone || 'N/A'}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-1 rounded-md bg-[#BCE0FD] border-2 border-[#131126] text-[#131126] text-xs font-bold">
                          {user.total_orders || 0} orders
                        </span>
                      </td>
                      <td className="text-[#24213A] p-3">{user.created_at || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Doctors View */}
        {activeTab === 'doctors' && (
          <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[6px_6px_0_#131126]">
            <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-6">All Doctors</h2>
            {loading ? (
              <div className="text-center font-retro-mono text-[#24213A] py-8">Loading doctors...</div>
            ) : doctors.length === 0 ? (
              <div className="text-center font-retro-mono text-[#24213A] py-8">No doctors found</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {doctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    className="bg-[#F4FAF7] rounded-2xl border-2 border-[#131126] shadow-[4px_4px_0_#131126] flex flex-col items-center text-center p-6"
                  >
                    <img
                      src={doctor.image || 'https://via.placeholder.com/120'}
                      alt={doctor.name}
                      className="w-24 h-24 rounded-xl object-cover border-2 border-[#131126] shadow-[3px_3px_0_#131126] mb-4 bg-white mx-auto"
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/120'; }}
                    />
                    <h3 className="font-retro-mono font-bold text-base text-[#131126] mb-2">{doctor.name}</h3>
                    <div className="flex flex-wrap justify-center gap-2 mb-2.5 font-retro-mono">
                      <span className="bg-[#BCE0FD] border border-[#131126] text-[#131126] text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                        {doctor.specialty}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border border-[#131126] text-[#131126] ${doctor.is_active ? 'bg-[#6BE8B9]' : 'bg-[#FDD0DC]'}`}>
                        {doctor.is_active ? 'Available' : 'Offline'}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5 mb-2.5 font-retro-mono">
                      {doctor.qualifications && doctor.qualifications.map((q, i) => (
                        <span key={i} className="bg-white border border-[#131126] text-[#24213A] text-[10px] font-bold px-2 py-0.5 rounded">
                          {q}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 mb-3 font-retro-mono">
                      <span className="inline-flex items-center gap-1 bg-[#F9C82E] border border-[#131126] text-[#131126] text-xs font-bold px-2.5 py-0.5 rounded-md">
                        <Star size={12} />
                        {doctor.rating || '4.5'}
                      </span>
                      <span className="bg-[#6BE8B9] border border-[#131126] text-[#131126] text-xs font-bold px-2.5 py-0.5 rounded-md">
                        Rs. {doctor.consultation_fee}
                      </span>
                      <span className="bg-[#D5C7FF] border border-[#131126] text-[#131126] text-xs font-bold px-2.5 py-0.5 rounded-md">
                        {doctor.experience} yrs
                      </span>
                    </div>
                    <p className="font-retro-mono text-[#24213A] text-xs mb-4 min-h-[40px] leading-relaxed">{doctor.about}</p>
                    <div className="flex items-center justify-center gap-2.5 mt-auto">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={doctor.is_active}
                          onChange={() => toggleDoctorStatus(doctor.id, doctor.is_active)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-[#FDD0DC] border-2 border-[#131126] rounded-full peer peer-checked:bg-[#6BE8B9] transition-all" />
                        <div className="absolute left-1 top-1 bg-white border border-[#131126] w-4 h-4 rounded-full transition-transform peer-checked:translate-x-5" />
                      </label>
                      <span className="font-retro-mono text-xs font-bold text-[#131126]">
                        {doctor.is_active ? 'Available' : 'Offline'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Appointments View */}
        {activeTab === 'appointments' && (
          <div className="bg-white rounded-2xl p-6 border-[3px] border-[#131126] shadow-[6px_6px_0_#131126]">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 className="font-pixel-title text-sm sm:text-base text-[#131126]">Appointment Management</h2>
              <div className="flex bg-[#F4FAF7] border-2 border-[#131126] rounded-xl p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setAppointmentFilter('new')}
                  className={`px-4 py-2 rounded-lg font-retro-mono text-xs font-bold transition ${
                    appointmentFilter === 'new'
                      ? 'bg-[#6847FF] text-white border border-[#131126]'
                      : 'text-[#131126] hover:bg-white'
                  }`}
                >
                  New Requests
                </button>
                <button
                  type="button"
                  onClick={() => setAppointmentFilter('old')}
                  className={`px-4 py-2 rounded-lg font-retro-mono text-xs font-bold transition ${
                    appointmentFilter === 'old'
                      ? 'bg-[#6847FF] text-white border border-[#131126]'
                      : 'text-[#131126] hover:bg-white'
                  }`}
                >
                  Past Requests
                </button>
              </div>
            </div>

            {(() => {
              const filteredAppointments = appointments.filter(apt => {
                const appointmentDate = new Date(apt.appointment_date);
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                if (appointmentFilter === 'new') {
                  return apt.status === 'pending' || appointmentDate >= today;
                } else {
                  return apt.status === 'confirmed' || apt.status === 'cancelled' || appointmentDate < today;
                }
              });

              return (
                <>
                  <div className="mb-4">
                    <p className="font-retro-mono text-[#24213A] text-xs font-bold">
                      Showing {filteredAppointments.length} {appointmentFilter === 'new' ? 'new' : 'past'} appointment{filteredAppointments.length !== 1 ? 's' : ''}
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full font-retro-mono text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b-2 border-[#131126] bg-[#F4FAF7]">
                          <th className="text-left text-[#131126] font-bold p-3">Patient</th>
                          <th className="text-left text-[#131126] font-bold p-3">Doctor</th>
                          <th className="text-left text-[#131126] font-bold p-3">Date</th>
                          <th className="text-left text-[#131126] font-bold p-3">Time</th>
                          <th className="text-left text-[#131126] font-bold p-3">Type</th>
                          <th className="text-left text-[#131126] font-bold p-3">Status</th>
                          <th className="text-left text-[#131126] font-bold p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAppointments.map((apt) => {
                          const isPastAppointment = new Date(apt.appointment_date) < new Date();
                          const canModify = appointmentFilter === 'new' && !isPastAppointment;

                          return (
                            <tr key={apt.id} className="border-b border-[#131126]/15">
                              <td className="text-[#131126] font-bold p-3">{apt.user?.name}</td>
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={apt.doctor?.image || 'https://via.placeholder.com/40'}
                                    alt={apt.doctor?.name}
                                    className="w-10 h-10 rounded-lg object-cover border-2 border-[#131126] bg-[#E2F4EC]"
                                  />
                                  <div>
                                    <p className="text-[#131126] font-bold">{apt.doctor?.name}</p>
                                    <p className="text-[#383452] text-xs">{apt.doctor?.specialty}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="text-[#24213A] p-3">{apt.appointment_date}</td>
                              <td className="text-[#24213A] p-3">{apt.appointment_time}</td>
                              <td className="text-[#24213A] p-3">{apt.consultation_type}</td>
                              <td className="p-3">
                                <span className={`px-3 py-1 rounded-md border-2 border-[#131126] text-[11px] font-bold uppercase text-[#131126] ${getStatusBadgeClass(apt.status)}`}>
                                  {apt.status}
                                </span>
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-2">
                                  {canModify && apt.status !== 'confirmed' && (
                                    <button
                                      type="button"
                                      onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                                      className="px-3 py-1 rounded-lg bg-[#6BE8B9] hover:bg-[#57dca9] border-2 border-[#131126] text-[#131126] text-xs font-bold transition"
                                    >
                                      Accept
                                    </button>
                                  )}
                                  {canModify && apt.status !== 'pending' && (
                                    <button
                                      type="button"
                                      onClick={() => updateAppointmentStatus(apt.id, 'pending')}
                                      className="px-3 py-1 rounded-lg bg-[#FFC19E] hover:bg-[#f7b188] border-2 border-[#131126] text-[#131126] text-xs font-bold transition"
                                    >
                                      Pending
                                    </button>
                                  )}
                                  {canModify && apt.status !== 'cancelled' && (
                                    <button
                                      type="button"
                                      onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                                      className="px-3 py-1 rounded-lg bg-[#FDD0DC] hover:bg-[#FF85A6] border-2 border-[#131126] text-[#131126] text-xs font-bold transition"
                                    >
                                      Reject
                                    </button>
                                  )}
                                  {!canModify && (
                                    <span className="text-[#383452] text-xs">No actions available</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
