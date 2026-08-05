import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import { pageShell, pageBody, card, badge, tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2 } from '../styles/ui';

interface EquipmentRef {
    id: string;
    name: string;
    labId: string;
}

interface UserRef {
    id: string;
    email: string;
    fullName?: string | null;
}

interface ScheduledTaskRef {
    id: string;
    taskName: string;
    dueDate: string;
    status: string;
}

interface ConfigurationRef {
    id: string;
    name: string;
}

interface LogDetails {
    id: string;
    title: string;
    userDefinedDataFields: Record<string, unknown>;
    createdAt: string;
    user: UserRef;
    equipment: EquipmentRef;
    scheduledTask: ScheduledTaskRef | null;
    configuration: ConfigurationRef | null;
}

function MaintenanceLogInfoPage() {
    const { logId } = useParams<{ logId: string }>();
    const [log, setLog] = useState<LogDetails | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!logId) return;
        axios.get<LogDetails>(`http://localhost:3000/api/log/${logId}`)
            .then(res => {
                setLog(res.data);
                document.title = `${res.data.title || 'Maintenance Log'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [logId]);

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!log) return <div className="flex-1 flex items-center justify-center text-red-600">Log not found.</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[
                    { to: `/equipment/${log.equipment.id}`, label: '← Back to Equipment' },
                    { to: '/', label: '← All Labs' },
                ]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={card}>
                        <h2 className={h2}>{log.title || 'Unnamed Maintenance Log'}</h2>
                    </div>

                    <div className={`${card} max-w-2xl ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Maintenance Log Details</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                <tr>
                                    <td className={`${tdCls} w-40 text-gray-500`}>Logged By</td>
                                    <td className={tdCls}>{log.user.fullName || log.user.email}</td>
                                </tr>
                                <tr>
                                    <td className={`${tdCls} w-40 text-gray-500`}>Date</td>
                                    <td className={tdCls}>{new Date(log.createdAt).toLocaleString()}</td>
                                </tr>
                                {log.configuration && (
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Configuration</td>
                                        <td className={tdCls}><Link to={`/configInfo/${log.configuration.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">{log.configuration.name}</Link></td>
                                    </tr>
                                )}
                                {log.scheduledTask && (
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Scheduled Task</td>
                                        <td className={tdCls}>
                                            {log.scheduledTask.taskName}{' '}
                                            <span className={badge(log.scheduledTask.status === 'COMPLETED' ? 'green' : log.scheduledTask.status === 'CANCELLED' ? 'red' : 'amber')}>{log.scheduledTask.status}</span>
                                        </td>
                                    </tr>
                                )}

                                {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                {Object.entries(log.userDefinedDataFields || {}).map(([key, value]) => (
                                    <tr key={key}>
                                        <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                        <td className={tdCls}>{String(value)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default MaintenanceLogInfoPage;
