import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import apiClient from '../api/client';
import { pageShell, pageBody, card, input, label as lbl, btnPrimary, h1, muted } from '../styles/ui';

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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[{ to: '/', label: '← Back to Labs' }]} />

                <div className="flex-1 flex flex-col gap-4 min-w-0">
                    <h2 className={h1}>Apply to be a Peer Mentor</h2>

                    {application && application.status === 'PENDING' && (
                        <p className={muted}>
                            Your application for <strong className="text-gray-700">{application.lab.name}</strong> (reviewed by{' '}
                            {application.reviewingAdmin.email}) is still pending review.
                        </p>
                    )}

                    {application && application.status === 'DENIED' && (
                        <p className={muted}>
                            Your previous application for <strong className="text-gray-700">{application.lab.name}</strong> was denied.
                            You may submit a new application below.
                        </p>
                    )}

                    {application && application.status === 'APPROVED' && (
                        <p className={muted}>Your application was approved — you're now a Peer Mentor.</p>
                    )}

                    {(!application || application.status !== 'PENDING') && (
                        <div className={`${card} max-w-md flex flex-col gap-4`}>
                            <div>
                                <label className={lbl}>Lab</label>
                                <select value={selectedLabId} onChange={(e) => setSelectedLabId(e.target.value)} className={input}>
                                    <option value="" disabled>Select a lab</option>
                                    {labs.map((lab) => (
                                        <option key={lab.id} value={lab.id}>{lab.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className={lbl}>Admin</label>
                                <select value={selectedAdminId} onChange={(e) => setSelectedAdminId(e.target.value)} className={input}>
                                    <option value="" disabled>Select an admin</option>
                                    {admins.map((admin) => (
                                        <option key={admin.id} value={admin.id}>
                                            {admin.fullName ? `${admin.fullName} (${admin.email})` : admin.email}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSubmit} disabled={submitting}>
                                {submitting ? 'Submitting...' : 'Submit Application'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <Toaster position="bottom-center" />
        </div>
    );
}

export default ApplyPeerMentor;
