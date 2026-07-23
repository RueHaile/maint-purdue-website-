import { useState, type FormEvent } from 'react';
import { apiClient } from '../api/client';
import { INTERVAL_UNIT_OPTIONS, type IntervalUnit } from '../utils/intervalUnit';

interface ConfigurationData {
    id: string;
    name: string;
    maintenanceIntervalHours: string;
    // tasks: ScheduledTasks[];
}

interface ConfigurationModelProps {
    equipmentId: string;
    config?: ConfigurationData | null;
    onClose: () => void;
    onSuccess: () => void;
}

const todayISO = () => new Date().toISOString().slice(0, 10);

function ConfigurationModel({ equipmentId, config, onClose, onSuccess }: ConfigurationModelProps) {
    const isEdit = Boolean(config);

    const [name, setname] = useState(config?.name ?? '');
    // const [intervalValue, setIntervalValue] = useState(config ? String(config.intervalValue) : '');
    // const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>(config?.intervalUnit ?? 'DAY');
    // const [startDate, setStartDate] = useState(config ? config.startDate.slice(0, 10) : todayISO());
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            const payload = {
                name,
                // intervalValue: Number(intervalValue),
                // intervalUnit,
                // startDate,
            };
            if (isEdit && config) {
                await apiClient.patch(`/maintenance-configs/${config.id}`, payload);
            } else {
                await apiClient.post('/maintenance-configs', { equipmentId, ...payload });
            }
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            setError(`Failed to ${isEdit ? 'update' : 'add'} maintenance task. Please try again.`);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="model-overlay" onClick={onClose}>
            <div className="model-content" onClick={(e) => e.stopPropagation()}>
                <div className="model-header">
                    <h3>{isEdit ? 'Edit Maintenance Task' : 'Add Maintenance Task'}</h3>
                    <button type="button" className="model-close-button" onClick={onClose} aria-label="Close">
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="model-field">
                        <label htmlFor="config-name">Task Name</label>
                        <input
                            id="config-name"
                            type="text"
                            value={name}
                            onChange={(e) => setname(e.target.value)}
                            required
                        />
                    </div>

                    <div className="model-field">
                        <label htmlFor="config-interval-value">Maintenance Interval</label>
                        <div className="interval-input-row">
                            <input
                                id="config-interval-value"
                                type="number"
                                min={1}
                                // value={intervalValue}
                                // onChange={(e) => setIntervalValue(e.target.value)}
                                required
                            />
                            <select
                                id="config-interval-unit"
                            // value={intervalUnit}
                            // onChange={(e) => setIntervalUnit(e.target.value as IntervalUnit)}
                            >
                                {INTERVAL_UNIT_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="model-field">
                        <label htmlFor="config-start-date">Start Counting From</label>
                        <input
                            id="config-start-date"
                            type="date"
                            // value={startDate}
                            // onChange={(e) => setStartDate(e.target.value)}
                            required
                        />
                    </div>

                    {error && <p className="discord-notify-feedback error">{error}</p>}

                    <div className="model-actions">
                        <button type="submit" disabled={submitting}>
                            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Task'}
                        </button>
                        <button type="button" onClick={onClose} disabled={submitting}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ConfigurationModel;
