import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import { apiClient } from "../api/client";

export type AuthUser = {
    id: string | number;
    email: string;
    role?: "ADMIN" | "PEER_MENTOR" | "STUDENT";
    fullName?: string;
};

type AuthResponse = {
    data: {
        status: string;
        data: {
            user: AuthUser;
            token: string;
        };
    };
};

type MeResponse = {
    data: {
        status: string;
        data: {
            user: AuthUser;
        };
    };
};

type RegisterInput = {
    fullName: string;
    studentId: string;
    email: string;
    password: string;
};

type AuthContextValue = {
    user: AuthUser | null;
    token: string | null;
    isAuthenticated: boolean;
    isInitializing: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (input: RegisterInput) => Promise<void>;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "authToken";
const USER_KEY = "authUser";

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() =>
        localStorage.getItem(TOKEN_KEY),
    );
    const [user, setUser] = useState<AuthUser | null>(() => {
        const stored = localStorage.getItem(USER_KEY);
        return stored ? (JSON.parse(stored) as AuthUser) : null;
    });
    const [isInitializing, setIsInitializing] = useState<boolean>(true);

    useEffect(() => {
        if (token) {
            localStorage.setItem(TOKEN_KEY, token);
        } else {
            localStorage.removeItem(TOKEN_KEY);
        }
    }, [token]);

    useEffect(() => {
        if (user) {
            localStorage.setItem(USER_KEY, JSON.stringify(user));
        } else {
            localStorage.removeItem(USER_KEY);
        }
    }, [user]);

    // On mount, re-validate any stored token against the backend so an
    // expired/invalid token doesn't leave the app stuck in a logged-in state.
    useEffect(() => {
        const storedToken = localStorage.getItem(TOKEN_KEY);
        if (!storedToken) {
            setIsInitializing(false);
            return;
        }

        apiClient
            .get("/auth/me")
            .then((response: MeResponse) => {
                setUser(response.data.data.user);
            })
            .catch(() => {
                setToken(null);
                setUser(null);
            })
            .finally(() => {
                setIsInitializing(false);
            });
    }, []);

    const login = async (email: string, password: string) => {
        const response: AuthResponse = await apiClient.post("/auth/login", {
            email,
            password,
        });

        setToken(response.data.data.token);
        setUser(response.data.data.user);
    };

    const register = async (input: RegisterInput) => {
        const response: AuthResponse = await apiClient.post("/auth/register", input);

        setToken(response.data.data.token);
        setUser(response.data.data.user);
    };

    const logout = async () => {
        try {
            await apiClient.post("/auth/logout");
        } finally {
            setToken(null);
            setUser(null);
        }
    };

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            token,
            isAuthenticated: Boolean(token),
            isInitializing,
            login,
            register,
            logout,
        }),
        [user, token, isInitializing],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}