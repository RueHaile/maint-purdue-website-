import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../api/client';
import { card, input, label as lbl, btnPrimary, btnSecondarySm, btnDangerSm, muted } from '../styles/ui';

type FieldType = 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'SELECT';

const FIELD_TYPE_LABELS: Record<FieldType, string> = {
    TEXT: 'Text',
    TEXTAREA: 'Long Text',
    NUMBER: 'Number',
    DATE: 'Date',
    SELECT: 'Dropdown',
};

interface FieldDraft {
    id?: string;
    label: string;
    fieldType: FieldType;
    required: boolean;
    options: string;
}

interface FieldApi {
    id: string;
    label: string;
    fieldType: FieldType;
    required: boolean;
    options: string | null;
}

// Lets an admin build the form prospective peer mentors must fill out when
// they pick this admin as their reviewer — same editing pattern as the
// per-equipment TemplateEditor, but scoped to the logged-in admin.
function PeerMentorFormEditor() {
    const [fields, setFields] = useState<FieldDraft[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        apiClient.get<FieldApi[]>('/api/peer-mentor-applications/form')
            .then(res => {
                setFields(res.data.map(f => ({
                    id: f.id,
                    label: f.label,
                    fieldType: f.fieldType,
                    required: f.required,
                    options: f.options || '',
                })));
            })
            .catch(err => {
                console.error(err);
                toast.error('Failed to load your peer mentor application form');
            })
            .finally(() => setLoading(false));
    }, []);

    const addField = () => setFields([...fields, { label: '', fieldType: 'TEXT', required: false, options: '' }]);
    const removeField = (i: number) => setFields(fields.filter((_, idx) => idx !== i));
    const updateField = <K extends keyof FieldDraft>(i: number, key: K, value: FieldDraft[K]) =>
        setFields(fields.map((f, idx) => idx === i ? { ...f, [key]: value } : f));

    const handleSave = () => {
        for (const field of fields) {
            if (!field.label.trim()) {
                toast.error('Every field needs a label');
                return;
            }
        }

        setSaving(true);
        apiClient.put('/api/peer-mentor-applications/form', {
            fields: fields.map(f => ({
                label: f.label.trim(),
                fieldType: f.fieldType,
                required: f.required,
                options: f.fieldType === 'SELECT' ? f.options.trim() : undefined,
            })),
        })
            .then(() => toast.success('Application form saved'))
            .catch((err) => toast.error(err?.response?.data?.error ?? 'Failed to save application form'))
            .finally(() => setSaving(false));
    };

    if (loading) return <div className="text-gray-500">Loading your application form...</div>;

    return (
        <div className={`${card} max-w-2xl flex flex-col gap-6`}>
            <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold text-gray-700">Peer Mentor Application Form</span>
                <p className={`${muted} -mt-2`}>
                    Anyone who picks you as their reviewing admin will need to fill out these questions when they
                    apply. Leave empty and applicants will just submit with no extra questions.
                </p>

                {fields.map((field, i) => (
                    <div key={i} className="border border-gray-200 rounded-md p-4 flex flex-col gap-3 bg-gray-50">
                        <div className="flex justify-between items-center gap-3">
                            <strong className="text-sm text-gray-500">Question {i + 1}</strong>
                            <button type="button" className={btnDangerSm} onClick={() => removeField(i)}>Remove</button>
                        </div>
                        <div>
                            <label className={lbl}>Label <span className="text-red-600">*</span></label>
                            <input type="text" placeholder="e.g. Why do you want to be a peer mentor?" value={field.label} className={input}
                                onChange={e => updateField(i, 'label', e.target.value)} />
                        </div>
                        <div>
                            <label className={lbl}>Field Type</label>
                            <select value={field.fieldType} onChange={e => updateField(i, 'fieldType', e.target.value as FieldType)} className={input}>
                                {(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map(key => (
                                    <option key={key} value={key}>{FIELD_TYPE_LABELS[key]}</option>
                                ))}
                            </select>
                        </div>
                        {field.fieldType === 'SELECT' && (
                            <div>
                                <label className={lbl}>Options (comma-separated)</label>
                                <input type="text" placeholder="e.g. Morning, Afternoon, Evening" value={field.options} className={input}
                                    onChange={e => updateField(i, 'options', e.target.value)} />
                            </div>
                        )}
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input type="checkbox" checked={field.required}
                                onChange={e => updateField(i, 'required', e.target.checked)} />
                            Mandatory <span className="text-red-600">*</span>
                        </label>
                    </div>
                ))}

                <button type="button" className={`${btnSecondarySm} self-start`} onClick={addField}>
                    + Add Question
                </button>
            </div>

            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Form'}
            </button>
        </div>
    );
}

export default PeerMentorFormEditor;
