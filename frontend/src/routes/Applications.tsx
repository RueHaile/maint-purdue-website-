import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';

interface Applicant {
    id: string;
    email: string;
    fullName?: string;
    studentId?: string;
}

interface Lab {
    id: string;
    name: string;
}

interface Admin {
    id: string;
    email: string;
}

interface Application {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'DENIED';
    createdAt: string;
    applicant: Applicant;
    lab: Lab;
    reviewingAdmin: Admin;
}

function Applications() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [decidingId, setDecidingId] = useState<string | null>(null);

    const loadApplications = async () => {
        try {
            const res = await apiClient.get<{ applications: Application[] }>('/api/peer-mentor-applications');
            setApplications(res.data.applications || []);
            setError(null);
        } catch (err) {
            console.error(err);
            setError('Failed to load applications.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        document.title = 'Peer Mentor Applications';
        loadApplications();
    }, []);

    const handleDecision = async (id: string, decision: 'APPROVED' | 'DENIED') => {
        setDecidingId(id);
        try {
            await apiClient.patch(`/api/peer-mentor-applications/${id}`, { decision });
            toast.success(decision === 'APPROVED' ? 'Application approved' : 'Application denied');
            await loadApplications();
        } catch (err) {
            console.error(err);
            toast.error('Failed to update application');
        } finally {
            setDecidingId(null);
        }
    };

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    const pending = applications.filter((app) => app.status === 'PENDING');
    const reviewed = applications.filter((app) => app.status !== 'PENDING');

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/">← Back to Labs</Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
                </div>

                <div className="equipment">
                    <table>
                        <thead>
                            <tr>
                                <th>Applicant</th>
                                <th>Lab</th>
                                <th>Requested Admin</th>
                                <th>Submitted</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pending.length === 0 ? (
                                <tr>
                                    <td colSpan={5}>No pending applications.</td>
                                </tr>
                            ) : (
                                pending.map((app) => (
                                    <tr key={app.id}>
                                        <td>{app.applicant.fullName || app.applicant.email}</td>
                                        <td>{app.lab.name}</td>
                                        <td>{app.reviewingAdmin.email}</td>
                                        <td className="label-col">{new Date(app.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            <div className="config-actions">
                                                <button
                                                    type="button"
                                                    disabled={decidingId === app.id}
                                                    onClick={() => handleDecision(app.id, 'APPROVED')}
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    type="button"
                                                    className="delete-config-button"
                                                    disabled={decidingId === app.id}
                                                    onClick={() => handleDecision(app.id, 'DENIED')}
                                                >
                                                    Deny
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>

                    {reviewed.length > 0 && (
                        <div className="logs-container">
                            <table className="full-width-table">
                                <thead>
                                    <tr>
                                        <th>Reviewed Applications</th>
                                        <th>Lab</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reviewed.map((app) => (
                                        <tr key={app.id}>
                                            <td>{app.applicant.fullName || app.applicant.email}</td>
                                            <td>{app.lab.name}</td>
                                            <td>{app.status}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
            <Toaster position="bottom-center" />
        </div>
    );
}

export default Applications;
