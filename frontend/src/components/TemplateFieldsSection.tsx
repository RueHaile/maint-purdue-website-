import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import apiClient from '../api/client';
import type { FormType } from './TemplateEditor';

type FieldType = 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'SELECT';

interface TemplateFieldApi {
    id: string;
    label: string;
    fieldType: FieldType;
    required: boolean;
    options: string | null;
}

export interface TemplateFieldsHandle {
    // Returns an error message if a required field is missing, otherwise null.
    validate: () => string | null;
    getValues: () => Record<string, string>;
    reset: () => void;
}

interface TemplateFieldsSectionProps {
    equipmentId: string;
    formType: FormType;
}

// Renders whatever custom fields an admin defined for this equipment + form
// (via the Add tab's template editor) on top of a form's fixed schema fields.
// If nothing was defined, this renders nothing and the form behaves as before.
const TemplateFieldsSection = forwardRef<TemplateFieldsHandle, TemplateFieldsSectionProps>(
    ({ equipmentId, formType }, ref) => {
        const [fields, setFields] = useState<TemplateFieldApi[]>([]);
        const [values, setValues] = useState<Record<string, string>>({});
        const [loading, setLoading] = useState(true);

        useEffect(() => {
            setLoading(true);
            apiClient.get<TemplateFieldApi[]>(`/api/template-fields/${equipmentId}/${formType}`)
                .then(res => {
                    setFields(res.data);
                    setValues({});
                })
                .catch(err => console.error(err))
                .finally(() => setLoading(false));
        }, [equipmentId, formType]);

        useImperativeHandle(ref, () => ({
            validate: () => {
                for (const field of fields) {
                    if (field.required && !(values[field.label] || '').trim()) {
                        return `"${field.label}" is required`;
                    }
                }
                return null;
            },
            getValues: () => {
                const out: Record<string, string> = {};
                for (const field of fields) {
                    const v = (values[field.label] || '').trim();
                    if (v) out[field.label] = v;
                }
                return out;
            },
            reset: () => setValues({}),
        }), [fields, values]);

        const setValue = (label: string, value: string) => setValues(prev => ({ ...prev, [label]: value }));

        if (loading || fields.length === 0) return null;

        return (
            <div className="add-form-section">
                <span className="add-form-section-title">Additional Fields for this Equipment</span>
                {fields.map(field => (
                    <div className="form-field" key={field.id}>
                        <label>
                            {field.label} {field.required && <span className="required-asterisk">*</span>}
                        </label>
                        {field.fieldType === 'TEXTAREA' && (
                            <textarea value={values[field.label] || ''} onChange={e => setValue(field.label, e.target.value)} />
                        )}
                        {field.fieldType === 'NUMBER' && (
                            <input type="number" value={values[field.label] || ''} onChange={e => setValue(field.label, e.target.value)} />
                        )}
                        {field.fieldType === 'DATE' && (
                            <input type="date" value={values[field.label] || ''} onChange={e => setValue(field.label, e.target.value)} />
                        )}
                        {field.fieldType === 'SELECT' && (
                            <select value={values[field.label] || ''} onChange={e => setValue(field.label, e.target.value)}>
                                <option value="" disabled>Choose one</option>
                                {(field.options || '').split(',').map(o => o.trim()).filter(Boolean).map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </select>
                        )}
                        {field.fieldType === 'TEXT' && (
                            <input type="text" value={values[field.label] || ''} onChange={e => setValue(field.label, e.target.value)} />
                        )}
                    </div>
                ))}
            </div>
        );
    }
);

export default TemplateFieldsSection;
