import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ExclamationCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";
import { SparklesIcon } from "@heroicons/react/24/solid";
import { useAuth } from "../context/authContextStore";

const Login = () => {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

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
      const loggedInUser = await login({ email, password });
      navigate(loggedInUser.role === "ADMIN" ? "/admin" : "/dashboard", {
        replace: true,
      });
    } catch (err) {
      setErrorMsg(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="kg-clay-card w-full max-w-lg p-6 sm:p-9">
        <div className="text-center mb-7">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 border-2 border-indigo-200 text-indigo-700 mb-4">
            <LockClosedIcon className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1
            id="signin-heading"
            className="font-display text-3xl sm:text-4xl font-black text-slate-900 mb-1.5"
          >
            Welcome Back!
          </h1>
          <p className="text-base sm:text-lg text-slate-600">
            Sign in to view your quiz history, leaderboard rank, and progress.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 rounded-2xl bg-rose-50 border-2 border-rose-300 px-4 py-3 text-rose-800 font-bold flex items-start gap-2.5"
          >
            <ExclamationCircleIcon
              className="h-6 w-6 text-rose-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
        )}

        <form
          aria-labelledby="signin-heading"
          method="post"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="login-email"
              className="block font-display text-base font-extrabold text-slate-800 mb-1.5"
            >
              Email Address <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-4 py-3 text-base sm:text-lg text-slate-900"
            />
            <div className="field-error-msg">
              Enter a valid email address (for example, you@example.com).
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-display text-base font-extrabold text-slate-800 mb-1.5"
            >
              Password <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <div className="password-input-wrap relative flex items-center">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="form-control w-full rounded-xl border-2 border-slate-300 bg-[#F8FAFF] focus:bg-white px-4 py-3 pr-14 text-base sm:text-lg text-slate-900"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-describedby="login-pw-warning"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <span id="login-pw-warning" className="visually-hidden">
                Warning: this displays your password on the screen.
              </span>
            </div>
            <div className="field-error-msg">Please enter your password.</div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="kg-btn-cta w-full min-h-14 px-6 py-3.5 text-xl"
          >
            <SparklesIcon className="h-5 w-5" aria-hidden="true" />
            <span>{submitting ? "Signing In..." : "Sign In"}</span>
          </button>
        </form>

        <div className="mt-7 pt-5 border-t-2 border-indigo-50 text-center">
          <p className="text-base text-slate-600">
            Don&apos;t have an account yet?{" "}
            <Link
              to="/register"
              className="font-display font-extrabold text-indigo-700 hover:underline"
            >
              Create Free Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
