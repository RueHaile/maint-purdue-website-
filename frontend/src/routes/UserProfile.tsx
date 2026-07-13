import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppBanner from '../components/AppBanner';
import '../App.css';

interface EquipmentRef {
    id: string;
    equipmentName: string;
    labId: string;
}

interface MaintenanceLogEntry {
    id: string;
    workPerformed: string;
    maintenanceDate: string;
    notes: string | null;
    partsUsed: string[];
    equipment: EquipmentRef;
}

interface IssueReportedEntry {
    id: string;
    issueDescription: string;
    reportedDate: string;
    status: 'OPEN' | 'RESOLVED';
    equipment: EquipmentRef;
}

interface IssueResolvedEntry {
    id: string;
    issueDescription: string;
    resolvedAt: string | null;
    equipment: EquipmentRef;
}

interface StatusHistoryEntry {
    id: string;
    oldStatus: string;
    newStatus: string;
    reason: string | null;
    statusDate: string;
    equipment: EquipmentRef;
}

interface UserDetails {
    id: number;
    name: string | null;
    email: string;
    role: 'ADMIN' | 'PEER_MENTOR' | 'STUDENT';
    maintenanceLogs: MaintenanceLogEntry[];
    issueReportsReported: IssueReportedEntry[];
    issueReportsResolved: IssueResolvedEntry[];
    statusHistories: StatusHistoryEntry[];
}

function UserProfile() {
    const { userId } = useParams<{ userId: string }>();
    const { user: currentUser } = useAuth();
    const [profile, setProfile] = useState<UserDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const isOwnProfile = String(currentUser?.id) === userId;

    const fetchUser = useCallback(() => {
        if (!userId) return;
        setLoading(true);
        apiClient
            .get<{ user: UserDetails }>(`/users/${userId}`)
            .then((res) => {
                setProfile(res.data.user);
                setError(null);
            })
            .catch((err) => {
                console.error(err);
                setError('Failed to load user profile.');
            })
            .finally(() => setLoading(false));
    }, [userId]);

    useEffect(() => {
        document.title = 'User Profile';
        fetchUser();
    }, [fetchUser]);

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;
    if (!profile) return <div className="error-msg">User not found.</div>;

    return (
        <div className="dashboard-container">
            <AppBanner />

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>Navigation</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    <Link to="/">← Back to Dashboard</Link>
                                </td>
                            </tr>
                            {currentUser?.role === 'ADMIN' && (
                                <tr>
                                    <td>
                                        <Link to="/users">← Back to Users List</Link>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="equipment">
                    <h2>{isOwnProfile ? 'My Profile' : (profile.name || profile.email)}</h2>

                    <div className="details-card">
                        <table>
                            <thead>
                                <tr>
                                    <th colSpan={2}>User Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="label-col">Name</td>
                                    <td>{profile.name || '(No name)'}</td>
                                </tr>
                                <tr>
                                    <td className="label-col">Email</td>
                                    <td>{profile.email}</td>
                                </tr>
                                <tr>
                                    <td className="label-col">Role</td>
                                    <td>{profile.role}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div className="logs-container">
                        <table className="full-width-table">
                            <thead>
                                <tr>
                                    <th colSpan={2}>Maintenance Performed</th>
                                </tr>
                            </thead>
                            <tbody>
                                {profile.maintenanceLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>No maintenance logged by this user.</td>
                                    </tr>
                                ) : (
                                    profile.maintenanceLogs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="label-col">
                                                {new Date(log.maintenanceDate).toLocaleDateString()}
                                            </td>
                                            <td>
                                                <Link to={`/equipment/${log.equipment.id}`}>{log.equipment.equipmentName}</Link>
                                                {': '}{log.workPerformed}
                                                {log.partsUsed.length > 0 && ` (Parts: ${log.partsUsed.join(', ')})`}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="logs-container">
                        <table className="full-width-table">
                            <thead>
                                <tr>
                                    <th colSpan={2}>Issues Reported</th>
                                </tr>
                            </thead>
                            <tbody>
                                {profile.issueReportsReported.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>No issues reported by this user.</td>
                                    </tr>
                                ) : (
                                    profile.issueReportsReported.map((issue) => (
                                        <tr key={issue.id}>
                                            <td className="label-col">
                                                {new Date(issue.reportedDate).toLocaleDateString()}
                                            </td>
                                            <td>
                                                <Link to={`/equipment/${issue.equipment.id}`}>{issue.equipment.equipmentName}</Link>
                                                {': '}{issue.issueDescription}
                                                {' '}
                                                <span className={`status-badge ${issue.status.toLowerCase()}`}>{issue.status}</span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {profile.issueReportsResolved.length > 0 && (
                        <div className="logs-container">
                            <table className="full-width-table">
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Issues Resolved</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {profile.issueReportsResolved.map((issue) => (
                                        <tr key={issue.id}>
                                            <td className="label-col">
                                                {issue.resolvedAt ? new Date(issue.resolvedAt).toLocaleDateString() : '—'}
                                            </td>
                                            <td>
                                                <Link to={`/equipment/${issue.equipment.id}`}>{issue.equipment.equipmentName}</Link>
                                                {': '}{issue.issueDescription}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {profile.statusHistories.length > 0 && (
                        <div className="logs-container">
                            <table className="full-width-table">
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Status Changes Reported</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {profile.statusHistories.map((entry) => (
                                        <tr key={entry.id}>
                                            <td className="label-col">
                                                {new Date(entry.statusDate).toLocaleDateString()}
                                            </td>
                                            <td>
                                                <Link to={`/equipment/${entry.equipment.id}`}>{entry.equipment.equipmentName}</Link>
                                                {': '}{entry.oldStatus} → {entry.newStatus}
                                                {entry.reason ? ` (${entry.reason})` : ''}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default UserProfile;
