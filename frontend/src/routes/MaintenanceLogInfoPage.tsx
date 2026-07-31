import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';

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

    if (loading) return <div className="loading">Loading details...</div>;
    if (!log) return <div className="error-msg">Log not found.</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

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
                                    <Link to={`/equipment/${log.equipment.id}`}>← Back to Equipment</Link>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <Link to="/">← All Labs</Link>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="equipment">
                    <h2 style={{ textAlign: 'left' }}><Link to={`/equipment/${log.equipment.id}`}>⬅{log.equipment.name}</Link></h2>
                    <div className="equipment-header">
                        <h2>{log.title || 'Unnamed Maintenance Log'}</h2>
                    </div>

                    <div className="details-grid-container">
                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Maintenance Log Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="label-col">Logged By</td>
                                        <td>{log.user.fullName || log.user.email}</td>
                                    </tr>
                                    <tr>
                                        <td className="label-col">Date</td>
                                        <td>{new Date(log.createdAt).toLocaleString()}</td>
                                    </tr>
                                    {log.configuration && (
                                        <tr>
                                            <td className="label-col">Configuration</td>
                                            <td><Link to={`/configInfo/${log.configuration.id}`}>{log.configuration.name}</Link></td>
                                        </tr>
                                    )}
                                    {log.scheduledTask && (
                                        <tr>
                                            <td className="label-col">Scheduled Task</td>
                                            <td>
                                                {log.scheduledTask.taskName}{' '}
                                                <span className={`status-badge ${log.scheduledTask.status.toLowerCase()}`}>{log.scheduledTask.status}</span>
                                            </td>
                                        </tr>
                                    )}

                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(log.userDefinedDataFields || {}).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{String(value)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default MaintenanceLogInfoPage;
