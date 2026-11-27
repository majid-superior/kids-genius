import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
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
    <div className="flex justify-center px-4 pt-8 pb-28">
      <div className="w-full max-w-lg bg-white shadow-xl rounded-2xl p-6 sm:p-8 border-2 border-blue-100">
        <div className="text-center mb-6">
          <span className="inline-block bg-blue-100 text-blue-900 text-sm font-bold px-3 py-1 rounded-full mb-2">
            Learner Account (User Role)
          </span>
          <h1
            id="signup-heading"
            className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2"
          >
            Create Account 🌟
          </h1>
          <p className="text-lg text-gray-600">
            Track your quiz history, see your Leaderboard rank, and share scores!
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-red-50 border-2 border-red-300 px-4 py-3 text-red-700 font-semibold"
          >
            <span role="img" aria-label="Error">
              ❌
            </span>{" "}
            {errorMsg}
          </div>
        )}

        <form
          aria-labelledby="signup-heading"
          method="post"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="register-name"
              className="block text-lg font-semibold text-gray-800 mb-1"
            >
              Full Name <span aria-hidden="true">*</span>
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
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="form-control w-full rounded-xl border-2 border-gray-400 px-4 py-3 text-lg text-gray-900 focus:border-blue-600 focus:outline-none"
            />
            <div className="field-error-msg">
              <span role="img" aria-label="Error">
                ❌
              </span>{" "}
              Please enter your name (at least 2 characters).
            </div>
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-lg font-semibold text-gray-800 mb-0.5"
            >
              Email Address <span aria-hidden="true">*</span>
            </label>
            <span
              id="register-email-hint"
              className="block text-sm text-gray-600 mb-1.5"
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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="form-control w-full rounded-xl border-2 border-gray-400 px-4 py-3 text-lg text-gray-900 focus:border-blue-600 focus:outline-none"
            />
            <div className="field-error-msg">
              <span role="img" aria-label="Error">
                ❌
              </span>{" "}
              Enter a valid email address in the format you@example.com.
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-lg font-semibold text-gray-800 mb-0.5"
            >
              Password <span aria-hidden="true">*</span>
            </label>
            <span
              id="register-password-hint"
              className="block text-sm text-gray-600 mb-1.5"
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
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="form-control w-full rounded-xl border-2 border-gray-400 px-4 py-3 pr-14 text-lg text-gray-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-describedby="register-pw-warning"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-6 w-6" aria-hidden="true" />
                )}
              </button>
              <span id="register-pw-warning" className="visually-hidden">
                Warning: this displays your password on the screen.
              </span>
            </div>
            <div className="field-error-msg">
              <span role="img" aria-label="Error">
                ❌
              </span>{" "}
              Password must be at least 6 characters long.
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-2xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-black text-xl font-bold shadow-md transition cursor-pointer"
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-200 text-center">
          <p className="text-lg text-gray-700">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-700 font-bold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
