import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';
import AppBanner from '../components/AppBanner';
import { EQUIPMENT_STATUS_OPTIONS, type OperationStatus } from '../types/equipment';

type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
    LOW: 'Low — cosmetic or minor issue',
    MEDIUM: 'Medium — affects normal use',
    HIGH: 'High — equipment unsafe or unusable',
};

interface LabDetails {
    id: string;
    name: string;
    equipment: EquipmentDetails[];
    userDefinedDataFields: JSON;
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: OperationStatus;
    createdAt: string;
    labId: string;
    lab?: LabDetails;
}

function ReportIncidentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [damagedParts, setDamagedParts] = useState('');
    const [severity, setSeverity] = useState<IncidentSeverity>('MEDIUM');
    const { user } = useAuth();
    const canChangeStatus = user && user.role !== 'STUDENT';

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Incident Report'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() },
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId },
    ];

    const handleSubmit = () => {
        try {
            if (!title.trim()) throw new Error('Title Required');

            const eStatus = canChangeStatus
                ? (document.getElementById(`eStatus`) as HTMLSelectElement).value
                : undefined;

            const payload = {
                equipmentId: equipmentId,
                title: title.trim(),
                description: description.trim() || undefined,
                severity: severity,
                eStatus: eStatus || undefined,
                userDefinedDataFields: damagedParts.trim() ? { 'Damaged Parts': damagedParts.trim() } : {},
            };

            console.log(payload);
            toast.promise(
                apiClient.post("/addIncidentReport/", payload),
                {
                    loading: 'Creating incident report...',
                    success: 'Successfully Created Incident Report',
                    error: (err) => err?.response?.data?.error ?? 'Failed to create incident report',
                }
            ).then(() => {
                setTitle('');
                setDescription('');
                setDamagedParts('');
                setSeverity('MEDIUM');
            }).catch(() => { });

        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Title Required');
        }
    };

    return (
        <div className="dashboard-container">
            {user && user.role !== 'STUDENT' &&
                <AppBanner></AppBanner>}

            <div>
                <div className="addLog">
                    <h2><Link to={`/equipment/${equipmentId}`}>⬅{eq.name}</Link></h2>
                    <label>{eq.name} Incident Report</label>

                    <div className="details-grid-container">
                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Equipment Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {equipmentDetails.map((row, idx) => (
                                        <tr key={`eq-${idx}`}>
                                            <td className="label-col">{row.label}</td>
                                            <td>{row.value}</td>
                                        </tr>
                                    ))}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Lab Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {labDetails.map((row, idx) => (
                                        <tr key={`lab-${idx}`}>
                                            <td className="label-col">{row.label}</td>
                                            <td>{row.value}</td>
                                        </tr>
                                    ))}
                                    {Object.entries(eq.lab?.userDefinedDataFields || {}).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                        <div className="add-form-section">
                            <div className="form-field">
                                <label htmlFor="title">Incident Report Title <span className="required-asterisk">*</span></label>
                                <input type="text" id="title" placeholder="e.g. Blade guard cracked" value={title}
                                    onChange={e => setTitle(e.target.value)} />
                            </div>
                            <div className="form-field">
                                <label htmlFor="description">Describe what occurred</label>
                                <textarea id="description" placeholder="What happened?" value={description}
                                    onChange={e => setDescription(e.target.value)} />
                            </div>
                            <div className="form-field">
                                <label htmlFor="damagedParts">Damaged Parts (optional)</label>
                                <input type="text" id="damagedParts" placeholder="e.g. Blade guard, safety switch" value={damagedParts}
                                    onChange={e => setDamagedParts(e.target.value)} />
                            </div>
                            <div className="form-field">
                                <label htmlFor="severity">Severity</label>
                                <select id="severity" value={severity} onChange={e => setSeverity(e.target.value as IncidentSeverity)}>
                                    {(Object.keys(SEVERITY_LABELS) as IncidentSeverity[]).map(key => (
                                        <option key={key} value={key}>{SEVERITY_LABELS[key]}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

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
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default ReportIncidentPage;
