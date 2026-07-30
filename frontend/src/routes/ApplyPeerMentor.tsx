import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';

interface Lab {
    id: string;
    name: string;
}

interface Admin {
    id: string;
    email: string;
    fullName?: string;
}

interface Application {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'DENIED';
    createdAt: string;
    lab: Lab;
    reviewingAdmin: Admin;
}

function ApplyPeerMentor() {
    const [labs, setLabs] = useState<Lab[]>([]);
    const [admins, setAdmins] = useState<Admin[]>([]);
    const [application, setApplication] = useState<Application | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedLabId, setSelectedLabId] = useState('');
    const [selectedAdminId, setSelectedAdminId] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const loadData = async () => {
        setLoading(true);
        try {
            const [labsRes, adminsRes, applicationRes] = await Promise.all([
                apiClient.get<{ labs: Lab[] }>('/api'),
                apiClient.get<{ admins: Admin[] }>('/api/admins'),
                apiClient.get<{ application: Application | null }>('/api/peer-mentor-applications/me'),
            ]);
            setLabs(labsRes.data.labs || []);
            setAdmins(adminsRes.data.admins || []);
            setApplication(applicationRes.data.application);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        document.title = 'Apply to be Peer Mentor';
        loadData();
    }, []);

    const handleSubmit = async () => {
        if (!selectedLabId || !selectedAdminId) {
            toast.error('Please select both a lab and an admin');
            return;
        }

        setSubmitting(true);
        try {
            await apiClient.post('/api/peer-mentor-applications', {
                labId: selectedLabId,
                reviewingAdminId: selectedAdminId,
            });
            toast.success('Application submitted');
            await loadData();
        } catch (err) {
            const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
                || 'Failed to submit application';
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="loading">Loading...</div>;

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
                    <h2>Apply to be a Peer Mentor</h2>

                    {application && application.status === 'PENDING' && (
                        <p>
                            Your application for <strong>{application.lab.name}</strong> (reviewed by{' '}
                            {application.reviewingAdmin.email}) is still pending review.
                        </p>
                    )}

                    {application && application.status === 'DENIED' && (
                        <p>
                            Your previous application for <strong>{application.lab.name}</strong> was denied.
                            You may submit a new application below.
                        </p>
                    )}

                    {application && application.status === 'APPROVED' && (
                        <p>Your application was approved — you're now a Peer Mentor.</p>
                    )}

                    {(!application || application.status !== 'PENDING') && (
                        <table>
                            <tbody>
                                <tr>
                                    <td className="label-col">Lab</td>
                                    <td>
                                        <select value={selectedLabId} onChange={(e) => setSelectedLabId(e.target.value)}>
                                            <option value="" disabled>Select a lab</option>
                                            {labs.map((lab) => (
                                                <option key={lab.id} value={lab.id}>{lab.name}</option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                                <tr>
                                    <td className="label-col">Admin</td>
                                    <td>
                                        <select value={selectedAdminId} onChange={(e) => setSelectedAdminId(e.target.value)}>
                                            <option value="" disabled>Select an admin</option>
                                            {admins.map((admin) => (
                                                <option key={admin.id} value={admin.id}>
                                                    {admin.fullName ? `${admin.fullName} (${admin.email})` : admin.email}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                                <tr>
                                    <td></td>
                                    <td>
                                        <button type="button" onClick={handleSubmit} disabled={submitting}>
                                            {submitting ? 'Submitting...' : 'Submit Application'}
                                        </button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
            <Toaster position="bottom-center" />
        </div>
    );
}

export default ApplyPeerMentor;
