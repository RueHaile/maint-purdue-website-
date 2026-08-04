import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import { EQUIPMENT_STATUS_OPTIONS, type OperationStatus } from '../types/equipment';
import TemplateFieldsSection, { type TemplateFieldsHandle } from './TemplateFieldsSection';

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

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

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
        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
            <div className="add-form-section">
                <div className="form-field">
                    <label htmlFor="title">Incident Report Title <span className="required-asterisk">*</span></label>
                    <input type="text" id="title" placeholder="e.g. Blade guard cracked" value={title}
                        onChange={e => setTitle(e.target.value)} />
                </div>
                <div className="form-field">
                    <label htmlFor="damagedParts">Damaged Parts (optional)</label>
                    <input type="text" id="damagedParts" placeholder="e.g. Blade guard, safety switch" value={damagedParts}
                        onChange={e => setDamagedParts(e.target.value)} />
                </div>
            </div>

            <div className="add-form-section">
                <span className="add-form-section-title">Data Field(s)</span>
                {Array.from({ length: dataFieldCount }).map((_, i) => (
                    <div key={i} className="data-field-row">
                        <input type="text" id={`key${i}`} placeholder="key" />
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

            <TemplateFieldsSection ref={templateRef} equipmentId={equipmentId} formType="INCIDENT" />

            {canChangeStatus && (
                <div className="add-form-section">
                    <span className="add-form-section-title">Equipment Status Change</span>
                    <div className="form-field">
                        <select id='eStatus' defaultValue={eq.operationStatus}>
                            {EQUIPMENT_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            <button type="button" className="add-submit-button" onClick={handleSubmit}>Post Incident Report</button>
        </form>
    );
}

export default ReportIncidentForm;
