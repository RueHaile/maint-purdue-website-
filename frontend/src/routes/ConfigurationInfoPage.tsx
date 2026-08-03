import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import type { OperationStatus } from '../types/equipment';

interface LabDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface MaintenanceLog {
    id: string;
    title: string;
    createdAt: string;
}

type IntervalUnit = 'HOURS' | 'DAYS' | 'WEEKS' | 'MONTHS';

interface ScheduledTaskSummary {
    id: string;
    taskName: string;
    dueDate: string;
    status: string;
}

interface Configuration {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    startDate: string | null;
    intervalValue: number | null;
    intervalUnit: IntervalUnit | null;
    tasks: ScheduledTaskSummary[];
    equipment: EquipmentDetails;
    logs: MaintenanceLog[]
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: OperationStatus;
    createdAt: string;
    labId: string;
    lab: LabDetails;
    logs?: MaintenanceLog[];
    configs?: Configuration[];
    incidentReports: IncidentReport[];
}

interface IncidentReport {
    id: string;
    title: string;
    createdAt: string;
}

function ConfigInfoPage() {
    // const { equipmentId } = useParams<{ equipmentId: string }>();
    const { configId } = useParams<{ configId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [config, setConfig] = useState<Configuration | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!configId) return;
        axios.get<Configuration>(`http://localhost:3000/api/config/${configId}`)
            .then(res => {
                setConfig(res.data);

                document.title = `${res.data.name || 'Configuration'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [configId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!config) return <div className="error-msg">Config not found.</div>;

    // const equipmentDetails = [
    //     { label: 'Equipment ID', value: eq.id },
    //     { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() }
    // ];

    // const labDetails = [
    //     { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
    //     { label: 'Associated Lab ID', value: eq.labId }
    // ];

    return (
        <><div className="dashboard-container">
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
                                    <Link to={`/labs/${config.equipment.labId}`}>← Back to Lab</Link>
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
                    <h2 style={{ textAlign: 'left' }}><Link to={`/equipment/${config.equipment.id}`}>⬅{config.equipment.name}</Link></h2>
                    <div className="equipment-header">
                        <h2>{config.name || 'Unnamed Configuration'}</h2>
                        <p>&nbsp;&nbsp;&nbsp;&nbsp;</p>
                    </div>

                    <div className="details-grid-container">
                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Configuration Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="label-col">Start Date</td>
                                        <td>{config.startDate ? new Date(config.startDate).toLocaleDateString() : 'Not set'}</td>
                                    </tr>
                                    <tr>
                                        <td className="label-col">Recurring Interval</td>
                                        <td>
                                            {config.intervalValue && config.intervalUnit
                                                ? `Every ${config.intervalValue} ${config.intervalUnit.toLowerCase()}`
                                                : 'No recurring schedule'}
                                        </td>
                                    </tr>

                                    {config && Object.entries(config.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
                                        </tr>
                                    ))}

                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="logs-container">
                        <table className="full-width-table">
                            <thead>
                                <tr>
                                    <th colSpan={2}>Scheduled Tasks</th>
                                </tr>
                                <tr>
                                    <th>Task Name</th>
                                    <th>Due Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {!config.tasks || config.tasks.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className="no-logs">No scheduled tasks for this configuration.</td>
                                    </tr>
                                ) : (
                                    config.tasks.map((task) => (
                                        <tr key={task.id}>
                                            <td>{task.taskName}</td>
                                            <td>
                                                {new Date(task.dueDate).toLocaleDateString()}
                                                {' '}
                                                <span className={`status-badge ${task.status.toLowerCase()}`}>{task.status}</span>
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
                                    <th colSpan={2}>Maintenance Logs</th>
                                </tr>
                            </thead>
                            <tbody>
                                {!config.logs || config.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    config.logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="label-col">
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>{log.title}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div></>

    );
}

export default ConfigInfoPage;