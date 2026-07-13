import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppBanner from '../components/AppBanner';
import MaintenanceCalendar from '../components/MaintenanceCalendar';
import type { OperationStatus, StatusColor } from '../utils/statusColor';
import '../App.css';

interface EquipmentData {
    id: string;
    equipmentName: string;
    overview?: string;
    operationStatus: OperationStatus;
    dateAcquired: string;
    createdAt: string;
    labId: string;
}

interface LabData {
    id: string;
    name: string;
    createdAt: string;
    equipment: EquipmentData[];
}

interface ApiData {
    labs: LabData[];
}

interface SummaryItem {
    id: string;
    equipmentName: string;
    labId: string;
    labName: string | null;
    operationStatus: OperationStatus;
    color: StatusColor;
    lastMaintenanceDate: string | null;
    nextMaintenanceDue: string | null;
    overdue: boolean;
    openIssueCount: number;
}

interface SummaryData {
    equipment: SummaryItem[];
    counts: { green: number; yellow: number; red: number; overdue: number; noSchedule: number; openIssues: number };
}

interface OpenIssue {
    id: string;
    issueDescription: string;
    reportedBy: string;
    reportedDate: string;
    equipment: { id: string; equipmentName: string; labId: string; lab?: { name: string } };
}

const STATUS_PRIORITY: Record<OperationStatus, number> = {
    'DOWN': 1,
    'LOCKED_OUT': 1,
    'MAINTENANCE_REQUIRED': 2,
    'LIMITED': 3,
    'OPERATIONAL': 4
};

type ViewMode = 'cards' | 'table' | 'calendar';

