import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { input, btnPrimary } from '../styles/ui';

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
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
            <div className="bg-white shadow rounded-lg p-8 w-full max-w-md">
                <h2 className="text-2xl font-semibold text-gray-900">Create your account</h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">Only use your @purdue.edu email address</p>

                <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                    {error && <div className="rounded-md bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}

                    <div className="flex flex-col gap-3">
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
                                className={input}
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
                                className={input}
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
                                className={input}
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
                                className={input}
                            />
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
                        {loading ? "Creating account..." : "Create account"}
                    </button>

                    <div className="text-sm text-center">
                        <Link to="/login" className="text-indigo-600 hover:text-indigo-700">Already have an account? Sign in</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Register;
