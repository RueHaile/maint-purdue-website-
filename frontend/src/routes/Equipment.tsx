import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import DiscordNotifyButton from '../components/DiscordNotifyButton';
import DiscordHeaderButton from '../components/DiscordHeaderButton';
import DiscordReportButton from '../components/DiscordReportButton';
import '../App.css';

interface LabDetails {
    id: string;
    name: string;
    building: string;
    campus: string;
}

interface MaintenanceLog {
    id: string;
    description: string;
    createdAt: string;
}

interface MaintenanceConfig {
    id: string;
    maintenanceTask: string;
    maintenanceInterval: string;
    notes: string;
    scheduledTask: string;
}

interface EquipmentDetails {
    id: string;
    equipmentName: string;
    overview?: string;
    operationStatus: 'OPERATIONAL' | 'LIMITED' | 'MAINTENANCE_REQUIRED' | 'DOWN';
    dateAcquired: string;
    createdAt: string;
    labId: string;
    lab?: LabDetails;
    maintenanceLogs?: MaintenanceLog[];
    maintenanceConfigs?: MaintenanceConfig[];
}

function EquipmentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    useEffect(() => {
        if (!equipmentId) return;
        apiClient.get<EquipmentDetails>(`/equipment/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.equipmentName || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'Overview', value: eq.overview || 'No description provided.' },
        { label: 'Date Acquired', value: new Date(eq.dateAcquired).toLocaleDateString() },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() }
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Building', value: eq.lab?.building || 'N/A' },
        { label: 'Campus Location', value: eq.lab?.campus || 'N/A' },
        { label: 'Associated Lab ID', value: eq.labId }
    ];

    return (
        <div className="dashboard-container">
            <div className="Banner">
                <header>
                    Maintenance Tracker 3000
                    <button type="button" onClick={handleLogout} style={{ marginLeft: 'auto' }}>
                        Logout
                    </button>
                    <DiscordReportButton variant="maintainer" />
                    <DiscordReportButton variant="peer_mentor" />
                    <DiscordHeaderButton />
                </header>
            </div>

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
                                    <Link to={`/labs/${eq.labId}`}>← Back to Lab</Link>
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
                    <div className="equipment-header">
                        <h2>{eq.equipmentName || 'Unnamed Equipment'}</h2>
                        <p>&nbsp;&nbsp;&nbsp;&nbsp;</p>
                        <span className={`status-badge ${eq.operationStatus.toLowerCase()}`}>
                            {eq.operationStatus}
                        </span>
                        <DiscordNotifyButton
                            machineName={eq.equipmentName}
                            status={eq.operationStatus}
                            labName={eq.lab?.name || 'Unknown Lab'}
                        />
                    </div>

                    <div className="details-grid-container">
                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Equipment Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {equipmentDetails.map((row, idx) => (
                                        <tr key={`eq-${idx}`}>
                                            <td className="label-col">{row.label}</td>
                                            <td>{row.value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Lab Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {labDetails.map((row, idx) => (
                                        <tr key={`lab-${idx}`}>
                                            <td className="label-col">{row.label}</td>
                                            <td>{row.value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                   <div className="config-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Maintenance Configurations</th>
                                    <th><Link to={`/addConfig/${eq.id}`}>Add Configuration</Link></th>
                                </tr>
                                <tr>
                                    <th>Maintenance Task</th>
                                    <th> Maintenance Interval </th>
                                </tr>

                            </thead>
                            <tbody>
                                {!eq.maintenanceConfigs || eq.maintenanceConfigs.length === 0 ? (
                                    <tr>
                                        <th>No configurations have been made</th>
                                    </tr>
                                ) : (
                                    eq.maintenanceConfigs.map((config) => (
                                        <tr>
                                            <td>{config.configName}</td>
                                            <td>{config.maintenanceIntervalHours} Hours</td>
                                            {/* <td>{new Date(config.scheduledTask).toLocaleString().substring(0, 9)}</td> */}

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
                                {!eq.maintenanceLogs || eq.maintenanceLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className="no-logs">
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.maintenanceLogs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="label-col">
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>{log.description}</td>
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

export default EquipmentPage;