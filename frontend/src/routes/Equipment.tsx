import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';
import Modal from '../components/Modal';
import AddConfigForm from '../components/AddConfigForm';
import AddMaintenanceLogForm from '../components/AddMaintenanceLogForm';
import ReportIncidentForm from '../components/ReportIncidentForm';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import { EQUIPMENT_STATUS_OPTIONS, STATUS_LABELS, type OperationStatus } from '../types/equipment';
import { formatCalendarDate } from '../utils/date';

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

interface TitleEditState {
    id: string;
    title: string;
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
    intervalValue?: number | null;
    intervalUnit?: IntervalUnit | null;
    tasks: ScheduledTaskSummary[];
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

interface EditFormState {
    configId: string;
    taskId: string | null;
    taskName: string;
    dueDate: string;
    intervalValue: string;
    intervalUnit: IntervalUnit;
}

function EquipmentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [editForm, setEditForm] = useState<EditFormState | null>(null);
    const [editLog, setEditLog] = useState<TitleEditState | null>(null);
    const [editIncident, setEditIncident] = useState<TitleEditState | null>(null);
    const [statusModalOpen, setStatusModalOpen] = useState(false);
    const [activeModal, setActiveModal] = useState<'task' | 'log' | 'incident' | null>(null);
    const { user } = useAuth();
    const canManageEquipment = user?.role === 'ADMIN' || user?.role === 'PEER_MENTOR';
    // Students get equipment + lab detail only — no maintenance history or
    // incident reports here. They can only file an incident report by
    // scanning the equipment's QR code (see QRLanding / ReportIncident).
    const isStudent = user?.role === 'STUDENT';

