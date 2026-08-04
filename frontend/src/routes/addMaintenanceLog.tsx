import { useState, useEffect, useCallback, type JSXElementConstructor, type ReactElement, type ReactNode, type ReactPortal } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import EquipmentPage from './Equipment';
import AppBanner from '../components/AppBanner';
import { EQUIPMENT_STATUS_OPTIONS, type OperationStatus } from '../types/equipment';

interface LabDetails {
    id: string;
    name: string;
    equipment: EquipmentDetails[];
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
    tasks: ScheduledTask[];
}

interface ScheduledTask {
    id: string;
    taskName: string;
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: OperationStatus;
    createdAt: string;
    labId: string;
    lab?: LabDetails;
    logs?: MaintenanceLog[];
    configs?: Configuration[];
}

interface UserDetails {
    id: string;
    email: string;
}

function AddMaintenanceLog() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [lab, setLab] = useState<LabDetails | null>();
    const [selectedConfig, setSelectedConfig] = useState<Configuration | null>();
    const [loading, setLoading] = useState(true);
    const [dataFieldCount, setDataFieldCount] = useState<number>(0);
    const [reccomendedKeys] = useState<string[]>([]);
    const [isSTSelected, setIsSTSelected] = useState<Boolean>(false);
    const [description, setDescription] = useState('');
    const [timeSpentMinutes, setTimeSpentMinutes] = useState('');
    const [partsUsed, setPartsUsed] = useState('');
    const [cost, setCost] = useState('');
    const { user } = useAuth();

    const loadEquipment = () => {
        if (!equipmentId) return Promise.resolve();
        return axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                setLab(res.data.lab);
                document.title = `${res.data.name || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err));
    };

    useEffect(() => {
        loadEquipment().finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const addDataField = () => {
        setDataFieldCount(dataFieldCount + 1)
    };

    const removeDataField = () => {
        if (dataFieldCount > 0) {
            setDataFieldCount(dataFieldCount - 1)
        }
    };

    const handleConfigSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedConfig(eq.configs?.find(config => config.id === event.target.value));
    };

    const handleSubmit = () => {
        try {
            const lnameInput = document.getElementById(`lname`) as HTMLInputElement;
            const logName = lnameInput.value.trim();

            const eStatus = (document.getElementById(`eStatus`) as HTMLInputElement).value.trim();

            const dataFields: Record<string, string> = {};
            const dataFieldInputs: HTMLInputElement[] = [];
            for (let i = 0; i < dataFieldCount; i++) {
                const key = document.getElementById(`key${i}`) as HTMLInputElement;
                const dataField = document.getElementById(`dataField${i}`) as HTMLInputElement;

                if (key && dataField) {
                    const trimmedKey = key.value.trim();
                    const trimmedDataField = dataField.value.trim();

                    dataFields[trimmedKey] = trimmedDataField;
                    dataFieldInputs.push(key, dataField);
                }
            }

            const onSuccess = () => {
                lnameInput.value = '';
                dataFieldInputs.forEach(input => input.value = '');
                setSelectedConfig(null);
                setIsSTSelected(false);
                setDescription('');
                setTimeSpentMinutes('');
                setPartsUsed('');
                setCost('');
                loadEquipment();
            };

            if (logName.localeCompare("") === 0) throw new Error("Name Required");

            const payload = {
                logName: logName,
                description: description.trim() || undefined,
                timeSpentMinutes: timeSpentMinutes || undefined,
                partsUsed: partsUsed.trim() || undefined,
                cost: cost || undefined,
                equipmentId: equipmentId,
                configId: selectedConfig?.id,
                eStatus: eStatus,
                userDefinedDataFields: dataFields,
                userId: user?.id,
                ...(isSTSelected && {
                    scheduledTaskId: (document.getElementById(`scheduledTask`) as HTMLInputElement).value.trim(),
                    scheduledTaskStatus: (document.getElementById(`tStatus`) as HTMLInputElement).value.trim(),
                }),
            };

            console.log(payload);
            toast.promise(
                apiClient.post("/addLog/", payload),
                {
                    loading: 'Creating log...',
                    success: 'Successfully Created Log',
                    error: (err) => err?.response?.data?.message ?? 'Failed to create log',
                }
            ).then(onSuccess).catch(() => { });
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Name Required');
        }
    };

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div>
                <div className="addLog">
                    <>
                        <h2><Link to={`/equipment/${equipmentId}`}>⬅{eq.name}</Link></h2>
                        <label> Change Equipment </label>
                        {lab?.equipment.map((equipment) => (
                            <p><button><Link to={`/addMaintenanceLog/${equipment.id}`}>{equipment.name}</Link></button></p>
                        ))}

                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="lname">Maintenance Log Name <span className="required-asterisk">*</span></label>
                                    <input type="text" id="lname" placeholder="e.g. Replaced air filter" />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="ldescription">Description</label>
                                    <textarea id="ldescription" placeholder="What was done?" value={description}
                                        onChange={e => setDescription(e.target.value)} />
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">What were you working on?</span>
                                <div className="form-field">
                                    <label htmlFor="configSelection">Configuration (optional)</label>
                                    <select id='configSelection' defaultValue={""} onChange={handleConfigSelectChange}>
                                        <option value="">General maintenance — not tied to a config</option>
                                        {eq.configs?.map((config) =>
                                            <option key={config.id} value={config.id}>{config.name}</option>
                                        )}
                                    </select>
                                </div>
                                {selectedConfig && (
                                    <>
                                        <div className="form-field">
                                            <label htmlFor="scheduledTask">Scheduled Task (optional)</label>
                                            <select id='scheduledTask' defaultValue="" onChange={() => { setIsSTSelected(true) }}>
                                                <option value="">No Selection</option>
                                                {selectedConfig?.tasks?.map((task) => <option key={task.id} value={task.id}>{task.taskName}</option>
                                                )}
                                            </select>
                                        </div>
                                        {isSTSelected && (
                                            <div className="form-field">
                                                <label htmlFor="tStatus">Task Status Change</label>
                                                <select id='tStatus' defaultValue="">
                                                    <option value="" disabled>Select Status</option>
                                                    <option value="COMPLETED">Complete</option>
                                                    <option value="CANCELLED">Cancel</option>
                                                    <option value="PENDING">Mark Pending</option>
                                                </select>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Details</span>
                                <div className="form-field">
                                    <label htmlFor="timeSpentMinutes">Time Spent (minutes)</label>
                                    <input type="number" id="timeSpentMinutes" min={0} placeholder="e.g. 30" value={timeSpentMinutes}
                                        onChange={e => setTimeSpentMinutes(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="partsUsed">Parts Used</label>
                                    <input type="text" id="partsUsed" placeholder="e.g. Air filter, 2x M4 bolts" value={partsUsed}
                                        onChange={e => setPartsUsed(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="cost">Cost ($)</label>
                                    <input type="number" id="cost" min={0} step="0.01" placeholder="e.g. 12.50" value={cost}
                                        onChange={e => setCost(e.target.value)} />
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Equipment Status After This Work</span>
                                <div className="form-field">
                                    <select id='eStatus' defaultValue={eq.operationStatus}>
                                        {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Data Field(s)</span>
                                {Array.from({ length: dataFieldCount }).map((_, i) => (
                                    <div key={i} className="data-field-row">
                                        <input type="text" id={`key${i}`} placeholder="key" defaultValue={reccomendedKeys[i]} />
                                        <input type="text" id={`dataField${i}`} placeholder="value" />
                                    </div>
                                ))}
                                <div className="add-form-section-actions">
                                    <button type="button" className="add-secondary-button" onClick={addDataField}>
                                        + Add Data Field
                                    </button>
                                    <button type="button" className="add-secondary-button" onClick={removeDataField}>
                                        − Remove Data Field
                                    </button>
                                </div>
                            </div>

                            <button type="button" className="add-submit-button" onClick={handleSubmit}>Add Maintenance Log</button>
                        </form>
                    </>
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default AddMaintenanceLog;