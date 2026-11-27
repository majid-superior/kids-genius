import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/authContextStore";

const ProtectedRoute = ({ allowedRole, children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex justify-center px-4 pt-16 pb-24">
        <div className="flex flex-col items-center bg-white shadow-lg rounded-2xl p-8 max-w-md w-full text-center">
          <progress
            aria-label="Checking your session"
            className="loading-spinner mb-4"
          />
          <p className="text-xl font-semibold text-gray-700">
            Loading your account...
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