    const loadEquipment = () => {
        if (!equipmentId) return Promise.resolve();
        return apiClient.get<EquipmentDetails>(`/api/equipment/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err));
    };

    useEffect(() => {
        loadEquipment().finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const openEditModal = (config: Configuration) => {
        const pendingTask = config.tasks?.[0];
        setEditForm({
            configId: config.id,
            taskId: pendingTask?.id ?? null,
            taskName: pendingTask?.taskName ?? config.name,
            dueDate: pendingTask ? pendingTask.dueDate.slice(0, 10) : '',
            intervalValue: config.intervalValue ? String(config.intervalValue) : '',
            intervalUnit: config.intervalUnit ?? 'DAYS',
        });
    };

    const handleEditSave = async () => {
        if (!editForm) return;
        try {
            const requests: Promise<unknown>[] = [];

            if (editForm.taskId) {
                requests.push(apiClient.patch(`/api/scheduledTask/${editForm.taskId}`, {
                    taskName: editForm.taskName,
                    dueDate: editForm.dueDate,
                }));
            }

            requests.push(apiClient.patch(`/api/config/${editForm.configId}`, {
                intervalValue: editForm.intervalValue ? Number(editForm.intervalValue) : null,
                intervalUnit: editForm.intervalValue ? editForm.intervalUnit : null,
            }));

            await Promise.all(requests);
            toast.success('Configuration updated');
            setEditForm(null);
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to update configuration');
        }
    };

    const handleDeleteConfig = async (configId: string) => {
        if (!window.confirm('Delete this maintenance configuration?')) return;
        try {
            await apiClient.delete(`/api/config/${configId}`);
            toast.success('Configuration deleted');
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to delete configuration');
        }
    };

    const handleSaveLogTitle = async () => {
        if (!editLog) return;
        try {
            await apiClient.patch(`/api/log/${editLog.id}`, { title: editLog.title });
            toast.success('Maintenance log updated');
            setEditLog(null);
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to update maintenance log');
        }
    };

    const handleDeleteLog = async (logId: string) => {
        if (!window.confirm('Delete this maintenance log?')) return;
        try {
            await apiClient.delete(`/api/log/${logId}`);
            toast.success('Maintenance log deleted');
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to delete maintenance log');
        }
    };

    const handleSaveIncidentTitle = async () => {
        if (!editIncident) return;
        try {
            await apiClient.patch(`/api/incidentReport/${editIncident.id}`, { title: editIncident.title });
            toast.success('Incident report updated');
            setEditIncident(null);
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to update incident report');
        }
    };

    const handleDeleteIncident = async (incidentId: string) => {
        if (!window.confirm('Delete this incident report?')) return;
        try {
            await apiClient.delete(`/api/incidentReport/${incidentId}`);
            toast.success('Incident report deleted');
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to delete incident report');
        }
    };

    const handleStatusChange = async (newStatus: OperationStatus) => {
        if (newStatus === eq.operationStatus) {
            setStatusModalOpen(false);
            return;
        }
        try {
            await apiClient.patch(`/api/equipment/${eq.id}`, { operationStatus: newStatus });
            toast.success('Equipment status updated');
            setStatusModalOpen(false);
            loadEquipment();
        } catch (err) {
            console.error(err);
            toast.error('Failed to update equipment status');
        }
    };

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
                            {STATUS_LABELS[eq.operationStatus]}
                        </span>
                        {canManageEquipment && (
                            <button type="button" className="change-status-button" onClick={() => setStatusModalOpen(true)}>
                                Change Status
                            </button>
                        )}
                    </div>

                    {!isStudent && (
                        <div className="equipment-actions">
                            {canManageEquipment && (
                                <button type="button" onClick={() => setActiveModal('task')}>
                                    Add Maintenance Task
                                </button>
                            )}
                            {canManageEquipment && (
                                <button type="button" onClick={() => setActiveModal('log')}>
                                    Log Maintenance
                                </button>
                            )}
                            <button type="button" onClick={() => setActiveModal('incident')}>
                                Report Incident
                            </button>
                        </div>
                    )}

                    {statusModalOpen && (
                        <div className="model-overlay">
                            <div className="model-content">
                                <div className="model-header">
                                    <h3>Change Equipment Status</h3>
                                    <button type="button" className="model-close-button" onClick={() => setStatusModalOpen(false)}>×</button>
                                </div>
                                <div className="status-choice-list">
                                    {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`status-choice-button ${opt.value.toLowerCase()} ${eq.operationStatus === opt.value ? 'selected' : ''}`}
                                            onClick={() => handleStatusChange(opt.value)}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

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

                    {!isStudent && (
                    <>
                    <div className="config-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Maintenance Task</th>
                                    <th>Maintenance Due Date</th>
                                    {canManageEquipment && <th>Actions</th>}
                                </tr>

                            </thead>
                            <tbody>
                                {!eq.configs || eq.configs.length === 0 ? (
                                    <tr>
                                        <td colSpan={canManageEquipment ? 3 : 2}>No configurations have been made</td>
                                    </tr>
                                ) : (
                                    eq.configs?.map((config) => {
                                        const nextDue = config.tasks?.[0];
                                        return (
                                            <tr key={config.id}>
                                                <td><Link to={`/configInfo/${config.id}`}>{config.name}</Link></td>
                                                <td className="label-col">{nextDue ? formatCalendarDate(nextDue.dueDate) : 'No schedule'}</td>
                                                {canManageEquipment && (
                                                    <td>
                                                        <div className="config-actions">
                                                            <button type="button" onClick={() => openEditModal(config)}>Edit</button>
                                                            <button type="button" className="delete-config-button" onClick={() => handleDeleteConfig(config.id)}>Delete</button>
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

                    {editForm && (
                        <div className="model-overlay">
                            <div className="model-content">
                                <div className="model-header">
                                    <h3>Edit Maintenance Configuration</h3>
                                    <button type="button" className="model-close-button" onClick={() => setEditForm(null)}>×</button>
                                </div>

                                {editForm.taskId && (
                                    <>
                                        <div className="model-field">
                                            <label>Task Name</label>
                                            <input
                                                type="text"
                                                value={editForm.taskName}
                                                onChange={(e) => setEditForm({ ...editForm, taskName: e.target.value })}
                                            />
                                        </div>
                                        <div className="model-field">
                                            <label>Due Date</label>
                                            <input
                                                type="date"
                                                value={editForm.dueDate}
                                                onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                                            />
                                        </div>
                                    </>
                                )}

                                <div className="model-field">
                                    <label>Recurring Interval (governs future due dates)</label>
                                    <div className="interval-input-row">
                                        <input
                                            type="number"
                                            min={1}
                                            placeholder="e.g. 30"
                                            value={editForm.intervalValue}
                                            onChange={(e) => setEditForm({ ...editForm, intervalValue: e.target.value })}
                                        />
                                        <select
                                            value={editForm.intervalUnit}
                                            onChange={(e) => setEditForm({ ...editForm, intervalUnit: e.target.value as IntervalUnit })}
                                        >
                                            <option value="HOURS">Hours</option>
                                            <option value="DAYS">Days</option>
                                            <option value="WEEKS">Weeks</option>
                                            <option value="MONTHS">Months</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="model-actions">
                                    <button type="button" onClick={handleEditSave}>Save</button>
                                    <button type="button" onClick={() => setEditForm(null)}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="logs-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Maintenance Log</th>
                                    <th>Date Logged</th>
                                    {canManageEquipment && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.logs || eq.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={canManageEquipment ? 3 : 2}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.logs.map((log) => (
                                        <tr key={log.id}>
                                            <td><Link to={`/logInfo/${log.id}`}>{log.title}</Link></td>
                                            <td className="label-col">
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            {canManageEquipment && (
                                                <td>
                                                    <div className="config-actions">
                                                        <button type="button" onClick={() => setEditLog({ id: log.id, title: log.title })}>Edit</button>
                                                        <button type="button" className="delete-config-button" onClick={() => handleDeleteLog(log.id)}>Delete</button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {editLog && (
                        <div className="model-overlay">
                            <div className="model-content">
                                <div className="model-header">
                                    <h3>Edit Maintenance Log</h3>
                                    <button type="button" className="model-close-button" onClick={() => setEditLog(null)}>×</button>
                                </div>
                                <div className="model-field">
                                    <label>Title</label>
                                    <input
                                        type="text"
                                        value={editLog.title}
                                        onChange={(e) => setEditLog({ ...editLog, title: e.target.value })}
                                    />
                                </div>
                                <div className="model-actions">
                                    <button type="button" onClick={handleSaveLogTitle}>Save</button>
                                    <button type="button" onClick={() => setEditLog(null)}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="logs-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Incident Report</th>
                                    <th>Date Reported</th>
                                    {canManageEquipment && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.incidentReports || eq.incidentReports.length === 0 ? (
                                    <tr>
                                        <td colSpan={canManageEquipment ? 3 : 2}>
                                            No Incident Reports recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.incidentReports.map((incidentReport) => (
                                        <tr key={incidentReport.id}>
                                            <td><Link to={`/incidentInfo/${incidentReport.id}`}>{incidentReport.title}</Link></td>
                                            <td className="label-col">
                                                {new Date(incidentReport.createdAt).toLocaleDateString()}
                                            </td>
                                            {canManageEquipment && (
                                                <td>
                                                    <div className="config-actions">
                                                        <button type="button" onClick={() => setEditIncident({ id: incidentReport.id, title: incidentReport.title })}>Edit</button>
                                                        <button type="button" className="delete-config-button" onClick={() => handleDeleteIncident(incidentReport.id)}>Delete</button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {editIncident && (
                        <div className="model-overlay">
                            <div className="model-content">
                                <div className="model-header">
                                    <h3>Edit Incident Report</h3>
                                    <button type="button" className="model-close-button" onClick={() => setEditIncident(null)}>×</button>
                                </div>
                                <div className="model-field">
                                    <label>Title</label>
                                    <input
                                        type="text"
                                        value={editIncident.title}
                                        onChange={(e) => setEditIncident({ ...editIncident, title: e.target.value })}
                                    />
                                </div>
                                <div className="model-actions">
                                    <button type="button" onClick={handleSaveIncidentTitle}>Save</button>
                                    <button type="button" onClick={() => setEditIncident(null)}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeModal === 'task' && (
                        <Modal title="Add Maintenance Task" onClose={() => setActiveModal(null)}>
                            <AddConfigForm equipmentId={eq.id} onSuccess={() => { setActiveModal(null); loadEquipment(); }} />
                        </Modal>
                    )}
                    {activeModal === 'log' && (
                        <Modal title="Log Maintenance" onClose={() => setActiveModal(null)}>
                            <AddMaintenanceLogForm equipmentId={eq.id} onSuccess={() => { setActiveModal(null); loadEquipment(); }} />
                        </Modal>
                    )}
                    {activeModal === 'incident' && (
                        <Modal title="Report Incident" onClose={() => setActiveModal(null)}>
                            <ReportIncidentForm equipmentId={eq.id} onSuccess={() => { setActiveModal(null); loadEquipment(); }} />
                        </Modal>
                    )}
                    </>
                    )}
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default EquipmentPage;