import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import { EQUIPMENT_STATUS_OPTIONS, type OperationStatus } from '../types/equipment';
import TemplateFieldsSection, { type TemplateFieldsHandle } from './TemplateFieldsSection';

interface ScheduledTask {
    id: string;
    taskName: string;
}

interface Configuration {
    id: string;
    name: string;
    tasks: ScheduledTask[];
}

interface EquipmentDetails {
    id: string;
    operationStatus: OperationStatus;
    configs?: Configuration[];
}

interface AddMaintenanceLogFormProps {
    equipmentId: string;
    onSuccess?: () => void;
}

function AddMaintenanceLogForm({ equipmentId, onSuccess }: AddMaintenanceLogFormProps) {
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedConfig, setSelectedConfig] = useState<Configuration | null | undefined>();
    const [dataFieldCount, setDataFieldCount] = useState<number>(0);
    const [reccomendedKeys] = useState<string[]>([]);
    const [isSTSelected, setIsSTSelected] = useState<boolean>(false);
    const { user } = useAuth();
    const templateRef = useRef<TemplateFieldsHandle>(null);

    const loadEquipment = () => {
        return axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => setEq(res.data))
            .catch(err => console.error(err));
    };

    useEffect(() => {
        setLoading(true);
        loadEquipment().finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const addDataField = () => setDataFieldCount(dataFieldCount + 1);
    const removeDataField = () => {
        if (dataFieldCount > 0) setDataFieldCount(dataFieldCount - 1);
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

            const handleSuccess = () => {
                lnameInput.value = '';
                dataFieldInputs.forEach(input => input.value = '');
                setSelectedConfig(null);
                setIsSTSelected(false);
                templateRef.current?.reset();
                loadEquipment();
                onSuccess?.();
            };

            if (logName.localeCompare("") === 0) throw new Error("Name Required");

            const templateError = templateRef.current?.validate();
            if (templateError) throw new Error(templateError);

            const payload = {
                logName: logName,
                equipmentId: equipmentId,
                configId: selectedConfig?.id,
                eStatus: eStatus,
                userDefinedDataFields: { ...dataFields, ...templateRef.current?.getValues() },
                userId: user?.id,
                ...(isSTSelected && {
                    scheduledTaskId: (document.getElementById(`scheduledTask`) as HTMLInputElement).value.trim(),
                    scheduledTaskStatus: (document.getElementById(`tStatus`) as HTMLInputElement).value.trim(),
                }),
            };

            toast.promise(
                apiClient.post("/addLog/", payload),
                {
                    loading: 'Creating log...',
                    success: 'Successfully Created Log',
                    error: (err) => err?.response?.data?.message ?? 'Failed to create log',
                }
            ).then(handleSuccess).catch(() => { });
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Name Required');
        }
    };

    return (
        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
            <div className="add-form-section">
                <div className="form-field">
                    <label htmlFor="lname">Maintenance Log Name <span className="required-asterisk">*</span></label>
                    <input type="text" id="lname" placeholder="e.g. Replaced air filter" />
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
                <span className="add-form-section-title">Equipment Status After This Work</span>
                <div className="form-field">
                    <select id='eStatus' defaultValue={eq.operationStatus}>
                        {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            <TemplateFieldsSection ref={templateRef} equipmentId={equipmentId} formType="LOG" />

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
    );
}

export default AddMaintenanceLogForm;
