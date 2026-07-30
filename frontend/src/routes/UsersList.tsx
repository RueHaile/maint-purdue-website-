import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import AppBanner from '../components/AppBanner';
import { apiClient } from '../api/client';

interface UserRow {
    id: string;
    email: string;
    role: 'ADMIN' | 'PEER_MENTOR' | 'STUDENT';
    createdAt: string;
    archiveStatus: 'ACTIVE' | 'ARCHIVED';
    _count: { logs: number };
}

function UsersList() {
    const [users, setUsers] = useState<UserRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        document.title = 'Users';
        apiClient.get<{ users: UserRow[] }>('/api/users')
            .then((res) => setUsers(res.data.users || []))
            .catch((err) => {
                console.error(err);
                setError('Failed to load users.');
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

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
                                <th>Email</th>
                                <th>Role</th>
                                <th>Maintenance Logs</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={3}>No users found.</td>
                                </tr>
                            ) : (
                                users.map((u) => (
                                    <tr key={u.id}>
                                        <td>
                                            <Link to={`/users/${u.id}`}>{u.email}</Link>
                                        </td>
                                        <td>{u.role}</td>
                                        <td>{u._count.logs}</td>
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
