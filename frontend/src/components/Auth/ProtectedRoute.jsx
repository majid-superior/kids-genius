import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/authContextStore";

const ProtectedRoute = ({ allowedRole, children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="kg-clay-card flex flex-col items-center p-10 max-w-md w-full text-center">
          <progress
            aria-label="Checking your session"
            className="loading-spinner mb-5"
          />
          <p className="font-display text-2xl font-extrabold text-slate-900">
            Loading your account...
          </p>
          <p className="text-sm text-slate-600 mt-1">
            Getting your dashboard ready!
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === "ADMIN" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  return children;
};

export default ProtectedRoute;
