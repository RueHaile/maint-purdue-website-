import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import apiClient from '../api/client';
import { pageShell, pageBody, card, btnSecondarySm, btnDangerSm, badge, tableWrap, table, thead, thCls, tbodyDivide, tdCls } from '../styles/ui';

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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;
    if (error) return <div className="flex-1 flex items-center justify-center text-red-600">{error}</div>;

    const pending = applications.filter((app) => app.status === 'PENDING');
    const reviewed = applications.filter((app) => app.status !== 'PENDING');

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[{ to: '/', label: '← Back to Labs' }]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Applicant</th>
                                    <th className={thCls}>Lab</th>
                                    <th className={thCls}>Requested Admin</th>
                                    <th className={thCls}>Submitted</th>
                                    <th className={thCls}>Actions</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {pending.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className={`${tdCls} italic text-gray-400`}>No pending applications.</td>
                                    </tr>
                                ) : (
                                    pending.map((app) => (
                                        <tr key={app.id}>
                                            <td className={tdCls}>{app.applicant.fullName || app.applicant.email}</td>
                                            <td className={tdCls}>{app.lab.name}</td>
                                            <td className={tdCls}>{app.reviewingAdmin.email}</td>
                                            <td className={`${tdCls} text-gray-500`}>{new Date(app.createdAt).toLocaleDateString()}</td>
                                            <td className={tdCls}>
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        className={btnSecondarySm}
                                                        disabled={decidingId === app.id}
                                                        onClick={() => handleDecision(app.id, 'APPROVED')}
                                                    >
                                                        Approve
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={btnDangerSm}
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
                    </div>

                    {reviewed.length > 0 && (
                        <div className={`${card} ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th className={thCls}>Reviewed Applications</th>
                                        <th className={thCls}>Lab</th>
                                        <th className={thCls}>Status</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    {reviewed.map((app) => (
                                        <tr key={app.id}>
                                            <td className={tdCls}>{app.applicant.fullName || app.applicant.email}</td>
                                            <td className={tdCls}>{app.lab.name}</td>
                                            <td className={tdCls}>
                                                <span className={badge(app.status === 'APPROVED' ? 'green' : 'red')}>{app.status}</span>
                                            </td>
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
