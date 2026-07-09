import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppBanner from '../components/AppBanner';
import DiscordNotifyButton from '../components/DiscordNotifyButton';
import LogMaintenanceModal from '../components/LogMaintenanceModal';
import ReportIssueModal from '../components/ReportIssueModal';
import UpdateStatusModal from '../components/UpdateStatusModal';
import MaintenanceConfigModal from '../components/MaintenanceConfigModal';
import type { OperationStatus } from '../utils/statusColor';
import { INTERVAL_UNIT_LABEL, type IntervalUnit } from '../utils/intervalUnit';
import '../App.css';

interface LabDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface MaintenanceLog {
    id: string;
    workPerformed: string;
    performedBy: string;
    maintenanceDate: string;
    notes: string | null;
    partsUsed: string[];
    createdAt: string;
    config: { id: string; configName: string } | null;
}

interface MaintenanceConfig {
    id: string;
    configName: string;
    intervalValue: number;
    intervalUnit: IntervalUnit;
    startDate: string;
    nextMaintenanceDue: string | null;
}

interface IssueReport {
    id: string;
    issueDescription: string;
    reportedBy: string;
    reportedDate: string;
    frequency: string;
    stillUsable: boolean;
    notes: string | null;
    status: 'OPEN' | 'RESOLVED';
}

interface StatusHistoryEntry {
    id: string;
    oldStatus: OperationStatus;
    newStatus: OperationStatus;
    reason: string | null;
    reportedBy: string;
    statusDate: string;
}

interface EquipmentDetails {
    id: string;
    equipmentName: string;
    overview?: string;
    operationStatus: OperationStatus;
    color: 'GREEN' | 'YELLOW' | 'RED';
    dateAcquired: string;
    createdAt: string;
    lastMaintenanceDate: string | null;
    nextMaintenanceDue: string | null;
    labId: string;
    lab: LabDetails;
    maintenanceLogs?: MaintenanceLog[];
    maintenanceConfigs?: MaintenanceConfig[];
    issueReports?: IssueReport[];
    statusHistories?: StatusHistoryEntry[];
}

type ActiveModal = 'log' | 'issue' | 'status' | null;

function EquipmentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeModal, setActiveModal] = useState<ActiveModal>(null);
    const [configModalOpen, setConfigModalOpen] = useState(false);
    const [editingConfig, setEditingConfig] = useState<MaintenanceConfig | null>(null);
    const { user } = useAuth();

    const canManage = user?.role === 'ADMIN' || user?.role === 'PEER_MENTOR';
    const isAdmin = user?.role === 'ADMIN';

    const fetchEquipment = useCallback(() => {
        if (!equipmentId) return;
        return apiClient.get<EquipmentDetails>(`/equipment/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.equipmentName || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    useEffect(() => {
        setLoading(true);
        fetchEquipment();
    }, [fetchEquipment]);

    const handleDownloadQr = async () => {
        if (!eq) return;
        try {
            const res = await apiClient.get(`/equipment/${eq.id}/qr`, { responseType: 'blob' });
            const url = URL.createObjectURL(res.data as Blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${eq.equipmentName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.png`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteConfig = async (config: MaintenanceConfig) => {
        if (!window.confirm(`Delete maintenance task "${config.configName}"?`)) return;
        try {
            await apiClient.delete(`/maintenance-configs/${config.id}`);
            fetchEquipment();
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'Overview', value: eq.overview || 'No description provided.' },
        { label: 'Date Acquired', value: new Date(eq.dateAcquired).toLocaleDateString() },
        {
            label: 'Last Maintenance',
            value: eq.lastMaintenanceDate ? new Date(eq.lastMaintenanceDate).toLocaleDateString() : 'Never',
        },
        {
            label: 'Next Maintenance Due',
            value: eq.nextMaintenanceDue ? (
                <>
                    {new Date(eq.nextMaintenanceDue).toLocaleDateString()}
                    {new Date(eq.nextMaintenanceDue) < new Date() && <span className="overdue-badge">OVERDUE</span>}
                </>
            ) : 'No schedule configured',
        },
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId }
    ];

    return (
        <div className="dashboard-container">
            <AppBanner />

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
                        <span className={`color-dot ${eq.color.toLowerCase()}`} style={{ marginLeft: 10 }} />
                        <DiscordNotifyButton
                            machineName={eq.equipmentName}
                            status={eq.operationStatus}
                            labName={eq.lab?.name || 'Unknown Lab'}
                        />
                    </div>

                    <div className="equipment-actions">
                        {canManage && (
                            <button type="button" onClick={() => setActiveModal('log')}>
                                Log Maintenance
                            </button>
                        )}
                        <button type="button" onClick={() => setActiveModal('issue')}>
                            Report Intermittent Issue
                        </button>
                        {canManage && (
                            <button type="button" onClick={() => setActiveModal('status')}>
                                Update Status
                            </button>
                        )}
                        {isAdmin && (
                            <button type="button" className="qr-download" onClick={handleDownloadQr}>
                                Download QR Code
                            </button>
                        )}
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
                        <div className="config-header">
                            <h3>Maintenance Configurations</h3>
                            {isAdmin && (
                                <button
                                    type="button"
                                    className="add-config-button"
                                    onClick={() => setConfigModalOpen(true)}
                                    aria-label="Add maintenance task"
                                >
                                    +
                                </button>
                            )}
                        </div>
                        <table>
                            <thead>
                                <tr>
                                    <th>Maintenance Task</th>
                                    <th>Maintenance Interval</th>
                                    <th>Next Due</th>
                                    {isAdmin && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.maintenanceConfigs || eq.maintenanceConfigs.length === 0 ? (
                                    <tr>
                                        <td colSpan={isAdmin ? 4 : 3}>No configurations have been made</td>
                                    </tr>
                                ) : (
                                    eq.maintenanceConfigs.map((config) => {
                                        const configOverdue = config.nextMaintenanceDue
                                            ? new Date(config.nextMaintenanceDue) < new Date()
                                            : false;
                                        return (
                                            <tr key={config.id}>
                                                <td>{config.configName}</td>
                                                <td>{config.intervalValue} {INTERVAL_UNIT_LABEL[config.intervalUnit]}</td>
                                                <td>
                                                    {config.nextMaintenanceDue
                                                        ? new Date(config.nextMaintenanceDue).toLocaleDateString()
                                                        : 'No schedule configured'}
                                                    {configOverdue && <span className="overdue-badge">OVERDUE</span>}
                                                </td>
                                                {isAdmin && (
                                                    <td>
                                                        <div className="config-actions">
                                                            <button type="button" onClick={() => setEditingConfig(config)}>
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="delete-config-button"
                                                                onClick={() => handleDeleteConfig(config)}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {eq.issueReports && eq.issueReports.length > 0 && (
                        <div className="open-issues-panel">
                            <h3>Open Issue Reports</h3>
                            {eq.issueReports.map((issue) => (
                                <div className="issue-row" key={issue.id}>
                                    <span>
                                        {issue.issueDescription} — {issue.frequency}, {issue.stillUsable ? 'still usable' : 'not usable'}
                                        {' '}(reported by {issue.reportedBy} on {new Date(issue.reportedDate).toLocaleDateString()})
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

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
                                                {new Date(log.maintenanceDate).toLocaleDateString()}
                                            </td>
                                            <td>
                                                {log.config ? `[${log.config.configName}] ` : ''}
                                                {log.workPerformed} — {log.performedBy}
                                                {log.partsUsed.length > 0 && ` (Parts: ${log.partsUsed.join(', ')})`}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {eq.statusHistories && eq.statusHistories.length > 0 && (
                        <div className="logs-container">
                            <table className="full-width-table">
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Status History</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {eq.statusHistories.map((entry) => (
                                        <tr key={entry.id}>
                                            <td className="label-col">
                                                {new Date(entry.statusDate).toLocaleDateString()}
                                            </td>
                                            <td>
                                                {entry.oldStatus} → {entry.newStatus} ({entry.reportedBy}
                                                {entry.reason ? `: ${entry.reason}` : ''})
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {activeModal === 'log' && eq.maintenanceConfigs && (
                <LogMaintenanceModal
                    equipmentId={eq.id}
                    configs={eq.maintenanceConfigs}
                    onClose={() => setActiveModal(null)}
                    onSuccess={fetchEquipment}
                />
            )}
            {activeModal === 'issue' && (
                <ReportIssueModal
                    equipmentId={eq.id}
                    onClose={() => setActiveModal(null)}
                    onSuccess={fetchEquipment}
                />
            )}
            {activeModal === 'status' && (
                <UpdateStatusModal
                    equipmentId={eq.id}
                    onClose={() => setActiveModal(null)}
                    onSuccess={fetchEquipment}
                />
            )}
            {configModalOpen && (
                <MaintenanceConfigModal
                    equipmentId={eq.id}
                    onClose={() => setConfigModalOpen(false)}
                    onSuccess={fetchEquipment}
                />
            )}
            {editingConfig && (
                <MaintenanceConfigModal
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
