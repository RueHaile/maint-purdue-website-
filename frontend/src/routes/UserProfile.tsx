import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import { apiClient } from '../api/client';
import { pageShell, pageBody, card, badge, tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2 } from '../styles/ui';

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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;
    if (error) return <div className="flex-1 flex items-center justify-center text-red-600">{error}</div>;
    if (!userDetails) return <div className="flex-1 flex items-center justify-center text-red-600">User not found.</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[{ to: '/users', label: '← Back to Users' }]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={`${card} flex items-center flex-wrap gap-3`}>
                        <h2 className={h2}>{userDetails.email}</h2>
                        <span className={badge('indigo')}>{userDetails.role}</span>
                    </div>

                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Date</th>
                                    <th className={thCls}>Maintenance Log</th>
                                    <th className={thCls}>Equipment</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {userDetails.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className={`${tdCls} italic text-gray-400`}>
                                            No maintenance logs recorded for this user.
                                        </td>
                                    </tr>
                                ) : (
                                    userDetails.logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className={`${tdCls} text-gray-500`}>
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className={tdCls}>{log.title}</td>
                                            <td className={tdCls}>
                                                <Link to={`/equipment/${log.equipment.id}`} className="text-indigo-600 hover:text-indigo-700">{log.equipment.name}</Link>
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
