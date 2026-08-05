import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import type { OperationStatus } from '../types/equipment';
import { formatCalendarDate } from '../utils/date';
import {
    pageShell, pageBody, card, badge, btnPrimary, btnSecondary, btnSecondarySm, btnDangerSm, input, label as lbl,
    tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2,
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
    description: string | null;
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

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!config) return <div className="flex-1 flex items-center justify-center text-red-600">Config not found.</div>;

    const startEditing = () => {
        setEditName(config.name);
        setEditDescription(config.description || '');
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
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[
                    { to: `/equipment/${config.equipment.id}`, label: '← Back to Equipment' },
                    { to: '/', label: '← All Labs' },
                ]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={`${card} flex items-center flex-wrap gap-3`}>
                        <h2 className={h2}>{config.name || 'Unnamed Configuration'}</h2>
                        {!config.active && <span className={badge('gray')}>Paused</span>}
                        {canEdit && !editing && (
                            <button type="button" className={`${btnSecondarySm} ml-auto`} onClick={startEditing}>Edit</button>
                        )}
                    </div>

                    {editing ? (
                        <form className={`${card} max-w-2xl flex flex-col gap-6`} onSubmit={(e) => e.preventDefault()}>
                            <div className="flex flex-col gap-3">
                                <div>
                                    <label htmlFor="editName" className={lbl}>Config Name <span className="text-red-600">*</span></label>
                                    <input type="text" id="editName" value={editName} onChange={e => setEditName(e.target.value)} className={input} />
                                </div>
                                <div>
                                    <label htmlFor="editDescription" className={lbl}>Description</label>
                                    <textarea id="editDescription" value={editDescription} onChange={e => setEditDescription(e.target.value)} className={input} />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <span className="text-sm font-semibold text-gray-700">Schedule</span>
                                <div>
                                    <label htmlFor="editStartDate" className={lbl}>Start Date</label>
                                    <input type="date" id="editStartDate" value={editStartDate} onChange={e => setEditStartDate(e.target.value)} className={input} />
                                </div>
                                <div>
                                    <label htmlFor="editIntervalValue" className={lbl}>Recurs Every</label>
                                    <div className="flex gap-2">
                                        <input type="number" id="editIntervalValue" min={1} value={editIntervalValue} className={`${input} flex-[2]`}
                                            onChange={e => setEditIntervalValue(e.target.value)} />
                                        <select value={editIntervalUnit} onChange={e => setEditIntervalUnit(e.target.value as IntervalUnit)} className={`${input} flex-1`}>
                                            <option value="HOURS">Hours</option>
                                            <option value="DAYS">Days</option>
                                            <option value="WEEKS">Weeks</option>
                                            <option value="MONTHS">Months</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-sm text-gray-700">
                                        <input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)} />
                                        Active (uncheck to pause this schedule without deleting it)
                                    </label>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <span className="text-sm font-semibold text-gray-700">Notifications</span>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                    <input type="checkbox" checked={editNotify} onChange={e => setEditNotify(e.target.checked)} />
                                    Notify the lab's Discord webhook when a task from this config becomes due
                                </label>
                            </div>

                            <div className="flex flex-col gap-3">
                                <span className="text-sm font-semibold text-gray-700">Data Field(s)</span>
                                {editDataFields.map((df, i) => (
                                    <div key={i} className="flex gap-2 items-center">
                                        <input type="text" placeholder="key" value={df.key} className={input}
                                            onChange={e => updateEditDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value} className={input}
                                            onChange={e => updateEditDataField(i, 'value', e.target.value)} />
                                        <button type="button" className={btnDangerSm} onClick={() => removeEditDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className={`${btnSecondarySm} self-start`} onClick={addEditDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <div className="flex gap-2">
                                <button type="button" className={btnPrimary} onClick={handleSave}>Save Changes</button>
                                <button type="button" className={btnSecondary} onClick={() => setEditing(false)}>Cancel</button>
                            </div>
                        </form>
                    ) : (
                        <div className={`${card} max-w-2xl ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th colSpan={2} className={thCls}>Configuration Details</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Description</td>
                                        <td className={tdCls}>{config.description || 'Not set'}</td>
                                    </tr>
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Start Date</td>
                                        <td className={tdCls}>{config.startDate ? formatCalendarDate(config.startDate) : 'Not set'}</td>
                                    </tr>
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Recurring Interval</td>
                                        <td className={tdCls}>
                                            {config.intervalValue && config.intervalUnit
                                                ? `Every ${config.intervalValue} ${config.intervalUnit.toLowerCase()}`
                                                : 'No recurring schedule'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className={`${tdCls} w-40 text-gray-500`}>Discord Notifications</td>
                                        <td className={tdCls}>{config.notifyLabOnDue ? 'On' : 'Off'}</td>
                                    </tr>

                                    {config && Object.entries(config.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                            <td className={tdCls}>{value}</td>
                                        </tr>
                                    ))}

                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Scheduled Tasks</th>
                                </tr>
                                <tr>
                                    <th className={thCls}>Task Name</th>
                                    <th className={thCls}>Due Date</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {!config.tasks || config.tasks.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className={`${tdCls} italic text-gray-400`}>No scheduled tasks for this configuration.</td>
                                    </tr>
                                ) : (
                                    config.tasks.map((task) => (
                                        <tr key={task.id}>
                                            <td className={tdCls}>{task.taskName}</td>
                                            <td className={tdCls}>
                                                {formatCalendarDate(task.dueDate)}
                                                {' '}
                                                <span className={badge(task.status === 'COMPLETED' ? 'green' : task.status === 'CANCELLED' ? 'red' : 'amber')}>{task.status}</span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Maintenance Logs</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {!config.logs || config.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className={tdCls}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    config.logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className={tdCls}>{log.title}</td>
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
