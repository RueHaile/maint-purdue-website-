import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppBanner from '../components/AppBanner';
import DiscordNotifyButton from '../components/DiscordNotifyButton';
import LogMaintenanceModel from '../components/LogMaintenanceModel';
import IncidentReportModel from '../components/IncidentReportModel';
import UpdateStatusModel from '../components/UpdateStatusModel';
import MaintenanceConfigModel from '../components/MaintenanceConfigModel';
import type { OperationStatus } from '../utils/statusColor';
import { INTERVAL_UNIT_LABEL, type IntervalUnit } from '../utils/intervalUnit';
import axios from 'axios';
import '../App.css';

interface LabDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface MaintenanceLog {
    id: string;
    logName: string;
    createdAt: string;
    config: { id: string; name: string } | null;
}

interface Configuration {
    id: string;
    name: string;
    maintenanceIntervalHours: string;
    tasks: ScheduledTasks[];
}

interface ScheduledTasks {
    id: string;
    taskName: String;
    status: 'PENDING' | 'COMPLETED' | 'CANCELLED'
}



interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: 'OPERATIONAL' | 'LIMITED' | 'MAINTENANCE_REQUIRED' | 'DOWN';
    createdAt: string;
    labId: string;
    lab: LabDetails;
    maintenanceLogs?: MaintenanceLog[];
    maintenanceConfigs?: Configuration[];
}

type ActiveModel = 'log' | 'incidentReport' | 'status' | null;

function EquipmentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeModel, setActiveModel] = useState<ActiveModel>(null);
    const [configModelOpen, setConfigModelOpen] = useState(false);
    const [editingConfig, setEditingConfig] = useState<Configuration | null>(null);
    const isAdmin = true;
    const canManage = true;

    const fetchEquipment = useCallback(() => {
        if (!equipmentId) return;
        return apiClient.get<EquipmentDetails>(`/api/equipment/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    useEffect(() => {
        setLoading(true);
        fetchEquipment();
    }, [fetchEquipment]);

    // useEffect(() => {
    //     if (!equipmentId) return;
    //     axios.get<EquipmentDetails>(`http://localhost:3000/api/equipment/${equipmentId}`)
    //         .then(res => {
    //             setEq(res.data);
    //             document.title = `${res.data.name || 'Equipment'} - Details`;
    //         })
    //         .catch(err => console.error(err))
    //         .finally(() => setLoading(false));
    // }, [equipmentId]);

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
            <div className="Banner">
                <Link to="/">Maintenance Tracker 3000</Link>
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
                        <h2>{eq.name || 'Unnamed Equipment'}</h2>
                        <p>&nbsp;&nbsp;&nbsp;&nbsp;</p>
                        <span className={`status-badge ${eq.operationStatus.toLowerCase()}`}>
                            {eq.operationStatus}
                        </span>
                    </div>

                    <div className="equipment-actions">
                        {canManage && (
                            <button type="button" onClick={() => setActiveModel('log')}>
                                Log Maintenance
                            </button>
                        )}
                        <button type="button" onClick={() => setActiveModel('incidentReport')}>
                            Report Incident
                        </button>
                        {canManage && (
                            <button type="button" onClick={() => setActiveModel('status')}>
                                Update Status
                            </button>
                        )}
                        {/* {isAdmin && (
                            <button type="button" className="qr-download" onClick={handleDownloadQr}>
                                Download QR Code
                            </button>
                        )} */}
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
                                    {isAdmin && <th colSpan={2}>Maintenance Configurations</th>}
                                    {!isAdmin && <th>Maintenance Configurations</th>}
                                    <th><Link to={`/addConfig/${eq.id}`}>Add Configuration</Link></th>
                                </tr>
                                <tr>
                                    <th>Maintenance Task</th>
                                    <th> Maintenance Interval </th>
                                    {isAdmin && <th>Actions</th>}
                                </tr>

                            </thead>
                            <tbody>
                                {!eq.maintenanceConfigs || eq.maintenanceConfigs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>No configurations have been made</td>
                                    </tr>
                                ) : (
                                    eq.maintenanceConfigs.map((config) => (
                                        <tr>
                                            <td>{config.name}</td>
                                            <td>{config.maintenanceIntervalHours} Hours</td>
                                            {isAdmin && (
                                                <td>
                                                    <div className="config-actions">
                                                        <button type="button" onClick={() => setEditingConfig(config)}>
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="delete-config-button"
                                                        // onClick={() => handleDeleteConfig(config)}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                            {/* <td>{(config.tasks).filter()[0]}</td> Show next pending scheduled task date in table*/}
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
                                    <th><Link to={`/addMaintenanceLog/${eq.id}`}>Add Maintenance Log</Link></th>
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.maintenanceLogs || eq.maintenanceLogs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.maintenanceLogs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="label-col">
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>{log.logName}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {activeModel === 'log' && eq.maintenanceConfigs && (
                <LogMaintenanceModel
                    equipmentId={eq.id}
                    configs={eq.maintenanceConfigs}
                    onClose={() => setActiveModel(null)}
                    onSuccess={fetchEquipment}
                />
            )}
            {activeModel === 'incidentReport' && (
                <IncidentReportModel
                    equipmentId={eq.id}
                    onClose={() => setActiveModel(null)}
                    onSuccess={fetchEquipment}
                />
            )}
            {configModelOpen && (
                <MaintenanceConfigModel
                    equipmentId={eq.id}
                    onClose={() => setConfigModelOpen(false)}
                    onSuccess={fetchEquipment}
                />
            )}
            {editingConfig && (
                <MaintenanceConfigModel
                    equipmentId={eq.id}
                    config={editingConfig}
                    onClose={() => setEditingConfig(null)}
                    onSuccess={fetchEquipment}
                />
            )}
        </div>
    );
}

export default EquipmentPage;