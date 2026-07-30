import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../App.css';
import AppBanner from '../components/AppBanner';
import { apiClient } from '../api/client';

interface EquipmentRef {
    id: string;
    name: string;
}

interface MaintenanceLog {
    id: string;
    title: string;
    createdAt: string;
    equipment: EquipmentRef;
}

interface UserDetails {
    id: string;
    email: string;
    role: 'ADMIN' | 'PEER_MENTOR' | 'STUDENT';
    createdAt: string;
    archiveStatus: 'ACTIVE' | 'ARCHIVED';
    logs: MaintenanceLog[];
}

function UserProfile() {
    const { userId } = useParams<{ userId: string }>();
    const [userDetails, setUserDetails] = useState<UserDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userId) return;
        apiClient.get<{ user: UserDetails }>(`/api/users/${userId}`)
            .then((res) => {
                setUserDetails(res.data.user);
                document.title = `${res.data.user.email} - Maintenance Logs`;
            })
            .catch((err) => {
                console.error(err);
                setError('Failed to load user.');
            })
            .finally(() => setLoading(false));
    }, [userId]);

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;
    if (!userDetails) return <div className="error-msg">User not found.</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/users">← Back to Users</Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
                </div>

                <div className="equipment">
                    <div className="equipment-header">
                        <h2>{userDetails.email}</h2>
                        <p>&nbsp;&nbsp;&nbsp;&nbsp;</p>
                        <span className="status-badge operational">{userDetails.role}</span>
                    </div>

                    <div className="logs-container">
                        <table className="full-width-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Maintenance Log</th>
                                    <th>Equipment</th>
                                </tr>
                            </thead>
                            <tbody>
                                {userDetails.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="no-logs">
                                            No maintenance logs recorded for this user.
                                        </td>
                                    </tr>
                                ) : (
                                    userDetails.logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="label-col">
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>{log.title}</td>
                                            <td>
                                                <Link to={`/equipment/${log.equipment.id}`}>{log.equipment.name}</Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default UserProfile;
