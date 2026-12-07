import { useState } from "react";
import { ArrowLeft, Shield, Heart, Brain, Sparkles } from "lucide-react";
import { authAPI } from "../../services/api";

const Login = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const validateForm = () => {
    const newErrors = {};

    if (!email) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!isLogin) {
      if (!name.trim()) {
        newErrors.name = "Name is required";
      }
      if (!confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password";
      } else if (password !== confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);
    setServerError("");

    try {
      if (isLogin) {
        const response = await authAPI.login({ email, password });
        authAPI.setAuthData(response.token, response.user);
        onLogin(response.user);
      } else {
        const response = await authAPI.register({ name: name.trim(), email, password });
        authAPI.setAuthData(response.token, response.user);
        onLogin(response.user);
      }
    } catch (error) {
      console.error("Authentication error:", error);

      if (error.response?.data?.message) {
        setServerError(error.response.data.message);
      } else if (error.message) {
        setServerError(error.message);
      } else {
        setServerError("An error occurred. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (hasError) =>
    `w-full px-4 py-3 rounded-lg bg-[#FDF6DE] focus:bg-white border-2 ${
      hasError ? "border-[#c73c2e]" : "border-[#14120F]"
    } font-retro-mono text-xs sm:text-sm text-[#14120F] placeholder:text-[#6B6153] focus:outline-none transition`;

  return (
    <div className="min-h-screen bg-[#FBF0D1] flex flex-col items-center justify-center p-4 sm:p-8 relative">
      {/* Back to Home */}
      <a
        href="/"
        className="sm:absolute sm:top-6 sm:left-6 self-start mb-6 sm:mb-0 inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] transition"
      >
        <ArrowLeft size={15} />
        <span>Back to Home</span>
      </a>

      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-7">
          <div className="inline-block bg-white border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-md px-5 py-2.5 font-pixel-title text-sm text-[#14120F] mb-3">
            VitalEase
          </div>
          <p className="font-retro-mono text-xs sm:text-sm text-[#2F2A22]">
            Your mind&apos;s safe place. Go at your own pace.
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white border-[3px] border-[#14120F] shadow-[7px_7px_0_#14120F] rounded-xl p-6 sm:p-8">
          <h2 className="font-pixel-title text-base sm:text-lg text-[#14120F] text-center mb-6">
            {isLogin ? "Welcome Back!" : "Create Account"}
          </h2>

          {/* Server Error Message */}
          {serverError && (
            <div className="mb-5 p-3 rounded-lg bg-[#FF7466] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F]">
              <p className="font-retro-mono font-bold text-xs text-[#14120F] text-center">
                {serverError}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name Field (Register only) */}
            {!isLogin && (
              <div>
                <label className="block font-retro-mono font-bold text-xs text-[#14120F] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className={inputClass(errors.name)}
                />
                {errors.name && (
                  <p className="font-retro-mono font-bold text-[11px] text-[#c73c2e] mt-1">
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block font-retro-mono font-bold text-xs text-[#14120F] mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className={inputClass(errors.email)}
              />
              {errors.email && (
                <p className="font-retro-mono font-bold text-[11px] text-[#c73c2e] mt-1">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block font-retro-mono font-bold text-xs text-[#14120F] mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={inputClass(errors.password)}
              />
              {errors.password && (
                <p className="font-retro-mono font-bold text-[11px] text-[#c73c2e] mt-1">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password Field (Register only) */}
            {!isLogin && (
              <div>
                <label className="block font-retro-mono font-bold text-xs text-[#14120F] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className={inputClass(errors.confirmPassword)}
                />
                {errors.confirmPassword && (
                  <p className="font-retro-mono font-bold text-[11px] text-[#c73c2e] mt-1">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full mt-2 py-3.5 rounded-lg border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] font-retro-mono font-bold text-sm text-[#14120F] transition active:translate-x-[1px] active:translate-y-[1px] ${
                isLoading
                  ? "bg-[#FDF5DC] opacity-60 cursor-not-allowed"
                  : "bg-[#F5B700] hover:bg-[#e8ae00]"
              }`}
            >
              {isLoading
                ? isLogin
                  ? "Signing In..."
                  : "Creating Account..."
                : isLogin
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          {/* Toggle Login/Register */}
          <div className="mt-6 pt-5 border-t-2 border-[#14120F]/15 text-center">
            <p className="font-retro-mono text-xs text-[#2F2A22]">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setErrors({});
                  setServerError("");
                }}
                className="font-bold text-[#14120F] underline decoration-2 hover:text-[#9c6300] transition"
              >
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </div>
        </div>

        {/* Highlights Row */}
        <div className="mt-7 grid grid-cols-3 gap-3">
          <div className="bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3 text-center">
            <Sparkles size={18} className="text-[#14120F] mx-auto mb-1.5" />
            <p className="font-retro-mono font-bold text-[11px] text-[#14120F]">Quiet Rooms</p>
          </div>
          <div className="bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3 text-center">
            <Heart size={18} className="text-[#c73c2e] mx-auto mb-1.5" />
            <p className="font-retro-mono font-bold text-[11px] text-[#14120F]">Kind Guides</p>
          </div>
          <div className="bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3 text-center">
            <Brain size={18} className="text-[#14120F] mx-auto mb-1.5" />
            <p className="font-retro-mono font-bold text-[11px] text-[#14120F]">Calm Games</p>
          </div>
        </div>

        {/* Admin Login Link */}
        <div className="mt-6 text-center">
          <a
            href="/admin/login"
            className="inline-flex items-center gap-1.5 font-retro-mono text-xs text-[#453D32] hover:text-[#14120F] transition"
          >
            <Shield size={14} />
            <span>Admin Portal</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default Login;
