import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import Modal from '../components/Modal';
import AddConfigForm from '../components/AddConfigForm';
import AddMaintenanceLogForm from '../components/AddMaintenanceLogForm';
import ReportIncidentForm from '../components/ReportIncidentForm';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import {
    EQUIPMENT_STATUS_OPTIONS, STATUS_LABELS, STATUS_BADGE_COLORS, STATUS_TILE_COLORS, type OperationStatus,
} from '../types/equipment';
import { formatCalendarDate } from '../utils/date';
import {
    pageShell, pageBody, card, badge, btnPrimary, btnSecondary, btnSecondarySm, btnDangerSm, input, label as lbl,
    tableWrap, table, thead, thCls, tbodyDivide, tdCls, modalOverlay, modalContent, h2, h3,
} from '../styles/ui';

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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!eq) return <div className="flex-1 flex items-center justify-center text-red-600">Equipment not found.</div>;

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
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[
                    { to: `/labs/${eq.labId}`, label: '← Back to Lab' },
                    { to: '/', label: '← All Labs' },
                ]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={`${card} flex items-center flex-wrap gap-3`}>
                        <h2 className={h2}>{eq.name || 'Unnamed Equipment'}</h2>
                        <span className={badge(STATUS_BADGE_COLORS[eq.operationStatus])}>
                            {STATUS_LABELS[eq.operationStatus]}
                        </span>
                        {canManageEquipment && (
                            <button type="button" className={`${btnSecondary} ml-auto`} onClick={() => setStatusModalOpen(true)}>
                                Change Status
                            </button>
                        )}
                    </div>

                    {!isStudent && (
                        <div className="flex gap-3 flex-wrap">
                            {canManageEquipment && (
                                <button type="button" className={btnPrimary} onClick={() => setActiveModal('task')}>
                                    Add Maintenance Task
                                </button>
                            )}
                            {canManageEquipment && (
                                <button type="button" className={btnPrimary} onClick={() => setActiveModal('log')}>
                                    Log Maintenance
                                </button>
                            )}
                            <button type="button" className={btnPrimary} onClick={() => setActiveModal('incident')}>
                                Report Incident
                            </button>
                        </div>
                    )}

                    {statusModalOpen && (
                        <div className={modalOverlay}>
                            <div className={modalContent}>
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <h3 className={h3}>Change Equipment Status</h3>
                                    <button type="button" className="text-gray-400 hover:text-gray-600 text-xl leading-none" onClick={() => setStatusModalOpen(false)}>×</button>
                                </div>
                                <div className="flex flex-col gap-2">
                                    {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`rounded-md px-4 py-3 text-sm font-semibold text-left text-white ${STATUS_TILE_COLORS[opt.value]} ${eq.operationStatus === opt.value ? 'ring-2 ring-offset-2 ring-gray-400' : ''}`}
                                            onClick={() => handleStatusChange(opt.value)}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col md:flex-row gap-4">
                        <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th colSpan={2} className={thCls}>Equipment Details</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    {equipmentDetails.map((row, idx) => (
                                        <tr key={`eq-${idx}`}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{row.label}</td>
                                            <td className={tdCls}>{row.value}</td>
                                        </tr>
                                    ))}

                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                            <td className={tdCls}>{value}</td>
                                        </tr>
                                    ))}

                                </tbody>
                            </table>
                        </div>

                        <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th colSpan={2} className={thCls}>Lab Details</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    {labDetails.map((row, idx) => (
                                        <tr key={`lab-${idx}`}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{row.label}</td>
                                            <td className={tdCls}>{row.value}</td>
                                        </tr>
                                    ))}
                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.lab.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                            <td className={tdCls}>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {!isStudent && (
                    <>
                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Maintenance Task</th>
                                    <th className={thCls}>Maintenance Due Date</th>
                                    {canManageEquipment && <th className={thCls}>Actions</th>}
                                </tr>

                            </thead>
                            <tbody className={tbodyDivide}>
                                {!eq.configs || eq.configs.length === 0 ? (
                                    <tr>
                                        <td colSpan={canManageEquipment ? 3 : 2} className={tdCls}>No configurations have been made</td>
                                    </tr>
                                ) : (
                                    eq.configs?.map((config) => {
                                        const nextDue = config.tasks?.[0];
                                        return (
                                            <tr key={config.id}>
                                                <td className={tdCls}><Link to={`/configInfo/${config.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">{config.name}</Link></td>
                                                <td className={`${tdCls} text-gray-500`}>{nextDue ? formatCalendarDate(nextDue.dueDate) : 'No schedule'}</td>
                                                {canManageEquipment && (
                                                    <td className={tdCls}>
                                                        <div className="flex gap-2">
                                                            <button type="button" className={btnSecondarySm} onClick={() => openEditModal(config)}>Edit</button>
                                                            <button type="button" className={btnDangerSm} onClick={() => handleDeleteConfig(config.id)}>Delete</button>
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
                        <div className={modalOverlay}>
                            <div className={modalContent}>
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <h3 className={h3}>Edit Maintenance Configuration</h3>
                                    <button type="button" className="text-gray-400 hover:text-gray-600 text-xl leading-none" onClick={() => setEditForm(null)}>×</button>
                                </div>

                                <div className="flex flex-col gap-3">
                                    {editForm.taskId && (
                                        <>
                                            <div>
                                                <label className={lbl}>Task Name</label>
                                                <input
                                                    type="text"
                                                    value={editForm.taskName}
                                                    onChange={(e) => setEditForm({ ...editForm, taskName: e.target.value })}
                                                    className={input}
                                                />
                                            </div>
                                            <div>
                                                <label className={lbl}>Due Date</label>
                                                <input
                                                    type="date"
                                                    value={editForm.dueDate}
                                                    onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                                                    className={input}
                                                />
                                            </div>
                                        </>
                                    )}

                                    <div>
                                        <label className={lbl}>Recurring Interval (governs future due dates)</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="number"
                                                min={1}
                                                placeholder="e.g. 30"
                                                value={editForm.intervalValue}
                                                onChange={(e) => setEditForm({ ...editForm, intervalValue: e.target.value })}
                                                className={`${input} flex-[2]`}
                                            />
                                            <select
                                                value={editForm.intervalUnit}
                                                onChange={(e) => setEditForm({ ...editForm, intervalUnit: e.target.value as IntervalUnit })}
                                                className={`${input} flex-1`}
                                            >
                                                <option value="HOURS">Hours</option>
                                                <option value="DAYS">Days</option>
                                                <option value="WEEKS">Weeks</option>
                                                <option value="MONTHS">Months</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 mt-2">
                                        <button type="button" className={btnPrimary} onClick={handleEditSave}>Save</button>
                                        <button type="button" className={btnSecondary} onClick={() => setEditForm(null)}>Cancel</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Maintenance Log</th>
                                    <th className={thCls}>Date Logged</th>
                                    {canManageEquipment && <th className={thCls}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {!eq.logs || eq.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={canManageEquipment ? 3 : 2} className={tdCls}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className={tdCls}><Link to={`/logInfo/${log.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">{log.title}</Link></td>
                                            <td className={`${tdCls} text-gray-500`}>
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            {canManageEquipment && (
                                                <td className={tdCls}>
                                                    <div className="flex gap-2">
                                                        <button type="button" className={btnSecondarySm} onClick={() => setEditLog({ id: log.id, title: log.title })}>Edit</button>
                                                        <button type="button" className={btnDangerSm} onClick={() => handleDeleteLog(log.id)}>Delete</button>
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
                        <div className={modalOverlay}>
                            <div className={modalContent}>
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <h3 className={h3}>Edit Maintenance Log</h3>
                                    <button type="button" className="text-gray-400 hover:text-gray-600 text-xl leading-none" onClick={() => setEditLog(null)}>×</button>
                                </div>
                                <div className="mb-4">
                                    <label className={lbl}>Title</label>
                                    <input
                                        type="text"
                                        value={editLog.title}
                                        onChange={(e) => setEditLog({ ...editLog, title: e.target.value })}
                                        className={input}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <button type="button" className={btnPrimary} onClick={handleSaveLogTitle}>Save</button>
                                    <button type="button" className={btnSecondary} onClick={() => setEditLog(null)}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Incident Report</th>
                                    <th className={thCls}>Date Reported</th>
                                    {canManageEquipment && <th className={thCls}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {!eq.incidentReports || eq.incidentReports.length === 0 ? (
                                    <tr>
                                        <td colSpan={canManageEquipment ? 3 : 2} className={tdCls}>
                                            No Incident Reports recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.incidentReports.map((incidentReport) => (
                                        <tr key={incidentReport.id}>
                                            <td className={tdCls}><Link to={`/incidentInfo/${incidentReport.id}`} className="text-indigo-600 hover:text-indigo-700 font-medium">{incidentReport.title}</Link></td>
                                            <td className={`${tdCls} text-gray-500`}>
                                                {new Date(incidentReport.createdAt).toLocaleDateString()}
                                            </td>
                                            {canManageEquipment && (
                                                <td className={tdCls}>
                                                    <div className="flex gap-2">
                                                        <button type="button" className={btnSecondarySm} onClick={() => setEditIncident({ id: incidentReport.id, title: incidentReport.title })}>Edit</button>
                                                        <button type="button" className={btnDangerSm} onClick={() => handleDeleteIncident(incidentReport.id)}>Delete</button>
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
                        <div className={modalOverlay}>
                            <div className={modalContent}>
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <h3 className={h3}>Edit Incident Report</h3>
                                    <button type="button" className="text-gray-400 hover:text-gray-600 text-xl leading-none" onClick={() => setEditIncident(null)}>×</button>
                                </div>
                                <div className="mb-4">
                                    <label className={lbl}>Title</label>
                                    <input
                                        type="text"
                                        value={editIncident.title}
                                        onChange={(e) => setEditIncident({ ...editIncident, title: e.target.value })}
                                        className={input}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <button type="button" className={btnPrimary} onClick={handleSaveIncidentTitle}>Save</button>
                                    <button type="button" className={btnSecondary} onClick={() => setEditIncident(null)}>Cancel</button>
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