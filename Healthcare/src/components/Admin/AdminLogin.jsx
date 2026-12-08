import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Shield, Mail, Lock, Eye, EyeOff, ArrowLeft, AlertTriangle } from 'lucide-react';

const API_BASE_URL = '/api';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/admin/login`, formData);

      if (response.data.token) {
        localStorage.setItem('adminToken', response.data.token);
        localStorage.setItem('admin', JSON.stringify(response.data.admin));

        toast.success('Admin login successful!');
        navigate('/admin/dashboard');
      }
    } catch (error) {
      console.error('Admin login error:', error);
      const errorMessage = error.response?.data?.message || 'Invalid admin credentials';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E2F4EC] flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-2xl p-7 sm:p-9 w-full max-w-md border-[3px] border-[#131126] shadow-[7px_7px_0_#131126]">
        {/* Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FF85A6] border-2 border-[#131126] shadow-[4px_4px_0_#131126] mb-4">
            <Shield size={30} className="text-[#131126]" />
          </div>
          <h1 className="font-pixel-title text-xl text-[#131126] mb-2">Admin Portal</h1>
          <p className="font-retro-mono text-xs text-[#24213A]">Secure access for administrators only</p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div>
            <label className="block font-retro-mono font-bold text-xs text-[#131126] uppercase mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#383452]" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="admin@healthcare.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#F4FAF7] border-2 border-[#131126] font-retro-mono text-xs sm:text-sm text-[#131126] placeholder-[#383452]/55 focus:outline-none focus:bg-white transition"
                disabled={loading}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block font-retro-mono font-bold text-xs text-[#131126] uppercase mb-2">
              Password
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#383452]" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full pl-11 pr-11 py-3 rounded-xl bg-[#F4FAF7] border-2 border-[#131126] font-retro-mono text-xs sm:text-sm text-[#131126] placeholder-[#383452]/55 focus:outline-none focus:bg-white transition"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#383452] hover:text-[#131126] transition"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[4px_4px_0_#131126] text-white font-retro-mono font-bold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
          >
            {loading ? 'Logging in...' : 'Login as Admin'}
          </button>
        </form>

        {/* Back to Home */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 font-retro-mono font-bold text-xs text-[#24213A] hover:text-[#6847FF] transition"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </button>
        </div>

        {/* Warning */}
        <div className="mt-6 p-3.5 bg-[#FDD0DC] border-2 border-[#131126] rounded-xl flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-[#131126] shrink-0 mt-0.5" />
          <p className="font-retro-mono text-[11px] leading-relaxed text-[#131126]">
            This area is restricted to authorized administrators only. Unauthorized access attempts are logged.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
