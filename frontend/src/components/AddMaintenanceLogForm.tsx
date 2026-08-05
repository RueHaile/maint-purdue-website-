import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import { EQUIPMENT_STATUS_OPTIONS, type OperationStatus } from '../types/equipment';
import TemplateFieldsSection, { type TemplateFieldsHandle } from './TemplateFieldsSection';
import { input, label as lbl, btnPrimary, btnSecondarySm } from '../styles/ui';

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

    if (loading) return <div className="text-gray-500">Loading details...</div>;
    if (!eq) return <div className="text-red-600">Equipment not found.</div>;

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
        <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
            <div>
                <label htmlFor="lname" className={lbl}>Maintenance Log Name <span className="text-red-600">*</span></label>
                <input type="text" id="lname" placeholder="e.g. Replaced air filter" className={input} />
            </div>

            <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-gray-700">What were you working on?</span>
                <div>
                    <label htmlFor="configSelection" className={lbl}>Configuration (optional)</label>
                    <select id='configSelection' defaultValue={""} onChange={handleConfigSelectChange} className={input}>
                        <option value="">General maintenance — not tied to a config</option>
                        {eq.configs?.map((config) =>
                            <option key={config.id} value={config.id}>{config.name}</option>
                        )}
                    </select>
                </div>
                {selectedConfig && (
                    <>
                        <div>
                            <label htmlFor="scheduledTask" className={lbl}>Scheduled Task (optional)</label>
                            <select id='scheduledTask' defaultValue="" onChange={() => { setIsSTSelected(true) }} className={input}>
                                <option value="">No Selection</option>
                                {selectedConfig?.tasks?.map((task) => <option key={task.id} value={task.id}>{task.taskName}</option>
                                )}
                            </select>
                        </div>
                        {isSTSelected && (
                            <div>
                                <label htmlFor="tStatus" className={lbl}>Task Status Change</label>
                                <select id='tStatus' defaultValue="" className={input}>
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

            <div>
                <label htmlFor="eStatus" className={lbl}>Equipment Status After This Work</label>
                <select id='eStatus' defaultValue={eq.operationStatus} className={input}>
                    {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            </div>

            <TemplateFieldsSection ref={templateRef} equipmentId={equipmentId} formType="LOG" />

            <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-gray-700">Data Field(s)</span>
                {Array.from({ length: dataFieldCount }).map((_, i) => (
                    <div key={i} className="flex gap-2 items-center">
                        <input type="text" id={`key${i}`} placeholder="key" defaultValue={reccomendedKeys[i]} className={input} />
                        <input type="text" id={`dataField${i}`} placeholder="value" className={input} />
                    </div>
                ))}
                <div className="flex gap-2">
                    <button type="button" className={btnSecondarySm} onClick={addDataField}>
                        + Add Data Field
                    </button>
                    <button type="button" className={btnSecondarySm} onClick={removeDataField}>
                        − Remove Data Field
                    </button>
                </div>
            </div>

            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSubmit}>Add Maintenance Log</button>
        </form>
    );
}

export default AddMaintenanceLogForm;
