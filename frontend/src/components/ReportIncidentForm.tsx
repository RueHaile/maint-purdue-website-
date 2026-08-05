import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import { EQUIPMENT_STATUS_OPTIONS, type OperationStatus } from '../types/equipment';
import TemplateFieldsSection, { type TemplateFieldsHandle } from './TemplateFieldsSection';
import { input, label as lbl, btnPrimary, btnSecondarySm } from '../styles/ui';

interface EquipmentDetails {
    id: string;
    operationStatus: OperationStatus;
}

interface ReportIncidentFormProps {
    equipmentId: string;
    onSuccess?: () => void;
}

function ReportIncidentForm({ equipmentId, onSuccess }: ReportIncidentFormProps) {
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');
    const [damagedParts, setDamagedParts] = useState('');
    const [dataFieldCount, setDataFieldCount] = useState<number>(0);
    const { user } = useAuth();
    const canChangeStatus = user && user.role !== 'STUDENT';
    const templateRef = useRef<TemplateFieldsHandle>(null);

    useEffect(() => {
        setLoading(true);
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => setEq(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="text-gray-500">Loading details...</div>;
    if (!eq) return <div className="text-red-600">Equipment not found.</div>;

    const addDataField = () => setDataFieldCount(dataFieldCount + 1);
    const removeDataField = () => {
        if (dataFieldCount > 0) setDataFieldCount(dataFieldCount - 1);
    };

    const handleSubmit = () => {
        try {
            if (!title.trim()) throw new Error('Title Required');

            const templateError = templateRef.current?.validate();
            if (templateError) throw new Error(templateError);

            const eStatus = canChangeStatus
                ? (document.getElementById(`eStatus`) as HTMLSelectElement).value
                : undefined;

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

            if (damagedParts.trim()) {
                dataFields['Damaged Parts'] = damagedParts.trim();
            }

            const payload = {
                equipmentId: equipmentId,
                title: title.trim(),
                eStatus: eStatus || undefined,
                userDefinedDataFields: { ...dataFields, ...templateRef.current?.getValues() },
            };

            toast.promise(
                apiClient.post("/addIncidentReport/", payload),
                {
                    loading: 'Creating incident report...',
                    success: 'Successfully Created Incident Report',
                    error: (err) => err?.response?.data?.error ?? 'Failed to create incident report',
                }
            ).then(() => {
                setTitle('');
                setDamagedParts('');
                dataFieldInputs.forEach(input => input.value = '');
                templateRef.current?.reset();
                onSuccess?.();
            }).catch(() => { });

        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Title Required');
        }
    };

    return (
        <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
            <div className="flex flex-col gap-3">
                <div>
                    <label htmlFor="title" className={lbl}>Incident Report Title <span className="text-red-600">*</span></label>
                    <input type="text" id="title" placeholder="e.g. Blade guard cracked" value={title}
                        onChange={e => setTitle(e.target.value)} className={input} />
                </div>
                <div>
                    <label htmlFor="damagedParts" className={lbl}>Damaged Parts (optional)</label>
                    <input type="text" id="damagedParts" placeholder="e.g. Blade guard, safety switch" value={damagedParts}
                        onChange={e => setDamagedParts(e.target.value)} className={input} />
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-gray-700">Data Field(s)</span>
                {Array.from({ length: dataFieldCount }).map((_, i) => (
                    <div key={i} className="flex gap-2 items-center">
                        <input type="text" id={`key${i}`} placeholder="key" className={input} />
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

            <TemplateFieldsSection ref={templateRef} equipmentId={equipmentId} formType="INCIDENT" />

            {canChangeStatus && (
                <div>
                    <label htmlFor="eStatus" className={lbl}>Equipment Status Change</label>
                    <select id='eStatus' defaultValue={eq.operationStatus} className={input}>
                        {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            )}

            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSubmit}>Post Incident Report</button>
        </form>
    );
}

export default ReportIncidentForm;
