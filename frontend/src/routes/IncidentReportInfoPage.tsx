import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';
import { useAuth } from '../context/authContext';

type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH';
type IncidentStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
};

const STATUS_LABELS: Record<IncidentStatus, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
};

interface EquipmentRef {
    id: string;
    name: string;
    labId: string;
}

interface UserRef {
    id: string;
    email: string;
    fullName?: string | null;
}

interface IncidentReportDetails {
    id: string;
    title: string;
    description: string | null;
    severity: IncidentSeverity;
    status: IncidentStatus;
    resolutionNotes: string | null;
    resolvedAt: string | null;
    userDefinedDataFields: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
    user: UserRef;
    equipment: EquipmentRef;
    resolvedBy: UserRef | null;
}

function IncidentReportInfoPage() {
    const { incidentId } = useParams<{ incidentId: string }>();
    const [report, setReport] = useState<IncidentReportDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [editingStatus, setEditingStatus] = useState(false);
    const [statusDraft, setStatusDraft] = useState<IncidentStatus>('OPEN');
    const [resolutionNotesDraft, setResolutionNotesDraft] = useState('');
    const { user } = useAuth();
    const canManage = user?.role === 'ADMIN' || user?.role === 'PEER_MENTOR';

    const loadReport = () => {
        if (!incidentId) return Promise.resolve();
        return axios.get<IncidentReportDetails>(`http://localhost:3000/api/incidentReport/${incidentId}`)
            .then(res => {
                setReport(res.data);
                document.title = `${res.data.title || 'Incident Report'} - Details`;
            })
            .catch(err => console.error(err));
    };

    useEffect(() => {
        loadReport().finally(() => setLoading(false));
    }, [incidentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!report) return <div className="error-msg">Incident report not found.</div>;

    const startEditingStatus = () => {
        setStatusDraft(report.status);
        setResolutionNotesDraft(report.resolutionNotes || '');
        setEditingStatus(true);
    };

    const handleSaveStatus = () => {
        toast.promise(
            apiClient.patch(`/api/incidentReport/${incidentId}`, {
                status: statusDraft,
                resolutionNotes: resolutionNotesDraft.trim() || undefined,
            }),
            {
                loading: 'Saving...',
                success: 'Incident report updated',
                error: (err) => err?.response?.data?.error ?? 'Failed to update incident report',
            }
        ).then(() => {
            setEditingStatus(false);
            loadReport();
        }).catch(() => { });
    };

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>Navigation</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    <Link to={`/equipment/${report.equipment.id}`}>← Back to Equipment</Link>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <Link to="/">← All Labs</Link>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="equipment">
                    <h2 style={{ textAlign: 'left' }}><Link to={`/equipment/${report.equipment.id}`}>⬅{report.equipment.name}</Link></h2>
                    <div className="equipment-header">
                        <h2>{report.title || 'Unnamed Incident Report'}</h2>
                        <span className={`status-badge ${report.severity.toLowerCase()}`}>{SEVERITY_LABELS[report.severity]}</span>
                        <span className={`status-badge ${report.status.toLowerCase()}`}>{STATUS_LABELS[report.status]}</span>
                        {canManage && !editingStatus && (
                            <button type="button" className="add-secondary-button" onClick={startEditingStatus}>Update Status</button>
                        )}
                    </div>

                    {editingStatus ? (
                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="statusDraft">Status</label>
                                    <select id="statusDraft" value={statusDraft} onChange={e => setStatusDraft(e.target.value as IncidentStatus)}>
                                        {(Object.keys(STATUS_LABELS) as IncidentStatus[]).map(key => (
                                            <option key={key} value={key}>{STATUS_LABELS[key]}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-field">
                                    <label htmlFor="resolutionNotesDraft">Resolution Notes</label>
                                    <textarea id="resolutionNotesDraft" placeholder="What was done to resolve this?" value={resolutionNotesDraft}
                                        onChange={e => setResolutionNotesDraft(e.target.value)} />
                                </div>
                            </div>
                            <div className="add-form-section-actions">
                                <button type="button" className="add-submit-button" onClick={handleSaveStatus}>Save</button>
                                <button type="button" className="add-secondary-button" onClick={() => setEditingStatus(false)}>Cancel</button>
                            </div>
                        </form>
                    ) : (
                        <div className="details-grid-container">
                            <div className="details-card">
                                <table>
                                    <thead>
                                        <tr>
                                            <th colSpan={2}>Incident Report Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td className="label-col">Reported By</td>
                                            <td>{report.user.fullName || report.user.email}</td>
                                        </tr>
                                        <tr>
                                            <td className="label-col">Date</td>
                                            <td>{new Date(report.createdAt).toLocaleString()}</td>
                                        </tr>
                                        {report.description && (
                                            <tr>
                                                <td className="label-col">Description</td>
                                                <td>{report.description}</td>
                                            </tr>
                                        )}
                                        {report.resolvedBy && (
                                            <tr>
                                                <td className="label-col">Resolved By</td>
                                                <td>
                                                    {report.resolvedBy.fullName || report.resolvedBy.email}
                                                    {report.resolvedAt && ` on ${new Date(report.resolvedAt).toLocaleString()}`}
                                                </td>
                                            </tr>
                                        )}
                                        {report.resolutionNotes && (
                                            <tr>
                                                <td className="label-col">Resolution Notes</td>
                                                <td>{report.resolutionNotes}</td>
                                            </tr>
                                        )}

                                        {Object.entries(report.userDefinedDataFields || {}).map(([key, value]) => (
                                            <tr key={key}>
                                                <td className="label-col">{key}</td>
                                                <td>{String(value)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default IncidentReportInfoPage;
