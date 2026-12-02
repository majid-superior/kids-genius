import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ExclamationCircleIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";
import { SparklesIcon, UserPlusIcon } from "@heroicons/react/24/solid";
import { useAuth } from "../context/authContextStore";

const Register = () => {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!loading && user) {
    return (
      <Navigate
        to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(":invalid");
      firstInvalid?.focus();
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      await register({ name: name.trim(), email, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setErrorMsg(err.message || "Could not create your account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-2.5 sm:px-4 py-4 sm:py-10">
      <div className="kg-clay-card w-full max-w-lg p-4 sm:p-8">
        <div className="text-center mb-4 sm:mb-6">
          <div className="inline-flex h-11 w-11 sm:h-13 sm:w-13 items-center justify-center rounded-xl sm:rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-800 mb-2.5 sm:mb-3">
            <UserPlusIcon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
          </div>
          <h1
            id="signup-heading"
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 mb-1"
          >
            Create Your Account
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Save quiz history, sync your guest scores, and climb the
            Leaderboard!
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl sm:rounded-2xl bg-rose-50 border-2 border-rose-300 px-3.5 py-2.5 text-sm sm:text-base text-rose-800 font-bold flex items-start gap-2"
          >
            <ExclamationCircleIcon
              className="h-5 w-5 text-rose-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          aria-labelledby="signup-heading"
          method="post"
          onSubmit={handleSubmit}
          className="space-y-3.5 sm:space-y-4"
        >
          <div>
            <label
              htmlFor="register-name"
              className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-1"
            >
              Full Name <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              minLength={2}
              maxLength={80}
              required
              placeholder="e.g., Ayaan Khan"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-base text-slate-900"
            />
            <div className="field-error-msg">
              Please enter your name (at least 2 characters).
            </div>
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-0.5"
            >
              Email Address <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <span
              id="register-email-hint"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Used as your permanent account ID (cannot be changed later).
            </span>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              aria-describedby="register-email-hint"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 text-base text-slate-900"
            />
            <div className="field-error-msg">
              Enter a valid email address in the format you@example.com.
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block font-display text-sm sm:text-base font-extrabold text-slate-800 mb-0.5"
            >
              Password <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <span
              id="register-password-hint"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Must be at least 6 characters long.
            </span>
            <div className="password-input-wrap relative flex items-center">
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                enterKeyHint="done"
                minLength={6}
                maxLength={128}
                aria-describedby="register-password-hint"
                required
                placeholder="Create a password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-3.5 py-2.5 pr-12 text-base text-slate-900"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-describedby="register-pw-warning"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1.5 inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <span id="register-pw-warning" className="visually-hidden">
                Warning: this displays your password on the screen.
              </span>
            </div>
            <div className="field-error-msg">
              Password must be at least 6 characters long.
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="kg-btn-cta w-full min-h-11 sm:min-h-13 px-5 py-2.5 sm:py-3 text-base sm:text-lg"
          >
            <SparklesIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{submitting ? "Creating Account..." : "Create Account"}</span>
          </button>
        </form>

        <div className="mt-5 pt-4 border-t-2 border-indigo-50 text-center">
          <p className="text-sm sm:text-base text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-display font-extrabold text-indigo-700 hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
