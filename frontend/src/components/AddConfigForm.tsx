import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../api/client';
import TemplateFieldsSection, { type TemplateFieldsHandle } from './TemplateFieldsSection';
import { input, label as lbl, btnPrimary, btnSecondarySm, muted } from '../styles/ui';

interface AddConfigFormProps {
    equipmentId: string;
    onSuccess?: () => void;
}

function AddConfigForm({ equipmentId, onSuccess }: AddConfigFormProps) {
    const [dataFieldCount, setDataFieldCount] = useState<number>(0);
    const [reccomendedKeys] = useState<string[]>([]);
    const [notifyLabOnDue, setNotifyLabOnDue] = useState(false);
    const templateRef = useRef<TemplateFieldsHandle>(null);

    const addDataField = () => setDataFieldCount(dataFieldCount + 1);
    const removeDataField = () => {
        if (dataFieldCount > 0) setDataFieldCount(dataFieldCount - 1);
    };

    const handleSubmit = () => {
        const cnameInput = document.getElementById(`cname`) as HTMLInputElement;
        const configName = cnameInput.value.trim();

        const startDateInput = document.getElementById(`startDate`) as HTMLInputElement;
        const intervalValueInput = document.getElementById(`intervalValue`) as HTMLInputElement;
        const intervalUnitInput = document.getElementById(`intervalUnit`) as HTMLSelectElement;

        if (!configName) {
            toast.error('Config Name is required');
            return;
        }

        // A recurring schedule is optional, but if any of the three fields are
        // filled in, require all three so we don't end up half-configured.
        const scheduleFieldsFilled = [startDateInput.value, intervalValueInput.value].filter(Boolean).length;
        if (scheduleFieldsFilled > 0 && scheduleFieldsFilled < 2) {
            toast.error('Start Date and Interval must be set together');
            return;
        }

        const templateError = templateRef.current?.validate();
        if (templateError) {
            toast.error(templateError);
            return;
        }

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

        const payload = {
            configName: configName,
            notifyLabOnDue: notifyLabOnDue,
            equipmentId: equipmentId,
            userDefinedDataFields: { ...dataFields, ...templateRef.current?.getValues() },
            startDate: startDateInput.value || undefined,
            intervalValue: intervalValueInput.value || undefined,
            intervalUnit: intervalValueInput.value ? intervalUnitInput.value : undefined,
        };

        toast.promise(
            apiClient.post("/addConfig/", payload),
            {
                loading: 'Creating config...',
                success: 'Successfully Created Config',
                error: (err) => err?.response?.data?.message ?? 'Failed to create config',
            }
        ).then(() => {
            cnameInput.value = '';
            startDateInput.value = '';
            intervalValueInput.value = '';
            dataFieldInputs.forEach(input => input.value = '');
            setNotifyLabOnDue(false);
            templateRef.current?.reset();
            onSuccess?.();
        }).catch(() => { });
    };

    return (
        <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
            <div>
                <label htmlFor="cname" className={lbl}>Config Name <span className="text-red-600">*</span></label>
                <input type="text" id="cname" placeholder="e.g. Filter Replacement" className={input} />
            </div>

            <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-gray-700">Schedule</span>
                <p className={muted}>Optional — set together for a recurring schedule, or leave both blank for a one-off configuration.</p>
                <div>
                    <label htmlFor="startDate" className={lbl}>Start Date</label>
                    <input type="date" id="startDate" className={input} />
                </div>
                <div>
                    <label htmlFor="intervalValue" className={lbl}>Recurs Every</label>
                    <div className="flex gap-2">
                        <input type="number" id="intervalValue" min={1} placeholder="e.g. 30" className={`${input} flex-[2]`} />
                        <select id="intervalUnit" defaultValue="DAYS" className={`${input} flex-1`}>
                            <option value="HOURS">Hours</option>
                            <option value="DAYS">Days</option>
                            <option value="WEEKS">Weeks</option>
                            <option value="MONTHS">Months</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-gray-700">Notifications</span>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={notifyLabOnDue}
                        onChange={e => setNotifyLabOnDue(e.target.checked)} />
                    Notify the lab's Discord webhook when a task from this config becomes due
                </label>
            </div>

            <TemplateFieldsSection ref={templateRef} equipmentId={equipmentId} formType="TASK" />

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

            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSubmit}>Add Configuration</button>
        </form>
    );
}

export default AddConfigForm;
