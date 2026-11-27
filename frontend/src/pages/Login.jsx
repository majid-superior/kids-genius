import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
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
    <div className="flex justify-center px-4 pt-8 pb-28">
      <div className="w-full max-w-lg bg-white shadow-xl rounded-2xl p-6 sm:p-8 border-2 border-blue-100">
        <div className="text-center mb-6">
          <h1
            id="signin-heading"
            className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2"
          >
            Welcome Back! 👋
          </h1>
          <p className="text-lg text-gray-600">
            Sign in to access your Kids Genius dashboard.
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
          aria-labelledby="signin-heading"
          method="post"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="login-email"
              className="block text-lg font-semibold text-gray-800 mb-1"
            >
              Email Address <span aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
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
              Enter a valid email address (for example, you@example.com).
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-lg font-semibold text-gray-800 mb-1"
            >
              Password <span aria-hidden="true">*</span>
            </label>
            <div className="password-input-wrap relative flex items-center">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                enterKeyHint="done"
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
                aria-describedby="login-pw-warning"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-6 w-6" aria-hidden="true" />
                )}
              </button>
              <span id="login-pw-warning" className="visually-hidden">
                Warning: this displays your password on the screen.
              </span>
            </div>
            <div className="field-error-msg">
              <span role="img" aria-label="Error">
                ❌
              </span>{" "}
              Please enter your password.
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-2xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-black text-xl font-bold shadow-md transition cursor-pointer"
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-200 text-center">
          <p className="text-lg text-gray-700">
            Don&apos;t have an account yet?{" "}
            <Link
              to="/register"
              className="text-blue-700 font-bold hover:underline"
            >
              Register as User
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
