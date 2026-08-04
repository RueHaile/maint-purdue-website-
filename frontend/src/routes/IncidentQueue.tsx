import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';

interface IncidentQueueItem {
    id: string;
    title: string;
    createdAt: string;
    equipment: { id: string; name: string; labId: string; lab: { name: string } };
    user: { id: string; email: string; fullName?: string | null };
}

function IncidentQueue() {
    const [incidents, setIncidents] = useState<IncidentQueueItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        document.title = 'Incident Queue';
        setLoading(true);
        apiClient.get<IncidentQueueItem[]>('/api/incidentReport')
            .then(res => {
                setIncidents(res.data);
                setError(null);
            })
            .catch(err => {
                console.error(err);
                setError('Failed to load incident reports.');
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="equipment">
                    <div className="equipment-header">
                        <h2>Incident Queue</h2>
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
                                        <th>Reported By</th>
                                        <th>Reported</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {incidents.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="no-logs">No incident reports yet.</td>
                                        </tr>
                                    ) : (
                                        incidents.map((incident) => (
                                            <tr key={incident.id}>
                                                <td><Link to={`/incidentInfo/${incident.id}`}>{incident.title}</Link></td>
                                                <td><Link to={`/equipment/${incident.equipment.id}`}>{incident.equipment.name}</Link></td>
                                                <td><Link to={`/labs/${incident.equipment.labId}`}>{incident.equipment.lab.name}</Link></td>
                                                <td>{incident.user.fullName || incident.user.email}</td>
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
