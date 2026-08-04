import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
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
type ConfigCategory = 'PREVENTIVE' | 'INSPECTION' | 'CALIBRATION' | 'CONSUMABLE_REPLACEMENT' | 'OTHER';

const CATEGORY_LABELS: Record<ConfigCategory, string> = {
    PREVENTIVE: 'Preventive',
    INSPECTION: 'Inspection',
    CALIBRATION: 'Calibration',
    CONSUMABLE_REPLACEMENT: 'Consumable Replacement',
    OTHER: 'Other',
};

interface ScheduledTaskSummary {
    id: string;
    taskName: string;
    dueDate: string;
    status: string;
}

interface Configuration {
    id: string;
    name: string;
    description: string | null;
    category: ConfigCategory;
    active: boolean;
    notifyLabOnDue: boolean;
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

interface DataField { key: string; value: string }

const objectToFields = (obj: Record<string, unknown>): DataField[] =>
    Object.entries(obj || {}).map(([key, value]) => ({ key, value: String(value) }));

const fieldsToObject = (fields: DataField[]) =>
    Object.fromEntries(
        fields.map(f => [f.key.trim(), f.value.trim()]).filter(([key]) => key)
    );

function ConfigInfoPage() {
    const { configId } = useParams<{ configId: string }>();
    const [config, setConfig] = useState<Configuration | null>(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const { user } = useAuth();
    const canEdit = user?.role === 'ADMIN' || user?.role === 'PEER_MENTOR';

    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editCategory, setEditCategory] = useState<ConfigCategory>('OTHER');
    const [editActive, setEditActive] = useState(true);
    const [editNotify, setEditNotify] = useState(false);
    const [editStartDate, setEditStartDate] = useState('');
    const [editIntervalValue, setEditIntervalValue] = useState('');
    const [editIntervalUnit, setEditIntervalUnit] = useState<IntervalUnit>('DAYS');
    const [editDataFields, setEditDataFields] = useState<DataField[]>([]);

    const loadConfig = () => {
        if (!configId) return Promise.resolve();
        return axios.get<Configuration>(`http://localhost:3000/api/config/${configId}`)
            .then(res => {
                setConfig(res.data);
                document.title = `${res.data.name || 'Configuration'} - Details`;
            })
            .catch(err => console.error(err));
    };

    useEffect(() => {
        loadConfig().finally(() => setLoading(false));
    }, [configId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!config) return <div className="error-msg">Config not found.</div>;

    const startEditing = () => {
        setEditName(config.name);
        setEditDescription(config.description || '');
        setEditCategory(config.category || 'OTHER');
        setEditActive(config.active);
        setEditNotify(config.notifyLabOnDue);
        setEditStartDate(config.startDate ? config.startDate.slice(0, 10) : '');
        setEditIntervalValue(config.intervalValue ? String(config.intervalValue) : '');
        setEditIntervalUnit(config.intervalUnit || 'DAYS');
        setEditDataFields(objectToFields(config.userDefinedDataFields));
        setEditing(true);
    };

    const addEditDataField = () => setEditDataFields([...editDataFields, { key: '', value: '' }]);
    const removeEditDataField = (i: number) => setEditDataFields(editDataFields.filter((_, idx) => idx !== i));
    const updateEditDataField = (i: number, field: 'key' | 'value', value: string) =>
        setEditDataFields(editDataFields.map((df, idx) => idx === i ? { ...df, [field]: value } : df));

    const handleSave = () => {
        if (!editName.trim()) {
            toast.error('Config Name is required');
            return;
        }

        const scheduleFieldsFilled = [editStartDate, editIntervalValue].filter(Boolean).length;
        if (scheduleFieldsFilled > 0 && scheduleFieldsFilled < 2) {
            toast.error('Start Date and Interval must be set together');
            return;
        }

        const payload = {
            name: editName.trim(),
            description: editDescription.trim() || null,
            category: editCategory,
            active: editActive,
            notifyLabOnDue: editNotify,
            startDate: editStartDate || null,
            intervalValue: editIntervalValue ? Number(editIntervalValue) : null,
            intervalUnit: editIntervalValue ? editIntervalUnit : null,
            userDefinedDataFields: fieldsToObject(editDataFields),
        };

        toast.promise(
            apiClient.patch(`/api/config/${configId}`, payload),
            {
                loading: 'Saving...',
                success: 'Configuration updated',
                error: (err) => err?.response?.data?.error ?? 'Failed to update configuration',
            }
        ).then(() => {
            setEditing(false);
            loadConfig();
        }).catch(() => { });
    };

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
                        {!config.active && <span className="status-badge paused">Paused</span>}
                        {canEdit && !editing && (
                            <button type="button" className="add-secondary-button" onClick={startEditing}>Edit</button>
                        )}
                    </div>

                    {editing ? (
                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="editName">Config Name <span className="required-asterisk">*</span></label>
                                    <input type="text" id="editName" value={editName} onChange={e => setEditName(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="editDescription">Description</label>
                                    <textarea id="editDescription" value={editDescription} onChange={e => setEditDescription(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="editCategory">Category</label>
                                    <select id="editCategory" value={editCategory} onChange={e => setEditCategory(e.target.value as ConfigCategory)}>
                                        {(Object.keys(CATEGORY_LABELS) as ConfigCategory[]).map(key => (
                                            <option key={key} value={key}>{CATEGORY_LABELS[key]}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Schedule</span>
                                <div className="form-field">
                                    <label htmlFor="editStartDate">Start Date</label>
                                    <input type="date" id="editStartDate" value={editStartDate} onChange={e => setEditStartDate(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="editIntervalValue">Recurs Every</label>
                                    <div className="schedule-row">
                                        <input type="number" id="editIntervalValue" min={1} value={editIntervalValue}
                                            onChange={e => setEditIntervalValue(e.target.value)} />
                                        <select value={editIntervalUnit} onChange={e => setEditIntervalUnit(e.target.value as IntervalUnit)}>
                                            <option value="HOURS">Hours</option>
                                            <option value="DAYS">Days</option>
                                            <option value="WEEKS">Weeks</option>
                                            <option value="MONTHS">Months</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label>
                                        <input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)} />
                                        {' '}Active (uncheck to pause this schedule without deleting it)
                                    </label>
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Notifications</span>
                                <div className="form-field">
                                    <label>
                                        <input type="checkbox" checked={editNotify} onChange={e => setEditNotify(e.target.checked)} />
                                        {' '}Notify the lab's Discord webhook when a task from this config becomes due
                                    </label>
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Data Field(s)</span>
                                {editDataFields.map((df, i) => (
                                    <div key={i} className="data-field-row">
                                        <input type="text" placeholder="key" value={df.key}
                                            onChange={e => updateEditDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value}
                                            onChange={e => updateEditDataField(i, 'value', e.target.value)} />
                                        <button type="button" className="add-remove-button" onClick={() => removeEditDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className="add-secondary-button" onClick={addEditDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <div className="add-form-section-actions">
                                <button type="button" className="add-submit-button" onClick={handleSave}>Save Changes</button>
                                <button type="button" className="add-secondary-button" onClick={() => setEditing(false)}>Cancel</button>
                            </div>
                        </form>
                    ) : (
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
                                            <td className="label-col">Description</td>
                                            <td>{config.description || 'Not set'}</td>
                                        </tr>
                                        <tr>
                                            <td className="label-col">Category</td>
                                            <td>{CATEGORY_LABELS[config.category] || 'Other'}</td>
                                        </tr>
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
                                        <tr>
                                            <td className="label-col">Discord Notifications</td>
                                            <td>{config.notifyLabOnDue ? 'On' : 'Off'}</td>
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
                    )}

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
            <Toaster position='bottom-center' />
        </div>

    );
}

export default ConfigInfoPage;
