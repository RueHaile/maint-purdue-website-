import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth, type AuthUser } from "../context/authContext";

function RoleRoute({ allow, children }: { allow: NonNullable<AuthUser["role"]>[]; children: ReactNode }) {
    const { user, isAuthenticated, isInitializing } = useAuth();
    const location = useLocation();

    if (isInitializing) {
        return null;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    if (!user?.role || !allow.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
}

export default RoleRoute;
