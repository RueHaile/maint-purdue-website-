import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import { useAuth } from '../context/authContext';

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

interface Configuration {
    id: string;
    name: string;
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: 'OPERATIONAL' | 'LIMITED' | 'MAINTENANCE_REQUIRED' | 'DOWN';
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

function EquipmentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const canManageEquipment = user?.role === 'ADMIN' || user?.role === 'PEER_MENTOR';

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/equipment/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() }
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId }
    ];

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
                        <h2>{eq.name || 'Unnamed Equipment'}</h2>
                        <p>&nbsp;&nbsp;&nbsp;&nbsp;</p>
                        <span className={`status-badge ${eq.operationStatus.toLowerCase()}`}>
                            {eq.operationStatus}
                        </span>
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

                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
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
                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.lab.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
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
                                    <th>{canManageEquipment && <Link to={`/addConfig/${eq.id}`}>Add Configuration</Link>}</th>
                                </tr>
                                <tr>
                                    <th>Maintenance Task</th>
                                    <th> Maintenance Interval </th>
                                </tr>

                            </thead>
                            <tbody>
                                {!eq.configs || eq.configs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>No configurations have been made</td>
                                    </tr>
                                ) : (
                                    eq.configs?.map((config) => (
                                        <tr>
                                            <td><Link to={`/configInfo/${config.id}`}>{config.name}</Link></td>
                                            {/* <td>{config.maintenanceIntervalHours} Hours</td> */}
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
                                    <th>Maintenance Logs</th>
                                    <th style={{ textAlign: 'right' }}>{canManageEquipment && <Link to={`/addMaintenanceLog/${eq.id}`}>Add Maintenance Log</Link>}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.logs || eq.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.logs.map((log) => (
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

                    <div className="logs-container">
                        <table className="full-width-table">
                            <thead>
                                <tr>
                                    <th>Incident Reports</th>
                                    <th style={{ textAlign: 'right' }}><Link to={`/reportIncident/${eq.id}`}> Add Incident Report</Link></th>
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.incidentReports || eq.incidentReports.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>
                                            No Incident Reports recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.incidentReports.map((incidentReport) => (
                                        <tr key={incidentReport.id}>
                                            <td className="label-col">
                                                {new Date(incidentReport.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>{incidentReport.title}</td>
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