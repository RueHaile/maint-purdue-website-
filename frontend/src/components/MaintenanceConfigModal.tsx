import { useState, type FormEvent } from 'react';
import { apiClient } from '../api/client';
import { INTERVAL_UNIT_OPTIONS, type IntervalUnit } from '../utils/intervalUnit';

interface MaintenanceConfigData {
    id: string;
    configName: string;
    intervalValue: number;
    intervalUnit: IntervalUnit;
    startDate: string;
}

interface MaintenanceConfigModalProps {
    equipmentId: string;
    config?: MaintenanceConfigData | null;
    onClose: () => void;
    onSuccess: () => void;
}

const todayISO = () => new Date().toISOString().slice(0, 10);

function MaintenanceConfigModal({ equipmentId, config, onClose, onSuccess }: MaintenanceConfigModalProps) {
    const isEdit = Boolean(config);

    const [configName, setConfigName] = useState(config?.configName ?? '');
    const [intervalValue, setIntervalValue] = useState(config ? String(config.intervalValue) : '');
    const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>(config?.intervalUnit ?? 'DAY');
    const [startDate, setStartDate] = useState(config ? config.startDate.slice(0, 10) : todayISO());
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            const payload = {
                configName,
                intervalValue: Number(intervalValue),
                intervalUnit,
                startDate,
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
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{isEdit ? 'Edit Maintenance Task' : 'Add Maintenance Task'}</h3>
                    <button type="button" className="modal-close-button" onClick={onClose} aria-label="Close">
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-field">
                        <label htmlFor="config-name">Task Name</label>
                        <input
                            id="config-name"
                            type="text"
                            value={configName}
                            onChange={(e) => setConfigName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-field">
                        <label htmlFor="config-interval-value">Maintenance Interval</label>
                        <div className="interval-input-row">
                            <input
                                id="config-interval-value"
                                type="number"
                                min={1}
                                value={intervalValue}
                                onChange={(e) => setIntervalValue(e.target.value)}
                                required
                            />
                            <select
                                id="config-interval-unit"
                                value={intervalUnit}
                                onChange={(e) => setIntervalUnit(e.target.value as IntervalUnit)}
                            >
                                {INTERVAL_UNIT_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="modal-field">
                        <label htmlFor="config-start-date">Start Counting From</label>
                        <input
                            id="config-start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            required
                        />
                    </div>

                    {error && <p className="discord-notify-feedback error">{error}</p>}

                    <div className="modal-actions">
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

export default MaintenanceConfigModal;
