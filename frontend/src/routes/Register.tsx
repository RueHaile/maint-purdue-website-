import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import "./Auth.css";

type RegisterError = {
    response?: {
        data?: {
            message?: string;
            error?: string;
        };
    };
};

type FormData = {
    fullName: string;
    studentId: string;
    email: string;
    password: string;
};

function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState<FormData>({
        fullName: "",
        studentId: "",
        email: "",
        password: "",
    });

    const [error, setError] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!formData.email.toLowerCase().endsWith("@purdue.edu")) {
            setError("Only use your @purdue.edu email address");
            return;
        }

        setLoading(true);
        try {
            await register(formData);
            navigate("/", { replace: true });
        } catch (err: unknown) {
            const registerError = err as RegisterError;
            setError(
                registerError.response?.data?.message ||
                registerError.response?.data?.error ||
                "Registration failed"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h2 className="auth-title">Create your account</h2>
                <p className="auth-subtitle">Only use your @purdue.edu email address</p>

                <form className="auth-form" onSubmit={handleSubmit}>
                    {error && <div className="auth-alert auth-alert-error">{error}</div>}

                    <div className="auth-fields">
                        <div>
                            <label htmlFor="fullName" className="sr-only">Full name</label>
                            <input
                                id="fullName"
                                name="fullName"
                                type="text"
                                autoComplete="name"
                                required
                                value={formData.fullName}
                                onChange={handleChange}
                                placeholder="Full name"
                                className="auth-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="studentId" className="sr-only">Student ID</label>
                            <input
                                id="studentId"
                                name="studentId"
                                type="text"
                                required
                                value={formData.studentId}
                                onChange={handleChange}
                                placeholder="Student ID number"
                                className="auth-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="sr-only">Email address</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="you@purdue.edu"
                                className="auth-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className="sr-only">Password</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                minLength={8}
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Password (min. 8 characters)"
                                className="auth-input"
                            />
                        </div>
                    </div>

                    <div>
                        <button type="submit" disabled={loading} className="auth-button">
                            {loading ? "Creating account..." : "Create account"}
                        </button>
                    </div>

                    <div className="auth-row">
                        <Link to="/login" className="auth-link">Already have an account? Sign in</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Register;
