import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import { apiClient } from '../api/client';
import { pageShell, pageBody, card, tableWrap, table, thead, thCls, tbodyDivide, tdCls } from '../styles/ui';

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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;
    if (error) return <div className="flex-1 flex items-center justify-center text-red-600">{error}</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[{ to: '/', label: '← Back to Labs' }]} />

                <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                    <table className={table}>
                        <thead className={thead}>
                            <tr>
                                <th className={thCls}>Email</th>
                                <th className={thCls}>Role</th>
                                <th className={thCls}>Maintenance Logs</th>
                            </tr>
                        </thead>
                        <tbody className={tbodyDivide}>
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className={tdCls}>No users found.</td>
                                </tr>
                            ) : (
                                users.map((u) => (
                                    <tr key={u.id}>
                                        <td className={tdCls}>
                                            <Link to={`/users/${u.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">{u.email}</Link>
                                        </td>
                                        <td className={tdCls}>{u.role}</td>
                                        <td className={tdCls}>{u._count.logs}</td>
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
