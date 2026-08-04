import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';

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

interface IncidentQueueItem {
    id: string;
    title: string;
    severity: IncidentSeverity;
    status: IncidentStatus;
    createdAt: string;
    equipment: { id: string; name: string; labId: string; lab: { name: string } };
    user: { id: string; email: string; fullName?: string | null };
}

function IncidentQueue() {
    const [incidents, setIncidents] = useState<IncidentQueueItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<IncidentStatus | ''>('');

    const loadIncidents = (status: IncidentStatus | '') => {
        setLoading(true);
        apiClient.get<IncidentQueueItem[]>('/api/incidentReport', { params: status ? { status } : {} })
            .then(res => {
                setIncidents(res.data);
                setError(null);
            })
            .catch(err => {
                console.error(err);
                setError('Failed to load incident reports.');
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        document.title = 'Incident Queue';
        loadIncidents(statusFilter);
    }, [statusFilter]);

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="equipment">
                    <div className="equipment-header">
                        <h2>Incident Queue</h2>
                    </div>

                    <div className="item-type-toggle view-toggle">
                        <button type="button" className={statusFilter === '' ? 'active' : ''} onClick={() => setStatusFilter('')}>All</button>
                        <button type="button" className={statusFilter === 'OPEN' ? 'active' : ''} onClick={() => setStatusFilter('OPEN')}>Open</button>
                        <button type="button" className={statusFilter === 'IN_PROGRESS' ? 'active' : ''} onClick={() => setStatusFilter('IN_PROGRESS')}>In Progress</button>
                        <button type="button" className={statusFilter === 'RESOLVED' ? 'active' : ''} onClick={() => setStatusFilter('RESOLVED')}>Resolved</button>
                    </div>

                    {loading ? (
                        <div className="loading">Loading incidents...</div>
                    ) : error ? (
                        <div className="error-msg">{error}</div>
                    ) : (
                        <div className="logs-container">
                            <table className="full-width-table">
                                <thead>
                                    <tr>
                                        <th>Title</th>
                                        <th>Equipment</th>
                                        <th>Lab</th>
                                        <th>Severity</th>
                                        <th>Status</th>
                                        <th>Reported</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {incidents.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="no-logs">No incident reports match this filter.</td>
                                        </tr>
                                    ) : (
                                        incidents.map((incident) => (
                                            <tr key={incident.id}>
                                                <td><Link to={`/incidentInfo/${incident.id}`}>{incident.title}</Link></td>
                                                <td><Link to={`/equipment/${incident.equipment.id}`}>{incident.equipment.name}</Link></td>
                                                <td><Link to={`/labs/${incident.equipment.labId}`}>{incident.equipment.lab.name}</Link></td>
                                                <td><span className={`status-badge ${incident.severity.toLowerCase()}`}>{SEVERITY_LABELS[incident.severity]}</span></td>
                                                <td><span className={`status-badge ${incident.status.toLowerCase()}`}>{STATUS_LABELS[incident.status]}</span></td>
                                                <td>{new Date(incident.createdAt).toLocaleDateString()}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default IncidentQueue;