function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function Dashboard() {
    const [labs, setLabs] = useState<LabData[]>([]);
    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [openIssues, setOpenIssues] = useState<OpenIssue[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [view, setView] = useState<ViewMode>('cards');
    const { labId } = useParams<{ labId: string }>();
    const { user } = useAuth();

    const isAdmin = user?.role === 'ADMIN';
    const canManage = user?.role === 'ADMIN' || user?.role === 'PEER_MENTOR';

    const fetchOpenIssues = useCallback(() => {
        apiClient
            .get<{ issues: OpenIssue[] }>('/dashboard/issues', { params: { status: 'OPEN' } })
            .then((res) => setOpenIssues(res.data.issues))
            .catch((err) => console.error(err));
    }, []);

    useEffect(() => {
        const fetchApi = async () => {
            try {
                setLoading(true);
                const [labsRes, summaryRes] = await Promise.all([
                    apiClient.get<ApiData>('/'),
                    apiClient.get<SummaryData>('/dashboard/summary'),
                ]);
                setLabs(labsRes.data.labs || []);
                setSummary(summaryRes.data);
                setError(null);
            } catch (err) {
                console.error(err);
                setError('Failed to load dashboard data.');
            } finally {
                setLoading(false);
            }
        };

        fetchApi();
        fetchOpenIssues();
        document.title = 'Dashboard';
    }, [fetchOpenIssues]);

    const handleDownloadAllQr = async () => {
        try {
            const res = await apiClient.get('/equipment/qr/bulk', { responseType: 'blob' });
            downloadBlob(res.data as Blob, 'equipment-qr-codes.zip');
        } catch (err) {
            console.error(err);
        }
    };

    const handleExportExcel = async () => {
        try {
            const res = await apiClient.get('/dashboard/export.xlsx', { responseType: 'blob' });
            downloadBlob(res.data as Blob, 'equipment-export.xlsx');
        } catch (err) {
            console.error(err);
        }
    };

    const handleResolveIssue = async (issue: OpenIssue) => {
        try {
            await apiClient.patch(`/equipment/${issue.equipment.id}/issue-reports/${issue.id}/resolve`);
            fetchOpenIssues();
        } catch (err) {
            console.error(err);
        }
    };

    let equipment: EquipmentData[] = [];
    if (!labId) {
        equipment = labs.flatMap(lab => lab.equipment || []);
    } else {
        const selectedLab = labs.find(lab => lab.id === labId);
        if (selectedLab && selectedLab.equipment) {
            equipment = selectedLab.equipment;
        }
    }

    const sortedEquipment = [...equipment].sort((a, b) => {
        const priorityDiff = STATUS_PRIORITY[a.operationStatus] - STATUS_PRIORITY[b.operationStatus];
        if (priorityDiff !== 0) return priorityDiff;
        return a.equipmentName.localeCompare(b.equipmentName);
    });

    const summaryById = new Map((summary?.equipment ?? []).map((s) => [s.id, s]));
    const visibleSummary = labId
        ? (summary?.equipment ?? []).filter((s) => s.labId === labId)
        : (summary?.equipment ?? []);
    const visibleOpenIssues = labId
        ? openIssues.filter((issue) => issue.equipment.labId === labId)
        : openIssues;

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <AppBanner />

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/add"> Add </Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    Labs
                                    {labId && (
                                        <Link to="/" style={{ marginLeft: '10px', fontSize: '0.8rem', fontWeight: 'normal' }}>
                                            (View All)
                                        </Link>
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {labs.map((lab) => (
                                <tr key={lab.id} className={lab.id === labId ? 'selected-lab-row' : ''}>
                                    <td>
                                        <Link to={`/labs/${lab.id}`}>{lab.name}</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {isAdmin && (
                        <table>
                            <thead>
                                <tr>
                                    <th>
                                        <Link to="/users">Users List</Link>
                                    </th>
                                </tr>
                            </thead>
                        </table>
                    )}
                </div>

                <div className="equipment">
                    <div className="dashboard-toolbar">
                        <div className="view-toggle">
                            <button type="button" className={view === 'cards' ? 'active' : ''} onClick={() => setView('cards')}>Cards</button>
                            <button type="button" className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}>Table</button>
                            <button type="button" className={view === 'calendar' ? 'active' : ''} onClick={() => setView('calendar')}>Calendar</button>
                        </div>
                        {isAdmin && (
                            <div className="dashboard-admin-actions">
                                <button type="button" onClick={handleDownloadAllQr}>Download All QR Codes (.zip)</button>
                                <button type="button" onClick={handleExportExcel}>Export to Excel</button>
                            </div>
                        )}
                    </div>

                    {view === 'cards' && (
                        <div className="equipment-cards-grid">
                            {sortedEquipment.map((item) => {
                                const s = summaryById.get(item.id);
                                const color = (s?.color ?? 'GREEN').toLowerCase();
                                return (
                                    <Link to={`/equipment/${item.id}`} key={item.id} style={{ display: 'block' }}>
                                        <div className={`equipment-card ${color}`}>
                                            <h4>
                                                {item.equipmentName || 'Unnamed Equipment'}
                                                {s && s.openIssueCount > 0 && (
                                                    <span className="issue-count-badge">{s.openIssueCount} issue{s.openIssueCount > 1 ? 's' : ''}</span>
                                                )}
                                            </h4>
                                            <div className="card-row">Status: {item.operationStatus}</div>
                                            <div className="card-row">
                                                Last Maintenance: {s?.lastMaintenanceDate ? new Date(s.lastMaintenanceDate).toLocaleDateString() : 'Never'}
                                            </div>
                                            <div className="card-row">
                                                Next Due: {s?.nextMaintenanceDue ? new Date(s.nextMaintenanceDue).toLocaleDateString() : 'No schedule configured'}
                                                {s?.overdue && <span className="overdue-badge">OVERDUE</span>}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    {view === 'table' && (
                        <table>
                            <thead>
                                <tr>
                                    <th>Equipment</th>
                                    <th>Status</th>
                                    <th>Lab</th>
                                    <th>Last Maintenance</th>
                                    <th>Next Due</th>
                                    <th>Open Issues</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedEquipment.map((item) => {
                                    const s = summaryById.get(item.id);
                                    return (
                                        <tr key={item.id}>
                                            <td>
                                                <Link to={`/equipment/${item.id}`}>{item.equipmentName || 'Unnamed Equipment'}</Link>
                                            </td>
                                            <td>
                                                <span className={`status-badge ${item.operationStatus.toLowerCase()}`}>
                                                    {item.operationStatus}
                                                </span>
                                            </td>
                                            <td>{s?.labName ?? '—'}</td>
                                            <td>{s?.lastMaintenanceDate ? new Date(s.lastMaintenanceDate).toLocaleDateString() : 'Never'}</td>
                                            <td>
                                                {s?.nextMaintenanceDue ? new Date(s.nextMaintenanceDue).toLocaleDateString() : 'No schedule configured'}
                                                {s?.overdue && <span className="overdue-badge">OVERDUE</span>}
                                            </td>
                                            <td>{s?.openIssueCount ?? 0}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}

                    {view === 'calendar' && <MaintenanceCalendar />}

                    <div className="open-issues-panel">
                        <h3>Open Issue Reports {visibleOpenIssues.length > 0 && `(${visibleOpenIssues.length})`}</h3>
                        {visibleOpenIssues.length === 0 ? (
                            <p className="no-logs">No open issue reports.</p>
                        ) : (
                            visibleOpenIssues.map((issue) => (
                                <div className="issue-row" key={issue.id}>
                                    <span>
                                        <Link to={`/equipment/${issue.equipment.id}`}>{issue.equipment.equipmentName}</Link>
                                        {': '}{issue.issueDescription} (reported by {issue.reportedBy} on {new Date(issue.reportedDate).toLocaleDateString()})
                                    </span>
                                    {canManage && (
                                        <button type="button" onClick={() => handleResolveIssue(issue)}>Resolve</button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
