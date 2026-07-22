import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppBanner from '../components/AppBanner';
import '../App.css';

interface UserListItem {
    id: number;
    name: string | null;
    email: string;
    role: 'ADMIN' | 'PEER_MENTOR' | 'STUDENT';
    _count: {
        maintenanceLogs: number;
        incidentReportsReported: number;
        incidentReportsResolved: number;
        statusHistories: number;
    };
}

function UsersList() {
    const { user } = useAuth();
    const [users, setUsers] = useState<UserListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        document.title = 'Users List';
        apiClient
            .get<{ users: UserListItem[] }>('/users')
            .then((res) => setUsers(res.data.users || []))
            .catch((err) => {
                console.error(err);
                setError('Failed to load users.');
            })
            .finally(() => setLoading(false));
    }, []);

    if (user?.role !== 'ADMIN') {
        return <Navigate to="/" replace />;
    }

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <AppBanner />

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/">← Back to Dashboard</Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
                </div>

                <div className="equipment">
                    <h2>Users List</h2>
                    <table className="full-width-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Maintenance Logs</th>
                                <th>Issues Reported</th>
                                <th>Issues Resolved</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={6}>No users found.</td>
                                </tr>
                            ) : (
                                users.map((u) => (
                                    <tr key={u.id}>
                                        <td>
                                            <Link to={`/users/${u.id}`}>{u.name || '(No name)'}</Link>
                                        </td>
                                        <td>{u.email}</td>
                                        <td>{u.role}</td>
                                        <td>{u._count.maintenanceLogs}</td>
                                        <td>{u._count.incidentReportsReported}</td>
                                        <td>{u._count.incidentReportsResolved}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default UsersList;
