import { useState, useEffect, useCallback } from "react";
import toast from 'react-hot-toast';
import { authAPI } from "../../services/api";
import { profileAPI } from '../../services/profileApi';
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Shield,
  FileText,
  Edit,
  Save,
  Heart,
  Activity,
  AlertCircle
} from "lucide-react";

const ProfileSection = ({ user, onUserUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");
  const [loading, setLoading] = useState(false);

  const currentUser = user || authAPI.getCurrentUser();

  const [profileData, setProfileData] = useState({
    name: currentUser?.name || "",
    email: currentUser?.email || "",
    phone: "",
    dateOfBirth: "",
    gender: "Male",
    address: "",
    emergencyContact: "",
    emergencyName: "",
    bloodType: "",
    height: "",
    weight: "",
    allergies: "",
    chronicConditions: "",
    currentMedications: "",
    lastCheckup: "",
    twoFactorEnabled: false,
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (currentUser) {
      setProfileData(prev => ({
        ...prev,
        name: prev.name || currentUser.name || "",
        email: prev.email || currentUser.email || "",
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.name, currentUser?.email]);

  const fetchProfileData = useCallback(async (tab) => {
    setLoading(true);
    try {
      const signedInUser = user || authAPI.getCurrentUser();
      if (tab === 'personal') {
        const data = await profileAPI.getPersonalInfo();
        const info = data?.personal_info || {};
        const apiUser = data?.user;
        const resolvedName = info.full_name || apiUser?.name || signedInUser?.name || '';
        const resolvedEmail = info.email || apiUser?.email || signedInUser?.email || '';

        setProfileData(prev => ({
          ...prev,
          name: resolvedName,
          email: resolvedEmail,
          phone: info.phone || '',
          dateOfBirth: info.dob ? String(info.dob).substring(0, 10) : '',
          gender: info.gender || 'Male',
          address: info.address || '',
          emergencyContact: info.emergency_contact?.phone || '',
          emergencyName: info.emergency_contact?.name || ''
        }));

        if (apiUser && onUserUpdate && (apiUser.name !== signedInUser?.name || apiUser.email !== signedInUser?.email)) {
          onUserUpdate(apiUser);
        }
      } else if (tab === 'medical') {
        const data = await profileAPI.getMedicalHistory();
        const med = data?.medical_history || {};
        setProfileData(prev => ({
          ...prev,
          bloodType: med.blood_type || '',
          height: med.height || '',
          weight: med.weight || '',
          lastCheckup: med.last_checkup ? String(med.last_checkup).substring(0, 10) : '',
          allergies: Array.isArray(med.allergies) ? med.allergies.join(', ') : '',
          chronicConditions: Array.isArray(med.chronic_conditions) ? med.chronic_conditions.join(', ') : '',
          currentMedications: Array.isArray(med.medications) ? med.medications.join(', ') : ''
        }));
      } else if (tab === 'security') {
        const data = await profileAPI.getSecuritySettings();
        setProfileData(prev => ({
          ...prev,
          twoFactorEnabled: Boolean(data?.security_settings?.two_factor_enabled)
        }));
      }
    } catch {
      toast.error('Failed to fetch profile data');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.name, user?.email]);

  useEffect(() => {
    fetchProfileData(activeTab);
  }, [activeTab, fetchProfileData]);

  const handleSave = async () => {
    if (activeTab === 'personal') {
      if (!profileData.name.trim() || !profileData.email.trim()) {
        toast.error('Full Name and Email are required');
        return;
      }
    }

    setLoading(true);
    try {
      if (activeTab === 'personal') {
        const res = await profileAPI.updatePersonalInfo({
          full_name: profileData.name.trim(),
          email: profileData.email.trim(),
          phone: profileData.phone.trim(),
          dob: profileData.dateOfBirth || null,
          gender: profileData.gender,
          address: profileData.address.trim(),
          emergency_contact: {
            name: profileData.emergencyName.trim(),
            phone: profileData.emergencyContact.trim()
          }
        });

        const updatedUser = res?.user || {
          ...(currentUser || {}),
          name: profileData.name.trim(),
          email: profileData.email.trim(),
        };
        if (onUserUpdate) {
          onUserUpdate(updatedUser);
        } else {
          try {
            localStorage.setItem('user', JSON.stringify(updatedUser));
          } catch {
            // Ignore storage errors
          }
        }
      } else if (activeTab === 'medical') {
        await profileAPI.updateMedicalHistory({
          blood_type: profileData.bloodType.trim(),
          height: profileData.height.trim(),
          weight: profileData.weight.trim(),
          last_checkup: profileData.lastCheckup || null,
          allergies: profileData.allergies.split(',').map(s => s.trim()).filter(Boolean),
          chronic_conditions: profileData.chronicConditions.split(',').map(s => s.trim()).filter(Boolean),
          medications: profileData.currentMedications.split(',').map(s => s.trim()).filter(Boolean)
        });
      } else if (activeTab === 'security') {
        await profileAPI.updateSecuritySettings({
          two_factor_enabled: profileData.twoFactorEnabled
        });
      }
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast.error('Please enter your current and new password');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await profileAPI.updateSecuritySettings({
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword,
        two_factor_enabled: profileData.twoFactorEnabled,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle2FA = async () => {
    const nextValue = !profileData.twoFactorEnabled;
    setLoading(true);
    try {
      await profileAPI.updateSecuritySettings({ two_factor_enabled: nextValue });
      setProfileData(prev => ({ ...prev, twoFactorEnabled: nextValue }));
      toast.success(nextValue ? '2FA enabled' : '2FA disabled');
    } catch {
      toast.error('Failed to update 2FA setting');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadData = () => {
    try {
      const exportPayload = {
        user: { name: profileData.name, email: profileData.email },
        profile: profileData,
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vitalease-profile.json';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Account data downloaded');
    } catch {
      toast.error('Unable to download account data');
    }
  };

  const handleInputChange = (field, value) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  const displayName = profileData.name || currentUser?.name || "Member";
  const displayEmail = profileData.email || currentUser?.email || "";
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(n => n[0])
    .join("")
    .toUpperCase() || "U";

  const inputBaseClass = `w-full px-4 py-3 rounded-lg border-2 border-[#131126] font-retro-mono text-xs sm:text-sm text-[#131126] focus:outline-none transition ${
    isEditing ? "bg-white focus:ring-2 focus:ring-[#6847FF]/30" : "bg-[#F4FAF7] opacity-85 cursor-not-allowed"
  }`;

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header Banner */}
      <div className="bg-[#D5C7FF] border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-24 h-24 rounded-xl bg-[#6847FF] border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] flex items-center justify-center text-white font-pixel-title text-2xl shrink-0">
            {initials}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="font-pixel-title text-[20px] sm:text-[26px] leading-[1.4] text-[#131126] mb-2 truncate">
              {displayName}
            </h1>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 font-retro-mono text-xs sm:text-sm text-[#24213A]">
              {displayEmail && (
                <div className="flex items-center gap-2">
                  <Mail size={16} className="text-[#131126] shrink-0" />
                  <span className="truncate">{displayEmail}</span>
                </div>
              )}
              {profileData.phone && (
                <div className="flex items-center gap-2">
                  <Phone size={16} className="text-[#131126] shrink-0" />
                  <span>{profileData.phone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isEditing && (
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setIsEditing(false);
                  fetchProfileData(activeTab);
                }}
                className="px-4 py-3 bg-white hover:bg-[#F3FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md font-retro-mono font-bold text-xs text-[#131126] transition disabled:opacity-50"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
              className={`px-5 py-3 border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-md font-retro-mono font-bold text-xs sm:text-sm transition flex items-center gap-2 disabled:opacity-50 active:translate-x-[1px] active:translate-y-[1px] ${
                isEditing
                  ? "bg-[#6BE8B9] hover:bg-[#57dca9] text-[#131126]"
                  : "bg-[#6847FF] hover:bg-[#5837f0] text-white"
              }`}
            >
              {isEditing ? (
                <>
                  <Save size={18} />
                  <span>{loading ? "Saving..." : "Save Changes"}</span>
                </>
              ) : (
                <>
                  <Edit size={18} />
                  <span>Edit Profile</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-3">
        {[
          { id: "personal", label: "Personal Info", icon: User },
          { id: "medical", label: "Medical History", icon: Heart },
          { id: "security", label: "Security", icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setIsEditing(false);
                setActiveTab(tab.id);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-[#131126] font-retro-mono text-xs transition ${
                isActive
                  ? "bg-[#6847FF] font-bold text-white shadow-[3px_3px_0_#131126]"
                  : "bg-white text-[#131126] shadow-[2px_2px_0_#131126] hover:bg-[#F3FAF7]"
              }`}
            >
              <Icon size={16} strokeWidth={2.25} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Personal Info Tab */}
      {activeTab === "personal" && (
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
          <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-6 flex items-center gap-3">
            <User size={20} className="text-[#6847FF]" />
            <span>Personal Information</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                <User size={15} />
                Full Name
              </label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                disabled={!isEditing}
                placeholder="Enter your full name"
                className={inputBaseClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                <Mail size={15} />
                Email Address
              </label>
              <input
                type="email"
                value={profileData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                disabled={!isEditing}
                placeholder="Enter your email"
                className={inputBaseClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                <Phone size={15} />
                Phone Number
              </label>
              <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                disabled={!isEditing}
                placeholder="Optional phone number"
                className={inputBaseClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                <Calendar size={15} />
                Date of Birth
              </label>
              <input
                type="date"
                value={profileData.dateOfBirth}
                onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                disabled={!isEditing}
                className={inputBaseClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                <User size={15} />
                Gender
              </label>
              <select
                value={profileData.gender}
                onChange={(e) => handleInputChange("gender", e.target.value)}
                disabled={!isEditing}
                className={inputBaseClass}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                <MapPin size={15} />
                Address
              </label>
              <input
                type="text"
                value={profileData.address}
                onChange={(e) => handleInputChange("address", e.target.value)}
                disabled={!isEditing}
                placeholder="Optional address"
                className={inputBaseClass}
              />
            </div>
          </div>

          <div className="mt-8 pt-6 border-t-2 border-[#131126]/10">
            <h3 className="font-pixel-title text-xs sm:text-sm text-[#131126] mb-4 flex items-center gap-2">
              <AlertCircle size={18} className="text-[#D6336C]" />
              <span>Emergency Contact</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                  <User size={15} />
                  Contact Name
                </label>
                <input
                  type="text"
                  value={profileData.emergencyName}
                  onChange={(e) => handleInputChange("emergencyName", e.target.value)}
                  disabled={!isEditing}
                  placeholder="Trusted contact name"
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                  <Phone size={15} />
                  Contact Phone
                </label>
                <input
                  type="tel"
                  value={profileData.emergencyContact}
                  onChange={(e) => handleInputChange("emergencyContact", e.target.value)}
                  disabled={!isEditing}
                  placeholder="Trusted contact phone"
                  className={inputBaseClass}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Medical History Tab */}
      {activeTab === "medical" && (
        <div className="space-y-6">
          <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
            <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-6 flex items-center gap-3">
              <Activity size={20} className="text-[#6847FF]" />
              <span>Vital Statistics</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">Blood Type</label>
                <input
                  type="text"
                  value={profileData.bloodType}
                  onChange={(e) => handleInputChange("bloodType", e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g. O+"
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">Height</label>
                <input
                  type="text"
                  value={profileData.height}
                  onChange={(e) => handleInputChange("height", e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g. 175 cm"
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">Weight</label>
                <input
                  type="text"
                  value={profileData.weight}
                  onChange={(e) => handleInputChange("weight", e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g. 70 kg"
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">Last Checkup</label>
                <input
                  type="date"
                  value={profileData.lastCheckup}
                  onChange={(e) => handleInputChange("lastCheckup", e.target.value)}
                  disabled={!isEditing}
                  className={inputBaseClass}
                />
              </div>
            </div>
          </div>

          <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
            <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-6 flex items-center gap-3">
              <FileText size={20} className="text-[#6847FF]" />
              <span>Wellness Notes</span>
            </h2>
            <div className="space-y-5">
              <div>
                <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                  <AlertCircle size={15} className="text-[#D6336C]" />
                  Allergies
                </label>
                <textarea
                  value={profileData.allergies}
                  onChange={(e) => handleInputChange("allergies", e.target.value)}
                  disabled={!isEditing}
                  rows={2}
                  className={`${inputBaseClass} resize-none`}
                  placeholder="List any allergies (comma separated)"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                  <Heart size={15} className="text-[#D6336C]" />
                  Ongoing Conditions
                </label>
                <textarea
                  value={profileData.chronicConditions}
                  onChange={(e) => handleInputChange("chronicConditions", e.target.value)}
                  disabled={!isEditing}
                  rows={2}
                  className={`${inputBaseClass} resize-none`}
                  placeholder="Optional wellness or health notes"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 font-retro-mono font-bold text-xs text-[#131126] mb-2">
                  <FileText size={15} />
                  Personal Notes
                </label>
                <textarea
                  value={profileData.currentMedications}
                  onChange={(e) => handleInputChange("currentMedications", e.target.value)}
                  disabled={!isEditing}
                  rows={2}
                  className={`${inputBaseClass} resize-none`}
                  placeholder="Optional personal notes"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === "security" && (
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8 space-y-8">
          <div>
            <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-6 flex items-center gap-3">
              <Shield size={20} className="text-[#6847FF]" />
              <span>Security Settings</span>
            </h2>

            <div className="space-y-4 max-w-xl">
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">Current Password</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className="w-full px-4 py-3 rounded-lg border-2 border-[#131126] bg-[#F4FAF7] focus:bg-white font-retro-mono text-xs text-[#131126] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">New Password</label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Enter new password"
                  className="w-full px-4 py-3 rounded-lg border-2 border-[#131126] bg-[#F4FAF7] focus:bg-white font-retro-mono text-xs text-[#131126] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-retro-mono font-bold text-xs text-[#131126] mb-2 block">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Confirm new password"
                  className="w-full px-4 py-3 rounded-lg border-2 border-[#131126] bg-[#F4FAF7] focus:bg-white font-retro-mono text-xs text-[#131126] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handlePasswordUpdate}
                className="px-6 py-3 bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md font-retro-mono font-bold text-xs text-white transition disabled:opacity-50"
              >
                Update Password
              </button>
            </div>
          </div>

          <div className="pt-6 border-t-2 border-[#131126]/10">
            <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-3">Two-Factor Authentication</h3>
            <div className="flex items-center justify-between gap-4 p-4 bg-[#E2F4EC] rounded-lg border-2 border-[#131126]">
              <div>
                <p className="font-retro-mono font-bold text-xs text-[#131126]">Enable 2FA</p>
                <p className="font-retro-mono text-[11px] text-[#383452]">Add an extra layer of account protection</p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleToggle2FA}
                className={`px-5 py-2 border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md font-retro-mono font-bold text-xs text-[#131126] transition ${
                  profileData.twoFactorEnabled ? "bg-[#6BE8B9]" : "bg-white hover:bg-[#F3FAF7]"
                }`}
              >
                {profileData.twoFactorEnabled ? "Enabled" : "Enable"}
              </button>
            </div>
          </div>

          <div className="pt-6 border-t-2 border-[#131126]/10">
            <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-3">Account Data</h3>
            <button
              type="button"
              onClick={handleDownloadData}
              className="px-5 py-3 rounded-lg bg-[#BCE0FD] hover:bg-[#a9d6fc] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition inline-flex items-center gap-2"
            >
              <FileText size={16} />
              <span>Download My Data</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileSection;
